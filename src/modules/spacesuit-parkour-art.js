/**
 * Placeholder art for Spacesuit Parkour. One file on purpose.
 *
 * A later art pass replaces this file and changes no gameplay. The game calls
 * drawParkourPlace, drawParkourSuit, drawParkourOctoSuit, drawParkourCabinet,
 * drawParkourPiece, and drawParkourTentacle. Locked rooms and the approved
 * sprites are not drawn here.
 *
 * The suited Squatch uses the real head, sunglasses and hat (squatch-art.js, party-art.js).
 * The suit, the helmet and the run poses are drawn here, on his real proportions.
 * The station is the opening card's Stormtop dome (60-frame-draw.js, the jupiter card).
 *
 * When the real pictures are drawn, match these locked rooms:
 *   tunnel          docs/locked-rooms/vent-room-empty-v2.png
 *   airlock, suit   docs/locked-rooms/hallway-room-empty-v7.png
 *   catwalk, outside docs/locked-rooms/delivery-room-empty-night-v3.png
 *
 * The snack-bar cabinet is an overlay on the locked hall
 * (hall-room-empty-v3.png). Picture pixels of the lower panel: x 1087, y 718,
 * w 143, h 36. When that picture is the locked one, set PAINTED_CABINET to true.
 */
import { drawSquatchHead, SQUATCH_LOOK } from "./squatch-art.js";
import { drawPiece, drawOutfit, BODY_SPOTS } from "./party-art.js";
export const PARKOUR_ART = Object.freeze({
  pass: "placeholder",
  places: Object.freeze(["tunnel", "airlock", "suitroom", "catwalk", "outside", "backdrop"]),
  suits: Object.freeze(["squatch", "octopus"]),
  matchLater: Object.freeze([
    "docs/locked-rooms/vent-room-empty-v2.png",
    "docs/locked-rooms/hallway-room-empty-v7.png",
    "docs/locked-rooms/delivery-room-empty-night-v3.png",
  ]),
});

export const PAINTED_CABINET = false;

const INK = "#1e2430";
const CREAM = "#f4f1ea";
const TAN = "#d7cec2";
const NAVY = "#243044";
const WHITE = "#f7f8fb";
const DOOR = "#ffd43b"; // yellow is the exit door and nothing else this file adds
const PX = 960 / 1280;
const PY = 640 / 830;

export const CABINET = Object.freeze({
  x: 1087 * PX,
  y: 718 * PY,
  w: 143 * PX,
  h: 36 * PY,
});

