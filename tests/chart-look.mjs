/**
 * Fix 63 (round 9, Brian 2026-11-28: "good with making star cakes tappable"): on Day 2's home morning, at the lunch
 * step, the crayon chart over his bed is optional: a tap on the chart opens
 * the chart close up (the same drawing as on the wall); a tap closes it, Squatch says the chart's two lines in the room
 * (the home looks, home-looks.js, Brian 2026-11-30), and the morning goes on (still the lunch goal);
 * ↺ while it is open closes it. By the chart, LOOK · chart is on the big button (the lunch wins where both are in reach).
 *   node tests/chart-look.mjs
 */
import { startGame } from "./game-page.mjs";
import { homeLookLine } from "../src/modules/home-looks-lines.js";

const g = await startGame({ port: 9966, name: "chart-look" });
const { page, ctx, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true });
await page.evaluate(() => window.__ss.lockedReady);
const r = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    H = window.SSQ.beat("ch1-home-morning");
  const tick = (s = 0.05) => ss.tick(s);
  const view = () => document.querySelector('canvas[aria-label="chart"]');
  const out = {};
  ss.ch1JumpBeat(22);
  H.jump("lunch");
  tick(0.3);
  out.chip0 = n.ch1Chip;
  // far from it: the button offers the lunch, not the chart
  const offer = () => ss.offerNow() && ss.offerNow().verb + " · " + ss.offerNow().cap;
  out.farOffer = offer();
  // walk by the chart: LOOK · chart on the button
  n.sq.x = 330;
  n.sq.y = 385;
  tick();
  out.nearOffer = offer();
  // a tap on the chart itself opens it
  ss.drawFrame();
  ss.tapAt(270, 255, false);
  tick();
  out.open = !!view();
  out.drawn = window.SSQ.cakeChartDrawn ? window.SSQ.cakeChartDrawn() : null;
  // a tap closes it; his two lines in the room; the lunch goal again
  view().dispatchEvent(new PointerEvent("pointerdown", { clientX: 100, clientY: 100, pointerId: 1, bubbles: true }));
  tick();
  out.closed = !view();
  out.said = [];
  for (let i = 0; i < 2; i++) {
    out.said.push(n.cur && n.cur.b ? n.cur.b.text : null);
    n.bt = 1;
    ss.opTap();
    tick();
    tick();
  }
  out.chip1 = n.ch1Chip;
  out.ctrl = n.ctrl;
  // ↺ while it is open closes it
  ss.drawFrame();
  ss.tapAt(270, 255, false);
  tick();
  out.open2 = !!view();
  ss.sectionReset();
  for (let i = 0; i < 4; i++) tick();
  out.closedByReset = !view();
  return out;
});
g.check("far from it, the button is the lunch", /lunch/i.test(r.farOffer || ""), r);
g.check("by the chart the button offers LOOK · chart (optional; the lunch wins where both are in reach); the goal stays the lunch", r.nearOffer === homeLookLine("button-chart") && r.chip0 === r.chip1, r);
g.check("a tap on the chart opens it close up", r.open, r);
g.check("a tap closes it; he says the chart's two lines in the room; then he can move again", r.closed && r.said[0] === homeLookLine("sq-chart-1") && r.said[1] === homeLookLine("sq-chart-2") && r.ctrl, r);
g.check("it opens again; ↺ closes it", r.open2 && r.closedByReset, r);
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("chart-look");
