/**
 * r9 fix 29 (Brian 2026-11-28: "When he's hiding behind the bar... all of a sudden he can roll when he's in a ball
 * shape. I don't think we want him to be able to do that."): ducked behind the snack counter, the stick leaves his
 * position as it is; the first push stands him up where he is, and only then does he walk.   node tests/duck-hold.mjs
 */
import { startGame } from "./game-page.mjs";
const g = await startGame({ port: 9937, name: "duck-hold" });
const { page } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
const r = await page.evaluate(async () => {
  const ss = window.__ss, n = ss.op, beat = window.SSQ.beat("ch1-lunch"), out = {};
  const st = () => beat.debug().state || {};
  const tick = (s) => { for (let i = 0; i < Math.round(s / 0.05); i++) ss.tick(0.05); };
  n.q = []; n.cur = null;
  ss.ch1JumpBeat(27);
  tick(0.3);
  out.before = { pose: st().pose, ctrl: n.ctrl, x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
  const key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: "ArrowLeft", key: "ArrowLeft", bubbles: true }));
  key("keydown");
  tick(0.05);
  out.push1 = { pose: st().pose, x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
  tick(0.5);
  out.later = { pose: st().pose, x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
  key("keyup");
  return out;
});
const s = r.before, p = r.push1;
g.check("starts ducked at the counter with control", s.pose === "ducked" && s.ctrl, r);
g.check("29: the first push of the stick leaves his position unchanged (no rolling)", p.x === s.x && p.y === s.y, r);
g.check("29: the first push stands him up where he is", p.pose === "stand", r);
g.check("29: then he walks", r.later.x !== s.x, r);
await page.close();
await g.finish("duck-hold");
