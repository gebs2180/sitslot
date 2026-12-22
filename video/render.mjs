/* global window */
/**
 * Renders the video: makes the narration, draws every frame and encodes. Also rewrites script.md and sitslot.vtt,
 * whose times come from the narration.
 *
 *   npm --prefix video run render                   everything
 *   npm --prefix video run render -- --stills=1,2.5   only the pictures at those seconds, to out/look/ (or "all":
 *                                                    one a second)
 */
import { spawn } from "node:child_process";
import { cpus } from "node:os";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

import ffmpeg from "ffmpeg-static";

import { ADDRESS, LABEL, MOCKUP, SCENES, timeline } from "./script.mjs";
import { makeVoice, RATE } from "./voice.mjs";

const FPS = 30;
/** Loudness of the narration, near what video sites play at. */
const LOUDNESS = "I=-16:TP=-1.5:LRA=11";

const path = (name) => fileURLToPath(new URL(name, import.meta.url));
const out = path("out/");
const fromRoot = createRequire(new URL("../package.json", import.meta.url));
const { chromium } = fromRoot("@playwright/test");
const prettier = fromRoot("prettier");

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "inherit", "pipe"] });
    let errors = "";
    child.stderr.on("data", (chunk) => (errors += chunk));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(errors) : reject(new Error(`${command} failed:\n${errors}`))));
  });
}

/** One mono 16-bit WAV with every line at its time. */
function wav(samples) {
  const bytes = Buffer.alloc(44 + samples.length * 2);
  bytes.write("RIFF", 0);
  bytes.writeUInt32LE(36 + samples.length * 2, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(RATE, 24);
  bytes.writeUInt32LE(RATE * 2, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((value, i) => bytes.writeInt16LE(Math.round(Math.min(1, Math.max(-1, value)) * 32767), 44 + i * 2));
  return bytes;
}

function mixVoice(voice, scenes, length) {
  const all = new Float32Array(Math.ceil(length * RATE));
  scenes.forEach((scene, s) => scene.lines.forEach((line, i) => all.set(voice[s][i], Math.round(line.start * RATE))));
  return wav(all);
}

/** Draws the pictures at `times` (seconds) into `folder`, named by `name(index)`, several pages at once. */
async function draw(scenes, times, folder, name) {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  const browser = await chromium.launch();
  const open = async (thumbnail) => {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.goto(pathToFileURL(path("stage/index.html")).href);
    const data = { scenes, address: ADDRESS, label: LABEL, mockup: MOCKUP, thumbnail };
    await page.evaluate((all) => window.start(all), data);
    return page;
  };
  const poster = await open(true);
  await poster.screenshot({ path: path("out/sitslot-thumbnail.png") });
  await poster.close();
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(8, Math.ceil(cpus().length / 2), times.length) }, async () => {
      const page = await open(false);
      while (next < times.length) {
        const i = next++;
        await page.evaluate((t) => window.seek(t), times[i]);
        await page.screenshot({ path: `${folder}${name(i)}.jpg`, type: "jpeg", quality: 97 });
        if (i > 0 && i % 300 === 0) console.info(`frame ${i} of ${times.length}`);
      }
    }),
  );
  await browser.close();
}

async function encode() {
  const silent = `${out}sitslot-silent.mp4`;
  await run(ffmpeg, [
    ...["-y", "-v", "error", "-framerate", `${FPS}`, "-i", `${out}frames/%05d.jpg`],
    ...["-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"],
    ...["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"],
    ...["-c:v", "libx264", "-preset", "slow", "-crf", "16", "-movflags", "+faststart", silent],
  ]);
  // Measured first, then raised by one fixed amount, so the voice isn't pumped up and down.
  const measured = await run(ffmpeg, [
    ...["-hide_banner", "-i", `${out}narration.wav`],
    ...["-af", `loudnorm=${LOUDNESS}:print_format=json`, "-f", "null", "-"],
  ]);
  const m = JSON.parse(measured.slice(measured.lastIndexOf("{"), measured.lastIndexOf("}") + 1));
  const second =
    `loudnorm=${LOUDNESS}:linear=true:measured_I=${m.input_i}:measured_TP=${m.input_tp}` +
    `:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}`;
  await run(ffmpeg, [
    ...["-y", "-v", "error", "-i", silent, "-i", `${out}narration.wav`, "-map", "0:v", "-map", "1:a", "-af", second],
    ...["-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart"],
    `${out}sitslot.mp4`,
  ]);
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;
const vttClock = (seconds) => `00:0${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(3).padStart(6, "0")}`;

async function writeScript(scenes) {
  const sections = scenes.map(
    (scene, i) =>
      `## ${i + 1}. ${clock(scene.start)} to ${clock(scene.end)}\n\n${scene.show}\n\n` +
      `On screen: ${scene.screen.map((text) => `“${text}”`).join(", ")}\n\n| Time | Voice |\n| --- | --- |\n` +
      scene.lines.map((line) => `| ${clock(line.start)} | ${line.say} |`).join("\n"),
  );
  const text =
    `# Storyboard and voiceover\n\nWritten by \`render.mjs\` from [script.mjs](script.mjs): edit that file, not this ` +
    `one. Times are minutes and seconds.\n\n${sections.join("\n\n")}\n`;
  const options = await prettier.resolveConfig(path("script.md"));
  writeFileSync(path("script.md"), await prettier.format(text, { ...options, parser: "markdown" }));
  const cues = scenes.flatMap((scene) => scene.lines);
  writeFileSync(
    path("sitslot.vtt"),
    `WEBVTT\n\n${cues.map((cue) => `${vttClock(cue.start)} --> ${vttClock(cue.end)}\n${cue.caption}\n`).join("\n")}`,
  );
}

const wrangler = readFileSync(path("../wrangler.jsonc"), "utf8");
if (!wrangler.includes(`"https://${ADDRESS}"`)) throw new Error(`${ADDRESS} is not in wrangler.jsonc.`);
const page = readFileSync(path("../app/components/holiday-mockup.tsx"), "utf8");
for (const words of Object.values(MOCKUP)
  .flat()
  .flatMap((part) => (typeof part === "string" ? part : Object.values(part)))) {
  if (!page.includes(words)) throw new Error(`"${words}" is no longer in the home page's mockup: update script.mjs.`);
}
mkdirSync(out, { recursive: true });
const voice = await makeVoice(path(".cache"));
const scenes = timeline(voice.map((lines) => lines.map((samples) => samples.length / RATE)));
const length = scenes.at(-1).end;
console.info(`${SCENES.length} scenes, ${length.toFixed(1)} seconds`);
writeFileSync(path("out/narration.wav"), mixVoice(voice, scenes, length));
writeFileSync(path("out/timeline.json"), JSON.stringify(scenes, null, 2));
await writeScript(scenes);
const stills = process.argv.find((arg) => arg.startsWith("--stills="))?.slice("--stills=".length);
if (stills) {
  const times =
    stills === "all" ? Array.from({ length: Math.floor(length) }, (_, i) => i + 0.5) : stills.split(",").map(Number);
  await draw(scenes, times, path("out/look/"), (i) => times[i].toFixed(2).padStart(5, "0"));
  console.info(`Done: ${times.length} pictures in ${path("out/look/")}`);
} else {
  const times = Array.from({ length: Math.ceil(length * FPS) }, (_, i) => i / FPS);
  await draw(scenes, times, path("out/frames/"), (i) => String(i).padStart(5, "0"));
  await encode();
  console.info(`Done: ${out}sitslot.mp4, sitslot-silent.mp4 and sitslot-thumbnail.png`);
}
