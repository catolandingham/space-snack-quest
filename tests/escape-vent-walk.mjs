/**
 * The escape after the pink slip (round 9 blocker, outside play check of 2026-11-28): Squatch grabs the slip at the vent
 * (escape-place.js ventStand, in the narrow strip above the mail room) with Mops just left of him, and the goal is
 * "Squatch: go to the office door". With Squatch and Mops solid to each other (room-model.js pushOut) Mops boxed him in:
 * he could not move. A friend never traps him: when keeping apart would push him into a thing or off the floor, he
 * keeps his step and passes.
 *   1. After GRAB the goal is the office door, and taps on the floor walk him away from the vent (left, and down).
 *   2. Tapping the bay's doorway to the hallway takes him into the hallway.
 *   SSQ_PORT_OFFSET=1700 node tests/escape-vent-walk.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9787, name: "escape-vent-walk" });
const { page, errors } = await g.open("?beat=escape:grab", { width: 375, height: 812, isMobile: true, hasTouch: true });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
const r = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape"),
    out = {};
  const idle = () => n.ctrl && !n.cur && !n.q.length;
  for (let i = 0; i < 300 && !idle(); i++) ss.tick(0.05);
  ss.actionDown(), ss.actionUp();
  for (let i = 0; i < 600; i++) {
    ss.tick(0.05);
    if (n.cur && n.cur.k === "bub" && n.bt > 0.4) ss.opTap();
    if (idle() && B.debug().state.step === "tohall") break;
  }
  out.step = B.debug().state.step;
  out.chip = ss.chipNow();
  out.start = { x: Math.round(n.sq.x), y: Math.round(n.sq.y), mops: { x: Math.round(n.mo.x), y: Math.round(n.mo.y) } };
  const walk = (x, y) => {
    ss.tapAt(x, y);
    for (let i = 0; i < 50; i++) ss.tick(0.05);
    return { x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
  };
  out.left = walk(out.start.x - 220, out.start.y + 8);
  out.down = walk(out.left.x, out.left.y + 100);
  for (let k = 0; k < 6 && n.room === "hangar"; k++) {
    ss.tapAt(40, 335);
    for (let i = 0; i < 80 && n.room === "hangar"; i++) ss.tick(0.05);
  }
  out.room = n.room;
  return out;
});
g.check("1. after GRAB the goal is the office door", r.step === "tohall" && r.chip === "Squatch: go to the office door", r);
g.check("1. a tap to the left walks him away from the vent, past Mops", r.left.x < r.start.x - 150, r);
g.check("1. then a tap below walks him down off the strip", r.down.y > r.left.y + 60, r);
g.check("2. a tap on the bay's doorway takes him into the hallway", r.room === "passage", r.room);
g.check("no page errors", errors.length === 0, errors);
await g.finish("escape-vent-walk");
