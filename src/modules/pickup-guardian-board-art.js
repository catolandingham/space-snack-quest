/**
 * Pickup day, the Guardian board (Brian, 2026-12-08, Snack Quest Chat): the drawings for pickup-guardian-board.js. Nothing here
 * is a new drawing of a thing: Mops reared up is his own drawing (the engine's drawMopsOn) cut into pieces and turned; the
 * board, its notes and the cork behind them are cut from the locked vent room picture v2; Squatch's eyes at the grate are
 * the escape night's eyes (escape-art.js drawVentRoom before 2026-11-28, commit 1bef4f2f), the grate's slats cut from the
 * picture over them. The only new marks are the impact marks, short ink strokes, which Brian allowed ("make sure it looks
 * like he's actually headbutting things"). No yellow anywhere.
 *   gbMopsPose(ctx, engine, opts)     Mops posed from his own pieces (rear-up, knees, neck, beard sway); returns where things are
 *   gbHeadPixelsIn(engine, opts, box) tests: how many of his drawn head's pixels fall inside `box` (game positions)
 *   gbDrawBoard(ctx, pic, b)          the IDEAS FOR GUARDIANS board, cut from the locked picture, at b = { cx, cy, rot, gone }
 *   gbDrawNote(ctx, pic, i, p)        one of its notes, knocked off, at p = { x, y, rot }
 *   gbImpact(ctx, x, y, age, dir)     the impact marks at a hit
 *   gbGrateEyes(ctx, pic, t)          Squatch's eyes in the dark behind the grate, the slats over them
 */
import { VENT_ROOM } from "./escape-place.js";
import { GANITOR_TAG } from "./ganitor.js";

const INK = "#1e2430";
// The locked pictures are 1280 x 830; the game paints them at 960 x 640.
const PX = 1280 / 960,
  PY = 830 / 640;
// The board's box in the picture (tools/vent-room-v3-picture.mjs VENT_V3.board: v3 is v2 with this box filled with wall), and
// in game positions. Its notes (escape-art.js ideasBoard at VENT_ROOM.board: 4 across, 2 down), in game positions.
export const GB_BOARD = Object.freeze({ px0: 270, py0: 56, px1: 702, py1: 334 });
const BX0 = GB_BOARD.px0 / PX,
  BY0 = GB_BOARD.py0 / PY,
  BW = (GB_BOARD.px1 - GB_BOARD.px0) / PX,
  BH = (GB_BOARD.py1 - GB_BOARD.py0) / PY;
/** The board's box on the wall, in game positions. */
export const GB_BOARD_BOX = Object.freeze({ x0: BX0, y0: BY0, x1: BX0 + BW, y1: BY0 + BH });
/** Its middle on the wall. */
export const GB_BOARD_MID = Object.freeze({ x: BX0 + BW / 2, y: BY0 + BH / 2 });
const NOTE = (() => {
  const b = VENT_ROOM.board,
    size = 22,
    w = (b.x1 - b.x0 - 30) / 4,
    h = (b.y1 - b.y0 - size * 2.6) / 2.2;
  return Array.from({ length: 8 }, (_, i) => {
    const x = b.x0 + 15 + (i % 4) * w + 4,
      y = b.y0 + size * 1.9 + Math.floor(i / 4) * ((b.y1 - b.y0 - size * 2) / 2.1);
    return Object.freeze({ x0: x - 1.5, y0: y - 1.5, x1: x + w - 10 + 1.5, y1: y + h + 1.5 });
  });
})();
/** The board's notes on the wall (game positions), 0 to 3 the top row, 4 to 7 the bottom row. */
export const GB_NOTES = Object.freeze(NOTE);
const CORK = "#c9a36b"; // the board's own cork (escape-art.js ideasBoard)

// ---------- Mops, from his own drawing ----------
// His pieces are his drawing at the room's size times Q (sharper when turned), cut into head, beard, body and four legs; the
// raised front legs are cut again at the knee. Units are his drawing's (his feet at 0, 0, facing right).
const Q = 2.5;
const X0 = -34,
  Y0 = -60,
  UW = 80,
  UH = 72;
const LEGS = [-12, -6, 6, 12];
const HIP = [-9, -9],
  NECK = [12.5, -24],
  CHIN = [18.5, -23.5];
