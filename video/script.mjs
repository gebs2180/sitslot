/**
 * The words of the video: what the voice says (`say`), what the captions show when that differs (`caption`), and the
 * short text burned into the picture (`screen`). The scenes' pictures are in stage/stage.js, timed from these lines.
 *
 * Sitslot isn't built: every line about it says what is planned ("will"), and every picture of it carries LABEL.
 */

/** Read from wrangler.jsonc's preview APP_URL by render.mjs, which refuses to render if the two differ. */
export const ADDRESS = "sitslot.autoshed.app";

/** On every picture of the planned app. */
export const LABEL = "Mockup: not built yet. Sample data.";

/**
 * The words and sample data of the home page's mockup (app/components/holiday-mockup.tsx). render.mjs refuses to render
 * when one of them is no longer in that file, so the video can't show a different app from the page.
 */
export const MOCKUP = {
  product: "holiday waitlist",
  business: "Your pet-sitting business",
  week: "Christmas week · Dec 21 – 27",
  counts: "Daily limit: 6 visits · 14 requests · 5 on the waitlist",
  days: [
    { day: "Mon 21", booked: "6/6", note: "Full" },
    { day: "Tue 22", booked: "6/6", note: "Full" },
    { day: "Wed 23", booked: "6/6", note: "Full" },
    { day: "Thu 24", booked: "5/6", note: "1 freed" },
    { day: "Fri 25", booked: "6/6", note: "Full" },
    { day: "Sat 26", booked: "6/6", note: "Full" },
    { day: "Sun 27", booked: "4/6", note: "2 open" },
  ],
  list: "Waitlist",
  order: "Regulars first, then by time of request",
  cancelled: "Client 3 cancelled Dec 24. Offer sent to",
  waiting: [
    { client: "Client 11", about: "Regular · 2 cats", dates: "Dec 24", asked: "Nov 2", status: "Offer sent" },
    { client: "Client 6", about: "Regular · 1 dog", dates: "Dec 24", asked: "Nov 19", status: "Waiting" },
    { client: "Client 22", about: "1 dog, 1 cat", dates: "Dec 24 – 26", asked: "Oct 30", status: "New client" },
    { client: "Client 25", about: "2 dogs", dates: "Dec 22 – 24", asked: "Nov 8", status: "New client" },
    { client: "Client 27", about: "1 cat", dates: "Dec 25", asked: "Dec 1", status: "New client" },
  ],
  page: "Your request page",
  request: "Request holiday care",
  open: "2 of 6 visits open",
  full: "Dec 21 – 26: full, join the waitlist",
  fields: ["Your email", "Dates needed", "Pets"],
  send: "Send request",
};

export const SCENES = [
  {
    id: "full",
    show: "Night. A paper calendar of Christmas week fills with visits, a drawn cat or dog on each, until no gap is left.",
    screen: ["You're full for Christmas"],
    lines: [{ say: "You're a pet sitter, and you're full for Christmas." }],
  },
  {
    id: "cancel",
    show: "A text comes in, one visit drops out of December 24, and the picture moves in on the gap. Texts and missed calls pile up beside it.",
    screen: ["Then one client cancels", "Texts and callbacks, between visits", "Who asked first? Who's a regular?"],
    lines: [
      { say: "Then one client cancels Christmas Eve." },
      { say: "So you're texting and calling people back, between visits, to fill one gap." },
      { say: "Who asked first? Who's a regular? Who still needs the day?" },
    ],
  },
  {
    id: "turn",
    show: "Daylight spreads out from the gap. The messages tidy themselves into the Christmas list, one of three holiday lists.",
    screen: ["Sitslot", "will be one waitlist for each holiday", "Not built yet. Here's the plan."],
    lines: [{ say: "Sitslot will be one waitlist for each holiday." }, { say: "It's not built yet. Here's the plan." }],
  },
  {
    id: "limit",
    show: "The mockup's week fills up to the daily limit, then the request page that clients will see slides in.",
    screen: [
      "You'll set a daily limit",
      "How many visits you can take each day.",
      "Clients will see which days are open.",
    ],
    lines: [
      { say: "You'll set how many visits you can take each day." },
      { say: "Clients will see which days are open or full, and send a request." },
    ],
  },
  {
    id: "order",
    show: "Requests drop into the mockup's waitlist in the order they came. The two regulars rise to the top. Then one row is lifted by hand and set down a place higher.",
    screen: [
      "Requests will line up in your order",
      "Regulars first, then by who asked first.",
      "You'll be able to move anyone by hand.",
    ],
    lines: [
      { say: "Requests will line up with your regulars first, then by who asked first." },
      { say: "And you'll be able to move anyone by hand." },
    ],
  },
  {
    id: "offer",
    show: "December 24 frees up in the mockup. An envelope goes to Client 11, who doesn't answer by 8 PM, then to Client 6, who says yes. The visit is booked only when the sitter approves it.",
    screen: [
      "A freed day will be offered in order",
      "They'll get an email offer.",
      "No answer in time? It will go to the next.",
      "You'll approve every booking.",
    ],
    lines: [
      { say: "When a day frees up, Sitslot will email the next client in line." },
      { say: "If they don't answer in time, the offer will go to the one after." },
      { say: "If someone says yes, you decide. Nothing will be booked until you approve it." },
    ],
  },
  {
    id: "beside",
    show: "The approved visit sits on one side, a plain booking calendar on the other; the sitter enters the visit there.",
    screen: ["You'll keep your own booking tool", "You'll enter the confirmed visit there."],
    lines: [{ say: "Then you'll enter the visit in the booking tool you already use." }],
  },
  {
    id: "end",
    show: "Evening again, with the pets in a row: the name, what it is, that it isn't built, and the address.",
    screen: [
      "Sitslot",
      "A holiday waitlist for independent pet sitters",
      "Not built yet. Join the early list",
      ADDRESS,
    ],
    lines: [
      { say: "Sitslot: a holiday waitlist for independent pet sitters." },
      {
        say: "It's not built yet. Join the early list at sitslot dot auto shed dot app.",
        caption: `It's not built yet. Join the early list at ${ADDRESS}.`,
      },
    ],
  },
];

/** Seconds of quiet: before a scene's first line, between lines, and after its last line (long enough to read). */
export const PAUSE = {
  before: { full: 1.0, cancel: 0.5, turn: 0.9, limit: 0.5, order: 0.5, offer: 0.6, beside: 0.5, end: 0.7 },
  between: 0.45,
  after: { full: 0.5, cancel: 0.7, turn: 0.9, limit: 1.1, order: 1.2, offer: 1.3, beside: 1.4, end: 3.6 },
};

/** Every scene with its start, end and lines' times, from the length of each spoken line (seconds). */
export function timeline(lengths) {
  let at = 0;
  return SCENES.map((scene, s) => {
    const start = at;
    at += PAUSE.before[scene.id];
    const lines = scene.lines.map((line, i) => {
      if (i > 0) at += PAUSE.between;
      const from = at;
      at += lengths[s][i];
      return { say: line.say, caption: line.caption ?? line.say, start: from, end: at };
    });
    at += PAUSE.after[scene.id];
    return { id: scene.id, show: scene.show, screen: scene.screen, start, end: at, lines };
  });
}
