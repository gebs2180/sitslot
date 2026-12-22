/* global document, window */
/**
 * The video as a function of time: seek(t) puts every part of the picture where it is at t seconds, so any frame can
 * be drawn on its own. render.mjs calls start() with the timeline and the mockup's words, then seek() per frame.
 * Everything inside a .window is the planned app as the home page's mockup shows it, under its label; the pets, the
 * paper calendar, the messages, the envelope, the decision card and the booking tool are drawn around it.
 */
const clamp = (value) => Math.min(1, Math.max(0, value));
const mix = (a, b, p) => a + (b - a) * p;
/** 0 before `from`, 1 after `from + length`, eased in between. */
function ease(t, from, length) {
  const p = clamp((t - from) / length);
  return p * p * (3 - 2 * p);
}
/** Like ease, but goes a little too far and settles. */
function pop(t, from, length) {
  const p = clamp((t - from) / length) - 1;
  return 1 + 2.4 * p * p * p + 1.4 * p * p;
}
/** Fades in at `from` and out before `to`. */
const shown = (t, from, to, fade = 0.35) => ease(t, from, fade) * (1 - ease(t, to - fade, fade));

const stage = document.getElementById("stage");

function add(className, html = "") {
  const element = document.createElement("div");
  element.className = className;
  element.innerHTML = html;
  stage.append(element);
  return element;
}

function place(element, { x = 0, y = 0, scale = 1, turn = 0, alpha = 1 }) {
  element.style.opacity = alpha;
  element.style.visibility = alpha > 0 ? "visible" : "hidden";
  element.style.transform = `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${scale})`;
}

/** Writes only on a change, so parts found inside an element stay valid. */
function write(element, html) {
  if (element.dataset.html === html) return;
  element.dataset.html = html;
  element.innerHTML = html;
}

// --- Drawings ---------------------------------------------------------------------------------------------------------
const INK = "#2b2622";
const face = (body) => `<svg viewBox="0 0 100 100">${body}</svg>`;
const cat = (fur, inner) =>
  face(`<path d="M17 50 20 10 49 30ZM83 50 80 10 51 30Z" fill="${fur}"/><path d="M25 32 26 20 36 28ZM75 32 74 20 64 28Z" fill="${inner}"/>
    <ellipse cx="50" cy="56" rx="36" ry="32" fill="${fur}"/><ellipse cx="36" cy="52" rx="4.5" ry="6.5" fill="${INK}"/>
    <ellipse cx="64" cy="52" rx="4.5" ry="6.5" fill="${INK}"/><path d="M45 63h10l-5 6z" fill="${inner}"/>
    <path d="M50 69q-5 8-12 4M50 69q5 8 12 4M24 62 7 58M24 68 8 71M76 62l17-4M76 68l16 3" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`);
const dog = (fur, ears) =>
  face(`<ellipse cx="50" cy="51" rx="33" ry="37" fill="${fur}"/>
    <ellipse cx="17" cy="45" rx="12" ry="27" transform="rotate(12 17 45)" fill="${ears}"/>
    <ellipse cx="83" cy="45" rx="12" ry="27" transform="rotate(-12 83 45)" fill="${ears}"/>
    <ellipse cx="50" cy="68" rx="20" ry="16" fill="#fff" fill-opacity=".72"/><circle cx="37" cy="44" r="5" fill="${INK}"/>
    <circle cx="63" cy="44" r="5" fill="${INK}"/><ellipse cx="50" cy="59" rx="8" ry="6" fill="${INK}"/>
    <path d="M50 65v6M50 71q-5 6-11 3M50 71q5 6 11 3" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`);