const deg = Math.PI / 180;
let parts = null;

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
// His drawing at `U` game pixels a unit, its name tag as the room draws it at `room`: the engine writes GANITOR only once the tag is
// big enough to read, so at the room's size it is the plain patch. The sharper copy gets the room's own tag, scaled up over its
// tag (inside the tag's edge), so it never shows a word the room does not.
function render(engine, U, room, opts) {
  const draw = (u) => {
    const c = canvas(Math.ceil(UW * u), Math.ceil(UH * u));
    engine.drawMopsOn(c.getContext("2d", { willReadFrequently: true }), -X0 * u, -Y0 * u, u, { f: 1, walk: 0, mop: false, ...opts });
    return c;
  };
  const c = draw(U),
    lo = draw(room),
    g = c.getContext("2d"),
    T = GANITOR_TAG,
    in_ = 0.2;
  g.save();
  g.beginPath();
  g.roundRect((T.x0 + in_ - X0) * U, (T.y0 + in_ - Y0) * U, (T.w - 2 * in_) * U, (T.h - 2 * in_) * U, 0.7 * U);
  g.clip();
  g.imageSmoothingQuality = "high";
  g.drawImage(lo, (T.x0 - X0) * room, (T.y0 - Y0) * room, T.w * room, T.h * room, (T.x0 - X0) * U, (T.y0 - Y0) * U, T.w * U, T.h * U);
  g.restore();
  return c;
}
function buildBoardArt(engine, room) {
  const U = room * Q,
    W = Math.ceil(UW * U),
    H = Math.ceil(UH * U),
    ox = -X0 * U,
    oy = -Y0 * U;
  const get = (c) => c.getContext("2d").getImageData(0, 0, W, H);
  const a = get(render(engine, U, room, { noBeard: true })),
    ahd = get(render(engine, U, room, { noBeard: true, headDrop: 300 })),
    b = get(render(engine, U, room, {}));
  const blank = () => new ImageData(W, H);
  const od = { body: blank(), head: blank(), beard: blank(), legs: LEGS.map(blank), knee: [null, null, blank(), blank()], shin: [null, null, blank(), blank()], joint: [null, null, blank(), blank()] };
  const copy = (dst, src, j) => {
    for (let q = 0; q < 4; q++) dst.data[j + q] = src.data[j + q];
  };
  const diff = (p, q, j) => Math.abs(p.data[j] - q.data[j]) + Math.abs(p.data[j + 1] - q.data[j + 1]) + Math.abs(p.data[j + 2] - q.data[j + 2]) + Math.abs(p.data[j + 3] - q.data[j + 3]);
  const tops = LEGS.map((cx) => [cx, -17 + 10.3 * Math.sqrt(Math.max(0, 1 - (cx / 18.3) ** 2)) - 0.6]);
  const knees = tops.map(([, ty]) => (ty + 0.9) / 2);
  for (let py = 0; py < H; py++)
    for (let px = 0; px < W; px++) {
      const j = (py * W + px) * 4,
        u = (px - ox) / U,
        v = (py - oy) / U;
      // the head: what the head drawing changes (moved far below and off the picture, the body under it shows)
      if (v < -14 && diff(a, ahd, j) > 10) copy(od.head, a, j);
      // the beard: what the beard adds
      if (diff(b, a, j) > 10 && v > -23.5) copy(od.beard, b, j);
      const al = ahd.data[j + 3];
      if (!al) continue;
      if (v > -5 && al < 90) continue; // his own floor shadow: left out (the pose draws its own, the engine's ellipse)
      const outside = (u / 18.3) ** 2 + ((v + 17) / 10.3) ** 2 > 1;
      const leg = u >= -15.8 && u < -9 ? 0 : u >= -9 && u <= -2.2 ? 1 : u >= 2.2 && u < 9 ? 2 : u >= 9 && u <= 15.8 ? 3 : -1;
      if (outside && v > -13 && leg >= 0) {
        copy(od.legs[leg], ahd, j);
        // the front legs again, in two: above the knee (with a little overlap) and below it
        // (and a thin band across the knee, stamped round it at every angle between the two, so the bend is a round joint)
        if (leg >= 2) (v <= knees[leg] + 0.25 && copy(od.knee[leg], ahd, j), v >= knees[leg] - 0.25 && copy(od.shin[leg], ahd, j), Math.abs(v - knees[leg]) <= 0.45 && copy(od.joint[leg], ahd, j));
      } else copy(od.body, ahd, j);
    }
  const toC = (d) => {
    if (!d) return null;
    const c = canvas(W, H);
    c.getContext("2d").putImageData(d, 0, 0);
    return c;
  };
  // the head's lower part round the neck (his own fur under the chin and behind the cheek), stamped between the body and the
  // turned head so the head never floats off his chest
  const nk = blank();
  for (let py = 0; py < H; py++)
    for (let px = 0; px < W; px++) {
      const j = (py * W + px) * 4,
        u = (px - ox) / U,
        v = (py - oy) / U;
      v > -26.5 && u < 18 && copy(nk, od.head, j);
    }
  return { room, U, W, H, body: toC(od.body), head: toC(od.head), beard: toC(od.beard), neck: toC(nk), legs: od.legs.map(toC), knee: od.knee.map(toC), shin: od.shin.map(toC), joint: od.joint.map(toC), tops, knees };
}
/** His pieces for the room scale `room` (made once). Null where the page cannot make them (no canvas). */
export function gbParts(engine, room) {
  if (typeof document === "undefined" || !engine || !engine.drawMopsOn) return null;
  if (parts && Math.abs(parts.room - room) < 1e-6) return parts;
  try {
    parts = buildBoardArt(engine, room);
  } catch (err) {
    parts = null;
  }
  return parts;
}
// (DOMMatrix turns in degrees)
const rotAbout = (m, [px, py], a) => m.translate(px, py).rotate(a).translate(-px, -py);
/**
 * The pose's matrices, in his units (feet at 0, 0, facing right; y down). tilt: body back on his hind legs (deg). cock: head
 * turned back, nose up (deg; negative: head forward and down). front: [far, near] front legs swung forward from hanging (deg).
 * knee: [far, near] the shins bent back at the knee (deg). beard: the beard's swing (deg, + forward). lift: his hind hooves off
 * the floor (units).
 */
