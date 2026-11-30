/**
 * The sleepy head-butt's close-up (egg-kick.js; the secret keeps its id "kick"): night one at home, Mops asleep on the floor by
 * the bed (mops-asleep-art.js: the room's own Mops, turned and set down, eyes shut) and Squatch (squatch-art.js: the game's own
 * drawing), told in six beats that need no words (Brian, 2026-11-29: "I want to see squatch actually pull beard, so likely needs
 * to come from other side, and needs to be more clear what's happening"):
 *   1. Squatch stands on the side where Mops's beard hangs (the left: Mops lies with his head to the right and his beard
 *      running back along him toward Squatch), arms at his sides.
 *   2. His arm lifts and his paw lands on the beard and holds it, the beard gathered in at his paw.
 *   3. He pulls: leans back and steps back, and the beard stretches long and thin toward him. Held for half a second.
 *   4. Mops stirs: a small wriggle and one quiet sleepy bleat.
 *   5. One clear head-butt: Mops sits half up and swings his head into Squatch, who lets go and is knocked back to sit.
 *   6. Mops lies back down and settles, eyes shut the whole time (the z's go on).
 * Squatch and Mops are the game's own drawings, moved and tilted, never redrawn; only Mops's beard is stretched, by
 * egg-kick-beard.js. One picture that plays by itself, so no frame of the room shows in the middle. No words, no yellow.
 */
import { drawSquatchArt, armEnds } from "./squatch-art.js";
import { drawMopsTurned, mopsTurnedBox, mopsTurnedHead, MOPS_SLEEP } from "./mops-asleep-art.js";
import { drawStretchBeard, BEARD_ROOT, BEARD_REST } from "./egg-kick-beard.js";

/** Seconds the one picture plays by itself (cutaway.js AUTO). */
export const EGG_KICK_AUTOS = Object.freeze([3.9]);
/** When things happen, in seconds into the picture. */
export const KICK_TIMES = Object.freeze({ reach: 0.3, grip: 0.85, pull: 1.0, pulled: 1.5, stir: 2.0, bleat: 2.2, butt: 2.45, hit: 2.75, settle: 3.45 });
const FLOOR = 500,
  INK = "#1e2430",
  MIDDLE = -17;
const MOPS = Object.freeze({ x: 720, scale: 3.85, f: -1 });
/** Squatch (his size is Mops's, as in the home room: night one at home draws both at one scale, evening.js sqScale and mopsScale): his feet's line, where he stands to take hold, how far he steps back pulling, and where the butt knocks him. */
const SQ = Object.freeze({ feet: FLOOR + 4, scale: MOPS.scale, pull: 100, back: 110, grip: 0.72, step: 150, armUp: 2.4 });
/** The whole picture is drawn this much bigger, about the floor under its middle (both of them together, so their sizes stay as in the room). */
const ZOOM = Object.freeze({ k: 1.3, x: 580, y: FLOOR });

const ease = (k) => k * k * (3 - 2 * k);
const clamp = (k) => Math.max(0, Math.min(1, k));
const span = (t, a, b) => clamp((t - a) / (b - a));

let bleatHook = null,
  bleated = false;
/** egg-kick.js asks to hear the bleat once, when the picture reaches it (the picture draws every frame; this sets it off once). */
export function onKickBleat(f) {
  bleatHook = f;
}

function backdrop(ctx) {
  ctx.fillStyle = "#e4e8f2";
  ctx.fillRect(0, 0, 960, 640);
  ctx.fillStyle = "#cfd6e6";
  ctx.fillRect(0, FLOOR, 960, 640 - FLOOR);
}

function zs(ctx, t, engine, x, y) {
  if (!engine || !engine.text) return;
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.5 + i / 3) % 1;
    ctx.save();
    ctx.globalAlpha = Math.sin(k * Math.PI);
    engine.text("z", x + k * 34 + i * 10, y - k * 90 - i * 6, 26 + i * 8, INK, "center", 800);
    ctx.restore();
  }
}

