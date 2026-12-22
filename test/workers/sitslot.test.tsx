/** The Sitslot waitlist page: what the page says, what its form accepts and stores, and what the owner exports. */
import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { and, eq } from "drizzle-orm";
import { renderToString } from "react-dom/server";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";

import { pageView, waitlist } from "~/db/schema";
import { waitlistCsv } from "~/lib/admin.server";
import * as admin from "~/routes/admin";
import * as csv from "~/routes/admin.waitlist-csv";
import Home, { action, loader, meta } from "~/routes/home";
import * as signUp from "~/routes/sign-up";

import { createFetchHandler } from "../../workers/handler";
import { APP_URL, createAppContext, createSignedInUser, get, routeArgs, testEnv, thrownBy } from "./helpers";

const QUESTION =
  "When you're full for a holiday, how do you decide who gets a cancelled slot, and where do you keep the list?";
const BOOKING_TOOLS = [
  "Time To Pet",
  "Precise Petcare",
  "Pet Sitter Plus",
  "Other",
  "None, I use paper, texts or a spreadsheet",
];
/** env.preview's switches; test/node/sitslot-config.test.ts checks that wrangler.jsonc has them. */
const PREVIEW_SWITCHES = {
  WAITLIST_ENABLED: "true",
  ACCESS_MODE: "closed",
  CHECKOUT_ENABLED: "false",
  EARLY_ACCESS_BANNER: "false",
  PRICE_CLICK_PLANS: "",
};

let nextIp = 0;

/** Posts the form to the page's own action, as a browser without JavaScript would. */
async function submit(fields: Record<string, string>) {
  const { context } = createAppContext(testEnv(PREVIEW_SWITCHES));
  const request = new Request(`${APP_URL}/`, {
    method: "POST",
    body: new URLSearchParams(fields),
    headers: { "cf-connecting-ip": `203.0.113.${++nextIp}`, Origin: APP_URL },
  });
  return action(routeArgs(request, context));
}

const rowFor = (email: string) =>
  createAppContext().app.db.select().from(waitlist).where(eq(waitlist.email, email)).get();
const rowCount = () => createAppContext().app.db.$count(waitlist);

function render(actionData?: unknown): string {
  const root = { user: null, publicSignup: false };
  const home = { waitlist: { source: "none", turnstileSiteKey: null }, indexable: true };
  const Stub = createRoutesStub([
    {
      id: "root",
      path: "/",
      loader: () => root,
      HydrateFallback: () => null,
      children: [{ id: "home", index: true, Component: Home as never, loader: () => home, action: () => null }],
    },
  ]);
  return renderToString(
    <Stub
      hydrationData={{ loaderData: { root, home }, ...(actionData ? { actionData: { home: actionData } } : {}) }}
    />,
  );
}

/** The page as a reader sees it: tags out, entities decoded, spaces collapsed. */
const textOf = (html: string) =>
  html
    .replaceAll(/<!--.*?-->/g, "")
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll(/\s+/g, " ")
    .replaceAll(/ ([.,:?])/g, "$1");

