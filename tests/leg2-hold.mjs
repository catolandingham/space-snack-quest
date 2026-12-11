/**
 * Leg 2 is Zip's pretzel-ship hold: a warm cabin, an orange ship, and no goat line.
 * A robot plays it at 390x844.
 *   node tests/leg2-hold.mjs
 */
import { join } from "node:path";
import { mkdirSync, readFileSync } from "node:fs";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9160, name: "leg2-hold" });
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "leg2-hold");
mkdirSync(SHOTS, { recursive: true });
const src = readFileSync(join(root, "ship", "leg2.html"), "utf8");
g.check("the lost-game line does not call him a goat", src.includes('gameLost: "I win this one, kiddo."') && !src.includes("The goat stays champion!"));

const { ctx, page, errors } = await g.open("?ship=2", { width: 390, height: 844 });
let leg = null;
for (let i = 0; i < 40 && !leg; i++) {
  await sleep(100);
  leg = await page.evaluate(() => {
    const f = document.getElementById("ssq-ship-leg");
    const canvas = f && f.contentDocument && f.contentDocument.querySelector("canvas");
    return canvas && canvas.__leg ? canvas.__leg.phase : null;
  });
}
g.check("Leg 2 opens on the takeoff", leg === "takeoff", leg);
await sleep(1200);
await page.screenshot({ path: join(SHOTS, "takeoff-390x844.png") });
const ship = await page.evaluate(() => {
  const canvas = document.getElementById("ssq-ship-leg").contentDocument.querySelector("canvas");
  const d = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
  let orange = 0;
  for (let p = 0; p < d.length; p += 16) {
    const r = d[p], gch = d[p + 1], b = d[p + 2];
    if (r > 180 && gch > 90 && gch < 190 && b < 100) orange++;
  }
  return orange;
});
g.check("the ship leaving the lot is pretzel orange", ship > 20, ship);

await page.evaluate(() => {
  const canvas = document.getElementById("ssq-ship-leg").contentDocument.querySelector("canvas");
  canvas.__leg.phase = "cabin";
  canvas.__leg.t = 4;
});
await sleep(200);
await page.screenshot({ path: join(SHOTS, "hold-390x844.png") });
const hold = await page.evaluate(() => {
  const canvas = document.getElementById("ssq-ship-leg").contentDocument.querySelector("canvas");
  const d = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
  let tan = 0, sea = 0;
  for (let p = 0; p < d.length; p += 24) {
    const r = d[p], gch = d[p + 1], b = d[p + 2];
    if (r > 200 && gch > 160 && gch < 220 && b > 120 && b < 180) tan++;
    if (r > 140 && r < 190 && gch > 180 && b > 170) sea++;
  }
  const skip = canvas.__leg.buttons.find((b) => b.id === "skip");
  return { tan, sea, skipH: skip ? skip.h : 0, phase: canvas.__leg.phase };
});
g.check("the cabin is the warm hold, not the sea-green gas ship", hold.phase === "cabin" && hold.tan > 500 && hold.sea < hold.tan / 10, hold);
g.check("SKIP is a 44 px target", hold.skipH >= 44, hold);
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("leg2-hold");
