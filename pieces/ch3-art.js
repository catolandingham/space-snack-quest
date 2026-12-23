/* Chapter 3 art, one drawing of each: Zip, the port rover, the pretzel, Mars, Zip's ship (with its door and ramp) and Zip's
   pretzel stand. This file is the master. `node scripts/sync-ch3-art.mjs` pastes it between the CH3 ART markers of every
   Chapter 3 piece (found, riddles, temple, ramp, rope rescue), and tests/ch3-story-fixes.mjs fails if a copy differs.
   Squatch and Mops are never drawn here: the game draws them (src/modules/piece-cast.js).
   Zip, the rover, the pretzel, the planet and the ship are the drawings that were already in the pieces, moved here word
   for word; the stand is the ramp page's. Units are the picture's own (a 400 wide picture); k scales them. */
const C3_INK = "#1e2430";
const C3_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
function c3rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
}
function c3fs(ctx, fill, lw) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = C3_INK; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
}
function c3ell(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2); }
function drawBandedPlanet(ctx, kind, cx, cy, r, lw) {
  const bands = kind === "jupiter" ? ["#ffe9c9", "#f2a65a", "#ffd9a8", "#e98a4a", "#ffe9c9", "#f2a65a"] : kind === "mars" ? ["#e56b3d", "#d85a2f", "#ee7f52"] : ["#c9ced8", "#b5bcc8"];
  const d = (2 * r) / bands.length;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(cx - r, cy - r + i * d, 2 * r, d + 1); });
  if (kind === "jupiter") { ctx.beginPath(); ctx.ellipse(cx + r * 0.35, cy + r * 0.25, r * 0.2, r * 0.1, 0, 0, Math.PI * 2); ctx.fillStyle = "#e5533d"; ctx.fill(); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.lineWidth = lw; ctx.strokeStyle = C3_INK; ctx.stroke();
}

