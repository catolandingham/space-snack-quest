/**
 * Fix 50 (late-night obstacles). No new words. The sleepwalker keeps the bay walk to the bin. These two stay off the
 * walks another builder has (nighthall, nightway, backway).
 *   1. The midnight snacker, main hall, the walk home (backhall): his cone is on in every phase (still toward the
 *      counter while he eats; a thunk, then it sweeps). Held in the cone, eating or sweeping, the
 *      one capture rule starts, him its witness. Far from him, the cone is not drawn. The straight walk home stays
 *      outside the cone. He stands at the bar counter on free floor, nobody walks through him, and there is no vending
 *      machine (Brian 2026-11-29: "Having vending machine appear out of nowhere doesn't make sense").
 *   2. The pizza bot, the escape night's walk from home to the bay (sneak), in the hallway: he leans out, and his cone
 *      pops out on that side. Held in it, the escape's capture rule starts. Far from him, the cone is not drawn. The
 *      straight walk through the hallway stays outside the cone.
 *   SSQ_PORT_OFFSET=2500 node tests/night-obstacles.mjs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root } from "./game-page.mjs";

const SNACKER_MOD = await import(pathToFileURL(join(root, "src", "modules", "snacker.js")).href);
const { SNACKER, snackerChomp, SNACKER_EATING, snackerAngle, snackerCone, snackerFacing } = SNACKER_MOD;
const { HALL_COUNTER } = await import(pathToFileURL(join(root, "src", "modules", "party-hall.js")).href);
const { LUNCH_SOLIDS } = await import(pathToFileURL(join(root, "src", "modules", "lunch-sneak-place.js")).href);
const { PIZZA } = await import(pathToFileURL(join(root, "src", "modules", "pizza-bot.js")).href);
const g = await startGame({ port: 9814, name: "night-obstacles" });
const { page, errors } = await g.open("?beat=evening:142", { width: 1100, height: 800 });
await new Promise((q) => setTimeout(q, 900));

const shotDir = join(root, "docs", "audit-shots", "night-obstacles");
mkdirSync(shotDir, { recursive: true });

const snFar = await page.evaluate((SW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening");
  n.q = [];
  n.cur = null;
  B.jump("backhall");
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  const out = { farShows: 0, farFrames: 0, pathSeen: 0, pathFrames: 0 };
  // far from him and from both doorways (the hallway door is 905,320): the floor left of the middle plant (since he
  // stands at the bar counter, 720,540 is in his sweep)
  const park = () => ((n.sq.x = 300), (n.sq.y = 430), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  const show = () => ((B.debug().drew || {}).cones || []).filter((c) => c.id === SW.id && c.show > 0).length;
  park();
  for (let i = 0; i < 120; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    out.farFrames++;
    show() && out.farShows++;
    // the straight walk home (hallway door to the home door) is never inside the cone
    for (let k = 0; k <= 8; k++) {
      n.sq.x = 905 + ((477 - 905) * k) / 8;
      n.sq.y = 320 + ((600 - 320) * k) / 8;
      n.sqPose = "stand";
      n.ch1Evening.pose = "stand";
      out.pathFrames++;
      B.seenNow() && out.pathSeen++;
    }
    park();
  }
  // the thunk plays as the warning starts
  const p = n.ch1Evening.snacker;
  p.t = SW.quiet - 0.05;
  p.thunk = -1;
  const before = (B.debug().sounds || {}).hide || 0;
  park();
  ss.tick(0.2);
  out.thunk = ((B.debug().sounds || {}).hide || 0) - before;
  // while quiet he eats (hand to mouth); once the thunk has played, and while his cone sweeps, he does not
  park();
  p.t = 0.5;
  ss.drawFrame();
  out.quietDrew = { ...((B.debug().drew || {}).snacker || {}) };
  p.t = SW.quiet + SW.warn * 0.5;
  ss.drawFrame();
  out.warnDrew = { ...((B.debug().drew || {}).snacker || {}) };
  // held in the sweep, one frame: the cone is drawn (the picture is taken of this frame)
  p.t = SW.quiet + SW.warn + SW.sweep * 0.5;
  // a spot in the middle of the sweep, on the floor (his cone points down toward the counter's front end)
  const a = (SW.a0 + SW.a1) / 2,
    pt = { x: SW.x + Math.cos(a) * 60, y: SW.y - 28 + Math.sin(a) * 60 };
  n.sq.x = pt.x;
  n.sq.y = pt.y + 6;
  n.sqPose = "stand";
  n.ch1Evening.pose = "stand";
  ss.drawFrame();
  out.drawnNear = show() > 0;
  out.snacker = (B.debug().drew || {}).snacker || null;
  // what feet cannot walk through in the hall now: his own feet are in it (nobody walks through him)
  out.solidAtHim = (B.solids ? B.solids() : []).some((b) => b.person && SW.x > b.x0 && SW.x < b.x1 && SW.y > b.y0 && SW.y < b.y1);
  out.step = n.ch1Evening.step;
  out.room = n.room;
  return out;
}, SNACKER);
await page.screenshot({ path: join(shotDir, "snacker-cone.png") });
const snAlarm = await page.evaluate((SW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening"),
    a = (SW.a0 + SW.a1) / 2,
    pt = { x: SW.x + Math.cos(a) * 60, y: SW.y - 28 + Math.sin(a) * 60 };
  const hold = () => ((n.sq.x = pt.x), (n.sq.y = pt.y + 6), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  const p = n.ch1Evening.snacker;
  let seen = false;
  for (let i = 0; i < 40 && !n.ch1Evening.alarm; i++) {
    hold();
    // keep the sweep on him (a tick would otherwise run the cone off)
    p.t = SW.quiet + SW.warn + SW.sweep * 0.5;
    seen = seen || B.seenNow();
    ss.tick(0.05);
    ss.drawFrame();
  }
  const al = n.ch1Evening.alarm,
    s = n.ch1Evening;
  if (al) {
    // play the alarm out (run, security, hide-or-caught) with him held still: the lockup card names who saw him
    let card = null;
    for (let i = 0; i < 600 && !card; i++) {
      hold();
      ss.tick(0.05);
      const c = n.cur;
      c && c.k === "bub" && /saw Squatch/.test(c.b && c.b.text || "") && (card = c.b.text);
      c && c.k === "card" && /saw Squatch/.test(JSON.stringify(c).slice(0, 4000)) && (card = (JSON.stringify(c).match(/[A-Z][a-z ]*saw Squatch[^"]*/) || [""])[0]);
      c && c.k === "bub" && ((n.bt = 1), ss.opTap());
    }
    return { by: al.w && al.w.id, who: al.who || "", card };
  }
  return al ? { by: al.w && al.w.id, who: al.who || "" } : { seen, ctrl: n.ctrl, cur: !!(n.cur), pose: s.pose, seenBy: s.seenBy, seenT: +(s.seenT || 0).toFixed(2), x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
}, SNACKER);

