/**
 * Fix 8 (Brian, 2026-11-28: "we want the cones to show up when he gets close to them still, which happens during the
 * gameplay, but when he peeks out the door, it shows all the cones."). In the party's peek (P1, his head and paws in the
 * hall's doorway gap) only the glancer's cone is drawn (the one the teach card spotlights); every other guest's cone follows
 * the nearness rule as in play, so none shows from the door (Coordinator, Brian's direction 2026-11-28). Read from the cones the canvas really drew (window.__ss.conesDrawn).
 *   node tests/party-peek-cones.mjs
 */
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const watch = await import(join(root, "src", "modules", "party-watch.js"));
const g = await startGame({ port: 9901, name: "party-peek-cones" });
const { page, errors } = await g.open("?beat=party", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
await sleep(1400);
await page.evaluate(() => ((window.__ss.op.sq.x = 860), (window.__ss.op.sq.y = 480)));
for (let i = 0; i < 60 && !(await page.evaluate(() => window.__ss.op.act && window.__ss.op.act.verb === "PEEK")); i++) await sleep(100);
await page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
// Sample every frame while he is peeking in the hall.
const counts = new Set(),
  ids = new Set();
let peeked = 0;
for (let i = 0; i < 400 && peeked < 40; i++) {
  const r = await page.evaluate(() => {
    const n = window.__ss.op;
    return { room: n.room, pose: window.SSQ.beat("ch1-party").now().pose, x: n.sq.x, y: n.sq.y, cones: window.__ss.conesDrawn() };
  });
  if (r.room === "hall" && r.pose === "peek") {
    peeked++;
    counts.add(r.cones.length);
    r.cones.forEach((c) => ids.add(c.id));
  }
  await sleep(50);
}
g.check("he was seen peeking in the hall", peeked >= 10, peeked);
g.check("in the peek exactly one cone is drawn, the glancer's (the one the teach card spotlights)", counts.size === 1 && counts.has(1) && ids.size === 1 && ids.has("backpack"), [[...counts], [...ids]]);
g.check("no script errors", errors.length === 0, errors.slice(0, 3));
await g.finish("party-peek-cones");