function poseMatrices(P, { tilt = 0, cock = 0, front = [0, 0], knee = [0, 0], beard = 0, lift = 0 }) {
  const body = rotAbout(new DOMMatrix(), HIP, -tilt);
  const head = rotAbout(body.multiply(new DOMMatrix()), NECK, -cock);
  // the beard hangs from his chin: it keeps most of its hang whatever the body does, swinging a little
  const beardM = rotAbout(head.multiply(new DOMMatrix()), CHIN, (tilt + cock) * 0.85 + beard);
  const tops = P.tops.map(([cx, cy]) => body.transformPoint(new DOMPoint(cx, cy)));
  const len = P.tops.map(([, cy]) => -cy + 0.9);
  // the back legs stand straight down (the tilt undone); the higher one sets the floor, the other is raised to it
  const hi = tops[0].y + len[0] < tops[1].y + len[1] ? 0 : 1,
    lo = 1 - hi;
  const floor = -(tops[hi].y + len[hi]) - lift;
  const shiftLo = -(tops[hi].y + len[hi]) + (tops[lo].y + len[lo]);
  const legM = (i) => {
    const base = rotAbout(body.multiply(new DOMMatrix()), P.tops[i], i < 2 ? tilt : -front[i - 2]);
    return i === lo ? new DOMMatrix().translate(0, -shiftLo).multiply(base) : base;
  };
  const shinM = (i) => rotAbout(legM(i).multiply(new DOMMatrix()), [P.tops[i][0], P.knees[i]], knee[i - 2]);
  return { body, head, beardM, legM, shinM, floor };
}
/**
 * Mops posed from his own pieces, his hind hooves on the floor at (x, y), `k` game pixels a unit, facing `f`. Returns where
 * his head and front hooves are (game positions) and the pose. False where the pieces cannot be made (the caller draws him
 * the plain way).
 */
