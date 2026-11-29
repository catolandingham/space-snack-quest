/**
 * The tiny robot vacuum (fix 50, late-night obstacles). It wanders the hallway at random inside a box, with a small
 * cone, long enough to read past him. Seeing Squatch, it beeps and spins, and only then does the one capture rule start. No words: the beep is a
 * sound. The body is the camera feeds' side-view vacuum (origin/art/camera-feeds, src/modules/camera-feeds.js
 * drawSideVacuum), and a turn is that feed's bump and turn (vacuumBumpAt: a squash, then the body narrows and the
 * lamp comes round the other way).
 * Where: night one's walk through the hallway on the way home (evening.js step "backway").
 */
import { LOCKED_LOOK, lookFill, lookRound } from "./locked-look.js";

/** The numbers (one table): where it may wander, how fast, its cone, and how long it spins before the alarm. */
export const NIGHT_VACUUM = Object.freeze({
  id: "night-vacuum",
  x0: 280,
  x1: 680,
  y0: 430,
  y1: 510,
  speed: 42,
  len: 180, // long enough that, with Squatch standing in it, the wedge still shows past him
  half: 0.55,
  spin: 1.1, // seconds of beep and spin before the alarm, while he stays in the cone
  bump: 0.55, // a bump and turn when it meets the edge of its box
  w: 74,
  h: 28,
});

/** A fresh vacuum (kept on the evening's own state, so ↺ and the chapter reset clear it). */
export function newNightVacuum() {
  return { x: 480, y: 430, a: 0.4, n: 1, face: 1, spin: 0, bump: 0, beeped: 0, ready: false, holdA: 0 };
}

/** A heading that points back into the box, scrambled a little so the path is not a loop. The same every play. */
function nightVacuumHeading(v) {
  const V = NIGHT_VACUUM,
    scramble = Math.sin(v.n * 12.9898) * 43758.5453,
    j = scramble - Math.floor(scramble),
    base = Math.atan2((V.y0 + V.y1) / 2 - v.y, (V.x0 + V.x1) / 2 - v.x);
  return base + (j - 0.5) * 1.2;
}

/**
 * One step. `seen`: his cone is on Squatch now. Returns true on the frame the beep starts.
 * While it spins it stays put and keeps the cone where it was when it saw him, so stepping out of the cone ends the
 * spin and the alarm does not start. At the end of the spin, `ready` is set and the caller starts the one capture rule.
 */
export function nightVacuumTick(v, dt, seen) {
  if (!v) return false;
  const V = NIGHT_VACUUM;
  if (seen) {
    let beep = false;
    if (!(v.spin > 0)) ((v.spin = 0.0001), (v.holdA = v.a), (v.beeped = (v.beeped || 0) + 1), (beep = true));
    v.a = v.holdA;
    v.spin += dt;
    v.bump = 0;
    v.spin >= V.spin && (v.ready = true);
    return beep;
  }
  v.spin = 0;
  v.ready = false;
  if (v.bump > 0) {
    v.bump += dt;
    if (v.bump >= V.bump) {
      v.bump = 0;
      v.n += 1;
      v.a = nightVacuumHeading(v);
      v.face = Math.cos(v.a) >= 0 ? 1 : -1;
    }
    return false;
  }
  const nx = v.x + Math.cos(v.a) * V.speed * dt,
    ny = v.y + Math.sin(v.a) * V.speed * dt;
  if (nx < V.x0 || nx > V.x1 || ny < V.y0 || ny > V.y1) v.bump = 0.0001;
  else ((v.x = nx), (v.y = ny), (v.face = Math.cos(v.a) >= 0 ? 1 : -1));
  return false;
}

/** Its cone, pointing the way it is going. `nearOnly`: drawn only as Squatch comes near. */
export function nightVacuumCone(v, coneFrom, size) {
  if (!v) return null;
  const V = NIGHT_VACUUM;
  return { ...coneFrom(V.id, v.x, v.y, v.a, size), len: V.len, half: V.half, nearOnly: true, catch: true };
}

/**
 * The look of a turn, from the feeds' vacuumBumpAt: a short squash, then the body narrows to its end and widens
 * facing the other way. `p` is 0..1 through that turn.
 */
function nightVacuumTurn(p) {
  const squash = p < 0.25,
    k = squash ? 0 : (p - 0.25) / 0.75;
  return { squash, turning: !squash, width: squash ? 1.04 : Math.max(0.3, Math.abs(Math.cos(Math.PI * k))), hit: true };
}

/** How it looks this frame: wandering, bumping the edge of its box, or spinning because it saw him. */
function nightVacuumLook(v) {
  const V = NIGHT_VACUUM;
  if (v.spin > 0) return nightVacuumTurn((v.spin / V.spin) % 1);
  if (v.bump > 0) return nightVacuumTurn(Math.min(1, v.bump / V.bump));
  return { squash: false, turning: false, width: 1, hit: false };
}

/**
 * The feeds' side-view vacuum at its feet (x, y), with the bump and the turn. Motion lines trail while it drives.
 */
export function drawNightVacuum(ctx, v) {
  const V = NIGHT_VACUUM,
    look = nightVacuumLook(v),
    face = v.spin > 0 ? (look.turning && look.width < 0.7 ? -v.face : v.face) : v.face,
    w = V.w,
    h = V.h * (look.squash ? 0.86 : 1);
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.scale(look.width * (face < 0 ? -1 : 1), 1);
  drawNightVacuumSide(ctx, w, h);
  ctx.restore();
  if (!look.turning) {
    ctx.save();
    ctx.strokeStyle = LOCKED_LOOK.feedLine;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1.5, h * 0.07);
    const back = -face;
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = look.hit ? 0.2 : 0.75 - i * 0.18;
      const my = v.y - h * (0.28 + i * 0.22);
      ctx.beginPath();
      ctx.moveTo(v.x + back * w * (0.52 + i * 0.08), my);
      ctx.lineTo(v.x + back * w * (0.78 + i * 0.14), my);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** The feeds' side view (camera-feeds.js drawSideVacuum): a low white disc, a grey bumper, a wheel, a blue lamp. */
function drawNightVacuumSide(ctx, w, h) {
  const L = LOCKED_LOOK;
  ctx.beginPath();
  ctx.ellipse(0, 1, w * 0.46, h * 0.14, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(30,36,48,.22)";
  ctx.fill();
  lookRound(ctx, -w * 0.5, -h, w, h * 0.78, h * 0.28);
  lookFill(ctx, "#f3f5f8", Math.max(1.5, h * 0.09));
  lookRound(ctx, -w * 0.5, -h * 0.42, w, h * 0.28, h * 0.1);
  lookFill(ctx, L.bezel, Math.max(1.2, h * 0.07));
  ctx.beginPath();
  ctx.arc(-w * 0.12, -h * 0.16, h * 0.2, 0, Math.PI * 2);
  lookFill(ctx, "#59657d", Math.max(1.2, h * 0.06));
  lookRound(ctx, -w * 0.16, -h * 1.18, w * 0.32, h * 0.28, h * 0.12);
  lookFill(ctx, "#f3f5f8", Math.max(1.2, h * 0.07));
  ctx.beginPath();
  ctx.arc(w * 0.4, -h * 0.55, Math.max(2.2, h * 0.1), 0, Math.PI * 2);
  ctx.fillStyle = "#8fdcff";
  ctx.fill();
  ctx.lineWidth = Math.max(1, h * 0.05);
  ctx.strokeStyle = L.ink;
  ctx.stroke();
}