describe("the form", () => {
  it("saves an email on its own and says so", async () => {
    expect(await submit({ email: "only@example.test", name: "", city: "", bookingTool: "", answer: "" })).toEqual({
      joined: true,
    });
    expect(await rowFor("only@example.test")).toMatchObject({
      name: null,
      city: null,
      bookingTool: null,
      answer: null,
    });
    expect(render({ joined: true })).toContain("You&#x27;re on the list");
  });

  it("saves every field", async () => {
    await submit({
      email: "full@example.test",
      name: " Happy Tails ",
      city: " Dayton ",
      bookingTool: "Time To Pet",
      answer: " Regulars first, on paper ",
      utmSource: "direct-note",
    });
    expect(await rowFor("full@example.test")).toMatchObject({
      name: "Happy Tails",
      city: "Dayton",
      bookingTool: "Time To Pet",
      answer: "Regulars first, on paper",
      utmSource: "direct-note",
    });
  });

  it.each(["", "not-an-address"])("refuses the email %j and saves nothing", async (email) => {
    const before = await rowCount();
    const result = await submit({ email, city: "Dayton", bookingTool: "Other" });
    expect(result).toMatchObject({
      init: { status: 400 },
      data: {
        joined: false,
        error: "Enter your email address, like you@example.com.",
        values: { city: "Dayton", bookingTool: "Other" },
      },
    });
    expect(await rowCount()).toBe(before);
    expect(textOf(render((result as { data: unknown }).data))).toContain("Enter your email address");
  });

  it.each(BOOKING_TOOLS)("accepts the booking tool %j", async (bookingTool) => {
    const email = `tool${BOOKING_TOOLS.indexOf(bookingTool)}@example.test`;
    expect(await submit({ email, bookingTool })).toEqual({ joined: true });
    expect((await rowFor(email))?.bookingTool).toBe(bookingTool);
  });

  it.each(["time to pet", "Rover", "=1+1", "None"])("refuses the booking tool %j", async (bookingTool) => {
    expect(await submit({ email: "wrong-tool@example.test", bookingTool })).toMatchObject({ init: { status: 400 } });
    expect(await rowFor("wrong-tool@example.test")).toBeUndefined();
  });

  it("refuses a city over 120 characters", async () => {
    expect(await submit({ email: "long-city@example.test", city: "x".repeat(121) })).toMatchObject({
      init: { status: 400 },
    });
    expect(await rowFor("long-city@example.test")).toBeUndefined();
  });

  it("saves nothing when the hidden field is filled", async () => {
    await submit({ email: "bot@example.test", bookingTool: "Other", hp_check: "x" });
    expect(await rowFor("bot@example.test")).toBeUndefined();
  });
});

describe("the owner's view", () => {
  it("shows and exports the new fields, with formulas defused", async () => {
    const formula = "=1+1";
    await submit({
      email: "formula@example.test",
      name: formula,
      city: formula,
      answer: formula,
      bookingTool: "Other",
    });
    const row = await rowFor("formula@example.test");
    if (!row) throw new Error("not saved");
    const [header, line] = waitlistCsv([row]).split("\r\n");
    expect(header).toContain('"city","booking_tool"');
    expect(line?.match(/"'=1\+1"/g)).toHaveLength(3);
    expect(line).toContain('"Other"');

    const { cookie } = await createSignedInUser("owner@example.test");
    const env = testEnv({ ...PREVIEW_SWITCHES, ADMIN_EMAILS: "owner@example.test" });
    const { context } = createAppContext(env);
    const page = await admin.loader(routeArgs(get("/admin", cookie), context));
    expect(page.waitlist?.rows).toContainEqual(expect.objectContaining({ city: formula, bookingTool: "Other" }));
    const file = await (await csv.loader(routeArgs(get("/admin/waitlist.csv", cookie), context))).text();
    expect(file).toContain(line);
  });
});

