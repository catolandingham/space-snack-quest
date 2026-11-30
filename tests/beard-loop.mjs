/**
 * The morning's beard close-up must not glitch (Brian 2026-11-29: "1 second before this, it appears to glitch slightly").
 * Mops's head, horns and body jumped about 5 px right and up where the dunk picture handed over to the wringing picture
 * (and where a loop restarts): the dunk stood at a lean of 0.04 and the wringing picture at 0.06. Mops's drawn position is
 * sampled every frame (60 a second) across two dunk loops, the hand-over and two wringing loops; the first difference
 * of his position between frames must stay smooth: no frame may jump more than 1.5 px away from the step before it.
 *   SSQ_PORT_OFFSET=7600 node tests/beard-loop.mjs
 */
import { join } from "node:path";
import { build } from "esbuild";
import { startGame, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const g = await startGame({ port: 9794, name: "beard-loop" });
const bundle = (await build({ stdin: { contents: `import * as C from ${JSON.stringify(M("cutaway.js"))}; window.__C = C;`, resolveDir: root }, bundle: true, write: false, format: "iife" })).outputFiles[0].text;
const { page, errors } = await g.open("?beat=morning", { width: 390, height: 844 });
await page.evaluate(bundle);
const r = await page.evaluate(() => {
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 640;
  const ctx = c.getContext("2d"),
    eng = window.SSQ.engine(),
    C = window.__C,
    out = [];
  const frame = (panel, el, auto) => {
    C.drawCutaway(ctx, eng, { id: "beard", panel, el, auto }, { now: el });
    const m = C.lastCutaway().mops;
    return m && m.nose ? { x: m.nose.x, y: m.nose.y } : null;
  };
  // the dunk: two whole dunks (3.6 s, it plays by itself), then the wringing picture from its start: two loops (5.6 s)
  const seq = [];
  for (let t = 0; t < 3.6; t += 1 / 60) seq.push(frame(0, t, 3.6));
  for (let t = 0; t < 5.6; t += 1 / 60) seq.push(frame(1, t, 0));
  return seq;
});
const seq = r.filter(Boolean);
let worst = 0, at = -1, prev = null;
for (let i = 1; i < seq.length; i++) {
  const d = { x: seq[i].x - seq[i - 1].x, y: seq[i].y - seq[i - 1].y };
  if (prev) {
    const jump = Math.hypot(d.x - prev.x, d.y - prev.y);
    jump > worst && ((worst = jump), (at = i));
  }
  prev = d;
}
g.check("Mops's drawn position was sampled every frame across the dunk loops and the wringing loops", seq.length === r.length && seq.length > 500, { n: seq.length, of: r.length });
g.check("Mops's head, horns and body never jump: no frame moves more than 1.5 px away from the step before it, across two dunk loops, the hand-over and two wringing loops", worst <= 1.5, { worst: +worst.toFixed(2), frame: at });
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("beard-loop");
