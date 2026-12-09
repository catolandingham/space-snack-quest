/**
 * Isfred comes by after the Mop-Off (Brian, 2026-11-28, Snack Quest Chat: "maybe actually Isfred should come by at that
 * moment, see them, and say, wow, you're really not doing a thorough job. I'm going to post an issue to headquarters";
 * 2026-12-08: "Do it!"). Back in the bay after GO ON, once the robots have bragged ("ROBOTS: 6 SECONDS.", "THE BOSSES
 * ONLY COUNT FAST."), the station manager walks in through the bay's left door, stops at the robots' end of the floor,
 * faces their side, says Brian's two lines (the robots' smeared sticky spots glow soft white while the first is up: the
 * thing it names), and walks back out. Then the robots' news (44c) goes on as before. About 7 seconds.
 * Isfred is his approved drawing (the bridge's drawIsfred, at the bay's size as loading-bay.js draws him) and moves the
 * way he does in the bay on Day 2: straight steps at the bay's people pace. Squatch is at home (the player is Mops), so
 * nobody here can see him and Isfred shows no cone.
 * The visit's state is `l.isfred` in the escape's ch1Escape field, so ↺ and the chapter reset clear it with the rest;
 * it is drawn and answers for his bubble only while the escape is at its "buzzer" step.
 * escape.js has the hooks: buzzer() queues isfredMopoffSteps, drawBay calls drawIsfredMopoff, speakerAt asks
 * isfredMopoffSpeaker.
 */
import { BAY, BAY_PACE } from "./loading-bay-place.js";
import { adultPxFor } from "./room-sizes.js";
import { drawNamedGlow } from "./named-glow.js";
import { robotSmearBoxes } from "./escape-mopoff.js";
import { escapeWords } from "./escape-lines.js";

/** Where he walks and how fast (game pixels; PLACEHOLDERS for Brian). */
export const ISFRED_MOPOFF = Object.freeze({
  // in by the bay's left door (its off-screen spot, the doorway, the step inside), to the robots' end of the floor
  way: Object.freeze([BAY.door.off, BAY.door.edge, BAY.door.step, Object.freeze({ x: 92, y: 470 })]),
  speed: BAY_PACE.people,
  look: 0.5, // seconds he stands and looks at their side before he speaks
  lines: Object.freeze(["isfred-thorough", "isfred-headquarters"]),
  step: "buzzer", // the escape step the visit plays in
});
const ISFRED_SCALE = () => adultPxFor("hangar") / adultPxFor("hall");

function isfredStepToward(o, to, speed, dt) {
  const dx = to.x - o.x,
    dy = to.y - o.y,
    d = Math.hypot(dx, dy),
    k = speed * (dt || 0);
  Math.abs(dx) > 1 && (o.f = dx > 0 ? 1 : -1);
  if (d <= k || d < 0.5) return ((o.x = to.x), (o.y = to.y), true);
  o.x += (dx / d) * k;
  o.y += (dy / d) * k;
  return false;
}
function isfredAlong(o, way, speed, dt) {
  while (o.wi < way.length && isfredStepToward(o, way[o.wi], speed, dt)) ((o.wi += 1), (dt = 0));
  return o.wi >= way.length;
}

/**
 * The visit's story steps, for the escape's queue. `e` is the engine, `L()` the escape's state. Mops turns to watch him
 * come in. Each line waits for NEXT, as every line does.
 */
export function isfredMopoffSteps(e, L) {
  const M = ISFRED_MOPOFF,
    I = () => L().isfred;
  let lookT = 0;
  return [
    e.run(() => (L().isfred = { x: M.way[0].x, y: M.way[0].y, f: 1, wi: 1, show: true, glow: false, out: false })),
    e.until((dt) => isfredAlong(I(), M.way, M.speed, dt)),
    e.run(() => ((I().f = 1), e.face("mops", -1), (lookT = 0))),
    e.until((dt) => (lookT += dt || 0) >= M.look),
    e.run(() => (I().glow = true)),
    e.say("official", escapeWords(M.lines[0])),
    e.run(() => (I().glow = false)),
    e.say("official", escapeWords(M.lines[1])),
    e.run(() => Object.assign(I(), { wi: 0, out: true })),
    e.until((dt) => isfredAlong(I(), [...M.way].reverse(), M.speed, dt)),
    e.run(() => (I().show = false)),
  ];
}

const isfredVisiting = (l) => !!(l && l.isfred && l.isfred.show && l.step === ISFRED_MOPOFF.step);

/** Draws Isfred in the bay (and the soft white glow on the robots' smears while his first line is up). Returns what it drew, or null. */
export function drawIsfredMopoff(ctx, e, l, t) {
  if (!isfredVisiting(l)) return null;
  const I = l.isfred,
    k = ISFRED_SCALE();
  const glow = I.glow ? robotSmearBoxes().map((b) => drawNamedGlow(ctx, b, t, 4)) : [];
  ctx.save();
  ctx.translate(I.x, I.y);
  ctx.scale(k, k);
  e.drawIsfred(ctx, 0, 0, I.f || 1);
  ctx.restore();
  const out = { x: Math.round(I.x), y: Math.round(I.y), f: I.f, glow: glow.length, out: !!I.out };
  if (typeof window !== "undefined") window.__isfredMopoffDrew = out;
  return out;
}

/** Where his bubble points while he is in the bay ("official" is Isfred's speaker id), or null. */
export function isfredMopoffSpeaker(l, who) {
  if (who !== "official" || !isfredVisiting(l)) return null;
  return { x: l.isfred.x, y: l.isfred.y - adultPxFor("hangar") - 4 };
}
