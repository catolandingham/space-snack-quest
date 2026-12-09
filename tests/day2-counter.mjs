/**
 * N9, the snack bar's counter from the party to Day 2 (Brian 2026-12-04: "What if we just dropped getting snack on day 2
 * enitrely? I think it reads dumb. Also, food should actually disappear from counter on day 1 and be gone on day 2 if
 * player took it all"; src/modules/day2-counter.js). At phone size:
 *   - the pile on Day 2 is the one the party left: every snack he took is still gone, the rest stand where they stood;
 *     every snack taken (or the pile knocked over) and the counter's end is empty; no party played (a Continue or a
 *     test jump into Day 2): the whole pile;
 *   - the party's record keeps the pile (party-snacks.js snackRecord), and after the party is over it still reads;
 *   - the same pile in every Day 2 hall: the lunch sneak, the hall after the lunch (the older program), the bay's hall
 *     sneak and the evening's hall;
 *   - nobody remarks on it and nothing points at it: no TAKE · snack, no glow behind the counter.
 * Stills (390 x 844 at scale 2) go to SSQ_SHOTS when it is set.
 *   node tests/day2-counter.mjs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const SHOTS = process.env.SSQ_SHOTS || "";
SHOTS && mkdirSync(SHOTS, { recursive: true });
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const stack = await import(join(root, "src", "modules", "party-snacks-stack.js"));
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const g = await startGame({ port: 9763, name: "day2-counter" });

// ---------- the rule, from the numbers (no browser) ----------
// (day2-counter.js imports drawings that need a browser: the same rule is read from the page below)
const FULL = stack.fullStack();
const PARTIAL = FULL.map((id, i) => (i < 3 ? -1 : id)); // the cake and the two cups off the top: what is left still stands
const SIDE = stack.pull(FULL, stack.SLOTS.findIndex((s) => s.row === 2 && s.col === 2)).slots; // one cup pulled, the cake slid down
g.check("the test's piles stand (nothing floats)", stack.stands(PARTIAL) && stack.stands(SIDE));

// What the hall's counter shows in each slot ("cup", "pie", "cake", or "" for no snack), read from the pixels: each
// kind's own colour at its middle (as tests/party-snacks.mjs reads the party's pyramid).
const FILL = { cup: "#8fdcff", pie: "#6b3a1c", cake: "#fffdf8" };
const hallAt = (i) => ({ x: hall.PYRAMID.x + (stack.SLOTS[i].col - 3) * 7.5, y: hall.PYRAMID.y - 8 - stack.SLOTS[i].row * 13 });
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const like = (a, b, tol = 10) => hex(a).every((v, j) => Math.abs(v - hex(b)[j]) <= tol);
const kindAt = (c) => Object.keys(FILL).find((k) => like(c, FILL[k])) || "";
const want = (slots) => slots.map((id) => (id < 0 ? "" : stack.kindOf(id))).join();
async function counterKinds(page) {
  const cs = await page.evaluate(
    (pts) => {
      window.__ss.drawFrame();
      const c = document.querySelector("canvas"),
        k = c.width / 960,
        ctx = c.getContext("2d");
      return pts.map(([x, y]) => {
        const d = ctx.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data;
        return "#" + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, "0")).join("");
      });
    },
    stack.SLOTS.map((_, i) => [hallAt(i).x, hallAt(i).y + 2]),
  );
  return cs.map(kindAt).join();
}
const still = async (page, name) => SHOTS && (await page.screenshot({ path: join(SHOTS, name + ".png") }));

// ---------- Day 1: the record keeps the pile ----------
{
  const { page, errors } = await g.open("?beat=party:P6", PHONE);
  await page.setViewport({ ...PHONE, deviceScaleFactor: 2 });
  await sleep(1200);
  const rec = await page.evaluate((slots) => {
    const n = window.__ss.op,
      b = window.SSQ.beat("ch1-party");
    n.ch1PartyNow.snacks = { bag: 3, taken: [], toppled: false, chain: -1, slots };
    const live = b.snackRecord();
    // the party over: only its record is kept (party.js finish)
    n.ch1PartyNow = { scene: "done", outfit: n.ch1PartyNow.outfit, snacks: live };
    return { live, after: b.snackRecord() };
  }, PARTIAL);
  g.check("the party's snack record keeps the pile as he left it (three gone off the top)", JSON.stringify(rec.live.slots) === JSON.stringify(PARTIAL) && rec.live.left === 7 && rec.live.bag === 3 && !rec.live.all, rec.live);
  g.check("after the party is over the record still has the pile", JSON.stringify(rec.after.slots) === JSON.stringify(PARTIAL) && rec.after.left === 7, rec.after);
  g.check("no page errors (party)", errors.length === 0, errors);
}

// ---------- Day 2: the counter in every hall ----------
const { page, errors } = await g.open("?beat=day2", PHONE);
await page.setViewport({ ...PHONE, deviceScaleFactor: 2 });
await page.evaluate(() => window.__ss.lockedReady);
await sleep(1200);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
// `party`: what the party left (null: no party played)
const setParty = (party) =>
  page.evaluate((party) => {
    window.__ss.op.ch1PartyNow = party ? { scene: "done", outfit: null, snacks: party } : null;
  }, party);
const views = {
  // the lunch sneak, its first step in the hall (the counter on the right, nobody at it)
  async lunch() {
    await page.evaluate(() => {
      const ss = window.__ss;
      Object.assign(ss.op, { ch1Bay: null, ch1Evening: null, q: [], cur: null });
      window.SSQ.beat("ch1-lunch").jump("plant");
      for (let i = 0; i < 6; i++) ss.tick(0.05);
    });
  },
  // the hall after the lunch, drawn by the older program (lunch-sneak.js drawProps)
  async afterLunch() {
    await page.evaluate(() => {
      const ss = window.__ss,
        n = ss.op;
      Object.assign(n, { ch1Bay: null, ch1Evening: null, q: [], cur: null });
      window.SSQ.beat("ch1-lunch").jump("plant");
      n.ch1Lunch.step = "done";
      n.sq.x = 300;
      n.sq.y = 560;
      ss.tick(0.05);
    });
  },
  // the bay's hall sneak (loading-bay.js, 36b)
  async bay() {
    await page.evaluate(() => {
      const ss = window.__ss;
      Object.assign(ss.op, { ch1Evening: null, q: [], cur: null });
      ss.ch1JumpBeat(28);
      window.SSQ.beat("ch1-bay").jump("hall");
      for (let i = 0; i < 6; i++) ss.tick(0.05);
    });
  },
  // the evening's hall (beat 38, evening.js)
  async evening() {
    await page.evaluate(() => {
      const ss = window.__ss;
      Object.assign(ss.op, { q: [], cur: null });
      ss.ch1JumpBeat(38);
      for (let i = 0; i < 6; i++) ss.tick(0.05);
    });
  },
};
const cases = [
  ["no party played: the whole pile", null, FULL],
  ["three taken off the top: those three gone, seven left", { all: false, left: 7, bag: 3, toppled: false, slots: PARTIAL }, PARTIAL],
  ["a cup pulled and the cake slid down: the pile as it settled", { all: false, left: 9, bag: 1, toppled: false, slots: SIDE }, SIDE],
  ["every snack taken: the counter's end is empty", { all: true, left: 0, bag: 10, toppled: false, slots: FULL.map(() => -1) }, FULL.map(() => -1)],
  ["the pile knocked over: the counter's end is empty", { all: false, left: 8, bag: 2, toppled: true, slots: PARTIAL }, FULL.map(() => -1)],
  ["an old record with no pile (7 left): the three off the top gone", { all: false, left: 7, bag: 3, toppled: false }, PARTIAL],
];
// (each view once first, so every hall picture it draws has loaded)
for (const go of Object.values(views)) (await go(), await page.evaluate(() => window.__ss.drawFrame()), await sleep(400));
for (const [name, party, slots] of cases)
  for (const [where, go] of Object.entries(views)) {
    await setParty(party);
    await go();
    const room = await page.evaluate(() => window.__ss.op.room);
    const seen = await counterKinds(page);
    g.check(`Day 2, ${where}: ${name}`, room === "hall" && seen === want(slots), { room, seen, want: want(slots) });
    if (where === "lunch" && (name.startsWith("three") || name.startsWith("every"))) await still(page, `day2-counter-${name.startsWith("three") ? "seven-left" : "all-taken"}`);
  }

// ---------- nothing points at it, nobody remarks on it ----------
await setParty({ all: false, left: 7, bag: 3, toppled: false, slots: PARTIAL });
const behind = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    lu = window.SSQ.beat("ch1-lunch");
  Object.assign(n, { ch1Bay: null, ch1Evening: null, q: [], cur: null });
  lu.jump("back");
  n.sq.x = 8;
  n.sq.y = 330;
  const offers = [],
    lines = [];
  for (let i = 0; i < 20 * 12 && !(n.cur && n.cur.k === "bub"); i++) {
    ss.tick(0.05);
    const o = ss.offerNow();
    o && offers.push(o.verb + " · " + o.cap);
    n.cur && n.cur.k === "bub" && lines.push(n.cur.b.text);
  }
  ss.drawFrame();
  const d = lu.debug();
  return { offers: [...new Set(offers)], step: d.state.step, glow: d.drew && d.drew.glow, line: n.cur && n.cur.b ? n.cur.b.text : "", chip: ss.chipNow() };
});
g.check("behind the counter on Day 2 nothing glows, TAKE · snack is never offered, and the next words are beat 28's", behind.step === "handoff" && !behind.offers.includes("TAKE · snack") && (behind.glow || []).length === 0 && behind.line === "Universal Postal Service ship arriving!" && behind.chip === "", behind);
await still(page, "day2-counter-behind-the-counter");
g.check("no page errors (Day 2)", errors.length === 0, errors);
await g.finish("day2-counter");
