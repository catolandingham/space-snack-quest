/**
 * Mops's beard after the snip is the engine's own beard at half length (Brian 2026-12-08, "1) A", mockup
 * A-half-length.png): read from the game's real pixels in the vent room after the snip. Three frames of the same moment,
 * the only change being how the engine is asked to draw his beard: none (N), the long beard (L) and as the game draws it
 * now (H). The beard is where a frame differs from N.
 *   - H has a beard, and it shows only where the long beard shows (same layering: behind the shirt and the head)
 *   - it starts where the long beard does, below his mouth, and the smile's pixels are untouched
 *   - from the chin line to its ragged tip it is about half the long beard's length
 *   - its dark outline is as thick as the long beard's
 *   - Mops is drawn once (no separate tuft over him)
 *   node tests/beard-trim-half.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9986, name: "beard-trim-half" });
// (the engine's handed-over functions are frozen; this page leaves that one object unfrozen so the test can wrap drawMopsOn)
const unfrozen = (page) => page.evaluateOnNewDocument(() => {
  const freeze = Object.freeze;
  Object.freeze = (o) => (o && typeof o.drawMopsOn === "function" ? o : freeze(o));
});
const { page, errors } = await g.open("?beat=pickup:ventout", { width: 390, height: 844 }, unfrozen);
await page.evaluate(() => window.__ss.lockedReady);
const r = await page.evaluate(() => {
  const ss = window.__ss,
    e = window.SSQ.engine(),
    L = () => e.get("ch1Pickup"),
    cv = document.querySelector("canvas"),
    cx = cv.getContext("2d");
  for (let i = 0; i < 12; i++) ss.tick(0.05);
  const real = e.drawMopsOn;
  let mode = "",
    calls = [];
  // the vent room draws Mops through the engine's drawMopsOn: record each call and, for N and L, change only the beard
  e.drawMopsOn = (ctx, x, y, k, o) => {
    ctx === cx && calls.push({ x, y, k, f: (o && o.f) || 1, o: { ...(o || {}) } });
    const opts = mode === "N" ? { ...o, noBeard: true, beardLen: 1 } : mode === "L" ? { ...o, noBeard: false, beardLen: 1 } : o;
    return real(ctx, x, y, k, opts);
  };
  const frame = (m) => ((mode = m), (calls = []), ss.drawFrame(), { px: cx.getImageData(0, 0, cv.width, cv.height).data, calls });
  const N = frame("N"),
    Lg = frame("L"),
    H = frame("");
  e.drawMopsOn = real;
  const W = cv.width,
    Hh = cv.height,
    mo = H.calls.filter((c) => c.k > 0.5), allCalls = H.calls.length;
  const dif = (A, B, i) => Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 24;
  const box = (A) => {
    let n = 0,
      x0 = W,
      x1 = 0,
      y0 = Hh,
      y1 = 0;
    const mask = new Uint8Array(W * Hh);
    for (let k = 0; k < W * Hh; k++)
      if (dif(A.px, N.px, k * 4)) {
        mask[k] = 1;
        n++;
        const x = k % W,
          y = (k / W) | 0;
        (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
      }
    return { n, x0, x1, y0, y1, mask };
  };
  const bl = box(Lg),
    bh = box(H);
  let outside = 0;
  // the long beard's area: each row filled between its first and last beard pixel, one pixel wider (its white can match
  // a pale wall behind it, so the bare difference has holes)
  const span = [];
  for (let y = bl.y0; y <= bl.y1; y++) {
    let a = W,
      z = -1;
    for (let x = bl.x0; x <= bl.x1; x++) bl.mask[y * W + x] && ((a = Math.min(a, x)), (z = Math.max(z, x)));
    span[y] = [a - 1, z + 1];
  }
  const inLong = (x, y) => [y - 1, y, y + 1].some((q) => span[q] && x >= span[q][0] && x <= span[q][1]);
  const outAt = [];
  for (let k = 0; k < W * Hh; k++) bh.mask[k] && !inLong(k % W, (k / W) | 0) && (outside++, outAt.length < 20 && outAt.push([k % W, (k / W) | 0]));
  const m = mo[0] || { x: 0, y: 0, k: 1, f: 1, o: {} };
  // his smile (60-frame-draw.js: from (19.5, -25) to (23.2, -24.8) through (21.3, -23.4), his units, feet at 0)
  const mx0 = Math.round(m.x + m.f * 19 * m.k),
    mx1 = Math.round(m.x + m.f * 23.7 * m.k),
    my0 = Math.round(m.y - 25.6 * m.k),
    my1 = Math.round(m.y - 22.9 * m.k);
  let mouthChanged = 0,
    mouthInk = 0;
  for (let y = my0; y <= my1; y++)
    for (let x = Math.min(mx0, mx1); x <= Math.max(mx0, mx1); x++) {
      const i = (y * W + x) * 4;
      dif(H.px, Lg.px, i) && mouthChanged++;
      H.px[i] < 60 && H.px[i + 1] < 60 && mouthInk++;
    }
  // the outline's thickness: the dark run at the beard's outer edge, on the row a third of the way down H's beard
  const ink = (P, x, y) => P[(y * W + x) * 4] < 70 && P[(y * W + x) * 4 + 1] < 70 && P[(y * W + x) * 4 + 2] < 90;
  const edge = (P, b, y) => {
    let best = 0,
      run = 0;
    for (let x = b.x0 - 2; x <= b.x1 + 2; x++) (run = ink(P, x, y) ? run + 1 : 0), (best = Math.max(best, run));
    // the edge run: the first dark run met coming in from the side away from his body
    const dir = m.f < 0 ? 1 : -1,
      from = m.f < 0 ? b.x0 - 2 : b.x1 + 2;
    let x = from,
      w = 0;
    while (!ink(P, x, y) && Math.abs(x - from) < b.x1 - b.x0 + 4) x += dir;
    while (ink(P, x, y)) (w++, (x += dir));
    return w;
  };
  const row = Math.round(bh.y0 + (bh.y1 - bh.y0) / 3);
  return {
    step: L().step,
    snipped: !!L().snipped,
    look: window.SSQ.mopsBeardLook(),
    mops: mo.map((c) => ({ x: c.x, y: c.y, k: +c.k.toFixed(3), f: c.f, beardLen: c.o.beardLen, noBeard: !!c.o.noBeard })),
    L: { n: bl.n, x0: bl.x0, x1: bl.x1, y0: bl.y0, y1: bl.y1 },
    H: { n: bh.n, x0: bh.x0, x1: bh.x1, y0: bh.y0, y1: bh.y1 },
    outside, outAt,
    mouth: { y: my1, changed: mouthChanged, ink: mouthInk },
    chin: m.y - 25 * m.k,
    outline: { L: edge(Lg.px, bl, row), H: edge(H.px, bh, row) },
    face: window.SSQ.mopsFaceSnipped(), allCalls,
  };
});

g.check("after the snip, in the vent room, the game asks the engine for its own beard at half length", r.snipped && r.look && r.look.beardLen === 0.5 && !r.look.noBeard, r.look);
g.check("Mops is drawn once, by the engine, with beardLen 0.5 (no tuft drawn over him)", r.mops.length === 1 && r.mops[0].beardLen === 0.5 && !r.mops[0].noBeard, r.mops);
g.check("his trimmed beard is drawn: real pixels where the beardless Mops has none", r.H.n > 200, r.H);
g.check("it shows only where the long beard shows (behind his shirt and head, as the long beard is)", r.outside <= Math.max(4, r.H.n * 0.02), { outside: r.outside, n: r.H.n, at: r.outAt });
g.check("it starts where the long beard starts, under his head and mouth (the old tuft started higher, over his smile)", Math.abs(r.H.y0 - r.L.y0) <= 2, { H: r.H.y0, L: r.L.y0 });
g.check("his smile shows as it does with the long beard: no pixel of his mouth changes", r.mouth.changed === 0 && r.mouth.ink > 0, r.mouth);
const ratio = (r.H.y1 - r.chin) / (r.L.y1 - r.chin);
console.log("measured", JSON.stringify({ mops: r.mops[0], long: r.L, trimmed: r.H, chin: Math.round(r.chin), ratio: +ratio.toFixed(3), outline: r.outline }));
g.check("from the chin line to its ragged tip it is about half the long beard's length (0.42 to 0.58)", ratio >= 0.42 && ratio <= 0.58, { ratio: +ratio.toFixed(3), H: r.H, L: r.L, chin: r.chin });
g.check("its ragged tip keeps the long beard's width (same tip, not a squeezed one)", Math.abs(r.H.x1 - r.H.x0 - (r.L.x1 - r.L.x0)) <= 3, { H: r.H.x1 - r.H.x0, L: r.L.x1 - r.L.x0 });
g.check("its outline is as thick as the long beard's", r.outline.H > 0 && Math.abs(r.outline.H - r.outline.L) <= 1, r.outline);
g.check("the HUD's Mops face shows the snipped beard", r.face === true, r.face);
g.check("no page errors", errors.length === 0, errors);
await g.finish("beard-trim-half");
