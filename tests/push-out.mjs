/**
 * Round 9, the push-out side and 58 (src/modules/room-model.js pushOut, called by the engine's R0 after every step of a
 * walker's own walk). Brian 2026-11-28: "when Squatch walks up behind the bucket, rather than it stopping him, he can just
 * kind of walk over it and it glitches ... It depends what side you're on ... what his angle of approach is", and "you can
 * walk right through the janitor coming out of the office."
 *   1. The rule alone: a walk into a thin box from each of four sides and four diagonals ends on the side it came from
 *      (at a slant he slides along the side he met, at his walking pace).
 *   2. In the game, every solid of the home room (the bed, the bucket, the desk ...) and the hallway (the bucket by Mops):
 *      walked at from four sides and four diagonals in 4 px steps, through the engine's own push-out: no step moves him
 *      more than a step (nothing pops him through), and straight at it he never ends on its far side.
 *   3. Squatch walking into Mops (standing or walking) stops at his feet box: their feet never closer than APART.
 *   SSQ_PORT_OFFSET=1700 node tests/push-out.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const RM = await import(pathToFileURL(join(root, "src", "modules", "room-model.js")).href);
const g = await startGame({ port: 9767, name: "push-out" });
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

// ---------- 1. the rule alone ----------
{
  const thin = { x0: 100, x1: 200, y0: 100, y1: 116 },
    bad = [];
  for (const [dx, dy] of DIRS) {
    const c = { x: 150, y: 108 },
      at = { x: c.x - dx * 90, y: c.y - dy * 30 },
      from = { ...at };
    for (let i = 0; i < 60; i++) {
      const prev = { ...at };
      at.x += dx * 4;
      at.y += dy * 4;
      const p = RM.blockedAt([thin], at.x, at.y) ? RM.backOut([thin], prev, at) : null;
      p && ((at.x = p.x), (at.y = p.y));
    }
    // (the far side: past the box's middle on the axis he walked along)
    const far = (dy && Math.sign(at.y - c.y) === dy && Math.abs(at.y - c.y) > 8 && at.x > thin.x0 && at.x < thin.x1) || (!dy && Math.sign(at.x - c.x) === dx && at.y > thin.y0 && at.y < thin.y1);
    far && bad.push({ dir: [dx, dy], from, at });
  }
  g.check("the rule: a walk into a thin box from 4 sides and 4 diagonals never comes out of its far side", bad.length === 0, bad);
}

// ---------- 2 and 3. in the game ----------
const { page, errors } = await g.open("?ch=1", { width: 375, height: 812 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
const walkAt = (room) =>
  page.evaluate(
    ([room, DIRS]) => {
      const ss = window.__ss,
        n = ss.op,
        E = window.SSQ.engine();
      if (room === "passage") {
        n.q = [];
        n.cur = null;
        ss.ch1JumpBeat(22);
        window.SSQ.beat("ch1-lunch").jump("give");
        for (let i = 0; i < 160 && !(n.ctrl && !n.cur && !n.q.length); i++) ss.tick(0.05);
      }
      n.moPose = "hidden";
      n.sqPose = "stand";
      const solids = E.roomSolids().filter((b) => b && !b.person && b.x1 - b.x0 < 400 && b.y1 - b.y0 < 300),
        bounds = E.roomBounds(),
        out = { room: E.room(), solids: solids.length, bad: [], ids: solids.map((b) => b.id || [b.x0, b.y0].join(",")) };
      const inB = (x, y) => x >= bounds.x0 && x <= bounds.x1 && y >= bounds.y0 && y <= bounds.y1;
      for (const b of solids) {
        const c = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 },
          hx = (b.x1 - b.x0) / 2,
          hy = (b.y1 - b.y0) / 2;
        for (const [dx, dy] of DIRS) {
          const start = { x: c.x - dx * (hx + 30), y: c.y - dy * (hy + 20) };
          if (!inB(start.x, start.y) || solids.some((q) => start.x > q.x0 && start.x < q.x1 && start.y > q.y0 && start.y < q.y1)) continue;
          window.SSQ.pushOut("sq", { ...start }, E.roomSolids()); // (a clear place to start from)
          const at = { ...start };
          window.SSQ.pushOut("sq", at, E.roomSolids());
          let jump = 0;
          for (let i = 0; i < Math.ceil((2 * (hx + hy) + 60) / 4); i++) {
            const was = { ...at };
            at.x += dx * 4;
            at.y += dy * 4;
            if (!inB(at.x, at.y)) break;
            window.SSQ.pushOut("sq", at, E.roomSolids());
            jump = Math.max(jump, Math.hypot(at.x - was.x, at.y - was.y));
          }
          // (no step moves him further than a step: nothing pops him through or round a thing)
          jump > 6.5 && out.bad.push({ box: [b.x0, b.y0, b.x1, b.y1], dir: [dx, dy], start, jump: +jump.toFixed(1) });
          // (straight at it: he stops on the side he came from)
          if (dx && dy) continue;
          // the far side of the thing: beyond its middle along the way he walked, and level with it
          const fx = dx ? Math.sign(at.x - c.x) === dx && Math.abs(at.x - c.x) > hx && at.y > b.y0 && at.y < b.y1 : false,
            fy = dy ? Math.sign(at.y - c.y) === dy && Math.abs(at.y - c.y) > hy && at.x > b.x0 && at.x < b.x1 : false;
          (fx || fy) && out.bad.push({ box: [b.x0, b.y0, b.x1, b.y1], dir: [dx, dy], start, at: { x: Math.round(at.x), y: Math.round(at.y) } });
        }
      }
      return out;
    },
    [room, DIRS],
  );
for (const room of ["closet", "passage"]) {
  const r = await walkAt(room);
  g.check(`${r.room}: walked at every solid (${r.ids.join(" ")}) from 4 sides and 4 diagonals, no pop through, never out the far side`, r.solids > 0 && r.bad.length === 0, r.bad.slice(0, 6));
}
const apart = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    E = window.SSQ.engine(),
    out = [];
  n.moPose = "stand";
  for (const walking of [false, true]) {
    n.mo.walking = walking;
    const m = E.pos("mops"),
      at = { x: m.x - 150, y: m.y };
    window.SSQ.pushOut("sq", at, []);
    let min = 9;
    for (let i = 0; i < 60; i++) {
      at.x += 4;
      window.SSQ.pushOut("sq", at, []);
      min = Math.min(min, Math.hypot((at.x - m.x) / 50, (at.y - m.y) / 22));
    }
    out.push({ walking, min: +min.toFixed(2) });
  }
  n.mo.walking = false;
  return out;
});
g.check("Squatch walking into Mops (standing, and walking) stops at his feet: never closer than their two feet boxes", apart.every((q) => q.min >= 0.99), apart);
g.check("no page errors", errors.length === 0, errors);
await page.close();
await g.finish("push-out");
