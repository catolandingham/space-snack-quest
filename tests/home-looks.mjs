/**
 * Home looks (src/modules/home-looks.js; Brian 2026-11-30: "if I click on [the snack's name] poster, it should explain briefly
 * what it is, yeah? And maybe a funny line if I click on anything else in room"). In Squatch's room, while he walks
 * freely, a real tap on one of his things (a page tap at the thing's middle) or LOOK · <thing> on the big button where
 * he stands by it makes him say exactly its line(s), the thing glows soft white while its line is up, and then the goal
 * chip and step are as before. Checks:
 *   - Day 1 home alone: the chart (close-up, then two lines: the chart glows, then the crate bed), the poster, the TV
 *     and the speaker, by tap; the buttons where he stands; the goal wins the button at the desk. No label look there
 *     (Brian 2026-11-30, "Agreed": the bed is FLOP · bed's, as on main).
 *   - What is not there is not lookable: the TV while it is on, the desk while the homework is the goal; nothing in a
 *     stretch that is not free walking at home (beat 40, both home). No bucket look at all (Brian 2026-11-30: "let's drop
 *     the bucket line then - too confusing"): a bucket tap is the bucket egg's alone.
 *   - ↺ in the middle of a look leaves no bubble, glow or close-up; a tap on the goal's thing still does the goal.
 *   - Day 2: the desk and the chart (on the gift step too); the calendar still opens.
 *   - Day 2: a tap anywhere on the crate bed is the label's look (Brian 2026-11-30: "fragile label should be anywhere on
 *     the bed, and poop is what requires specfiic double tap"); one tap on POOP gives the label's line after the
 *     double-tap time, a double tap on POOP the egg alone; a POOP tap is dropped by a tap elsewhere, by walking with
 *     the keys, by a ↺ inside it, or if the clock goes back.
 *   - The crate's POOP egg still plays on a double tap; the label is not offered while the crate is the goal.
 *   - No finger margin (a tap 8 px off the poster is no look); no yellow-hued pixel over the poster while it glows.
 *   node tests/home-looks.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, toHomeAlone, root } from "./game-page.mjs";
import { HOME_LOOK_LINES, homeLookLine } from "../src/modules/home-looks-lines.js";
import { SNACK } from "../src/modules/snack-name.js";
import { CRATE_POOP } from "../src/modules/egg-crate-art.js";
import { BUCKET_TAP } from "../src/modules/egg-bucket.js";

const g = await startGame({ port: 9851, name: "home-looks" });
const { page, ctx, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true });
await page.evaluate(() => window.__ss.lockedReady);

// ---- the words and the module's rules (static)
const src = readFileSync(join(root, "src", "modules", "home-looks.js"), "utf8");
g.check("every line Brian approved is word for word, the button words have his yes (Yes to both, 2026-11-30), and the bucket's line is dropped", homeLookLine("sq-poster") === "Mops made a sign. Like I could forget." && homeLookLine("sq-tv") === "Mops says too much TV makes your fur flat." && homeLookLine("sq-speaker") === "It talks all day. Never says hi to me." && homeLookLine("sq-desk") === "Homework. Later. Much later." && homeLookLine("sq-label") === "Fragile. I ain't fragile!" && homeLookLine("sq-chart-2") === "None are like the one from my crate." && /^My .+ chart\. Every kind I've tried\.$/.test(homeLookLine("sq-chart-1")) && HOME_LOOK_LINES.filter((l) => l.who === "sq" && l.id !== "sq-tin").every((l) => l.status === "approved" && /2026-11-30/.test(l.source)) && HOME_LOOK_LINES.filter((l) => l.who === "button" && l.id !== "button-chart" && l.id !== "button-tin").every((l) => l.status === "approved" && /Yes to both/.test(l.source)) && homeLookLine("button-chart") === "LOOK · chart" && !HOME_LOOK_LINES.some((l) => /bucket/.test(l.id)), HOME_LOOK_LINES);
g.check("the tin's line is Brian's pick 1 (2026-12-08), word for word with the snack's name; LOOK · tin is approved (Yes, LOOK · tin)", homeLookLine("sq-tin") === `Mops's emergency ${SNACK.name}!` && HOME_LOOK_LINES.find((l) => l.id === "sq-tin").status === "approved" && /2026-12-08/.test(HOME_LOOK_LINES.find((l) => l.id === "sq-tin").source) && /1, 2, 13, 14, 16/.test(HOME_LOOK_LINES.find((l) => l.id === "sq-tin").source) && homeLookLine("button-tin") === "LOOK · tin" && HOME_LOOK_LINES.find((l) => l.id === "button-tin").status === "approved" && /Yes, LOOK · tin/.test(HOME_LOOK_LINES.find((l) => l.id === "button-tin").source), HOME_LOOK_LINES.filter((l) => /tin/.test(l.id)));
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


// Brian 2026-11-30: "fragile label should be anywhere on the bed, and poop is what requires specfiic double tap".
// A real tap at (x, y), then the label's line with the label glowing, then back as before; false-y details if not.
async function bedTap(x, y, wait = 3) {
  const before = await state();
  await realTap(x, y);
  await tick(wait);
  const s1 = await state();
  const ok1 = s1.cur === homeLookLine("sq-label") && !!s1.glow && sameBox(s1.glow.box, T.label.box);
  await next();
  await tick();
  const after = await state();
  return { ok: ok1 && after.ctrl && after.cur === null && after.chip === before.chip && after.step === before.step, s1, after };
}

// ---- Day 1, home alone
await toHomeAlone(page);
await tick();
let s = await state();
g.check("Day 1 home alone is a look stretch: the chart, poster, TV and speaker (no label: the bed is FLOP · bed's; no desk and no tin: the homework is the goal; no bucket look anywhere)", s.stretch === "day1-home" && s.here.join() === "chart,poster,tv,speaker", s);
await tapLook("poster", ["the poster"]);
// a tap 8 px outside the poster's drawn box is not the poster (no finger margin)
{
  const P = T.poster.box;
  await realTap(P.x0 - 8, (P.y0 + P.y1) / 2);
  await tick();
  const off = await state();
  g.check("a tap 8 px outside the poster's box does no look", !off.look && off.cur === null, off);
  await page.evaluate(() => { const n = window.__ss.op; n.walkTo = null; n.sq.moving = false; });
}
// no yellow while the poster glows: the canvas over the poster (and its glow) has no yellow-hued pixel, with or without the glow
{
  const yellow = () =>
    page.evaluate((b) => {
      window.__ss.drawFrame();
      const cv = [...document.querySelectorAll("canvas")].filter((c) => c.style.zIndex !== "2147483000").sort((a, c) => c.getBoundingClientRect().width - a.getBoundingClientRect().width)[0],
        k = cv.width / 960,
        pad = 14,
        x = Math.floor((b.x0 - pad) * k),
        y = Math.floor((b.y0 - pad) * k),
        w = Math.ceil((b.x1 - b.x0 + 2 * pad) * k),
        h = Math.ceil((b.y1 - b.y0 + 2 * pad) * k),
        d = cv.getContext("2d").getImageData(x, y, w, h).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], gg = d[i + 1], bb = d[i + 2], mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb);
        if (mx < 150 || mx - mn < 70) continue; // dark or grey/white
        const hue = mx === r ? (60 * (gg - bb)) / (mx - mn) : mx === gg ? 120 + (60 * (bb - r)) / (mx - mn) : 240 + (60 * (r - gg)) / (mx - mn);
        hue >= 42 && hue <= 70 && n++;
      }
      return { n, px: w * h };
    }, T.poster.box);
  await realTap(...mid(T.poster.box));
  await tick();
  const up = await state();
  const withGlow = await yellow();
  await next();
  await tick();
  const without = await yellow();
  g.check("while the poster's line is up it glows, and the canvas over the poster has no yellow-hued pixel (nor without the glow)", up.cur === homeLookLine("sq-poster") && !!up.glow && withGlow.px > 1000 && withGlow.n === 0 && without.n === 0, { up: up.glow, withGlow, without });
}
await tapLook("tv", ["the TV"]);
await tapLook("speaker", ["the speaker"]);
{
  // Day 1 as on main: a tap on the bed or on the label is no look
  const got = [];
  for (const [x, y] of [[185, 410], mid(T.label.box)]) {
    await realTap(x, y);
    await tick();
    const d1 = await state();
    got.push({ x, y, look: d1.look, cur: d1.cur, walk: d1.walk, flop: await page.evaluate(() => (window.__ss.op.ch1Morning || {}).look || "") });
    await page.evaluate(() => { const n = window.__ss.op; n.walkTo = null; n.sq.moving = false; });
  }
  g.check("Day 1: a tap on the bed or its FRAGILE label is no look (the bed is FLOP · bed's, as on main)", got.every((r) => !r.look && r.cur === null), got);
}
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
g.check("LOOK · <thing> is on the big button where he stands by each thing there; at the desk the button is the homework", offers.poster === homeLookLine("button-poster") && offers.tv === homeLookLine("button-tv") && offers.speaker === homeLookLine("button-speaker") && offers.label === null && offers.chart === homeLookLine("button-chart") && offers.desk === "DO · homework" && offers.tin === "DO · homework", offers);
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
// the snack tin on the desk (Brian 2026-12-08, pick 1): a tap on it is the tin's line, the tin glowing; LOOK · tin just
// right of the desk (where he does not cover the tin), LOOK · desk elsewhere at the desk; the tin's box is inside the desk's, from the locked picture's pixels
g.check("Day 2: the tin is lookable, its box inside the desk's (the blue tin by the homework)", s.here.includes("tin") && T.tin.box.x0 >= T.desk.box.x0 && T.tin.box.x1 <= T.desk.box.x1 && T.tin.box.y0 >= T.desk.box.y0 && T.tin.box.y1 <= T.desk.box.y1 && Math.abs(T.tin.box.x0 - 443.25) < 0.01 && Math.abs(T.tin.box.y1 - (357 * 640) / 830) < 0.01, { here: s.here, tin: T.tin.box, desk: T.desk.box });
await tapLook("tin", ["the tin"]);
{
  const o = await page.evaluate((T) => {
    const ss = window.__ss, n = ss.op, keep = [n.sq.x, n.sq.y], out = {};
    for (const id of ["tin", "desk"]) { n.sq.x = T[id].stand.x; n.sq.y = T[id].stand.y; const q = ss.offerNow(); out[id] = q ? q.verb + " · " + q.cap : null; }
    // the tin's blue in the drawn frame (its box), with him standing at his place for LOOK · tin: it still shows
    const blue = () => {
      ss.drawFrame();
      const cv = [...document.querySelectorAll("canvas")].filter((c) => c.style.zIndex !== "2147483000").sort((a, c) => c.getBoundingClientRect().width - a.getBoundingClientRect().width)[0],
        k = cv.width / 960, b = T.tin.box,
        d = cv.getContext("2d").getImageData(Math.round(b.x0 * k), Math.round(b.y0 * k), Math.round((b.x1 - b.x0) * k), Math.round((b.y1 - b.y0) * k)).data;
      let m = 0;
      for (let i = 0; i < d.length; i += 4) d[i] < 110 && d[i + 2] > 190 && d[i + 2] - d[i] > 120 && m++;
      return m / (d.length / 4);
    };
    n.sq.x = 150; n.sq.y = 600; ss.tick(0.05); out.blueAway = blue();
    n.sq.x = T.tin.stand.x; n.sq.y = T.tin.stand.y; ss.tick(0.05); ss.offerNow().f(); ss.tick(0.05);
    out.said = n.cur && n.cur.b ? n.cur.b.text : null;
    out.blueThere = blue();
    [n.sq.x, n.sq.y] = keep;
    return out;
  }, T);
  g.check("Day 2: LOOK · tin on the button just right of the desk (and it says the tin's line), LOOK · desk at the desk's own spot", o.tin === "LOOK · tin" && o.desk === "LOOK · desk" && o.said === homeLookLine("sq-tin"), o);
  g.check("Day 2: standing for LOOK · tin he does not cover the tin: its blue shows as it does with him across the room", o.blueAway > 0.3 && o.blueThere >= o.blueAway * 0.9, o);
  await next();
  await tick();
}
{
  // the whole crate bed is the label's (traced from the locked picture), the glow on the label it names
  const area = T.label.area,
    pts = [[(area.x0 + area.x1) / 2, area.y0 + 10], [area.x0 + 30, (area.y0 + area.y1) / 2], [area.x1 - 12, area.y1 - 20], [(area.x0 + area.x1) / 2, (area.y0 + area.y1) / 2]];
  const got = [];
  for (const [x, y] of pts) got.push({ x, y, ...(await bedTap(x, y)) });
  g.check("Day 2: a tap anywhere on the crate bed (the mattress, the crate's side, its foot, its middle) gives the label's line, the label glowing, then back as before", got.every((r) => r.ok) && area.x0 < T.label.box.x0 && area.y1 > T.label.box.y1, got.map((r) => ({ x: r.x, y: r.y, ok: r.ok, cur: r.s1.cur, glow: r.s1.glow })));
}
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

// ---- Day 2's evening at home (beat 140: the box from the Guardians): Mops's bucket is home (its egg only)
await page.evaluate(() => { const ss = window.__ss; ss.op.q = []; ss.op.cur = null; ss.ch1JumpBeat(140); });
await tick(6);
s = await state();
g.check("Day 2's evening at home is a look stretch, with the label and no bucket look", s.stretch === "day2-evening" && s.here.includes("label") && !s.here.includes("bucket"), s);
{
  // one tap on the bucket: the egg's wobble, and nothing else, as on main
  await realTap(...mid(BUCKET_TAP));
  await page.evaluate(() => (window.__ss.tick(0.1), window.__ss.drawFrame()));
  const wob = await page.evaluate(() => window.SSQ.eggDrawn("bucket"));
  await tick(12);
  const b = await state();
  g.check("one tap on Mops's bucket gives only the egg's wobble: no line, no glow, no look", !!wob && wob.taps >= 1 && !b.look && b.cur === null && !b.glow && !b.egg, { wob, b });
}
// the POOP scratch sits on the bed: one tap there waits out the double-tap time, then the label's line
{
  await page.evaluate(() => window.__ss.tick(1));
  const before = await state();
  await realTap(...mid(CRATE_POOP));
  await page.evaluate(() => window.__ss.tick(0.1));
  const early = await state();
  await tick(8);
  const said = await state();
  g.check("one tap on POOP: nothing within the double-tap time, then the label's line with the label glowing", early.cur === null && !early.look && said.cur === homeLookLine("sq-label") && !!said.glow && sameBox(said.glow.box, T.label.box) && !said.egg, { early, said });
  await next();
  await tick();
  const after = await state();
  g.check("POOP: then control is back with the same chip and step", after.ctrl && after.cur === null && after.chip === before.chip && after.step === before.step, { before, after });
}
// a double tap on POOP, with Mops standing at home so the crate egg can play: the egg only, no label line
{
  await page.evaluate(() => { const n = window.__ss.op; n.mo.x = 700; n.mo.y = 470; n.moPose = "stand"; window.__ss.tick(1); });
  await realTap(...mid(CRATE_POOP));
  await realTap(...mid(CRATE_POOP));
  await tick(12);
  const d = await state();
  g.check("a double tap on POOP plays the crate egg alone, with no label line", d.egg && !d.look && d.cur !== homeLookLine("sq-label"), d);
  // the egg plays out (every bubble tapped away), then Mops goes back out of the room
  const said = [];
  for (let i = 0; i < 40 && (await state()).egg; i++) {
    const s = await state();
    typeof s.cur === "string" && s.cur.length > 12 && said.push(s.cur);
    await next();
    await tick(4, 0.1);
  }
  // (Brian 2026-11-30, the POOP egg made one picture: still no label line and no glow left once it is over)
  await tick(10);
  const over = await state();
  g.check("after the double-tap POOP egg: only the egg's line was said, no label line follows, no glow is left, control is back", !said.includes(homeLookLine("sq-label")) && said.length === 1 && !over.egg && !over.look && !over.glow && over.cur === null && over.ctrl, { said, over });
  await page.evaluate(() => { const n = window.__ss.op; n.mo.x = -400; n.moPose = "hidden"; window.__ss.tick(1); });
}
const pending = () => page.evaluate(() => window.SSQ.eggState("home-looks", "pending"));
const stand = () => page.evaluate(() => { const n = window.__ss.op; n.walkTo = null; n.sq.moving = false; window.__ss.tick(1); });
// one POOP tap, then a tap to walk elsewhere inside the double-tap time: no label line, he walks
await stand();
{
  await realTap(...mid(CRATE_POOP));
  await page.evaluate(() => window.__ss.tick(0.1));
  const waiting = await pending();
  const from = (await state()).sq;
  await realTap(720, 520);
  const cleared = await pending();
  await tick(12);
  const w = await state();
  g.check("one POOP tap then a tap on the floor inside 0.4 s: the wait is cleared, he walks, and the label's line does not come", !!waiting && waiting.look === "label" && cleared === null && !w.look && w.cur !== homeLookLine("sq-label") && !w.glow && (w.walk || w.sq[0] !== from[0] || w.sq[1] !== from[1]), { waiting, cleared, from, w });
  await stand();
}
// one POOP tap, then a tap that starts neither a walk nor a look (the page's tap hook, SSQ.thingTap, on the floor: the eggs,
// the watch and the goal's tap say no, and the floor walk is the older program's, not asked here): the watch clears the wait
{
  await realTap(...mid(CRATE_POOP));
  await page.evaluate(() => window.__ss.tick(0.1));
  const waiting = await pending();
  const used = await page.evaluate(() => window.SSQ.thingTap(720, 520));
  const cleared = await pending();
  await tick(12);
  const n0 = await state();
  g.check("one POOP tap then a tap that starts nothing: the watch clears the wait, and no line comes", !!waiting && !used && cleared === null && !n0.walk && !n0.look && n0.cur === null, { waiting, used, cleared, n0 });
  await stand();
}
// one POOP tap, then the keys move him inside the double-tap time: no label line, he keeps walking
{
  await realTap(...mid(CRATE_POOP));
  await page.evaluate(() => window.__ss.tick(0.1));
  const waiting = await pending();
  const from = (await state()).sq;
  await page.keyboard.down("ArrowLeft");
  await tick(12);
  const k = await state();
  await page.keyboard.up("ArrowLeft");
  await tick(12);
  const after = await state();
  g.check("one POOP tap then the keys walk him inside 0.4 s: he keeps walking, and the label's line never comes", !!waiting && k.sq[0] < from[0] && !k.look && k.cur !== homeLookLine("sq-label") && !after.look && after.cur === null, { waiting, from, k, after });
  await stand();
}
// one POOP tap, then ↺ inside the double-tap time: nothing comes after; ↺ leaves the evening at home with control back
{
  // (the same tap with no ↺ gives the line: the wait is live here)
  await realTap(...mid(CRATE_POOP));
  await page.evaluate(() => window.__ss.tick(0.1));
  await tick(12);
  const live = await state();
  await next();
  await tick();
  await stand();
  await realTap(...mid(CRATE_POOP));
  await page.evaluate(() => window.__ss.tick(0.1));
  const waiting = await pending();
  await page.evaluate(() => window.__ss.sectionReset());
  await tick(12);
  const r = await state();
  g.check("one POOP tap then ↺ inside 0.4 s: no look, no bubble of it, no glow; still the evening at home with control back (without ↺ the same tap gives the line)", live.cur === homeLookLine("sq-label") && !!waiting && !r.look && r.cur !== homeLookLine("sq-label") && !r.glow && r.stretch === "day2-evening" && r.ctrl && (await pending()) === null, { live: live.cur, waiting, r });
  await stand();
}
// one POOP tap, then the game clock goes back (as a reload of an earlier moment would): the wait is dropped. Set by hand: the
// clock is moved back one frame's worth past the tap, ticked once, then put forward again past the double-tap time.
{
  await realTap(...mid(CRATE_POOP));
  const waiting = await pending();
  await page.evaluate(() => { const n = window.__ss.op; n.T -= 1; window.__ss.tick(0.05); });
  const dropped = await pending();
  await page.evaluate(() => { const n = window.__ss.op; n.T += 2; });
  await tick(4);
  const c = await state();
  g.check("one POOP tap, then the clock goes back: the wait is dropped and no line comes even once the time is past", !!waiting && dropped === null && !c.look && c.cur === null, { waiting, dropped, c });
  await stand();
}
await realTap(...mid(BUCKET_TAP));
await realTap(...mid(BUCKET_TAP));
await tick(12);
s = await state();
g.check("a double tap on the bucket is the bucket egg's flashback, with no look", s.egg && !s.look && !s.glow, s);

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