function parkourFill(ctx, color, line) {
  ctx.fillStyle = color;
  ctx.fill();
  if (line) {
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

function parkourBox(ctx, x, y, w, h, color, line) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  parkourFill(ctx, color, line || 4);
}

function drawBackdrop(ctx, v) {
  const w = v.w || 960;
  const h = v.h || 640;
  const cam = v.cam || 0;
  ctx.fillStyle = "#121826";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f4f7fb";
  for (let i = 0; i < 48; i++) {
    const sx = ((i * 137 - cam * 0.08) % (w + 40) + w + 40) % (w + 40) - 20;
    const sy = (i * 53) % Math.max(80, (v.ground || h * 0.7) - 20);
    const s = i % 5 === 0 ? 2.5 : 1.4;
    ctx.fillRect(sx, sy, s, s);
  }
  const px = w * 0.62 - (cam * 0.04) % 80;
  const py = (v.ground || h * 0.72) + 30;
  ctx.beginPath();
  ctx.arc(px, py + 80, Math.max(w, h) * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = "#2f6f86";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px - w * 0.08, py + 40, Math.max(w, h) * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = "#3e8f78";
  ctx.fill();
}

function drawCatwalkWorld(ctx, v) {
  const cam = v.cam || 0;
  const vis = v.vis || 960;
  const g = v.ground == null ? 400 : v.ground;
  const x0 = cam - 80;
  const x1 = cam + vis + 80;
  const gaps = v.gaps || [];

  // Station hull alongside the walkway, above it.
  ctx.fillStyle = "#243246";
  ctx.fillRect(x0, g - 460, x1 - x0, 140);
  ctx.fillStyle = "#1b2838";
  ctx.fillRect(x0, g - 328, x1 - x0, 14);
  const win0 = Math.floor(x0 / 150) * 150;
  for (let x = win0; x < x1; x += 150) {
    parkourBox(ctx, x + 28, g - 430, 70, 42, "#9fd4ea", 3);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(x + 36, g - 422, 16, 26);
  }

  // The deck, broken where a gap is. Rails make it a catwalk, open space under it.
  const onGap = (x) => gaps.some((gap) => x > gap.x - 4 && x < gap.x + gap.w + 4);
  for (let x = x0; x < x1; x += 8) {
    if (onGap(x)) continue;
    ctx.fillStyle = "#9aa3ad";
    ctx.fillRect(x, g - 8, 8, 18);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  let pen = false;
  for (let x = x0; x <= x1; x += 6) {
    if (onGap(x)) {
      pen = false;
      continue;
    }
    if (!pen) {
      ctx.moveTo(x, g - 46);
      pen = true;
    } else ctx.lineTo(x, g - 46);
  }
  ctx.stroke();
  for (let x = Math.floor(x0 / 70) * 70; x < x1; x += 70) {
    if (onGap(x)) continue;
    ctx.fillStyle = "#6d7680";
    ctx.fillRect(x, g - 46, 5, 40);
  }
}

function drawAirlockRoom(ctx, v) {
  const w = v.w || 960;
  const h = v.h || 640;
  const inner = v.inner == null ? (v.slam == null ? 1 : v.slam) : v.inner;
  const outer = v.outer || 0;
  const air = v.air || 0;
  const floor = h * 0.78;
  ctx.fillStyle = air > 0.2 ? "#d5dde6" : CREAM;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = TAN;
  ctx.fillRect(0, floor, w, h - floor);
  parkourBox(ctx, w * 0.06, h * 0.08, w * 0.88, floor - h * 0.1, air > 0.2 ? "#e7eef4" : "#efe8dc", 6);

  // Outer door on the right. Open shows space.
  const doorW = Math.min(150, w * 0.28);
  const doorH = Math.min(320, floor - h * 0.22);
  const doorY = h * 0.22;
  const openK = Math.max(0, Math.min(1, outer));
  const outerX = w * 0.68;
  if (openK > 0.04) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(outerX, doorY, doorW, doorH);
    ctx.clip();
    ctx.fillStyle = "#121826";
    ctx.fillRect(outerX, doorY, doorW, doorH);
    ctx.fillStyle = "#f4f7fb";
    for (let i = 0; i < 10; i++) ctx.fillRect(outerX + 8 + ((i * 29) % (doorW - 16)), doorY + 16 + (i * 23) % (doorH * 0.4), 2, 2);
    ctx.fillStyle = "#2f6f86";
    ctx.beginPath();
    ctx.arc(outerX + doorW * 0.7, doorY + doorH, doorW, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9aa3ad";
    ctx.fillRect(outerX, doorY + doorH - 18, doorW, 14);
    ctx.restore();
  }
  const leaf = doorW * (1 - openK);
  parkourBox(ctx, outerX + doorW - leaf, doorY, Math.max(12, leaf), doorH, "#c5ced8", 6);

  // Inner door on the left. It shuts behind him.
  const shut = Math.max(0, Math.min(1, inner));
  const innerX = w * 0.1;
  parkourBox(ctx, innerX, doorY, 16 + doorW * shut, doorH, "#d5dbe3", 6);
  ctx.save();
  ctx.translate(innerX + doorW * 0.45, doorY + doorH * 0.5);
  ctx.rotate((v.wheel || shut) * Math.PI * 2);
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(36, doorW * 0.22), 0, Math.PI * 2);
  parkourFill(ctx, "#b7c2ce", 5);
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(22, 0);
  ctx.moveTo(0, -22);
  ctx.lineTo(0, 22);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();

  // Depressurize: a lamp, no words.
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.14, 14, 0, Math.PI * 2);
  ctx.fillStyle = air > 0.15 ? (Math.sin((v.t || 0) * 18) > 0 ? "#9fd4ea" : "#5a7e90") : "#8a938c";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/**
 * A new space.
 * backdrop: screen pixels, { w, h, cam, ground }.
 * catwalk: world pixels, { cam, vis, ground, gaps }.
 * airlock: 960x640, { inner, outer, air, slam, wheel, t }.
 */
export function drawParkourPlace(ctx, place, view) {
  const v = view || {};
  const t = v.t || 0;
  if (place === "backdrop") {
    drawBackdrop(ctx, v);
    return;
  }
  if (place === "catwalk" || place === "outside") {
    if (v.vis) {
      drawCatwalkWorld(ctx, v);
      return;
    }
    drawBackdrop(ctx, { w: 960, h: 640, cam: v.cam || 0, ground: 430 });
    drawCatwalkWorld(ctx, { cam: v.cam || 0, vis: 960, ground: 430, gaps: v.gaps || [] });
    void t;
    return;
  }
  if (place === "tunnel") {
    ctx.fillStyle = "#2a313c";
    ctx.fillRect(0, 0, 960, 640);
    ctx.fillStyle = "#3d4654";
    ctx.fillRect(0, 470, 960, 170);
    for (let i = 0; i < 6; i++) parkourBox(ctx, 30 + i * 160, 80 + (i % 2) * 28, 120, 22, "#4d5968", 3);
    parkourBox(ctx, 0, 450, 960, 16, "#1b2028", 3);
    return;
  }
  if (place === "airlock" || place === "suitroom") {
    drawAirlockRoom(ctx, v);
  }
}

/**
 * Suit over Squatch, in his units (feet at 0, up is negative), already scaled.
 * Covers the yellow boots and the shirt. The glass is clear so his face stays.
 * The hat is drawn by the game after this, on the outside of the helmet.
 */
export function drawParkourSuit(ctx, arms) {
  ctx.beginPath();
  ctx.roundRect(-16, -12, 32, 16, 4);
  parkourFill(ctx, NAVY, 1.2);
  ctx.beginPath();
  ctx.roundRect(-14, -18, 28, 10, 4);
  parkourFill(ctx, WHITE, 1.2);
  ctx.lineCap = "round";
  for (const a of arms || []) {
    ctx.beginPath();
    ctx.moveTo(a.shoulder.x, a.shoulder.y);
    ctx.lineTo(a.hand.x, a.hand.y);
    ctx.lineWidth = 7;
    ctx.strokeStyle = WHITE;
    ctx.stroke();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  // Clear bubble. A rim and a faint glass, not a mask over the eyes.
  ctx.beginPath();
  ctx.arc(0, -36, 17, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(190, 225, 245, 0.1)";
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -40, 12, Math.PI * 1.15, Math.PI * 1.7);
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -16, 10, 2, 0, 0, Math.PI * 2);
  parkourFill(ctx, WHITE, 1);
}

/** Clear ball over the octopus. His face and little hat stay readable. */
export function drawParkourOctoSuit(ctx, x, feet, h) {
  const r = h * 0.2;
  const cy = feet - h * 0.62;
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(180, 220, 245, 0.12)";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, cy + r * 0.82, r * 0.72, Math.max(5, r * 0.14), 0, 0, Math.PI * 2);
  parkourFill(ctx, WHITE, 3);
}

export function drawParkourCabinet(ctx, open) {
  const c = CABINET;
  const k = Math.max(0, Math.min(1, open || 0));
  ctx.save();
  if (!PAINTED_CABINET) {
    ctx.beginPath();
    ctx.rect(c.x, c.y, c.w, c.h);
    ctx.fillStyle = "#f7f4ee";
    ctx.fill();
  }
  if (k > 0.04) {
    ctx.fillStyle = "#1b2028";
    ctx.fillRect(c.x + 4, c.y + 3, c.w - 8, c.h - 6);
  }
  ctx.translate(c.x, c.y);
  ctx.rotate(-k * 0.7);
  ctx.beginPath();
  ctx.rect(0, 0, c.w, c.h);
  parkourFill(ctx, "#f7f4ee", 3);
  ctx.restore();
}

/** One course piece in world pixels. Yellow is only kind "door". */
export function drawParkourPiece(ctx, p) {
  if (!p) return;
  if (p.kind === "crate") {
    parkourBox(ctx, p.x, p.y - p.h, p.w, p.h, "#8d6a45", 4);
    ctx.fillStyle = "#6d5134";
    ctx.fillRect(p.x + 6, p.y - p.h + 8, p.w - 12, 4);
    return;
  }
  if (p.kind === "bar") {
    const y = p.y - 54;
    parkourBox(ctx, p.x, y, Math.max(36, p.w), 16, "#5c6b7a", 4);
    parkourBox(ctx, p.x + Math.max(36, p.w) - 12, y, 12, p.y - y, "#5c6b7a", 4);
    return;
  }
  if (p.kind === "gap") {
    return;
  }
  if (p.kind === "ledge") {
    parkourBox(ctx, p.x, p.y - p.h, Math.max(28, p.w), p.h, "#6d7680", 4);
    ctx.fillStyle = "#9aa3ad";
    ctx.fillRect(p.x, p.y - 10, Math.max(28, p.w) + 24, 10);
    return;
  }
  if (p.kind === "door") {
    parkourBox(ctx, p.x, p.y - p.h, p.w, p.h, DOOR, 5);
    ctx.beginPath();
    ctx.arc(p.x + p.w * 0.78, p.y - p.h * 0.5, 4, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  }
}

const SUIT = "#f4f6f8";
const SEAM = "#7f93a6";
const PACK = "#e4edf3";

function limb(ctx, x0, y0, x1, y1, w, color) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 7;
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

function miniFace(ctx, cx, cy) {
  const spots = [[-22, -6], [-16, -22], [-2, -28], [14, -22], [22, -4], [16, 12], [-18, 10]];
  for (const [dx, dy] of spots) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 12, 0, Math.PI * 2);
    parkourFill(ctx, "#6b4428", 3);
  }
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 22, 24, 0, 0, Math.PI * 2);
  parkourFill(ctx, "#f4c39a", 3);
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, 20, 8, 0, 0, Math.PI * 2);
  parkourFill(ctx, "#1a1c22", 2);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.beginPath();
  ctx.ellipse(cx - 8, cy - 4, 3, 2, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy + 12, 6, 0.25, Math.PI - 0.25);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

