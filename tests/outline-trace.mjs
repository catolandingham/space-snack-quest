/**
 * The highlight's shape (src/modules/outline.js) on a made-up picture, without a browser: a dark-edged square with a gap in its
 * edge and a bump on one side (a figure's bump), on a two-colour wall and floor. thingMask finds the thing (gap closed), and the
 * yellow highlight (plainOutline) is a SIMPLE shape round it: one rounded rectangle that encloses every pixel of the thing, a little
 * outside it, the one gold dashed look, no path that follows the bump (Brian 2026-12-05: "normal dashes - not swirls").
 *   node tests/outline-trace.mjs
 */
import { plainOutline, highlightLine, thingMask, OUTLINE } from "../src/modules/outline.js";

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

// A recording canvas context: what the highlight asks it to draw.
const calls = [];
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => calls.push([k, ...a])), set: (t, k, v) => ((t[k] = v), calls.push(["set", k, v]), true) });
highlightLine(ctx, 0);
plainOutline(ctx, box, 4);
const names = calls.filter((c) => c[0] !== "set").map((c) => c[0]);
const rr = calls.find((c) => c[0] === "roundRect");
check("the highlight is one simple shape: one rounded rectangle, stroked, no other path", names.join() === "setLineDash,beginPath,roundRect,stroke" && !names.some((n) => /lineTo|bezier|quadratic|arc|moveTo/.test(n)), names);
check("it encloses the whole thing, bump included, a little outside it", rr && rr[1] < box.x0 && rr[2] < box.y0 && rr[1] + rr[3] > box.x1 && rr[2] + rr[4] > box.y1, rr);
check("it stays close to the thing (no more than 8 px outside its box on any side)", rr && box.x0 - rr[1] <= 8 && box.y0 - rr[2] <= 8 && rr[1] + rr[3] - box.x1 <= 8 && rr[2] + rr[4] - box.y1 <= 8, rr);
const set = (k) => (calls.filter((c) => c[0] === "set" && c[1] === k).pop() || [])[2];
check("it is the one gold dashed line of the game (7.5 wide, dashed)", set("strokeStyle") === OUTLINE.color && set("lineWidth") === OUTLINE.width && calls.some((c) => c[0] === "setLineDash" && c[1][0] === OUTLINE.dash), calls);

if (failed) {
  console.error(`Failed: ${failed} checks`);
  process.exit(1);
}
console.log("outline-trace checks passed");
