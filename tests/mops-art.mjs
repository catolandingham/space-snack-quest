/**
 * Mops's drawing (src/modules/mops-art.js, Brian 2026-11-28: the full set in the Employee of the Month look) keeps
 * every anchor point of the old drawing (the older program's Fe on feat/ch1-r9-fixes), because held items, the
 * snipped beard, bubbles and hearts are placed from them (Brian's hard rule):
 *   his feet and hooves: the four hoof marks where they were, standing and mid-step, the lowest point the same
 *   his mouth: the round "o" centred at (22, -24) (loading-bay.js mouthAt puts the pink slip there), the smile's ends
 *   his chin: the beard's top corners (14.5, -25) and (23.5, -25) (the snipped beard and the dirty beard start there),
 *     its end on the floor at y 2.5, its width inside the old beard's
 *   the top of his head: the head's top at y -36 (-30 with his head down), the horns' top at y -45 (ink to -47.3)
 * The old numbers below were measured from the old drawing at 10x (feat/ch1-r9-fixes, the same measuring code).
 * Also: Fe hands every drawing to window.SSQ.drawMopsArt, every pose draws, and with the module gone (no
 * SSQ.drawMopsArt) the older program still draws a plain Mops on the same feet.
 *   node tests/mops-art.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const g = await startGame({ port: 8979, name: "mops art" });
const FE = readFileSync(join(root, "src/game/60-frame-draw.js"), "utf8");
const ART = readFileSync(join(root, "src/modules/mops-art.js"), "utf8"),
  flat = ART.replace(/\s+/g, "");

g.check("Fe hands Mops to the module (window.SSQ.drawMopsArt), guarded, with a small fallback of its own", /window\.SSQ && window\.SSQ\.drawMopsArt\) return void window\.SSQ\.drawMopsArt\(/.test(FE));
// the anchors in the code: the old drawing's numbers, unchanged
g.check("code: the head is the old head's outline (fluff at 17, -29, radius 7)", ART.includes("mopsPuffPath(c, 17, -29 + A, 7, 7, 10, 1.6)"));
g.check("code: the horns' middle lines are the old ones (tops at 5, -44 and 27, -45)", flat.includes("[[13,-34],[10,-44],[5,-44],[2,-43],[3,-40]") && flat.includes("[[20,-35],[22,-45],[27,-45],[30,-44],[29,-41]"));
g.check("code: the smile and the round mouth are the old ones", ART.includes("smile: [19.5, -25 + A, 21.3, -23.4 + A, 23.2, -24.8 + A]") && ART.includes("mouth: [22, -24 + A, 1.4, 1.9]"));
g.check("code: the beard starts at the old chin corners (14.5 and 23.5 at y -25) and ends at the old points", ART.includes("top = -25 + A") && ART.includes("c.moveTo(14.5, top)") && ART.includes("x1 = 22.5 + (23.5 - 22.5) * (i / n)") && ART.includes("[22.5, -3]"));
g.check("code: the legs and hooves are the old strokes", ART.includes("P.St(T, -10, T + R, 0, 3.4,") && ART.includes("P.St(T + R * 0.75, -2.5, T + R, 0, 3.4, L.hoof, 0)"));

const { page, errors } = await g.open("?ch=1", { width: 1100, height: 800 });
const r = await page.evaluate(() => {
  const E = window.SSQ.engine(),
    K = 10,
    OX = 300,
    OY = 520;
  const draw = (o) => {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 600;
    const x = c.getContext("2d");
    E.drawMopsOn(x, OX, OY, K, { walk: 0, ...o });
    return x.getImageData(0, 0, 640, 600).data;
  };
  const U = (px, py) => [+((px - OX) / K).toFixed(2), +((py - OY) / K).toFixed(2)];
  const bbox = (d, test) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0, sx = 0, sy = 0;
    for (let y = 0; y < 600; y++)
      for (let x = 0; x < 640; x++) {
        const i = (y * 640 + x) * 4;
        if (test(d, i, x, y)) (n++, (sx += x), (sy += y), (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y)));
      }
    return n ? { min: U(x0, y0), max: U(x1 + 1, y1 + 1), mid: U(sx / n + 0.5, sy / n + 0.5), n } : null;
  };
  const hoof = (d, i) => d[i + 3] > 250 && Math.abs(d[i] - 0x4a) < 6 && Math.abs(d[i + 1] - 0x50) < 6 && Math.abs(d[i + 2] - 0x5c) < 6;
  const diff = (a, b) => (d, i) => Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 60;
  const at = (d, ux, uy) => {
    const i = (Math.round(OY + uy * K) * 640 + Math.round(OX + ux * K)) * 4;
    return [d[i], d[i + 1], d[i + 2], d[i + 3]];
  };
  const out = {};
  for (const [name, o] of [["stand", {}], ["walk", { walk: 1.2 }], ["headDown", { headDown: true }], ["sweep", { headDown: true, sweep: 3 }]]) {
    const d = draw(o),
      nb = draw({ ...o, noBeard: true }),
      mo = draw({ ...o, mouth: "o" }),
      A = o.headDown ? 6 : 0;
    out[name] = {
      whole: bbox(d, (d, i) => d[i + 3] > 200),
      hooves: [[-16, -9], [-9, -2], [2, 9], [9, 16]].map(([a, b]) => bbox(d, (d, i, x) => hoof(d, i) && x >= OX + a * K && x < OX + b * K)),
      beard: bbox(d, diff(d, nb)),
      mouthO: at(mo, 22, -24 + A),
      headTop: bbox(d, (d, i, x, y) => x >= OX + 15.5 * K && x < OX + 18.5 * K && d[i + 3] > 200 && y < OY - (30 - A) * K && d[i] > 230 && d[i + 1] > 230 && d[i + 2] > 230),
    };
  }
  // every pose draws through the module
  const poses = [{}, { f: -1 }, { walk: 1 }, { sway: 0.07, eyes: "closed" }, { eyes: "closed" }, { mouth: "o" }, { mouth: "open" }, { mouth: "o", headDown: true }, { headDown: true, sweep: 3 }, { noBeard: true, headDrop: 3.5 }, { eyes: "wide" }];
  const c = document.createElement("canvas").getContext("2d");
  out.names = poses.map((o) => window.SSQ.drawMopsArt(c, 50, 50, 1, o));
  // the fallback: the module's hand-over gone, the older program draws its own plain Mops
  const keep = window.SSQ.drawMopsArt;
  window.SSQ.drawMopsArt = null;
  let fb = null;
  try {
    const d = draw({});
    fb = { whole: bbox(d, (d, i) => d[i + 3] > 200), hooves: bbox(d, hoof) };
  } finally {
    window.SSQ.drawMopsArt = keep;
  }
  out.fallback = fb;
  return out;
});
const near = (a, b, t) => Math.abs(a - b) <= t;
const OLD = {
  stand: [[-12, -1.27], [-6, -1.28], [6, -1.49], [11.82, -1.37]],
  walk: [[-10.98, -1.85], [-7.51, -1.34], [7, -2.64], [10.52, -1.55]],
};
for (const p of ["stand", "walk"]) {
  const h = r[p].hooves;
  g.check(`feet (${p}): the four hooves where the old drawing has them (within 0.15 of his units)`, h.every((q, i) => q && near(q.mid[0], OLD[p][i][0], 0.15) && near(q.mid[1], OLD[p][i][1], 0.15)), h.map((q) => q && q.mid));
}
g.check("feet: his lowest point is the old one (y 3.7, the hooves' ink), standing and mid-step", ["stand", "walk", "headDown", "sweep"].every((p) => near(r[p].whole.max[1], 3.7, 0.1)), ["stand", "walk"].map((p) => r[p].whole.max));
g.check("the top of his head: the head's top at y -36 (-30 head down), as before", near(r.stand.headTop.min[1], -36, 0.15) && near(r.headDown.headTop.min[1], -30, 0.15), [r.stand.headTop.min, r.headDown.headTop.min]);
g.check("the top of his head: the horns' top at y -47.3 with their ink (-41.3 head down), as before", near(r.stand.whole.min[1], -47.3, 0.2) && near(r.headDown.whole.min[1], -41.3, 0.2), [r.stand.whole.min, r.headDown.whole.min]);
g.check("his size: as wide as before (x -23.2 to 31.5, within 0.6)", near(r.stand.whole.min[0], -23.2, 0.3) && near(r.stand.whole.max[0], 31.5, 0.6), [r.stand.whole.min, r.stand.whole.max]);
g.check("his mouth: the round \"o\" is ink at (22, -24) (the pink slip's anchor), head up and down", ["stand", "headDown"].every((p) => r[p].mouthO[3] > 250 && r[p].mouthO[0] < 60), [r.stand.mouthO, r.headDown.mouthO]);
g.check("his chin and beard: the beard ends on the floor at y 2.5 and stays inside the old beard's width (x 12.3 to 25.1, 0.3 either way)", ["stand", "walk", "headDown"].every((p) => near(r[p].beard.max[1], 2.5, 0.1) && r[p].beard.min[0] >= 12.0 && r[p].beard.max[0] <= 25.4), ["stand", "headDown"].map((p) => r[p].beard));
g.check("mopping: the beard's end swings as far as before (to x 26.7, within 0.5), its end on the floor", near(r.sweep.beard.max[0], 26.7, 0.5) && near(r.sweep.beard.max[1], 2.5, 0.1), r.sweep.beard);
g.check("every pose draws through the module", r.names.join(",") === "stand,stand,stand,asleep,asleep,mouth,mouth,mouth,head down,snipped,stand", r.names);
g.check("fallback (no module): the older program draws a plain Mops on the same feet, about the same size", r.fallback && near(r.fallback.whole.max[1], 3.7, 0.4) && r.fallback.whole.min[1] < -40 && r.fallback.whole.max[0] > 25, r.fallback);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("mops-art");