/** Pixels per Squatch unit inside the suit drawing, so his head stays his real size. */
export const SUIT_UNIT = 3.15;
const Q = SQUATCH_LOOK;
const HEAD_Y = -Q.leg - Q.bodyH - Q.head * 0.75;

function suitLimb(ctx, x0, y0, x1, y1, w) {
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 1.4;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.strokeStyle = SUIT;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/**
 * Suited Squatch, feet at (0, 0). The head, the sunglasses and the hat are the
 * party's own drawings, at his real size. The suit and the helmet are new.
 * `pose` is run, jump, duck, stand, or rail. `wear` (optional): what he has on, as stacks ({ head, face }, the
 * party's partyWornLayers); given, his own head and face pieces are drawn instead of the run's shades and top hat,
 * and nothing when bare (the "more to find" card's parkour picture, Brian 2026-12-07: every picture of him).
 */
export function drawMiniSquatch(ctx, pose, stride, wear = null) {
  const raw = pose === "run" ? Math.sin((stride || 0) * Math.PI * 2) : 0;
  const swing = pose === "run" ? Math.sign(raw || 1) * (0.65 + 0.35 * Math.abs(raw)) : 0;
  const duck = pose === "duck";
  const hop = pose === "jump" ? -8 : 0;
  const drop = duck ? 8 : 0;
  ctx.save();
  ctx.scale(SUIT_UNIT, SUIT_UNIT);
  ctx.translate(0, hop);
  const hip = -Q.leg + drop;
  const bodyCy = -Q.leg - Q.bodyH / 2 + drop;
  const headY = HEAD_Y + drop * 0.45;
  const shoulderY = -Q.leg - Q.bodyH + 3 + drop;
  // A small pack on his back, inside his own width.
  parkourBox(ctx, -Q.bodyW - 1, bodyCy - 4, 6, 8, PACK, 0.6);
  const a = duck ? 0.35 : swing;
  const legs = duck
    ? [[-4, hip, -7, hip + 4, -8, -1], [4, hip, 8, hip + 3, 9, -1]]
    : [[-3, hip, -3 + 6 * a, hip + 4, -2 + 8 * a, 0], [3, hip, 3 - 6 * a, hip + 4, 2 - 8 * a, 0]];
  for (const [x0, y0, x1, y1, x2, y2] of legs) {
    suitLimb(ctx, x0, y0, x1, y1, 4.2);
    suitLimb(ctx, x1, y1, x2, y2, 3.6);
    ctx.beginPath();
    ctx.ellipse(x2, y2, 2.6, 1.5, 0, 0, Math.PI * 2);
    parkourFill(ctx, WHITE, 0.7);
  }
  ctx.beginPath();
  ctx.ellipse(0, bodyCy, Q.bodyW, Q.bodyH / 2 + 1, 0, 0, Math.PI * 2);
  parkourFill(ctx, SUIT, 0.9);
  ctx.beginPath();
  ctx.moveTo(0, bodyCy - 4);
  ctx.lineTo(0, bodyCy + 5);
  ctx.strokeStyle = SEAM;
  ctx.lineWidth = 0.6;
  ctx.stroke();
  const reach = pose === "rail" ? [Q.arm * 0.2, -Q.arm * 0.85] : null;
  const arms = pose === "jump"
    ? [[-6, -Q.arm * 0.8], [6, -Q.arm * 0.75]]
    : pose === "rail"
      ? [[-5, 4], reach]
      : duck
        ? [[8, 2], [10, 5]]
        : [[-8 * a, 5], [8 * a, 4]];
  const sx = [-Q.bodyW + 1, Q.bodyW - 1];
  arms.forEach((arm, i) => {
    suitLimb(ctx, sx[i], shoulderY, sx[i] + arm[0], shoulderY + arm[1], 3.6);
    ctx.beginPath();
    ctx.arc(sx[i] + arm[0], shoulderY + arm[1], 2.2, 0, Math.PI * 2);
    parkourFill(ctx, WHITE, 0.6);
  });
  drawSquatchHead(ctx, 0, headY, Q.head * 0.92);
  wear
    ? drawOutfit(ctx, 0, drop * 0.45, 1, { face: wear.face || [] }, 1, { picture: true })
    : drawPiece(ctx, "shades", BODY_SPOTS.face.x, BODY_SPOTS.face.y + drop * 0.45, BODY_SPOTS.face.w);
  ctx.beginPath();
  ctx.arc(0, headY, Q.head * 1.2, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(186, 220, 242, 0.16)";
  ctx.fill();
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-Q.head * 0.35, headY - Q.head * 0.35, Q.head * 0.35, Math.PI * 1.15, Math.PI * 1.7);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 0.55;
  ctx.stroke();
  const hs = BODY_SPOTS.head;
  const hh = hs.w * 0.95;
  wear ? drawOutfit(ctx, 0, drop * 0.45, 1, { head: wear.head || [] }, 1, { picture: true }) : drawPiece(ctx, "tophat", hs.x, hs.y - hh / 2 + 3 + drop * 0.45, hs.w);
  ctx.restore();
}

/** Suited octopus, feet around (0, 0), facing right. `reach` 0 to 1 stretches a tentacle forward. */
export function drawMiniOctopus(ctx, reach, stride) {
  const pink = "#ee8aa0";
  const k = Math.max(0, Math.min(1, reach == null ? 0.6 : reach));
  const step = Math.sin((stride || 0) * Math.PI * 2);
  const arms = [
    [14, 4, 36 + k * 70, 12 + step * 4, 1],
    [10, -8, 22 + k * 46, -2 - step * 3, 1],
    [2, -2, 20, 14, 0.7],
    [-10, -8, -28, 8 + step * 5, 0.55],
    [-16, -18, -40, 2, 0.4],
  ];
  for (const [x0, y0, x1, y1, pull] of arms) {
    const x = x0 + (x1 - x0) * pull;
    const y = y0 + (y1 - y0) * pull;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x) / 2, y0 - 16, x, y);
    ctx.lineCap = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = pink;
    ctx.lineWidth = 8;
    ctx.stroke();
  }
  parkourBox(ctx, -22, -28, 40, 22, WHITE, 4);
  ctx.beginPath();
  ctx.arc(0, -58, 32, 0, Math.PI * 2);
  parkourFill(ctx, pink, 4);
  ctx.beginPath();
  ctx.arc(-10, -62, 5, 0, Math.PI * 2);
  ctx.arc(8, -63, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#1a1c22";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -50, 7, 0.2, Math.PI - 0.2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -58, 40, 0, Math.PI * 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -24, 28, 7, 0, 0, Math.PI * 2);
  parkourFill(ctx, WHITE, 3);
  parkourBox(ctx, -7, -112, 14, 8, "#111318", 3);
  parkourBox(ctx, -5, -132, 12, 24, "#1a1c22", 3);
  ctx.fillStyle = "#f4f7fb";
  ctx.fillRect(-5, -112, 12, 5);
}

