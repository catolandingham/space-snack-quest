/**
 * One tap rule for every Chapter 1 action (fix 33 rollout, Brian 2026-11-28): "if you click on the yellow thing, it should
 * just take the action without you having to hit the green button." The lunch sneak tried it first (act-spot.js); this
 * is the same rule for every other spot, through one hand-over the older program calls before its walk-to-the-floor tap
 * (window.SSQ.thingTap, 90-input-shell.js).
 *
 *   - The thing is what the goal's yellow line goes round (the goal's spot only, tapGoalSpot): the spot's own `thing`
 *     box, else its GOAL_TARGETS entry.
 *   - A tap on it (a finger a little off still counts, TAP_FINGER) while he is in reach does the action, as the big
 *     button would. In reach: the button is offered where he stands (the spot's own circle or box), or his feet are
 *     within one body width of the thing's box, on any side (act-spot.js REACH.bodies).
 *   - A tap on it from further away walks him there, round furniture (tap-path.js), to the near edge of the spot, and the
 *     walk ends as soon as he is in reach (tick). The next tap acts. The big button still works.
 *   - Taps anywhere else are not this module's: the older program's floor walk takes them.
 * The lunch sneak, the home morning and the escape office answer their own taps first (14-ch1-day2.js ch1WorldTap).
 */
import { GOAL_TARGETS } from "./goal-targets.js";
import { REACH, bodyWidth } from "./act-spot.js";

/** How far off the thing's box a finger still counts as on it: small, so a tap on the poster beside the office monitor
 * is not taken as a tap on the monitor (kid-play, 2026-11-28: "a tap on LOOK · poster leaves Squatch at the computer"). */
export const TAP_FINGER = 6;
import { findPath } from "./tap-path.js";
import { adultPxFor } from "./room-sizes.js";

/** The box of the thing a spot acts on (its yellow line), or null when it has none. */
export function tapThingBox(room, spot) {
  if (!spot) return null;
  if (spot.thing) return spot.thing;
  const t = GOAL_TARGETS[room + ":" + spot.id];
  return t ? t.rect || t.trace || null : null;
}

/** His body width in this room (as the rooms draw him: 80% of a grown-up, the hall its own size). */
function tapBody(e, room) {
  const k = room === "hall" && e.hallSizes ? e.hallSizes().squatch : (adultPxFor(room) * 0.8) / 45;
  return bodyWidth(k);
}

/** How far `p` is from box `b` (0 inside it). */
function tapGap(b, p) {
  return Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.y0 - p.y, 0, p.y - b.y1));
}

/** Whose feet a spot reads, and whether the player moves them now. */
function tapFeetOf(e, spot) {
  const me = e.playing ? e.playing() : "sq",
    who = spot.who === "mo" ? "mops" : spot.who === "sq" ? "sq" : me;
  return who === me ? e.pos(who) : null;
}

/** True while the spot's action is in reach of `feet`: its button is offered there, or the thing is within a body width. */
export function tapInReach(e, room, spot, feet) {
  if (!feet) return false;
  if (e.inSpot ? e.inSpot(spot) : false) return true;
  const b = tapThingBox(room, spot);
  return !!b && tapGap(b, feet) <= REACH.bodies * tapBody(e, room);
}

/** Where to walk to reach a spot: the near edge of its box or circle (a little inside), or the thing's floor edge. */
function tapWalkPoint(room, spot, feet) {
  if (spot.box) {
    const b = spot.box,
      k = 6;
    return { x: Math.min(b.x1 - k, Math.max(b.x0 + k, feet.x)), y: Math.min(b.y1 - k, Math.max(b.y0 + k, feet.y)) };
  }
  if (spot.r > 0) {
    const d = Math.hypot(feet.x - spot.x, feet.y - spot.y) || 1,
      k = Math.min(1, (spot.r * 0.5) / d);
    return { x: spot.x + (feet.x - spot.x) * k, y: spot.y + (feet.y - spot.y) * k };
  }
  const b = tapThingBox(room, spot);
  return { x: (b.x0 + b.x1) / 2, y: b.y1 + 8 };
}

/**
 * The goal's spot: the one whose thing has the yellow line, the first spot that can be used now (as 12-ch1-redesign.js
 * ch1MarkGoal picks it). Only that thing takes taps: the bed, the closet and the other things with no line are walked to
 * as floor (a tap near the bed must not flop him onto it).
 */
export function tapGoalSpot(spots) {
  const s = (spots || []).find((o) => o && (o.verb || o.walk) && o.when !== false);
  return s && s.verb && s.f ? s : null;
}

/** The goal's spot when a tap at (x, y) is on its thing (a finger a little off still counts), else null. */
function tapHit(room, spots, x, y) {
  const s = tapGoalSpot(spots),
    b = s && tapThingBox(room, s),
    f = TAP_FINGER;
  return b && x > b.x0 - f && x < b.x1 + f && y > b.y0 - f && y < b.y1 + f ? s : null;
}

/**
 * A tap on the picture at world position (x, y) (in the hall, the camera added). Returns true when the tap was used: it
 * acted, or it started a walk to the thing.
 */
export function thingTapAt(e, x, y) {
  if (!e || !e.get("ctrl") || (e.current && e.current()) || !e.spotsQ) return false;
  const room = e.room(),
    s = tapHit(room, e.spotsQ(), x, y),
    feet = s && tapFeetOf(e, s);
  if (!feet) return false;
  if (tapInReach(e, room, s, feet)) {
    e.set("walkTo", null);
    s.f();
    return true;
  }
  const at = e.time(),
    p = tapWalkPoint(room, s, feet),
    bounds = e.roomBounds(),
    walk = { x: Math.min(bounds.x1, Math.max(bounds.x0, p.x)), y: Math.min(bounds.y1, Math.max(bounds.y0, p.y)), room, lx: feet.x, ly: feet.y, lt: at, at, thingGoal: s.id };
  const path = findPath(feet, walk, bounds, e.roomSolids());
  path && path.length && ((walk.path = path), (walk.x = path[path.length - 1].x), (walk.y = path[path.length - 1].y));
  e.set("walkTo", walk);
  return true;
}

/**
 * Every frame: a tap's walk to a thing ends as soon as he is in its reach (the next tap does it). For a spot with its
 * own circle or box, that is where its button is offered: the walk goes on until the big button shows, so the button
 * and the next tap agree. (2026-11-28, the combine's kid-play: in the vent room he is drawn 3.65 times, so one body
 * width is 177 px, wider than the toy box's circle (56); the walk to PICK UP · horns ended 173 px right of the box with
 * no button showing, and the robot's next tap took the horns from there.) A tap while he stands within a body width
 * still acts at once (thingTapAt).
 */
export function thingTapTick(e) {
  const w = e && e.get("walkTo");
  if (!w || !w.thingGoal || !e.spotsQ) return;
  const room = e.room(),
    s = room === w.room ? e.spotsQ().find((q) => q && q.id === w.thingGoal && q.when !== false) : null;
  if (!s) return void (w.thingGoal = "");
  const feet = tapFeetOf(e, s),
    there = (s.box || s.r > 0) && e.inSpot ? !!feet && e.inSpot(s) : tapInReach(e, room, s, feet);
  there && e.set("walkTo", null);
}
