/**
 * Fixer 2, 2026-11-28 (an outside check): on the Day 2 evening at home the Guardians' little box, put down on the floor
 * after the bite (evening.js S().box "floor"), was drawn over the room after the people, so over Mops wherever he stood.
 * It is now in the room's one back-to-front list at its own floor line (room-model.js addDepthSource; evening.js
 * homeFloorBox), like the bucket and the crate:
 *   1. Mops standing in front of it (feet below its bottom, y 486) sorts after it: drawn over it.
 *   2. Mops standing behind it (feet above its bottom) sorts before it: drawn under it.
 *   SSQ_PORT_OFFSET=4700 node tests/evening-floor-box.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const g = await startGame({ port: 9881, name: "evening-floor-box" });
const { page, errors, ctx } = await g.open("?beat=evening:39", { width: 375, height: 812 });
await page.evaluate(() => window.__ss.lockedReady);
const r = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening");
  B.jump("crate");
  for (let i = 0; i < 400 && !(n.ctrl && !n.cur && !n.q.length); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
  const st = n.ch1Evening;
  st && (st.box = "floor");
  // the room's back-to-front list (60-frame-draw.js sorts it by feet with the people): the box's own item
  const c2 = document.querySelector("canvas").getContext("2d");
  const items = window.SSQ.depthItems([], null, null, c2);
  const box = items.filter((q) => q.y === 486);
  const order = (moY) => [...items.map((q) => ({ y: q.y, who: q.y === 486 ? "box" : "thing" })), { y: moY, who: "mops" }].sort((a, b) => a.y - b.y).map((q) => q.who).filter((w) => w !== "thing");
  // drawn in that list: the frame draws it (its record), and the room's draw after the people does not
  n.moPose = "stand";
  n.mo.x = 640;
  n.mo.y = 474;
  ss.tick(0.02);
  ss.drawFrame();
  const drew = B.debug().drew || {};
  return { room: n.room, step: st && st.step, boxState: st && st.box, n: box.length, drewBox: !!drew.floorBox, behind: order(474), front: order(540) };
});
g.check("the box on the floor is one item in the room's back-to-front list, at its floor line (y 486), and drawn there", r.room === "closet" && r.boxState === "floor" && r.n === 1 && r.drewBox, r);
g.check("1. Mops in front of the box (feet below its bottom) is drawn after it, over it", r.front.join() === "box,mops", r.front);
g.check("2. Mops behind the box (feet above its bottom) is drawn before it, under it", r.behind.join() === "mops,box", r.behind);
g.check("the room's draw after the people no longer paints the floor box (evening.js drawHome)", !/if \(s\.box === "floor"\) drawGuardiansBox/.test(readFileSync(join(root, "src", "modules", "evening.js"), "utf8")));
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await ctx.close();
await g.finish("evening-floor-box");
