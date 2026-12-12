/* ===== APPROVED YELLOW START (Dec 10, v2: the rubber band) =====
   The game's one "go here and act" highlight, ported from github.com/catolandingham/space-snack-quest:
   src/modules/outline.js (OUTLINE, bandPoints, bandOutline, hull, shrink) as it is really drawn by src/modules/bridge.js
   drawGoalOutline (DECISIONS.md "The yellow highlight is a rubber band round the thing", Brian 2026-12-05, picked "Band"):
     - the shape: a RUBBER BAND, the convex hull of the thing's own drawn pixels (read from the drawing, never a typed box),
       padded 4 px, cut down to at most 12 straight sides, corners slightly rounded (radius 7). Never wavy, never a circle or arrow.
     - the line: gold #ffcf33, 7.5 px wide on the game's 960-wide picture, dashes 12 on / 8.4 off, ROUND dash ends and
       round corners (what the game really draws: probed in the running game, lineCap and lineJoin "round"), no glow.
     - the motion: none but a gentle fade in and out (alpha 0.85 + 0.15 sin 4t). The dashes do not march.
     - whoever stands in front of the thing covers its line (draw it before the people).
   Our screens are smaller than 960, so width, dashes and padding scale with the screen (same ratios), never under 3 px wide. */
const GO_YELLOW = "#ffcf33";
function goScale(screenW) { return Math.max(0.4, Math.min(1, (screenW || 960) / 960)); }
function goLine(ctx, tSec, screenW) {
  const k = goScale(screenW);
  ctx.globalAlpha = 0.85 + 0.15 * Math.sin((tSec || 0) * 4);
  ctx.setLineDash([12 * k, 12 * 0.7 * k]); ctx.lineDashOffset = 0;
  ctx.lineWidth = 7.5 * k; ctx.strokeStyle = GO_YELLOW; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.shadowBlur = 0;
}
const goCross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function goHull(p) { // (outline.js hull)
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && goCross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of [...p].reverse()) { while (up.length > 1 && goCross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function goShrink(p, n) { // (outline.js shrink: cut a convex polygon down to n corners, only ever growing it)
  p = [...p];
  while (p.length > n) {
    const L = p.length; let best = -1, bq = null, ba = Infinity;
    for (let i = 0; i < L; i++) {
      const a = p[(i + L - 1) % L], b = p[i], c = p[(i + 1) % L], d = p[(i + 2) % L];
      const r = [b[0] - a[0], b[1] - a[1]], t = [c[0] - d[0], c[1] - d[1]], den = r[0] * t[1] - r[1] * t[0];
      if (Math.abs(den) < 1e-9) continue;
      const u = ((d[0] - a[0]) * t[1] - (d[1] - a[1]) * t[0]) / den, v = ((d[0] - a[0]) * r[1] - (d[1] - a[1]) * r[0]) / den;
      if (u < 1 || v < 1) continue;
      const q = [a[0] + r[0] * u, a[1] + r[1] * u], area = Math.abs(goCross(b, q, c)) / 2;
      if (area < ba) { ba = area; best = i; bq = q; }
    }
    if (best < 0) break;
    p[best] = bq; p.splice((best + 1) % L, 1);
  }
  return p;
}
// the band's corners round a set of points (the thing's edge pixels or its corners): hull, padded, at most 12 corners (outline.js bandPoints)
function goBandPoints(pts, screenW) {
  if (!pts.length) return [];
  const pad = Math.max(2, 4 * goScale(screenW)), pp = [];
  for (const [x, y] of goHull(pts)) for (let k = 0; k < 16; k++) pp.push([x + pad * Math.cos((k * Math.PI) / 8), y + pad * Math.sin((k * Math.PI) / 8)]);
  return goShrink(goHull(pp), 12);
}
// strokes the band round P (outline.js bandOutline: straight dashed sides, corners rounded with radius 7)
function goBand(ctx, P, tSec, screenW) {
  const n = P.length; if (n < 3) return;
  const r = 7 * goScale(screenW);
  ctx.save(); goLine(ctx, tSec, screenW); ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n];
    const q = (o, f) => [b[0] + (o[0] - b[0]) * f, b[1] + (o[1] - b[1]) * f];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), ld = Math.hypot(d[0] - b[0], d[1] - b[1]);
    const p1 = q(a, Math.min(0.4, r / la)), p2 = q(d, Math.min(0.4, r / ld));
    i ? ctx.lineTo(p1[0], p1[1]) : ctx.moveTo(p1[0], p1[1]);
    ctx.quadraticCurveTo(b[0], b[1], p2[0], p2[1]);
  }
  ctx.closePath(); ctx.stroke(); ctx.restore();
}
// a flat box (a square, a button): the band round its corners (round dash ends, like the game)
function goBox(ctx, x, y, w, h, tSec, screenW) { goBand(ctx, goBandPoints([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], screenW), tSec, screenW); }
// a round thing: the band round its circle
function goRound(ctx, cx, cy, rad, tSec, screenW) { const P = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; P.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]); } goBand(ctx, goBandPoints(P, screenW), tSec, screenW); }
// a pill-shaped thing (a rounded rect of corner radius rr): the band round its real outline
function goPill(ctx, x, y, w, h, rr, tSec, screenW) {
  rr = Math.min(rr, w / 2, h / 2); const P = [];
  for (const [cx, cy, a0] of [[x + w - rr, y + rr, -Math.PI / 2], [x + w - rr, y + h - rr, 0], [x + rr, y + h - rr, Math.PI / 2], [x + rr, y + rr, Math.PI]])
    for (let k = 0; k <= 6; k++) { const a = a0 + (k / 6) * (Math.PI / 2); P.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
  goBand(ctx, goBandPoints(P, screenW), tSec, screenW);
}
// a line between two points (the dots game): the band round the line as it is drawn (halfWidth thick)
function goSegment(ctx, ax, ay, bx, by, halfWidth, tSec, screenW) {
  const P = []; for (const [cx, cy] of [[ax, ay], [bx, by]]) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; P.push([cx + halfWidth * Math.cos(a), cy + halfWidth * Math.sin(a)]); }
  goBand(ctx, goBandPoints(P, screenW), tSec, screenW);
}
// The thing's own pixels -> its band. `draw(c)` draws just the thing (in screen units) on a spare canvas; its set pixels are the thing.
// `key` says when to read them again (the thing moved or changed).
const GO_CACHE = new Map();
function goThingDrawn(ctx, key, box, draw, tSec, screenW) {
  let P = GO_CACHE.get(key);
  if (!P) {
    const dpr = (ctx.getTransform && ctx.getTransform().a) || 1, s = Math.min(dpr, 2);
    const w = Math.max(1, Math.ceil(box.w * s)), h = Math.max(1, Math.ceil(box.h * s));
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true }); c.setTransform(s, 0, 0, s, -box.x * s, -box.y * s); draw(c);
    const d = c.getImageData(0, 0, w, h).data, pts = [];
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 24;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y) && !(on(x + 1, y) && on(x - 1, y) && on(x, y + 1) && on(x, y - 1))) pts.push([box.x + x / s, box.y + y / s], [box.x + (x + 1) / s, box.y + (y + 1) / s]);
    P = goBandPoints(pts, screenW);
    if (GO_CACHE.size > 60) GO_CACHE.clear();
    GO_CACHE.set(key, P);
  }
  goBand(ctx, P, tSec, screenW);
}
// The thing as it is on screen right now (drawn before the people): reads the canvas inside `box` (a little bigger than the thing),
// takes the colours on the box's edge as the floor and wall, and the rest as the thing (outline.js thingMask, without gap closing).
function goThingOnScreen(ctx, key, box, tSec, screenW) {
  let P = GO_CACHE.get(key);
  if (!P) {
    const m = ctx.getTransform(), X = Math.round(box.x * m.a + m.e), Y = Math.round(box.y * m.d + m.f), w = Math.max(1, Math.round(box.w * m.a)), h = Math.max(1, Math.round(box.h * m.d));
    let d; try { d = ctx.getImageData(X, Y, w, h).data; } catch (e) { return goBox(ctx, box.x, box.y, box.w, box.h, tSec, screenW); }
    const at = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; }, near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= 38;
    const bg = []; const addBg = (c) => { if (!bg.some((b) => near(b, c))) bg.push(c); };
    for (let x = 0; x < w; x++) (addBg(at(x, 0)), addBg(at(x, h - 1))); for (let y = 0; y < h; y++) (addBg(at(0, y)), addBg(at(w - 1, y)));
    const out = new Uint8Array(w * h), st = [];
    const push = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const k = y * w + x; if (out[k] || !bg.some((b) => near(b, at(x, y)))) return; out[k] = 1; st.push(k); };
    for (let x = 0; x < w; x++) (push(x, 0), push(x, h - 1)); for (let y = 0; y < h; y++) (push(0, y), push(w - 1, y));
    while (st.length) { const k = st.pop(), x = k % w, y = (k - x) / w; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
    const pts = [], on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !out[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y) && !(on(x + 1, y) && on(x - 1, y) && on(x, y + 1) && on(x, y - 1))) pts.push([box.x + x / m.a, box.y + y / m.d], [box.x + (x + 1) / m.a, box.y + (y + 1) / m.d]);
    P = pts.length ? goBandPoints(pts, screenW) : goBandPoints([[box.x, box.y], [box.x + box.w, box.y + box.h], [box.x, box.y + box.h], [box.x + box.w, box.y]], screenW);
    if (GO_CACHE.size > 60) GO_CACHE.clear();
    GO_CACHE.set(key, P);
  }
  goBand(ctx, P, tSec, screenW);
}
/* ===== APPROVED YELLOW END ===== */