/** Shared with the run so the hills on screen are the hills he feels. */
export const SPIRAL = Object.freeze({
  dip: (Math.PI * 2) / 860,
  heroTh: 0.2,
  trackPerRad: 470,
  charPerRad: 190,
});

function towerOf(w, band) {
  const cx = w * 0.5;
  const rx = Math.min(w * 0.5, band * 0.42);
  const cap = Math.max(32, rx * 0.3);
  const bodyTop = Math.max(36, band * 0.045) + cap;
  const bodyBot = band - 10;
  const frontY = bodyTop + (bodyBot - bodyTop) * 0.62;
  const backY = bodyTop - cap * 0.35;
  return { cx, rx, cap, bodyTop, bodyBot, frontY, backY };
}

function ringOf(st) {
  return {
    ry: Math.max(18, st.rx * 0.2),
    rx: st.rx * 1.28,
    y: st.bodyTop + (st.bodyBot - st.bodyTop) * 0.58,
    pitch: Math.min(st.bodyBot - st.bodyTop, Math.max(230, (st.bodyBot - st.bodyTop) * 0.42)),
  };
}

function helixPoint(st, theta, spin) {
  const ring = ringOf(st);
  const t = Math.max(-1.4, Math.min(1.4, theta));
  const x = st.cx + Math.sin(t) * ring.rx;
  const hill = Math.sin((spin + (t - SPIRAL.heroTh) * 900) * SPIRAL.dip) * 18;
  const y = ring.y + Math.cos(t) * ring.ry - hill;
  return { x, y, depth: Math.cos(t), ring };
}

