/**
 * Hall jokes after Brian's 2026-12-04 answers (src/modules/hall-jokes.js; PR #165): GANITOR is off Day 1, the wanted
 * poster is out, Hypo-Alien-Genic stays, the memorial plaque is on the Day 2 hallway's wall. At phone size:
 *   1. The first morning has no GANITOR lines.
 *   2. "Why can YOUR hair be here?" / "Goat hair. Hypo-Alien-Genic." play right after the TV story's "Now" card; Mops glows.
 *   3. The plaque is drawn on the Day 2 hallway's wall at the lunch; the poster is gone; the locked picture is untouched.
 *   4. LOOK · plaque opens the card; once it closes Squatch says a line, the plaque glowing soft white (Brian 2026-12-08,
 *      "1, 2, 13, 14, 16"): look 1 "The Great Wookie Clog. Never forget.", look 2 "It's a framed hairball. The size of a
 *      beanbag.", look 3 and 4 "Still a framed hairball."; ↺ brings back the count of the step, the chapter reset clears it.
 *   SSQ_PORT_OFFSET=4000 node tests/hall-jokes.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";
import { HALL_JOKE_LINES, PLAQUE_LINES, plaqueLine } from "../src/modules/hall-jokes-lines.js";
import { PLAQUE, PLAQUE_WORDS, HALL_PHOTOS, HALL_WALL, drawPlaqueAt } from "../src/modules/hall-jokes-art.js";

const W = Object.fromEntries(HALL_JOKE_LINES.map((l) => [l.id, l.text]));
const g = await startGame({ port: 9930, name: "hall-jokes" });
g.check("only the two Hypo-Alien-Genic lines are in the hall jokes, in Brian's words", HALL_JOKE_LINES.length === 2 && W["sq-why-hair"] === "Why can YOUR hair be here?" && W["mops-hypo"] === "Goat hair. Hypo-Alien-Genic.");
const PL = ["The Great Wookie Clog. Never forget.", "It's a framed hairball. The size of a beanbag.", "Still a framed hairball."];
g.check("the plaque's three lines are Brian's picks 13, 14, 16, word for word, Squatch's, approved 2026-12-08", PLAQUE_LINES.length === 3 && PLAQUE_LINES.every((l, i) => l.text === PL[i] && l.who === "sq" && l.status === "approved" && /2026-12-08/.test(l.source) && /1, 2, 13, 14, 16/.test(l.source)), PLAQUE_LINES);
g.check("the plaque's line by look: 13, 14, 16, then 16 again and again", [1, 2, 3, 4, 9].map((n) => plaqueLine(n).text).join("|") === [PL[0], PL[1], PL[2], PL[2], PL[2]].join("|"));
const src = readFileSync(join(root, "src", "modules", "hall-jokes.js"), "utf8");
g.check("no poster and no Ganitor steps in the module", !/POSTER|ganitorSteps|drawWantedPoster/.test(src.replace(/\/\*[\s\S]*?\*\//g, "")));
g.check("the plaque's words are Brian's four lines, one per line, no full stop", PLAQUE_WORDS.join("|") === "IN LOVING MEMORY|FUR IS MURDER|Air Scrubber 4|Never forget");

// ---- 1. the first morning has no GANITOR lines
const { page, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
const morning = await page.evaluate(async () => {
  const ss = window.__ss, n = ss.op, out = [], until = performance.now() + 60000;
  let last = "";
  for (let i = 0; i < 6000 && performance.now() < until; i++) {
    if (n.cur && n.cur.k === "bub" && n.cur.b && n.cur.b.text !== last) {
      last = n.cur.b.text;
      out.push(last);
      if (/Floating in space! It's our/.test(last)) break;
    }
    if (n.cur && ["card", "bub", "wait", "cutaway", "tapwait"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
    ss.tick(0.05);
    if (n.cur && n.cur.k === "until") await new Promise((ok) => setTimeout(ok, 15));
  }
  return out;
});
g.check("1. the morning reaches Mops's song line with no GANITOR lines", morning.some((t) => /Floating in space! It's our/.test(t)) && !morning.some((t) => /GANITOR|Goat janitor/.test(t)), morning);

// ---- 2. after the TV story
const tvPage = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const tv = tvPage.page;
await tv.evaluate(() => window.__ss.lockedReady);
await tv.evaluate(() => (window.requestAnimationFrame = () => 0));
const tvRun = await tv.evaluate(async () => {
  const ss = window.__ss,
    n = ss.op,
    seq = [],
    glow = {};
  n.q = [];
  n.cur = null;
  window.SSQ.engine().tvStory();
  let last = "",
    lastCard = "";
  const until = performance.now() + 60000;
  for (let i = 0; i < 6000 && performance.now() < until; i++) {
    const c = n.cur;
    if (c && c.k === "card" && c.text !== lastCard) ((lastCard = c.text), seq.push("card: " + c.text));
    if (c && c.k === "bub" && c.b && c.b.text !== last) {
      last = c.b.text;
      seq.push(c.b.who + ": " + last);
      ss.drawFrame();
      const d = window.SSQ.eggDrawn("hall-jokes");
      d && (glow[last] = d);
    }
    if (/Tell me about when we first met/.test(last)) break;
    if (c && ["card", "bub", "wait", "cutaway", "tapwait", "panel"].includes(c.k)) ((n.bt = 1), ss.opTap());
    ss.tick(0.05);
    if (c && c.k === "until") await new Promise((ok) => setTimeout(ok, 5));
  }
  return { seq, glow };
});
const si = tvRun.seq.findIndex((s) => s === "sq: " + W["sq-why-hair"]);
const nowI = tvRun.seq.findIndex((s) => s === "card: Now");
g.check("2. the TV story reaches the bedtime story", tvRun.seq.some((s) => /Tell me about when we first met/.test(s)), tvRun.seq);
g.check("2. right after the \"Now\" card: Squatch \"Why can YOUR hair be here?\", then Mops \"Goat hair. Hypo-Alien-Genic.\", then what the evening already had (Mops's \"No more costumes. Ever.\") and the bedtime story", nowI >= 0 && si === nowI + 1 && tvRun.seq[si + 1] === "mops: " + W["mops-hypo"] && tvRun.seq[si + 2] === "mops: No more costumes. Ever." && /Tell me about when we first met/.test(tvRun.seq[si + 3]), tvRun.seq);
g.check("2. Mops glows (soft white) while each line is up", !!tvRun.glow[W["sq-why-hair"]] && !!tvRun.glow[W["mops-hypo"]] && tvRun.glow[W["mops-hypo"]].thing === "body" && tvRun.glow[W["mops-hypo"]].box.x1 - tvRun.glow[W["mops-hypo"]].box.x0 > 20, tvRun.glow);
const bay = readFileSync(join(root, "src", "modules", "loading-bay-lines.js"), "utf8");
g.check("2. \"What's the difference between fur and hair?\" / \"Paperwork.\" stays once, later, on the walk home from the bay", (bay.match(/What's the difference between fur and hair\?/g) || []).length === 1 && (bay.match(/"Paperwork\."/g) || []).length === 1);
// ---- 3. the hallway at the lunch
const hp = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const hall = hp.page;
await hall.evaluate(() => window.__ss.lockedReady);
await sleep(800);
await hall.evaluate(() => (window.requestAnimationFrame = () => 0));
const hs = await hall.evaluate(() => {
  const ss = window.__ss, n = ss.op, lu = window.SSQ.beat("ch1-lunch");
  const tick = (s) => { for (let i = 0; i < Math.round(s / 0.05); i++) ss.tick(0.05); };
  ss.ch1JumpBeat(22); window.SSQ.beat("ch1-home-morning").jump("lunch"); tick(0.3); lu.jump("give"); tick(0.6);
  ss.drawFrame();
  return { room: n.room, step: n.ch1Lunch && n.ch1Lunch.step };
});
g.check("3. in the hallway at the lunch's give step", hs.room === "passage" && hs.step === "give", hs);
const px = await hall.evaluate((P) => {
  const cv = [...document.querySelectorAll("canvas")].filter((c) => c.style.zIndex !== "2147483000").sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0];
  const k = cv.width / 960, d = cv.getContext("2d").getImageData(Math.round(P.x0 * k), Math.round(P.y0 * k), Math.round((P.x1 - P.x0) * k), Math.round((P.y1 - P.y0) * k)).data;
  let brown = 0, pink = 0, n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) { if (Math.abs(d[i] - 0x5a) < 8 && Math.abs(d[i + 1] - 0x3a) < 8 && Math.abs(d[i + 2] - 0x22) < 8) brown++; if (d[i] > 225 && d[i + 1] > 165 && d[i + 1] < 200 && d[i + 2] > 150 && d[i + 2] < 185) pink++; }
  return { brown: brown / n, pink: pink / n };
}, PLAQUE);
g.check("3. the plaque is drawn on the wall (brown frame, pink FUR IS MURDER)", px.brown > 0.1 && px.pink > 0.005, px);
// the plaque is inside the wall and clear of the Employee of the Month photos (boxes), and the photos really sit where HALL_PHOTOS says
const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
g.check("3. the plaque box is inside the wall (below its top edge, above the floor line)", PLAQUE.x0 >= HALL_WALL.x0 + 8 && PLAQUE.x1 <= HALL_WALL.x1 - 8 && PLAQUE.y0 >= HALL_WALL.y0 + 8 && PLAQUE.y1 <= HALL_WALL.y1 - 8, { PLAQUE, HALL_WALL });
g.check("3. the plaque box does not touch the photos' box (30 px or more apart)", !hit({ x0: PLAQUE.x0 - 30, y0: PLAQUE.y0 - 30, x1: PLAQUE.x1 + 30, y1: PLAQUE.y1 + 30 }, HALL_PHOTOS), { PLAQUE, HALL_PHOTOS });
const seen = await hall.evaluate((P, Wl) => {
  const cv = [...document.querySelectorAll("canvas")].filter((c) => c.style.zIndex !== "2147483000").sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0];
  const k = cv.width / 960, d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
  const at = (x, y) => { const i = (Math.round(y * k) * cv.width + Math.round(x * k)) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  const w = at(100, 100), out = { x0: 999, y0: 999, x1: 0, y1: 0, n: 0 };
  for (let y = Wl.y0 + 8; y < Wl.y1 - 4; y++) for (let x = Wl.x0 + 12; x < Wl.x1 - 12; x++) {
    if (x >= P.x0 - 6 && x <= P.x1 + 6 && y >= P.y0 - 6 && y <= P.y1 + 6) continue;
    const p = at(x, y);
    if (Math.abs(p[0] - w[0]) + Math.abs(p[1] - w[1]) + Math.abs(p[2] - w[2]) > 24) { out.n++; out.x0 = Math.min(out.x0, x); out.y0 = Math.min(out.y0, y); out.x1 = Math.max(out.x1, x); out.y1 = Math.max(out.y1, y); }
  }
  return out;
}, PLAQUE, HALL_WALL);
g.check("3. outside the plaque the wall shows only the photos and their title, where HALL_PHOTOS says", seen.n > 1000 && Math.abs(seen.x0 - HALL_PHOTOS.x0) <= 3 && Math.abs(seen.x1 - HALL_PHOTOS.x1) <= 3 && Math.abs(seen.y0 - HALL_PHOTOS.y0) <= 3 && Math.abs(seen.y1 - HALL_PHOTOS.y1) <= 3, seen);
// ---- 4. LOOK · plaque: the prompt, the card, closing it, a tap on the plaque, ↺
const look = await hall.evaluate((P) => {
  const ss = window.__ss, n = ss.op, lu = window.SSQ.beat("ch1-lunch");
  const tick = (s) => { for (let i = 0; i < Math.round(s / 0.05); i++) ss.tick(0.05); };
  const offer = () => { const o = ss.offerNow(); return o ? o.verb + " · " + o.cap : null; };
  const card = () => document.querySelector('canvas[aria-label="plaque"]');
  const out = {};
  const wall = (x, y) => { n.sq.x = x; n.sq.y = y; tick(0.1); };
  wall(806, 320); out.near = offer(); out.spots = lu.spots().map((q) => q.id + (q.extra ? "+extra" : ""));
  wall(590, 440); out.goalWins = offer();
  wall(120, 420); out.far = offer();
  wall(806, 320);
  const first = ss.offerNow(); first && first.f(); tick(0.3); ss.drawFrame();
  out.cardOpen = !!card(); out.ctrlDuring = n.ctrl; out.stepDuring = n.ch1Lunch.step; out.bubble = !!(n.cur && n.cur.k === "bub");
  card() && card().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 20, clientY: 300 }));
  tick(0.3); ss.drawFrame(); out.cardAfterTap = !!card(); out.line1 = n.cur && n.cur.b ? { text: n.cur.b.text, who: n.cur.b.who } : null; out.ctrlLine = n.ctrl; out.glow1 = window.SSQ.eggState("hall-jokes", "plaqueGlow");
  n.bt = 1; ss.opTap(); tick(0.3); ss.drawFrame(); out.glowAfter = window.SSQ.eggState("hall-jokes", "plaqueGlow");
  out.ctrlAfter = n.ctrl; out.stepAfter = n.ch1Lunch.step; out.room = n.room; out.curAfter = n.cur ? n.cur.k : null;
  // a tap on the plaque itself, in reach, opens the same card
  ss.tapAt((P.x0 + P.x1) / 2, (P.y0 + P.y1) / 2); tick(0.3); out.tapOpens = !!card();
  // ↺ (the steps cleared) shuts it and gives control back
  n.q = []; n.cur = null; tick(0.2); ss.drawFrame(); out.afterReset = !!card(); out.ctrlReset = n.ctrl;
  wall(120, 420); out.farAgain = offer();
  return out;
}, PLAQUE);
g.check("4. near the plaque the big button reads LOOK · plaque, an optional extra after the goal's own spot", look.near === "LOOK · plaque" && look.spots[0] === "lu-give" && look.spots[1] === "lu-plaque+extra", look);
g.check("4. the goal wins the button at Mops (GIVE · lunch), and far from both nothing is offered", look.goalWins === "GIVE · lunch" && look.far === null && look.farAgain === null, look);
g.check("4. pressing it opens the plaque card, no bubble, the lunch step unchanged", look.cardOpen && !look.ctrlDuring && look.stepDuring === "give" && !look.bubble, look);
g.check("4. a tap closes the card; Squatch says \"The Great Wookie Clog. Never forget.\" (the first look), control still off", !look.cardAfterTap && !!look.line1 && look.line1.text === PL[0] && look.line1.who === "sq" && !look.ctrlLine, look);
g.check("4. the plaque glows soft white (its box) while the line is up, and not after", !!look.glow1 && ["x0", "y0", "x1", "y1"].every((q) => look.glow1.box[q] === PLAQUE[q]) && look.glow1.line === PL[0] && !look.glowAfter, look);
g.check("4. NEXT: control is back, nothing up, the same step, still in the hallway", look.ctrlAfter && !look.curAfter && look.stepAfter === "give" && look.room === "passage", look);
g.check("4. a tap on the plaque itself, in reach, opens it too", look.tapOpens, look);
g.check("4. ↺ (steps cleared) shuts the card and gives control back", !look.afterReset && look.ctrlReset, look);
// the card's words: draw the card's drawing on a recording context; the text it writes is the plaque's four lines, exactly
const said = [];
const rec = new Proxy({}, { get: (t, k) => (k === "fillText" ? (txt) => said.push(txt) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
drawPlaqueAt(rec, 100, 100, 3);
g.check("4. the card writes exactly the four words, nothing else", said.join("|") === PLAQUE_WORDS.join("|"), said);
// each way of closing it, the real chapter reset, a scene change, and no yellow on the card
const more = await hall.evaluate(() => {
  const ss = window.__ss, n = ss.op, lu = window.SSQ.beat("ch1-lunch"), E = window.SSQ.engine();
  const tick = (s) => { for (let i = 0; i < Math.round(s / 0.05); i++) ss.tick(0.05); };
  const card = () => document.querySelector('canvas[aria-label="plaque"]');
  const reset = () => { E.resetChapter(); tick(0.2); ss.ch1JumpBeat(22); window.SSQ.beat("ch1-home-morning").jump("lunch"); tick(0.3); lu.jump("give"); tick(0.6); n.sq.x = 806; n.sq.y = 320; tick(0.2); };
  const open = () => { n.sq.x = 806; n.sq.y = 320; tick(0.1); const o = ss.offerNow(); o && o.f(); tick(0.2); return !!card(); };
  const out = { keys: {} };
  reset();
  for (const code of ["Enter", "Space", "Escape"]) {
    const was = open();
    document.body.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true, cancelable: true })); // (a real key starts at the page body, so the card's window capture hears it first)
    tick(0.3);
    const closed = !card(), line = n.cur && n.cur.b ? n.cur.b.text : "";
    n.bt = 1; ss.opTap(); tick(0.3); // NEXT past his line
    out.keys[code] = { was, closed, line, ctrl: n.ctrl, step: n.ch1Lunch && n.ch1Lunch.step };
  }
  // yellow on the card (pale or strong): none
  open();
  const cv = card(), d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
  let yellow = 0, nonBlank = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i] > 225 && d[i + 1] > 180 && d[i + 2] < 120 && d[i] - d[i + 2] > 110) yellow++; if (d[i + 3] > 0) nonBlank++; }
  out.yellow = yellow; out.nonBlank = nonBlank;
  // the real chapter reset with the card open
  out.resetOpen = !!card();
  E.resetChapter(); tick(0.3); ss.drawFrame();
  out.afterChapterReset = !!card(); out.ctrlAfterChapterReset = n.ctrl;
  // a scene change with the card open
  reset(); out.reopened = open();
  ss.ch1JumpBeat(5); tick(0.3); ss.drawFrame();
  out.afterJump = !!card(); out.ctrlAfterJump = n.ctrl;
  return out;
});
g.check("4. Enter, Space and Escape each close the card, his line follows (looks 1, 2, 3 after the chapter reset: 13, 14, 16), then control back, same step", ["Enter", "Space", "Escape"].every((k) => more.keys[k].was && more.keys[k].closed && more.keys[k].ctrl && more.keys[k].step === "give") && [more.keys.Enter.line, more.keys.Space.line, more.keys.Escape.line].join("|") === [PL[0], PL[1], PL[2]].join("|"), more.keys);
g.check("4. the card has no yellow", more.nonBlank > 1000 && more.yellow === 0, { yellow: more.yellow, nonBlank: more.nonBlank });
g.check("4. the real chapter reset (resetChapter) shuts the open card and gives control back", more.resetOpen && !more.afterChapterReset, more);
g.check("4. a jump to another scene shuts the open card", more.reopened && !more.afterJump, more);
// 5. the lines in turn: four looks in a row say 13, 14, 16, 16, each by the button, the card closed by a tap, then NEXT;
// ↺ brings back the count the step started with; the chapter reset starts over at 13
const cycle = await hall.evaluate(() => {
  const ss = window.__ss, n = ss.op, lu = window.SSQ.beat("ch1-lunch"), E = window.SSQ.engine();
  const tick = (s) => { for (let i = 0; i < Math.round(s / 0.05); i++) ss.tick(0.05); };
  const card = () => document.querySelector('canvas[aria-label="plaque"]');
  const reset = () => { E.resetChapter(); tick(0.2); ss.ch1JumpBeat(22); window.SSQ.beat("ch1-home-morning").jump("lunch"); tick(0.3); lu.jump("give"); tick(0.6); n.sq.x = 806; n.sq.y = 320; tick(0.2); };
  const lookOnce = () => {
    n.sq.x = 806; n.sq.y = 320; tick(0.1);
    const o = ss.offerNow(); o && o.verb === "LOOK" && o.f(); tick(0.2);
    card() && card().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 20, clientY: 300 }));
    tick(0.3); ss.drawFrame();
    const line = n.cur && n.cur.b ? n.cur.b.text : "", glow = window.SSQ.eggState("hall-jokes", "plaqueGlow");
    n.bt = 1; ss.opTap(); tick(0.3);
    return { line, glow: !!glow, ctrl: n.ctrl, count: n.ch1Lunch && n.ch1Lunch.plaqueLooks };
  };
  const out = {};
  reset();
  out.four = [lookOnce(), lookOnce(), lookOnce(), lookOnce()];
  // ↺: the step starts over with the count it had when the step began (none: the looks were all on this step)
  ss.sectionReset(); tick(0.6);
  out.afterRestart = { step: n.ch1Lunch && n.ch1Lunch.step, count: n.ch1Lunch && n.ch1Lunch.plaqueLooks };
  lu.jump("give"); tick(0.6);
  out.firstAfterRestart = lookOnce();
  // the chapter reset clears it
  reset();
  out.afterChapterReset = n.ch1Lunch && n.ch1Lunch.plaqueLooks;
  out.firstAfterChapterReset = lookOnce();
  return out;
});
g.check("5. four looks in a row say 13, 14, 16, 16, each with the plaque glowing, control back after each", cycle.four.map((q) => q.line).join("|") === [PL[0], PL[1], PL[2], PL[2]].join("|") && cycle.four.every((q) => q.glow && q.ctrl) && cycle.four.map((q) => q.count).join(",") === "1,2,3,4", cycle.four);
g.check("5. ↺ brings back the lunch's state from the step's start, so the next look is the first line again", !cycle.afterRestart.count && cycle.firstAfterRestart.line === PL[0], cycle);
g.check("5. the chapter reset starts the looks over: the next look is \"The Great Wookie Clog. Never forget.\"", !cycle.afterChapterReset && cycle.firstAfterChapterReset.line === PL[0], cycle);
const cp = await import("node:child_process");
const lockedDiff = cp.execFileSync("git", ["-C", root, "diff", "--name-only", "--diff-filter=MDR", "origin/main...HEAD", "--", "docs/locked-rooms/*.png"]).toString().trim(); // a new locked version is a new file (allowed); an existing picture changed, deleted or renamed is not
const lockedDirty = cp.execFileSync("git", ["-C", root, "status", "--porcelain", "docs/locked-rooms"]).toString();
g.check("no existing locked room picture is changed, deleted or renamed against origin/main (a new locked version is a new file), and nothing in docs/locked-rooms is uncommitted", lockedDiff === "" && lockedDirty.trim() === "", { lockedDiff, lockedDirty });
g.check("no page errors", errors.length === 0 && tvPage.errors.length === 0 && hp.errors.length === 0, [...errors, ...tvPage.errors, ...hp.errors]);
await g.finish("hall-jokes");
