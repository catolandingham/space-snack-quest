/**
 * The sleepy head-butt's close-up (egg-kick.js; the secret keeps its id "kick"): night one at home, Mops asleep on the floor by
 * the bed (mops-asleep-art.js: the room's own Mops, turned and set down, eyes shut), Squatch (squatch-art.js: the game's own
 * drawing) tugging his beard. Mops stirs (a small wriggle, one quiet sleepy bleat), then in one clear move swings his head and
 * horns into Squatch (his drawing, moved and turned, never redrawn), which knocks Squatch back to land sitting; Mops settles
 * back to snoring with his eyes shut the whole time (the z's go on). Brian, 2026-11-29: "Head butt instead of kick is fine, but
 * let's have him stir a bit and more clearly butt him"; "it's a nod to me punching people in my sleep ... clear ganitor stays
 * asleep after stirring". One picture of about 3 seconds that plays by itself, so no frame of the room shows in the middle.
 * No words, no yellow.
 */
import { drawSquatchArt } from "./squatch-art.js";
import { drawMopsTurned, MOPS_SLEEP } from "./mops-asleep-art.js";

/** Seconds the one picture plays by itself (cutaway.js AUTO). */
export const EGG_KICK_AUTOS = Object.freeze([3.0]);
/** When things happen, in seconds into the picture. */
export const KICK_TIMES = Object.freeze({ stir: 0.55, bleat: 0.9, pull: 1.15, butt: 1.35, hit: 1.5, settle: 2.3 });
const FLOOR = 500,
  INK = "#1e2430";
const MOPS = Object.freeze({ x: 380, scale: 4.2 });
const SQ = Object.freeze({ x: 660, scale: 5.2, back: 110 });

const ease = (k) => k * k * (3 - 2 * k);
const clamp = (k) => Math.max(0, Math.min(1, k));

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

function headButt(ctx, t, engine) {
  const T = KICK_TIMES;
  backdrop(ctx);
  t < 0.05 && (bleated = false);
  if (t >= T.bleat && !bleated) {
    bleated = true;
    bleatHook && bleatHook();
  }
  // Mops: still, a small wriggle (the stir), a pull back, the swing, and back down asleep
  const wriggle = t > T.stir && t < T.pull ? Math.sin((t - T.stir) * 22) * 0.014 * Math.min(1, (t - T.stir) / 0.1) : 0;
  const anti = clamp((t - T.pull) / (T.butt - T.pull)); // winding back
  const swing = t < T.butt ? 0 : t < T.hit ? ease(clamp((t - T.butt) / (T.hit - T.butt))) : 1 - ease(clamp((t - T.hit - 0.15) / (T.settle - T.hit - 0.15)));
  const windup = t < T.butt ? anti : Math.max(0, 1 - clamp((t - T.butt) / 0.08));
  const turn = MOPS_SLEEP.turn + wriggle + 0.035 * windup - 0.2 * swing;
  const mx = MOPS.x - 16 * windup + 78 * swing;
  const mops = drawMopsTurned(ctx, engine, { x: mx, floor: FLOOR, scale: MOPS.scale, f: -1, turn, eyes: "closed", headDrop: 0 });
  // Squatch: leaning in to the beard, then, from the moment of contact, thrown back, tilted, sitting
  const slide = clamp((t - T.hit) / 0.8),
    s = ease(slide),
    x = SQ.x + SQ.back * s,
    tilt = -0.1 + 0.5 * s - (slide >= 1 ? 0.28 : 0),
    sit = slide >= 1 ? 0.88 : 1 - 0.1 * s;
  const tug = t < T.pull + 0.1 ? Math.min(1, t / 0.3) : 0;
  ctx.save();
  ctx.translate(x, FLOOR + 30);
  ctx.rotate(tilt);
  ctx.scale(1, sit);
  drawSquatchArt(ctx, 0, 0, SQ.scale, { line: 4, shadow: false, arms: tug > 0 && slide === 0 ? [{ a: -1.2 }, { a: 0.2 }] : null });
  ctx.restore();
  // contact: short ink strokes where the head meets him
  const hitAge = t - T.hit;
  if (hitAge > 0 && hitAge < 0.5) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    const cx = SQ.x - 110,
      cy = FLOOR - 160,
      grow = Math.min(1, hitAge / 0.12);
    ctx.globalAlpha = 1 - clamp((hitAge - 0.25) / 0.25);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI - 1.5 + i * 0.5,
        r0 = 28,
        r1 = 28 + 44 * grow;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  zs(ctx, t, engine, MOPS.x + 90, FLOOR - 210);
  return { pic: "headbutt", mops: !!mops, swing: +swing.toFixed(2), slide: +slide.toFixed(2), eyes: "closed", bleated };
}

export const EGG_KICK_PANELS = Object.freeze([headButt]);