function strokeRingHalf(ctx, cx, y, rx, ry, start, end, color, width) {
  ctx.beginPath();
  ctx.ellipse(cx, y, rx, ry, 0, start, end);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "butt";
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
}

function drawBackRings(ctx, st) {
  const ring = ringOf(st);
  for (let i = 0; i < 2; i++) {
    const y = ring.y - i * ring.pitch;
    if (y - ring.ry < st.bodyTop - st.cap * 0.2) continue;
    strokeRingHalf(ctx, st.cx, y, ring.rx, ring.ry, Math.PI, Math.PI * 2, i === 0 ? "#c5ced6" : "#8b97a3", i === 0 ? 26 : 18);
  }
}

/**
 * Where Squatch, his face, and the octopus sit on the spiral.
 * `v` is { w, band, spin, sep, lift, pose, heroSc }.
 */
export function spiralAnchors(v) {
  const st = towerOf(v.w, v.band);
  const hero = helixPoint(st, SPIRAL.heroTh, v.spin || 0);
  const octoTh = Math.max(-1.25, SPIRAL.heroTh - (v.sep || 80) / SPIRAL.charPerRad);
  const octo = helixPoint(st, octoTh, v.spin || 0);
  const sc = v.heroSc || 1;
  const duck = v.pose === "duck";
  const cheek = (duck ? -28 : -35.5) * SUIT_UNIT;
  return {
    heroX: hero.x,
    heroY: hero.y - (v.lift || 0),
    faceX: hero.x,
    faceY: hero.y - (v.lift || 0) + cheek * sc,
    octoX: octo.x,
    octoY: octo.y,
    hero,
    octo,
    stage: st,
  };
}