describe("the page", () => {
  const html = render();
  const text = textOf(html);

  it("says the approved copy, in order", () => {
    const inOrder = [
      "Your holiday waitlist: regulars first, cancellations offered in order.",
      "For pet sitters: when you're full for Christmas, every cancellation turns into texts and callbacks. Sitslot will keep one list for each holiday and email a freed slot to the right client, in your order, while you work.",
      "Not built yet. Join the early list to shape it.",
      "How it will work",
      "Set your limit.",
      "Say how many visits you can take each day over a holiday. Share one request page with your clients; they see which days are open and which are full.",
      "Requests line up in your order.",
      "Regulars first, then by when they asked. You can move anyone by hand. You approve every booking; nothing is booked until you say yes.",
      "A cancellation offers itself.",
      "When a slot frees, the next client gets an email offer. If they say yes, you approve the booking. If they don't answer in time, it goes to the next one.",
      "Works beside your booking tool",
      "eep using Time To Pet, Precise Petcare or whatever you use now. Sitslot will hold the holiday list; you enter the confirmed booking in your own tool as you do today.",
      "Planned price",
      "$8 a month for your business. Nothing to pay now.",
      "Join the early-access list",
      "Business email",
      "Business name (optional)",
      "City (optional)",
      "Which booking tool do you use? (optional)",
      `${QUESTION} (optional)`,
      "Join the list",
      "Autoshed is run by Zach Gebhardt",
      "Privacy",
    ];
    let from = 0;
    for (const sentence of inOrder) {
      const at = text.indexOf(sentence, from);
      expect(at, `"${sentence}" comes next`).toBeGreaterThanOrEqual(0);
      from = at + sentence.length;
    }
  });

  it("never says the app exists or that it will", () => {
    expect(text).not.toMatch(/automatically/i);
    expect(text).toContain("to tell you if and when Sitslot is ready");
    expect(textOf(render({ joined: true }))).toContain(
      "Thank you. Sitslot isn't built yet. If it gets built, we'll email you when it's ready.",
    );
  });

  it("labels the mockup as a mockup", () => {
    expect(text).toContain("Mockup of the planned app: not built yet. Sample data.");
    expect(text).toContain("Client 11 is a regular, so they come before Client 22, who asked earlier.");
  });

  it("offers the five booking tools", () => {
    const options = [...html.matchAll(/<option[^>]*value="([^"]*)"/g)].map(([, value]) => value);
    expect(options).toEqual(["", ...BOOKING_TOOLS]);
  });

  it("has one button, which joins the list, and no way to pay", () => {
    expect([...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(([, label]) => label)).toEqual(["Join the list"]);
    expect(text).not.toContain("Choose plan");
    expect(html).not.toMatch(/stripe|checkout/i);
  });

  it("may be indexed once deployed", () => {
    const env = testEnv({
      ...PREVIEW_SWITCHES,
      APP_ENV: "preview",
      APP_URL: "https://sitslot.example.test",
      ADMIN_EMAILS: "owner@example.test",
      TURNSTILE_SITE_KEY: "site-key",
      TURNSTILE_SECRET_KEY: "turnstile-test-secret",
      STRIPE_SECRET_KEY: ["sk", "test", "x"].join("_"),
      STRIPE_WEBHOOK_SECRET: ["whsec", "x"].join("_"),
      RESEND_API_KEY: ["re", "x"].join("_"),
      BETTER_AUTH_SECRET: "a".repeat(43),
    });
    const loaderData = loader(routeArgs(get("/"), createAppContext(env).context));
    const tags = meta({ loaderData } as never);
    expect(JSON.stringify(tags)).not.toContain("noindex");
    // What a link to the page shows when it is pasted into a message.
    const description = "A planned holiday waitlist for pet sitters: cancelled visits offered in order. Not built yet.";
    expect(tags).toEqual(
      expect.arrayContaining([
        { name: "description", content: description },
        { property: "og:title", content: "Sitslot: a holiday waitlist for pet sitters" },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Sitslot" },
        { name: "twitter:card", content: "summary" },
      ]),
    );
  });
});

describe("with preview's switches", () => {
  it("has no sign-up page", async () => {
    const { context } = createAppContext(testEnv(PREVIEW_SWITCHES));
    expect(await thrownBy(() => signUp.loader(routeArgs(get("/sign-up"), context)))).toMatchObject({
      init: { status: 404 },
    });
  });

  it("counts a visit from a direct note under direct-note", async () => {
    const ctx = createExecutionContext();
    const page = () => Promise.resolve(new Response("<html>", { headers: { "Content-Type": "text/html" } }));
    const request = get("/?utm_source=direct-note");
    request.headers.set("User-Agent", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1");
    await createFetchHandler(page)(request, testEnv(PREVIEW_SWITCHES), ctx);
    await waitOnExecutionContext(ctx);
    const day = new Date().toISOString().slice(0, 10);
    const { db } = createAppContext().app;
    const row = await db
      .select()
      .from(pageView)
      .where(and(eq(pageView.day, day), eq(pageView.utmSource, "direct-note")))
      .get();
    expect(row).toMatchObject({ views: 1 });
  });
});
