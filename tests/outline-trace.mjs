/**
 * The highlight's shape (src/modules/outline.js) on a made-up picture, without a browser: a dark-edged square with a gap in its
 * edge and a bump on one side (a figure's bump), on a two-colour wall and floor. thingMask finds the thing (gap closed), and the
 * yellow highlight is the band (Brian 2026-12-05, picked from stills): the convex hull of the thing's pixels, padded, at most 12
 * corners, straight dashed sides with slightly rounded corners, enclosing every pixel, in the one gold dashed look.
 *   node tests/outline-trace.mjs
 */
import { plainOutline, bandPoints, bandOutline, highlightLine, thingMask, OUTLINE } from "../src/modules/outline.js";

let failed = 0;
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok || detail === undefined ? "" : " " + JSON.stringify(detail)}`);
  ok || failed++;
};

const w = 120, h = 100;
const rgba = new Uint8ClampedArray(w * h * 4);
const put = (x, y, c) => rgba.set([...c, 255], (y * w + x) * 4);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, y < 40 ? [245, 242, 235] : [232, 226, 214]); // wall, floor
// A square from (40,30) to (80,70): dark edge 2 px, filled with the floor colour inside, and a 3 px gap in its top edge.
for (let y = 30; y < 70; y++)
  for (let x = 40; x < 80; x++) {
    const edge = x < 42 || x >= 78 || y < 32 || y >= 68;
    const gap = y < 32 && x >= 58 && x < 61;
    if (edge && !gap) put(x, y, [30, 36, 48]);
  }

// a bump on the right side, 12 px wide and 10 tall (like an arm sticking out of a figure)
for (let y = 45; y < 55; y++) for (let x = 80; x < 92; x++) put(x, y, [30, 36, 48]);

const thing = thingMask(rgba, w, h);
check("the whole square counts as the thing, its middle included (the gap is closed)", thing[50 * w + 60] === 1 && thing[31 * w + 59] === 1);
check("the wall and floor around it are not the thing", thing[5 * w + 5] === 0 && thing[95 * w + 115] === 0);

// the box of the thing's own pixels (what the game reads from the drawing: drawn-bounds.js)
let bx0 = w, by0 = h, bx1 = -1, by1 = -1;
for (let k = 0; k < w * h; k++)
  if (thing[k]) {
    const x = k % w, y = (k - x) / w;
    x < bx0 && (bx0 = x), x > bx1 && (bx1 = x), y < by0 && (by0 = y), y > by1 && (by1 = y);
  }
const box = { x0: bx0, y0: by0, x1: bx1 + 1, y1: by1 + 1 };
// (thingMask closes gaps by growing the thing 4 px, so its box is 4 px outside the drawn square and bump)
check("the thing's box takes in the bump", box.x0 <= 40 && box.y0 <= 30 && box.x1 >= 92 && box.y1 >= 70 && box.x0 >= 30 && box.x1 <= 100, box);

// The band: the convex hull of the thing's pixels, padded 4 px, at most 12 corners.
const M = { m: thing, w, h, x: 0, y: 0 };
const P = bandPoints(M, 4);
check("the band has at most 12 corners (and at least 3)", P.length >= 3 && P.length <= 12, P.length);
const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const signs = P.map((p, i) => Math.sign(cr(p, P[(i + 1) % P.length], P[(i + 2) % P.length])));
check("the band is one convex polygon (every turn goes the same way)", signs.every((v) => v === signs[0] && v !== 0), signs);
const sg = signs[0];
const inside = (x, y) => P.every((p, i) => sg * cr(p, P[(i + 1) % P.length], [x, y]) >= -1e-6);
let out = 0, bump = true;
for (let k = 0; k < w * h; k++) if (thing[k] && !inside((k % w) + 0.5, Math.floor(k / w) + 0.5)) out++;
check("it encloses every pixel of the thing, the bump included", out === 0 && inside(91, 50), out);
let far = 0;
for (const [x, y] of P) if (Math.max(box.x0 - x, x - box.x1, box.y0 - y, y - box.y1) > 8) far++;
check("it stays close to the thing (no corner more than 8 px outside its box)", far === 0, far);
// Shapes that used to cut inside: a circle and a star mask, every set pixel inside the band (also after the cut down to 12 corners); and the empty and one-pixel masks do not throw.
function shapeCheck(name, f) {
  const W = 160, H = 160, m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f(x - 80, y - 80) && (m[y * W + x] = 1);
  const B = bandPoints({ m, w: W, h: H, x: 0, y: 0 }, 4), s2 = Math.sign(cr(B[0], B[1], B[2]));
  const inB = (x, y) => B.every((p, i) => s2 * cr(p, B[(i + 1) % B.length], [x, y]) >= -1e-6);
  let miss = 0;
  for (let k = 0; k < W * H; k++) if (m[k] && !(inB((k % W) + 0.5, Math.floor(k / W) + 0.5) && inB(k % W, Math.floor(k / W)) && inB((k % W) + 1, Math.floor(k / W) + 1))) miss++;
  check(`${name}: at most 12 corners and every set pixel inside the band`, B.length <= 12 && B.length >= 3 && miss === 0, { corners: B.length, miss });
}
shapeCheck("a circle", (x, y) => x * x + y * y <= 60 * 60);
shapeCheck("a star", (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x); return r <= 35 + 40 * Math.max(0, Math.cos(5 * a)) ** 2; });
let threw = false;
try {
  const e = bandPoints({ m: new Uint8Array(100), w: 10, h: 10, x: 0, y: 0 }, 4), one = new Uint8Array(100);
  one[55] = 1;
  const o = bandPoints({ m: one, w: 10, h: 10, x: 0, y: 0 }, 4);
  bandOutline(new Proxy({}, { get: () => () => {} }), e);
  bandOutline(new Proxy({}, { get: () => () => {} }), o);
  check("an empty mask has no band and a one-pixel mask has one", e.length === 0 && o.length >= 3, [e.length, o.length]);
} catch (err) { threw = String(err); }
check("an empty or one-pixel mask does not throw", !threw, threw);
const Mk = { m: thing, w, h, x: 0, y: 0 };
check("the band is kept with the mask (the same points the second time)", bandPoints(Mk, 4) === bandPoints(Mk, 4));

// A recording canvas context: what the highlight asks it to draw.
const calls = [];
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => calls.push([k, ...a])), set: (t, k, v) => ((t[k] = v), calls.push(["set", k, v]), true) });
highlightLine(ctx, 0);
bandOutline(ctx, P);
const names = calls.filter((c) => c[0] !== "set").map((c) => c[0]);
check("it is drawn as straight sides with slightly rounded corners: one closed path, only lines and corner curves, stroked", names[1] === "beginPath" && names.at(-1) === "stroke" && names.includes("closePath") && names.every((n) => /setLineDash|beginPath|moveTo|lineTo|quadraticCurveTo|closePath|stroke/.test(n)) && names.filter((n) => n === "quadraticCurveTo").length === P.length, names);
const set = (k) => (calls.filter((c) => c[0] === "set" && c[1] === k).pop() || [])[2];
check("it is the one gold dashed line of the game (7.5 wide, dashed)", set("strokeStyle") === OUTLINE.color && set("lineWidth") === OUTLINE.width && calls.some((c) => c[0] === "setLineDash" && c[1][0] === OUTLINE.dash), calls);
// the rounded box stays for a flat rect and a person (highlightBox)
calls.length = 0;
plainOutline(ctx, box, 4);
check("plainOutline (a doorway, a wall, a person) is one rounded rectangle", calls.some((c) => c[0] === "roundRect") && !calls.some((c) => c[0] === "lineTo"), calls.map((c) => c[0]));

if (failed) {
  console.error(`Failed: ${failed} checks`);
  process.exit(1);
}
console.log("outline-trace checks passed");
