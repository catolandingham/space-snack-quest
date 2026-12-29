/**
 * Brian's 2026-11-13 gameplay: a story wait needs a tap.
 * (Zip's sight on the old pad is gone with the pad's free walk, 2026-12-23.)
 * The yellow arrow his Nov 13 ask put on story waits is gone, replaced by his newer words: 18a, 2026-11-23,
 * "I don't want next and tap here, just next", and his playthrough comment at the party, "The yellow
 * flashing light on the bottom right doesn't make sense". The NEXT button is the only cue now.
 *   node tests/brian-1113.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 8841, name: "brian-1113" });
const { ctx, page, errors } = await g.open("?ch=1");

const wait = await page.evaluate(() => {
  const ss = window.__ss;
  const n = ss.op;
  n.q = [];
  n.cur = { k: "wait", t: 9 };
  n.bt = 0;
  n.waitDone = false;
  n.q.push({ k: "do", f: () => (n.waitDone = true) });
  for (let i = 0; i < 40; i++) ss.tick(0.05);
  const held = n.cur && n.cur.k === "wait" && n.waitDone === false;
  ss.drawFrame();
  const cv = document.querySelector("canvas");
  const g2 = cv.getContext("2d", { willReadFrequently: true });
  let arrow = false;
  for (let y = cv.height - 110; y < cv.height - 40 && !arrow; y += 2) {
    for (let x = cv.width - 110; x < cv.width - 40; x += 2) {
      const px = g2.getImageData(x, y, 1, 1).data;
      if (px[0] > 200 && px[1] > 160 && px[2] < 80) arrow = true;
    }
  }
  n.bt = 1;
  ss.opTap();
  ss.tick(0.05);
  return { held, arrow, done: n.waitDone === true, cur: n.cur && n.cur.k };
});
g.check("a story wait does not end by itself", wait.held, wait);
g.check("the wait shows no yellow arrow and no words (Brian 18a: just NEXT)", !wait.arrow, wait);
g.check("a tap ends the story wait", wait.done && !wait.cur, wait);

await ctx.close();
g.check("no page errors", errors.length === 0, errors);
await g.finish("brian-1113");
