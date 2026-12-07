/**
 * The approved suits, drawn over the real Squatch and the real octopus, at any size:
 *   - Squatch: the white suit with its navy boots and blue chest plate, the round helmet, and the top hat on the helmet
 *     (Brian's picks, docs/spacesuit-parkour/SPACESUIT-PARKOUR.md). Suited, the helmet and the suit's boots take his
 *     head and leg pieces' places; his face piece (the shades) shows through the glass.
 *   - The octopus: the clear ball with the white band at his neck, over his approved picture; his little hat stays.
 * The opening draws them at the party's size (spacesuit-intro.js); the Otis room draws them close up, at the design
 * stills' size (CLOSE_SCALE, with the octopus measured once against suited Squatch), through paintIntroHero and
 * paintIntroOctopus.
 */
import { drawSquatchArt, armEnds, SQUATCH_LOOK } from "./squatch-art.js";
import { drawPiece, drawOutfit } from "./party-art.js";
import { PARTY_DEFAULT_OUTFIT } from "./party-outfit-save.js";

const INK = "#1e2430";
const WHITE = "#f7f8f4";
const NAVY = "#2b3a67";
const BLUE = "#3478f6";
const PAW = "#f4c39a";
const GLASS = "rgba(143, 220, 255, 0.16)";
// The octopus picture's height in its own pixels (docs/approved-art/guests/octopus.png), and where its ball sits.
const OCTO_PIC_H = 583;
const BALL = Object.freeze({ cy: 172, r: 122 });
// The helmet in Squatch's units: its middle and radius (his head is 15 across its half).
export const HELMET = Object.freeze({ cy: -33.5, r: 19.5 });

function suitInk(ctx, fill, lw) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (lw) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

function sleeve(ctx, a, color) {
  const dx = a.hand.x - a.shoulder.x;
  const dy = a.hand.y - a.shoulder.y;
  const len = Math.hypot(dx, dy) || 1;
  const x1 = a.hand.x - (dx / len) * 3.1;
  const y1 = a.hand.y - (dy / len) * 3.1;
  const straight = a.elbow.x === a.hand.x && a.elbow.y === a.hand.y;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(a.shoulder.x, a.shoulder.y);
  ctx.lineTo(straight ? x1 : a.elbow.x, straight ? y1 : a.elbow.y);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.4;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.6;
  ctx.stroke();
}

// Kept and reused every frame (the opening draws the suit 60 times a second on an iPhone).
const LEG_X = Object.freeze([-3.1, 3.1]);
const SIDES = Object.freeze([-1, 1]);
const ART_OPT = { line: 2, arms: null, shadow: false, feet: true };
const WEAR_OPT = { arms: null, picture: true };
const WORN = {};
// What still shows of his outfit under the suit: the helmet takes his head piece, the suit's boots his legs piece.
function wornUnder(fit, legsToo) {
  for (const k in WORN) WORN[k] = undefined;
  Object.assign(WORN, fit);
  WORN.head = "";
  if (legsToo) WORN.legs = "";
  return WORN;
}

