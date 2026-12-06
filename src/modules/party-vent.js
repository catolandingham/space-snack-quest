/**
 * The vent's no-disguise fur rule (docs/BRIAN-ASKS-OPEN.md Build next 1a; Brian 2026-11-23: "make sure we still
 * have the rule about vents swirling and that if squatch gets too close at any time, it sucks in fur and sets off
 * alarm"; R12, R108, S 485, G 474). The swirls always turn slowly inward (party-art.js drawVentSwirl). Without his
 * disguise, too close: a tuft of fur lifts off him, drifts slowly to the grate and sticks on its outside (the warning:
 * the soft puff TUFT_PUFF as the tuft lifts, a short shake and a big fur sign over him); once it has landed, if he stays, more fur is pulled to the
 * grate, the nearest guest sees it, and the one capture rule starts ("by the vent"). No button and no teaching card (Brian 2026-11-07). In disguise the vent sucks in a
 * piece of the costume instead and never takes fur (R108, "With the disguise on, the vent tugs the disguise"; Brian
 * 2026-11-25, showing-5 note 3: "the vent sucking in his costume"): the same warning, and if he stays, his next piece
 * flies off him into the grille and is gone; with fur showing, the guests' sight rule does the rest.
 */
import { HALL } from "./party-hall.js";
import { SQUATCH_LOOK } from "./squatch-art.js";

// PLACEHOLDERS for Brian to tune: how close is too close (feet to the grille's middle), and how long he may
// stay that close before the fur alarm starts.
// `drift` is the tuft's whole trip, from lifting off him to being stuck on the grate (Brian, 2026-12-04, "it should
// probably move a little bit slow so that we can see what's happening"; it was 0.9 s): the first part is the lift
// (`lift`, a share of the trip). The fur-in alarm waits until the first tuft has landed, so the cause shows first.
// The soft puff as fur (or a costume piece) lifts off him: the game's own `swish` (party-board-sounds.js), the softest short whoosh in its list
// (Brian, 2026-12-05, "Puff everywhere": it replaces the suck-in in the bay, the party hall and the costume vent)
export const TUFT_PUFF = "swish";
export const VENT = Object.freeze({ near: 78, stay: 1.6, drift: 2, lift: 0.22 });

/** Squatch's body box in world pixels for a drawing scale (his units: arms out to 17 wide, 45 tall; squatch-art.js), feet at (sq.x, sq.y). */
export function squatchBody(sq, scale) {
  const q = SQUATCH_LOOK,
    hw = (q.bodyW + q.arm * 0.35 + q.amp + 1) * scale;
  return { x0: sq.x - hw, x1: sq.x + hw, y0: sq.y - (q.leg + q.bodyH + q.head * 1.8) * scale, y1: sq.y };
}

/** Distance from Squatch's feet to the vent (`at`: the grille's spot; the party hall's by default, the Day 2 bay passes its own floor vent). */
export function ventDistance(sq, at = HALL.vent) {
  return Math.hypot(sq.x - at.x, (sq.y - at.y) * 1.4);
}

/**
 * Every frame, alarm or not: the tufts already lifted off him keep drifting until they land on the grate (the tuft on the
 * grate is the alarm's cause, so it is always seen: rule 13).
 */
export function moveTufts(P, dt) {
  const v = P.vent;
  if (!v) return;
  v.shake = Math.max(0, (v.shake || 0) - dt);
  const stuck = v.stuck || (v.stuck = []);
  for (const tf of v.tufts) {
    tf.k += dt / VENT.drift;
    // landed: it stays stuck on the outside of the grate until the alarm is over and the robot vacuum cleans it (vent-vacuum.js), or the section restarts (the state is the beat's own)
    tf.k >= 1 && stuck.push({ vx: tf.vx, vy: tf.vy, x: tf.lx, y: tf.ly, rot: tf.lr });
  }
  v.tufts = v.tufts.filter((tf) => tf.k < 1);
  while (stuck.length > STUCK_MAX) stuck.shift();
}

const STUCK_MAX = 8;
// where each tuft of a pile lands on the grate, round its middle (world pixels, and its spin when it lands)
const SLOTS = [
  [0, -2, 0.2],
  [-10, 3, -0.5],
  [10, 2, 0.6],
  [-4, -9, 0.9],
  [6, -8, -0.3],
  [-15, -3, 0.1],
  [15, -1, -0.8],
  [1, 8, 0.4],
];
/** A tuft lifting off him: from his fur edge on the vent's side, at hip height, standing out from his body. */
function liftOff(P, sq, at, scale, i = 0, delay = 0) {
  const v = P.vent,
    dir = at.x >= sq.x ? 1 : -1,
    body = squatchBody(sq, scale),
    slot = SLOTS[(v.n = (v.n || 0) + 1) % SLOTS.length];
  return {
    k: delay,
    dir,
    x0: (dir > 0 ? body.x1 : body.x0) + dir * TUFT_SIZE * 0.7, // its drawn half-width is 0.62 of its size: the first frame clears his body
    y0: sq.y - 17 * scale - i * 5,
    vx: at.x,
    vy: at.y,
    lx: at.x + slot[0],
    ly: at.y + slot[1],
    lr: slot[2],
  };
}

