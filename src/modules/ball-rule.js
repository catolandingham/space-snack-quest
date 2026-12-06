/**
 * The ball rule (DECISIONS R43, C20): a balled-up Squatch is noticed only by someone who stays within a radius of him
 * for a number of seconds, their cone on him. The two numbers live in the older program (BALL_NOTICE_RADIUS and
 * BALL_NOTICE_SECONDS, handed over as engine().ball); the fallback here is only for when the engine does not give them.
 *
 * Every room's ball check calls these helpers. What stays in each room, because the rooms differ on purpose:
 *   - which cones count and how a cone "sees" him (the lunch, evening, escape, pickup and bay each use their own),
 *   - whether the radius test is `<=` (lunch, evening, escape, pickup) or `<` (loading bay),
 *   - where the count is kept: a per-watcher map (lunch, evening), a per-robot counter (escape, pickup), or the bay's
 *     shared seenT.
 */

/** The numbers when the engine does not give them (the same as the older program's constants). */
export const BALL_FALLBACK = Object.freeze({ radius: 70, seconds: 2 });

/** The rule's numbers: the engine's `ball` (radius, seconds, drawOn), else the fallback. */
export const ballRuleOf = (e) => (e && e.ball) || BALL_FALLBACK;

/** Is (ax, ay) inside the ball radius of (bx, by)? `strict` leaves out the circle's edge (the loading bay's `<`). */
export function withinBallRadius(ax, ay, bx, by, radius, strict) {
  const d = Math.hypot(ax - bx, ay - by);
  return strict ? d < radius : d <= radius;
}

/** A per-watcher map of seconds spent within reach: each id in `nearIds` gains `dt`, any id not in it starts over. */
export function ballTimes(was, nearIds, dt) {
  const out = {};
  for (const id of Object.keys(nearIds)) out[id] = ((was || {})[id] || 0) + dt;
  return out;
}

/** True when any watcher in the map has reached `seconds`. */
export const ballTimeReached = (times, seconds) => Object.values(times || {}).some((t) => t >= seconds);

/** The id of the first watcher that has reached `seconds`, or undefined. */
export const ballFirstReached = (times, seconds) => Object.keys(times).find((k) => times[k] >= seconds);

/** One watcher's counter: it grows by `dt` while he is within reach and in its cone, and starts over otherwise. */
export const ballCount = (prev, within, dt) => (within ? prev + dt : 0);