const url = page.url().replace(/\?.*$/, "");
// Brian 2026-11-29 ("His cone should stay on when he's snacking ... His cone isn't everywhere"): while he eats his cone
// is on, still, toward the counter's front end; near him it is drawn, and held in it the one capture rule starts
await page.goto(url + "?beat=evening:142");
await new Promise((q) => setTimeout(q, 700));
const snEat = await page.evaluate((SW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening");
  n.q = [];
  n.cur = null;
  B.jump("backhall");
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  const p = n.ch1Evening.snacker;
  const at = { x: 790, y: 580 }; // on the floor just below him, by the counter's front end
  const hold = () => ((n.sq.x = at.x), (n.sq.y = at.y), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  const show = () => ((B.debug().drew || {}).cones || []).filter((c) => c.id === SW.id && c.show > 0).length;
  // near, eating, and outside his cone (above him, by the lower stool's side): drawn
  n.sq.x = 740;
  n.sq.y = 500;
  p.t = 1;
  ss.drawFrame();
  const out = { drawnEating: show() > 0, eating: ((B.debug().drew || {}).snacker || {}).eating };
  p.t = SW.quiet + SW.warn * 0.5;
  ss.drawFrame();
  out.drawnWarn = show() > 0;
  let seen = false;
  for (let i = 0; i < 40 && !n.ch1Evening.alarm; i++) {
    hold();
    p.t = 1; // keep him eating
    seen = seen || B.seenNow();
    ss.tick(0.05);
    ss.drawFrame();
  }
  out.seen = seen;
  out.by = n.ch1Evening.alarm && n.ch1Evening.alarm.w && n.ch1Evening.alarm.w.id;
  return out;
}, SNACKER);
await page.goto(url + "?beat=escape");
await new Promise((q) => setTimeout(q, 700));
const pzFar = await page.evaluate((PW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape");
  n.q = [];
  n.cur = null;
  B.jump("sneak");
  n.room = "passage";
  n.sqPose = "stand";
  n.ch1Escape.pose = "stand";
  n.moPose = "hidden";
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  const out = { farShows: 0, farFrames: 0, pathSeen: 0, pathFrames: 0 };
  const park = () => ((n.sq.x = 780), (n.sq.y = 360), (n.sqPose = "stand"), (n.ch1Escape.pose = "stand"));
  const show = () => ((B.debug().drew || {}).cones || []).filter((c) => c.id === PW.id && c.show > 0).length;
  const sees = () => !!(B.debug().drew || {}).pizzaSees;
  park();
  for (let i = 0; i < 140; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    out.farFrames++;
    show() && out.farShows++;
    n.ch1Escape.pizza.t = PW.hidden + PW.peek * 0.5;
    for (let k = 0; k <= 8; k++) {
      n.sq.x = 96 + ((920 - 96) * k) / 8;
      n.sq.y = 345 + ((330 - 345) * k) / 8;
      n.sqPose = "stand";
      n.ch1Escape.pose = "stand";
      ss.drawFrame();
      out.pathFrames++;
      sees() && out.pathSeen++;
    }
    park();
  }
  const p = n.ch1Escape.pizza;
  p.t = PW.hidden + PW.peek * 0.5;
  const x = PW.x + PW.lean,
    pt = { x: x + Math.cos(PW.a) * 80, y: PW.y - 28 + Math.sin(PW.a) * 80 };
  n.sq.x = pt.x;
  n.sq.y = pt.y + 36;
  n.sqPose = "stand";
  n.ch1Escape.pose = "stand";
  ss.drawFrame();
  out.drawnNear = show() > 0;
  out.pizza = (B.debug().drew || {}).pizza || null;
  out.sqOver = !!(B.debug().drew || {}).pizzaSqOver;
  out.step = n.ch1Escape.step;
  out.room = n.room;
  return out;
}, PIZZA);
await page.screenshot({ path: join(shotDir, "pizza-bot-cone.png") });
const pzAlarm = await page.evaluate((PW) => {
  const ss = window.__ss,
    n = ss.op,
    x = PW.x + PW.lean,
    pt = { x: x + Math.cos(PW.a) * 80, y: PW.y - 28 + Math.sin(PW.a) * 80 };
  const hold = () => ((n.sq.x = pt.x), (n.sq.y = pt.y + 36), (n.sqPose = "stand"), (n.ch1Escape.pose = "stand"));
  const p = n.ch1Escape.pizza;
  for (let i = 0; i < 40; i++) {
    if (!n.ch1Escape) break;
    hold();
    p.t = PW.hidden + PW.peek * 0.5;
    ss.tick(0.05);
    const es = n.ch1Escape;
    if (es && es.pizzaCaught === PW.id) return { by: es.pizzaCaught };
    if (n.cur && n.cur.id === "jail") return { by: PW.id, card: true };
  }
  const es = n.ch1Escape;
  return { by: es && es.pizzaCaught, ctrl: n.ctrl, cur: n.cur && n.cur.id, x: Math.round(n.sq.x), y: Math.round(n.sq.y), step: es && es.step, room: n.room };
}, PIZZA);

g.check("snacker: the walk home through the main hall", snFar.step === "backhall" && snFar.room === "hall", snFar);
g.check("snacker: far from him, his cone is not drawn", snFar.farFrames > 40 && snFar.farShows === 0, snFar);
g.check("snacker: the door-to-door walk stays outside his cone", snFar.pathFrames > 40 && snFar.pathSeen === 0, snFar);
g.check("snacker: the thunk plays as the warning", snFar.thunk >= 1, snFar);
g.check("snacker: he is drawn", !!snFar.snacker, snFar.snacker);
g.check("snacker: near him while the cone sweeps, it is drawn", snFar.drawnNear, snFar);
g.check("snacker: held in his cone, the alarm starts, him its witness", !!snAlarm && snAlarm.by === SNACKER.id, snAlarm);
// Brian 2026-11-29: no vending machine (it appeared out of nowhere and could be walked over); he stands at the bar
// counter the hall already has, on free floor beside it, his feet clear of the counter, the stools and the wall
const counter = HALL_COUNTER.find((b) => b.id === "counter"),
  hisFeet = { x0: SNACKER.x - 25, x1: SNACKER.x + 25, y0: SNACKER.y - 14, y1: SNACKER.y + 8 },
  overlapsFeet = (b) => hisFeet.x0 < b.x1 - 2 && hisFeet.x1 > b.x0 + 2 && hisFeet.y0 < b.y1 && hisFeet.y1 > b.y0;
g.check("snacker: no vending machine (no machine in his table, nothing draws one)", !("machine" in SNACKER) && !("drawVending" in SNACKER_MOD));
g.check("snacker: he stands at the bar counter, beside it (its left side, along its length)", SNACKER.x < counter.x0 && counter.x0 - SNACKER.x <= 30 && SNACKER.y > counter.y0 && SNACKER.y < counter.y1, { x: SNACKER.x, y: SNACKER.y, counter });
g.check("snacker: his feet are on free floor (clear of the counter, the stools, the crates, the plants)", !LUNCH_SOLIDS.some(overlapsFeet), hisFeet);
g.check("snacker: Squatch cannot walk through him", snFar.solidAtHim, snFar);
// Brian 2026-11-29 ("voraciously snacking"): quiet, he eats, his hand at his mouth again and again; warned or sweeping, he stops
const chompAt = (t) => snackerChomp({ t, thunk: -1 });
const quietTimes = Array.from({ length: Math.floor(SNACKER.quiet / 0.02) }, (_, i) => i * 0.02);
const mouthVisits = quietTimes.reduce((n, t, i) => n + (chompAt(t) >= 0.95 && (i === 0 || chompAt(quietTimes[i - 1]) < 0.95) ? 1 : 0), 0);
const handDowns = quietTimes.filter((t) => chompAt(t) <= 0.05).length;
g.check("snacker: quiet, he eats, his hand at his mouth many times (at least 3 bites)", mouthVisits >= 3 * SNACKER_EATING.chomps && handDowns > 0 && Math.floor(SNACKER.quiet / SNACKER_EATING.bite) >= 3, { mouthVisits, handDowns });
g.check("snacker: drawn eating while quiet", snFar.quietDrew.phase === "quiet" && snFar.quietDrew.eating === true, snFar.quietDrew);
g.check("snacker: the thunk has played, he stops eating (arms down, he looks)", snFar.warnDrew.phase === "warn" && snFar.warnDrew.eating === false && chompAt(SNACKER.quiet + 0.1) === null, snFar.warnDrew);
g.check("snacker: his cone sweeps, he is not eating", !!snFar.snacker && snFar.snacker.phase === "sweep" && snFar.snacker.eating === false && chompAt(SNACKER.quiet + SNACKER.warn + 0.5) === null, snFar.snacker);
const angleAt = (t) => snackerAngle({ t, thunk: -1 });
let maxStep = 0;
for (let t = 0.02; t < 3 * (SNACKER.quiet + SNACKER.warn + SNACKER.sweep); t += 0.02) maxStep = Math.max(maxStep, Math.abs(angleAt(t) - angleAt(t - 0.02)));
g.check("snacker: eating, his cone is on and still, the way he faces (toward the counter)", angleAt(1) === SNACKER.still && angleAt(2.5) === SNACKER.still && snackerCone({ t: 1, thunk: -1 }, (id, x, y, a) => ({ id, a }), {}) && snackerFacing({ t: 1, thunk: -1 }) === 1 && Math.cos(SNACKER.still) > 0);
g.check("snacker: his cone swings, never pops (still to the sweep over the warning, back after the sweep)", maxStep < 0.15 && Math.abs(angleAt(SNACKER.quiet + SNACKER.warn) - SNACKER.a0) < 1e-9, { maxStep });
g.check("snacker: near him while he eats (and while warned), his cone is drawn", snEat.drawnEating && snEat.eating === true && snEat.drawnWarn, snEat);
g.check("snacker: held in his cone while he eats, the alarm starts, him its witness", snEat.seen && snEat.by === SNACKER.id, snEat);
g.check("snacker: he is Lou, the alien janitor (Brian 2026-11-29, H)", SNACKER.who === "lou" && !("guest" in SNACKER));
g.check("snacker: caught by him, the lockup card says a worker saw Squatch", !!snAlarm && /^A worker saw Squatch/.test(snAlarm.card || ""), snAlarm);
g.check("pizza bot: the escape night's hallway, on the walk to the bay", pzFar.step === "sneak" && pzFar.room === "passage", pzFar);
g.check("pizza bot: far from him, his cone is not drawn", pzFar.farFrames > 40 && pzFar.farShows === 0, pzFar);
g.check("pizza bot: the door-to-door walk stays outside his cone", pzFar.pathFrames > 40 && pzFar.pathSeen === 0, pzFar);
g.check("pizza bot: he is drawn", !!pzFar.pizza, pzFar.pizza);
g.check("pizza bot: near him while he peeks, his cone is drawn", pzFar.drawnNear, pzFar);
g.check("pizza bot: Squatch is drawn over the cone, not under it (as by the snacker)", pzFar.sqOver, pzFar);
g.check("pizza bot: held in his cone, the alarm starts, him its witness", !!pzAlarm && pzAlarm.by === PIZZA.id, pzAlarm);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("night-obstacles");