export function gbMopsPose(ctx, engine, { x, y, k, f = 1, tilt = 0, cock = 0, front = [0, 0], knee = [0, 0], beard = 0, lift = 0, only = "" }) {
  const P = gbParts(engine, k);
  if (!P) return false;
  const M = poseMatrices(P, { tilt, cock, front, knee, beard, lift });
  const piece = (c) => c && ctx.drawImage(c, X0, Y0, P.W / P.U, P.H / P.U);
  const at = (m, c) => {
    if (!c) return;
    ctx.save();
    ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    piece(c);
    ctx.restore();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * f, k);
  // his floor shadow (the engine's: an ellipse in ink at low alpha), smaller as he rears
  if (!only) {
    ctx.beginPath();
    ctx.ellipse(-4, 1, 22 - tilt * 0.12, 3.5, 0, 0, 7);
    ctx.fillStyle = "rgba(30,36,48,.15)";
    ctx.fill();
  }
  ctx.translate(0, M.floor);
  const bent = (i) => front[i - 2] > 20;
  const leg = (i) => {
    if (!bent(i)) return at(M.legM(i), P.legs[i]);
    at(M.shinM(i), P.shin[i]);
    const n = Math.max(1, Math.ceil(Math.abs(knee[i - 2]) / 3));
    for (let s = 0; s <= n; s++) at(rotAbout(M.legM(i).multiply(new DOMMatrix()), [P.tops[i][0], P.knees[i]], (knee[i - 2] * s) / n), P.joint[i]);
    at(M.legM(i), P.knee[i]);
  };
  if (only === "head") at(M.head, P.head);
  else {
    // the engine's order: legs, body (tail, body, shirt, tag), beard, ears and head; a raised near front leg comes out in front
    // of his beard and chest
    const nearOver = bent(3);
    [0, 1, 2].concat(nearOver ? [] : [3]).forEach(leg);
    at(M.body, P.body);
    // the neck: his own fur under the chin, stamped from the body's angle to the head's, so the turned head stays on his chest
    const steps = Math.max(1, Math.ceil(Math.abs(cock) / 4));
    for (let s = 0; s <= steps; s++) at(rotAbout(M.body.multiply(new DOMMatrix()), NECK, (-cock * s) / steps), P.neck);
    at(M.beardM, P.beard);
    nearOver && leg(3);
    at(M.head, P.head);
  }
  ctx.restore();
  // where things are, in game positions
  const W = (m, ux, uy) => {
    const p = m.transformPoint(new DOMPoint(ux, uy));
    return { x: x + f * k * p.x, y: y + k * (p.y + M.floor) };
  };
  const hoof = (i) => (bent(i) ? W(M.shinM(i), P.tops[i][0], 0.4) : W(M.legM(i), P.tops[i][0], 0.4));
  return { head: W(M.head, 17, -31), poll: W(M.head, 16, -38), horn: W(M.head, 24, -44), hooves: [hoof(2), hoof(3)], tilt, cock };
}
/** Tests: how many of his drawn head's pixels (the head piece alone, drawn as the pose draws it) fall inside `box`. */
export function gbHeadPixelsIn(engine, opts, box) {
  const c = canvas(960, 640),
    g = c.getContext("2d", { willReadFrequently: true });
  if (!gbMopsPose(g, engine, { ...opts, only: "head" })) return -1;
  const x0 = Math.max(0, Math.floor(box.x0)),
    y0 = Math.max(0, Math.floor(box.y0)),
    w = Math.max(1, Math.ceil(box.x1) - x0),
    h = Math.max(1, Math.ceil(box.y1) - y0);
  const d = g.getImageData(x0, y0, w, h).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 4) d[i] > 128 && n++;
  return n;
}

// ---------- the board ----------
/**
 * The IDEAS FOR GUARDIANS board, cut from the locked picture (v2: the board is in it), its middle at (cx, cy), turned `rot`
 * radians. `gone`: the notes the hooves knocked off (their places show the board's cork).
 */