/** A point in Mops's own units (feet at 0, 0, facing right) to the picture, for Mops drawn as drawMopsTurned draws him. */
function mopsPoint(m, u, v) {
  const T = mopsTurnedBox(m.x, FLOOR, MOPS.scale, MOPS.f, m.turn, 0),
    dx = u * MOPS.f * MOPS.scale,
    dy = (v - MIDDLE) * MOPS.scale;
  return { x: m.x + dx * Math.cos(T.a) - dy * Math.sin(T.a), y: T.mid + dx * Math.sin(T.a) + dy * Math.cos(T.a) };
}
/** The picture's point to Mops's own units (the other way). */
function mopsUnits(m, p) {
  const T = mopsTurnedBox(m.x, FLOOR, MOPS.scale, MOPS.f, m.turn, 0),
    dx = p.x - m.x,
    dy = p.y - T.mid,
    rx = dx * Math.cos(-T.a) - dy * Math.sin(-T.a),
    ry = dx * Math.sin(-T.a) + dy * Math.cos(-T.a);
  return { x: rx / (MOPS.f * MOPS.scale), y: ry / MOPS.scale + MIDDLE };
}

/** Squatch's near paw in the picture, for his feet at x, tilted, squashed and with his arm at angle a. */
function pawAt(x, tilt, sit, a, feet = SQ.feet) {
  const h = armEnds([{ a: -0.35 }, { a }])[1].hand,
    px = h.x * SQ.scale,
    py = h.y * SQ.scale * sit;
  return { x: x + px * Math.cos(tilt) - py * Math.sin(tilt), y: feet + px * Math.sin(tilt) + py * Math.cos(tilt) };
}

// Where Mops lies, and where the beard's grip is, at rest: Squatch takes hold at the same spot every time.
const REST = { x: MOPS.x, turn: MOPS_SLEEP.turn };
const GRIP_U = { x: BEARD_ROOT.x, y: BEARD_ROOT.y + SQ.grip * BEARD_REST };
const GRIP = mopsPoint(REST, GRIP_U.x, GRIP_U.y);
// his arm at the grip: the angle that puts his paw on it, with his feet where he first stands
const SQ_ARM = (() => {
  // at his own size he cannot reach a lying Mops's beard from the floor: he springs up to take hold (`hop` pixels at the grab)
  const sh = armEnds([{ a: -0.35 }, { a: 0 }])[1].shoulder,
    a = SQ.armUp,
    feet = GRIP.y - (sh.y + 12 * Math.cos(a)) * SQ.scale,
    x = GRIP.x - (sh.x + 12 * Math.sin(a)) * SQ.scale;
  return { a, x, hop: Math.max(0, SQ.feet - feet) };
})();

