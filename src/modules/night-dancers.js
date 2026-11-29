/**
 * The slow-dancing couple (fix 50, late-night obstacles). Two guests sway on the spot in the main hall, and their cones
 * sweep round together like a lighthouse: most of the turn the beams point away, and the walk is open. No words.
 * Brian 2026-11-28: "people out late night for a snack or something else ... more cones that they always have to hide
 * from." They are the game's own guests (guests.js); a guest picture that has not loaded yet is the game's person
 * drawing (party-art.js), never Squatch and never Mops.
 * Where: night one's walk through the main hall on the way to the bin (evening.js step "nighthall").
 */
import { drawPerson } from "./party-art.js";

/** The numbers (one table): where the couple stands, how fast the beams sweep, and how long a beam is. */
export const NIGHT_DANCERS = Object.freeze({
  ids: Object.freeze(["dancer-a", "dancer-b"]),
  guests: Object.freeze(["camera", "teal"]),
  // open floor of the main hall, between home's door and the hallway door, clear of the middle plant and the crates
  x: 560,
  y: 400,
  apart: 64,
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

/** Which way beam `i` points now. */
export function nightDancerAngle(d, i) {
  const D = NIGHT_DANCERS;
  return (d ? d.t : 0) * D.sweep + i * D.gap;
}

/** Where dancer `i` stands (his feet). */
export function nightDancerSpot(i) {
  const D = NIGHT_DANCERS,
    s = i === 0 ? -1 : 1;
  return { id: D.ids[i], x: D.x + (s * D.apart) / 2, y: D.y + (i === 0 ? -6 : 8) };
}

/** Both cones (coneFrom's shape), sweeping. `nearOnly`: drawn only as Squatch comes near (the distance fade). */
export function nightDancerCones(d, coneFrom, size) {
  if (!d) return [];
  return [0, 1].map((i) => {
    const p = nightDancerSpot(i);
    return { ...coneFrom(p.id, p.x, p.y, nightDancerAngle(d, i), size), len: NIGHT_DANCERS.len, nearOnly: true, catch: true };
  });
}

/** Draws one of them at his feet, swaying toward the other. `guests` is the game's guest art (bridge.guests). */
export function drawNightDancer(ctx, d, i, h, t, guests) {
  const p = nightDancerSpot(i),
    lean = i === 0 ? 1 : -1,
    sway = Math.sin((d ? d.t : t) * 1.3 + i) * 3;
  if (!(guests && guests.drawId(ctx, NIGHT_DANCERS.guests[i], p.x + sway, p.y, h, t, 0.4, lean))) drawPerson(ctx, p.x + sway, p.y, h, NIGHT_DANCERS.looks[i], lean, t);
}
