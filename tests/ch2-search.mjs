/**
 * Mops writes the soup note, and the pump bell replaces the song lure.
 * Phone size 390x844.
 *   node tests/ch2-search.mjs
 */
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9130, name: "ch2-search" });
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "ch2-search");
mkdirSync(SHOTS, { recursive: true });

async function openPiece(page, id, flag) {
  const opened = await page.evaluate((name, flagName) => {
    window[flagName] = 0;
    return window.SSQ.beat(name).open(() => { window[flagName] = 1; });
  }, id, flag);
  let ready = null;
  for (let i = 0; i < 40 && !ready; i++) {
    await sleep(100);
    ready = await page.evaluate(() => {
      const f = document.getElementById("ssq-piece");
      const w = f && f.contentWindow;
      const canvas = w && w.document.querySelector("canvas");
      const api = canvas && canvas.__pieceApi;
      if (!api || (typeof api.stop !== "function" && typeof api.click !== "function" && typeof api.quit !== "function")) return null;
      return { strip: !!w.document.getElementById("ssq-strip") };
    });
  }
  return { opened, ready };
}

const { ctx, page, errors } = await g.open("?ch=1", { width: 390, height: 844 });
for (let i = 0; i < 15; i++) await page.evaluate(() => window.__ss && window.__ss.tick(0.05));

const note = await openPiece(page, "ch2-note", "__noteDone");
g.check("the soup note opens for Mops to write", note.opened === true && !!note.ready && note.ready.strip === false, note);
await page.screenshot({ path: join(SHOTS, "soup-note-390x844.png") });
await page.evaluate(() => document.getElementById("ssq-piece").contentWindow.document.querySelector("canvas").__pieceApi.quit({ won: false, passed: true, points: 0 }));
for (let i = 0; i < 10; i++) await page.evaluate(() => window.__ss.tick(0.05));
g.check("SKIP leaves the soup note", await page.evaluate(() => window.__noteDone === 1 && !document.getElementById("ssq-piece")));

const bell = await openPiece(page, "ch2-bell", "__bellDone");
g.check("the pump bell opens instead of a song", bell.opened === true && !!bell.ready && bell.ready.strip === false, bell);
await page.screenshot({ path: join(SHOTS, "pump-bell-390x844.png") });
await page.evaluate(() => document.getElementById("ssq-piece").contentWindow.document.querySelector("canvas").__pieceApi.click("skip"));
for (let i = 0; i < 10; i++) await page.evaluate(() => window.__ss.tick(0.05));
g.check("SKIP leaves the pump bell", await page.evaluate(() => window.__bellDone === 1 && !document.getElementById("ssq-piece")));
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("ch2-search");
