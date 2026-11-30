/**
 * Home looks (src/modules/home-looks.js; Brian 2026-11-30: "if I click on [the snack's name] poster, it should explain briefly
 * what it is, yeah? And maybe a funny line if I click on anything else in room"). In Squatch's room, while he walks
 * freely, a real tap on one of his things (a page tap at the thing's middle) or LOOK · <thing> on the big button where
 * he stands by it makes him say exactly its line(s), the thing glows soft white while its line is up, and then the goal
 * chip and step are as before. Checks:
 *   - Day 1 home alone: the chart (close-up, then two lines: the chart glows, then the crate bed), the poster, the TV,
 *     the speaker and the FRAGILE label, by tap; the buttons where he stands; the goal wins the button at the desk.
 *   - What is not there is not lookable: the TV while it is on, the bucket while Mops has it at work, the desk while the
 *     homework is the goal; nothing in a stretch that is not free walking at home (beat 40, both home).
 *   - ↺ in the middle of a look leaves no bubble, glow or close-up; a tap on the goal's thing still does the goal.
 *   - Day 2: the desk and the chart (on the gift step too); the calendar still opens. Day 2's evening at home: Mops's
 *     bucket says its line after one tap (the egg's wobble first), and a double tap is the bucket egg's flashback alone.
 *   - The crate's POOP egg still plays on a double tap; the label is not offered while the crate is the goal.
 *   node tests/home-looks.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, toHomeAlone, root } from "./game-page.mjs";
import { HOME_LOOK_LINES, homeLookLine } from "../src/modules/home-looks-lines.js";
import { CRATE_POOP } from "../src/modules/egg-crate-art.js";

const g = await startGame({ port: 9851, name: "home-looks" });
const { page, ctx, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true });
await page.evaluate(() => window.__ss.lockedReady);

// ---- the words and the module's rules (static)
const src = readFileSync(join(root, "src", "modules", "home-looks.js"), "utf8");
g.check("every line Brian approved is word for word, and the button words wait for his yes", homeLookLine("sq-poster") === "Mops made a sign. Like I could forget." && homeLookLine("sq-tv") === "Mops says too much TV makes your fur flat." && homeLookLine("sq-speaker") === "It talks all day. Never says hi to me." && homeLookLine("sq-bucket") === "Mops's bucket. Do NOT drink the water." && homeLookLine("sq-desk") === "Homework. Later. Much later." && homeLookLine("sq-label") === "Fragile. I ain't fragile!" && homeLookLine("sq-chart-2") === "None are like the one from my crate." && /^My .+ chart\. Every kind I've tried\.$/.test(homeLookLine("sq-chart-1")) && HOME_LOOK_LINES.filter((l) => l.who === "sq").every((l) => l.status === "approved" && /2026-11-30/.test(l.source)) && HOME_LOOK_LINES.filter((l) => l.who === "button" && l.id !== "button-chart").every((l) => l.status === "needs-yes") && homeLookLine("button-chart") === "LOOK · chart", HOME_LOOK_LINES);
g.check("the module draws no yellow: no goal outline, no chip of its own, only the soft white glow", !/drawGoalOutline|OUTLINE|markGoal|ch1Chip|strokeStyle/.test(src) && /drawNamedGlow/.test(src));

// Moves the game on with the frame loop held (taps are real; time is the test's).
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
const tick = (k = 3, dt = 0.05) => page.evaluate((k, dt) => { for (let i = 0; i < k; i++) window.__ss.tick(dt); window.__ss.drawFrame(); }, k, dt);
// A real tap on the page where game position (x, y) is drawn.
async function realTap(x, y) {
  const p = await page.evaluate((x, y) => {
    const cv = [...document.querySelectorAll("canvas")].filter((c) => c.style.zIndex !== "2147483000").sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0],
      r = cv.getBoundingClientRect();
    return { x: r.left + (x * r.width) / 960, y: r.top + (y * r.height) / 640 };
  }, x, y);
  await page.touchscreen.tap(p.x, p.y);
}
const mid = (b) => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
const state = () =>
  page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      L = window.SSQ;
    return { ctrl: !!n.ctrl, cur: n.cur && n.cur.b ? n.cur.b.text : n.cur ? n.cur.k : null, who: n.cur && n.cur.b ? n.cur.b.who : "", q: n.q.length, chip: ss.chipNow(), step: n.ch1Step || "", sub: (n.ch1Morning && n.ch1Morning.step) || (n.ch1HomeMorning && n.ch1HomeMorning.step) || "", look: L.eggState("home-looks", "now"), glow: L.eggDrawn("home-looks"), here: L.eggState("home-looks", "here"), stretch: L.eggState("home-looks", "stretch"), sq: [Math.round(n.sq.x), Math.round(n.sq.y)], walk: !!n.walkTo, chart: !!document.querySelector('canvas[aria-label="chart"]'), egg: L.eggPlaying() };
  });
const next = () => page.evaluate(() => { const ss = window.__ss; ss.op.bt = 1; ss.opTap(); });
const T = await page.evaluate(() => window.SSQ.eggState("home-looks", "table"));
const sameBox = (a, b) => !!a && !!b && ["x0", "x1", "y0", "y1"].every((k) => Math.abs(a[k] - b[k]) < 0.01);

// Plays one look by a real tap on its thing and checks its lines, glow and the goal after.
async function tapLook(id, glows) {
  const before = await state();
  await realTap(...mid(T[id].box));
  await tick();
  if (id === "chart") {
    const open = await state();
    g.check(`chart: a tap opens the close-up first (no line yet), and nothing else`, open.chart && !open.ctrl && open.cur !== homeLookLine("sq-chart-1"), open);
    await page.evaluate(() => document.querySelector('canvas[aria-label="chart"]').dispatchEvent(new PointerEvent("pointerdown", { clientX: 100, clientY: 100, pointerId: 1, bubbles: true })));
    await tick();
  }
  const lines = T[id].lines;
  for (let i = 0; i < lines.length; i++) {
    const s = await state();
    g.check(`${id}: Squatch says line ${i + 1} word for word, over himself, with ${glows[i]} glowing`, s.cur === homeLookLine(lines[i]) && s.who === "sq" && !!s.glow && sameBox(s.glow.box, T[id].glow[i].box) && !s.chart && s.sq[0] === before.sq[0] && s.sq[1] === before.sq[1], { s, want: T[id].glow[i].box });
    await next();
    await tick();
  }
  const after = await state();
  g.check(`${id}: then control is back with the same goal chip and step, nothing up, no glow`, after.ctrl && after.cur === null && after.q === 0 && after.chip === before.chip && after.step === before.step && after.sub === before.sub && !after.glow && !after.look, { before, after });
}

// ---- Day 1, home alone
await toHomeAlone(page);
await tick();
let s = await state();
g.check("Day 1 home alone is a look stretch: the chart, poster, TV, speaker and label (no bucket: Mops has it at work; no desk: the homework is the goal)", s.stretch === "day1-home" && s.here.join() === "chart,poster,tv,speaker,label", s);
await tapLook("poster", ["the poster"]);
await tapLook("tv", ["the TV"]);
await tapLook("speaker", ["the speaker"]);
await tapLook("label", ["the FRAGILE label"]);
await tapLook("chart", ["the chart", "the crate bed"]);
// the buttons where he stands; the goal wins at the desk
const offers = await page.evaluate((T) => {
  const ss = window.__ss,
    n = ss.op,
    keep = [n.sq.x, n.sq.y],
    out = {};
  for (const id of Object.keys(T)) {
    n.sq.x = T[id].stand.x;
    n.sq.y = T[id].stand.y;
    const o = ss.offerNow();
    out[id] = o ? o.verb + " · " + o.cap : null;
  }
  [n.sq.x, n.sq.y] = keep;
  return out;
}, T);
g.check("LOOK · <thing> is on the big button where he stands by each thing there; at the desk the button is the homework", offers.poster === homeLookLine("button-poster") && offers.tv === homeLookLine("button-tv") && offers.speaker === homeLookLine("button-speaker") && offers.label === homeLookLine("button-label") && offers.chart === homeLookLine("button-chart") && offers.desk === "DO · homework" && offers.bucket === null, offers);
{
  const r = await page.evaluate((st) => {
    const ss = window.__ss,
      n = ss.op;
    n.sq.x = st.x;
    n.sq.y = st.y;
    ss.tick(0.05);
    ss.offerNow().f();
    ss.tick(0.05);
    return n.cur && n.cur.b ? n.cur.b.text : null;
  }, T.speaker.stand);
  g.check("LOOK · speaker on the button plays the speaker's line", r === homeLookLine("sq-speaker"), r);
  await next();
  await tick();
}
// what is not there
await page.evaluate(() => (window.__ss.op.tvOn = true));
await realTap(...mid(T.tv.box));
await tick();
s = await state();
g.check("while the TV is on there is no TV look, and a tap on it says nothing", !s.here.includes("tv") && !s.look && s.cur === null, s);
await page.evaluate(() => (window.__ss.op.tvOn = false));
await realTap(...mid(T.bucket.box));
await tick(12);
s = await state();
g.check("while Mops has the bucket at work there is no bucket look, and a tap there says nothing", !s.here.includes("bucket") && !s.look && s.cur === null, s);
await page.evaluate(() => { const n = window.__ss.op; n.walkTo = null; n.sq.moving = false; });
// ↺ in the middle of a look, and of the chart's close-up
await realTap(...mid(T.poster.box));
await tick();
const mid1 = await state();
await page.evaluate(() => window.__ss.sectionReset());
await tick(6);
s = await state();
g.check("↺ in the middle of a look leaves no bubble, no glow and nothing playing; the home goal is back", mid1.cur === homeLookLine("sq-poster") && s.cur !== homeLookLine("sq-poster") && !s.glow && !s.look && s.stretch === "day1-home", { mid1, s });
await realTap(...mid(T.chart.box));
await tick();
const mid2 = await state();
await page.evaluate(() => window.__ss.sectionReset());
await tick(6);
s = await state();
g.check("↺ while the chart is open close up shuts it", mid2.chart && !s.chart && !s.look && !s.glow, { mid2, s });
// a tap on the goal's thing is still the goal
await realTap(...mid(T.desk.box));
await tick(4);
s = await state();
const hw = await page.evaluate(() => (window.__ss.op.ch1Morning || {}).look || "");
g.check("a tap on the desk (the homework, the goal) still does the homework or walks there; no look", !s.look && (hw === "homework" || s.walk), { s, hw });

// ---- Day 2's home morning
await page.evaluate(() => { const ss = window.__ss; ss.op.q = []; ss.op.cur = null; ss.ch1JumpBeat(22); window.SSQ.beat("ch1-home-morning").jump("lunch"); });
await tick(6);
s = await state();
g.check("Day 2's home morning (the lunch step) is a look stretch with the desk", s.stretch === "day2-morning" && s.here.includes("desk") && s.here.includes("chart"), s);
await tapLook("desk", ["the desk"]);
await tapLook("chart", ["the chart", "the crate bed"]);
await realTap(...mid(await page.evaluate(() => ({ x0: 99, x1: 167, y0: 196, y1: 279 }))));
await tick();
s = await state();
g.check("a tap on the calendar still opens its close-up (not a look)", !s.look && (await page.evaluate(() => !!window.__ss.op.ch1Calendar)), s);
await page.evaluate(() => { const ss = window.__ss; ss.op.q = []; ss.op.cur = null; ss.op.ch1Calendar = null; ss.ch1JumpBeat(22); window.SSQ.beat("ch1-home-morning").jump("rocket"); });
await tick(6);
s = await state();
g.check("the chart is lookable on the gift step too, not only at the lunch", s.stretch === "day2-morning" && s.here.includes("chart"), s);
await tapLook("chart", ["the chart", "the crate bed"]);

// ---- Day 2's evening at home (beat 140: the box from the Guardians): Mops's bucket is home
await page.evaluate(() => { const ss = window.__ss; ss.op.q = []; ss.op.cur = null; ss.ch1JumpBeat(140); });
await tick(6);
s = await state();
g.check("Day 2's evening at home is a look stretch, and the bucket is there", s.stretch === "day2-evening" && s.here.includes("bucket"), s);
{
  const before = await state();
  await realTap(...mid(T.bucket.box));
  await page.evaluate(() => window.__ss.tick(0.1));
  const wob = await page.evaluate(() => window.SSQ.eggDrawn("bucket"));
  const early = await state();
  await tick(8);
  const said = await state();
  g.check("one tap on the bucket: the egg's wobble first, no line within the double-tap time; then Squatch says the bucket's line, the bucket glowing", !early.cur && !early.egg && said.cur === homeLookLine("sq-bucket") && said.who === "sq" && !!said.glow && sameBox(said.glow.box, T.bucket.box) && !said.egg, { wob, early, said });
  await next();
  await tick();
  const after = await state();
  g.check("bucket: then control is back with the same chip and step", after.ctrl && after.cur === null && after.chip === before.chip && after.step === before.step, { before, after });
}
await page.evaluate(() => window.__ss.tick(1));
await realTap(...mid(T.bucket.box));
await realTap(...mid(T.bucket.box));
await tick(12);
s = await state();
g.check("a double tap on the bucket is the bucket egg's flashback, with no look line", s.egg && !s.look && s.cur !== homeLookLine("sq-bucket"), s);

// ---- the crate is the goal (beat 141): no label look; a tap there is the goal's
await page.evaluate(() => { const ss = window.__ss; ss.op.q = []; ss.op.cur = null; ss.ch1JumpBeat(141); });
await tick(6);
s = await state();
await realTap(...mid(T.label.box));
await tick();
const crate = await state();
g.check("while the crate is the goal the label is not lookable, and a tap on it goes to the goal (it walks there or holds up the brochure)", s.stretch === "day2-evening" && !s.here.includes("label") && !crate.look && (crate.walk || !crate.ctrl), { s, crate });

// ---- not a free home stretch (beat 40, both home): no looks; the POOP egg still plays on a double tap
await page.evaluate(() => { const ss = window.__ss; ss.op.q = []; ss.op.cur = null; ss.ch1JumpBeat(40); });
await tick(6);
await page.evaluate(() => { const n = window.__ss.op; n.walkTo = null; n.sq.moving = false; n.sq.x = 470; n.sq.y = 470; });
s = await state();
await realTap(...mid(T.poster.box));
await tick();
const p40 = await state();
await page.evaluate(() => { const n = window.__ss.op; n.walkTo = null; n.sq.moving = false; n.sq.x = 470; n.sq.y = 470; window.__ss.tick(1); });
await realTap(...mid(CRATE_POOP));
await realTap(...mid(CRATE_POOP));
await tick();
const poop = await state();
g.check("with Mops home for the brochure (beat 40) there are no looks: a tap on the poster says nothing", s.stretch === "" && s.here.length === 0 && !p40.look && p40.cur === null, { s, p40 });
g.check("the crate's POOP egg still plays on a double tap", poop.egg && !poop.look, poop);

g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("home-looks");