/**
 * The spiral run. The tower is a round cylinder. The walkway wraps it:
 * the far side is drawn first so the cylinder hides the middle, and the
 * near side, with the dips, is drawn in front. Rods are { kind, ahead }.
 */
function traceDeck(ctx, st, spin) {
  const from = -1.35;
  const to = 1.35;
  const step = 0.03;
  ctx.beginPath();
  let first = true;
  for (let t = from; t <= to; t += step) {
    const p = helixPoint(st, t, spin);
    if (first) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
    first = false;
  }
  for (let t = to; t >= from; t -= step) {
    const p = helixPoint(st, t, spin);
    ctx.lineTo(p.x, p.y + 20);
  }
  ctx.closePath();
}

function drawFrontRings(ctx, st) {
  const ring = ringOf(st);
  const y = ring.y - ring.pitch;
  if (y - ring.ry < st.bodyTop + 8) return;
  if (y + ring.ry > ring.y - 200) return;
  strokeRingHalf(ctx, st.cx, y, ring.rx, ring.ry, 0, Math.PI, "#b7c0c9", 18);
}

function drawRod(ctx, kind, sc) {
  ctx.save();
  ctx.scale(sc, sc);
  if (kind === "high") {
    const stripes = 7;
    const rw = 86;
    const rh = 16;
    ctx.fillStyle = "#5c6b7a";
    ctx.fillRect(-5, -150, 10, 70);
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? "#f7f8fb" : "#d64545";
      ctx.fillRect(-rw / 2 + (rw / stripes) * i, -86, rw / stripes + 1, rh);
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(-rw / 2, -86, rw, rh);
  } else if (kind === "low") {
    ctx.fillStyle = "#5c6b7a";
    ctx.fillRect(-4, -120, 8, 112);
    parkourBox(ctx, -30, -8, 60, 14, "#8d97a1", 3);
  } else if (kind === "door") {
    ctx.fillStyle = "#5c6b7a";
    ctx.fillRect(-4, -78, 8, 30);
    parkourBox(ctx, -18, -70, 36, 64, DOOR, 3);
  }
  ctx.restore();
}

