/**
 * Spacesuit options for a side-scroller mockup. Not the game.
 *
 * The head is the game's own Squatch (drawSquatchHead in squatch-art.js). The suit and the helmet
 * are a layer in his units (SQUATCH_LOOK: feet at 0, up is negative). He is drawn from the side,
 * standing, facing right, because that is the view the parkour game would use. The real body
 * drawing faces the camera, so it is not stretched into a profile; the face in the helmet is his.
 */
import { drawSquatchHead } from "./squatch-art.js";
import { drawPiece } from "./party-art.js";

const INK = "#1e2430";
const WHITE = "#f6f3ec";
const WHITE_BACK = "#ddd6cc";
const BOOT = "#2a3140";
const PACK = "#5c6b7a";
const SLATE = "#6d7f8e";
const SLATE_BACK = "#596977";
const TEAL = "#2f6f78";

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paint(ctx, fill, lw) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.stroke();
}

function limb(ctx, x0, y0, x1, y1, w, color, lw) {
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + lw * 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/**
 * Squatch in a spacesuit, feet at (x, y), `scale` pixels per unit.
 * kind: "bubble" (clear round helmet, white suit), "pack" (helmet, white suit, small backpack),
 * "slate" (dome helmet joined to a blue-gray suit).
 * `hat`: his top hat, drawn small enough to sit inside the helmet.
 */
export function drawSpaceSquatch(ctx, x, y, scale, { kind = "bubble", hat = false } = {}) {
  const lw = 1.05;
  const suit = kind === "slate" ? SLATE : WHITE;
  const back = kind === "slate" ? SLATE_BACK : WHITE_BACK;
  const bubble = kind !== "slate";
  const helmR = kind === "bubble" ? 16.8 : 14.6;
  const head = { x: 3.6, y: -36.5 };

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.ellipse(1, 2.4, 15, 2.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fill();

  if (kind === "pack") {
    roundRect(ctx, -16.5, -27, 9.2, 13.5, 2.2);
    paint(ctx, PACK, lw);
    ctx.beginPath();
    ctx.moveTo(-15.2, -21);
    ctx.lineTo(-8.4, -21);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  limb(ctx, -0.6, -9.2, -3.4, -0.5, 5.1, back, lw * 0.45);
  roundRect(ctx, -6.6, -3.1, 6.4, 3.5, 1.15);
  paint(ctx, BOOT, lw);

  roundRect(ctx, -7.2, -24.5, 13.6, 16.8, 5);
  paint(ctx, suit, lw);
  roundRect(ctx, -0.6, -29.2, 6.4, 6.4, 2);
  paint(ctx, suit, lw);

  if (kind === "pack") {
    ctx.lineCap = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(-7, -22.5);
    ctx.lineTo(1.5, -19.5);
    ctx.stroke();
    ctx.strokeStyle = "#3e4854";
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-7, -22.5);
    ctx.lineTo(1.5, -19.5);
    ctx.stroke();
  }

  limb(ctx, 0.8, -9.2, 4.2, -0.5, 5.3, suit, lw * 0.45);
  roundRect(ctx, 1.4, -3.2, 7.2, 3.7, 1.15);
  paint(ctx, BOOT, lw);

  limb(ctx, 2.2, -20.2, 8.4, -15.2, 4.5, suit, lw * 0.45);
  ctx.beginPath();
  ctx.arc(8.8, -14.8, 2.25, 0, Math.PI * 2);
  paint(ctx, suit, lw);

  if (bubble) {
    ctx.beginPath();
    ctx.arc(head.x, head.y, helmR, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(232,238,242,0.12)";
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(head.x, head.y + 0.6, helmR, 0, Math.PI * 2);
    paint(ctx, suit, lw);
  }

  // His real head, small enough that the ears stay inside the helmet.
  drawSquatchHead(ctx, head.x, head.y + 1.2, 9.2);

  if (hat) {
    drawPiece(ctx, "tophat", head.x, head.y - 7.2, 8.4);
  }

  ctx.beginPath();
  ctx.arc(head.x, head.y, helmR, 0, Math.PI * 2);
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.stroke();
  if (!bubble) {
    ctx.beginPath();
    ctx.ellipse(head.x + 1.2, head.y + 1.4, 8.4, 7.2, 0, 0, Math.PI * 2);
    ctx.lineWidth = lw * 0.85;
    ctx.stroke();
    roundRect(ctx, head.x - 3.4, head.y + helmR - 1.4, 7.2, 2.5, 1);
    paint(ctx, TEAL, lw * 0.65);
  }

  ctx.restore();
}
