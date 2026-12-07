/**
 * The fur tuft (party-art.js drawTuft: stuck on a vent grate, drifting, the mop-up's tufts) reads as soft fur, not a solid blob
 * (Brian, 2026-12-06: "Fur in the vent looks like poop :/", then "C is best but can you make it darker?", then he picked C3).
 * Runs drawTuft against a recording canvas and checks what it really drew:
 *   - its body is soft: every puff is a radial gradient whose last stop has alpha 0 (a see-through edge), and no solid fill or outline;
 *   - at least 8 stray single hairs are stroked, thin, and reach past the body (the puffs' outer radius);
 *   - its colours sit in the C3 range: darker than the pale dust bunny, lighter than a solid black, brown (red over blue);
 *   - it keeps its size (everything within 0.75 of s from the centre) and holds still (two draws are identical).
 *   SSQ_PORT_OFFSET is not needed: no browser.   node tests/tuft-look.mjs
 */
import { join } from "node:path";
import { root } from "./game-page.mjs";
const { drawTuft } = await import(join(root, "src", "modules", "party-art.js"));

let bad = 0;
const check = (name, ok, detail) => (console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(detail))), ok || bad++);

function record(s) {
  const log = { gradients: [], arcs: [], strokes: [], solidFills: 0, calls: [] };
  let cur = null, path = [], fillStyle = null, lineWidth = 1, strokeStyle = "";
  const ctx = {
    save() {}, restore() {}, translate() {}, rotate() {},
    beginPath() { path = []; },
    moveTo(x, y) { path.push([x, y]); },
    quadraticCurveTo(cx, cy, x, y) { path.push([x, y]); },
    lineTo(x, y) { path.push([x, y]); },
    arc(x, y, r) { log.arcs.push({ x, y, r }); path = [[x, y]]; },
    createRadialGradient(x0, y0, r0, x1, y1, r1) { const gr = { r1, stops: [], addColorStop(o, c) { gr.stops.push([o, c]); } }; log.gradients.push(gr); return gr; },
    fill() { fillStyle && typeof fillStyle === "string" && log.solidFills++; log.calls.push("fill"); },
    stroke() { log.strokes.push({ pts: path.slice(), w: lineWidth, color: strokeStyle }); },
    set fillStyle(v) { fillStyle = v; }, get fillStyle() { return fillStyle; },
    set lineWidth(v) { lineWidth = v; }, get lineWidth() { return lineWidth; },
    set strokeStyle(v) { strokeStyle = v; }, get strokeStyle() { return strokeStyle; },
    set lineCap(v) {},
  };
  drawTuft(ctx, 0, 0, s, 0);
  return log;
}
const rgba = (c) => (c.match(/rgba?\(([^)]*)\)/) || [, ""])[1].split(",").map(Number);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const s = 24;
const a = record(s);
const b = record(s);
check("the tuft holds still: two draws are identical", JSON.stringify(a) === JSON.stringify(b));
check("the body is puffs of radial gradient (3 or more), no solid-colour fill, no outline round it", a.gradients.length >= 3 && a.solidFills === 0, { g: a.gradients.length, solid: a.solidFills });
check("every puff has a see-through edge: its last colour stop has alpha 0", a.gradients.every((gr) => rgba(gr.stops[gr.stops.length - 1][1])[3] === 0), a.gradients.map((gr) => gr.stops[gr.stops.length - 1][1]));
check("the middle of a puff is only partly opaque (the floor shows a little through it)", a.gradients.every((gr) => rgba(gr.stops[0][1])[3] <= 0.95), a.gradients.map((gr) => gr.stops[0][1]));
const body = Math.max(...a.arcs.map((q) => Math.hypot(q.x, q.y) + q.r));
const hairs = a.strokes.filter((q) => q.pts.length >= 2);
const reach = (q) => Math.max(...q.pts.map((p) => Math.hypot(p[0], p[1])));
check("8 or more stray hairs are stroked", hairs.length >= 8, hairs.length);
check("every stray hair is thin (a third of a pixel to 1 px at this size, never a fat stroke)", hairs.every((q) => q.w <= Math.max(1, s * 0.04)), hairs.map((q) => q.w));
check("most stray hairs reach past the puffs' edge", hairs.filter((q) => reach(q) > body * 0.95).length >= 5, { body, reach: hairs.map(reach) });
const hairColours = hairs.map((q) => hex(q.color));
const puffColours = a.gradients.flatMap((gr) => gr.stops.slice(0, 2).map((st) => rgba(st[1]).slice(0, 3)));
const lum = ([r, g, bl]) => 0.3 * r + 0.59 * g + 0.11 * bl;
const all = [...hairColours, ...puffColours];
check("its colours are brown (red over green over blue)", all.every(([r, g, bl]) => r > g && g > bl), all);
check("its colours are C3, a dark Squatch-brown: not the pale dust bunny (lightness over 150) and not black (under 30)", all.every((c) => lum(c) < 100 && lum(c) > 30), all.map(lum));
const far = Math.max(...a.strokes.flatMap((q) => q.pts.map((p) => Math.hypot(p[0], p[1]))), body);
check("it keeps its size: nothing is drawn further than 0.75 of its size from the middle", far <= s * 0.75 + 0.01, far / s);

console.log(bad ? `${bad} FAILED` : "tuft look: all passed");
process.exit(bad ? 1 : 0);
