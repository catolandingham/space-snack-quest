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

/**
 * Mini-game Squatch in the spacesuit, feet at (0, 0), facing right.
 * `pose` is run, jump, or duck. `stride` is 0 to 1 for the run cycle.
 */
export function drawMiniSquatch(ctx, pose, stride) {
  const raw = pose === "run" ? Math.sin((stride || 0) * Math.PI * 2) : 0;
  const swing = pose === "run" ? Math.sign(raw || 1) * (0.55 + 0.45 * Math.abs(raw)) : pose === "stand" ? 0.2 : 0;
  const duck = pose === "duck";
  const hop = pose === "jump" ? -18 : 0;
  const bodyY = (duck ? -36 : -58) + hop;
  const headY = (duck ? -78 : -112) + hop;
  ctx.save();
  if (duck) ctx.rotate(-0.42);
  else if (pose === "run") ctx.rotate(-0.08);
  // Air pack, behind the body.
  parkourBox(ctx, -46, bodyY - 8, 28, 40, PACK, 4);
  ctx.beginPath();
  ctx.moveTo(-20, bodyY + 6);
  ctx.quadraticCurveTo(-8, bodyY - 20, 0, headY + 28);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = "#5c6b7a";
  ctx.lineWidth = 3.5;
  ctx.stroke();
  // Legs. A wide stride so a still reads as running, not gliding.
  const hip = bodyY + 28;
  const a = duck ? 0.15 : swing;
  const legs = duck
    ? [[8, hip, 26, -8, 34, 6], [-6, hip, 10, 4, 22, 8]]
    : [[0, hip, 16 + 30 * a, hip + 18, 20 + 40 * a, 1], [0, hip, -14 - 28 * a, hip + 20, -16 - 36 * a, 1]];
  for (const [x0, y0, x1, y1, x2, y2] of legs) {
    limb(ctx, x0, y0, x1, y1, 13, SUIT);
    limb(ctx, x1, y1, x2, y2, 12, SUIT);
    ctx.beginPath();
    ctx.ellipse(x2 + 6, y2, 12, 7, 0.15, 0, Math.PI * 2);
    parkourFill(ctx, WHITE, 3);
  }
  parkourBox(ctx, -18, bodyY, 36, duck ? 40 : 52, SUIT, 4);
  ctx.strokeStyle = SEAM;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, bodyY + 6);
  ctx.lineTo(0, bodyY + (duck ? 32 : 44));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, bodyY + 18, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#8fd0ea";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  const sh = bodyY + 8;
  const arms = pose === "jump"
    ? [[-28, -26], [30, -18]]
    : duck
      ? [[22, 8], [30, 16]]
      : [[-24 * swing, 16], [22 * swing, 14]];
  for (const [dx, dy] of arms) {
    limb(ctx, 0, sh, dx, sh + dy, 11, SUIT);
    ctx.beginPath();
    ctx.arc(dx, sh + dy, 7, 0, Math.PI * 2);
    parkourFill(ctx, WHITE, 3);
  }
  miniFace(ctx, 4, headY);
  ctx.beginPath();
  ctx.arc(4, headY, 40, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(186, 220, 242, 0.14)";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-8, headY - 12, 16, Math.PI * 1.2, Math.PI * 1.75);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(4, headY + 30, 22, 6, 0, 0, Math.PI * 2);
  parkourFill(ctx, WHITE, 3);
  parkourBox(ctx, -12, headY - 58, 32, 8, "#111318", 3);
  parkourBox(ctx, -9, headY - 92, 26, 38, "#1a1c22", 3);
  ctx.fillStyle = "#e23b32";
  ctx.fillRect(-9, headY - 60, 26, 7);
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
  const rx = Math.min(w * 0.3, band * 0.34);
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
  const cheek = duck ? -70 : -104;
  return {
    heroX: hero.x,
    heroY: hero.y - (v.lift || 0),
    faceX: hero.x + 4 * sc,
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

export function drawSpiralFrame(ctx, v) {
  const w = v.w;
  const h = v.h;
  const band = v.band;
  const st = towerOf(w, band);
  const spin = v.spin || 0;
  const sky = ctx.createLinearGradient(0, 0, 0, band);
  sky.addColorStop(0, "#141c33");
  sky.addColorStop(0.45, "#243e5c");
  sky.addColorStop(1, "#4e86a0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f7f8fb";
  for (let i = 0; i < 80; i++) {
    const y = (i * 37) % Math.max(40, st.bodyTop + st.cap);
    ctx.globalAlpha = 0.9;
    ctx.fillRect((i * 97 + spin * 0.015) % w, y, i % 6 === 0 ? 2.4 : 1.3, i % 6 === 0 ? 2.4 : 1.3);
  }
  ctx.globalAlpha = 1;
  const planetR = Math.min(w, band) * 0.42;
  ctx.beginPath();
  ctx.arc(-planetR * 0.15, band * 0.72, planetR, 0, Math.PI * 2);
  ctx.fillStyle = "#2a6d86";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(planetR * 0.05, band * 0.78, planetR * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = "#3d8f78";
  ctx.fill();

  drawBackRings(ctx, st);

  const { cx, rx, cap, bodyTop, bodyBot } = st;
  const shade = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
  shade.addColorStop(0, "#0c1218");
  shade.addColorStop(0.16, "#1a3148");
  shade.addColorStop(0.38, "#9ebbd0");
  shade.addColorStop(0.5, "#6e8da6");
  shade.addColorStop(0.72, "#24384c");
  shade.addColorStop(1, "#070b10");
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(cx, bodyTop, rx, cap, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - rx, bodyTop, rx * 2, bodyBot - bodyTop);
  const roof = ctx.createLinearGradient(cx, bodyTop - cap, cx, bodyTop + cap * 0.4);
  roof.addColorStop(0, "#c5d5e2");
  roof.addColorStop(0.55, "#7f9bb3");
  roof.addColorStop(1, "#3e5670");
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.ellipse(cx, bodyTop, rx, cap, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(cx, bodyTop, rx, cap, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - rx, bodyTop);
  ctx.lineTo(cx - rx, bodyBot);
  ctx.moveTo(cx + rx, bodyTop);
  ctx.lineTo(cx + rx, bodyBot);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - rx + 4, bodyTop, rx * 2 - 8, bodyBot - bodyTop);
  ctx.clip();
  const scroll = spin * 0.35;
  for (let col = -2; col < 10; col++) {
    const x = cx - rx + ((col * 70 - scroll) % (rx * 2 + 80));
    const depth = Math.max(0.15, 1 - Math.abs(x - cx) / rx);
    const ww = 18 + depth * 36;
    ctx.globalAlpha = 0.25 + depth * 0.6;
    parkourBox(ctx, x, bodyTop + 36, ww, 18, "#b7dff0", 2);
    parkourBox(ctx, x, bodyTop + cap + 90, ww + 6, 28, "#101820", 2);
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = "#d5dde4";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.2, bodyTop - cap * 0.2);
  ctx.lineTo(cx - rx * 0.05, bodyTop - cap - 28);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - rx * 0.05, bodyTop - cap - 34, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#e7eef3";
  ctx.fill();
  ctx.stroke();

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
