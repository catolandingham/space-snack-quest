/**
 * Squatch's paw on the beard (Brian 2026-11-29: "shouldn't it show ... Squatch's paw, the same one we use for other scenes,
 * reaching in and squeezing the beard if you click on it?"). In the wringing picture, a player's tap on the glowing beard
 * makes the game's one close-up arm (home-morning-art.js furryArm, tests/one-arm.mjs) reach in from the right and squeeze
 * the beard; the water squirts only as it squeezes (cause before effect). The squirt by itself after 3 s has no paw.
 *   SSQ_PORT_OFFSET=7600 node tests/beard-paw.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";
import { startGame, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const { PAW } = await import(M("cutaway.js"));
const g = await startGame({ port: 9796, name: "beard-paw" });
const bundle = (await build({ stdin: { contents: `import * as C from ${JSON.stringify(M("cutaway.js"))}; window.__C = C;`, resolveDir: root }, bundle: true, write: false, format: "iife" })).outputFiles[0].text;
const { page, errors } = await g.open("?beat=morning", { width: 390, height: 844 });
await page.evaluate(bundle);
const r = await page.evaluate((PAW) => {
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 640;
  const ctx = c.getContext("2d", { willReadFrequently: true }),
    eng = window.SSQ.engine(),
    C = window.__C,
    T0 = 1; // the tap, one second into the picture
  const near = (d, i, [r, g2, b], tol = 6) => Math.abs(d[i] - r) < tol && Math.abs(d[i + 1] - g2) < tol && Math.abs(d[i + 2] - b) < tol;
  const look = (byPlayer, ps) => {
    const el = T0 + ps,
      at = T0 + (byPlayer ? PAW.lead : 0);
    C.drawCutaway(ctx, eng, { id: "beard", panel: 1, el }, { now: el, squirt: { at, start: T0, byPlayer } });
    const d = ctx.getImageData(0, 0, 960, 640).data,
      o = { fur: 0, pad: 0, water: 0, furMinX: 9999, beard: 0, beardX0: 9999, beardX1: 0, paw: C.lastPaw() };
    for (let y = 150; y < 560; y++)
      for (let x = 0; x < 960; x++) {
        const i = (y * 960 + x) * 4;
        if (near(d, i, [0x6b, 0x44, 0x28]) && x > 440) (o.fur++, (o.furMinX = Math.min(o.furMinX, x)));
        if (near(d, i, [0xf4, 0xc3, 0x9a]) && x > 440) o.pad++;
        if (y < 430 && x > 500 && near(d, i, [0x8f, 0xdc, 0xff], 8)) o.water++;
        if (y === 380 && near(d, i, [0xf4, 0xf5, 0xf8], 5)) (o.beard++, (o.beardX0 = Math.min(o.beardX0, x)), (o.beardX1 = Math.max(o.beardX1, x)));
      }
    return o;
  };
  return { before: look(true, -0.1), reach: look(true, 0.15), squeeze: look(true, 0.4), water: look(true, PAW.lead + 0.2), gone: look(true, PAW.lead + PAW.hold + PAW.away + 0.2), self: look(false, 0.4), selfWater: look(false, 0.2) };
}, PAW);
g.check("before the tap there is no paw", r.before.fur === 0 && r.before.paw && r.before.paw.in === 0, r.before);
g.check("after the tap the paw reaches in from the right (fur and the pale pad of the one close-up arm), its tip coming nearer the beard", r.reach.fur > 300 && r.squeeze.fur > r.reach.fur && r.reach.furMinX > r.squeeze.furMinX && r.squeeze.pad > 0, { reach: r.reach, squeeze: r.squeeze });
g.check("the paw squeezes: the beard is narrower at the squeeze than before the tap", r.squeeze.beard > 0 && r.before.beard > 0 && r.squeeze.beard < r.before.beard, { before: r.before.beard, squeeze: r.squeeze.beard });
g.check("cause before effect: no water while the paw reaches and squeezes, water flies as it squeezes", r.reach.water === 0 && r.squeeze.water === 0 && r.water.water > 100, { reach: r.reach.water, squeeze: r.squeeze.water, water: r.water.water });
g.check("the paw goes back out after the water", r.gone.fur === 0, r.gone);
g.check("the squirt by itself (nobody tapped) has no paw: water at once, no arm", r.self.fur === 0 && r.selfWater.water > 100, { self: r.self.fur, water: r.selfWater.water });
const src = readFileSync(M("morning.js"), "utf8");
g.check("a player's tap (pictureTap) squirts with the paw and calls the egg hook; the 3 s wait squirts without", /squirt\(m, c, true\)/.test(src) && /squirt\(m, cu, false\)/.test(src) && /beardSqueezedByPlayer\(\)/.test(src) && /byPlayer && beardSqueezedByPlayer/.test(src));
g.check("the paw is the game's one close-up arm (furryArm), not a new drawing", /furryArm\(ctx, paw, PAW\.from\)/.test(readFileSync(M("cutaway.js"), "utf8")));
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("beard-paw");
