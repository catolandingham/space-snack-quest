/**
 * Chapter 4's shared drawings: one drawing per thing, used by every Chapter 4 page and by the old rooms (ch4-rooms.js).
 * The pages are plain html, so they cannot import this; piece-host.js hands it to them as `window.CH4_ART` with the cast.
 *   crate   his crate from Chapter 1 (pickup-art.js drawPkCrate, with its worn family stamp) on the cart's two wheels
 *   can     the dock's trash can, shut, peeked out of, or empty with its lid beside it
 *   stand   the family's stand: wall, roof with the family name, the door, the MISSING poster and the MENU board
 *   face    the poster's face
 *   ship    Zip's ship (Chapter 3's, ch3-art-shared.js) with its name on it
 *   tower   the dock's searchlight tower (its lamp follows the light), and `gate`, the gate in the wall with its sign
 *   gbox    the Guardian Box (Chapter 1's, home-morning-art.js)
 *   cake    the family's cake (ch4-cake.js)
 *   head, body   where someone's head and body are, for a piece's `size` number
 *   bubble  puts a speech bubble straight above its speaker's head, off every face, with a short tail
 */
import { drawPkCrate } from "./pickup-art.js";
import { PK_CRATE } from "./pickup-place.js";
import { drawGuardianBox } from "./home-morning-art.js";
import { c3DrawShip } from "./ch3-art-shared.js";
import { drawMarsCake } from "./ch4-cake.js";
import { FAMILY } from "./snack-name.js";

const C4_INK = "#1e2430";
const C4_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
const C4_WHEEL = 11; // the cart's wheels, in crate units

