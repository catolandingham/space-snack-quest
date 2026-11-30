/**
 * The night jogger (fix 50, late-night obstacles). He circles the hallway in one steady oval. His cone points the way he
 * runs, so the walk behind him is open: follow him through. No words.
 * The runner is the camera feeds' jogger (origin/art/camera-feeds, src/modules/camera-feeds.js drawFeedJog): the
 * game's teal guest, with the same hop and the lines behind him, and the same stand-in until that picture has loaded.
 * Where: night one's two walks through the hallway, out to the bay (evening.js step "nightway") and home (step "backway").
 */
import { createGuestArt } from "./guests.js";
import { LOCKED_LOOK, lookFill, lookRound } from "./locked-look.js";

const joggerGuest = createGuestArt();

/**
 * The numbers (one table). Brian 2026-11-29: "maybe he could run circles in the hall instead, so we'd have to follow
 * behind him" and "he just circles the hall and never leaves during both passes". He runs one oval, the same every lap:
 * along the back of the floor to the right, round the right end, along the front to the left, round the left end.
 * He is always on screen and always on the floor. His cone points the way he runs (it swings round at each end) and is
 * the shared cone (coneSize); his catch time is the shared one. The way past is to fall in behind him and follow him
 * through; his back is safe, his front is not. His pace is 80% of Squatch's walk (190 px a second).
 */
export const NIGHT_JOGGER = Object.freeze({
  id: "night-jogger",
  yBack: 340, // the back lane
  yFront: 540, // the front lane
  xl: 210, // the left end of the straights (the left turn's far edge is 100 px further left)
  xr: 750, // the right end of the straights
  speed: 152, // px a second: 80% of the walk (190)
});

const J = NIGHT_JOGGER,
  RAD = (J.yFront - J.yBack) / 2,
  W = J.xr - J.xl,
  ARC = Math.PI * RAD;

/** The length of one lap, px, and in seconds. */
export const NIGHT_JOGGER_PATH = 2 * W + 2 * ARC;
export const NIGHT_JOGGER_LAP = NIGHT_JOGGER_PATH / J.speed;

/** Where on the oval, and which way he faces, at distance `s` along it. */
export function nightJoggerAt(s) {
  s = ((s % NIGHT_JOGGER_PATH) + NIGHT_JOGGER_PATH) % NIGHT_JOGGER_PATH;
  const cy = (J.yBack + J.yFront) / 2;
  if (s < W) return { x: J.xl + s, y: J.yBack, h: 0 };
  s -= W;
  if (s < ARC) {
    const th = -Math.PI / 2 + s / RAD;
    return { x: J.xr + RAD * Math.cos(th), y: cy + RAD * Math.sin(th), h: th + Math.PI / 2 };
  }
  s -= ARC;
  if (s < W) return { x: J.xr - s, y: J.yFront, h: Math.PI };
  s -= W;
  const th = Math.PI / 2 + s / RAD;
  return { x: J.xl + RAD * Math.cos(th), y: cy + RAD * Math.sin(th), h: th + Math.PI / 2 };
}

/** A fresh jogger. On the walk out (step nightway) he is on the back lane ahead of Squatch, running right; on the walk home (backway) he is on the front lane near the bay end, running left. */
export function newNightJogger(step) {
  const s = step === "backway" ? W + ARC + (J.xr - 700) : 120;
  return nightJoggerPlace({ s });
}

function nightJoggerPlace(j) {
  const p = nightJoggerAt(j.s);
  return Object.assign(j, { x: p.x, y: p.y, h: p.h, f: Math.cos(p.h) >= 0 ? 1 : -1, on: true });
}

/** One step round the oval. */
export function nightJoggerTick(j, dt) {
  if (!j) return;
  j.s = (j.s + J.speed * dt) % NIGHT_JOGGER_PATH;
  nightJoggerPlace(j);
}

/** Which way he looks: the way he runs. */
export function nightJoggerAngle(j) {
  return j.h;
}

/** His cone (coneFrom's shape). Drawn whole while he is on screen, which is always. */
export function nightJoggerCone(j, coneFrom, size) {
  if (!j) return null;
  return { ...coneFrom(NIGHT_JOGGER.id, j.x, j.y, nightJoggerAngle(j), size), nearOnly: true, onScreen: true, catch: true };
}

/**
 * The camera feeds' runner, at his feet `at` ({ x, y }), `h` tall. The teal guest faces the way he runs; the lines
 * trail behind him. The stand-in is the feeds' own, until the guest picture has loaded.
 */
export function drawNightJogger(ctx, j, h, t) {
  if (!j) return;
  const x = j.x,
    y = j.y,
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
