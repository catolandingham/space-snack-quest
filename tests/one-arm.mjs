/**
 * Round 9, fix 62 (Brian 2026-11-28): "the arm drawing of Sasquatch is apparently not very good" and "I think we
 * already have a good arm drawing for when he like puts stuff in the box. So we should just use that same drawing."
 * Every reaching close-up draws the home morning's PUT IN · box arm (home-morning-art.js furryArm): Day 2's cut-ins
 * (through bridge.drawPawArm; the old src/game drawPawArm is gone) and the evening's close-ups (evening-art.js
 * drawFurArm). Drawn here on a blank canvas, each shows that arm's look: the paw's three knuckles and its pale pad.
 *   node tests/one-arm.mjs
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const g = await startGame({ port: 9931, name: "one-arm" });
const game = readdirSync(join(root, "src", "game")).map((f) => readFileSync(join(root, "src", "game", f), "utf8")).join("\n");
g.check("the old close-up arm is gone from src/game (one arm drawing)", !/function drawPawArm/.test(game));
const { page } = await g.open("?beat=day2", { width: 960, height: 640, deviceScaleFactor: 1 });
await new Promise((r) => setTimeout(r, 900));
const r = await page.evaluate(() => {
  const look = (draw) => {
    const cv = document.createElement("canvas");
    cv.width = 960;
    cv.height = 640;
    const c = cv.getContext("2d", { willReadFrequently: true });
    draw(c);
    const d = c.getImageData(0, 0, 960, 640).data;
    let fur = 0, pad = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d[i] - 0x6b) < 6 && Math.abs(d[i + 1] - 0x44) < 6 && Math.abs(d[i + 2] - 0x28) < 6) fur++;
      if (Math.abs(d[i] - 0xf4) < 6 && Math.abs(d[i + 1] - 0xc3) < 6 && Math.abs(d[i + 2] - 0x9a) < 6) pad++;
    }
    return { fur, pad };
  };
  return { day2: look((c) => window.SSQ.drawPawArm(c, { x: 480, y: 420 })) };
});
g.check("Day 2's cut-in arm is the PUT IN · box arm (its fur and its pale palm pad)", r.day2.fur > 4000 && r.day2.pad > 300, r);
const ev = readFileSync(join(root, "src", "modules", "evening-art.js"), "utf8");
g.check("the evening's close-up arm draws the same arm (drawFurArm hands to furryArm)", /export function drawFurArm[\s\S]{0,400}furryArm\(ctx/.test(ev));
await g.finish("one-arm");
