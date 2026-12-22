# Demo video

A 72-second narrated video of the holiday problem an independent pet sitter has and how Sitslot is planned to handle
it. Sitslot isn't built: the voice and the screen say what it will do, and every picture of the app carries
"Mockup: not built yet. Sample data." This folder has its own dependencies; the app doesn't use it.

## Render

Once per clone, with Node 24:

```powershell
npm.cmd install
```

```powershell
npx.cmd playwright install chromium
```

```powershell
npm.cmd --prefix video ci
```

Then, for every render:

```powershell
npm.cmd --prefix video run render
```

The first render downloads the voice model (326 MB) to `video/.cache/`. No account or key is needed.

| File                              | What it is                                                         |
| --------------------------------- | ------------------------------------------------------------------ |
| `video/out/sitslot.mp4`           | The video with the voice, 1920x1080, H.264 and AAC                 |
| `video/out/sitslot-silent.mp4`    | The same picture without sound                                     |
| `video/out/sitslot-thumbnail.png` | The thumbnail                                                      |
| `video/out/narration.wav`         | The voice alone                                                    |
| `video/sitslot.vtt`               | Captions, timed from the voice (in git)                            |
| `video/script.md`                 | The script as rendered: scenes, voice and words on screen (in git) |

`video/out/` stays out of git. Text for a YouTube upload is in [youtube.md](youtube.md).

## Check

`npm.cmd --prefix video run check` checks length, size, codecs, blank and frozen pictures and loudness, compares what a
speech-to-text model hears with the script, and saves a still per second to `video/out/stills/`. Its first run
downloads the speech-to-text model.

To look at a few moments without rendering the video, from `video/`: `node render.mjs --stills=12.5,41` (seconds), or
`--stills=all` for one per second. They go to `video/out/look/`.

## Change it

- **Words**: `script.mjs`. The voice's timing sets the length of each scene.
- **Picture**: `stage/stage.js` and `stage/stage.css`. Every frame is drawn from its time alone, so frames render in
  parallel and always come out the same.
- **The app's screens**: they repeat the words and sample data of the home page's mockup
  (`app/components/holiday-mockup.tsx`). The render stops if one of them is no longer there: change `MOCKUP` in
  `script.mjs` and look at the scenes again.

## Tools and licenses

Everything is free to use here. The pictures are drawn in code and the sample data is invented.

| Tool                                  | License                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------- |
| Kokoro-82M (the voice)                | Apache-2.0; its voice files are in the same repository, which states no other license |
| kokoro-js                             | Apache-2.0                                                                            |
| phonemizer.js (used by kokoro-js)     | Apache-2.0; contains eSpeak NG, GPL-3.0                                               |
| Transformers.js                       | Apache-2.0                                                                            |
| Whisper base.en (only for the check)  | Apache-2.0                                                                            |
| FFmpeg, through ffmpeg-static         | GPL-3.0                                                                               |
| Playwright (the app's own)            | Apache-2.0                                                                            |
| Atkinson Hyperlegible Next (the font) | SIL Open Font License 1.1                                                             |

The voice is a blend of two of Kokoro's stock voices, not a copy of a person we chose.
