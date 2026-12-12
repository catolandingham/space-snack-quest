/**
 * They board Zip's pretzel ship, then the Chapter 2 tally can open Leg 2.
 * A robot plays it at 390x844 with real taps.
 *   node tests/ch2-ride.mjs
 */
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9140, name: "ch2-ride" });
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "ch2-ride");
mkdirSync(SHOTS, { recursive: true });

async function tap(page, id) {
  const box = await page.evaluate((name) => {
    const doc = document.getElementById("ssq-piece").contentDocument;
    const b = doc.getElementById(name);
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, hidden: b.hidden };
  }, id);
  g.check(id + " is a 44 px target", box.w >= 44 && box.h >= 44 && box.hidden === false, box);
  await page.mouse.click(box.x, box.y);
  await sleep(80);
}

const { ctx, page, errors } = await g.open("?ch=1", { width: 390, height: 844 });
for (let i = 0; i < 15; i++) await page.evaluate(() => window.__ss && window.__ss.tick(0.05));
const opened = await page.evaluate(() => {
  window.__rideDone = 0;
  return window.SSQ.beat("ch2-ride").open(() => { window.__rideDone = 1; });
});
g.check("Zip's ride opens", opened === true);
let piece = null;
for (let i = 0; i < 30 && !piece; i++) {
  await sleep(100);
  piece = await page.evaluate(() => {
    const f = document.getElementById("ssq-piece");
    const w = f && f.contentWindow;
    const canvas = w && w.document.querySelector("canvas");
    const st = canvas && canvas.__zip;
    if (!st) return null;
    const d = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let fur = 0, orange = 0, magenta = 0;
    for (let p = 0; p < d.length; p += 16) {
      const r = d[p], gch = d[p + 1], b = d[p + 2];
      if (r > 80 && r < 140 && gch > 40 && gch < 90 && b > 15 && b < 70) fur++;
      if (r > 180 && gch > 90 && gch < 170 && b < 90) orange++;
      if (r > 200 && gch < 40 && b > 200) magenta++;
    }
    return { step: st.step, fur, orange, magenta, own: w.__pieceOwn || 0 };
  });
}
g.check("the ship is on screen and Squatch is the game's drawing", !!piece && piece.step === "line" && piece.fur > 10 && piece.orange > 20 && piece.magenta === 0 && piece.own === 0, piece);
await page.screenshot({ path: join(SHOTS, "zip-ship-390x844.png") });
await tap(page, "next");
const boarded = await page.evaluate(() => document.getElementById("ssq-piece").contentWindow.document.querySelector("canvas").__zip.step);
g.check("NEXT shows the way onto the ship", boarded === "board", boarded);
await page.screenshot({ path: join(SHOTS, "zip-board-390x844.png") });
await tap(page, "board");
await page.screenshot({ path: join(SHOTS, "zip-aboard-390x844.png") });
await tap(page, "next");
await tap(page, "next");
g.check("boarding hands the story on", await page.evaluate(() => window.__rideDone === 1 && !document.getElementById("ssq-piece")));
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("ch2-ride");
