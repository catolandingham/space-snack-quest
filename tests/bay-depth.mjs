/**
 * Round 9, GROUP A: the loading bay picture's own plant and bin are painted over whoever stands behind them
 * (src/modules/bay-depth.js; before, the bay's beats drew everyone over the finished picture, so Squatch walking behind
 * the plant was drawn on top of its leaves).
 *   1. The night bay of the escape (beat 49, escape.js; the day bay, the evening's night bay and pickup day put the same
 *      items in their lists): Squatch behind the plant and behind the bin: the leaves and the bin's rim where he stands
 *      look as in the picture with nobody there.
 *   2. In front of them, he is drawn over them (the same points change).
 *   SSQ_PORT_OFFSET=1700 node tests/bay-depth.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9791, name: "bay-depth" });
// (people in the bay are small: Squatch is about 55 px tall, so the points are low on the plant's leaves and the bin)
const points = { plant: [294, 322], bin: [212, 322] };
const behind = { plant: [296, 340], bin: [212, 340] };
const look = async (url, setup) => {
  const { page, errors } = await g.open(url, { width: 960, height: 900 });
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await new Promise((r) => setTimeout(r, 900));
  const r = await page.evaluate(
    ([P, BH, setup]) => {
      const ss = window.__ss,
        n = ss.op,
        cv = document.querySelector("canvas"),
        c = cv.getContext("2d"),
        k = cv.width / 960;
      const px = (x, y) => [...c.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3);
      const d = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
      for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length); i++) (n.cur && n.cur.b && ((n.bt = 1), ss.opTap()), ss.tick(0.05));
      setup && new Function("n", setup)(n);
      const out = { room: n.room, bare: {}, behind: {}, front: {} };
      // the picture with nobody near: Squatch far right
      const at = (p) => {
        n.sq.x = p[0];
        n.sq.y = p[1];
        n.sqPose = "stand";
        n.moPose = "hidden";
        n.ch1Bay && ((n.ch1Bay.hidden = false), (n.ch1Bay.ball = false));
        ss.drawFrame();
      };
      at([620, 560]);
      for (const id of Object.keys(P)) out.bare[id] = px(...P[id]);
      window.SSQ.bayDepthDrawn && window.SSQ.bayDepthDrawn();
      for (const id of Object.keys(P)) {
        at(BH[id]);
        out.behind[id] = d(px(...P[id]), out.bare[id]);
      }
      out.drawn = window.SSQ.bayDepthDrawn ? [...new Set(window.SSQ.bayDepthDrawn())] : [];
      // in front: feet below the floor line (346, 350), his body over the same point
      for (const id of Object.keys(P)) {
        at([BH[id][0], 366]);
        out.front[id] = d(px(...P[id]), out.bare[id]);
      }
      return out;
    },
    [points, behind, setup || ""],
  );
  await page.close();
  return { r, errors };
};
const day = await look("?beat=escape:grab");
g.check("the night bay is up", day.r.room === "hangar", day.r);
g.check("1. behind the plant, its leaves where he stands look as with nobody there", day.r.behind.plant < 30, day.r);
g.check("1. behind the bin, its rim where he stands looks as with nobody there", day.r.behind.bin < 30, day.r);
g.check("2. in front of them he is drawn over them", day.r.front.plant > 60 && day.r.front.bin > 60, day.r);
g.check("1. the bay's plant and bin were painted again", day.r.drawn.includes("plant") && day.r.drawn.includes("bin"), day.r.drawn);
g.check("day: no page errors", day.errors.length === 0, day.errors.slice(0, 3));
await g.finish("bay-depth");
