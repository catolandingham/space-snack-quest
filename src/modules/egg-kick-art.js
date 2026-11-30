/**
 * The sleepy kick's close-up (egg-kick.js): night one at home, Mops asleep on the floor by the bed (mops-asleep-art.js: the
 * room's own Mops, turned and set down, eyes shut), Squatch (squatch-art.js: the game's own drawing) tugging his beard.
 * Mops's leg shoots out in his sleep and thumps Squatch, who slides back and sits; Mops stirs, bleats once and settles
 * back to snoring with his eyes shut the whole time (the z's go on). Brian, 2026-11-29: "let's have the goat kick him when it
 * happens ... a nod to me punching people in my sleep ... clear ganitor stays asleep after stirring". No words, no yellow.
 * Both are only moved, tilted and turned, never drawn anew. Two pictures: the kick (plays by itself), then the stir
 * (a bleat sounds between them).
 */
import { drawSquatchArt } from "./squatch-art.js";
import { drawMopsTurned, MOPS_SLEEP } from "./mops-asleep-art.js";

/** Seconds each picture plays by itself (cutaway.js AUTO). */
export const EGG_KICK_AUTOS = Object.freeze([1.8, 1.0]);
const KICK_AT = 0.7,
  KICK_LEN = 0.18;
const FLOOR = 500,
  INK = "#1e2430";
const MOPS = Object.freeze({ x: 380, scale: 4.2 });
const SQ = Object.freeze({ x: 660, scale: 5.2, back: 110 });

const ease = (k) => k * k * (3 - 2 * k);
const clamp = (k) => Math.max(0, Math.min(1, k));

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

/** One frame: `kick` 0 to 1 (the leg out), `slide` 0 to 1 (Squatch sliding back), `stir` (Mops's slow breath), time `t`. */
function frame(ctx, t, engine, { kick, slide, stir }) {
  backdrop(ctx);
  const lurch = kick * 34;
  const turn = MOPS_SLEEP.turn - kick * 0.07 + stir * 0.015;
  const mops = drawMopsTurned(ctx, engine, { x: MOPS.x + lurch, floor: FLOOR, scale: MOPS.scale, f: -1, turn, eyes: "closed", headDrop: 0 });
  // Squatch: leaning in to the beard, then thrown back, tilted, sitting
  const s = ease(slide),
    x = SQ.x + SQ.back * s,
    tilt = -0.1 + 0.5 * s - (slide >= 1 ? 0.28 : 0),
    sit = slide >= 1 ? 0.88 : 1 - 0.1 * s;
  ctx.save();
  ctx.translate(x, FLOOR + 30);
  ctx.rotate(tilt);
  ctx.scale(1, sit);
  const paw = drawSquatchArt(ctx, 0, 0, SQ.scale, { line: 4, shadow: false, arms: slide > 0 ? null : [{ a: -1.2 }, { a: 0.2 }] });
  ctx.restore();
  // the thump: a few short strokes where the leg meets him (ink, no yellow)
  if (kick > 0 && slide < 0.5) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    const cx = SQ.x - 120,
      cy = FLOOR - 150;
    for (let i = 0; i < 5; i++) {
      const a = Math.PI - 1.2 + i * 0.6,
        r0 = 26,
        r1 = 26 + 36 * Math.min(1, kick);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  zs(ctx, t, engine, MOPS.x + 90, FLOOR - 210);
  return { pic: "kick", mops: !!mops, slide: +slide.toFixed(2), kick: +kick.toFixed(2), eyes: "closed" };
}

function kickPicture(ctx, t, engine) {
  const kick = clamp((t - KICK_AT) / KICK_LEN) * (1 - clamp((t - KICK_AT - 0.35) / 0.5));
  const slide = clamp((t - KICK_AT - 0.1) / 0.8);
  return { ...frame(ctx, t, engine, { kick, slide, stir: 0 }), part: "kick" };
}

function stirPicture(ctx, t, engine) {
  // he stirs (one slow breath, a sleepy bleat is sounding), then settles; his eyes stay shut, Squatch sits where he landed
  const stir = Math.sin(clamp(t / 0.9) * Math.PI);
  return { ...frame(ctx, t + 2, engine, { kick: 0, slide: 1, stir }), part: "stir" };
}

export const EGG_KICK_PANELS = Object.freeze([kickPicture, stirPicture]);
