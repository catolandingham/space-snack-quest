/**
 * Chapter 3's two games open, and Zip does not call security.
 *   node tests/ch3-play.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9180, name: "ch3-play" });
const src = readFileSync(join(root, "src", "game", "25-capture.js"), "utf8");
g.check("Zip does not call security", !src.includes('sSec("zip"'));

const { ctx, page, errors } = await g.open("?ch=1", { width: 390, height: 844 });
for (let i = 0; i < 10; i++) await page.evaluate(() => window.__ss && window.__ss.tick(0.05));

async function openAndSkip(id) {
  const opened = await page.evaluate((beat) => {
    window.__pieceDone = 0;
    return window.SSQ.beat(beat).open(() => { window.__pieceDone = 1; });
  }, id);
  g.check(id + " opens", opened === true);
  let api = null;
  for (let i = 0; i < 40 && !api; i++) {
    await sleep(100);
    api = await page.evaluate(() => {
      const f = document.getElementById("ssq-piece");
      const canvas = f && f.contentDocument && f.contentDocument.querySelector("canvas");
      return !!(canvas && canvas.__pieceApi && canvas.__pieceApi.click);
    });
  }
  g.check(id + " has a skip", api === true);
  await page.evaluate(() => document.getElementById("ssq-piece").contentDocument.querySelector("canvas").__pieceApi.click("skip"));
  await sleep(200);
  const done = await page.evaluate(() => window.__pieceDone === 1 && !document.getElementById("ssq-piece"));
  g.check(id + " skip returns to the story", done === true);
}

await openAndSkip("ch3-riddles");
await openAndSkip("ch3-rope");
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("ch3-play");
