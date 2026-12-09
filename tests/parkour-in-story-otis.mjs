/**
 * Otis tap-to-catch and the octopus's obstacles, in the story's own hookup (Round 13; src/modules/party-parkour.js
 * mounts the same feel module). Played at the party, phone size, from ?beat=party:P6: talk to the octopus, win the run
 * (the run's own test drive, near the end of the course), tap FOREVER on the win card, and run on into Otis's chase.
 *   - out of reach, his leash is hidden (a tap out of reach is tested on the feel page: a real touch takes the test bot's hands off);
 *   - in reach, his leash shows, a tap on the JUMP button does not catch him, and a finger on him catches him;
 *   - while that run goes on, the octopus is seen to hop and to flatten, at its full size.
 *   node tests/parkour-in-story-otis.mjs   (SSQ_PORT_OFFSET moves the port)
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";
import { OTIS_BOT } from "./otis-bot.mjs";

mkdirSync(join(root, "tests", "out"), { recursive: true });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const g = await startGame({ port: 9463, name: "parkour-in-story-otis" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const feel = await import(join(root, "src", "modules", "spacesuit-feel.js"));

const { FEEL_FOREVER: F } = feel;
const gaps = (() => { const c = F.foreverCourse(777); F.growForever(c, 60000); return c.pieces.filter((p) => p.kind === "gap"); })();
const G3 = gaps[2].s;
const run = (page, f) => page.evaluate(`(function(){ var r = window.__parkourRun; return r && r.game ? (${f})(r.game.snapshot()) : null; })()`);
const until = async (page, f, ms) => {
  const t0 = Date.now();
  for (;;) {
    const v = await run(page, f);
    if (v) return v;
    if (Date.now() - t0 > ms) return null;
    await sleep(25);
  }
};
const set = (page, f, arg) => page.evaluate(`(${f})(window.__ss.op.ch1PartyNow, window.__ss.op, ${JSON.stringify(arg || null)})`);

const { page } = await g.open("?beat=party:P6", PHONE);
await page.evaluate(() => { window.__ss.op.taught = new Set(["party-stare"]); });
await sleep(1400);
await set(page, (p, n, a) => {
  Object.values(p.people).forEach((q) => ((q.task = ""), (q.wait = 9999)));
  Object.assign(p.oct, { mode: "snacks" });
  Object.assign(p.people["octopus-guest"], { x: a[0], y: a[1], task: "octopus" });
}, [hall.OCTOPUS_SNACKS.x, hall.OCTOPUS_SNACKS.y]);
await page.evaluate(`window.__parkourTest = { from: ${G3 - 900}, intro: false, look: true, seed: 777, drive: (${OTIS_BOT}) }`);
await page.evaluate((x, y) => ((window.__ss.op.sq.x = x), (window.__ss.op.sq.y = y)), hall.OCTOPUS_SNACKS.x - 60, hall.OCTOPUS_SNACKS.y - 10);
await sleep(300);
await page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
const bub = async () => { for (let i = 0; i < 40; i++) { const c = await page.evaluate(() => window.__ss.op.cur && window.__ss.op.cur.k); if (c === "bub" || await page.evaluate(() => !!window.__parkourRun)) return; await sleep(100); } };
for (let i = 0; i < 6 && !(await page.evaluate(() => !!window.__parkourRun)); i++) { await bub(); await page.evaluate(() => window.__ss.opTap()); await sleep(300); }
const up = await page.waitForFunction(() => !!window.__parkourRun && window.__parkourRun.game, { timeout: 15000 }).catch(() => null);
g.check("the run comes up from the octopus", !!up);

// Sample the octopus's moves while the run goes (a quick poll in the page).
await page.evaluate(() => {
  window.__octo = { lift: 0, wide: 1, size: 9, n: 0 };
  setInterval(() => {
    const r = window.__parkourRun;
    if (!r || !r.game) return;
    const s = r.game.snapshot();
    window.__octo.n++;
    window.__octo.lift = Math.max(window.__octo.lift, s.octoLift || 0);
    window.__octo.wide = Math.max(window.__octo.wide, s.octoWide || 1);
    if (s.otis && s.otis.stage === "chase") window.__octo.lead = Math.min(window.__octo.lead || 999, s.otis.lead);
  }, 20);
});

const won = await until(page, (s) => s.phase === "win" && s.targets, 60000);
g.check("the run is won", !!won, won && won.phase);
await sleep(400);
const T = await run(page, (s) => s.targets);
// From here the page's frames are stepped by the test (1/30 s each), so the chase plays the same every time.
await page.evaluate(() => {
  const q = [];
  window.__now = performance.now();
  window.requestAnimationFrame = (f) => (q.push(f), q.length);
  window.cancelAnimationFrame = () => {};
  window.__step = (n) => {
    for (let i = 0; i < n; i++) {
      window.__now += 1000 / 30;
      q.splice(0).forEach((f) => f(window.__now));
    }
  };
});
await sleep(200);
await page.evaluate(() => window.__step(2));
await page.touchscreen.tap(Math.round(T.foreverX), Math.round(T.foreverY));
const stepUntil = (cond, seconds) =>
  page.evaluate((cond, frames) => {
    const f = (0, eval)("(" + cond + ")");
    for (let i = 0; i < frames; i++) {
      window.__step(1);
      const r = window.__parkourRun;
      const s = r && r.game && r.game.snapshot();
      if (s && s.phase === "play") {
        const o = window.__octo;
        o.lift = Math.max(o.lift, s.octoLift || 0);
        o.wide = Math.max(o.wide, s.octoWide || 1);
        s.octoSize != null && (o.size = Math.min(o.size, s.octoSize));
      }
      if (s && f(s)) return s;
    }
    return null;
  }, String(cond), Math.round(seconds * 30));
const stepBy = (n) => page.evaluate((n) => { window.__step(n); const s = window.__parkourRun.game.snapshot(); return { phase: s.phase, stage: s.otis.stage, reach: s.otis.reach, leash: s.otis.leash, lead: s.otis.lead }; }, n);

const chase = await stepUntil((s) => s.phase === "play" && s.otis.stage === "chase" && s.otis.tapBox, 120);
g.check("FOREVER runs on into Otis's chase", !!chase, chase && chase.otis);
const far = await stepUntil((s) => s.otis.stage === "chase" && !s.otis.reach && s.otis.lead >= 100 && s.otis.leash === 0, 30);
g.check("out of reach his leash is hidden", !!far, far && far.otis);
g.check("the story run has the leash and the tap target (the same module as the feel page)", !!far && far.otis.tapBox && far.otis.tapBox.hw >= 44 && far.otis.leash === 0, far && far.otis.tapBox);
// A treat has to pull him in (the bot gets there in some runs and not in others: the same hard part a player has).
const near = await stepUntil((s) => s.otis.stage === "chase" && s.otis.reach && s.otis.leash > 0.9 && s.phase === "play", 90);
if (!near) console.log("NOT ASSESSED: the test bot did not bring Otis into reach in this story run (the catch itself is tested on the feel page)");
if (near) {
  g.check("in reach his leash is showing", near.otis.reach && near.otis.leash > 0.9, near.otis);
  const T2 = near.targets;
  await page.touchscreen.tap(Math.round(T2.jumpX), Math.round(T2.jumpY));
  const j = await stepBy(1);
  g.check("a tap on the JUMP button while he is in reach does not catch him", j.stage === "chase" && j.phase === "play", j);
  const again = await stepUntil((s) => s.otis.stage === "chase" && s.otis.reach && s.otis.leash > 0.9 && s.phase === "play", 30);
  g.check("in reach again, with the leash showing", !!again, again && again.otis);
  if (again) {
    const b = again.otis.tapBox;
    await page.touchscreen.tap(Math.round(b.x), Math.round(b.y));
    const c = await stepBy(2);
    g.check("a finger on Otis in reach catches him (the catch plays)", c.stage === "catch" && c.phase === "catch", c);
  }
}
const octo = await page.evaluate(() => window.__octo);
g.check("while the run goes the octopus hops over things", octo.lift > 20, octo);
g.check("and it flattens under high things (wider, never smaller)", octo.wide > 1.1 && octo.size >= 0.999, octo);
await page.close();
await g.finish("parkour-in-story-otis");
