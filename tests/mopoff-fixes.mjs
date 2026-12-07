/**
 * THE RETIRED OLD MOP-OFF (mopoff-game.js), opened with ?mopoff=1: the swipe-to-clean one is the default since Brian
 * 2026-11-30 (tests/mopoff-v2.mjs). Kept while the old one can still be opened for comparing.
 * Fix 47 (Brian, 2026-11-28, the Mop-Off, beat 44b), as it stands after fix 51 (the contest is a full-screen cutaway:
 * tests/mopoff-cutaway.mjs checks its line-wall): (b) no bars on the bay's wall any more (the scores are in the
 * cutaway). (c) the robots stay for the talk, then roll out through the left door. (d) both floors stay as the buzzer
 * left them. (e) the sides' words fade out at the buzzer.
 *   node tests/mopoff-fixes.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 8984, name: "mopoff-fixes" });
const setup = () => {
  const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-escape");
  ((n.q = []), (n.cur = null), (n.ch1Day2 = true), B.jump("mopoff"));
  for (let i = 0; i < 20; i++) ss.tick(1 / 30);
};

for (const [name, vp] of [["375", { width: 375, height: 812, isMobile: true, hasTouch: true }], ["1100", { width: 1100, height: 800 }]]) {
  const { page, ctx, errors } = await g.open("?ch=1&mopoff=1", vp);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(setup).then(() =>
    page.evaluate(() => {
      const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-escape"), S = () => n.ch1Escape, d = () => B.debug();
      const out = {};
      // the cutaway: start it, let the clock run out (he never moves), tap the card away
      const m = B.mopoff();
      B.mopoffTap("down", m.mops.x, m.mops.y);
      ss.drawFrame();
      out.during = { words: d().drew.floor.words, bars: !!d().drew.bars };
      for (let i = 0; i < 46 * 20 && B.mopoff().phase !== "over"; i++) ss.tick(0.05);
      for (let i = 0; i < 40 && !B.mopoff().closes; i++) ss.tick(0.05);
      B.mopoffTap("down", 20, 20);
      ss.tick(0.05);
      out.buzzStep = S().step;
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
  g.check(`${name}: (b) no bars on the bay's wall (fix 51: the scores are in the cutaway); the sides' words are up before the buzzer`, r.buzzStep === "buzzer" && r.during.words && !r.during.bars && !r.atBuzz.bars, r);
  g.check(`${name}: (e) they fade out at the buzzer, before the talk`, r.faded.words === false && r.faded.bars === false && r.faded.floor, r.faded);
  g.check(`${name}: (c) the robots are still there for the talk`, r.faded.robots === 3, r.faded);
  g.check(`${name}: (c)(d) after the talk the floor is still drawn and the robots roll out, then are gone`, r.homeStep === "homeward" && r.home0.floor && r.home0.robots === 3 && r.home1.robots === 3 && r.home2.floor && r.home2.robots === 0, { s: r.homeStep, h0: r.home0, h1: r.home1, h2: r.home2 });
  g.check(`${name}: (d) the mess and the sparkles are as the buzzer left them`, r.same.mess && r.same.sparkles, r.same);
  g.check(`${name}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await g.finish("mopoff-fixes");
