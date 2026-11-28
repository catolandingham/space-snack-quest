/**
 * Fix 23 (Brian, 2026-11-28: "double check that the return button actually does something"). The ↺ only fires after a
 * 0.75 second hold. (1) Holding the real button restarts the step in each Chapter 1 section (party, home, bay,
 * evening, escape, pickup). (2) While held a ring fills around it; a quick tap gives a short partial ring and a wiggle;
 * a full hold clears the ring. (3) The button stays a 44 px target clear of the sound button.
 *   node tests/restart-ring.mjs
 */
import { startGame, sleep } from "./game-page.mjs";
import { ringStep } from "../src/modules/restart-ring.js";

const g = await startGame({ port: 8994, name: "restart-ring" });

// the plain numbers
{
  const st = { peak: 0, was: false, wig: 0 };
  const a = ringStep(st, { on: true, t: 0.375, fired: false }, 1 / 60);
  g.check("half the hold is half the ring", Math.abs(a.fill - 0.5) < 0.01 && !a.wiggle, a);
  const b = ringStep(st, { on: false, t: 0.375, fired: false }, 1 / 60);
  g.check("a tap leaves a partial ring and a wiggle", b.fill >= 0.4 && b.wiggle > 0.9, b);
  ringStep(st, { on: false, t: 0.375, fired: false }, 1);
  const c = ringStep(st, { on: false, t: 0.375, fired: false }, 1);
  g.check("the tap's ring is gone after the wiggle", c.fill === 0 && c.wiggle === 0, c);
  const d = ringStep({ peak: 0, was: true, wig: 0 }, { on: false, t: 0.8, fired: true }, 1 / 60);
  g.check("a full hold clears the ring (the restart ran)", d.fill === 0 && d.wiggle === 0, d);
}

const SECTIONS = [["party P2", "party:P2"], ["home", 22], ["bay", 33], ["evening", 42], ["escape", 47], ["pickup", 53]];
const phone = { width: 375, height: 812, isMobile: true, hasTouch: true };
const ringInfo = (page) =>
  page.evaluate(() => {
    const b = document.getElementById("ss-reset"), r = document.getElementById("ss-reset-ring");
    const m = r && /(\d+)deg/.exec(r.style.background);
    const br = b.getBoundingClientRect(), sr = document.getElementById("ss-sound").getBoundingClientRect();
    return { shown: !!r && r.style.display !== "none", deg: m ? +m[1] : 0, tf: b.style.transform, w: br.width, h: br.height, apart: sr.left >= br.right - 0.5 || sr.right <= br.left + 0.5 };
  });
const fire = (page, type) => page.evaluate((t) => document.getElementById("ss-reset").dispatchEvent(new PointerEvent(t, { bubbles: true })), type);

for (const [label, setUp] of SECTIONS) {
  const { page, ctx } = await g.open("?ch=1", phone);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate((u) => {
    const ss = window.__ss, n = ss.op;
    ((n.q = []), (n.cur = null));
    String(u).startsWith("party:") ? window.SSQ.beat("ch1-party").jump(u.slice(6)) : ss.ch1JumpBeat(u);
    for (let i = 0; i < 10; i++) ss.tick(1 / 30);
    Object.assign(n, { q: [], cur: null, ctrl: true, sqPose: "stand", walkTo: null });
    ss.ch2.resetHold = null;
    window.__start = { step: n.ch1Step || "", scene: n.scene, x: Math.round(n.sq.x) };
    n.sq.x += n.sq.x < 480 ? 200 : -200;
    window.__moved = Math.round(n.sq.x);
  }, setUp);
  // a quick tap: partial ring, wiggle, then gone, and nothing restarted
  await fire(page, "pointerdown");
  await sleep(250);
  const mid = await ringInfo(page);
  await fire(page, "pointerup");
  await sleep(120);
  const tap = await ringInfo(page);
  await sleep(900);
  const after = await ringInfo(page);
  g.check(`${label}: held ring fills partway`, mid.shown && mid.deg > 30 && mid.deg < 330, mid);
  g.check(`${label}: a tap leaves a partial ring and a wiggle`, tap.shown && tap.deg > 30 && !!tap.tf, tap);
  g.check(`${label}: the ring clears after the tap, and the button stays 44 px clear of the sound button`, !after.shown && after.w >= 44 && after.h >= 44 && after.apart, after);
  // a full hold restarts the step
  await fire(page, "pointerdown");
  await sleep(1100);
  const r = await page.evaluate(() => ({ x: Math.round(window.__ss.op.sq.x), moved: window.__moved, start: window.__start, scene: window.__ss.op.scene }));
  await fire(page, "pointerup");
  await sleep(100);
  g.check(`${label}: holding ↺ restarts this part (back where it began, same scene)`, r.x !== r.moved && r.scene === r.start.scene, r);
  g.check(`${label}: no ring after the restart`, !(await ringInfo(page)).shown);
  await ctx.close();
}
await g.finish("restart-ring");