function c4Rect(ctx, x, y, w, h, r, fill, lw) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
  c4Paint(ctx, fill, lw);
}
function c4Paint(ctx, fill, lw) {
  if (fill) ((ctx.fillStyle = fill), ctx.fill());
  if (lw) ((ctx.lineWidth = lw), (ctx.strokeStyle = C4_INK), (ctx.lineJoin = "round"), (ctx.lineCap = "round"), ctx.stroke());
}
function c4Ell(ctx, x, y, rx, ry, fill, lw) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c4Paint(ctx, fill, lw);
}
function c4Words(ctx, text, x, y, px, col) {
  ctx.font = `900 ${px}px ${C4_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = col;
  ctx.fillText(text, x, y);
}

/**
 * His crate on the cart's two wheels, the wheels standing on `ground`. `spin` (seconds) turns the wheels while it is
 * wheeled, -1 for still. Returns the crate's own box (without pallet and wheels) and where his eyes are in it.
 */
export function drawCh4Crate(ctx, cx, ground, k, { eyes = false, spin = -1 } = {}) {
  const r = C4_WHEEL * k,
    bottom = ground - r * 1.35;
  const b = drawPkCrate(ctx, cx, bottom, k, { eyes });
  ctx.save();
  for (const wx of [-48 * k, 48 * k]) {
    c4Ell(ctx, cx + wx, ground - r, r, r, "#59657d", Math.max(1.5, 3 * k));
    c4Ell(ctx, cx + wx, ground - r, r * 0.3, r * 0.3, "#dfe4ea", 0);
    if (spin < 0) continue;
    ctx.beginPath();
    ctx.moveTo(cx + wx, ground - r);
    ctx.lineTo(cx + wx + Math.cos(spin * 9) * r * 0.8, ground - r + Math.sin(spin * 9) * r * 0.8);
    c4Paint(ctx, "", 2 * k);
  }
  ctx.restore();
  const y1 = bottom - PK_CRATE.pallet * k;
  return { x0: b.x0, y0: b.y0, x1: b.x1, y1, ground, eyes: { x: cx, y: b.y0 + (y1 - b.y0) * 0.18 } };
}

/** The trash can (72 wide, about 103 tall at k 1), its foot at (x, y). lidUp 0 to 1 lifts the lid; `open`: empty, its lid leaning beside it. */
export function drawCh4Can(ctx, x, y, k, { lidUp = 0, inside = false, rock = 0, open = false } = {}) {
  ctx.save();
  ctx.translate(x + Math.sin(rock * 40) * rock * 2.2 * k, y);
  ctx.scale(k, k);
  c4Ell(ctx, 0, 4, 38, 9, "rgba(20,14,24,.3)", 0);
  if (inside) c4Rect(ctx, -34, -96, 68, 14, 5, "#1a1420", 0); // the dark inside, under a lifted lid
  c4Rect(ctx, -36, -84, 72, 84, 8, "#7d8a99", 3.5);
  ctx.beginPath();
  for (const yy of [-56, -28]) (ctx.moveTo(-36, yy), ctx.lineTo(36, yy));
  ((ctx.lineWidth = 3), (ctx.strokeStyle = "#59657d"), ctx.stroke());
  if (open) c4Ell(ctx, 0, -84, 36, 8, "#1a1420", 3.5);
  ctx.translate(open ? 60 : 18 * lidUp, open ? -38 : -96 - 22 * lidUp);
  ctx.rotate(open ? 1.25 : -0.5 * lidUp);
  c4Rect(ctx, -42, -7, 84, 14, 6, "#9aa6b4", 3);
  ctx.restore();
}

/** The MISSING poster's face: a fur blob with a pale face and two dots. */
export function drawCh4Face(ctx, x, y, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2,
      px = Math.cos(a) * 40,
      py = Math.sin(a) * 34,
      m = ((i - 0.5) / 12) * Math.PI * 2;
    i === 0 ? ctx.moveTo(px, py) : ctx.quadraticCurveTo(Math.cos(m) * 46, Math.sin(m) * 40, px, py);
  }
  ctx.closePath();
  c4Paint(ctx, "#8b4a1c", 3);
  c4Ell(ctx, 0, -4, 20, 16, "#f4c39a", 2);
  for (const ex of [-7, 7]) c4Ell(ctx, ex, -8, 3, 3, C4_INK, 0);
  ctx.restore();
}

/** The stand's parts, from its middle on the ground (x 0, y 0), at k 1. The door is taller than Dad at Chapter 4's sizes. */
export const CH4_STAND = Object.freeze({
  wall: Object.freeze({ x: -176, y: -200, w: 352, h: 200 }),
  roof: Object.freeze({ x: -190, y: -252, w: 380, h: 54 }),
  door: Object.freeze({ x: -54, y: -152, w: 108, h: 152 }),
  poster: Object.freeze({ x: -166, y: -190, w: 96, h: 112 }),
  menu: Object.freeze({ x: 70, y: -184, w: 96, h: 104 }),
});

/** The family's stand. door 0 shut to 1 open; rattle: how far it shakes; poster false once he is found. */
export function drawCh4Stand(ctx, cx, ground, k, { door = 0, rattle = 0, poster = true } = {}) {
  const { wall: w, roof: r, door: d, poster: p, menu: m } = CH4_STAND;
  ctx.save();
  ctx.translate(cx, ground);
  ctx.scale(k, k);
  c4Rect(ctx, w.x, w.y, w.w, w.h, 8, "#fff3d6", 5);
  ctx.beginPath();
  ctx.moveTo(r.x, r.y + r.h);
  ctx.lineTo(r.x + r.w, r.y + r.h);
  ctx.lineTo(r.x + r.w - 24, r.y);
  ctx.lineTo(r.x + 24, r.y);
  ctx.closePath();
  c4Paint(ctx, "#e5533d", 4);
  c4Words(ctx, FAMILY.NAME, 16, r.y + r.h / 2 + 1, 25, "#ffffff");
  drawMarsCake(ctx, -122, r.y + 21, 15, true);
  c4Rect(ctx, d.x, d.y, d.w, d.h, 6, "#3a2418", 4); // dark inside
  if (door < 1) {
    const dw = d.w * (1 - door * 0.85);
    c4Rect(ctx, d.x + rattle, d.y, dw, d.h, 6, "#8b4a1c", 4);
    c4Ell(ctx, d.x + rattle + dw - 16, d.y + 84, 6, 6, "#e8c38f", 2);
  }
  if (poster) {
    c4Rect(ctx, p.x, p.y, p.w, p.h, 4, "#ffffff", 3);
    c4Words(ctx, "MISSING", p.x + p.w / 2, p.y + 17, 18, "#e5533d");
    drawCh4Face(ctx, p.x + p.w / 2, p.y + 58, 0.6);
    c4Words(ctx, "HARRY", p.x + p.w / 2, p.y + p.h - 13, 16, C4_INK);
  }
  c4Rect(ctx, m.x, m.y, m.w, m.h, 6, "#3b414a", 3);
  c4Words(ctx, "MENU", m.x + m.w / 2, m.y + 20, 17, "#ffffff");
  drawMarsCake(ctx, m.x + m.w / 2, m.y + 54, 27, false);
  ctx.restore();
}

/** Zip's ship, its door open and its ramp down (ramp 1 is 125 k long), with ZIP over the door. (cx, cy) is the middle of the hull. */
export function drawCh4Ship(ctx, cx, cy, k, { ramp = 1, slant = 0 } = {}) {
  c3DrawShip(ctx, cx, cy, k, ramp, slant, 0);
  c4Words(ctx, "ZIP", cx + 14 * k, cy - 32 * k, 18 * k, "#7a4a2a");
}

/** A searchlight tower, its foot at (x, y), 134 k tall. ax, ay (-1 to 1): which way its lamp looks. */
export function drawCh4Tower(ctx, x, y, k, { ax = 0, ay = 1 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  c4Ell(ctx, 0, 2, 20, 6, "rgba(20,14,24,.3)", 0);
  c4Rect(ctx, -7, -110, 14, 110, 3, "#59657d", 3);
  c4Rect(ctx, -14, -12, 28, 12, 4, "#59657d", 3);
  c4Rect(ctx, -24, -134, 48, 28, 8, "#dfe4ea", 3);
  const ex = ax * 9,
    ey = -120 + ay * 5;
  c4Ell(ctx, ex, ey, 14, 9, C4_INK, 2);
  c4Ell(ctx, ex, ey, 9, 6, "#ffffff", 0);
  c4Ell(ctx, ex + ax * 2.5, ey + ay * 1.5, 2.6, 2.6, C4_INK, 0);
  ctx.restore();
}

/** The gate to Crater Row, its foot at (cx, ground), 120 k wide and 124 k tall; its sign's top left corner is at (sx, sy) from the foot. */
export function drawCh4Gate(ctx, cx, ground, k, { open = 0, sx = 66, sy = -70 } = {}) {
  ctx.save();
  ctx.translate(cx, ground);
  ctx.scale(k, k);
  c4Rect(ctx, -60, -124, 120, 124, 6, "#14101a", 4); // the opening
  const half = 58 * (1 - 0.92 * open);
  c4Rect(ctx, -58, -122, half, 120, 4, "#3b414a", 3.5);
  c4Rect(ctx, 58 - half, -122, half, 120, 4, "#3b414a", 3.5);
  c4Rect(ctx, sx, sy, 128, 52, 6, C4_INK, 3);
  c4Words(ctx, "GATE", sx + 64, sy + 15, 17, "#ffffff");
  c4Words(ctx, "\u2192 CRATER ROW", sx + 64, sy + 36, 15, "#ffffff");
  ctx.restore();
}

/** Chapter 1's Guardian Box, `w` wide, standing on `bottom`. Returns its rectangle. */
export function drawCh4Gbox(ctx, cx, bottom, w) {
  const q = w / 39; // (39 by 27.8 is its size on the game picture at k 1)
  drawGuardianBox(ctx, cx - w / 2, bottom - 27.76 * q, q);
  return { x: cx - w / 2, y: bottom - 27.76 * q, w, h: 27.76 * q };
}

/** Someone's head (their hair or horns down to the chin) for a piece's `size`: "mops" faces f, "mom" has her bows on top, everyone else is Squatch's drawing. */
export function ch4Head(who, x, y, size, f = 1) {
  if (who !== "mops") return { x0: x - 0.32 * size, y0: y - (who === "mom" ? 1.05 : 0.97) * size, x1: x + 0.32 * size, y1: y - 0.52 * size };
  const a = x + f * 0.08 * size,
    b = x + f * 0.68 * size;
  return { x0: Math.min(a, b), y0: y - 1.03 * size, x1: Math.max(a, b), y1: y - 0.45 * size };
}
/** Everything of them, head to feet, as { x, y, w, h }. */
export function ch4Body(who, x, y, size, f = 1) {
  if (who !== "mops") return { x: x - 0.38 * size, y: y - 0.98 * size, w: 0.76 * size, h: 1.03 * size };
  return { x: x - (f > 0 ? 0.5 : 0.7) * size, y: y - 1.04 * size, w: 1.2 * size, h: 1.1 * size };
}

const c4Hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const c4Over = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const c4Box = (h) => (h.w != null ? h : { x: h.x0, y: h.y0, w: h.x1 - h.x0, h: h.y1 - h.y0 });
// the size ssBubble makes for these words at this widest width (the same sums as ssBubble)
function c4BubbleSize(win, ctx, o, mw, name) {
  ctx.save();
  ctx.font = `800 ${o.px}px ${C4_FONT}`;
  const lines = win.ssWrap(ctx, o.text, mw - 44),
    tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  ctx.font = `800 17px ${C4_FONT}`;
  const nw = name ? ctx.measureText(name).width + 26 : 0;
  ctx.restore();
  return { mw, w: Math.max(Math.min(mw, Math.max(110, tw + 44, name ? nw + 32 : 0)), Math.min(o.W - 12, tw + 44)), h: lines.length * (o.px + 6) + (name ? 32 : 18), nw };
}

let c4Kept = null; // the line up now and where it was put, so it stays still while it is read
/**
 * Draws a line's bubble straight above the speaker's head (o.head), its bottom no further from the head than the head is
 * tall, the tail short. `o.tag` is the name ssBubble will put on it for `o.who`. Never over a face (`faces`: everyone's heads) or a sign the line is about (`signs`); it keeps off
 * bodies (`soft`) when there is room. `minY`, `maxY`: the part of the screen it may use, its name tag included.
 */
export function drawCh4Bubble(win, ctx, o, { faces = [], signs = [], soft = [], minY = 8, maxY = o.H } = {}) {
  const hd = o.head,
    cx = (hd.x0 + hd.x1) / 2,
    half = (hd.x1 - hd.x0) / 2,
    name = o.name != null ? o.name : o.tag || "",
    F = faces.concat([hd]).map(c4Box),
    G = signs.map(c4Box),
    B = soft.map(c4Box),
    most = Math.max(20, hd.y1 - hd.y0);
  const cost = (x, y, s, strict) => {
    const g = hd.y0 - y - s.h,
      off = Math.max(0, x + 24 - cx, cx - (x + s.w - 24)),
      body = { x: x - 2, y: y - 2, w: s.w + 4, h: s.h + 4 },
      tag = { x: x + 16, y: y - 26, w: s.nw, h: 30 };
    if (g < 8 || g > most || off > half || x < 6 || x + s.w > o.W - 6 || y - (s.nw ? 26 : 2) < minY || y + s.h > maxY) return Infinity;
    if (F.some((f) => c4Hit(body, f) || c4Hit(tag, f))) return Infinity;
    const sign = G.reduce((a, f) => a + c4Over(body, f) + c4Over(tag, f), 0);
    if (strict && sign > 0) return Infinity;
    return Math.abs(g - 16) + off * 1.5 + s.h * 0.12 + Math.abs(x + s.w / 2 - cx) * 0.04 + sign / 20 + B.reduce((a, f) => a + c4Over(body, f) + c4Over(tag, f), 0) / 60;
  };
  const same = c4Kept && c4Kept.text === o.text && c4Kept.W === o.W && c4Kept.H === o.H;
  if (!same || !(cost(c4Kept.x, c4Kept.y, c4Kept.s, c4Kept.strict) < c4Kept.cost + 12)) {
    let best = null;
    const wide = [Math.min(o.W - 20, 420), 360, 320, 290, 260, 230, 200, 170, 155, 140].filter((w, i, a) => w <= a[0]);
    if (o.W > 600) wide.unshift(700);
    const sizes = wide.map((mw) => c4BubbleSize(win, ctx, o, mw, name));
    for (const strict of [true, false]) {
      for (const s of sizes)
        for (let g = 8; g <= most; g += 4)
          for (let x = 6; x + s.w <= o.W - 6; x += 5) {
            const c = cost(x, hd.y0 - g - s.h, s, strict);
            if (c < 1e9 && (!best || c < best.cost)) best = { x, y: hd.y0 - g - s.h, s, cost: c, strict };
          }
      if (best) break;
    }
    c4Kept = best && Object.assign(best, { text: o.text, W: o.W, H: o.H });
  }
  const at = c4Kept && c4Kept.text === o.text ? c4Kept : null;
  return win.ssBubble(ctx, at ? { ...o, maxW: at.s.mw, at: () => ({ x: at.x, y: at.y }) } : o);
}

/** What piece-host.js hands to a page as `window.CH4_ART`. */
export const ch4ArtFor = (win) => ({
  crate: drawCh4Crate, can: drawCh4Can, stand: drawCh4Stand, STAND: CH4_STAND, face: drawCh4Face, ship: drawCh4Ship, tower: drawCh4Tower, gate: drawCh4Gate, gbox: drawCh4Gbox, cake: drawMarsCake,
  head: ch4Head, body: ch4Body, bubble: (ctx, o, keep) => drawCh4Bubble(win, ctx, o, keep),
});
