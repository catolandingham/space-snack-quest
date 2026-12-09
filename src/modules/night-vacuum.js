/**
 * The tiny robot vacuum (fix 50, late-night obstacles). It patrols one line of the hallway, back and forth, with the
 * shared cone. Seeing Squatch, it beeps and spins, and only then does the one capture rule start. No words: the beep is a
 * sound. The body is the camera feeds' side-view vacuum (origin/art/camera-feeds, src/modules/camera-feeds.js
 * drawSideVacuum), and a turn is that feed's bump and turn (vacuumBumpAt: a squash, then the body narrows and the
 * lamp comes round the other way).
 * Where: night one's walk through the hallway on the way home (evening.js step "backway"), and the escape night's walk
 * home from the snack bar through the party hall (escape.js step "gohome"; Brian, 2026-11-29 "A", 2026-12-04 "yes",
 * 2026-12-08: the tiny vacuum on the escape walk home), on a line of its own across the hall's floor.
 */
import { LOCKED_LOOK, lookFill, lookRound } from "./locked-look.js";
import { SEEN_TOO_LONG_SECONDS } from "./party-watch.js";

/**
 * The numbers (one table). One steady pattern (Brian 2026-11-29: "a steady, readable rhythm a kid can time, never
 * random"; "you just walk against wall"): it drives one slanted line across the hallway's depth, from the front of the
 * floor (`a`) to the back (`b`), beeps and spins `bump` seconds at each end, and drives back. The same points, the same
 * beat, every lap. The slant carries its cone over the back wall, the middle and the front in turn, so no line along
 * the hallway is safe at every moment: a kid waits for the cone to pass the line he is walking. Its cone and its time to
 * the alarm are the shared ones (coneSize, SEEN_TOO_LONG_SECONDS), never numbers of its own.
 */
export const NIGHT_VACUUM = Object.freeze({
  id: "night-vacuum",
  a: Object.freeze({ x: 300, y: 540 }),
  b: Object.freeze({ x: 570, y: 340 }), // its cone never reaches the bay door's side where Squatch comes in (x 850)
  speed: 60,
  bump: 0.8, // the beep and spin at each end of its line
  w: 74,
  h: 28,
});

const lineLen = (q) => Math.hypot(q.b.x - q.a.x, q.b.y - q.a.y);
const VLEN = lineLen(NIGHT_VACUUM);
/** The length of one lap, seconds: two drives and two turns. */
export const NIGHT_VACUUM_LAP = (2 * VLEN) / NIGHT_VACUUM.speed + 2 * NIGHT_VACUUM.bump;

// The line a vacuum drives: its own (`v.line`, { a, b }: another room's floor), or the hallway's.
const lineOf = (v) => v.line || NIGHT_VACUUM;
function vacuumPlace(v) {
  const V = lineOf(v),
    u = Math.max(0, Math.min(1, v.u)),
    dx = V.b.x - V.a.x,
    dy = V.b.y - V.a.y,
    ang = Math.atan2(v.dir > 0 ? dy : -dy, v.dir > 0 ? dx : -dx);
  v.x = V.a.x + dx * u;
  v.y = V.a.y + dy * u;
  v.a = ang;
  v.face = Math.cos(ang) >= 0 ? 1 : -1;
  return v;
}

/**
 * A fresh vacuum (kept on the beat's own state, so ↺ and the chapter reset clear it): mid-line, driving toward the back.
 * `line` ({ a: front, b: back }) is the line it drives in another room; the hallway's by default. The speed, the turns and
 * the cone stay the same everywhere.
 */
export function newNightVacuum(line) {
  return vacuumPlace({ u: 0.5, dir: 1, n: 0, spin: 0, bump: 0, beeped: 0, ready: false, holdA: 0, ...(line ? { line: { a: { ...line.a }, b: { ...line.b } } } : {}) });
}

/**
 * One step. `seen`: his cone is on Squatch now. Returns true on the frame a beep starts (the turn's, or the one that
 * has seen him).
 * While it spins at him it stays put and keeps the cone where it was when it saw him, so stepping out of the cone ends the
 * spin and the alarm does not start. After SEEN_TOO_LONG_SECONDS (the shared catch time), `ready` is set and the caller
 * starts the one capture rule.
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
    v.spin >= SEEN_TOO_LONG_SECONDS && (v.ready = true);
    return beep;
  }
  v.spin = 0;
  v.ready = false;
  if (v.bump > 0) {
    v.bump += dt;
    if (v.bump >= V.bump) {
      v.bump = 0;
      v.dir = -v.dir;
      v.n += 1;
      vacuumPlace(v);
    }
    return false;
  }
  const nu = v.u + (v.dir * V.speed * dt) / lineLen(lineOf(v));
  if (nu <= 0 || nu >= 1) {
    v.u = nu <= 0 ? 0 : 1;
    vacuumPlace(v);
    v.bump = 0.0001;
    return true;
  }
  v.u = nu;
  vacuumPlace(v);
  return false;
}

/** Its cone, pointing the way it is going. `nearOnly`: drawn only as Squatch comes near. */
export function nightVacuumCone(v, coneFrom, size) {
  if (!v) return null;
  const V = NIGHT_VACUUM;
  return { ...coneFrom(V.id, v.x, v.y, v.a, size), nearOnly: true, onScreen: true, catch: true };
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
  if (v.spin > 0) return nightVacuumTurn((v.spin / SEEN_TOO_LONG_SECONDS) % 1);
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