function headButt(ctx, t, engine) {
  const T = KICK_TIMES;
  backdrop(ctx);
  ctx.save();
  ctx.translate(ZOOM.x, ZOOM.y);
  ctx.scale(ZOOM.k, ZOOM.k);
  ctx.translate(-ZOOM.x, -ZOOM.y);
  t < 0.05 && (bleated = false);
  if (t >= T.bleat && !bleated) {
    bleated = true;
    bleatHook && bleatHook();
  }
  // ---- Squatch: stands by the beard, reaches, holds, pulls; lets go at the butt and is knocked back
  const reach = ease(span(t, T.reach, T.grip)),
    pull = ease(span(t, T.pull, T.pulled)),
    held = t >= T.grip && t < T.butt;
  const slide = clamp((t - T.hit) / 0.7),
    s = ease(slide);
  const sx = SQ_ARM.x - SQ.step * (1 - reach) - SQ.pull * pull - SQ.back * s,
    tilt = -0.17 * pull * (held ? 1 : 0) + (t >= T.butt ? -0.17 * (1 - ease(span(t, T.butt, T.butt + 0.15))) * (t < T.hit ? 1 : 0) : 0) + (-0.05 + 0.55 * s - (slide >= 1 ? 0.28 : 0)) * (t >= T.hit ? 1 : 0),
    sit = slide >= 1 ? 0.88 : 1 - 0.1 * s;
  // his arm: at rest, up to the beard, and (pulling) swinging down and back with him
  const aPull = SQ_ARM.a - 0.55 * pull;
  const a = held ? (reach >= 1 ? aPull : SQ_ARM.a) : t < T.grip ? 0.35 + (SQ_ARM.a - 0.35) * reach : 0.35 + (SQ_ARM.a - 0.35) * (1 - ease(span(t, T.butt, T.butt + 0.2)));
  // he springs up to take hold, and comes down as he pulls
  const hop = SQ_ARM.hop * (t < T.grip ? ease(span(t, T.reach + 0.2, T.grip)) : 1 - ease(span(t, T.pull, T.pull + 0.3))) * (t < T.butt ? 1 : 0),
    feetY = SQ.feet - hop;
  const paw = pawAt(sx, tilt, sit, a, feetY);
  // ---- Mops: lies still; wriggles (stir); sits half up and swings his head into Squatch (butt); lies back down
  const wriggle = t > T.stir && t < T.butt ? Math.sin((t - T.stir) * 24) * 0.03 * Math.min(1, (t - T.stir) / 0.1) : 0;
  const wind = ease(span(t, T.butt - 0.0, T.butt + 0.12)) * (t < T.butt + 0.12 ? 1 : 0),
    swing = t < T.butt + 0.12 ? 0 : t < T.hit ? ease(span(t, T.butt + 0.12, T.hit)) : 1 - ease(span(t, T.hit + 0.2, T.settle));
  const m = { x: MOPS.x - 18 * wind * (swing === 0 ? 1 : 0) - 120 * swing, turn: MOPS_SLEEP.turn + wriggle + 0.03 * wind * (swing === 0 ? 1 : 0) - 0.4 * swing };
  // ---- the beard: held and stretched toward his paw while he pulls, else as it hangs
  let L = 1,
    theta = 0,
    pinch = 0;
  if (held && t >= T.grip) {
    const target = mopsUnits(m, paw),
      dx = target.x - BEARD_ROOT.x,
      dy = target.y - BEARD_ROOT.y;
    L = Math.max(1, Math.hypot(dx, dy) / (SQ.grip * BEARD_REST));
    theta = L > 1.001 ? Math.atan2(-dx, dy) : 0;
    pinch = span(t, T.grip - 0.1, T.grip + 0.2);
  } else if (t >= T.butt) {
    // let go: it falls back to hang as it does at rest
    L = 1 + 0.5 * (1 - ease(span(t, T.butt, T.butt + 0.25)));
    theta = 0;
  }
  // (he is in front of Mops until the butt's swing; then Mops swings in front of him, so the horns are seen going in)
  // where the beard's held spot is drawn (the picture's point), to check the paw is on it
  const dir = { x: -Math.sin(theta), y: Math.cos(theta) },
    heldAt = mopsPoint(m, BEARD_ROOT.x + dir.x * SQ.grip * BEARD_REST * L, BEARD_ROOT.y + dir.y * SQ.grip * BEARD_REST * L),
    gap = Math.hypot(heldAt.x - paw.x, heldAt.y - paw.y);
  const drawMops = () =>
    drawMopsTurned(ctx, engine, {
      x: m.x,
      floor: FLOOR,
      scale: MOPS.scale,
      f: MOPS.f,
      turn: m.turn,
      eyes: "closed",
      headDrop: 0,
      noBeard: true,
      over: (c) => drawStretchBeard(c, { L, theta, grip: SQ.grip, pinch }),
    });
  const drawSq = () => {
    ctx.save();
    ctx.translate(sx, feetY);
    ctx.rotate(tilt);
    ctx.scale(1, sit);
    drawSquatchArt(ctx, 0, 0, SQ.scale, { line: 2 * SQ.scale, shadow: false, arms: [{ a: -0.35 }, { a }] });
    ctx.restore();
  };
  let mops;
  if (t < T.butt + 0.12) ((mops = drawMops()), drawSq());
  else (drawSq(), (mops = drawMops()));
  // contact: short ink strokes where the head meets him
  const head = mopsTurnedHead(m.x, FLOOR, MOPS.scale, MOPS.f, m.turn, 0),
    hitAge = t - T.hit;
  if (hitAge > 0 && hitAge < 0.5) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    const cx = head.x - 36,
      cy = head.y - 6,
      grow = Math.min(1, hitAge / 0.12);
    ctx.globalAlpha = 1 - clamp((hitAge - 0.25) / 0.25);
    for (let i = 0; i < 7; i++) {
      const an = Math.PI - 1.5 + i * 0.5,
        r0 = 28,
        r1 = 28 + 44 * grow;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0);
      ctx.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  zs(ctx, t, engine, m.x + 40, FLOOR - 190);
  ctx.restore();
  return { pic: "headbutt", sqScale: SQ.scale, mopsScale: MOPS.scale, zoom: ZOOM.k, drawn: !!mops, swing: +swing.toFixed(2), slide: +slide.toFixed(2), eyes: "closed", bleated, sq: Math.round(sx), mops: m.x, turn: +m.turn.toFixed(3), headX: Math.round(head.x), L: +L.toFixed(2), paw: { x: Math.round(paw.x), y: Math.round(paw.y) }, gap: Math.round(gap), held };
}

export const EGG_KICK_PANELS = Object.freeze([headButt]);
