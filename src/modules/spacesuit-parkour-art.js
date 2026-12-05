/**
 * Placeholder art for Spacesuit Parkour. One file on purpose.
 *
 * A later art pass replaces this file and changes no gameplay. The game calls
 * drawParkourPlace, drawParkourSuit, drawParkourOctoSuit, drawParkourCabinet,
 * drawParkourPiece, and drawParkourTentacle. Locked rooms and the approved
 * sprites are not drawn here.
 *
 * This pass is simple on purpose (Brian, the night he asked for the build:
 * he does not love the new-space drawings, so keep them cheap). Flat shapes,
 * thick ink, no texture.
 *
 * When the real pictures are drawn, match these locked rooms:
 *   tunnel          docs/locked-rooms/vent-room-empty-v1.png
 *   airlock, suit   docs/locked-rooms/hallway-room-empty-v7.png
 *   catwalk, outside docs/locked-rooms/delivery-room-empty-night-v3.png
 *
 * The snack-bar cabinet is an overlay on the locked hall
 * (hall-room-empty-v3.png). Picture pixels of the lower panel: x 1087, y 718,
 * w 143, h 36. Branch art/snack-bar-cabinet is painting that door into the
 * hall. When that picture is the locked one, set PAINTED_CABINET to true:
 * the closed panel stops being drawn, and the open hole and the flap stay.
 */
export const PARKOUR_ART = Object.freeze({
  pass: "placeholder",
  places: Object.freeze(["tunnel", "airlock", "suitroom", "catwalk", "outside"]),
  suits: Object.freeze(["squatch", "octopus"]),
  matchLater: Object.freeze([
    "docs/locked-rooms/vent-room-empty-v1.png",
    "docs/locked-rooms/hallway-room-empty-v7.png",
    "docs/locked-rooms/delivery-room-empty-night-v3.png",
  ]),
});

export const PAINTED_CABINET = false;

const INK = "#22242c";
const CREAM = "#f4f1ea";
const TAN = "#d7cec2";
const NAVY = "#243044";
const WHITE = "#f7f8fb";
const DOOR = "#ffd43b"; // yellow is the exit door and nothing else this file adds
const PX = 960 / 1280;
const PY = 640 / 830;

// The lower snack-bar panel, in game positions (960 x 640), from the locked hall.
export const CABINET = Object.freeze({
  x: 1087 * PX,
  y: 718 * PY,
  w: 143 * PX,
  h: 36 * PY,
});

const STARS = [];
for (let i = 0; i < 36; i++) STARS.push([(i * 97) % 960, (i * 53) % 250, i % 3 === 0 ? 2 : 1]);

function parkourFill(ctx, color, line) {
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function parkourBox(ctx, x, y, w, h, color, line) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  parkourFill(ctx, color, line || 4);
}

/**
 * A new space. `place` is tunnel, airlock, suitroom, catwalk, or outside.
 * `view` is { t, cam, slam, wheel, suit }. cam scrolls the catwalk.
 */
export function drawParkourPlace(ctx, place, view) {
  const v = view || {};
  const t = v.t || 0;
  if (place === "tunnel") {
    ctx.fillStyle = "#2a313c";
    ctx.fillRect(0, 0, 960, 640);
    ctx.fillStyle = "#3d4654";
    ctx.fillRect(0, 420, 960, 220);
    for (let i = 0; i < 6; i++) parkourBox(ctx, 40 + i * 160, 70 + (i % 2) * 36, 120, 28, "#4d5968", 3);
    parkourBox(ctx, 0, 390, 960, 18, "#1b2028", 3);
    return;
  }
  if (place === "airlock" || place === "suitroom") {
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, 960, 640);
    ctx.fillStyle = TAN;
    ctx.fillRect(0, 460, 960, 180);
    parkourBox(ctx, 70, 80, 820, 360, "#e7e0d6", 6);
    if (place === "suitroom") {
      parkourBox(ctx, 140, 300, 200, 28, "#c8bfb2", 4);
      parkourBox(ctx, 620, 180, 90, 160, WHITE, 4);
      return;
    }
    const shut = Math.max(0, Math.min(1, v.slam == null ? 1 : v.slam));
    parkourBox(ctx, 250, 150, 200 * shut + 16, 280, "#d5dbe3", 6);
    ctx.save();
    ctx.translate(700, 300);
    ctx.rotate((v.wheel || 0) * Math.PI * 2);
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    parkourFill(ctx, "#c5ced8", 6);
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(40, 0);
    ctx.moveTo(0, -40);
    ctx.lineTo(0, 40);
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
    return;
  }
  // catwalk and outside: night, a hull, a walkway. The door is a piece, not the sky.
  ctx.fillStyle = "#1b2430";
  ctx.fillRect(0, 0, 960, 640);
  const cam = v.cam || 0;
  for (const s of STARS) {
    const x = (s[0] - cam * 0.12) % 960;
    ctx.fillStyle = WHITE;
    ctx.fillRect(x < 0 ? x + 960 : x, s[1], s[2], s[2]);
  }
  ctx.fillStyle = "#2c3a4c";
  ctx.fillRect(0, 250, 960, 160);
  ctx.fillStyle = TAN;
  ctx.fillRect(0, 400, 960, 36);
  ctx.fillStyle = "#b7aea2";
  ctx.fillRect(0, 436, 960, 210);
  void t;
}