const PETS = [
  cat("#d98b3f", "#f3c9a5"),
  dog("#b88455", "#6f4a2d"),
  cat("#8d9296", "#e4bcb8"),
  dog("#e3c08d", "#b98546"),
  dog("#8a8178", "#4c4641"),
  cat("#4b4746", "#d9a3a0"),
  dog("#cf9a62", "#8b5a30"),
  cat("#cdb79a", "#eec6b6"),
];
const ENVELOPE = `<svg width="150" height="106" viewBox="0 0 150 106"><rect x="3" y="3" width="144" height="100" rx="14" fill="#fffaf0" stroke="#8a5a00" stroke-width="5"/><path d="M8 12 75 64 142 12" fill="none" stroke="#8a5a00" stroke-width="5" stroke-linejoin="round"/></svg>`;
const CLOCK = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#fff" stroke="${INK}" stroke-width="6"/><path class="hour" d="M50 50V28" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path class="minute" d="M50 50V17" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></svg>`;
const ARROW = `<svg width="60" height="84" viewBox="0 0 60 84"><path d="M30 6v68M6 50l24 26 24-26" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const NIGHTS = ["Mon 21", "Tue 22", "Wed 23", "Thu 24", "Fri 25", "Sat 26"];
const SLOT = { column: 210, first: 72, row: 114, w: 190, h: 102 };
/** The visit that is cancelled. */
const GAP = { column: 3, row: 2 };

const MESSAGES = [
  { kind: "sent", who: "You, to Client 22", text: "Dec 24 just opened. Still need it?", x: 1010, y: 210, turn: 1 },
  { kind: "", who: "Client 22", text: "We found someone else, sorry", x: 560, y: 350, turn: -2 },
  { kind: "missed", who: "Missed call", text: "Client 25", x: 1290, y: 455, turn: 3 },
  { kind: "", who: "Client 27", text: "Is the 24th still free?", x: 610, y: 540, turn: 1.5 },
  { kind: "", who: "Client 11", text: "Can I let you know tonight?", x: 1080, y: 660, turn: -1.5 },
  { kind: "sent", who: "You, to Client 27", text: "Not sure yet, I'll call you back", x: 640, y: 800, turn: 2 },
];
const LEFT = 90;
const RIGHT = 710;

window.start = async ({ scenes, address, label, mockup, thumbnail }) => {
  const { full, cancel, turn, limit, order, offer, beside, end } = Object.fromEntries(
    scenes.map((scene) => [scene.id, scene]),
  );
  const updates = [];
  // Heights are measured below, so the font comes first.
  await document.fonts.load("600 72px 'Atkinson Hyperlegible Next Variable'");
  await document.fonts.ready;
  const labelled = (html) => add("window", `<p class="label">${label}</p><div class="body">${html}</div>`);

  // --- Evening: the paper week ------------------------------------------------------------------------------------------
  function paperWeek() {
    const wall = add("wall");
    const columns = NIGHTS.map((name, c) => {
      const column = document.createElement("div");
      column.className = "column";
      column.style.left = `${c * SLOT.column}px`;
      column.innerHTML =
        `<h3>${name}</h3>` +
        Array.from({ length: 6 }, (_, r) => {
          const pet = PETS[(c * 3 + r * 5 + ((c * r) % 3)) % PETS.length];
          return `<div class="slot" style="top: ${SLOT.first + r * SLOT.row}px"><div class="visit">${pet}</div></div>`;
        }).join("");
      wall.append(column);
      return column;
    });
    const slots = columns.map((column) => [...column.querySelectorAll(".slot")]);
    return { wall, columns, slots };
  }
  if (thumbnail) {
    const { wall, slots } = paperWeek();
    place(wall, { x: 1310 - GAP.column * SLOT.column * 1.32, y: 40, scale: 1.32 });
    const slot = slots[GAP.column][GAP.row];
    slot.classList.add("gap");
    slot.replaceChildren();
    add("night-back back").style.cssText = "width: 1298px";
    place(add("thumb", "Dec 24 just opened.<br />Who's next?"), { x: 90, y: 150 });
    const note = add("pill", "Sitslot: a holiday waitlist. Not built yet");
    note.style.fontSize = "50px";
    place(note, { x: 90, y: 850 });
    return;
  }

  const titles = (text, x, from, to) => {
    const element = add("title", text);
    updates.push((t) =>
      place(element, { x: x(t), y: 84 + (1 - ease(t, from, 0.4)) * 24, alpha: shown(t, from, to, 0.3) }),
    );
  };
  const { wall, columns, slots } = paperWeek();
  const [cancels, calls, asks] = cancel.lines;
  const gone = cancels.start + 0.9;
  const zoomAt = calls.start - 0.35;
  const ZOOM = 1.13;
  const wallAt = (t) => {
    const aside = ease(t, cancel.start, 0.7);
    const zoom = ease(t, zoomAt, 0.9);
    return {
      x: mix(mix(340, LEFT, aside), LEFT - GAP.column * SLOT.column * ZOOM, zoom),
      y: mix(240, 205, zoom),
      scale: mix(1, ZOOM, zoom),
    };
  };
  const leaving = slots[GAP.column][GAP.row];
  updates.push((t) => {
    place(wall, { ...wallAt(t), alpha: t < turn.start + 1.2 ? 1 : 0 });
    columns.forEach((column, c) => {
      const away = ease(t, zoomAt, 0.7);
      column.style.opacity = c === GAP.column ? 1 : 1 - away;
      slots[c].forEach((slot, r) => {
        // The week fills day by day, a little out of step.
        const visit = slot.firstElementChild;
        const from = 0.15 + c * 0.32 + r * 0.13 + ((c * 7 + r * 3) % 5) * 0.05;
        visit.style.transform = `scale(${Math.max(0, pop(t, from, 0.4)) * (t < from ? 0 : 1)})`;
      });
    });
    const visit = leaving.firstElementChild;
    const drop = clamp((t - gone) / 0.8);
    visit.classList.toggle("leaving", t > gone - 0.55);
    if (t > gone) {
      visit.style.transform = `translate(${drop * 60}px, ${drop * drop * 620}px) rotate(${drop * 38}deg)`;
      visit.style.opacity = 1 - ease(drop, 0.6, 0.4);
    } else visit.style.opacity = 1;
    leaving.classList.toggle("gap", t > gone);
    leaving.style.zIndex = 2;
  });
  titles(full.screen[0], () => 340, 0.1, cancel.start + 0.1);
  titles(cancel.screen[0], () => LEFT, cancel.start + 0.1, zoomAt);
  titles(cancel.screen[1], () => LEFT, zoomAt, asks.start - 0.2);

  // --- Daylight, spreading from the gap (the messages stay above it) ------------------------------------------------------
  function spread(className, from, origin, length = 1) {
    const element = add(`${className} back`);
    updates.push((t) => {
      const p = ease(t, from, length);
      const { x, y } = origin();
      place(element, { alpha: t < from ? 0 : 1 });
      element.style.clipPath = `circle(${p * 2250}px at ${x}px ${y}px)`;
    });
  }
  const gapAt = () => {
    const { x, y } = wallAt(turn.start);
    const inside = SLOT.first + GAP.row * SLOT.row + SLOT.h / 2;
    return { x: x + (GAP.column * SLOT.column + SLOT.w / 2) * ZOOM, y: y + inside * ZOOM };
  };
  // Questions sit under the daylight, messages over it.
  const said = (asks.end - asks.start) / 3;
  ["Who asked first?", "Who's a regular?", "Who still needs the day?"].forEach((text, i) => {
    const element = add("question", text);
    const from = asks.start + said * [0, 0.85, 1.75][i];
    updates.push((t) => {
      const alpha = shown(t, from, turn.start, 0.2);
      place(element, { x: 440 + (1 - ease(t, from, 0.35)) * 50, y: 330 + i * 170, alpha });
    });
  });
  spread("day-back", turn.start, gapAt);

  const first = add("bubble first", "<small>Client 3</small>So sorry, we have to cancel Dec 24.");
  updates.push((t) => {
    const from = cancel.start + 0.25;
    place(first, { x: 1390, y: 440 + (1 - pop(t, from, 0.4)) * 60, alpha: shown(t, from, zoomAt + 0.2, 0.25) });
  });

  // --- The lists the messages turn into -----------------------------------------------------------------------------------
  const LISTS = [
    ["Spring break", 1345, 110, 0],
    ["Thanksgiving", 1285, 225, 0],
    ["Christmas week", 1225, 340, 0],
  ];
  const lists = LISTS.map(([name, x, y, tilt], i) => {
    const lines = [260, 200, 290, 230, 180].map((w) => `<p><i></i><b style="width: ${w}px"></b></p>`).join("");
    const element = add("holiday", `<h3>${name}</h3>${lines}`);
    const from = turn.start + 0.45 + (i === 2 ? 0 : 0.9 + i * 0.12);
    updates.push((t) => {
      const p = ease(t, from, 0.6);
      place(element, {
        x: mix(1225, x, p),
        y: y + (1 - p) * 40,
        turn: tilt * p,
        alpha: p * (1 - ease(t, turn.end - 0.3, 0.3)),
      });
    });
    return element;
  });
  const listLines = [...lists[2].querySelectorAll("p")];
  const flyAt = (i) => turn.start + 0.5 + i * 0.13;
  updates.push((t) => listLines.forEach((line, i) => line.classList.toggle("on", t > flyAt(i) + 0.6)));

  const gapToEnd = (asks.start - 0.9 - calls.start) / (MESSAGES.length - 1);
  MESSAGES.forEach((message, i) => {
    const element = add(`bubble ${message.kind}`, `<small>${message.who}</small>${message.text}`);
    const from = calls.start + 0.1 + i * gapToEnd;
    updates.push((t) => {
      const fly = ease(t, flyAt(i), 0.7);
      const faded = ease(t, asks.start - 0.35, 0.35) - ease(t, turn.start, 0.3);
      place(element, {
        x: mix(message.x, 1265, fly),
        y: mix(message.y + (1 - pop(t, from, 0.4)) * 50, 485 + Math.min(i, 4) * 88, fly),
        turn: message.turn * (1 - fly),
        scale: mix(1, 0.4, fly),
        alpha: ease(t, from, 0.2) * (1 - faded) * (1 - ease(t, flyAt(i) + 0.5, 0.2)),
      });
    });
  });

  const brand = add("name", turn.screen[0]);
  const promise = add("promise", turn.screen[1]);
  const notYet = add("pill", turn.screen[2]);
  notYet.style.fontSize = "54px";
  updates.push((t) => {
    const out = 1 - ease(t, turn.end - 0.3, 0.3);
    const rise = (from) => ({ alpha: ease(t, from, 0.4) * out, up: (1 - ease(t, from, 0.5)) * 30 });
    const a = rise(turn.lines[0].start - 0.1);
    const b = rise(turn.lines[0].start + 0.7);
    const c = rise(turn.lines[1].start - 0.1);
    place(brand, { x: LEFT, y: 210 + a.up, alpha: a.alpha });
    place(promise, { x: LEFT + 6, y: 470 + b.up, alpha: b.alpha });
    place(notYet, { x: LEFT + 6, y: 710 + c.up, alpha: c.alpha });
  });

  // --- The plan: the words on the left ------------------------------------------------------------------------------------
  const plan = add("pill plan", "The plan: not built yet");
  updates.push((t) => place(plan, { x: LEFT, y: 100, alpha: shown(t, limit.start, end.start + 0.5) }));
  /** A step's heading, with one line under it per sentence, each from its time until the next. */
  function step(scene, times) {
    const heading = scene.screen[0];
    const element = add("step", `<h2>${heading}</h2>`);
    const height = element.firstElementChild.offsetHeight;
    updates.push((t) =>
      place(element, {
        x: LEFT,
        y: 215 + (1 - ease(t, scene.start, 0.45)) * 24,
        alpha: shown(t, scene.start, scene.end + 0.05, 0.3),
      }),
    );
    scene.screen.slice(1).forEach((text, i) => {
      const line = document.createElement("p");
      line.textContent = text;
      element.append(line);
      updates.push((t) => {
        const to = times[i + 1] ?? scene.end + 9;
        place(line, { y: height + 48 + (1 - ease(t, times[i], 0.4)) * 20, alpha: shown(t, times[i], to, 0.25) });
      });
    });
  }

  // A pet looks in from the corner, a new one for each step.
  [limit, order, offer, beside].forEach((scene, i) => {
    const element = add("pet", PETS[[0, 3, 2, 1][i]]);
    element.style.width = "300px";
    updates.push((t) => {
      const up = pop(t, scene.start + 0.3, 0.5) * (t < scene.start + 0.3 ? 0 : 1) - ease(t, scene.end - 0.3, 0.3);
      place(element, { x: 150, y: 1100 - 270 * up + Math.sin(t * 1.5) * 6, alpha: up > 0 ? 1 : 0 });
    });
  });

  const cells = () =>
    `<div class="days">${mockup.days.map(({ day }) => `<div class="cell">${day}<b></b><span></span></div>`).join("")}</div>`;
  const setCell = (cell, booked, note, name) => {
    write(cell.children[0], booked);
    write(cell.children[1], note);
    cell.className = `cell ${name}`;
  };
  const badge = (status) =>
    `<span class="badge ${{ "Offer sent": "sent", "Said yes": "yes" }[status] ?? ""}">${status}</span>`;
  const rowHtml = ({ client, about, dates, asked }) =>
    `<div><strong>${client}</strong><span class="soft">${about.replace("Regular", "<mark>Regular</mark>")}</span></div>
     <span>${dates}</span><span class="soft">Asked ${asked}</span><div style="display: grid"></div>`;

  // --- 1: the daily limit, and what clients see ----------------------------------------------------------------------------
  step(
    limit,
    limit.lines.map((line) => line.start - 0.1),
  );
  const [counted, ...rest] = mockup.counts.split(" · ");
  const week = labelled(
    `<div class="split"><p><strong>Sitslot</strong> ${mockup.product}</p><p class="soft">${mockup.business}</p></div>
     <p class="big" style="margin-top: 14px">${mockup.week}</p><p class="soft"><span>${counted}</span> · ${rest.join(" · ")}</p>${cells()}`,
  );
  const page = labelled(
    `<div class="split"><p class="big">${mockup.request}</p><p class="soft">${mockup.page}</p></div>
     <p style="margin-top: 8px">Dec 27: <strong>${mockup.open}</strong></p><p>${mockup.full}</p>
     <div class="fields">${mockup.fields.map((field) => `<p>${field}</p>`).join("")}</div><p class="lookalike">${mockup.send}</p>`,
  );
  week.querySelectorAll(".cell").forEach((cell) => setCell(cell, "0/6", "6 open", "open"));
  const weekHeight = week.offsetHeight;
  const pageHeight = page.offsetHeight;
  const together = (1080 - weekHeight - pageHeight - 30) / 2;
  const turnTo = limit.lines[1].start - 0.35;
  const sees = page.querySelector("strong");
  updates.push((t) => {
    const p = ease(t, turnTo, 0.7);
    const alpha = shown(t, limit.start, limit.end + 0.05);
    place(week, {
      x: RIGHT,
      y: mix((1080 - weekHeight) / 2, together, p) + (1 - ease(t, limit.start, 0.5)) * 40,
      alpha,
    });
    place(page, { x: RIGHT, y: together + weekHeight + 30 + (1 - p) * 160, alpha: p * alpha });
    const limitAt = limit.lines[0].start;
    week.querySelector(".body span").classList.toggle("lit", t > limitAt + 0.3 && t < turnTo);
    [...week.querySelectorAll(".cell")].forEach((cell, i) => {
      const goal = i === 6 ? 4 : 6;
      const count = Math.round(goal * clamp((t - limitAt - 0.3 - i * 0.12) / 1.3));
      // Before the cancellation, December 24 is as full as its neighbors.
      const note = count === 6 ? "Full" : `${6 - count} open`;
      setCell(cell, `${count}/6`, note, note === "Full" ? "" : "open");
    });
    sees.classList.toggle("lit", t > limit.lines[1].start + 0.9);
  });

  // --- 2: requests line up --------------------------------------------------------------------------------------------------
  step(
    order,
    order.lines.map((line) => line.start - 0.1),
  );
  const ROW = 134;
  const { waiting } = mockup;
  const queue = labelled(
    `<div class="split"><p class="big">${mockup.list}</p><p class="soft">${mockup.order}</p></div>
     <div class="rows" style="height: ${waiting.length * ROW}px">${waiting.map((_, i) => `<span class="rank" style="top: ${i * ROW + 44}px">${i + 1}</span>`).join("")}
     ${waiting.map((client) => `<div class="row" style="height: ${ROW - 8}px">${rowHtml(client)}</div>`).join("")}</div>`,
  );
  const queueRows = [...queue.querySelectorAll(".row")];
  // The order they asked in: Clients 22, 11, 25, 6 and 27.
  const byDate = [1, 3, 0, 2, 4];
  const sortAt = order.lines[0].start + 1.5;
  const lift = order.lines[1].start + 0.5;
  updates.push((t) => {
    const y = (1080 - queue.offsetHeight) / 2;
    place(queue, {
      x: RIGHT,
      y: y + (1 - ease(t, order.start, 0.5)) * 40,
      alpha: shown(t, order.start, order.end + 0.05),
    });
    queueRows.forEach((row, i) => {
      const from = order.start + 0.3 + byDate[i] * 0.22;
      const rise = ease(t, sortAt + (i < 2 ? i * 0.45 : 0), 0.8);
      let at = mix(byDate[i], i, i < 2 ? rise : ease(t, sortAt + 0.1, 1.1));
      let x = (1 - ease(t, from, 0.4)) * 260;
      // Client 27 is picked up and set down one place higher; Client 25 makes room.
      const held = ease(t, lift, 0.35) - ease(t, lift + 1.75, 0.4);
      const over = ease(t, lift + 0.5, 0.7);
      if (i === 4) {
        at -= over;
        x -= held * 14;
      }
      if (i === 3) at += over;
      place(row, { x, y: at * ROW + 2, alpha: ease(t, from, 0.3), turn: i === 4 ? held * -1.2 : 0 });
      row.style.zIndex = i === 4 && held > 0 ? 3 : i < 2 ? 2 : 1;
      row.style.boxShadow = i === 4 ? `0 ${12 * held}px ${36 * held}px oklch(0.3 0.03 160 / ${held * 35}%)` : "none";
      row.style.borderColor = i === 4 && held > 0.05 ? "var(--amber)" : "transparent";
      row.querySelector("mark")?.classList.toggle("on", t > sortAt - 0.5);
      write(row.lastElementChild, badge(i < 2 ? "Waiting" : waiting[i].status));
    });
  });
  const hand = add("tap");
  updates.push((t) => {
    const over = ease(t, lift + 0.5, 0.7);
    const base = (1080 - queue.offsetHeight) / 2 + queue.querySelector(".rows").offsetTop + 72;
    place(hand, { x: RIGHT + 760, y: base + (4 - over) * ROW + 40, alpha: shown(t, lift - 0.3, lift + 2.3, 0.25) });
  });

  // --- 3: the freed day goes down the list ------------------------------------------------------------------------------------
  step(offer, [offer.lines[0].start + 1.6, offer.lines[1].start - 0.1, offer.lines[2].start - 0.1]);
  const [frees, late, yes] = offer.lines;
  const freedAt = frees.start + 0.45;
  const send = frees.start + 1.6;
  const FLIGHT = 0.8;
  const unanswered = late.start + 1.3;
  const again = late.start + 1.9;
  const saysYes = yes.start + 0.55;
  const approve = yes.end - 0.35;
  const three = waiting.slice(0, 3);
  const OROW = 122;
  const live = labelled(
    `${cells().replace("days", "days top")}<div class="notice">${CLOCK}<p></p></div>
     <div class="rows" style="height: ${3 * OROW}px">${three
       .map(
         (client, i) =>
           `<span class="rank" style="top: ${i * OROW + 38}px">${i + 1}</span><div class="row" style="top: ${i * OROW + 2}px; height: ${OROW - 8}px">${rowHtml(client)}</div>`,
       )
       .join("")}</div>`,
  );
  live.querySelector(".days").style.marginTop = "0";
  const liveY = 36;
  const liveCells = [...live.querySelectorAll(".cell")];
  const liveRows = [...live.querySelectorAll(".row")];
  const notice = live.querySelector(".notice");
  const noticeText = notice.querySelector("p");
  updates.push((t) => {
    place(live, {
      x: RIGHT,
      y: liveY + (1 - ease(t, offer.start, 0.5)) * 40,
      alpha: shown(t, offer.start, offer.end + 0.05),
    });
    mockup.days.forEach(({ booked, note }, i) => {
      const filled = i === 3 && (t < freedAt || t > approve + 0.25);
      if (filled) setCell(liveCells[i], "6/6", "Full", "");
      else setCell(liveCells[i], booked, note, i === 3 ? "open freed" : note === "Full" ? "" : "open");
    });
    // 8 PM is the first offer's deadline, so the second offer doesn't repeat it.
    const waitsFor =
      t > again + FLIGHT
        ? `${mockup.cancelled} <strong>${three[1].client}</strong>. If there's no answer in time, it goes to the next.`
        : `${mockup.cancelled} <strong>${three[0].client}</strong>. If there's no answer by <span class="${t > late.start ? "lit" : ""}">8 PM</span>, it goes to the next.`;
    write(
      noticeText,
      t > approve + 0.25
        ? "<strong>Client 6</strong> said yes, and you approved. Dec 24 is full again."
        : t > send + FLIGHT
          ? waitsFor
          : "Client 3 cancelled Dec 24.",
    );
    notice.style.opacity = ease(t, freedAt + 0.2, 0.3);
    // From 2 PM to 8 PM while nobody answers.
    const hours = 2 + 6 * ease(t, late.start - 0.1, 1.4);
    notice.querySelector(".hour").setAttribute("transform", `rotate(${hours * 30} 50 50)`);
    notice.querySelector(".minute").setAttribute("transform", `rotate(${hours * 360} 50 50)`);
    const status = [
      t < send + FLIGHT ? "Waiting" : t < unanswered ? "Offer sent" : "No answer",
      t < again + FLIGHT ? "Waiting" : t < saysYes ? "Offer sent" : "Said yes",
      three[2].status,
    ];
    liveRows.forEach((row, i) => {
      write(row.lastElementChild, badge(status[i]));
      const on = (i === 0 && t > send + FLIGHT && t < unanswered) || (i === 1 && t > again + FLIGHT);
      row.style.background = on ? "var(--amber-soft)" : "var(--card)";
      row.style.opacity = i === 0 && t > unanswered ? 0.5 : 1;
    });
  });
  const mail = add("mail", ENVELOPE);
  const rowsTop = liveY + live.querySelector(".rows").offsetTop + live.querySelector(".body").offsetTop;
  const cellAt = { x: RIGHT + 38 + 3 * 151 - 6, y: liveY + 110 };
  const stop = (i) => ({ x: RIGHT + 640, y: rowsTop + i * OROW + 8 });
  updates.push((t) => {
    const p = ease(t, send, FLIGHT);
    const q = ease(t, again, FLIGHT);
    const [a, b] = [stop(0), stop(1)];
    place(mail, {
      x: mix(mix(cellAt.x, a.x, p), b.x, q) + Math.sin(q * Math.PI) * 90,
      y: mix(mix(cellAt.y, a.y, p), b.y, q) - Math.sin(p * Math.PI) * 30,
      turn: Math.sin(p * Math.PI) * 10 + Math.sin(q * Math.PI) * 8,
      alpha: shown(t, send - 0.3, send + FLIGHT + 0.15, 0.25) + shown(t, again - 0.3, again + FLIGHT + 0.15, 0.25),
    });
  });
  const decide = add("decide", `<p>Client 6 says yes to Dec 24.<br />Nothing is booked yet.</p><b>Approve</b>`);
  const finger = add("tap");
  updates.push((t) => {
    const p = pop(t, saysYes + 0.5, 0.45);
    const alpha = shown(t, saysYes + 0.5, offer.end + 0.05, 0.25);
    place(decide, { x: 770, y: 878 + (1 - p) * 70, alpha });
    const done = t > approve;
    write(
      decide.firstElementChild,
      done ? "You approved it.<br />Dec 24 is booked." : "Client 6 says yes to Dec 24.<br />Nothing is booked yet.",
    );
    write(decide.lastElementChild, done ? "Approved" : "Approve");
    decide.lastElementChild.className = done ? "done" : "";
    const down = ease(t, approve - 0.15, 0.15) * (1 - ease(t, approve, 0.2));
    place(finger, {
      x: 1640,
      y: 955 + (1 - ease(t, approve - 0.7, 0.45)) * 110,
      scale: 1 - 0.25 * down,
      alpha: shown(t, approve - 0.7, approve + 0.5, 0.2),
    });
  });

  // --- Beside the booking tool -------------------------------------------------------------------------------------------------
  const enters = beside.lines[0];
  step(beside, [enters.start]);
  const booked = labelled(
    `<div class="split"><p class="big">Client 6 · 1 dog</p><p class="big">Dec 24</p></div><p class="soft" style="font-size: 40px">You approved this visit</p>`,
  );
  const arrow = add("arrow", `${ARROW}<span>You enter it</span>`);
  const tool = add(
    "tool",
    `<div class="split"><p class="plain big">Your booking tool</p><p class="plain soft">Thu, Dec 24</p></div><p>Client 9 · 2 cats</p><p>Client 14 · 1 dog</p><p class="new"></p>`,
  );
  tool
    .querySelectorAll(".plain")
    .forEach((line) => (line.style.cssText = "display: block; height: auto; margin: 0; padding: 0; background: none"));
  const entry = "Client 6 · 1 dog";
  updates.push((t) => {
    const alpha = (from) => shown(t, from, beside.end + 0.6);
    place(booked, { x: RIGHT, y: 130 + (1 - ease(t, beside.start, 0.5)) * 30, alpha: alpha(beside.start) });
    place(arrow, { x: RIGHT + 420, y: 420, alpha: alpha(beside.start + 0.8) });
    place(tool, { x: RIGHT, y: 540 + (1 - ease(t, beside.start + 0.25, 0.5)) * 30, alpha: alpha(beside.start + 0.25) });
    const typed = Math.floor(entry.length * clamp((t - enters.start - 0.5) / 1.5));
    write(tool.lastElementChild, typed < entry.length ? `${entry.slice(0, typed)}|` : entry);
  });

  // --- The end --------------------------------------------------------------------------------------------------------------------
  spread("night-back", end.start, () => ({ x: 1270, y: 830 }), 0.9);
  const card = add(
    "end",
    `<p class="name">${end.screen[0]}</p><p class="what">${end.screen[1]}</p><p class="pill">${end.screen[2]}</p><p class="address">${address}</p>`,
  );
  updates.push((t) => {
    place(card, { y: 80, alpha: t < end.start ? 0 : 1 });
    const from = [end.start + 0.4, end.start + 1.1, end.start + 2.1, end.lines[1].start + 1.1];
    [...card.children].forEach((line, i) => {
      line.style.opacity = ease(t, from[i], 0.4);
      line.style.transform = `translateY(${(1 - ease(t, from[i], 0.5)) * 26}px)`;
    });
  });
  PETS.forEach((pet, i) => {
    const element = add("pet", pet);
    element.style.width = "190px";
    const from = end.start + 0.7 + i * 0.13;
    updates.push((t) => {
      const nod = Math.sin((t - from) * 1.6 + i * 1.3) * 7;
      place(element, {
        x: 95 + i * 220,
        y: 1090 - 175 * (t < from ? 0 : pop(t, from, 0.5)) + nod,
        alpha: t < from ? 0 : 1,
      });
    });
  });

  window.seek = (t) => updates.forEach((update) => update(t));
};
