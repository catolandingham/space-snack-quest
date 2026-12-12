/**
 * Card night's cutaway (Brian 2026-11-29, v7b): first-person from the bartender's seat at the snack-bar poker game
 * (it was Bob's seat; Brian 2026-12-12: the janitors left on their ship, "1 and 2, guard, bartender and a party guest").
 * The picture plays by itself (cutaway.js AUTO). The guest and the guard each start with a chip stack, then shove all
 * in. The bartender's two white card edges peek from the felt's near edge (ranks hidden). A poke shoves his own stack
 * in first, then his cards flip and slide a short way onto the felt as A♥ K♥ (a royal flush). The guard, then the
 * guest ("Tourist"), say Brian's approved lines. No poke: after the shove the picture holds about 4 s and closes; the
 * find stays unfound. No yellow, no pulse, no body or arms for the first-person seat. Drawn with the game's own art
 * (party-art.js drawPerson for the guard, LOOKS.guard; the guest is the party's octopus from his approved picture, guests.js and
 * party-octopus-art.js drawOctopusPosed, with two of his own arms on his cards; Brian 2026-12-12: "Guest looks like guard. Could it be
 * one of the actual party guests?" then "The octopus is fine if you're confident you can draw him. Let's go!").
 *
 * evening.js calls markEggFound("cards") the first time the royal flush is shown (a poke only).
 */
import { drawPerson, LOOKS, rr, oval } from "./party-art.js";
import { CARD_GUEST_ID, OCTOPUS_SEATED, octopusArt } from "./snacker.js";
import { drawOctopusPosed, drawOctopusArm, octopusArmRoot, octopusUnit } from "./party-octopus-art.js";
import { EGG_LINES } from "./egg-lines.js";

export const POKER_ID = "poker";
export const POKER_START = 0.85;
export const POKER_SHOVE = 0.8;
export const POKER_WAIT = 4;
export const POKER_AUTO = POKER_START + POKER_SHOVE + POKER_WAIT;
export const POKER_SEAT_SHOVE = 0.55;
export const POKER_PLAY = 0.55;
/** Combined poke animation, used to keep the auto cutaway up until the cards land. */
export const POKER_LIFT = POKER_SEAT_SHOVE + POKER_PLAY;

const INK = "#1d2129";
const BACK = "#2a4a88";
const BACK_IN = "#1e3a6e";
const ROOM = "#121018";
const ROOM_MID = "#1a1824";
const BAR_TOP = "#8b9199";
const BAR_EDGE = "#6d737b";
const BAR_FRONT = "#4e535a";
const FELT = "#1a5c32";
const FELT_LIT = "#247044";
const FELT_EDGE = "#0e3a20";
const FELT_STITCH = "#2f8a52";
const WARM_WHITE = "#fff8f0";
const WARM_GLOW = "rgba(255, 248, 240, 0.55)";
const LAMP_METAL = "#2c2e36";
const SILVER = "#c8cdd6";
const CHIP_RED = "#c43c32";
const CHIP_BLUE = "#2f63c8";
const CHIP_WHITE = "#f4f5f7";
const CHIP_BLACK = "#1a1c22";

function pipColor(s) {
  return s === "H" || s === "D" ? "#e5533d" : INK;
}
function parseCard(id) {
  const suit = id[id.length - 1],
    rank = id.slice(0, -1) === "T" ? "10" : id.slice(0, -1);
  return { rank, suit };
}
function drawPip(ctx, suit, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  if (suit === "H") {
    ctx.moveTo(0, 3);
    ctx.bezierCurveTo(-6, -2, -5, -8, 0, -5);
    ctx.bezierCurveTo(5, -8, 6, -2, 0, 3);
  } else if (suit === "D") {
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-5, 0);
    ctx.closePath();
  } else if (suit === "S") {
    ctx.moveTo(0, -7);
    ctx.bezierCurveTo(8, -1, 4, 4, 0, 2);
    ctx.bezierCurveTo(-4, 4, -8, -1, 0, -7);
    ctx.moveTo(0, 2);
    ctx.lineTo(3, 7);
    ctx.lineTo(-3, 7);
    ctx.closePath();
  } else {
    ctx.arc(-2.2, -2, 3.2, 0, Math.PI * 2);
    ctx.arc(2.2, -2, 3.2, 0, Math.PI * 2);
    ctx.arc(0, 2.4, 3.2, 0, Math.PI * 2);
    ctx.moveTo(0, 2);
    ctx.lineTo(3, 7);
    ctx.lineTo(-3, 7);
    ctx.closePath();
  }
  ctx.fillStyle = pipColor(suit);
  ctx.fill();
  ctx.restore();
}

