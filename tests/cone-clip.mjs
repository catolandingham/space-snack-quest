/**
 * R9 (outside play review of main, 2026-11-28): on the Day 2 walk home, Mops's pink heart cone spilled past the right
 * wall into the grey round the picture. Every cone is clipped to the room picture's frame (src/modules/room-frame.js).
 *   1. Mops's warm heart cone, him by the right wall facing it (as on the walk home): the cone is pink just inside the
 *      wall, and the grey strip right of the frame, level with it, shows none of it (it matches the grey above).
 *   3. The frame numbers match the pictures as drawn: the frame's dark line is at x 30 and 930, y 47 and 616.
 *   SSQ_PORT_OFFSET=1700 node tests/cone-clip.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { ROOM_FRAME } = await import(pathToFileURL(join(root, "src", "modules", "room-frame.js")).href);
const g = await startGame({ port: 9787, name: "cone-clip" });
const { page, errors } = await g.open("?beat=bay:home", { width: 960, height: 900 });
await new Promise((r) => setTimeout(r, 900));
const r = await page.evaluate((F) => {
  const ss = window.__ss,
    n = ss.op,
    beat = window.SSQ.beat("ch1-bay"),
    cv = document.querySelector("canvas"),
    c = cv.getContext("2d"),
    k = cv.width / 960,
    out = {};
  const px = (x, y) => [...c.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3);
  let cone = null;
  for (let i = 0; i < 200 && !cone; i++) {
    n.cur && n.cur.b && ((n.bt = 1), ss.opTap());
    if (n.ctrl && !n.cur) {
      const b = n.ch1Bay;
      b.hidden = false;
      b.ball = false;
      n.sqPose = "stand";
      n.mo.x = 860;
      n.mo.y = 470;
      n.mo.f = 1;
      n.sq.x = 900;
      n.sq.y = 470;
    }
    ss.tick(0.05);
    ss.drawFrame();
    cone = ((beat.debug().drew || {}).cones || []).find((q) => q.hearts) || null;
  }
  out.found = !!cone;
  if (!cone) return out;
  // the cone runs right from Mops's eyes (about 70 to 110 px over his feet): pink just inside the wall, none past it
  const grey = px(945, 30);
  out.grey = grey;
  let worst = 0,
    pinkIn = 0;
  for (let y = 360; y < 420; y += 3) {
    for (let x = 934; x < 958; x += 3) {
      const p = px(x, y);
      worst = Math.max(worst, Math.abs(p[0] - grey[0]) + Math.abs(p[1] - grey[1]) + Math.abs(p[2] - grey[2]));
    }
    const q = px(915, y);
    q[0] > q[2] + 6 && pinkIn++;
  }
  out.worst = worst;
  out.pinkIn = pinkIn;
  out.room = n.room;
  return out;
}, ROOM_FRAME);
g.check("1. Mops's warm heart cone is drawn by the right wall, facing it: pink just inside the wall", r.found && r.pinkIn > 5, r);
g.check("1. the grey strip right of the frame, level with the cone, shows none of it", r.found && r.worst < 12, r);
g.check("3. the frame's inside sits just within the pictures' frame line (x 30 to 930, y 47 to 616)", ROOM_FRAME.x0 > 30 && ROOM_FRAME.x0 < 38 && ROOM_FRAME.x1 < 930 && ROOM_FRAME.x1 > 922 && ROOM_FRAME.y0 > 47 && ROOM_FRAME.y1 < 616, ROOM_FRAME);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("cone-clip");
