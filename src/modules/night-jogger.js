/**
 * The night jogger (fix 50, late-night obstacles). One steady lap: out of sight, then across the hallway, then gone.
 * His cone points the way he runs, so the walk behind him is open, and the whole gap is open. No words.
 * The runner is the camera feeds' jogger (origin/art/camera-feeds, src/modules/camera-feeds.js drawFeedJog): the
 * game's teal guest, with the same hop and the lines behind him, and the same stand-in until that picture has loaded.
 * Where: night one's walk through the hallway on the way to the bay (evening.js step "nightway").
 */
import { createGuestArt } from "./guests.js";
import { LOCKED_LOOK, lookFill, lookRound } from "./locked-look.js";

const joggerGuest = createGuestArt();

/**
 * The numbers (one table). One steady lap (Brian 2026-11-29: "a steady, readable rhythm a kid can time, never random;
 * there must always be a way through"): he is out of sight for `gap` seconds (the hallway is free), then runs the
 * whole hallway from the hall end to the bay end in `run` seconds, and is gone again. A kid waits for him to leave,
 * then walks. His cone is the shared cone (coneSize), never a number of his own.
 */
export const NIGHT_JOGGER = Object.freeze({
  id: "night-jogger",
  y: 400,
  x0: 0, // where he comes in: his body is on screen from here (the cone starts only then)
  x1: 960, // where he leaves, the bay end of the screen
  run: 4, // seconds on screen
  gap: 6, // seconds out of sight, hallway free; a normal walk from door to door takes about 4
  tilt: -0.22, // his cone tips up toward the doors' line (y grows downward)
});

/** The length of one lap, seconds. */
export const NIGHT_JOGGER_LAP = NIGHT_JOGGER.gap + NIGHT_JOGGER.run;

/** A fresh jogger, at the start of his gap (Squatch arrives with the whole gap ahead of him). */
export function newNightJogger() {
  return { t: 0, x: NIGHT_JOGGER.x0, f: 1, on: false };
}

/** Is he on screen now? */
export function nightJoggerOn(j) {
  return !!j && j.t >= NIGHT_JOGGER.gap;
}

/** One step of the lap: out of sight, then across. The same every lap. */
export function nightJoggerTick(j, dt) {
  if (!j) return;
  const J = NIGHT_JOGGER;
  j.t = (j.t + dt) % NIGHT_JOGGER_LAP;
  j.on = nightJoggerOn(j);
  j.x = j.on ? J.x0 + ((j.t - J.gap) / J.run) * (J.x1 - J.x0) : J.x0;
  j.f = 1;
}

/** Which way he looks: the way he runs, tipped toward the door line. */
export function nightJoggerAngle(j) {
  return NIGHT_JOGGER.tilt;
}

/** His cone (coneFrom's shape), only while he is on screen. Drawn whole, as every cone is. */
export function nightJoggerCone(j, coneFrom, size) {
  if (!j || !j.on) return null;
  return { ...coneFrom(NIGHT_JOGGER.id, j.x, NIGHT_JOGGER.y, nightJoggerAngle(j), size), nearOnly: true, onScreen: true, catch: true };
}

/**
 * The camera feeds' runner, at his feet `at` ({ x, y }), `h` tall. The teal guest faces the way he runs; the lines
 * trail behind him. The stand-in is the feeds' own, until the guest picture has loaded.
 */
export function drawNightJogger(ctx, j, h, t) {
  if (!j || !j.on) return;
  const x = j.x,
    y = NIGHT_JOGGER.y,
    hop = Math.abs(Math.sin(t * 16)) * h * 0.045,
    back = -j.f;
  ctx.save();
  ctx.strokeStyle = "rgba(80,86,100,0.55)";
  ctx.lineWidth = Math.max(1.5, h * 0.02);
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const yy = y - h * (0.32 + i * 0.1);
    ctx.beginPath();
    ctx.moveTo(x + back * h * 0.08, yy);
    ctx.lineTo(x + back * h * (0.22 + i * 0.06), yy);
    ctx.stroke();
  }
  ctx.translate(x, y - hop);
  ctx.rotate(j.f < 0 ? 0.08 : -0.08);
  j.f < 0 && ctx.scale(-1, 1);
  joggerGuest.drawId(ctx, "teal", 0, 0, h, 0) || drawNightJoggerStandIn(ctx, h, t);
  ctx.restore();
}

/** The feeds' stand-in (camera-feeds.js drawJoggerStandIn): a runner who is not Squatch and not Mops. */
function drawNightJoggerStandIn(ctx, h, t) {
  const k = h / 78,
    step = Math.sin(t * 14);
  ctx.strokeStyle = LOCKED_LOOK.ink;
  ctx.lineWidth = Math.max(1.5, 3 * k);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4 * k, -20 * k);
  ctx.lineTo(-4 * k + step * 12 * k, 0);
  ctx.moveTo(5 * k, -20 * k);
  ctx.lineTo(5 * k - step * 12 * k, 0);
  ctx.stroke();
  lookRound(ctx, -11 * k, -46 * k, 22 * k, 28 * k, 5 * k);
  lookFill(ctx, "#3478f6", 1.5 * k);
  ctx.beginPath();
  ctx.arc(2 * k, -54 * k, 9 * k, 0, Math.PI * 2);
  lookFill(ctx, "#f2c1b0", 1.5 * k);
}
