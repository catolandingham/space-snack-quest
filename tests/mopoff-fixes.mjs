/**
 * Fix 47 (Brian, 2026-11-28, the Mop-Off, beat 44b): (a) the painted line is a wall for Mops while the contest runs, and
 * flashes when he pushes on it; the buzzer lifts it. (b) nothing at the top overlaps (the goal chip, the two bars) at
 * 375 and 1100 px wide. (c) the robots stay for the talk, then roll out through the left door. (d) both floors stay as
 * the buzzer left them. (e) the sides' words and the two bars fade out at the buzzer.
 *   node tests/mopoff-fixes.mjs
 */
import { startGame, sleep } from "./game-page.mjs";

const g = await startGame({ port: 8984, name: "mopoff-fixes" });
const setup = () => {
  const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-escape");
  ((n.q = []), (n.cur = null), (n.ch1Day2 = true), B.jump("mopoff"));
  for (let i = 0; i < 20; i++) ss.tick(1 / 30);
};

for (const [name, vp] of [["375", { width: 375, height: 812, isMobile: true, hasTouch: true }], ["1100", { width: 1100, height: 800 }]]) {
  const { page, ctx, errors } = await g.open("?ch=1", vp);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(setup).then(() =>
    page.evaluate(() => {
      const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-escape"), S = () => n.ch1Escape, d = () => B.debug();
      const out = {};
      // (a) push against the line from his side
      ss.drawFrame();
      ss.tapAt(300, 500, false);
      let minX = 999;
      for (let i = 0; i < 400 && (n.walkTo || i < 30); i++) (ss.tick(0.05), (minX = Math.min(minX, n.mo.x)));
      out.minX = Math.round(minX);
      out.flashed = S().bumpAt != null;
      out.solidIn = B.solids().some((b) => b.x0 <= 470 && b.x1 >= 470);
      ss.drawFrame();
      out.during = { words: d().drew.floor.words, bars: !!d().drew.bars };
      // the buzzer
      S().ct = 44.99;
      ss.tick(0.05);
      ss.tick(0.05);
      out.buzzStep = S().step;
      out.solidAfter = B.solids().some((b) => b.x0 <= 470 && b.x1 >= 470);
      ss.drawFrame();
      out.atBuzz = { words: d().drew.floor.words, bars: !!d().drew.bars };
      const mess = Object.values(S().floor.dirt).reduce((a, b) => a + b, 0);
      for (let i = 0; i < 40; i++) ss.tick(0.05);
      ss.drawFrame();
      out.faded = { words: d().drew.floor.words, bars: !!d().drew.bars, floor: !!d().drew.floor, robots: d().drew.robots };
      // the talk, then home: step through the talk quickly
      const was = { mess, sparkles: S().floor.sparkles.length };
      for (let i = 0; i < 1500 && S().step !== "homeward"; i++) { ss.tick(0.05); n.bt = 1; (n.cur || n.q.length) && ss.opTap(); }
      out.homeStep = S().step;
      ss.drawFrame();
      out.home0 = { floor: !!d().drew.floor, robots: d().drew.robots };
      for (let i = 0; i < 20; i++) ss.tick(0.1);
      ss.drawFrame();
      out.home1 = { floor: !!d().drew.floor, robots: d().drew.robots };
      for (let i = 0; i < 40; i++) ss.tick(0.1);
      ss.drawFrame();
      out.home2 = { floor: !!d().drew.floor, robots: d().drew.robots, step: S().step };
      out.same = { mess: Object.values(S().floor.dirt).reduce((a, b) => a + b, 0) === was.mess, sparkles: S().floor.sparkles.length === was.sparkles };
      return out;
    }),
  );
  g.check(`${name}: (a) the line stops him (he stays on the goat side) and the line flashed`, r.minX > 473 && r.flashed && r.solidIn, r);
  g.check(`${name}: (a) after the buzzer the line no longer blocks`, r.buzzStep === "buzzer" && !r.solidAfter, r);
  g.check(`${name}: (e) the sides' words and the bars are up before the buzzer`, r.during.words && r.during.bars, r.during);
  g.check(`${name}: (e) they fade out at the buzzer, before the talk`, r.faded.words === false && r.faded.bars === false && r.faded.floor, r.faded);
  g.check(`${name}: (c) the robots are still there for the talk`, r.faded.robots === 3, r.faded);
  g.check(`${name}: (c)(d) after the talk the floor is still drawn and the robots roll out, then are gone`, r.homeStep === "homeward" && r.home0.floor && r.home0.robots === 3 && r.home1.robots === 3 && r.home2.floor && r.home2.robots === 0, { s: r.homeStep, h0: r.home0, h1: r.home1, h2: r.home2 });
  g.check(`${name}: (d) the mess and the sparkles are as the buzzer left them`, r.same.mess && r.same.sparkles, r.same);
  // (b) nothing at the top overlaps: the HUD boxes against the two bars
  await page.evaluate(setup);
  await page.evaluate(() => { window.__ss.drawFrame(); });
  await sleep(300);
  const lay = await page.evaluate(() => {
    const c = [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0], cr = c.getBoundingClientRect(), k = cr.width / 960;
    const B = window.SSQ.beat("ch1-escape").place.MOPOFF.board;
    const board = { x0: cr.left + B.x0 * k, x1: cr.left + B.x1 * k, y0: cr.top + B.y0 * k, y1: cr.top + B.y1 * k };
    const boxes = ["ss-chapter", "ss-reset", "ss-sound", "ss-stars", "ss-chip", "ss-count", "ss-tank", "ss-pop", "ss-face-squatch", "ss-face-mops"].map((id) => {
      const el = document.getElementById(id);
      if (!el || getComputedStyle(el).display === "none") return null;
      const r = el.getBoundingClientRect();
      return r.width ? { id, x0: r.left, x1: r.right, y0: r.top, y1: r.bottom } : null;
    }).filter(Boolean);
    const cx = document.createElement("canvas").getContext("2d");
    cx.font = "900 18px system-ui, -apple-system, sans-serif";
    return { board, boxes, sparkleW: cx.measureText("SPARKLE").width, labelRoom: 112 - 12 - 14 };
  });
  const hit = lay.boxes.filter((b) => Math.min(b.x1, lay.board.x1) - Math.max(b.x0, lay.board.x0) > 0.5 && Math.min(b.y1, lay.board.y1) - Math.max(b.y0, lay.board.y0) > 0.5);
  g.check(`${name}: (b) no HUD box (goal chip, buttons) overlaps the two bars`, hit.length === 0, { hit, board: lay.board });
  g.check(`${name}: (b) the bar labels fit before the bars`, lay.sparkleW <= lay.labelRoom, lay);
  g.check(`${name}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await g.finish("mopoff-fixes");
