/**
 * Fix 38 (round 9; Brian 2026-11-28: "review the whole corners not efficient thing ... there's not messiness on the
 * floor like there was after the party. By the way, it doesn't need to be as messy as the party."). In 36b the party
 * hall has a light night mess; the robots' lanes clean it in strips as they mop; the corners stay dirty; while Mops says
 * "You missed a corner." the dirty corner nearest the robot glows soft white, and only then.
 *   node tests/night-mess.mjs
 */
import { startGame } from "./game-page.mjs";
import { NIGHT_MESS, messLeft, nearestCorner } from "../src/modules/night-mess.js";
import { HALL_SNEAK } from "../src/modules/loading-bay-place.js";

// the rules on their own: a robot that has mopped its whole lane cleans every bit in it, never a corner
const swept = HALL_SNEAK.lanes.map((L, i) => ({ lane: i, x: L.x0, swept: [L.x0, L.x1] }));
const corners = NIGHT_MESS.filter((m) => m.corner);
const g = await startGame({ port: 9977, name: "night-mess" });
g.check("light: a few bits, three of them corners", NIGHT_MESS.length <= 12 && corners.length === 3, NIGHT_MESS.length);
g.check("every lane mopped end to end: only the corners are left", JSON.stringify(messLeft(swept, HALL_SNEAK.lanes)) === JSON.stringify(corners), messLeft(swept, HALL_SNEAK.lanes));
g.check("nothing mopped yet: all of it is there", messLeft([], HALL_SNEAK.lanes).length === NIGHT_MESS.length);
g.check("every corner is out of every lane", corners.every((m) => HALL_SNEAK.lanes.every((L) => Math.abs(m.y - L.y) >= 20 || m.x < L.x0 - 12 || m.x > L.x1 + 12)));

const PHONE = { width: 812, height: 375, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const { page } = await g.open("?beat=evening:37", PHONE);
await new Promise((r) => setTimeout(r, 900));
const r = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    bay = window.SSQ.beat("ch1-bay");
  const run = (secs, until, each) => {
    for (let i = 0; i < secs * 20; i++) {
      if (until && until()) return true;
      each && each();
      n.cur && (n.cur.k === "bub" || n.cur.k === "card") && (n.bt || 0) > 0.6 && ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
    return until ? !!until() : true;
  };
  (n.q = []), (n.cur = null), ss.ch1JumpBeat(37), ss.tick(0.05);
  (n.sq.x = 60), (n.sq.y = 330);
  run(30, () => bay.active() && n.ctrl && !n.cur && n.room === "hall");
  const h = () => n.ch1Bay.hall;
  ss.drawFrame();
  const out = { first: h().messLeft };
  // he waits by the doorway while the robots mop (Mops out of their way)
  (n.mo.x = 900), (n.mo.y = 330);
  for (let i = 0; i < 200; i++) ((n.sq.x = 850), (n.sq.y = 320), ss.tick(0.05));
  ss.drawFrame();
  out.later = h().messLeft;
  out.swept = h().robots.map((q) => q.swept);
  // the corner exchange: a robot meets Mops in its lane
  const rb = h().robots[1];
  h().blockedSaid = false;
  (n.mo.x = rb.x + rb.dir * 40), (n.mo.y = rb.y);
  const said = [];
  for (let i = 0; i < 200 && !out.glowAt; i++) {
    ss.tick(0.05);
    ss.drawFrame();
    n.cur && n.cur.b && said.push(n.cur.b.text);
    if (n.cur && n.cur.b && n.cur.b.text === "You missed a corner.") out.glowAt = h().cornerGlow, (out.robotAt = { x: rb.x, y: rb.y });
    n.cur && n.cur.b && n.cur.b.text !== "You missed a corner." && (n.bt || 0) > 0.6 && ((n.bt = 1), ss.opTap());
  }
  // before the line no glow; after it, gone
  (n.bt = 1), ss.opTap();
  for (let i = 0; i < 4; i++) ss.tick(0.05);
  out.after = h().cornerGlow;
  out.said = said.filter((t, i, a) => a.indexOf(t) === i);
  return out;
});
g.check("in 36b the hall shows the light mess at first (all but what a robot stands on)", r.first >= NIGHT_MESS.length - 2, r.first);
g.check("as the robots mop, their lanes clean in strips; the corners stay", r.later < r.first && r.later >= 3, { later: r.later, swept: r.swept });
const want = r.robotAt && nearestCorner(r.robotAt);
g.check('while Mops says "You missed a corner." the dirty corner nearest the robot glows', !!r.glowAt && !!want && r.glowAt.x === want.x && r.glowAt.y === want.y, r);
g.check("the glow is gone after the line", !r.after, r.after);
await g.finish("night-mess");