const JUPITER = ["#ffe9c9", "#f2a65a", "#ffd9a8", "#e98a4a", "#ffe9c9", "#f2a65a"];

/** The opening card's Jupiter: banded, with the red spot. Center (cx, cy), radius r. */
function drawJupiter(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const band = (2 * r) / JUPITER.length;
  JUPITER.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(cx - r, cy - r + i * band, r * 2, band + 1);
  });
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.35, cy + r * 0.25, r * 0.2, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#e5533d";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/**
 * Stormtop, the white dome from the opening card (60-frame-draw.js, the jupiter card).
 * Same dome, white base, yellow windows, and red flag. `equatorY` is the bottom of the dome.
 */
export function drawStormtop(ctx, cx, equatorY, r, spin) {
  const shade = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
  shade.addColorStop(0, "#c5d4e8");
  shade.addColorStop(0.42, "#f4f8ff");
  shade.addColorStop(1, "#d5e2f2");
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(cx, equatorY, r, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  const baseW = r * (152 / 66);
  const baseH = Math.max(10, r * (20 / 66));
  parkourBox(ctx, cx - baseW / 2, equatorY - baseH * 0.35, baseW, baseH, "#ffffff", 3);
  const winY = equatorY - r * (32 / 66);
  const winW = r * (12 / 66);
  const winH = r * (14 / 66);
  const scroll = (spin || 0) * 0.45;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, equatorY, r - 2, Math.PI, 0);
  ctx.clip();
  for (let i = -1; i < 8; i++) {
    const x = cx - r * 0.7 + ((i * r * 0.42 - scroll) % (r * 1.8));
    if (x < cx - r * 0.72 || x > cx + r * 0.62) continue;
    parkourBox(ctx, x, winY, winW, winH, "#ffcf33", 2);
  }
  ctx.restore();
  const top = equatorY - r;
  ctx.beginPath();
  ctx.moveTo(cx, top + 2);
  ctx.lineTo(cx, top - r * 0.42);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, top - r * 0.42);
  ctx.lineTo(cx + r * 0.32, top - r * 0.3);
  ctx.lineTo(cx, top - r * 0.18);
  ctx.closePath();
  ctx.fillStyle = "#e5533d";
  ctx.fill();
  ctx.stroke();
}

/** The opening card's picture of the station, without its words. For the side-by-side check. */
export function drawOpeningStation(ctx, w, h) {
  ctx.fillStyle = "#1b2140";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 46; i++) ctx.fillRect((i * 97) % w, (i * 61) % (h * 0.65), 1.6, 1.6);
  const s = Math.min(w / 960, h / 640);
  ctx.save();
  ctx.scale(s, s);
  drawJupiter(ctx, 480, 1000, 560);
  for (const [x, y, r] of [[370, 440, 50], [440, 420, 62], [530, 422, 58], [600, 446, 44], [480, 456, 70]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }
  drawStormtop(ctx, 480, 384, 66, 0);
  ctx.restore();
}

