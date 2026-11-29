/**
 * Fix 37 (round 9, 2026-11-28): the speaker's sound waves "))" are painted into the locked hall picture v2. The hall v3
 * proposal (docs/picture-candidates/hall-room-empty-v3.png, tools/hall-v3-picture.mjs) has no waves and is the same
 * picture everywhere else, pixel for pixel. Until Brian's yes the game keeps v2; `?hallv3=1` on a local page swaps it in.
 *   node tests/hall-v3.mjs
 */
import { startGame } from "./game-page.mjs";
import { HALL_V3 } from "../src/modules/hall-v3.js";

const g = await startGame({ port: 9975, name: "hall-v3" });
const W = { x0: 940, x1: 962, y0: 134, y1: 182 }; // right of the speaker's right stub (tools/hall-v3-picture.mjs)
async function look(query) {
  const { page } = await g.open(query, { width: 1100, height: 800 });
  return page.evaluate(async (W) => {
    const load = async (src) => {
      const im = new Image();
      im.src = src;
      await im.decode();
      const cv = document.createElement("canvas");
      cv.width = im.naturalWidth;
      cv.height = im.naturalHeight;
      const ctx = cv.getContext("2d");
      ctx.drawImage(im, 0, 0);
      return ctx.getImageData(0, 0, cv.width, cv.height);
    };
    const v2 = await load("docs/locked-rooms/hall-room-empty-v2.png"),
      v3 = await load("docs/picture-candidates/hall-room-empty-v3.png");
    const darkIn = (d) => {
      let n = 0;
      for (let y = W.y0; y < W.y1; y++) for (let x = W.x0; x < W.x1; x++) {
        const i = (y * d.width + x) * 4;
        d.data[i] + d.data[i + 1] + d.data[i + 2] < 300 && n++;
      }
      return n;
    };
    let diffOutside = 0;
    for (let y = 0; y < v2.height; y++) for (let x = 0; x < v2.width; x++) {
      if (x >= 930 && x < 962 && y >= 134 && y < 182) continue;
      const i = (y * v2.width + x) * 4;
      (v2.data[i] !== v3.data[i] || v2.data[i + 1] !== v3.data[i + 1] || v2.data[i + 2] !== v3.data[i + 2]) && diffOutside++;
    }
    // the picture the older program would draw for the hall now
    const fake = new Image();
    let used = window.SSQ.nightPicture("hall", fake);
    for (let k = 0; k < 40 && used === fake; k++) (await new Promise((r) => setTimeout(r, 50)), (used = window.SSQ.nightPicture("hall", fake)));
    return { v2Dark: darkIn(v2), v3Dark: darkIn(v3), size: [v3.width, v3.height], diffOutside, swapped: used !== fake ? used.src.split("/").pop() : "" };
  }, W);
}
const off = await look("?ch=1");
g.check("v2 (locked) has the waves right of the speaker", off.v2Dark > 20, off);
g.check("v3 (proposed) has none there, same size", off.v3Dark === 0 && off.size.join("x") === "1280x830", off);
g.check("v3 is v2 pixel for pixel everywhere else", off.diffOutside === 0, off.diffOutside);
g.check("until Brian's yes the game keeps v2 (HALL_V3 off, no swap)", !HALL_V3 && off.swapped === "", off.swapped);
const on = await look("?ch=1&hallv3=1");
g.check("?hallv3=1 on a local page swaps in v3", on.swapped.startsWith("hall-room-empty-v3.png"), on.swapped);
await g.finish("hall-v3");
