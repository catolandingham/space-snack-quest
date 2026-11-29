/**
 * The slow-dancing couple (fix 50, late-night obstacles). One pair, holding each other and swaying together, in the
 * main hall. Their cones sweep round together like a lighthouse: most of the turn the beams point away, and the walk
 * is open. No words.
 * Brian 2026-11-28: "people out late night for a snack or something else ... more cones that they always have to hide
 * from." Then: draw them as one slow-dancing pair, and sort that pair by its feet with everyone else, so Squatch in
 * front is drawn over them. They are the game's own person drawing (party-art.js drawPerson), never Squatch and never
 * Mops.
 * Where: night one's walk through the main hall on the way to the bin (evening.js step "nighthall").
 */
import { drawPerson } from "./party-art.js";

/** The numbers (one table): where the pair stands, how they hold and sway, how fast the beams sweep, and how long a beam is. */
export const NIGHT_DANCERS = Object.freeze({
  ids: Object.freeze(["dancer-a", "dancer-b"]),
  // open floor of the main hall, between home's door and the hallway door, clear of the middle plant and the crates.
  // One feet line for the whole pair (depth sort).
  x: 560,
  y: 400,
  hold: 28, // px between their centers: close enough that the raised arms meet
  dance: 1.15, // the shared sway, radians a second
  sway: 7, // how far the pair slides, together, as they sway
  sweep: 0.5, // radians a second: one full turn of the lighthouse
  gap: 0.8, // the second beam follows the first by this much, so the two sweep as a pair
  len: 130, // shorter than a room cone: home's door and the hallway door stay outside it
  looks: Object.freeze([
    Object.freeze({ skin: "#e4ba94", shirt: "#3a6ea5", pants: "#2c3e50", hair: "#1e2430" }),
    Object.freeze({ skin: "#a8704e", shirt: "#d4556a", pants: "#3a3f52", hair: "#6b4a2c" }),
  ]),
});

/** A fresh couple (kept on the evening's own state, so ↺ and the chapter reset clear them). */
export function newNightDancers() {
  return { t: 0 };
}

/** One step: the lighthouse clock. They stay where they are. */
export function nightDancersTick(d, dt) {
  if (d) d.t += dt;
}

/** How far the pair has slid this moment (both of them, the same way). */
export function nightDancerSway(d) {
  return Math.sin(((d && d.t) || 0) * NIGHT_DANCERS.dance) * NIGHT_DANCERS.sway;
}

/** Which way beam `i` points now. */
export function nightDancerAngle(d, i) {
  const D = NIGHT_DANCERS;
  return (d ? d.t : 0) * D.sweep + i * D.gap;
}

/** Where dancer `i` stands (his feet). Both stand on the pair's one feet line. */
export function nightDancerSpot(i, d) {
  const D = NIGHT_DANCERS,
    s = i === 0 ? -1 : 1;
  return { id: D.ids[i], x: D.x + nightDancerSway(d) + (s * D.hold) / 2, y: D.y };
}

/** Both cones (coneFrom's shape), sweeping. `nearOnly`: drawn only as Squatch comes near (the distance fade). */
export function nightDancerCones(d, coneFrom, size) {
  if (!d) return [];
  return [0, 1].map((i) => {
    const p = nightDancerSpot(i, d);
    return { ...coneFrom(p.id, p.x, p.y, nightDancerAngle(d, i), size), len: NIGHT_DANCERS.len, nearOnly: true, catch: true };
  });
}

/**
 * The pair, as one drawing: they face each other, each near arm up across the other's shoulder (drawPerson's own arm),
 * and they sway on the one feet line. `h` is a grown-up's height in this room.
 */
export function drawNightPair(ctx, d, h, t) {
  const D = NIGHT_DANCERS,
    rock = Math.sin(((d && d.t) || 0) * D.dance);
  for (let i = 0; i < 2; i++) {
    const p = nightDancerSpot(i, d);
    drawPerson(ctx, p.x, p.y, h, { ...D.looks[i], lean: 0.2 + rock * 0.08, armUp: 0.95 }, i === 0 ? 1 : -1, t);
  }
}
