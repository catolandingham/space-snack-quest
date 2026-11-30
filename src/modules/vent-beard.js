/**
 * The vent room beard moment (Chapter 1, pickup day). Brian said yes on 2026-11-29: Mops strokes his
 * beard with his own hoof, off his face; the player cuts it in a close-up; then his chin is short.
 * The hoof is the engine leg's white limb and dark hoof (60-frame-draw.js, the same strokes evening.js
 * uses when he grabs his beard). The beard he gives and the beard Squatch wears stay the polish
 * drawings (pickup-people-art.js drawMopsBeardShape, disguise-art.js). Scissors are a plain pair.
 * No new words, no glow.
 */
import { SNIP_CUT } from "./pickup-people-art.js";

const INK = "#1e2430",
  HOOF = "#4a505c",
  WHITE = "#ffffff";

/** Mops's face in screen pixels (feet at m, facing f, scale k). Horns on top, chin at the bottom. */
export function mopsFaceRect(m, k) {
  const f = m.f || 1,
    x0 = m.x + f * 4 * k,
    x1 = m.x + f * 31 * k;
  return { x: Math.min(x0, x1), y: m.y - 48 * k, w: Math.abs(x1 - x0), h: 27 * k };
}

/** The short chin's cut after the snip (SNIP_CUT), in screen pixels. */
export function mopsCutPoint(m, k) {
  const f = m.f || 1;
  return { x: m.x + f * 19 * k, y: m.y + SNIP_CUT * k };
}

/**
 * His near front leg stroking the beard. `u` is 0 to 1 down the stroke. The hoof stays on the beard,
 * below the chin (local y -16 to -8; the chin is -23, the eyes -29). The leg starts at the chest.
 * Returns the hoof's screen box.
 */
export function drawHoofStroke(ctx, m, q, u) {
  const f = m.f || 1,
    hy = -16 + Math.max(0, Math.min(1, u)) * 8,
    hx = 18;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.scale(q * (f < 0 ? -1 : 1), q);
  ctx.lineCap = "round";
  const leg = (w, c) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(8, -12);
    ctx.quadraticCurveTo(14, hy + 8, hx, hy + 2);
    ctx.stroke();
  };
  leg(5.6, INK);
  leg(3.4, WHITE);
  ctx.beginPath();
  ctx.ellipse(hx, hy, 4.4, 3.2, 0.35, 0, Math.PI * 2);
  ctx.fillStyle = HOOF;
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
  const sx = m.x + f * hx * q,
    sy = m.y + hy * q;
  return { kind: "arm", x: sx - 5 * q, y: sy - 4 * q, w: 10 * q, h: 8 * q };
}

/** A plain pair of scissors. `open` is 0 to 1. */
export function drawSnipScissors(ctx, x, y, k, open) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.rotate(-0.5);
  const a = 0.25 + Math.max(0, Math.min(1, open)) * 0.55;
  const half = (s) => {
    ctx.save();
    ctx.rotate(s * a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(48, -4.5);
    ctx.lineTo(54, 0);
    ctx.lineTo(48, 4.5);
    ctx.closePath();
    ctx.fillStyle = "#d5dbe6";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-16, 0, 11, 7.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#9aa3b2";
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  half(-1);
  half(1);
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.restore();
}

// The close-up: Mops big, his face and beard toward the player (the engine draws him in profile).
export const SNIP_VIEW = Object.freeze({ feetX: 580, feetY: 470, scale: 7, f: -1 });

function snipLocalToScreen(lx, ly) {
  const V = SNIP_VIEW;
  return { x: V.feetX + V.f * lx * V.scale, y: V.feetY + ly * V.scale };
}

/** The beard in the close-up, padded, so a tap or a drag across it cuts. */
export function snipBeardBox() {
  const a = snipLocalToScreen(13, -26),
    b = snipLocalToScreen(25, 2),
    x0 = Math.min(a.x, b.x) - 28,
    x1 = Math.max(a.x, b.x) + 28,
    y0 = Math.min(a.y, b.y) - 16,
    y1 = Math.max(a.y, b.y) + 16;
  return { x0, y0, x1, y1, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

export function snipHitsBeard(x, y) {
  const b = snipBeardBox();
  return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
}

/** True when the segment from `a` to `b` crosses the beard. */
export function snipCrossesBeard(a, b) {
  if (!a || !b) return false;
  if (snipHitsBeard(a.x, a.y) || snipHitsBeard(b.x, b.y)) return true;
  for (let i = 1; i < 8; i++) {
    const u = i / 8;
    if (snipHitsBeard(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u)) return true;
  }
  return false;
}

/** The full-screen close-up. Scissors sit beside the beard, or follow the finger. */
export function drawSnipCloseup(ctx, engine, drag, open) {
  const V = SNIP_VIEW;
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 960, 640);
  engine && engine.drawMopsOn && engine.drawMopsOn(ctx, V.feetX, V.feetY, V.scale, { f: V.f });
  const beard = snipBeardBox(),
    at = drag ? { x: drag.x, y: drag.y } : { x: beard.x1 + 36, y: beard.y };
  drawSnipScissors(ctx, at.x, at.y, 1.55, open);
  ctx.restore();
  return { facingCamera: true, f: V.f, beard, scissors: { x: Math.round(at.x), y: Math.round(at.y) } };
}
