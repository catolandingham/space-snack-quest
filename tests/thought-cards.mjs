/**
 * Round 9, fix 44 (Brian 2026-11-28): "I just really don't like the bubbles. They read almost like gears. And where we
 * do it elsewhere, it's confusing to me as well." A choice's picture is a plain card (rounded, white, ink round it) on
 * its button; a real thought is one classic thought bubble (a smooth oval, three small circles down to the thinker).
 *   node tests/thought-cards.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const M = (f) => join(root, "src", "modules", f);
const src = (f) => readFileSync(M(f), "utf8");
const fails = [];
const check = (l, ok, d) => (console.log(`${ok ? "PASS" : "FAIL"} ${l}${ok || d === undefined ? "" : " " + JSON.stringify(d)}`), ok || fails.push(l));
// a canvas that records what is drawn
const rec = () => {
  const calls = [];
  const ctx = new Proxy({}, { get: (_, k) => (k === "calls" ? calls : typeof k === "string" && /^[a-z]/.test(k) && !["fillStyle", "strokeStyle", "lineWidth", "globalAlpha", "lineJoin", "lineCap", "font", "textAlign", "textBaseline", "filter"].includes(k) ? (...a) => calls.push([k, a]) : undefined), set: () => true });
  return ctx;
};
const P = await import(pathToFileURL(M("evening-pictures.js")).href);
const TB = await import(pathToFileURL(M("thought-bubble.js")).href);
let c = rec();
P.drawEveningThought(c, 200, 100, 160, 110, 180, 220, 1);
const arcs = c.calls.filter(([k]) => k === "arc").length,
  ells = c.calls.filter(([k]) => k === "ellipse").length;
check("a thought is one smooth oval and three small circles (no ring of puffs)", ells === 1 && arcs === 3, { ells, arcs });
c = rec();
TB.drawThoughtCloud(c, { x: 300, y: 300 }, 1, { w: 100, h: 80 }, null);
check("the home morning's thought bubble is a smooth oval too (no puffs)", c.calls.filter(([k]) => k === "ellipse").length === 1 && !c.calls.some(([k]) => k === "quadraticCurveTo"), c.calls.map(([k]) => k));
c = rec();
P.drawPictureCard(c, 200, 100, 140, 100, 1);
check("a choice's picture is a plain card: no trail circles, no oval", !c.calls.some(([k]) => k === "arc") && !c.calls.some(([k]) => k === "ellipse"), c.calls.map(([k]) => k));
check("the order's two choices (MARK · box, PUT BACK · bin) sit on picture cards, not thought clouds", /drawPictureCard\(ctx, C\.cx, C\.cy, C\.w - 16, C\.h - 16, 1\)/.test(src("evening.js")) && !/drawEveningThought\(ctx, C\.cx, C\.cy/.test(src("evening.js")));
if (fails.length) (console.log(`Failed: ${fails.join("; ")}`), process.exit(1));
console.log("thought-cards checks passed");