function drawPretzel(ctx, x, y, k, col) { // the repo's xo(): two loops and a V, brown strokes
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.strokeStyle = col || "#a8743a"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.arc(-8, 0, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(8, 0, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, 12); ctx.lineTo(0, -6); ctx.lineTo(14, 12); ctx.stroke();
  ctx.restore();
}

function drawRover(ctx, x, y, k, f, awake, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  c3ell(ctx, 0, 0, 34, 9); ctx.fillStyle = "rgba(30,36,48,.18)"; ctx.fill();
  c3rr(ctx, -32, -40, 64, 32, 8); c3fs(ctx, "#b5bcc8", 3);
  ctx.beginPath(); ctx.arc(0, -40, 24, Math.PI, 0); ctx.closePath(); c3fs(ctx, awake > 0.5 ? "#8fdcff" : "#6f93ad", 3);
  // its light: an open eye when awake, a sleepy line when not (the repo's light is gold; white here)
  if (awake > 0.5) { c3ell(ctx, f * 12, -50, 6, 6); c3fs(ctx, "#ffffff", 2); c3ell(ctx, f * 13.5, -50, 2.4, 2.4); ctx.fillStyle = C3_INK; ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(f * 12 - 6, -49); ctx.quadraticCurveTo(f * 12, -45, f * 12 + 6, -49); ctx.lineWidth = 2.5; ctx.strokeStyle = C3_INK; ctx.lineCap = "round"; ctx.stroke(); }
  for (const d of [-20, 0, 20]) { c3ell(ctx, d, -4, 7, 7); c3fs(ctx, "#59657d", 2); }
  ctx.beginPath(); ctx.moveTo(-f * 18, -60); ctx.lineTo(-f * 22, -80); ctx.lineWidth = 2.5; ctx.strokeStyle = C3_INK; ctx.stroke();
  c3ell(ctx, -f * 22, -82, 4, 4); ctx.fillStyle = awake > 0.5 && Math.sin(t * 10) > 0 ? "#e5533d" : "#2bc48a"; ctx.fill();
  ctx.restore();
}

function drawZip(ctx, x, y, k, f, mood, t) {
  const has = (s) => (" " + (mood || "idle") + " ").indexOf(" " + s + " ") >= 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  const sway = Math.sin((t || 0) * 3) * (has("laugh") ? 5 : 1.2);
  c3ell(ctx, 0, 0, 24, 6); ctx.fillStyle = "rgba(30,36,48,.18)"; ctx.fill();
  // tail: a stripy rope curling up behind him
  ctx.beginPath(); ctx.moveTo(-f * 10, -14); ctx.quadraticCurveTo(-f * 40, -20 + sway * 0.4, -f * 36, -46); ctx.lineWidth = 12; ctx.strokeStyle = C3_INK; ctx.lineCap = "round"; ctx.stroke();
  ctx.lineWidth = 8; ctx.strokeStyle = "#9aa3ad"; ctx.stroke();
  for (const s of [0.4, 0.7]) { c3ell(ctx, -f * (10 + 26 * s), -14 - 26 * s, 4, 4); ctx.fillStyle = "#3b414a"; ctx.fill(); }
  // body with the red patch
  c3rr(ctx, -14, -40, 28, 36, 10); c3fs(ctx, "#9aa3ad", 2.5);
  c3rr(ctx, -10, -30, 20, 16, 4); c3fs(ctx, "#e5533d", 2);
  ctx.font = "900 9px " + C3_FONT; ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("Z", 0, -22);
  // head tilts a little when he laughs or is smug
  ctx.save(); ctx.translate(0, -54); ctx.rotate(has("laugh") ? Math.sin((t || 0) * 12) * 0.08 : has("smug") ? -0.12 * f : 0); ctx.translate(0, 54);
  for (const s of [-12, 12]) { ctx.beginPath(); ctx.moveTo(s - 6, -60); ctx.lineTo(s, -74); ctx.lineTo(s + 6, -60); ctx.closePath(); c3fs(ctx, "#9aa3ad", 2); }
  c3ell(ctx, 0, -54, 15, 15); c3fs(ctx, "#c3c9d1", 2.5);
  c3ell(ctx, f * 2, -56, 13, 5); ctx.fillStyle = "#3b414a"; ctx.fill();
  const ex = [f * 2 - 5, f * 2 + 6];
  if (has("laugh")) { // happy arcs
    for (const e of ex) { ctx.beginPath(); ctx.arc(e, -55, 2.6, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = 1.8; ctx.strokeStyle = "#ffffff"; ctx.stroke(); }
  } else if (has("surprise")) {
    for (const e of ex) { c3ell(ctx, e, -56, 3.7, 3.7); ctx.fillStyle = "#ffffff"; ctx.fill(); c3ell(ctx, e + f * 0.8, -56, 1.3, 1.3); ctx.fillStyle = C3_INK; ctx.fill(); }
  } else if (has("smug")) {
    for (const e of ex) { c3ell(ctx, e, -56, 2.6, 2.2); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.beginPath(); ctx.moveTo(e - 3.4, -57.6); ctx.lineTo(e + 3.4, -57.6); ctx.lineWidth = 2; ctx.strokeStyle = "#3b414a"; ctx.stroke(); }
  } else {
    for (const e of ex) { c3ell(ctx, e, -56, 2.2, 2.2); ctx.fillStyle = "#ffffff"; ctx.fill(); }
  }
  c3ell(ctx, f * 6, -48, 2.5, 2.5); ctx.fillStyle = C3_INK; ctx.fill();
  // mouth (PROPOSED ART)
  const mx = f * 5, my = -43;
  if (has("surprise")) { c3ell(ctx, mx, my, 2.6, 3.3); ctx.fillStyle = C3_INK; ctx.fill(); }
  else if (has("laugh")) { ctx.beginPath(); ctx.moveTo(mx - 5, my - 2); ctx.quadraticCurveTo(mx, my + 7, mx + 5, my - 2); ctx.closePath(); ctx.fillStyle = C3_INK; ctx.fill(); }
  else if (has("talk")) { const o = 1.5 + Math.abs(Math.sin((t || 0) * 14)) * 2.6; c3ell(ctx, mx, my, 3, o); ctx.fillStyle = C3_INK; ctx.fill(); }
  else if (has("smug")) { ctx.beginPath(); ctx.moveTo(mx - 4, my); ctx.quadraticCurveTo(mx + f * 2, my + 3, mx + f * 6, my - 2); ctx.lineWidth = 1.8; ctx.strokeStyle = C3_INK; ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(mx - 3.5, my); ctx.quadraticCurveTo(mx, my + 2.4, mx + 3.5, my); ctx.lineWidth = 1.6; ctx.strokeStyle = C3_INK; ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}

function drawZipShip(ctx, x, y, k, o) {
  o = o || {}; const t = o.t || 0;
  const lw = (w) => Math.max(w, 1.6 / k);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (o.flame > 0) { // PROPOSED: a flame from the back (left end), orange and cream, never gold
    const f = o.flame * (80 + Math.sin(t * 40) * 11);
    ctx.beginPath(); ctx.moveTo(-74, -26); ctx.lineTo(-80 - f, 0); ctx.lineTo(-74, 26); ctx.closePath(); c3fs(ctx, "#f2a65a", lw(4));
    ctx.beginPath(); ctx.moveTo(-74, -13); ctx.lineTo(-80 - f * 0.55, 0); ctx.lineTo(-74, 13); ctx.closePath(); ctx.fillStyle = "#ffe9c9"; ctx.fill();
  }
  if (o.belly > 0) for (const fx of [-42, 42]) { // PROPOSED: belly flames for lifting off and landing
    const f = o.belly * (46 + Math.sin(t * 44 + fx) * 8);
    ctx.beginPath(); ctx.moveTo(fx - 15, 48); ctx.lineTo(fx, 48 + f); ctx.lineTo(fx + 15, 48); ctx.closePath(); c3fs(ctx, "#f2a65a", lw(4));
  }
  if (o.legs > 0) for (const sx of [-1, 1]) { // PROPOSED: two little landing legs
    const L2 = 30 * o.legs;
    ctx.beginPath(); ctx.moveTo(sx * 46, 44); ctx.lineTo(sx * (54 + 12 * o.legs), 44 + L2); ctx.lineWidth = lw(7); ctx.strokeStyle = C3_INK; ctx.lineCap = "round"; ctx.stroke();
    ctx.lineWidth = lw(3.5); ctx.strokeStyle = "#b5bcc8"; ctx.stroke();
    c3rr(ctx, sx * (54 + 12 * o.legs) - 13, 40 + L2, 26, 9, 4); c3fs(ctx, "#b5bcc8", lw(3));
  }
  if (o.ramp > 0) { // the repo's ramp (m6: a brown trapezoid from the ship down to the pad), folding up as it goes
    const rl = 125 * o.ramp;
    const sl = -(o.slant || 0); // (a slant leans the foot of the ramp out to the left, so it reads as a ramp, not a post)
    ctx.beginPath(); ctx.moveTo(-6, 46); ctx.lineTo(42, 46); ctx.lineTo(52 + sl, 46 + rl); ctx.lineTo(-18 + sl, 46 + rl); ctx.closePath(); c3fs(ctx, "#c98a4b", lw(3));
    for (let i = 1; i < 6; i++) { const q = i / 6; ctx.beginPath(); ctx.moveTo(-6 - 12 * q + sl * q + 3, 46 + rl * q); ctx.lineTo(42 + 10 * q + sl * q - 3, 46 + rl * q); ctx.lineWidth = lw(2); ctx.strokeStyle = "#7a4a2a"; ctx.stroke(); }
  }
  // tail fin (PROPOSED), behind the hull
  ctx.beginPath(); ctx.moveTo(-70, -30); ctx.lineTo(-86, -74); ctx.lineTo(-48, -74); ctx.lineTo(-30, -40); ctx.closePath(); c3fs(ctx, "#e5533d", lw(4));
  // the hull: the repo's box, pretzel orange (the repo's is gold), with a rounder nose
  ctx.beginPath(); ctx.moveTo(-75 + 20, -50); ctx.lineTo(40, -50); ctx.quadraticCurveTo(84, -48, 84, 0); ctx.quadraticCurveTo(84, 48, 40, 50); ctx.lineTo(-55, 50); ctx.arcTo(-75, 50, -75, 30, 20); ctx.lineTo(-75, -30); ctx.arcTo(-75, -50, -55, -50, 20); ctx.closePath();
  c3fs(ctx, "#e39a4b", lw(4));
  c3rr(ctx, -68, 28, 140, 14, 7); ctx.fillStyle = "#c97f35"; ctx.fill(); // a darker belly stripe
  // cockpit window (PROPOSED): whoever flies it stays out of sight
  ctx.beginPath(); ctx.moveTo(40, -42); ctx.quadraticCurveTo(74, -38, 76, -8); ctx.lineTo(40, -8); ctx.closePath(); c3fs(ctx, "#8fdcff", lw(3));
  c3ell(ctx, 52, -28, 5, 4); ctx.fillStyle = "#c8ecff"; ctx.fill();
  // the repo's pretzel, on a cream plate
  c3ell(ctx, -36, -12, 26, 22); c3fs(ctx, "#fff3d6", lw(3));
  drawPretzel(ctx, -36, -12, 0.95, "#a8743a");
  if (o.door != null) { // PROPOSED: the door (it slides open at the Mars dock)
    c3rr(ctx, 2, -16, 30, 58, 6); c3fs(ctx, "#c97f35", lw(3));
    if (o.door > 0) { c3rr(ctx, 2, -16, 30 * o.door, 58, 6); ctx.fillStyle = "#28303a"; ctx.fill(); c3rr(ctx, 2, -16, 30, 58, 6); ctx.lineWidth = lw(3); ctx.strokeStyle = C3_INK; ctx.stroke(); }
  }
  ctx.restore();
}

/* ---------- Zip's ship: where its door and ramp are, for any scale. (cx, cy) is the middle of the hull, k the scale, ramp the
   ramp's length (1 = the drawing's own 125 units), slant how far the foot of the ramp leans out to the left. Everything is in the picture's units. ---------- */
function c3ShipGeom(cx, cy, k, ramp, slant) {
  const rl = 125 * (ramp == null ? 1 : ramp) * k, sl = (slant || 0) * k;
  return {
    hull: { x0: cx - 75 * k, x1: cx + 84 * k, y0: cy - 50 * k, y1: cy + 50 * k },
    door: { x0: cx + 2 * k, x1: cx + 32 * k, y0: cy - 16 * k, y1: cy + 42 * k, mid: cx + 17 * k },
    rampTop: { x: cx + 18 * k, y: cy + 46 * k, half: 24 * k },
    rampFoot: { x: cx + 17 * k - sl, y: cy + 46 * k + rl, half: 35 * k },
  };
}
/* Zip's ship with its door open and its ramp down: the one ship in every Chapter 3 picture. */
function c3DrawShip(ctx, cx, cy, k, ramp, slant, t) { drawZipShip(ctx, cx, cy, k, { door: 1, ramp: ramp == null ? 1 : ramp, slant: slant || 0, t: t || 0 }); }
/* ---------- Zip's pretzel stand: a cream board with the shop's name and "Mars deliveries daily!", a red awning, two posts.
   st = { x, y, w, h } is the board; the posts run down to floorY. Returns the rectangle it covers (board and awning). ---------- */
const C3_STAND_WORDS = ["ZIP'S PRETZELS", "Mars deliveries daily!"];
function c3DrawStand(ctx, st, floorY) {
  c3rr(ctx, st.x, st.y, st.w, st.h, 8); c3fs(ctx, "#fff3d6", 3.5);
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.font = "900 17px " + C3_FONT; ctx.fillStyle = "#7a4a2a"; ctx.fillText(C3_STAND_WORDS[0], st.x + st.w / 2, st.y + 25);
  ctx.font = "800 14px " + C3_FONT; ctx.fillStyle = "#e5533d"; ctx.fillText(C3_STAND_WORDS[1], st.x + st.w / 2, st.y + 45);
  for (const px of [st.x + 12, st.x + st.w - 12]) { ctx.beginPath(); ctx.moveTo(px, st.y + st.h); ctx.lineTo(px, floorY); ctx.lineWidth = 3.5; ctx.strokeStyle = C3_INK; ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(st.x - 6, st.y + st.h); ctx.lineTo(st.x + st.w + 6, st.y + st.h); ctx.lineTo(st.x + st.w - 6, st.y + st.h + 20); ctx.lineTo(st.x + 6, st.y + st.h + 20); ctx.closePath(); c3fs(ctx, "#e5533d", 3);
  return { x: st.x - 6, y: st.y, w: st.w + 12, h: st.h + 20 };
}
/* ---------- the rover's look. One function says where the cone is; the page draws that cone and tests that cone. ---------- */
function c3ConeOf(r, half, len) { return { ox: r.x, oy: r.y - 40, a: r.f > 0 ? 0.15 : Math.PI - 0.15, half, len }; }
function c3InCone(c, x, y) {
  const dx = x - c.ox, dy = y - c.oy, d = Math.hypot(dx, dy);
  if (d > c.len) return false;
  let da = Math.atan2(dy, dx) - c.a;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  return Math.abs(da) <= c.half;
}
/** Does the cone touch a body box { x0, x1, y0, y1 }? The corners, the middle of each side and a grid across it are all tried. */
function c3ConeHitsBox(c, b) {
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 6; j++) if (c3InCone(c, b.x0 + ((b.x1 - b.x0) * i) / 4, b.y0 + ((b.y1 - b.y0) * j) / 6)) return true;
  return false;
}
/* ---------- body boxes (half width, height; feet at x, y), for "do two characters overlap?" ---------- */
const C3_BODY = { sq: { hw: 24, h: 76 }, mops: { hw: 30, h: 80 }, zip: { hw: 18, h: 90 }, rover: { hw: 34, h: 66 } };
function c3Body(who, x, y) { const b = C3_BODY[who]; return { x0: x - b.hw, x1: x + b.hw, y0: y - b.h, y1: y }; }
function c3Overlap(a, b) { return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1; }

/* ---------- where a speech bubble goes so it never covers something that must stay clear (the stand and its sign, say).
   (x, y) is where the page would put it, w and h its size (the name tag sits 24 above y), avoid a list of { x, y, w, h } in the
   same units as the bubble, view { W, H, minY }. It slides the bubble sideways, then lower, until nothing is covered. ---------- */
function c3Place(x, y, w, h, avoid, view, head) {
  const hit = (px, py) => avoid.some((r) => px < r.x + r.w && px + w > r.x && py - 26 < r.y + r.h && py + h > r.y);
  const fits = (px, py) => px >= 6 && px + w <= view.W - 6 && py >= (view.minY || 0) && py + h <= view.H;
  if (!hit(x, y)) return { x, y };
  const tries = [];
  for (const dx of [40, -40, 80, -80, 120, -120, 160, -160, 200, -200, 260, -260]) tries.push([Math.max(6, Math.min(view.W - 6 - w, x + dx)), y]);
  for (const r of avoid) tries.push([x, r.y - h - 8]); // (a long tail is better than a bubble over the thing)
  if (head) for (const dx of [0, 40, -40, 80, -80, 140, -140]) tries.push([Math.max(6, Math.min(view.W - 6 - w, x + dx)), head.y1 + 34]);
  for (const dy of [40, 80, 120, 180, 240]) for (const dx of [0, 60, -60, 140, -140]) tries.push([Math.max(6, Math.min(view.W - 6 - w, x + dx)), y + dy]);
  for (const [px, py] of tries) if (fits(px, py) && !hit(px, py)) return { x: px, y: py };
  return { x, y };
}
/* ===== PAD ONLY START (scripts/sync-ch3-art.mjs pastes from here down only into the pages that show Zip's pad) ===== */
/* Zip's landing pad on Phobos, one place for every scene that happens there: finding them, the drop, the song, the float, the
   rope rescue, boarding, and the room the story uses after a SKIP. The numbers are a 400 wide picture's; the ground is there
   from C3_PAD.floor down. */
const C3_PAD = {
  w: 400, floor: 300,
  mars: { x: 318, y: 62, r: 34 },
  stand: { x: 34, y: 96, w: 170, h: 54 },
  poster: { x: 77, y: 164, w: 84, h: 106 },          // pinned to the edge of the stand's awning, facing us
  ship: { cx: 312, cy: 200, k: 0.95, ramp: 1.485, slant: 56 },
  barrel: { x: 70, y: 560 },
  edge: { x: 20, word: "EDGE", wordY: 581 },
};
const C3_PAD_GEO = c3ShipGeom(C3_PAD.ship.cx, C3_PAD.ship.cy, C3_PAD.ship.k, C3_PAD.ship.ramp, C3_PAD.ship.slant);
/* One size each for Squatch, Mops and Zip on the pad: Squatch comes out at a tenth of a 390 by 844 phone's height. */
const C3_PAD_SIZE = { sq: 92, mops: 85, zip: 1.25 };
/* What each one covers, feet at (x, y), facing f (measured from the game's own drawings: Mops's head and horns reach past his
   middle one way, Zip's tail the other). For "do two of them overlap?" and for keeping bubbles off them. */
function c3PadBody(who, x, y, f) {
  const s = C3_PAD_SIZE[who], b = who === "sq" ? [0.35, 0.35, 0.89] : who === "mops" ? [0.51, 0.67, 1.03] : [44, 18, 74];
  const back = b[0] * s, front = b[1] * s;
  return { x0: x - (f < 0 ? front : back), x1: x + (f < 0 ? back : front), y0: y - b[2] * s, y1: y };
}
/* The pad with nobody on it. V = { W, H, ox, oy, k }: the screen, where the picture's (0, 0) goes, and its scale. o.door (0 shut,
   1 open), o.ramp (1 down, 0 folded away), o.sunset (0 to 1), o.t the clock. Fills the whole screen, whatever its shape. */
function c3DrawPad(ctx, V, o) {
  o = o || {};
  const sx = (x) => V.ox + x * V.k, sy = (y) => V.oy + y * V.k, fy = sy(C3_PAD.floor), st = C3_PAD.stand, sh = C3_PAD.ship;
  ctx.fillStyle = "#151a2c"; ctx.fillRect(0, 0, V.W, fy + 1);
  for (let i = 0; i < 150; i++) { // stars, fixed to the place and not to the screen
    const h = Math.sin(i * 12.9898 + 4.1) * 43758.5453, h2 = Math.sin(i * 78.233 + 1.7) * 24634.6345;
    const x = sx(-560 + (h - Math.floor(h)) * 1520), y = sy(-330 + (h2 - Math.floor(h2)) * 610);
    if (x > -3 && x < V.W + 3 && y > -3 && y < fy - 6) { c3ell(ctx, x, y, 1.4, 1.4); ctx.fillStyle = "#ffffff"; ctx.fill(); }
  }
  if (o.sunset > 0) {
    const g = ctx.createLinearGradient(0, sy(-120), 0, fy);
    g.addColorStop(0, "rgba(74,44,92,0)"); g.addColorStop(0.55, "rgba(140,62,92,.55)"); g.addColorStop(1, "rgba(240,138,82,.95)");
    ctx.save(); ctx.globalAlpha = Math.min(1, o.sunset); ctx.fillStyle = g; ctx.fillRect(0, 0, V.W, fy);
    c3ell(ctx, sx(224), fy, 30 * V.k, 30 * V.k); ctx.fillStyle = "#f6b27a"; ctx.fill(); // the sun going down behind the moon's edge
    ctx.restore();
  }
  ctx.fillStyle = "#8a8378"; ctx.fillRect(0, fy, V.W, V.H - fy + 1);
  ctx.save(); ctx.translate(V.ox, V.oy); ctx.scale(V.k, V.k);
  drawBandedPlanet(ctx, "mars", C3_PAD.mars.x, C3_PAD.mars.y, C3_PAD.mars.r, 3);
  const xl = (0 - V.ox) / V.k - 6, xr = (V.W - V.ox) / V.k + 6;
  ctx.beginPath(); ctx.moveTo(xl, C3_PAD.floor); ctx.lineTo(xr, C3_PAD.floor); ctx.lineWidth = 4; ctx.strokeStyle = C3_INK; ctx.stroke();
  for (let i = -8; i < 16; i++) { c3ell(ctx, 40 + i * 58, 340 + ((((i * 53) % 190) + 190) % 190), 18, 5); ctx.fillStyle = "#766f65"; ctx.fill(); }
  const ex = C3_PAD.edge.x;
  ctx.beginPath(); ctx.moveTo(ex, C3_PAD.floor); ctx.lineTo(ex, (V.H - V.oy) / V.k + 6); ctx.lineWidth = 5; ctx.strokeStyle = "#59657d"; ctx.stroke();
  ctx.font = "900 15px " + C3_FONT; ctx.fillStyle = "#ffffff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(C3_PAD.edge.word, ex + 8, C3_PAD.edge.wordY);
  c3DrawStand(ctx, st, C3_PAD.floor);
  c3DrawPosterSmall(ctx, C3_PAD.poster);
  drawZipShip(ctx, sh.cx, sh.cy, sh.k, { door: o.door == null ? 1 : o.door, ramp: sh.ramp * (o.ramp == null ? 1 : o.ramp), slant: sh.slant * (o.ramp == null ? 1 : o.ramp), t: o.t || 0 });
  ctx.restore();
}
/* The pretzel barrel (the old pad's, 80 wide), its foot at (x, y). */
function c3DrawBarrel(ctx, x, y, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  c3ell(ctx, 0, -2, 40, 10); c3fs(ctx, "#7a4a2a", 3);
  c3rr(ctx, -40, -92, 80, 90, 14); c3fs(ctx, "#c98a4b", 3.5);
  for (const b of [-70, -26]) { ctx.beginPath(); ctx.moveTo(-40, b); ctx.lineTo(40, b); ctx.lineWidth = 4; ctx.strokeStyle = "#7a4a2a"; ctx.stroke(); }
  c3ell(ctx, 0, -92, 40, 10); c3fs(ctx, "#e8b06a", 3);
  ctx.font = "900 14px " + C3_FONT; ctx.fillStyle = "#7a4a2a"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("PRETZELS", 0, -48);
  ctx.restore();
}
/* The MISSING poster. The same drawing and the same words as Chapter 4's (pieces/ch4-stand.html: stFace, its small poster, and
   the close-up in drawPanel). Change one, change both. {family} is the snack's family name, filled in by the page. */
const C3_POSTER_WORDS = ["MISSING", "our baby HARRY", "Lost in a", "Mars Cakes crate.", "Please bring him home.", "— {family}, Crater Row"];
function c3PosterFace(ctx, x, y, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.beginPath();
  for (let T = 0; T <= 12; T++) { const R = (T / 12) * Math.PI * 2, px = Math.cos(R) * 40, py = Math.sin(R) * 34; if (T === 0) { ctx.moveTo(px, py); continue; } const M = ((T - 0.5) / 12) * Math.PI * 2; ctx.quadraticCurveTo(Math.cos(M) * 46, Math.sin(M) * 40, px, py); }
  ctx.closePath(); c3fs(ctx, "#8b4a1c", 3);
  c3ell(ctx, 0, -4, 20, 16); c3fs(ctx, "#f4c39a", 2);
  ctx.fillStyle = C3_INK; ctx.beginPath(); ctx.arc(-7, -8, 3, 0, 7); ctx.arc(7, -8, 3, 0, 7); ctx.fill();
  ctx.restore();
}
function c3DrawPosterSmall(ctx, p) {
  c3rr(ctx, p.x, p.y, p.w, p.h, 3); c3fs(ctx, "#ffffff", 3);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "900 15px " + C3_FONT; ctx.fillStyle = "#e5533d"; ctx.fillText("MISSING", p.x + p.w / 2, p.y + 16);
  c3PosterFace(ctx, p.x + p.w / 2, p.y + 56, 0.48);
  ctx.font = "900 14px " + C3_FONT; ctx.fillStyle = C3_INK; ctx.fillText("HARRY", p.x + p.w / 2, p.y + p.h - 14);
}
/* The close-up, its middle at (cx, cy), scaled by k (it is 440 by 500). */
function c3DrawPosterBig(ctx, cx, cy, k, family) {
  const P = C3_POSTER_WORDS.map((s) => s.replace("{family}", family));
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.rotate(-0.02); ctx.textAlign = "center"; ctx.textBaseline = "middle";
  c3rr(ctx, -220, -250, 440, 500, 6); c3fs(ctx, "#ffffff", 5);
  ctx.font = "900 52px " + C3_FONT; ctx.fillStyle = "#e5533d"; ctx.fillText(P[0], 0, -200);
  ctx.font = "900 28px " + C3_FONT; ctx.fillStyle = C3_INK; ctx.fillText(P[1], 0, -146);
  c3rr(ctx, -90, -120, 180, 150, 8); c3fs(ctx, "#fff3d6", 3);
  c3PosterFace(ctx, 0, -44, 1);
  ctx.font = "800 26px " + C3_FONT; ctx.fillStyle = C3_INK; ctx.fillText(P[2], 0, 70);
  ctx.font = "900 30px " + C3_FONT; ctx.fillStyle = "#3478f6"; ctx.fillText(P[3], 0, 108);
  ctx.font = "700 22px " + C3_FONT; ctx.fillStyle = "#59657d"; ctx.fillText(P[4], 0, 160);
  ctx.font = "700 18px " + C3_FONT; ctx.fillText(P[5], 0, 200);
  ctx.restore();
}