/** Face-up card, slightly bolder ranks so they read on a phone. */
function drawFace(ctx, id, x, y, rot, k = 1) {
  const { rank, suit } = parseCard(id),
    w = 64 * k,
    h = 90 * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  rr(ctx, -w / 2, -h / 2, w, h, 6 * k, "#fffdf8", 2.4 * k);
  ctx.fillStyle = pipColor(suit);
  ctx.font = `800 ${Math.max(16, 24 * k)}px ui-rounded, system-ui, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(rank, -w / 2 + 5 * k, -h / 2 + 4 * k);
  drawPip(ctx, suit, -w / 2 + 15 * k, -h / 2 + 40 * k, 1.2 * k);
  drawPip(ctx, suit, 0, 12 * k, 2.0 * k);
  ctx.restore();
}

/** Face-up hole card held low: the rank sits on the near (bottom) edge, so a crop or a steep tilt hides it. */
function drawPeekFace(ctx, id, x, y, rot, k = 1) {
  const { rank, suit } = parseCard(id),
    w = 64 * k,
    h = 90 * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  rr(ctx, -w / 2, -h / 2, w, h, 6 * k, "#fffdf8", 2.4 * k);
  // a centre pip only — no corner rank. Held low and cropped, the letters stay unreadable until the lift.
  drawPip(ctx, suit, 0, 4 * k, 1.6 * k);
  ctx.restore();
}

function drawBack(ctx, x, y, rot, k = 1) {
  const w = 36 * k,
    h = 50 * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  rr(ctx, -w / 2, -h / 2, w, h, 4 * k, BACK, 2 * k);
  rr(ctx, -w / 2 + 4 * k, -h / 2 + 5 * k, w - 8 * k, h - 10 * k, 2 * k, BACK_IN, 0);
  // simple diamond motif, blue only
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.18);
  ctx.lineTo(w * 0.16, 0);
  ctx.lineTo(0, h * 0.18);
  ctx.lineTo(-w * 0.16, 0);
  ctx.closePath();
  ctx.fillStyle = "#3d62a4";
  ctx.fill();
  ctx.restore();
}

function drawChip(ctx, x, y, r, fill) {
  oval(ctx, x, y + 1.2, r, r * 0.45, "rgba(0,0,0,0.28)", 0);
  oval(ctx, x, y, r, r * 0.42, fill, 1.2);
  oval(ctx, x, y - r * 0.12, r * 0.72, r * 0.22, "rgba(255,255,255,0.16)", 0);
  // edge marks
  ctx.save();
  ctx.strokeStyle = fill === CHIP_WHITE || fill === CHIP_BLACK ? "rgba(80,80,90,0.45)" : "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.28, 1.4, 0.7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
function drawStack(ctx, x, y, colors, n, r) {
  for (let i = 0; i < n; i++) {
    const fill = colors[i % colors.length];
    drawChip(ctx, x, y - i * r * 0.38, r, fill);
  }
}
function drawPot(ctx, x, y, k, { extra = false } = {}) {
  const spots = [
    [-22, 10, CHIP_RED],
    [-8, 12, CHIP_BLUE],
    [8, 11, CHIP_WHITE],
    [22, 9, CHIP_BLACK],
    [-16, 2, CHIP_WHITE],
    [0, 3, CHIP_RED],
    [14, 1, CHIP_BLUE],
    [-6, -6, CHIP_BLACK],
    [10, -7, CHIP_RED],
    [-20, -4, CHIP_BLUE],
    [22, -2, CHIP_WHITE],
    [2, -12, CHIP_BLACK],
    [-12, -11, CHIP_RED],
    [16, -14, CHIP_BLUE],
    [-2, 8, CHIP_WHITE],
    [6, -2, CHIP_BLACK],
  ];
  const more = extra
    ? [
        [-18, 14, CHIP_RED],
        [18, 13, CHIP_BLACK],
        [-8, 16, CHIP_WHITE],
        [10, 16, CHIP_BLUE],
        [-16, -14, CHIP_BLACK],
        [16, -14, CHIP_RED],
        [0, 16, CHIP_BLUE],
        [-12, -16, CHIP_WHITE],
        [12, 8, CHIP_WHITE],
        [-20, 2, CHIP_BLUE],
        [20, 0, CHIP_RED],
        [4, -18, CHIP_BLACK],
        [-6, 12, CHIP_RED],
        [8, -12, CHIP_BLUE],
      ]
    : [];
  const r = (extra ? 8.6 : 9.2) * k;
  for (const [dx, dy, fill] of spots.concat(more)) drawChip(ctx, x + dx * k, y + dy * k, r, fill);
}

/** A chip mid-slide from a stack into the pot, with a short (non-yellow) motion streak behind it. */
function drawSlidingChip(ctx, x0, y0, x1, y1, t, fill, r) {
  const x = x0 + (x1 - x0) * t,
    y = y0 + (y1 - y0) * t,
    dx = x1 - x0,
    dy = y1 - y0,
    len = Math.hypot(dx, dy) || 1,
    ux = dx / len,
    uy = dy / len;
  ctx.save();
  ctx.strokeStyle = "rgba(244, 245, 247, 0.45)";
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(2, r * 0.55);
  ctx.beginPath();
  ctx.moveTo(x - ux * r * 3.2, y - uy * r * 3.2);
  ctx.lineTo(x - ux * r * 0.9, y - uy * r * 0.9);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.2, r * 0.28);
  ctx.strokeStyle = "rgba(200, 205, 214, 0.35)";
  ctx.beginPath();
  ctx.moveTo(x - ux * r * 2.2, y - uy * r * 2.2 - r * 0.5);
  ctx.lineTo(x - ux * r * 0.7, y - uy * r * 0.7 - r * 0.2);
  ctx.stroke();
  ctx.restore();
  drawChip(ctx, x, y, r, fill);
}

function awDisc(ctx, x, y, r, fill, lw = 3) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** A poker face on a seated person (the smile covered with his own skin and a flat mouth); `badges`: the guard's two silver badges. */
function flattenSeatedFace(ctx, x, y, h, skin, badges) {
  const k = h / 100;
  const bob = Math.sin(x * 0.01) * h * 0.012;
  const mouthY = y + bob + k * (-84 + 4 + 34);
  const mouthX = x;
  ctx.save();
  // cover the whole lower face so the original smile cannot peek through
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(mouthX, mouthY, 9 * k, 6.5 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(mouthX - 4 * k, mouthY);
  ctx.lineTo(mouthX + 4 * k, mouthY);
  ctx.lineWidth = Math.max(2, 0.9 * k);
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.stroke();
  // the cover reaches up over the eyes, so put the same two eyes back (party-art's head: x +-4, y hy+1, r 1.8)
  const eyeY = y + bob + k * (-84 + 1 + 34);
  for (const ex of [-4, 4]) oval(ctx, x + ex * k, eyeY, 1.8 * k, 1.8 * k, INK);
  if (badges) {
    oval(ctx, x, y + bob + k * (-94 + 34), 3.2 * k, 3.2 * k, SILVER, Math.max(1, 0.8 * k));
    oval(ctx, x + 7 * k, y + bob + k * (-62 + 34), 3.6 * k, 3.6 * k, SILVER, Math.max(1, 0.8 * k));
  }
  ctx.restore();
}

function drawSideArm(ctx, shoulder, hand, sleeve, width) {
  // If the shoulder knows which side it is on, bow the elbow OUT from the body
  // so the arm reads as coming from the side, not as a strap down the chest.
  let midX, midY;
  if (shoulder.s) {
    midX = shoulder.x + shoulder.s * Math.max(52, 36 + Math.abs(hand.x - shoulder.x) * 0.25);
    midY = shoulder.y + (hand.y - shoulder.y) * 0.42;
  } else {
    midX = shoulder.x + (hand.x - shoulder.x) * 0.45 + (hand.x >= shoulder.x ? 10 : -10);
    midY = shoulder.y + (hand.y - shoulder.y) * 0.55;
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [lw, color] of [
    [width + 6, INK],
    [width, sleeve],
  ]) {
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.quadraticCurveTo(midX, midY, hand.x, hand.y);
    ctx.lineWidth = lw;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}

/**
 * A seated player's fanned hole cards (the guard's and the guest's). Arms come from his shoulders at the sides and end
 * at the cards (no fingertips; Brian t274u). `sleeve` is his shirt's colour.
 */
function drawSeatedHand(ctx, x, y, rot, k, shoulders, sleeve) {
  const r0 = rot - 0.22,
    r1 = rot + 0.22;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (shoulders && shoulders.length) {
    for (const sh of shoulders) drawSideArm(ctx, sh, { x, y: y + 2 * k }, sleeve, 11 * k);
  }
  drawBack(ctx, x - 8 * k, y, r0, k);
  drawBack(ctx, x + 8 * k, y + 2 * k, r1, k);
  ctx.restore();
}

/** Cover any sliver of a seated player's default hanging hands still showing above the bar. */
function coverDefaultSeatedArms(ctx, x, y, h) {
  const k = h / 100,
    bob = Math.sin(0 * 2 + x * 0.01) * h * 0.012;
  for (const s of [-1, 1]) {
    const hx = x + s * 17.5 * k,
      hy = y + bob + k * (-38 + 34);
    ctx.beginPath();
    ctx.arc(hx, hy, 4.2 * k, 0, Math.PI * 2);
    ctx.fillStyle = BAR_TOP;
    ctx.fill();
  }
}

/** A seated person's shoulders (world) after the sit pose, left and right. */
function seatedShoulders(x, y, h) {
  const k = h / 100,
    bob = Math.sin(0 * 2 + x * 0.01) * h * 0.012;
  return [-1, 1].map((s) => ({
    x: x + s * 17.5 * k,
    y: y + bob + k * (-70 + 34),
    s,
  }));
}

/**
 * First-person hole cards at the near edge of the felt: no body, no hands or sleeves.
 * About the top third of each (bigger, slightly fanned) card peeks up from the table edge.
 * Faces are toward us and white; the rank/suit corners stay just below the frame, hidden.
 */
function peekLayout(W, H, L) {
  const k = L.holeK,
    mid = L.feltCX,
    w = 64 * k,
    hcard = 90 * k,
    rot0 = -0.14,
    rot1 = 0.18,
    visible = hcard / 3,
    top = H - visible,
    holeY = top + hcard / 2,
    spread = w * 0.46,
    holeX0 = mid - spread,
    holeX1 = mid + spread,
    holeBox = { x0: holeX0 - w * 0.55, y0: top - 4, x1: holeX1 + w * 0.55, y1: H };
  return { holeX0, holeX1, holeY, mid, w, hcard, rot0, rot1, k, visible, top, holeBox };
}

function drawOurHands(ctx, W, H, L, reveal) {
  const { k, mid, w, hcard, rot0, rot1, visible, top, holeY, holeX0, holeX1, holeBox } = peekLayout(W, H, L);

  const drawOne = (x, y, rot) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    // blank white face: no rank, no suit
    rr(ctx, -w / 2, -hcard / 2, w, hcard, 7 * k, "#fffdf8", 2.6 * k);
    ctx.restore();
  };
  drawOne(holeX0, holeY, rot0);
  drawOne(holeX1, holeY, rot1);

  L.peek = { holeX0, holeX1, holeY, mid, w, hcard, rot0, rot1, k, visible, top, holeBox };
  return { holeX0, holeX1, holeY, mid, holeBox };
}


function roundRectPath(ctx, x, y, w, h, r) {
  const rr2 = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr2, y);
  ctx.lineTo(x + w - rr2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr2);
  ctx.lineTo(x + w, y + h - rr2);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr2, y + h);
  ctx.lineTo(x + rr2, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr2);
  ctx.lineTo(x, y + rr2);
  ctx.quadraticCurveTo(x, y, x + rr2, y);
  ctx.closePath();
}

function layout(W, H) {
  const portrait = H > W;
  // Bigger, slightly lower characters so they fill the frame once the table drops
  const guestH = portrait ? 420 : 432;
  const guardH = portrait ? 440 : 450;
  const guestK = guestH / 100;
  const guardK = guardH / 100;
  // leave a band at the top for the lamp (and, in the played still, the bubbles)
  const headY = portrait ? 220 : 198;
  const guestSeat = { x: portrait ? W * 0.28 : W * 0.34, y: headY + 50 * guestK };
  const guardSeat = { x: portrait ? W * 0.75 : W * 0.80, y: headY + 50 * guardK };
  const feltTop = Math.max(guestSeat.y, guardSeat.y) - (portrait ? 6 : 8);
  // felt's near edge sits just above the bottom of the frame — no big black gap
  const feltBottom = H - (portrait ? 8 : 8);
  const feltW = portrait ? W * 0.94 : W * 0.74;
  const feltH = feltBottom - feltTop;
  const feltCX = portrait ? W * 0.5 : W * 0.55;
  const feltCY = feltTop + feltH / 2;
  const boardK = portrait ? 0.8 : 0.9;
  const holeK = portrait ? 1.52 : 1.42;
  const fanK = portrait ? 1.12 : 1.2;
  const short = Math.min(W, H);
  const barBottom = feltBottom + 4;
  return { portrait, feltW, feltH, feltCX, feltCY, feltTop, feltBottom, barBottom, boardK, holeK, fanK, guestH, guestK, guestSeat, guardH, guardK, guardSeat, short, headY, W, H };
}

function drawLampAndRoom(ctx, W, H, L) {
  ctx.fillStyle = ROOM;
  ctx.fillRect(0, 0, W, H);
  // a slightly lighter band mid-wall, still dark
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0c0b10");
  g.addColorStop(0.35, ROOM_MID);
  g.addColorStop(1, "#0a090e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // warm-white pool over the table (drawn early, so the felt can sit in it)
  const lg = ctx.createRadialGradient(L.feltCX, L.feltCY - L.feltH * 0.1, 10, L.feltCX, L.feltCY, Math.max(L.feltW, L.feltH) * 0.85);
  lg.addColorStop(0, "rgba(255, 248, 240, 0.28)");
  lg.addColorStop(0.45, "rgba(255, 248, 240, 0.10)");
  lg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, W, H);
}

function drawHangingLamp(ctx, W, H, L) {
  const lx = L.feltCX;
  const shadeY = L.portrait ? Math.min(L.headY - 70, 96) : Math.min(L.headY - 40, 88);
  // cord
  ctx.beginPath();
  ctx.moveTo(lx, 0);
  ctx.lineTo(lx, shadeY - 18);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#2a2c33";
  ctx.stroke();
  // shade: dark metal outside, warm-white inside
  ctx.beginPath();
  ctx.moveTo(lx - 36, shadeY + 16);
  ctx.lineTo(lx - 18, shadeY - 16);
  ctx.lineTo(lx + 18, shadeY - 16);
  ctx.lineTo(lx + 36, shadeY + 16);
  ctx.closePath();
  ctx.fillStyle = LAMP_METAL;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // inner lip, warm white
  ctx.beginPath();
  ctx.ellipse(lx, shadeY + 16, 36, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#3a3c44";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(lx, shadeY + 16, 28, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = WARM_WHITE;
  ctx.fill();
  // bulb
  ctx.beginPath();
  ctx.ellipse(lx, shadeY + 10, 7, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = WARM_WHITE;
  ctx.fill();
  // glow under the shade
  const glow = ctx.createRadialGradient(lx, shadeY + 28, 4, lx, L.feltCY, Math.max(L.feltW * 0.7, 180));
  glow.addColorStop(0, "rgba(255, 248, 240, 0.35)");
  glow.addColorStop(0.35, "rgba(255, 248, 240, 0.10)");
  glow.addColorStop(1, "rgba(255, 248, 240, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.moveTo(lx - 20, shadeY + 18);
  ctx.lineTo(lx - L.feltW * 0.7, H);
  ctx.lineTo(lx + L.feltW * 0.7, H);
  ctx.lineTo(lx + 20, shadeY + 18);
  ctx.closePath();
  ctx.fill();
}

function drawBarAndFelt(ctx, L) {
  const { feltCX: cx, feltCY: cy, feltW: fw, feltH: fh } = L;
  // gray bar as a thin strip under the mat
  const barW = fw + 36,
    barH = fh + 28,
    lip = 16;
  rr(ctx, cx - barW / 2, cy - fh / 2 - 8, barW, barH, 10, BAR_FRONT, 2.2);
  // top strip
  rr(ctx, cx - barW / 2, cy - fh / 2 - 10, barW, lip + 8, 6, BAR_TOP, 2);
  // front edge line
  ctx.beginPath();
  ctx.moveTo(cx - barW / 2 + 4, cy - fh / 2 + lip - 4);
  ctx.lineTo(cx + barW / 2 - 4, cy - fh / 2 + lip - 4);
  ctx.strokeStyle = BAR_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  // green felt mat (the "this is a card game" read)
  const feltX = cx - fw / 2,
    feltY = cy - fh / 2;
  rr(ctx, feltX, feltY, fw, fh, 18, FELT, 0);
  // light pool on the felt
  const lg = ctx.createRadialGradient(cx, cy - fh * 0.1, 8, cx, cy, fw * 0.55);
  lg.addColorStop(0, "rgba(255, 248, 240, 0.22)");
  lg.addColorStop(0.4, "rgba(36, 112, 68, 0.35)");
  lg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  roundRectPath(ctx, feltX, feltY, fw, fh, 18);
  ctx.clip();
  ctx.fillStyle = lg;
  ctx.fillRect(feltX, feltY, fw, fh);
  // a slightly lighter inner field
  ctx.globalAlpha = 0.35;
  rr(ctx, feltX + 10, feltY + 8, fw - 20, fh - 16, 14, FELT_LIT, 0);
  ctx.restore();
  // stitched rail
  ctx.save();
  roundRectPath(ctx, feltX + 5, feltY + 4, fw - 10, fh - 8, 14);
  ctx.strokeStyle = FELT_STITCH;
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = FELT_EDGE;
  roundRectPath(ctx, feltX, feltY, fw, fh, 18);
  ctx.stroke();
}

function drawTableGoods(ctx, L, { start = false, allin = false, played = false, motion = false, allinU = 0, seatU = 0, playU = 0 } = {}) {
  const shove = ease(allinU);
  const seatE = ease(seatU);
  const slide = ease(playU);

  const { feltCX: cx, feltCY: cy, feltW: fw, feltH: fh, boardK, portrait } = L;
  const ids = ["QH", "JH", "TH", "4C", "9D"];
  const gap = 64 * boardK + (portrait ? 6 : 10);
  // board toward the far (players') side, leaving the near rail for the bartender's cards
  const rowY = cy - fh * 0.08;
  const startX = cx - ((ids.length - 1) * gap) / 2;
  L.boardBox = {
    x0: startX - 32 * boardK,
    y0: rowY - 45 * boardK,
    x1: startX + (ids.length - 1) * gap + 32 * boardK,
    y1: rowY + 45 * boardK,
  };
  const sr = portrait ? 11 : 12;
  const fanHalf = 30 * (portrait ? 0.95 : 1.05);
  const guestFanX = L.guestSeat.x + 8,
    guardFanX = L.guardSeat.x - 8,
    fanY = cy - fh * 0.38 + 8;
  // full stacks clearly in front of the guest and the guard (used in start, and as the all-in slide origin)
  const guestStackX = Math.max(cx - fw / 2 + 22, Math.min(guestFanX - fanHalf - 18, cx - fw * 0.32));
  const guardStackX = Math.min(cx + fw / 2 - 22, Math.max(guardFanX + fanHalf + 18, cx + fw * 0.32));
  const sideStackY = Math.min(fanY + fanHalf + 20, L.boardBox.y0 - 18);
  const feltBottom = L.feltBottom;
  const potK0 = portrait ? 0.95 : 1.05;
  const potK1 = portrait ? 1.18 : 1.26;
  const potK = lerp(potK0, potK1, shove);
  const potR = 26 * potK;
  const potYIdle = L.boardBox.y0 - potR - (portrait ? 8 : 10);
  ids.forEach((id, i) => drawFace(ctx, id, startX + i * gap, rowY, 0, boardK));

  // A♥ K♥ landing place (also used to sit the won pot)
  const playK = Math.min(L.holeK * 0.92, (feltBottom - 8 - L.boardBox.y1 - 10) / 90);
  const pH = 90 * playK,
    pW = 64 * playK;
  let playY = feltBottom - 6 - pH / 2;
  if (playY - pH / 2 < L.boardBox.y1 + 8) playY = L.boardBox.y1 + 8 + pH / 2;
  const playX0 = cx - pW * 0.48,
    playX1 = cx + pW * 0.48;
  if (played || playU > 0) {
    L.playedBox = {
      x0: playX0 - pW * 0.55,
      y0: playY - pH * 0.55,
      x1: playX1 + pW * 0.55,
      y1: playY + pH * 0.55,
    };
  }

  let potXIdle = cx,
    potYWon = playY,
    potXWon = Math.max(cx - fw / 2 + potR + 10, playX0 - potR - 16);
  if (potYWon - potR < L.boardBox.y1 + 6) potYWon = L.boardBox.y1 + potR + 10;
  if (L.playedBox && potXWon + potR > L.playedBox.x0 - 4) potXWon = L.playedBox.x0 - potR - 8;
  if (potXWon - potR < cx - fw / 2 + 8) potXWon = cx - fw / 2 + potR + 8;
  const potX = lerp(potXIdle, potXWon, slide),
    potY = lerp(potYIdle, potYWon, slide);
  if (motion) {
    // path: from each empty stack, through the alley between the fans and the board, into the pot
    const alleyY = Math.min(L.boardBox.y0 - 16, Math.max(sideStackY, (sideStackY + potYIdle) / 2));
    const slides = [
      { x0: guestStackX, y0: sideStackY, midX: (guestStackX + cx) / 2, midY: alleyY, colors: [CHIP_RED, CHIP_WHITE, CHIP_BLUE] },
      { x0: guardStackX, y0: sideStackY, midX: (guardStackX + cx) / 2, midY: alleyY, colors: [CHIP_BLACK, CHIP_BLUE, CHIP_WHITE] },
    ];
    const fans = [
      { x: guestFanX, y: fanY + 8, r: 34 },
      { x: guardFanX, y: fanY + 10, r: 34 },
    ];
    const ok = (x, y, r) =>
      !fans.some((f) => Math.hypot(x - f.x, y - f.y) < f.r + r) &&
      !(x > L.boardBox.x0 - r && x < L.boardBox.x1 + r && y > L.boardBox.y0 - r && y < L.boardBox.y1 + r);
    for (const sld of slides) {
      [0.35, 0.55, 0.75].forEach((t, i) => {
        // two-segment path via the alley
        const fromX = t < 0.5 ? sld.x0 : sld.midX,
          fromY = t < 0.5 ? sld.y0 : sld.midY,
          toX = t < 0.5 ? sld.midX : cx,
          toY = t < 0.5 ? sld.midY : potYIdle,
          u = t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5,
          x = fromX + (toX - fromX) * u,
          y = fromY + (toY - fromY) * u;
        if (!ok(x, y, sr)) return;
        drawSlidingChip(ctx, fromX, fromY, toX, toY, u, sld.colors[i % sld.colors.length], sr * 0.9);
      });
    }
  }
  drawPot(ctx, potX, potY, potK, { extra: !start });

  if (allinU < 1) {
    // stacks slide from in front of the guest and the guard into the pot
    const guestX = lerp(guestStackX, potXIdle, shove),
      guestY = lerp(sideStackY, potYIdle, shove),
      guardX = lerp(guardStackX, potXIdle, shove),
      guardY = lerp(sideStackY, potYIdle, shove),
      fade = 1 - shove;
    if (fade > 0.05) {
      ctx.save();
      ctx.globalAlpha = fade;
      drawStack(ctx, guestX, guestY, [CHIP_RED, CHIP_WHITE, CHIP_BLUE], 9, sr);
      drawStack(ctx, guardX, guardY, [CHIP_BLACK, CHIP_BLUE, CHIP_WHITE], 8, sr);
      ctx.restore();
    }
  }

  if (played) {
    drawFace(ctx, "AH", playX0, playY, -0.12, pW / 64);
    drawFace(ctx, "KH", playX1, playY, 0.16, pW / 64);
  }

  // the first-person seat's stack at the near edge; on a poke it shoves into the pot first, then is gone
  const seatR = portrait ? 10 : 11;
  const seatIdleX = Math.max(cx - fw / 2 + 18, cx - (portrait ? 90 : 120));
  const seatIdleY = Math.min(feltBottom - 56, L.boardBox.y1 + 24);
  if (seatU < 1) {
    const seatStackX = lerp(seatIdleX, potXIdle, seatE),
      seatStackY = lerp(seatIdleY, potYIdle, seatE),
      fade = 1 - seatE;
    ctx.save();
    ctx.globalAlpha = fade;
    drawStack(ctx, seatStackX, seatStackY, [CHIP_WHITE, CHIP_RED, CHIP_BLACK], 5, seatR);
    ctx.restore();
  }

  // deck on the right rail, beside / just below the 9, not on the 9 or the played cards
  const deckK = portrait ? 0.68 : 0.8;
  const dx = Math.min(cx + fw / 2 - 22, L.boardBox.x1 + (portrait ? 26 : 32));
  const dy = rowY + (dx - 22 * deckK > L.boardBox.x1 + 6 ? 0 : 42 * boardK);
  const deckX = dy + 45 * deckK < L.boardBox.y1 + 8 && dy === rowY + 42 * boardK
    ? Math.min(cx + fw / 2 - 20, L.boardBox.x1 + 8)
    : dx;
  const deckY = dy + 45 * deckK < L.boardBox.y1 + 8 && dy === rowY + 42 * boardK ? cy + fh * 0.34 : dy;
  const deckClear = !L.playedBox || deckY + 45 * deckK < L.playedBox.y0 - 4 || deckX - 22 * deckK > L.playedBox.x1 + 4;
  const finalDeckY = deckClear ? deckY : L.boardBox.y0 + 8;
  const finalDeckX = deckClear ? deckX : Math.min(cx + fw / 2 - 18, L.boardBox.x1 + 10);
  for (let i = 3; i >= 0; i--) drawBack(ctx, finalDeckX, finalDeckY - i * 2, 0.1, deckK);
}

function sanitizeYellow(ctx, W, H) {
  const img = ctx.getImageData(0, 0, W, H),
    d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i],
      g = d[i + 1],
      b = d[i + 2],
      a = d[i + 3];
    if (a < 200) continue;
    const isYellow = r > 180 && g > 150 && b < 140 && g > b + 40 && r - g < 70 && (r + g) / 2 - b > 60;
    if (isYellow) {
      d[i] = 200;
      d[i + 1] = 205;
      d[i + 2] = 214;
    }
  }
  ctx.putImageData(img, 0, 0);
}


const BOARD = Object.freeze(["QH", "JH", "TH", "4C", "9D"]);
const HOLE = Object.freeze({
  seat: Object.freeze(["AH", "KH"]),
  guest: Object.freeze(["7D", "2C"]),
  guard: Object.freeze(["9S", "8S"]),
});

let play = null; // { seatU, playU, revealed } once the player has poked, or null
let clockT = 0;
let last = null;
let peekBox = null;
let speakers = null;

function ease(u) {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
}
function lerp(a, b, u) {
  return a + (b - a) * u;
}
function phaseOf(t) {
  if (play) {
    if (play.revealed) return "revealed";
    if ((play.seatU || 0) < 1) return "seatShove";
    return "play";
  }
  if (t < POKER_START) return "start";
  if (t < POKER_START + POKER_SHOVE) return "allin";
  return "wait";
}

/** Draw the first-person seat's hole cards: peeked (blank white edges) or flipping / sliding onto the felt as A♥ K♥. */
function drawSeatCards(ctx, W, H, L, playU) {
  const ours = peekLayout(W, H, L);
  L.peek = ours;
  peekBox = ours.holeBox;
  if (playU <= 0) {
    drawOurHands(ctx, W, H, L, false);
    return;
  }
  const e = ease(playU);
  const playK = Math.min(L.holeK * 0.92, (L.feltBottom - 8 - L.boardBox.y1 - 10) / 90);
  const pH = 90 * playK,
    pW = 64 * playK;
  let playY = L.feltBottom - 6 - pH / 2;
  if (playY - pH / 2 < L.boardBox.y1 + 8) playY = L.boardBox.y1 + 8 + pH / 2;
  const playX0 = L.feltCX - pW * 0.48,
    playX1 = L.feltCX + pW * 0.48;
  L.playedBox = {
    x0: playX0 - pW * 0.55,
    y0: playY - pH * 0.55,
    x1: playX1 + pW * 0.55,
    y1: playY + pH * 0.55,
  };
  const ids = HOLE.seat;
  const from = [
    { x: ours.holeX0, y: ours.holeY, rot: -0.14, k: ours.k },
    { x: ours.holeX1, y: ours.holeY, rot: 0.18, k: ours.k },
  ];
  const to = [
    { x: playX0, y: playY, rot: -0.12, k: playK },
    { x: playX1, y: playY, rot: 0.16, k: playK },
  ];
  for (let i = 0; i < 2; i++) {
    const x = lerp(from[i].x, to[i].x, e),
      y = lerp(from[i].y, to[i].y, e),
      rot = lerp(from[i].rot, to[i].rot, e),
      k = lerp(from[i].k, to[i].k, e),
      // squash to an edge at mid-flip, then open as the face
      sy = playU < 0.5 ? Math.max(0.08, 1 - playU * 2) : Math.max(0.08, (playU - 0.5) * 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, sy);
    if (playU < 0.5) {
      const w = 64 * k,
        hcard = 90 * k;
      rr(ctx, -w / 2, -hcard / 2, w, hcard, 7 * k, "#fffdf8", 2.6 * k);
    } else drawFace(ctx, ids[i], 0, 0, 0, k);
    ctx.restore();
  }
}

/**
 * The table picture at `t` seconds (already clamped to a still last frame by cutaway.js).
 */
export function drawPokerTable(ctx, t) {
  const W = 960,
    H = 640,
    L = layout(W, H),
    ph = phaseOf(t);
  clockT = t;
  const allinU = ph === "start" ? 0 : ph === "allin" ? Math.max(0, Math.min(1, (t - POKER_START) / POKER_SHOVE)) : 1;
  const seatU = play ? Math.max(0, Math.min(1, play.seatU || 0)) : 0;
  const playU = play ? Math.max(0, Math.min(1, play.playU || 0)) : 0;
  const start = ph === "start";
  const allin = ph === "allin";
  const waiting = ph === "wait";
  const revealed = ph === "revealed" || playU >= 1;

  ctx.save();
  ctx.fillStyle = "#121018";
  ctx.fillRect(0, 0, W, H);
  drawLampAndRoom(ctx, W, H, L);
  drawHangingLamp(ctx, W, H, L);

  // the guest on the left (the octopus the hall seats on the lower stool), the guard on the right, both seated
  // (the octopus: his approved head, hat and collar drawn from the front, his own arms; no skin patch, his picture keeps its smile)
  const octAdult = L.guestH * OCTOPUS_SEATED,
    oct = { x: L.guestSeat.x, y: L.guestSeat.y };
  drawOctopusPosed(ctx, octopusArt(), CARD_GUEST_ID, oct.x, oct.y, octAdult, 0, { 1: { skip: true }, 4: { skip: true } });
  // his head: centre and radius (his eyes sit where a seated person's do; his head is as wide as a person's)
  const guestHead = { x: L.guestSeat.x, y: L.guestSeat.y + L.guestK * (-84 + 34), hr: 12 * L.guestK };

  const guardLook = { ...LOOKS.guard, sit: true, torch: false, badge: true };
  drawPerson(ctx, L.guardSeat.x, L.guardSeat.y, L.guardH, guardLook, 1, 0);
  flattenSeatedFace(ctx, L.guardSeat.x, L.guardSeat.y, L.guardH, LOOKS.guard.skin, true);

  drawBarAndFelt(ctx, L);
  coverDefaultSeatedArms(ctx, L.guardSeat.x, L.guardSeat.y, L.guardH);
  drawTableGoods(ctx, L, { start, allin, played: revealed, motion: allin, allinU, seatU, playU });

  const fanY = L.feltCY - L.feltH * 0.38;
  const fanK = L.fanK * 0.85;
  // his two near arms reach over the felt to his cards (arms 1 and 4, in his own colours, a sucker or two on each)
  {
    const ou = octopusUnit(octAdult),
      gx = L.guestSeat.x + 8,
      gy = fanY + 8;
    for (const [i, dx, bend] of [[1, -9, -30], [4, 9, 30]]) {
      const r = octopusArmRoot(i, oct.x, oct.y, octAdult);
      drawOctopusArm(ctx, octAdult, r.x, r.y, gx + dx * fanK, gy + 2 * fanK, bend * ou * 2.4);
    }
    drawBack(ctx, gx - 8 * fanK, gy, 0.08 - 0.22, fanK);
    drawBack(ctx, gx + 8 * fanK, gy + 2 * fanK, 0.08 + 0.22, fanK);
  }
  drawSeatedHand(ctx, L.guardSeat.x - 8, fanY + 10, -0.06, fanK, seatedShoulders(L.guardSeat.x, L.guardSeat.y, L.guardH), LOOKS.guard.shirt);

  if (!revealed) drawSeatCards(ctx, W, H, L, playU);
  else if (L.peek) peekBox = null;

  // speaker targets: over each head, out toward the side so bubbles sit clear of the lamp and the cards
  speakers = {
    tourist: { x: guestHead.x - guestHead.hr * 0.4, y: Math.max(36, L.guestSeat.y - 0.69 * L.guestH) }, // over his hat
    guard: { x: L.guardSeat.x + 8, y: Math.max(36, guestHead.y - guestHead.hr * 0.95) },
  };

  sanitizeYellow(ctx, W, H);
  ctx.restore();

  last = {
    id: POKER_ID,
    close: true,
    ots: false,
    phase: ph,
    awaiting: ph === "wait",
    allIn: allinU,
    seatU,
    playU,
    lift: playU,
    faceDown: playU < 0.5,
    revealed,
    royal: revealed,
    hole: HOLE.seat.slice(),
    board: BOARD.slice(),
    peek: peekBox ? { ...peekBox } : null,
    t,
  };
  return { poker: last };
}

/** The peek under (x, y), only while we are waiting for a poke. No finger margin, no pulse. */
export function pokerHoleAt(x, y) {
  if (!pokerAwaitingTap()) return false;
  const b = peekBox;
  if (!b) return false;
  return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
}

/** No separate table-hand close-ups in this picture; the peek is the only tap. */
export function pokerHandAt(x, y) {
  return null;
}

export function pokerAwaitingTap() {
  return !play && clockT >= POKER_START + POKER_SHOVE;
}

export function pokerEggLines() {
  return EGG_LINES.poker || null;
}

export function openPokerHand(who) {
  return false;
}

export function startPokerLift() {
  if (!pokerAwaitingTap()) return false;
  play = { seatU: 0, playU: 0, revealed: false };
  return true;
}

/**
 * Advance the seat's shove, then the flip-and-slide, by `dt` seconds. Returns true on the frame the royal flush
 * lands (the caller should then play the guard's line and the guest's line).
 */
export function pokerLiftTick(dt) {
  if (!play || play.revealed) return false;
  if ((play.seatU || 0) < 1) {
    play.seatU = Math.min(1, (play.seatU || 0) + Math.max(0, dt) / POKER_SEAT_SHOVE);
    return false;
  }
  play.seatU = 1;
  play.playU = Math.min(1, (play.playU || 0) + Math.max(0, dt) / POKER_PLAY);
  if (play.playU < 1) return false;
  play.playU = 1;
  play.revealed = true;
  return true;
}

export function pokerHandShown() {
  return !!(play && (play.seatU > 0 || play.playU > 0 || play.revealed));
}

export function pokerHandShownRoyal() {
  return !!(play && play.revealed);
}

export function resetPokerCutaway() {
  play = null;
  last = null;
  clockT = 0;
  peekBox = null;
  speakers = null;
}

export function lastPokerCutaway() {
  return last;
}

/** Where a speaker's bubble points after the royal flush, or null. Clear of the cards and the lamp. */
export function pokerSpeakerAt(who) {
  if (!play || !play.revealed || !speakers) return null;
  if (who === "tourist") return speakers.tourist;
  if (who === "guard") return speakers.guard;
  return null;
}

export { BOARD as POKER_BOARD, HOLE as POKER_HOLE };
