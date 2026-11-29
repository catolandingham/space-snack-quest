/**
 * The midnight snacker (fix 50, the second late-night obstacle). On the night walk through the main hall, on the way
 * to the bin (evening step backhall, the walk home through the main hall), a guest stands at a vending machine on the back wall, in the gap
 * between the wall speaker and the FUR alarm. A thunk is the warning; then his cone sweeps. No words. Seen, the one capture rule (the same path as the sleepwalker). His cone
 * is drawn only when Squatch is near. He is drawn at the hall's adult-guest height, so he stands taller than
 * Squatch. The straight door-to-door walk stays outside the sweep; the floor just off that line does not.
 * Brian 2026-11-28: "people out late night for a snack ... more cones that they always have to hide from."
 */
import { LOCKED_LOOK, lookRound, lookFill } from "./locked-look.js";

/** The numbers (one table): where he stands, his clock, the sweep, and the machine. */
export const SNACKER = Object.freeze({
  id: "snacker",
  step: "backhall",
  guest: "teal", // an approved guest picture (guests.js), drawn at the hall's adult height
  x: 724, // his feet, just left of the machine, in the gap (speaker ends near 700, the alarm starts at 876)
  y: 352,
  quiet: 2.8, // seconds with no cone
  warn: 0.7, // after the thunk, before the cone
  sweep: 1.6, // the cone sweeps from a0 to a1
  a0: 3.05, // along the back wall, to his left
  a1: 3.85, // left and a little up (the straight walk to the hallway door stays outside this)
  machine: Object.freeze({ x: 756, y: 218, w: 60, h: 132 }), // the cabinet against the back wall, top-left and size
});

const CYCLE = SNACKER.quiet + SNACKER.warn + SNACKER.sweep;

/** A fresh snacker (kept on the evening's own state, so ↺ and the chapter reset clear him). */
export function newSnacker() {
  return { t: 0, thunk: -1 };
}

/** "quiet", "warn" (the thunk has played, the cone has not), or "sweep". */
export function snackerPhase(p) {
  if (!p) return "quiet";
  const u = p.t % CYCLE;
  if (u < SNACKER.quiet) return "quiet";
  if (u < SNACKER.quiet + SNACKER.warn) return "warn";
  return "sweep";
}

/** Which way his cone points during the sweep (a0 at the start, a1 at the end). */
export function snackerAngle(p) {
  const u = ((p && p.t) || 0) % CYCLE,
    k = Math.max(0, Math.min(1, (u - SNACKER.quiet - SNACKER.warn) / SNACKER.sweep));
  return SNACKER.a0 + (SNACKER.a1 - SNACKER.a0) * k;
}

/** One step. `onThunk` plays once each time the warning starts. He does not move. */
export function snackerTick(p, dt, onThunk) {
  if (!p) return;
  p.t += dt;
  const n = Math.floor(p.t / CYCLE),
    u = p.t - n * CYCLE;
  if (u >= SNACKER.quiet && p.thunk !== n) ((p.thunk = n), onThunk && onThunk());
}

/** His cone while it sweeps (coneFrom's shape), else null. `nearOnly`: drawn only when Squatch is near. */
export function snackerCone(p, coneFrom, size) {
  return snackerPhase(p) === "sweep" ? { ...coneFrom(SNACKER.id, SNACKER.x, SNACKER.y, snackerAngle(p), size), nearOnly: true } : null;
}

/** The vending machine: a tall cabinet, a dark window, four snack squares, a slot. No words. */
export function drawVending(ctx) {
  const m = SNACKER.machine,
    L = LOCKED_LOOK;
  ctx.save();
  lookRound(ctx, m.x, m.y, m.w, m.h, 5);
  lookFill(ctx, L.deskTop, 2.5);
  // the window
  lookRound(ctx, m.x + 6, m.y + 10, m.w - 12, m.h * 0.55, 3);
  lookFill(ctx, L.bezel, 2);
  const snacks = [L.yellow, L.red, L.green, L.crate],
    cw = (m.w - 20) / 2,
    ch = (m.h * 0.55 - 16) / 2;
  snacks.forEach((col, i) => {
    lookRound(ctx, m.x + 10 + (i % 2) * cw, m.y + 16 + Math.floor(i / 2) * ch, cw - 4, ch - 4, 2);
    lookFill(ctx, col, 1.5);
  });
  // the slot the snack falls into
  lookRound(ctx, m.x + 8, m.y + m.h - 28, m.w - 16, 16, 2);
  lookFill(ctx, L.ink, 0);
  ctx.restore();
}

/** Draws him at `at` ({ x, y }, his feet) with the approved guest pictures. */
export function drawSnacker(ctx, guests, at, h, t) {
  return guests.drawId(ctx, SNACKER.guest, at.x, at.y, h, t || 0);
}
