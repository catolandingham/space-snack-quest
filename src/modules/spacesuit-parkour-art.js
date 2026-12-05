/**
 * Placeholder art for Spacesuit Parkour. One file on purpose.
 *
 * A later art pass replaces this file and changes no gameplay. The game calls
 * drawParkourPlace, drawParkourSuit, drawParkourOctoSuit, drawParkourCabinet,
 * drawParkourPiece, and drawParkourTentacle. Locked rooms and the approved
 * sprites are not drawn here.
 *
 * Cheap on purpose: flat shapes, thick ink. The catwalk still has to read as
 * a walkway outside the station, and the glass has to leave the face clear.
 *
 * When the real pictures are drawn, match these locked rooms:
 *   tunnel          docs/locked-rooms/vent-room-empty-v1.png
 *   airlock, suit   docs/locked-rooms/hallway-room-empty-v7.png
 *   catwalk, outside docs/locked-rooms/delivery-room-empty-night-v3.png
 *
 * The snack-bar cabinet is an overlay on the locked hall
 * (hall-room-empty-v3.png). Picture pixels of the lower panel: x 1087, y 718,
 * w 143, h 36. When that picture is the locked one, set PAINTED_CABINET to true.
 */
export const PARKOUR_ART = Object.freeze({
  pass: "placeholder",
  places: Object.freeze(["tunnel", "airlock", "suitroom", "catwalk", "outside", "backdrop"]),
  suits: Object.freeze(["squatch", "octopus"]),
  matchLater: Object.freeze([
    "docs/locked-rooms/vent-room-empty-v1.png",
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
