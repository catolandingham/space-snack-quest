import { strokeBehindPeople } from "./drawn-bounds.js";

/**
 * Outlines of real things (Brian's rule, raised at least six times): the place the player must go next is
 * shown by a soft yellow dashed line just outside the thing itself, following its shape. Never a circle on
 * the floor, never an arrow ("It's just supposed to be the outline of the actual place we're supposed to
 * go" G#292; "outside of the object and dashed" G#438; "important it's in yellow" G#430).
 *
 * The shape is a rubber band (Brian 2026-12-05: "normal dashes - not swirls, but around the shape of the thing", then, shown
 * a plain box, "Is there no in between where it hugs tight like in the previous version, but doesn't look all wavy?" and he
 * picked "Band" from stills): the same dashed gold line, round the convex hull of the thing's real drawn pixels, padded 4 px,
 * at most 12 straight sides with slightly rounded corners. Never a line that follows every bump.
 *
 *   thingMask(rgba, w, h)       the thing's own pixels
 *   bandPoints(mask, pad)       the hull's corners;  bandOutline(ctx, points) strokes it (the goal outline of a thing in a picture or drawn by the game)
 *   plainOutline(ctx, box, pad) a rounded box: the goal outline of a flat rect (doorway, wall) and highlightBox round a person or a box the game draws
 */

// How far outside the thing the line sits, how thick it is, and how long the dashes are (game pixels).
// The one highlight style of the whole game (Brian 2026-11-26, the outline options: "A is a bit too thick, but B and E
// are too little. So we'd like a thicker dashed line. So E, but thicker, but not quite as thick as A."): this dashed
// gold line, 7.5 game pixels wide (about 3 px on a 375-wide phone; E was 4, about 1.6 px; A about 4 px), no glow.
export const OUTLINE = { gap: 1, width: 7.5, dash: 12, color: "#ffcf33", tolerance: 38 };
// The same line on a full-screen view drawn in screen pixels (the dress-up): 3 px wide, its dashes to scale.
export const OUTLINE_SCREEN = Object.freeze({ width: 3, dash: 5 });

/**
 * Sets up `ctx` to stroke the one highlight line: gold, dashed, `width` wide (OUTLINE unless `screen` is OUTLINE_SCREEN),
 * pulsing gently with the clock `t`. Call inside ctx.save()/restore(); then build a path and stroke it.
 */
export function highlightLine(ctx, t = 0, screen = null) {
  const s = screen || OUTLINE;
  ctx.globalAlpha = 0.85 + 0.15 * Math.sin((t || 0) * 4);
  ctx.setLineDash([s.dash, s.dash * 0.7]);
  ctx.lineWidth = s.width;
  ctx.strokeStyle = OUTLINE.color;
  ctx.lineCap = "butt";
  ctx.shadowBlur = 0;
}
/**
 * The one shape of the yellow highlight: the gold dashed line (highlightLine, set up by the caller or here) round the
 * box `b` (x0, y0, x1, y1), `pad` outside it, with rounded corners. Strokes on `ctx` as it is; nothing is hidden here.
 */
export function plainOutline(ctx, b, pad = 4) {
  ctx.beginPath();
  ctx.roundRect(b.x0 - pad, b.y0 - pad, b.x1 - b.x0 + pad * 2, b.y1 - b.y0 + pad * 2, 8);
  ctx.stroke();
}
/** The one highlight round a box (x0, y0, x1, y1) with rounded corners, `pad` outside it. */
export function highlightBox(ctx, b, t = 0, pad = 4, screen = null) {
  // (Brian 2026-11-29: the line is covered by the real pixels of anyone standing in front of the thing, in every room: drawn-bounds.js;
  // a full-screen view (`screen`) has no people in front of anything)
  const stroke = (c) => {
    c.save();
    highlightLine(c, t, screen);
    plainOutline(c, b, pad);
    c.restore();
  };
  screen ? stroke(ctx) : strokeBehindPeople(ctx, b, stroke);
}

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function hull(p) {
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of [...p].reverse()) { while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// Cuts a convex polygon down to `n` corners without ever moving inside it: drop the edge whose two neighbouring sides, extended, meet
// soonest outside it (the new corner), so the polygon only grows and every pixel it enclosed stays enclosed.
function shrink(p, n) {
  p = [...p];
  while (p.length > n) {
    const L = p.length;
    let best = -1, bq = null, ba = Infinity;
    for (let i = 0; i < L; i++) {
      const a = p[(i + L - 1) % L], b = p[i], c = p[(i + 1) % L], d = p[(i + 2) % L];
      // lines a->b and d->c meet at q, beyond the edge b->c
      const r = [b[0] - a[0], b[1] - a[1]], t = [c[0] - d[0], c[1] - d[1]], den = r[0] * t[1] - r[1] * t[0];
      if (Math.abs(den) < 1e-9) continue;
      const u = ((d[0] - a[0]) * t[1] - (d[1] - a[1]) * t[0]) / den, v = ((d[0] - a[0]) * r[1] - (d[1] - a[1]) * r[0]) / den;
      if (u < 1 || v < 1) continue; // (the sides diverge: no corner beyond the edge)
      const q = [a[0] + r[0] * u, a[1] + r[1] * u], area = Math.abs(cross(b, q, c)) / 2;
      if (area < ba) { ba = area; best = i; bq = q; }
    }
    if (best < 0) break;
    const j = (best + 1) % L;
    p[best] = bq;
    p.splice(j, 1);
  }
  return p;
}
/**
 * The rubber band (Brian 2026-12-05, picked from stills): the convex hull of the thing's own pixels (`M` = { m: mask, w, h, x, y }, the mask from
 * thingMask, placed at game position x, y), padded `pad` outside, cut down to at most 12 corners. Straight sides, nothing wavy.
 */
export function bandPoints(M, pad = 4) {
  if (M.band) return M.band; // (kept with the mask: the thing's pixels do not change)
  const { m, w, h } = M, pts = [];
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x] && !(on(x + 1, y) && on(x - 1, y) && on(x, y + 1) && on(x, y - 1)))
    pts.push([x + M.x, y + M.y], [x + 1 + M.x, y + M.y], [x + M.x, y + 1 + M.y], [x + 1 + M.x, y + 1 + M.y]);
  if (!pts.length) return (M.band = []);
  let H = hull(pts);
  const pp = [];
  for (const [x, y] of H) for (let k = 0; k < 16; k++) pp.push([x + pad * Math.cos((k * Math.PI) / 8), y + pad * Math.sin((k * Math.PI) / 8)]);
  return (M.band = shrink(hull(pp), 12));
}
/** Strokes the band round `P` (bandPoints) on `c` as it is set up (highlightLine): straight dashed sides, slightly rounded corners (radius `r`). */
export function bandOutline(c, P, r = 7) {
  if (P.length < 3) return;
  c.beginPath();
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n];
    const t = (q, f) => [b[0] + (q[0] - b[0]) * f, b[1] + (q[1] - b[1]) * f];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), ld = Math.hypot(d[0] - b[0], d[1] - b[1]);
    const p1 = t(a, Math.min(0.4, r / la)), p2 = t(d, Math.min(0.4, r / ld));
    i ? c.lineTo(p1[0], p1[1]) : c.moveTo(p1[0], p1[1]);
    c.quadraticCurveTo(b[0], b[1], p2[0], p2[1]);
  }
  c.closePath();
  c.stroke();
}

