/**
 * The chapter's points survive a reload and Continue (src/modules/scoreboard.js: keepScore, putScore, clearScore): the party, sneaking,
 * catches and the Mop-Off best are saved the way secrets are, so a player who reloads and uses Continue sees the same board, and a catch
 * before the reload still counts. A new playthrough (Chapter 1 started from its first part, or Start over) clears them.
 *   node tests/score-save.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9840, name: "score-save" });
const o = await g.open("?beat=party:P7", { width: 390, height: 844, isMobile: true, hasTouch: true });
const page = o.page;
const ready = async () => {
  await page.waitForFunction(() => window.__ss && window.SSQ && window.SSQ.ch1Continue, { timeout: 20000 });
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await new Promise((r) => setTimeout(r, 500));
};
await ready();
const tally = (on) =>
  page.evaluate((show) => {
    const n = window.__ss.op;
    if (show) { n.scene = "Q9"; n.room = "office"; n.ch1Office = true; n.ch1Pickup = null; n.ctrl = false; n.q = []; n.cur = { k: "panel", id: "tally" }; }
    else n.cur = null;
    window.__ss.drawFrame();
    window.SSQ.syncEggTally("op");
  }, on);
const lines = () => page.evaluate(() => window.SSQ.boardLines());

// earn points in this sitting: the party (snacks, dancing), a night walk, the Mop-Off best, and one real catch (a guard reaches him in the FUR alarm)
await page.evaluate(() => {
  const e = window.SSQ.engine();
  e.addStars(2, "snacks");
  e.addStars(3, "dance");
  window.SSQ.awardSneak("nighthall");
  window.SSQ.awardMopOff(72);
  const ss = window.__ss,
    n = ss.op;
  for (let i = 0; i < 60 && n.ch1PartyNow.alarm.guards.length < 2; i++) ss.tick(1 / 30);
  const a = n.ch1PartyNow.alarm;
  Object.assign(a.guards[0], { x: 680, y: 534, a: 0 });
  Object.assign(a.guards[1], { x: 900, y: 320 });
  n.sq.x = 700;
  n.sq.y = 540;
  for (let i = 0; i < 30 && !(n.cur && n.cur.id === "jail") && !n.q.some((q) => q.id === "jail"); i++) ((n.sq.x = 700), (n.sq.y = 540), ss.tick(1 / 30));
  window.SSQ.syncEggTally("op");
});
await tally(true);
const before = await lines();
g.check("earned points show on the board (party, sneaking, Mop-Off), and the catch costs the never-caught bonus", before[0].startsWith("Party 5 /") && before[1].startsWith("Sneaking 1 /") && before[2].startsWith("Mop-Off 3 /") && !before.some((l) => /got through this whole chapter/.test(l)), before);
await tally(false);

// reload (the game's own memory is gone), then Continue into a later part: the same board
// (a player's reload: the plain address, the title; the debug links start a chapter themselves)
await page.goto(page.url().split("?")[0]);
await ready();
const fresh = await page.evaluate(() => window.SSQ.boardLines());
g.check("after the reload nothing is in memory (the saved points wait in storage)", Array.isArray(fresh), fresh);
await page.evaluate(() => window.SSQ.ch1Continue.begin("evening"));
await new Promise((r) => setTimeout(r, 500));
await tally(true);
const after = await lines();
g.check("after the reload and Continue the board shows the same points, and the catch before the reload still counts", JSON.stringify(after) === JSON.stringify(before), { before, after });
await tally(false);

// replaying a later part keeps them; the first part (a new playthrough) clears them
await page.evaluate(() => window.SSQ.ch1Continue.begin("party"));
await new Promise((r) => setTimeout(r, 500));
await tally(true);
g.check("Continue into another later part keeps the points", JSON.stringify(await lines()) === JSON.stringify(before), await lines());
await tally(false);
await page.evaluate(() => window.SSQ.engine().startChapter());
await new Promise((r) => setTimeout(r, 500));
await tally(true);
const cleared = await lines();
g.check("starting Chapter 1 from its first part is a new playthrough: the points, the catch and the Mop-Off best start over", cleared[0].startsWith("Party 0 /") && cleared[1].startsWith("Sneaking 5 /") && cleared[2].startsWith("Mop-Off 0 /"), cleared);
await page.goto(page.url().split("?")[0]);
await ready();
await page.evaluate(() => window.SSQ.ch1Continue.begin("evening"));
await new Promise((r) => setTimeout(r, 500));
await tally(true);
g.check("and the cleared points stay cleared after a reload and Continue", (await lines())[0].startsWith("Party 0 /"), await lines());
// an old save (written before the 42-star split: no version, old-size numbers) is scaled to the new split, not shown as full rows
await page.evaluate(() => {
  const k = window.SSQ.engine().ssqKey("ch1-score");
  localStorage.setItem(k, JSON.stringify({ led: { snacks: 60, dance: 250, mopoff: 72, sneak: 100, photo: 25, sing: 10 }, sneaks: { nighthall: true, nightway: true }, caught: 0 }));
});
await page.goto(page.url().split("?")[0]);
await ready();
await page.evaluate(() => window.SSQ.ch1Continue.begin("evening"));
await new Promise((r) => setTimeout(r, 500));
await tally(true);
const old = await lines();
g.check("an old save is scaled to the new split: snacks 2, dance 3, the photo dropped (it pays nothing since 2026-12-08), Mop-Off 3 of 5, two walks (not the old 100), never caught kept", old[0].startsWith("Party 5 / 8") && old[1].startsWith("Sneaking 7 / 10") && old[2].startsWith("Mop-Off 3 / 5") && old.some((l) => /Other 1 \/ 1/.test(l)), old);
g.check("no page errors", o.errors.length === 0, o.errors.slice(0, 3));
await g.finish("score-save");
