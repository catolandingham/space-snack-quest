/**
 * Dish Rush is the kitchen wash: Squatch scrubs, Mops cooks, ORDERS is dark ink.
 * Phone size 390x844.
 *   node tests/ch2-diner.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9120, name: "ch2-diner" });
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "ch2-diner");
mkdirSync(SHOTS, { recursive: true });
const kitchen = readFileSync(join(root, "src", "game", "25-capture.js"), "utf8");
g.check("the old kitchen no longer paints an orange NEXT or a second COOK button", !kitchen.includes('g("NEXT"') && !kitchen.includes('g("COOK"') && kitchen.includes('g("ORDERS", 650, 72, 16, "#1e2430"'));

const { ctx, page, errors } = await g.open("?ch=1", { width: 390, height: 844 });
for (let i = 0; i < 20; i++) await page.evaluate(() => window.__ss && window.__ss.tick(0.05));
const opened = await page.evaluate(() => {
  window.__dinerDone = 0;
  return window.SSQ.beat("ch2-diner").open(() => { window.__dinerDone = 1; });
});
g.check("Dish Rush opens", opened === true);
let piece = null;
for (let i = 0; i < 40 && !piece; i++) {
  await sleep(100);
  piece = await page.evaluate(() => {
    const f = document.getElementById("ssq-piece");
    const w = f && f.contentWindow;
    const canvas = w && w.document.querySelector("canvas");
    const api = canvas && canvas.__pieceApi;
    if (!api || typeof api.state !== "function") return null;
    const s = api.state();
    return { phase: s.phase, strip: !!w.document.getElementById("ssq-strip"), own: w.__pieceOwn || 0 };
  });
}
g.check("Dish Rush waits for the first scrub, with no pieces-site bar", !!piece && piece.phase === "ready" && piece.strip === false && piece.own === 0, piece);
await page.screenshot({ path: join(SHOTS, "dish-rush-390x844.png") });
await page.evaluate(() => document.getElementById("ssq-piece").contentWindow.document.querySelector("canvas").__pieceApi.stop());
for (let i = 0; i < 20; i++) await page.evaluate(() => window.__ss.tick(0.05));
g.check("SKIP ends the wash and the story can go on", await page.evaluate(() => window.__dinerDone === 1 && !document.getElementById("ssq-piece")));
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("ch2-diner");
