/**
 * The opening card (Brian, 2026-12-08, "Opening card", for "make it clearer upfront why squatch needs to hide" 2026-11-30):
 * the very first card of a new Chapter 1 says why fur is not allowed, before the resort card and before the room.
 * - it is the first thing a new Chapter 1 shows, a card with the approved words, word for word,
 * - NEXT continues to the resort card, then "This is Squatch", then the quiet room,
 * - a chapter that starts again (startOpening) shows it again; a save or a debug link that opens mid-chapter does not,
 * - the card draws on the game's plain dark card with white words, and no yellow.
 *   node tests/opening-fur-card.mjs
 */
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { startGame, root } from "./game-page.mjs";

const WORDS = "On Stormtop Station, fur clogs the air scrubbers. So fur is not allowed. Not even a little.";
const g = await startGame({ port: 8990, name: "opening-fur-card" });
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "opening-fur-card");
mkdirSync(SHOTS, { recursive: true });

const cur = (page) => page.evaluate(() => { const c = window.__ss.op.cur; return c ? { k: c.k, id: c.id, text: c.text } : null; });
const next = (page) => page.evaluate(() => { const ss = window.__ss; ss.op.bt = 1; ss.opTap(); for (let i = 0; i < 3; i++) ss.tick(0.05); });

{
  const { ctx, page, errors } = await g.open("?ch=1", { width: 390, height: 844 });
  for (let i = 0; i < 5 && !(await cur(page)); i++) await page.evaluate(() => window.__ss.tick(0.05));
  const first = await cur(page);
  g.check("a new Chapter 1 shows a card first", !!first && first.k === "card", first);
  g.check("its words are Brian's approved line, word for word", !!first && first.text === WORDS, first && first.text);
  const px = await page.evaluate(() => {
    const ss = window.__ss;
    for (let i = 0; i < 3; i++) ss.tick(0.05);
    const cv = document.querySelector("canvas"), c = cv.getContext("2d"), d = c.getImageData(0, 0, cv.width, cv.height).data;
    let yellow = 0;
    for (let i = 0; i < d.length; i += 4) d[i] > 200 && d[i + 1] > 180 && d[i + 2] < 90 && yellow++;
    return { bg: Array.from(c.getImageData(5, 5, 1, 1).data).slice(0, 3), yellow };
  });
  g.check("it is the game's plain dark card (#1e2430)", px.bg.join() === [0x1e, 0x24, 0x30].join(), px);
  g.check("no yellow on it", px.yellow === 0, px);
  await page.screenshot({ path: join(SHOTS, "opening-card-390x844.png") });
  await next(page);
  const second = await cur(page);
  g.check("NEXT continues to the resort card", !!second && second.k === "card" && second.id === "jupiter", second);
  await next(page);
  const third = await cur(page);
  g.check('then "This is Squatch"', !!third && third.id === "squatch", third);
  await next(page);
  const fourth = await cur(page);
  g.check("then the quiet room (it waits for the tap)", !!fourth && fourth.k === "wait", fourth);
  // The chapter starts again (the same start a restart uses): the card comes back first.
  await page.evaluate(() => window.__ss.startOpening());
  for (let i = 0; i < 5; i++) await page.evaluate(() => window.__ss.tick(0.05));
  const again = await cur(page);
  g.check("a chapter that starts again shows the card again", !!again && again.text === WORDS, again);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}
{
  // A debug link that opens Day 2 (a save loaded mid-chapter is the same: nothing calls the morning's start).
  const { ctx, page } = await g.open("?beat=day2");
  const seen = [];
  for (let i = 0; i < 60; i++) {
    await page.evaluate(() => window.__ss.tick(0.05));
    const c = await cur(page);
    c && c.text && seen.push(c.text);
  }
  g.check("a Chapter 1 that opens mid-chapter (?beat=day2) never shows the opening card", !seen.includes(WORDS), seen);
  await ctx.close();
}
{
  const { ctx, page } = await g.open("?ch=1");
  await page.evaluate(() => { const ss = window.__ss; ss.op.q = []; ss.op.cur = null; ss.ch1JumpBeat(22); });
  const seen = [];
  for (let i = 0; i < 60; i++) {
    await page.evaluate(() => window.__ss.tick(0.05));
    const c = await cur(page);
    c && c.text && seen.push(c.text);
  }
  g.check("jumping to a later beat never shows the opening card", !seen.includes(WORDS), seen);
  await ctx.close();
}
await g.finish("opening-fur-card");
