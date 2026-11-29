/**
 * Fixer 2 (i), 2026-11-28 (outside play check 2: "Grabbing the flyer at the party (P3 and P4) only put GRAB · flyer on
 * the button from the left side of the flyer"): the flyer on the counter's far end is in reach from every side he can
 * stand on, one body width round it (act-spot.js REACH), as other actions; far from it the button does not offer it.
 *   1. P4: GRAB · flyer from its left (the room), its right (the staff aisle) and above it (the strip by the counter's
 *      top end); not from the middle of the room.
 *   2. Taken from the aisle side he faces the flyer (left).
 *   SSQ_PORT_OFFSET=4700 node tests/flyer-sides.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9883, name: "flyer-sides" });
const { page, errors, ctx } = await g.open("?beat=party:P4", { width: 375, height: 812 });
await page.evaluate(() => window.__ss.lockedReady);
const r = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op;
  for (let i = 0; i < 400 && !(n.ctrl && !n.cur && !n.q.length); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
  const live = n.ch1PartyNow;
  live && (live.pose = "stand");
  n.sqPose = "stand";
  const label = (x, y) => {
    n.sq.x = x;
    n.sq.y = y;
    n.walkTo = null;
    ss.tick(0.02);
    ss.drawFrame();
    const a = ss.offerNow();
    return { at: [Math.round(n.sq.x), Math.round(n.sq.y)], label: a && a.spot && a.spot.verb ? a.spot.verb + " · " + a.spot.cap : "ACTION" };
  };
  const out = { left: label(790, 420), aisle: label(890, 420), above: label(838, 342), far: label(560, 420) };
  // take it from the aisle side
  n.sq.x = 890;
  n.sq.y = 420;
  ss.tick(0.02);
  const a = ss.offerNow();
  a && a.f && a.f();
  ss.tick(0.05);
  out.faced = n.sq.f;
  out.scene = live && live.scene;
  return out;
});
const G = "GRAB · flyer";
g.check("(i) 1. GRAB · flyer from its left, from the staff aisle on its right, and from above it", r.left.label === G && r.aisle.label === G && r.above.label === G, r);
g.check("(i) 1. not from the middle of the room", r.far.label !== G, r.far);
g.check("(i) 2. taken from the aisle side he faces the flyer (left)", r.faced === -1, r);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await ctx.close();
await g.finish("flyer-sides");