export function drawSpiralFrame(ctx, v) {
  const w = v.w;
  const h = v.h;
  const band = v.band;
  const st = towerOf(w, band);
  const spin = v.spin || 0;
  ctx.fillStyle = "#1b2140";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f7f8fb";
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.9;
    ctx.fillRect((i * 97 + spin * 0.02) % w, (i * 41) % Math.max(40, band * 0.42), i % 6 === 0 ? 2.2 : 1.3, i % 6 === 0 ? 2.2 : 1.3);
  }
  ctx.globalAlpha = 1;
  const jR = Math.min(w, band) * 0.55;
  drawJupiter(ctx, w * 0.62, band * 1.05, jR);
  ctx.fillStyle = "#ffffff";
  const clouds = [[0.28, 0.62, 0.08], [0.4, 0.58, 0.1], [0.55, 0.6, 0.09], [0.68, 0.66, 0.07], [0.48, 0.7, 0.11]];
  for (const [fx, fy, fr] of clouds) {
    ctx.beginPath();
    ctx.arc(w * fx, band * fy, Math.min(w, band) * fr, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBackRings(ctx, st);
  const ring = ringOf(st);
  drawStormtop(ctx, st.cx, ring.y, st.rx, spin);

  drawFrontRings(ctx, st);
  traceDeck(ctx, st, spin);
  ctx.fillStyle = "#d5dde6";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  const plank = (Math.floor(spin / 70) * 70);
  for (let s = plank; s < spin + 1500; s += 70) {
    const ahead = s - spin;
    const theta = SPIRAL.heroTh + ahead / SPIRAL.trackPerRad;
    if (theta < -1.05 || theta > 1.15) continue;
    const p = helixPoint(st, theta, spin);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.cos(theta) * 0.15);
    ctx.fillStyle = "rgba(30,36,48,0.35)";
    ctx.fillRect(-3, 2, 6, 18);
    ctx.restore();
  }

  const placed = [];
  for (const rod of v.rods || []) {
    const ahead = rod.ahead;
    if (ahead < -40 || ahead > 720) continue;
    const theta = SPIRAL.heroTh + ahead / SPIRAL.trackPerRad;
    if (theta > 1.28) continue;
    const p = helixPoint(st, theta, spin);
    const sc = Math.max(0.45, Math.min(1, 0.5 + 0.5 * Math.max(0, p.depth)));
    placed.push({ kind: rod.kind, x: p.x, y: p.y, sc });
  }
  placed.sort((a, b) => a.sc - b.sc);
  for (const rod of placed) {
    ctx.save();
    ctx.translate(rod.x, rod.y);
    drawRod(ctx, rod.kind, rod.sc);
    ctx.restore();
  }

  const anchors = spiralAnchors(v);
  const octoSc = (v.octoSc || 1.6) * (0.82 + 0.18 * Math.max(0.4, anchors.octo.depth));
  ctx.save();
  ctx.translate(anchors.octoX, anchors.octoY);
  ctx.scale(octoSc, octoSc);
  drawMiniOctopus(ctx, v.reach, v.stride || 0);
  ctx.restore();
  ctx.save();
  ctx.translate(anchors.heroX, anchors.heroY);
  ctx.scale(v.heroSc || 1, v.heroSc || 1);
  drawMiniSquatch(ctx, v.pose || "run", v.stride || 0);
  ctx.restore();

}

/** A tentacle from (x0, y0) toward (x1, y1). `pull` is 0 (held back) to 1 (reached). */
export function drawParkourTentacle(ctx, x0, y0, x1, y1, pull) {
  const k = Math.max(0, Math.min(1, pull));
  const x = x0 + (x1 - x0) * k;
  const y = y0 + (y1 - y0) * k;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x) / 2, Math.min(y0, y) - 24, x, y);
  ctx.lineCap = "round";
  ctx.lineWidth = 12;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#dc7896";
  ctx.stroke();
}