/** The suit's body, boots and sleeves, in Squatch's own units, over his shirt and boots so their yellow is covered. */
export function drawSuitBody(ctx, arms) {
  ctx.beginPath();
  ctx.roundRect(-13.2, -22.5, 26.4, 16.2, 4);
  suitInk(ctx, WHITE, 1.3);
  ctx.beginPath();
  ctx.roundRect(-4.6, -13.4, 9.2, 4.6, 1.2);
  suitInk(ctx, BLUE, 1);
  ctx.beginPath();
  ctx.moveTo(-10, -11.2);
  ctx.lineTo(10, -11.2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const x of LEG_X) {
    ctx.beginPath();
    ctx.moveTo(x, -7.2);
    ctx.lineTo(x, -1.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7.4;
    ctx.stroke();
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 5.4;
    ctx.stroke();
  }
  for (const s of SIDES) {
    ctx.beginPath();
    ctx.roundRect(s * 7.2 - 6.2, -12, 12.4, 16, 2.4);
    suitInk(ctx, NAVY, 1.3);
  }
  const ends = armEnds(arms);
  for (const a of ends) sleeve(ctx, a, WHITE);
  for (const a of ends) {
    ctx.beginPath();
    ctx.arc(a.hand.x, a.hand.y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = PAW;
    ctx.fill();
  }
}

/** The round helmet and the top hat on it, in Squatch's units, `up` of his units above where it sits on him. */
export function drawSuitHelmet(ctx, up) {
  ctx.beginPath();
  ctx.arc(0, HELMET.cy - up, HELMET.r, 0, Math.PI * 2);
  ctx.fillStyle = GLASS;
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  drawPiece(ctx, "tophat", 0, -54 - 26 * 0.95 * 0.48 - up, 26, 0);
}

/**
 * Squatch with his feet at (x, feetY), `scale` game pixels to one of his units, in `outfit`. o: { arms, flip (1, or
 * -1 to 1 for a turn), lift, shadow, suit } where suit is true (all on), or { body: 0 to 1 (how far up from his feet
 * the suit has been pulled), helmet: 0 to 1 (0 not on, 1 on his head; between, it is coming down) }.
 */
export function drawSuitedSquatch(ctx, x, feetY, scale, outfit, o) {
  const arms = o.arms || null;
  const flip = o.flip == null ? 1 : o.flip;
  const full = o.suit === true;
  const body = full ? 1 : o.suit ? o.suit.body || 0 : 0;
  const helmet = full ? 1 : o.suit ? o.suit.helmet || 0 : 0;
  if (o.shadow !== false) {
    ctx.beginPath();
    ctx.ellipse(x, feetY + scale, (SQUATCH_LOOK.bodyW + 6) * scale, 3.2 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(30,36,48,0.38)";
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, feetY - (o.lift || 0));
  if (o.rot) ctx.rotate(o.rot);
  if (flip !== 1) ctx.scale(Math.sign(flip) * Math.max(0.06, Math.abs(flip)), 1);
  ART_OPT.line = 2 * scale;
  ART_OPT.arms = arms;
  drawSquatchArt(ctx, 0, 0, scale, ART_OPT);
  const fit = outfit || PARTY_DEFAULT_OUTFIT;
  WEAR_OPT.arms = arms;
  if (body >= 1 && helmet >= 1) {
    drawOutfit(ctx, 0, 0, scale, wornUnder(fit, true), 1, WEAR_OPT);
    ctx.scale(scale, scale);
    drawSuitBody(ctx, arms);
    drawSuitHelmet(ctx, 0);
  } else {
    drawOutfit(ctx, 0, 0, scale, helmet > 0 ? wornUnder(fit, false) : fit, 1, WEAR_OPT);
    ctx.scale(scale, scale);
    if (body > 0) {
      // Pulled up from his feet: the suit shows from the ground up to `body` of the way to his neck.
      ctx.save();
      ctx.beginPath();
      ctx.rect(-40, -24 * body, 80, 30);
      ctx.clip();
      drawSuitBody(ctx, arms);
      ctx.restore();
    }
    if (helmet > 0) drawSuitHelmet(ctx, (1 - helmet) * 34);
  }
  ctx.restore();
}

/** How tall the octopus guest is drawn for a grown-up `adult` tall (its picture is drawn by guests.js). */
export function octopusHeight(guests, adult) {
  return guests.height("octopus-guest", adult);
}

/**
 * The octopus's clear ball and its white band, over his picture standing at (x, feet), `up` pixels above its place.
 * `thin`: at the party's size its outline may be thinner than the close-up's least width.
 */
export function drawOctopusBall(ctx, guests, x, feet, adult, up, thin) {
  const h = guests.height("octopus-guest", adult);
  const k = h / OCTO_PIC_H;
  const cy = feet - h + BALL.cy * k - (up || 0);
  const r = BALL.r * k;
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = GLASS;
  ctx.fill();
  ctx.lineWidth = Math.max(thin ? 1.6 : 3, 5 * k);
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, cy + r * 0.78, r * 0.78, Math.max(thin ? 2 : 6, r * 0.16), 0, 0, Math.PI * 2);
  ctx.fillStyle = WHITE;
  ctx.fill();
  ctx.stroke();
}

// ---- The Otis room's close-up size (spacesuit-otis.js): the design stills' scale, the octopus measured against him. ----
const CLOSE_SCALE = 3.15;
let closeAdult = (CLOSE_SCALE * 45) / 0.8;
let fitted = false;
// One measuring canvas, kept: iPhone Safari caps the memory all canvases share and frees dropped ones late, so a
// new one each frame while the guest pictures load can use it up and stop the page drawing.
let fitCanvas = null;
let fitTried = -Infinity;
const NO_GUESTS = { drawId() {}, height: () => 0 };

function inkHeight(c) {
  const { data, width, height } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 24) continue;
      if (y < top) top = y;
      bottom = y;
      break;
    }
  }
  return bottom < 0 ? 0 : bottom - top;
}

function fitCloseAdult(guests) {
  if (fitted || typeof document === "undefined" || !guests) return;
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - fitTried < 300) return;
  if (!fitCanvas) {
    fitCanvas = document.createElement("canvas");
    fitCanvas.width = 700;
    fitCanvas.height = 700;
  }
  const c = fitCanvas;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  // Until the octopus's picture is in, try again only now and then.
  if (!guests.drawId(ctx, "octopus-guest", -9999, -9999, closeAdult, 0)) {
    fitTried = now;
    return;
  }
  NO_GUESTS.height = (id, a) => guests.height(id, a);
  try {
    for (let i = 0; i < 8; i++) {
      ctx.clearRect(0, 0, 700, 700);
      drawSuitedSquatch(ctx, 350, 660, CLOSE_SCALE, PARTY_DEFAULT_OUTFIT, { suit: true, arms: null, shadow: false });
      const sq = inkHeight(c);
      ctx.clearRect(0, 0, 700, 700);
      if (!guests.drawId(ctx, "octopus-guest", 350, 660, closeAdult, 0)) return;
      drawOctopusBall(ctx, NO_GUESTS, 350, 660, closeAdult, 0);
      const oct = inkHeight(c);
      if (!sq || !oct) return;
      if (oct >= sq * 1.08) break;
      closeAdult *= (sq * 1.12) / oct;
    }
  } catch (e) {
    // The browser would not let the pixels be read (the picture came from another site): keep the standard size.
    closeAdult = (CLOSE_SCALE * 45) / 0.8;
  }
  fitted = true;
}

/** The suited Squatch, close up, for the Otis room. `o` is the caller's own reused object; it gets the suit on. */
export function paintIntroHero(ctx, x, feetY, o, outfit) {
  o.suit = true;
  drawSuitedSquatch(ctx, x, feetY, CLOSE_SCALE, outfit || PARTY_DEFAULT_OUTFIT, o);
}
/** The suited octopus, close up, for the Otis room. */
export function paintIntroOctopus(ctx, guests, x, feet) {
  fitCloseAdult(guests);
  guests.drawId(ctx, "octopus-guest", x, feet, closeAdult, 0);
  drawOctopusBall(ctx, guests, x, feet, closeAdult, 0);
}
/** How far above its feet the top of the close-up suited octopus's helmet is. */
export function introOctopusTop(guests) {
  const h = guests.height("octopus-guest", closeAdult);
  return h - 50 * (h / OCTO_PIC_H);
}
