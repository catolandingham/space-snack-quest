/**
 * Chapter 3 opens with Zip finding them. Phone size, a real tap on NEXT.
 *   node tests/ch3-found.mjs
 */
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9170, name: "ch3-found" });
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "ch3-found");
mkdirSync(SHOTS, { recursive: true });

const { ctx, page, errors } = await g.open("?ch=3&debug=1", { width: 390, height: 844 });
for (let i = 0; i < 8; i++) {
  await page.keyboard.press("Enter");
  await sleep(80);
}
let piece = null;
for (let i = 0; i < 30 && !piece; i++) {
  await sleep(100);
  piece = await page.evaluate(() => {
    const f = document.getElementById("ssq-piece");
    const canvas = f && f.contentDocument && f.contentDocument.querySelector("canvas");
    if (!canvas) return null;
    const d = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let orange = 0, fur = 0, magenta = 0;
    for (let p = 0; p < d.length; p += 16) {
      const r = d[p], gch = d[p + 1], b = d[p + 2];
      if (r > 180 && gch > 90 && gch < 190 && b < 100) orange++;
      if (r > 80 && r < 150 && gch > 40 && gch < 100 && b > 15 && b < 80) fur++;
      if (r > 200 && gch < 40 && b > 200) magenta++;
    }
    return { orange, fur, magenta, own: f.contentWindow.__pieceOwn || 0 };
  });
}
g.check("Zip's hold is open and Squatch is the game's drawing", !!piece && piece.orange > 15 && piece.fur > 8 && piece.magenta === 0 && piece.own === 0, piece);
await page.screenshot({ path: join(SHOTS, "found-390x844.png") });
const box = await page.evaluate(() => {
  const b = document.getElementById("ssq-piece").contentDocument.getElementById("next");
  const r = b.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: r.height };
});
g.check("NEXT is a 44 px target", box.h >= 44, box);
await page.mouse.click(box.x, box.y);
await sleep(300);
let after = null;
for (let i = 0; i < 20; i++) {
  after = await page.evaluate(() => ({
    phase: window.__ss.ch3.phase,
    zip: window.__ss.ch3.zip,
    line: window.__ss.debugState(),
    piece: !!document.getElementById("ssq-piece"),
  }));
  if (after.phase === "p2") break;
  await page.keyboard.press("Enter");
  await sleep(200);
}
g.check("Mops can ask Zip, and he is already there", after.phase === "p2" && after.zip === true, after);
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("ch3-found");