const near = (a, b, tol) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= tol;

/**
 * The thing is everything inside the box that is not the wall or floor around it. The wall and floor
 * colours are read from the box's own edge (the box must be drawn a little bigger than the thing, so its
 * edge is all background). Background that cannot be reached from the edge (a hole inside the thing) counts
 * as part of the thing, so the line goes round the outside only.
 */
// `close`: how wide a gap in the thing's own drawing is closed (game pixels); 0 for the thing's own pixels only (a
// cut-out painted over someone behind it: picture-cutout.js).
export function thingMask(rgba, w, h, tolerance = OUTLINE.tolerance, close = CLOSE) {
  const at = (x, y) => {
    const i = (y * w + x) * 4;
    return [rgba[i], rgba[i + 1], rgba[i + 2]];
  };
  const edge = [];
  for (let x = 0; x < w; x++) edge.push(at(x, 0), at(x, h - 1));
  for (let y = 0; y < h; y++) edge.push(at(0, y), at(w - 1, y));
  // The few colours that make up the edge (wall, floor, the floor line between them).
  const bg = [];
  for (const c of edge) if (!bg.some((b) => near(b, c, tolerance))) bg.push(c);
  const isBg = (x, y) => {
    const c = at(x, y);
    return bg.some((b) => near(b, c, tolerance));
  };
  // Flood the background in from the edge; whatever the flood cannot reach is the thing.
  const outside = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const k = y * w + x;
    if (outside[k] || !isBg(x, y)) return;
    outside[k] = 1;
    stack.push(k);
  };
  for (let x = 0; x < w; x++) (push(x, 0), push(x, h - 1));
  for (let y = 0; y < h; y++) (push(0, y), push(w - 1, y));
  while (stack.length) {
    const k = stack.pop(),
      x = k % w,
      y = (k - x) / w;
    (push(x + 1, y), push(x - 1, y), push(x, y + 1), push(x, y - 1));
  }
  const rough = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) rough[k] = outside[k] ? 0 : 1;
  // Close small gaps (a bin's rim, the space between wheels) so the line goes round the whole thing,
  // not into it: grow the thing a little, then flood the background in from the edge again.
  const closed = grow(rough, w, h, close);
  const out2 = new Uint8Array(w * h);
  for (let x = 0; x < w; x++) (fill(x, 0), fill(x, h - 1));
  for (let y = 0; y < h; y++) (fill(0, y), fill(w - 1, y));
  function fill(x0, y0) {
    const st = [[x0, y0]];
    while (st.length) {
      const [x, y] = st.pop();
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const k = y * w + x;
      if (out2[k] || closed[k]) continue;
      out2[k] = 1;
      st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  }
  const thing = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) thing[k] = out2[k] ? 0 : 1;
  return thing;
}
// How wide a gap in the thing's own drawing is closed before tracing (game pixels).
const CLOSE = 4;

// Pixels within r of the mask (a round brush), as a new mask.
function grow(mask, w, h, r) {
  r = Math.round(r); // (whole pixels: the line's width may be a half, 7.5)
  const out = new Uint8Array(w * h);
  const offs = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) offs.push([dx, dy]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (const [dx, dy] of offs) {
        const X = x + dx,
          Y = y + dy;
        if (X >= 0 && Y >= 0 && X < w && Y < h) out[Y * w + X] = 1;
      }
    }
  return out;
}
