/**
 * Where an action works, and what a tap does with it: one rule for every action spot (fix 33, MINI TEST: only the lunch
 * sneak uses it until Brian has tried it). Brian 2026-11-28: "it can be a bit difficult to get in the right place to take
 * action ... it's really hard to get to know when you're in the exact right spot to take action. You kind of have to be
 * watching the action button."
 *
 *   1. Near any side counts. An action is in reach while his feet are within about one body width of the thing's box,
 *      on any side (not a small circle at one floor point). The spot entry carries that box, so the engine's button
 *      (inSpot) and the thing's pulse both come from the one entry (CLAUDE.md: a ring and its trigger, one spot entry).
 *   2. The thing shows it. In reach, the thing's yellow line brightens and pulses (drawReachPulse). No words by the thing
 *      (DECISIONS R26); "VERB · thing" stays on the big button.
 *   3. Taps. A tap on a thing in reach does it. A tap on a thing out of reach walks him there (and stops in reach), so the
 *      next tap does it. Where watchers look (`danger`), a tap walks him straight at the tapped point: furniture stops him
 *      and he slides along it, and the kid steers step by step. In a safe room the walk goes round furniture (tap-path.js).
 */
import { findPath } from "./tap-path.js";

/** How far from the thing's box he may stand (in his body widths), and how near the thing a tap counts as on it. */
export const REACH = Object.freeze({ bodies: 1, finger: 16 });

/** His body width in game pixels at his drawn size `k` (as the lunch sneak's box round him: 80 at size 1.65). */
export function bodyWidth(k) {
  return 80 * (k / 1.65);
}

const reachGrow = (b, d) => ({ x0: b.x0 - d, x1: b.x1 + d, y0: b.y0 - d, y1: b.y1 + d });
const reachInBox = (b, p) => p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1;

/**
 * One action spot: `thing` is the box of what it acts on (the outlined thing), `body` his body width there. The
 * engine's `box` is that thing grown by REACH.bodies body widths, so the button is in reach from any side.
 */
export function actSpot({ id, verb, cap, who = "sq", thing, body, f, at }) {
  // (no floor point x, y: the box, not a circle, says where it works; the thing is what is outlined)
  return { id, verb, cap, who, box: reachGrow(thing, REACH.bodies * body), thing, at: at || [(thing.x0 + thing.x1) / 2, thing.y0], f, reach: true };
}

/** True while `feet` are in the spot's reach (the engine's own test for a box spot). */
export function inReach(spot, feet) {
  return !!spot && !!spot.box && !!feet && reachInBox(spot.box, feet);
}

/** How far `feet` are from the spot's thing (0 on or inside it). */
function reachGap(spot, feet) {
  const b = spot.thing;
  return Math.hypot(Math.max(b.x0 - feet.x, 0, feet.x - b.x1), Math.max(b.y0 - feet.y, 0, feet.y - b.y1));
}

/** The reach spots nearest first (where two reaches meet, the nearer thing's button is the one offered). */
export function nearestFirst(list, feet) {
  return [...list].sort((a, b) => reachGap(a, feet) - reachGap(b, feet));
}

/**
 * The thing's line again, brighter and pulsing, over its usual line (`draw` strokes it), while he is in reach. Returns
 * true when it drew.
 */
export function drawReachPulse(ctx, t, on, draw) {
  if (!on) return false;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.filter = `opacity(${(0.55 + 0.45 * Math.sin((t || 0) * 7)).toFixed(2)})`;
  draw();
  ctx.restore();
  return true;
}

/**
 * A tap on the picture at game position (x, y), `spots` the beat's spots now. A tap on a reach spot's thing: in reach it
 * acts; out of reach he walks there. A tap anywhere else: where watchers look (`danger`), a straight walk; in a safe room
 * false (the older program's walk goes round furniture). True when the tap was used.
 */
export function reachTap(e, spots, x, y, danger) {
  if (!e.get("ctrl") || e.current()) return false;
  const feet = e.pos("sq"),
    hit = spots.find((q) => q && q.reach && q.verb && q.f && q.when !== false && reachInBox(reachGrow(q.thing, REACH.finger), { x, y }));
  if (hit && inReach(hit, feet)) {
    e.set("walkTo", null);
    hit.f();
    return true;
  }
  if (!hit && !danger) return false;
  const b = e.roomBounds(),
    at = e.time(),
    walk = { x: Math.min(b.x1, Math.max(b.x0, x)), y: Math.min(b.y1, Math.max(b.y0, y)), room: e.room(), lx: feet.x, ly: feet.y, lt: at, at, goal: hit ? hit.id : "" };
  if (!danger) {
    const path = findPath(feet, walk, b, e.roomSolids());
    path && path.length && ((walk.path = path), (walk.x = path[path.length - 1].x), (walk.y = path[path.length - 1].y));
  }
  e.set("walkTo", walk);
  return true;
}

/** Every frame: a tap's walk to a thing ends as soon as he is in its reach (the next tap does it). */
export function reachWalkTick(e, spots) {
  const w = e.get("walkTo"),
    s = w && w.goal ? spots.find((q) => q.id === w.goal) : null;
  s && inReach(s, e.pos("sq")) && e.set("walkTo", null);
}