/**
 * The space suit over Squatch, in his own units (feet at 0, up is negative),
 * already inside his translate-and-scale. Covers the yellow boots and the
 * yellow shirt spot. The hat is drawn by the game after this, outside the helmet.
 * `arms` is armEnds() from squatch-art.js.
 */
export function drawParkourSuit(ctx, arms) {
  ctx.beginPath();
  ctx.roundRect(-15, -12, 30, 16, 4);
  parkourFill(ctx, NAVY, 1.1);
  ctx.beginPath();
  ctx.roundRect(-16, -30, 32, 22, 6);
  parkourFill(ctx, WHITE, 1.1);
  ctx.lineCap = "round";
  for (const a of arms || []) {
    ctx.beginPath();
    ctx.moveTo(a.shoulder.x, a.shoulder.y);
    ctx.lineTo(a.hand.x, a.hand.y);
    ctx.lineWidth = 8;
    ctx.strokeStyle = WHITE;
    ctx.stroke();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, -34, 14, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(190, 225, 245, 0.42)";
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -22, 12, 3.2, 0, 0, Math.PI * 2);
  parkourFill(ctx, WHITE, 1);
}

/**
 * The octopus's clear ball, in game pixels. (x, feet) is where he stands,
 * `h` is his picture height. The ball sits on the face so his little hat,
 * which is already in the approved picture, stays out of the top.
 */
export function drawParkourOctoSuit(ctx, x, feet, h) {
  const r = h * 0.22;
  const cy = feet - h * 0.72;
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(170, 220, 245, 0.28)";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, cy + r * 0.72, r * 0.78, Math.max(6, r * 0.16), 0, 0, Math.PI * 2);
  parkourFill(ctx, WHITE, 3);
}

/** The cabinet flap on the hall. `open` is 0 (shut) to 1 (open). */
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

/**
 * One course piece in game pixels. `p` is { kind, x, y, w, h, lift, lamp }.
 * x and y are already the screen position. Yellow is used only for kind "door".
 */
export function drawParkourPiece(ctx, p) {
  if (!p) return;
  if (p.kind === "crate") {
    parkourBox(ctx, p.x, p.y - p.h, p.w, p.h, "#8d6a45", 4);
    return;
  }
  if (p.kind === "bar") {
    parkourBox(ctx, p.x, p.y - 118, p.w, 78, "#5c6b7a", 4);
    return;
  }
  if (p.kind === "gap") {
    ctx.fillStyle = "#141a22";
    ctx.fillRect(p.x, p.y - 8, p.w, 80);
    return;
  }
  if (p.kind === "gate") {
    const lift = Math.max(0, Math.min(1, p.lift || 0));
    parkourBox(ctx, p.x, p.y - 150, 14, 150, "#3e4a44", 3);
    parkourBox(ctx, p.x + p.w, p.y - 150, 14, 150, "#3e4a44", 3);
    parkourBox(ctx, p.x, p.y - 150 - lift * 70, p.w + 14, 22, "#6d7c74", 3);
    ctx.beginPath();
    ctx.arc(p.x + p.w * 0.5, p.y - 160, 8, 0, Math.PI * 2);
    ctx.fillStyle = p.lamp ? WHITE : "#8a938c";
    ctx.fill();
    return;
  }
  if (p.kind === "door") {
    parkourBox(ctx, p.x, p.y - p.h, p.w, p.h, DOOR, 5);
  }
}

/** A tentacle from (x0, y0) toward (x1, y1). `pull` is 0 (held back) to 1 (reached). */
export function drawParkourTentacle(ctx, x0, y0, x1, y1, pull) {
  const k = Math.max(0, Math.min(1, pull));
  const x = x0 + (x1 - x0) * k;
  const y = y0 + (y1 - y0) * k;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x) / 2, y0 - 30, x, y);
  ctx.lineCap = "round";
  ctx.lineWidth = 14;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#dc7896";
  ctx.stroke();
}