/**
 * One frame of the rule. `P.vent` keeps { t (seconds near), tufts: [{ k (0 to 1 along the trip), dir, x0, y0 (where it lifts off him), vx, vy (the grate), lx, ly, lr (where it lands) }], stuck: [{ vx, vy, x, y, rot }] }.
 * Returns "warn" the frame he first comes too close, "fur" the frame the fur alarm starts (the more fur is pulled to the grate), "piece" (in `costume`) the frame a piece is sucked off,
 * else "". `at` is the grille (the Day 2 bay's floor vent uses the same rule, loading-bay.js).
 */
export function tickVent(P, dt, sq, active, costume = false, at = HALL.vent, scale = 2.2) {
  const v = P.vent || (P.vent = { t: 0, tufts: [], shake: 0, stuck: [] });
  if (!active || ventDistance(sq, at) > VENT.near) {
    v.t = 0;
    return "";
  }
  const first = v.t === 0;
  v.t += dt;
  // a tuft lifts off him the moment he gets too close (in costume no fur comes off: the costume tugs)
  costume || (first && v.tufts.push(liftOff(P, sq, at, scale)));
  if (first) return ((v.shake = 0.4), "warn");
  if (costume && v.t >= VENT.stay) return ((v.t = 0), (v.shake = 0.4), "piece");
  // the fur alarm starts only once the first tuft has landed on the grate: the player sees the cause before the alarm
  if (v.t >= VENT.stay && !v.tufts.some((tf) => tf.k >= 0)) {
    v.t = 0;
    for (let i = 0; i < 3; i++) v.tufts.push(liftOff(P, sq, at, scale, i, -(i + 1) * 0.08));
    return "fur";
  }
  return "";
}

/**
 * In costume, standing too close: the piece the vent will take next tugs and flutters toward the grille, harder the
 * longer he stays (the warning; Brian 2026-11-28: "the vent doesn't suck at the clothes either"). For drawing:
 * { spot, k (0 to 1, how near it is to flying), ux, uy (the way to the grille), t }, or null.
 */
export function ventTug(P, sq, spot, t) {
  const v = P.vent;
  if (!spot || !v || !(v.t > 0)) return null;
  const dx = HALL.vent.x - sq.x,
    dy = HALL.vent.y - (sq.y - 40),
    d = Math.hypot(dx, dy) || 1;
  return { spot, k: Math.min(1, 0.35 + (0.65 * v.t) / VENT.stay), ux: dx / d, uy: dy / d, t };
}

/** How big a tuft is drawn, in world pixels (Brian, 2026-12-04, the Day 2 bay vent clip: "Tuft needs to be bigger"; it was 11, now 24). It keeps this size, in the air and stuck on the grate. */
export const TUFT_SIZE = 24;

/**
 * The tufts to draw now: the ones stuck on the outside of the grate `at` (drawn first, they stay), then the ones in
 * the air. Each { x, y, s, rot, stuck? }. A tuft lifts off him (a short rise outward with a pop and a wiggle, Brian
 * 2026-12-04: "it should like lift up and really be clear"), then drifts slowly to the grate and lands on it.
 */
export function ventTufts(P, at = HALL.vent) {
  const v = P.vent;
  if (!v) return [];
  const here = (q) => q.vx === at.x && q.vy === at.y,
    S = TUFT_SIZE,
    L = VENT.lift;
  const air = v.tufts
    .filter((tf) => tf.k >= 0 && here(tf))
    .map((tf) => {
      if (tf.k < L) {
        const u = tf.k / L,
          e = 1 - (1 - u) * (1 - u);
        return { x: tf.x0 + tf.dir * S * 0.5 * e, y: tf.y0 - S * 1.1 * e, s: S * (1 + 0.3 * Math.sin(Math.PI * u)), rot: Math.sin(u * Math.PI * 3) * 0.5 };
      }
      const u = (tf.k - L) / (1 - L),
        m = u * u * (3 - 2 * u),
        ax = tf.x0 + tf.dir * S * 0.5,
        ay = tf.y0 - S * 1.1;
      return { x: ax + (tf.lx - ax) * m + Math.sin(u * 7) * 8 * (1 - u), y: ay + (tf.ly - ay) * m - Math.sin(Math.PI * u) * 10, s: S, rot: tf.lr * m + Math.sin(u * 7) * 0.3 * (1 - u) };
    });
  // (the little vacuum sucking one up, vent-vacuum.js: `sk` 0 to 1 moves it to the vacuum's intake `ex, ey`, shrinking and spinning)
  const stuck = (v.stuck || [])
    .filter(here)
    .map((q) => {
      const k = q.sk || 0;
      return { x: q.x + ((q.ex ?? q.x) - q.x) * k, y: q.y + ((q.ey ?? q.y) - q.y) * k, s: S * (1 - k), rot: q.rot + k * 6, stuck: true, sucking: k > 0 };
    })
    .filter((q) => q.s > 0.5);
  return [...stuck, ...air];
}
