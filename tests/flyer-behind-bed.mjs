/**
 * Brian, 2026-11-28: "look how he's got the poster, but it's showing in front of the bed rather than behind it"
 * (small win 6, yes 2026-12-04). The flyer in Squatch's paw at home is in the room's back-to-front list right after
 * him: when he stands behind the crate bed, the bed's front is drawn over the flyer.
 *   1. Behind the bed with the flyer in his paw: the bed's front (below its top rail) is the same pixels as with no
 *      flyer at all, so no flyer is drawn over it. (On the old build the flyer's corner was drawn over the bed.)
 *   2. In front of the bed with the flyer in his paw: the flyer is drawn (pixels differ from no flyer).
 *   SSQ_PORT_OFFSET=1240 SSQ_SHOTS=<folder> node tests/flyer-behind-bed.mjs
 */
import { startGame } from "./game-page.mjs";
import { mkdirSync } from "node:fs";

const g = await startGame({ port: 9775, name: "flyer-behind-bed" });
const SHOTS = process.env.SSQ_SHOTS;
SHOTS && mkdirSync(SHOTS, { recursive: true });
const { page, errors } = await g.open("?beat=party:P4", { width: 390, height: 844 });
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.evaluate(() => window.__ss.lockedReady);
// (every frame of one comparison is drawn inside one page call, so the room's own animation is the same in each)
const r = await page.evaluate(() => {
  const ss = window.__ss, n = ss.op, e = window.SSQ.engine(), p = n.ch1PartyNow;
  for (let i = 0; i < 3; i++) ss.tick(0.02);
  const grab = (x, y, flyer, rect) => {
    n.room = "closet"; e.set("sqPose", "stand"); p.pose = "stand"; p.flyer = flyer;
    e.place("sq", x, y);
    ss.drawFrame();
    const c = document.querySelector("canvas"), k = c.width / 960;
    return Array.from(c.getContext("2d").getImageData(rect[0] * k, rect[1] * k, rect[2] * k, rect[3] * k).data);
  };
  const diff = (a, b) => a.reduce((s, v, i) => s + (v !== b[i] ? 1 : 0), 0);
  // the bed's front: below its top rail, inside its width (the flyer's top may show above the rail, behind the bed)
  const BED = [100, 400, 170, 125], FRONT = [300, 480, 80, 100];
  grab(190, 470, null, BED);
  return {
    behind: diff(grab(190, 470, "paw", BED), grab(190, 470, null, BED)),
    front: diff(grab(330, 560, "paw", FRONT), grab(330, 560, null, FRONT)),
  };
});
g.check("behind the bed with the flyer in his paw, nothing of the flyer is drawn over the bed's front", r.behind === 0, r);
SHOTS && (await page.screenshot({ path: SHOTS + "/flyer-behind-bed.png" }));
g.check("in front of the bed with the flyer in his paw, the flyer is drawn", r.front > 200, r);
g.check("no page errors", errors.length === 0, errors);
await g.finish("flyer-behind-bed");