export function gbDrawBoard(ctx, pic, { cx, cy, rot = 0, gone = [] }) {
  if (!pic || !pic.complete || !pic.naturalWidth) return false;
  const kx = pic.naturalWidth / 1280,
    ky = pic.naturalHeight / 830;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.translate(-BW / 2, -BH / 2);
  // (only the board: its rounded edge, ink line included; the wall round it stays behind)
  const b = VENT_ROOM.board;
  ctx.beginPath();
  ctx.roundRect(b.x0 - 2.6 - BX0, b.y0 - 2.6 - BY0, b.x1 - b.x0 + 5.2, b.y1 - b.y0 + 5.2, 8.5);
  ctx.clip();
  ctx.drawImage(pic, GB_BOARD.px0 * kx, GB_BOARD.py0 * ky, (GB_BOARD.px1 - GB_BOARD.px0) * kx, (GB_BOARD.py1 - GB_BOARD.py0) * ky, 0, 0, BW, BH);
  ctx.fillStyle = CORK;
  for (const i of gone) {
    const n = GB_NOTES[i];
    ctx.fillRect(n.x0 - BX0, n.y0 - BY0, n.x1 - n.x0, n.y1 - n.y0);
  }
  ctx.restore();
  return true;
}
/** Note `i`, cut from the locked picture, its middle at (x, y), turned `rot`. */
export function gbDrawNote(ctx, pic, i, { x, y, rot = 0, squash = 1 }) {
  if (!pic || !pic.complete || !pic.naturalWidth) return false;
  const n = GB_NOTES[i],
    kx = pic.naturalWidth / 1280,
    ky = pic.naturalHeight / 830,
    w = n.x1 - n.x0,
    h = n.y1 - n.y0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, squash);
  ctx.drawImage(pic, n.x0 * PX * kx, n.y0 * PY * ky, w * PX * kx, h * PY * ky, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}
/** The board's four corners where it is drawn at { cx, cy, rot } (game positions). */
export function gbBoardCorners({ cx, cy, rot = 0 }) {
  const c = Math.cos(rot),
    s = Math.sin(rot);
  return [
    [-BW / 2, -BH / 2],
    [BW / 2, -BH / 2],
    [BW / 2, BH / 2],
    [-BW / 2, BH / 2],
  ].map(([u, v]) => ({ x: cx + u * c - v * s, y: cy + u * s + v * c }));
}

// ---------- the hit ----------
/** Impact marks at (x, y): short ink strokes bursting out from the hit, `age` seconds after it, for `GB_MARK_FOR` seconds. */
export const GB_MARK_FOR = 0.35;
export function gbImpact(ctx, x, y, age, dir = 1, size = 1) {
  if (age < 0 || age > GB_MARK_FOR) return false;
  const u = age / GB_MARK_FOR,
    r0 = (10 + 14 * u) * size,
    r1 = r0 + (16 - 8 * u) * size;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";
  ctx.lineWidth = 4 * size * (1 - 0.5 * u);
  ctx.globalAlpha = 1 - u * u;
  // (a fan of strokes away from his head: up and to the side he faces, none back into him)
  for (const a of [-150, -120, -90, -60, -30, 0]) {
    const t = (dir === 1 ? a : -180 - a) * deg;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(t) * r0, y + Math.sin(t) * r0);
    ctx.lineTo(x + Math.cos(t) * r1, y + Math.sin(t) * r1);
    ctx.stroke();
  }
  ctx.restore();
  return true;
}

// ---------- Squatch's eyes at the grate ----------
// (escape-art.js drawVentRoom before 2026-11-28: two white ovals with ink pupils between the slats; the grate's slats are the
// picture's own, cut from it and painted back over the eyes)
const SLATS = (() => {
  const g = VENT_ROOM.grille,
    out = [];
  for (let y = g.y0 + 14; y < g.y1 - 8; y += 34) out.push(Object.freeze({ x0: g.x0 + 6, y0: y - 1, x1: g.x1 - 6, y1: y + 13 }));
  return Object.freeze(out);
})();
/** Squatch's eyes in the dark behind the grate (at VENT_ROOM.eyes), the slats over them; `look` moves his pupils (-1 to 1). */
export function gbGrateEyes(ctx, pic, look = 0) {
  const E = VENT_ROOM.eyes;
  ctx.save();
  ctx.lineJoin = "round";
  for (const d of [-14, 14]) {
    ctx.beginPath();
    ctx.ellipse(E.x + d, E.y, 9, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(E.x + d + 2 + 3 * look, E.y + 2, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  }
  ctx.restore();
  if (pic && pic.complete && pic.naturalWidth) {
    const kx = pic.naturalWidth / 960,
      ky = pic.naturalHeight / 640;
    for (const s of SLATS) if (s.y1 > E.y - 14 && s.y0 < E.y + 14) ctx.drawImage(pic, s.x0 * kx, s.y0 * ky, (s.x1 - s.x0) * kx, (s.y1 - s.y0) * ky, s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0);
  }
  return { x: E.x, y: E.y };
}
