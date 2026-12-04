/**
 * The three old hall jokes, back (src/modules/hall-jokes.js; Brian 2026-12-01, "Let's try them all"; the words are the
 * originals in src/modules/hall-jokes-lines.js, from commit 29e72eb5^). Checks, at phone size:
 *   1. "What's a GANITOR?" / "Goat janitor. First and only. They had to invent a word." play in the first morning, in
 *      that order and speakers, after the beard wash and before Mops's song line; Mops's GANITOR name tag glows soft
 *      white (a white glow, no yellow) while either line is up and not otherwise.
 *   2. "Why can YOUR hair be here?" / "Goat hair. Hypo-Alien-Genic." play right after the TV story's "Now" card, before
 *      the bedtime story, Squatch then Mops; Mops glows while they are up. The later "What's the difference between fur
 *      and hair?" / "Paperwork." (the walk home from the bay) is still in the bay's lines, once.
 *   3. The wanted poster and the plaque are on the Day 2 hallway's wall while Squatch gives the lunch; a tap on the poster
 *      says "That's not even a good drawing.", the next "REWARD: 1 free air filter. Rude."; a tap on the plaque says the
 *      two plaque lines, the next "Still a framed hairball."; each glows white while its line is up; no yellow; no finger
 *      margin; not offered in the hall, not while a bubble is up, not as the goal; the picture of the room is unchanged.
 *   4. The words are exactly the originals, every line approved, and no other line was added.
 *   SSQ_PORT_OFFSET=4000 node tests/hall-jokes.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";
import { HALL_JOKE_LINES } from "../src/modules/hall-jokes-lines.js";
import { POSTER, PLAQUE } from "../src/modules/hall-jokes-art.js";

const W = Object.fromEntries(HALL_JOKE_LINES.map((l) => [l.id, l.text]));
const g = await startGame({ port: 9930, name: "hall-jokes" });

// ---- the words
const ORIGINAL = {
  "sq-whats-ganitor": "What's a GANITOR?",
  "mops-goat-janitor": "Goat janitor. First and only. They had to invent a word.",
  "sq-why-hair": "Why can YOUR hair be here?",
  "mops-hypo": "Goat hair. Hypo-Alien-Genic.",
  "sq-poster-drawing": "That's not even a good drawing.",
  "sq-poster-reward": "REWARD: 1 free air filter. Rude.",
  "sq-plaque-1": '"The Great Wookie Clog. Never forget."',
  "sq-plaque-2": "It's a framed hairball. The size of a beanbag.",
  "sq-plaque-again": "Still a framed hairball.",
};
g.check("4. the words are the originals, character for character, and no other line is in the file", Object.keys(ORIGINAL).length === HALL_JOKE_LINES.length && Object.entries(ORIGINAL).every(([k, v]) => W[k] === v), W);
g.check("4. every line is approved and names Brian's yes", HALL_JOKE_LINES.every((l) => l.status === "approved" && /Brian 2026-12-01/.test(l.source)));
g.check("4. the speakers are the originals (Squatch asks, Mops answers; Squatch reads the poster and the plaque)", HALL_JOKE_LINES.every((l) => l.who === (["mops-goat-janitor", "mops-hypo"].includes(l.id) ? "mops" : "sq")));
const art = readFileSync(join(root, "src", "modules", "hall-jokes.js"), "utf8");
g.check("the module draws no yellow: no goal outline, no goal mark, only the soft white glow", !/drawGoalOutline|OUTLINE|markGoal|ch1Chip|#ffcf3a|#ffd/i.test(art) && /drawNamedGlow/.test(art));

const { page, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));

// Taps NEXT through the morning's own steps, recording each bubble and what glows; stops at the bubble that says `stopAt`.
const morning = await page.evaluate(async () => {
  const ss = window.__ss,
    n = ss.op,
    out = [],
    until = performance.now() + 60000;
  let last = "",
    glowAt = {};
  for (let i = 0; i < 6000 && performance.now() < until; i++) {
    if (n.cur && n.cur.k === "bub" && n.cur.b && n.cur.b.text !== last) {
      last = n.cur.b.text;
      out.push({ who: n.cur.b.who, text: last });
      ss.drawFrame();
      const d = window.SSQ.eggDrawn("hall-jokes");
      d && (glowAt[last] = d);
      if (/Floating in space! It's our/.test(last)) break;
    }
    if (n.cur && ["card", "bub", "wait", "cutaway", "tapwait"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
    ss.tick(0.05);
    if (n.cur && n.cur.k === "until") await new Promise((ok) => setTimeout(ok, 15));
  }
  return { out, glowAt };
});
const said = morning.out.map((b) => b.who + ": " + b.text);
const gi = morning.out.findIndex((b) => b.text === W["sq-whats-ganitor"]);
g.check("1. the first morning reaches Mops's song line", morning.out.some((b) => /Floating in space! It's our/.test(b.text)), said);
g.check("1. Squatch asks \"What's a GANITOR?\" and Mops answers, in that order, one bubble each", gi >= 0 && morning.out[gi].who === "sq" && morning.out[gi + 1] && morning.out[gi + 1].who === "mops" && morning.out[gi + 1].text === W["mops-goat-janitor"], said);
g.check("1. it comes after the speaker's song line and before Mops's song line (the wash is between them), never before \"Party?\"", gi > morning.out.findIndex((b) => b.text === "Party?") && gi + 2 < morning.out.length && /Floating in space! It's our/.test(morning.out[gi + 2].text) && morning.out.findIndex((b) => /classic hit/.test(b.text)) < gi, said);
g.check("1. each line is said once", morning.out.filter((b) => b.text === W["sq-whats-ganitor"]).length === 1 && morning.out.filter((b) => b.text === W["mops-goat-janitor"]).length === 1);
const ga = morning.glowAt[W["sq-whats-ganitor"]],
  gb = morning.glowAt[W["mops-goat-janitor"]];
g.check("1. Mops's name tag has the soft white glow while each line is up (a small box on Mops, not the whole picture)", !!ga && !!gb && ga.thing === "tag" && gb.thing === "tag" && ga.box.x1 - ga.box.x0 > 8 && ga.box.x1 - ga.box.x0 < 90 && ga.box.y1 - ga.box.y0 > 4 && ga.box.y1 - ga.box.y0 < 50, { ga, gb });
g.check("1. nothing else in the morning has that glow", Object.keys(morning.glowAt).every((t) => t === W["sq-whats-ganitor"] || t === W["mops-goat-janitor"]), Object.keys(morning.glowAt));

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

// ---- 3. the hallway
const hp = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const hall = hp.page;
await hall.evaluate(() => window.__ss.lockedReady);
await sleep(800);
await hall.evaluate(() => (window.requestAnimationFrame = () => 0));
const H = `
  const ss = window.__ss, n = ss.op, lu = window.SSQ.beat("ch1-lunch");
  const tick = (s) => { for (let i = 0; i < Math.round(s / 0.05); i++) ss.tick(0.05); };
  const next = () => ((n.bt = 1), ss.opTap());
`;
const play = (body) => hall.evaluate(new Function(H + body));
// A real tap on the page where game position (x, y) is drawn.
async function realTap(x, y) {
  const p = await hall.evaluate((x, y) => {
    const cv = [...document.querySelectorAll("canvas")].filter((c) => c.style.zIndex !== "2147483000").sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0],
      r = cv.getBoundingClientRect();
    return { x: r.left + (x * r.width) / 960, y: r.top + (y * r.height) / 640 };
  }, x, y);
  await hall.touchscreen.tap(p.x, p.y);
}
const tick1 = (k = 4) => hall.evaluate((k) => { for (let i = 0; i < k; i++) window.__ss.tick(0.05); window.__ss.drawFrame(); }, k);
const state = () => hall.evaluate(() => {
  const n = window.__ss.op;
  return { room: n.room, bub: n.cur && n.cur.k === "bub" ? n.cur.b.text : null, ctrl: !!n.ctrl, glow: window.SSQ.eggDrawn("hall-jokes"), looks: window.SSQ.eggState("hall-jokes", "looks"), step: n.ch1Lunch && n.ch1Lunch.step };
});
await play(`ss.ch1JumpBeat(22); window.SSQ.beat("ch1-home-morning").jump("lunch"); tick(0.3); lu.jump("give"); tick(0.6);`);
await tick1(6);
let s0 = await state();
g.check("3. in the hallway at the lunch's give step, with control, nothing up", s0.room === "passage" && s0.step === "give" && s0.ctrl && s0.bub === null, s0);

// pixels: the poster's and the plaque's boxes are painted (cream sheet, gold frame); the glow is white, no yellow
const px = (box) => hall.evaluate((box) => {
  const cv = [...document.querySelectorAll("canvas")].filter((c) => c.style.zIndex !== "2147483000").sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0];
  const c = cv.getContext("2d"),
    k = cv.width / 960,
    d = c.getImageData(Math.round(box.x0 * k), Math.round(box.y0 * k), Math.round((box.x1 - box.x0) * k), Math.round((box.y1 - box.y0) * k)).data;
  let cream = 0, gold = 0, red = 0, n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    r > 240 && gg > 225 && gg < 250 && b > 190 && b < 225 && cream++;
    r > 185 && r < 215 && gg > 150 && gg < 180 && b < 70 && gold++;
    r > 170 && gg < 60 && b < 60 && red++;
  }
  return { cream: cream / n, gold: gold / n, red: red / n };
}, box);
const pp = await px(POSTER),
  pl = await px(PLAQUE);
g.check("3. the wanted poster is drawn on the wall (cream sheet, red WANTED)", pp.cream > 0.2 && pp.red > 0.002, pp);
g.check("3. the plaque is drawn on the wall (gold frame round a cream card)", pl.gold > 0.08, pl);

// a tap 8 px off the poster is no look (no finger margin)
await realTap(POSTER.x0 - 8, (POSTER.y0 + POSTER.y1) / 2);
await tick1(4);
let s1 = await state();
g.check("3. no finger margin: a tap 8 px off the poster is no look", s1.bub === null && s1.looks.poster === 0, s1);

// the poster, first look
await realTap((POSTER.x0 + POSTER.x1) / 2, (POSTER.y0 + POSTER.y1) / 2);
await tick1(4);
let s2 = await state();
g.check("3. a tap on the poster: \"That's not even a good drawing.\", and the poster glows", s2.bub === W["sq-poster-drawing"] && s2.glow && s2.glow.thing === "poster", s2);
const glowPx = await hall.evaluate((box) => {
  const cv = [...document.querySelectorAll("canvas")].filter((c) => c.style.zIndex !== "2147483000").sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0];
  const c = cv.getContext("2d"),
    k = cv.width / 960,
    pad = 8,
    x0 = Math.round((box.x0 - pad - 8) * k), y0 = Math.round((box.y0 - pad - 8) * k), w = Math.round((box.x1 - box.x0 + 2 * pad + 16) * k), h = Math.round((box.y1 - box.y0 + 2 * pad + 16) * k),
    d = c.getImageData(x0, y0, w, h).data;
  let yellow = 0;
  for (let i = 0; i < d.length; i += 4) d[i] > 220 && d[i + 1] > 170 && d[i + 2] < 90 && d[i] - d[i + 2] > 140 && yellow++;
  return { yellow };
}, POSTER);
g.check("3. no yellow-hued pixel round the poster while it glows (the dashed yellow line is only for \"go here and act\")", glowPx.yellow === 0, glowPx);
await hall.evaluate(() => { window.__ss.op.bt = 1; window.__ss.opTap(); });
await tick1(6);
let s3 = await state();
g.check("3. after the line the goal is as before (control back, the lunch step unchanged, no bubble)", s3.bub === null && s3.ctrl && s3.step === "give" && !s3.glow, s3);

// the poster, again
await realTap((POSTER.x0 + POSTER.x1) / 2, (POSTER.y0 + POSTER.y1) / 2);
await tick1(4);
let s4 = await state();
g.check("3. the next tap on the poster: \"REWARD: 1 free air filter. Rude.\"", s4.bub === W["sq-poster-reward"] && s4.glow && s4.glow.thing === "poster", s4);
await hall.evaluate(() => { window.__ss.op.bt = 1; window.__ss.opTap(); });
await tick1(6);

// the plaque
await realTap((PLAQUE.x0 + PLAQUE.x1) / 2, (PLAQUE.y0 + PLAQUE.y1) / 2);
await tick1(4);
let p1 = await state();
await hall.evaluate(() => { window.__ss.op.bt = 1; window.__ss.opTap(); });
await tick1(4);
let p2 = await state();
g.check("3. a tap on the plaque: the two plaque lines, one bubble each, the plaque glowing", p1.bub === W["sq-plaque-1"] && p2.bub === W["sq-plaque-2"] && p1.glow && p1.glow.thing === "plaque" && p2.glow && p2.glow.thing === "plaque", { p1, p2 });
await hall.evaluate(() => { window.__ss.op.bt = 1; window.__ss.opTap(); });
await tick1(6);
await realTap((PLAQUE.x0 + PLAQUE.x1) / 2, (PLAQUE.y0 + PLAQUE.y1) / 2);
await tick1(4);
let p3 = await state();
g.check("3. the next tap on the plaque: \"Still a framed hairball.\"", p3.bub === W["sq-plaque-again"], p3);
await hall.evaluate(() => { window.__ss.op.bt = 1; window.__ss.opTap(); });
await tick1(6);

// not while a bubble is up: tap the poster during the plaque's line
await realTap((PLAQUE.x0 + PLAQUE.x1) / 2, (PLAQUE.y0 + PLAQUE.y1) / 2);
await tick1(4);
const before = await state();
await realTap((POSTER.x0 + POSTER.x1) / 2, (POSTER.y0 + POSTER.y1) / 2);
await tick1(4);
const during = await state();
g.check("3. not while a bubble is up: a tap on the poster during the plaque's line starts no poster look (a tap on a bubble is NEXT)", during.looks.poster === before.looks.poster && during.bub !== W["sq-poster-reward"], { before, during });
await hall.evaluate(() => { window.__ss.op.bt = 1; window.__ss.opTap(); });
await tick1(6);

// ↺ in the middle of a look leaves no bubble, glow or stuck control
await realTap((POSTER.x0 + POSTER.x1) / 2, (POSTER.y0 + POSTER.y1) / 2);
await tick1(4);
await hall.evaluate(() => { const n = window.__ss.op; n.q = []; n.cur = null; });
await tick1(6);
const s5 = await state();
g.check("3. if the steps are cleared (↺) in the middle of a look: no glow stays and he has control", !s5.glow && s5.ctrl && s5.bub === null, s5);

// not in the hall
await hall.evaluate(() => { window.SSQ.beat("ch1-lunch").jump("snack"); });
await tick1(8);
const s6 = await state();
await realTap((POSTER.x0 + POSTER.x1) / 2, (POSTER.y0 + POSTER.y1) / 2);
await tick1(4);
const s7 = await state();
g.check("3. not in the hall: the poster is not there to tap", s6.room === "hall" && s7.bub !== W["sq-poster-reward"] && s7.bub !== W["sq-poster-drawing"], { s6, s7 });

// the locked picture is untouched
const git = (await import("node:child_process")).execFileSync("git", ["-C", root, "status", "--porcelain", "docs/locked-rooms"]).toString();
g.check("the locked room pictures are untouched", git.trim() === "", git);

g.check("no page errors", errors.length === 0 && tvPage.errors.length === 0 && hp.errors.length === 0, [...errors, ...tvPage.errors, ...hp.errors]);
await g.finish("hall-jokes");
