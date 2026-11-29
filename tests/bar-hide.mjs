/**
 * Round 9, fix 36 (Brian 2026-11-28): hiding behind the bar (36b, the party hall's cleaning robots).
 *   "He keeps clicking on the yellow, but it won't let him back there": a tap on the yellow aisle is HIDE · bar.
 *   "he should have to get into the ball. But then we just need to make it obvious that he should stay in the ball,
 *   and it needs to go to the announcement pretty quickly thereafter": down in the aisle ROLL · ball, pulsing, is the
 *   only thing to do; he cannot walk out of the aisle; pressed, he stays rolled up and the announcement comes within 2 s.
 *   "outside the aisle a ball does not count": no ROLL · ball out on the hall floor.
 *   node tests/bar-hide.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9925, name: "bar-hide" });
const PHONE = { width: 812, height: 375, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const { page } = await g.open("?beat=evening:37", PHONE);
await new Promise((r) => setTimeout(r, 900));
const r = await page.evaluate(() => {
  const ss = window.__ss, n = ss.op, ev = window.SSQ.beat("ch1-evening"), bay = window.SSQ.beat("ch1-bay");
  const run = (secs, until, each) => { for (let i = 0; i < secs * 20; i++) { if (until && until()) return true; each && each(); n.cur && (n.cur.k === "bub" || n.cur.k === "card") && (n.bt || 0) > 0.6 && ((n.bt = 1), ss.opTap()); ss.tick(0.05); } return until ? !!until() : true; };
  const st = () => (n.ch1Evening || {}).step;
  n.q = []; n.cur = null; ss.ch1JumpBeat(37); ss.tick(0.05);
  n.sq.x = 60; n.sq.y = 330;
  run(30, () => bay.active() && n.ctrl && !n.cur && n.room === "hall");
  const out = { inHall: n.room === "hall" && (n.ch1Bay || {}).step === "hall" };
  // away from the bar, on the open floor: no ROLL · ball
  n.sq.x = 500; n.sq.y = 450; ss.tick(0.05);
  out.floorOffers = (ss.spotsNow() || []).filter((q) => q && q.verb).map((q) => q.verb + " · " + q.cap);
  n.sq.x = 850; n.sq.y = 320; ss.tick(0.05);
  // a tap on the yellow aisle
  ss.tapAt(893, 450);
  run(4, () => st() !== "hallsneak");
  out.afterTap = st();
  run(30, () => st() === "rollup" && n.ctrl && !n.cur);
  out.rollup = st();
  const o = ss.offerNow();
  out.offer = o && o.verb + " · " + o.cap;
  out.hot = !!(o && (o.hot || (o.spot && o.spot.hot)));
  out.chip = n.ch1Chip;
  // trying to walk out of the aisle: he stays in it
  const A = { x0: 862, x1: 924, y0: 352, y1: 548 };
  n.sq.x = 700; n.sq.y = 450; ss.tick(0.05);
  out.kept = n.sq.x >= A.x0 && n.sq.x <= A.x1 && n.sq.y >= A.y0 && n.sq.y <= A.y1;
  const o2 = ss.offerNow();
  out.dbg = { step: st(), ctrl: n.ctrl, cur: n.cur && n.cur.k, sq: [n.sq.x, n.sq.y], pose: n.ch1Evening.pose, bay: (n.ch1Bay || {}).step };
  if (!o2) return out;
  o2.f();
  out.pose = n.ch1Evening.pose;
  out.ctrlAfter = n.ctrl;
  let t = 0;
  run(4, () => n.cur && n.cur.b && n.cur.b.text === "The Great Red Storm is passing!", () => (t += 0.05));
  out.paIn = t;
  out.poseAtPa = n.ch1Evening.pose;
  // (fix 36) the ball breathes: drawn over a few seconds it swells and settles
  const ys = [], ks = [];
  for (let i = 0; i < 60; i++) {
    ss.drawFrame();
    const d = ev.debug().drew, b = d && d.ball;
    b && (ys.push(b.y), ks.push(b.scale));
    ss.tick(0.05);
  }
  out.breath = { n: ys.length, dy: ys.length ? Math.max(...ys) - Math.min(...ys) : 0, dk: ks.length ? Math.max(...ks) / Math.min(...ks) : 1 };
  return out;
});
// (fix 36) every robot cone that holds him standing starts the capture: standing in the aisle with ROLL · ball not
// pressed, a cleaning robot turned to him, its cone on him for its half second: the alarm (a robot, at the bar)
const held = await page.evaluate(() => {
  const ss = window.__ss, n = ss.op, ev = window.SSQ.beat("ch1-evening"), bay = window.SSQ.beat("ch1-bay");
  const run = (secs, until) => { for (let i = 0; i < secs * 20; i++) { if (until && until()) return true; n.cur && (n.cur.k === "bub" || n.cur.k === "card") && (n.bt || 0) > 0.6 && ((n.bt = 1), ss.opTap()); ss.tick(0.05); } return until ? !!until() : true; };
  const st = () => (n.ch1Evening || {}).step;
  n.q = []; n.cur = null; ss.ch1JumpBeat(37); ss.tick(0.05);
  n.sq.x = 60; n.sq.y = 330;
  run(30, () => bay.active() && n.ctrl && !n.cur && n.room === "hall");
  n.sq.x = 850; n.sq.y = 320; ss.tick(0.05);
  ss.tapAt(893, 450);
  run(30, () => st() === "rollup" && n.ctrl && !n.cur);
  const s = n.ch1Evening, r = (s.cleaners || [])[0];
  if (!r) return { none: true, step: st() };
  // the robot stops just in front of him, looking his way (it mops along the floor: here it looks right at him)
  r.stop = true; r.x = n.sq.x - 90; r.y = n.sq.y; r.f = 1;
  run(2, () => !!s.alarm);
  return { step: st(), alarm: s.alarm && { who: s.alarm.who, w: s.alarm.w.id }, robot: r.id };
});
g.check("in the aisle, standing: a cleaning robot's cone that holds him starts the capture (a robot raises the alarm)", held.alarm && held.alarm.who === "who-robot" && held.alarm.w === held.robot, held);
g.check("rolled up in the aisle the ball breathes: it rises and swells a little, slowly", r.breath.n > 20 && r.breath.dy >= 1 && r.breath.dk > 1.02, r.breath);
g.check("36b starts in the hall", r.inHall, r);
g.check("no ROLL · ball out on the hall floor", !r.floorOffers.includes("ROLL · ball"), r.floorOffers);
g.check("a tap on the yellow aisle walks him down into it and that is HIDE · bar (the evening takes over; Mops waits out of the way)", ["tostorm", "rollup"].includes(r.afterTap) && r.rollup === "rollup", r.afterTap);
g.check("down in the aisle: ROLL · ball, pulsing, with the chip \"Squatch: roll up!\"", r.rollup === "rollup" && r.offer === "ROLL · ball" && r.hot && r.chip === "Squatch: roll up!", r);
g.check("he cannot walk out of the aisle while ROLL · ball waits", r.kept, r);
g.check("pressed: rolled up (hidden behind the bar) with no control, so he stays so", r.pose === "hidden" && !r.ctrlAfter, r);
g.check("the announcement within 2 s of the ball, and he is still rolled up", r.paIn <= 2 && r.poseAtPa === "hidden", r);
await g.finish("bar-hide");
