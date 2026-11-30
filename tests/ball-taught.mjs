/**
 * ROLL · ball never shows until the game has taught rolling once (Brian, 2026-11-29: "I'm good with C").
 * His phone: ROLL · ball showed on the first pass by the penned robot in the hallway (the Day 2 lunch sneak), before the game
 * ever asked him to roll. The first scene built for rolling is the evening's hallway robot (beat 37, "Squatch: roll up!": the
 * dodge step). Pressing ROLL · ball there sets n.ch1Rolled (bridge.js orderSpots, rule k); the chapter reset clears it, and so
 * does a jump to a beat before it. After it, ROLL · ball may show anywhere it works (the lunch's hallway, the evening's ...).
 * Checked here: (1) with the flag off, no ROLL · ball on the big button anywhere in the stops before the evening's hallway
 * robot (the home morning, the lunch sneak's three stops, the loading bay's nine) at a spread of places; (2) at the teaching
 * spot it shows and pressing it sets the flag; (3) the flag on, the lunch's hallway offers it; (4) ?beat= to an early beat
 * clears the flag again. The goal steps that ask for the ball (the aisle, the vent) stay on at any time: they ARE the goal.
 *   SSQ_PORT_OFFSET=2600 node tests/ball-taught.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9934, name: "ball-taught" });
const phone = { width: 390, height: 844, isMobile: true, hasTouch: true };

const { page, errors, ctx } = await g.open("?beat=day2", phone);
await page.evaluate(() => window.__ss.lockedReady);
const r = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op;
  const settle = () => {
    for (let i = 0; i < 40; i++) {
      n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
    n.q = [];
    n.cur = null;
    n.ctrl = true;
  };
  const label = () => {
    ss.tick(0.02);
    ss.drawFrame();
    const a = ss.offerNow();
    return a && a.verb ? a.verb + " · " + a.cap : "ACTION";
  };
  // (the button itself: a ROLL · ball spot in the list the big button picks from, wherever the pick lands)
  const ballSpot = () => ss.spotsNow().some((o) => o && o.verb === "ROLL" && /ball/i.test(o.cap || ""));
  const spread = [[140, 430], [300, 470], [480, 440], [640, 500], [800, 420], [900, 380]];
  const out = { early: [], taught: null, afterFlag: null, cleared: null };
  // (1) the stops before the teaching spot, flag off
  for (const b of [22, 23, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36]) {
    ss.ch1JumpBeat(b);
    settle();
    n.ch1Rolled = false;
    const seen = [];
    for (const [x, y] of spread) {
      n.sq.x = x;
      n.sq.y = y;
      n.sqPose = "stand";
      n.ctrl = true;
      const l = label();
      (l === "ROLL · ball" || ballSpot()) && seen.push([x, y]);
    }
    out.early.push({ beat: b, rolled: !!n.ch1Rolled, ballAt: seen });
  }
  // (2) the teaching spot: the evening's hallway robot
  ss.ch1JumpBeat(38);
  const ev = window.SSQ.beat("ch1-evening");
  n.q = [];
  n.cur = null;
  ev.jump("dodge");
  settle();
  n.ch1Rolled = false;
  n.sq.x = 480;
  n.sq.y = 430;
  n.sqPose = "stand";
  n.ch1Evening.pose = "stand";
  n.ctrl = true;
  const at = label(),
    flagBefore = !!n.ch1Rolled,
    offer = ss.offerNow();
  offer && offer.f && offer.f();
  out.taught = { label: at, chip: n.ch1Chip, flagBefore, flagAfter: !!n.ch1Rolled, pose: n.ch1Evening.pose };
  // (3) the flag on: the lunch's hall (the penned robot's hallway) offers it
  ss.ch1JumpBeat(25);
  settle();
  n.ch1Rolled = true;
  const shown = [];
  for (const [x, y] of spread) {
    n.sq.x = x;
    n.sq.y = y;
    n.sqPose = "stand";
    n.ctrl = true;
    shown.push(label());
  }
  out.afterFlag = { shown, rolled: !!n.ch1Rolled };
  // (4) a jump to an early beat clears it
  n.ch1Rolled = true;
  ss.ch1JumpBeat(25);
  out.cleared = { after25: !!n.ch1Rolled };
  n.ch1Rolled = true;
  window.SSQ.engine().resetChapter();
  out.reset = { afterReset: !!n.ch1Rolled };
  // (a ↺ section restart keeps it: taught once stays taught)
  n.ch1Rolled = true;
  ss.ch1JumpBeat(44);
  out.past = { after44: !!n.ch1Rolled };
  return out;
});
g.check("before the evening's hallway robot, with rolling not taught, ROLL · ball is on the big button nowhere (home morning, lunch sneak, loading bay: 14 stops, 6 places each)", r.early.length === 14 && r.early.every((e) => e.ballAt.length === 0 && e.rolled === false), r.early.filter((e) => e.ballAt.length));
g.check("at the teaching spot (the evening's hallway robot, \"Squatch: roll up!\") the button is ROLL · ball, and pressing it sets the ch1 flag", r.taught.label === "ROLL · ball" && r.taught.chip === "Squatch: roll up!" && r.taught.flagBefore === false && r.taught.flagAfter === true && r.taught.pose === "ball", r.taught);
g.check("once taught, the lunch's hallway offers ROLL · ball (it shows somewhere in the hall)", r.afterFlag.rolled && r.afterFlag.shown.includes("ROLL · ball"), r.afterFlag);
g.check("a jump to an early beat clears the flag, like the chapter reset", r.cleared.after25 === false && (!!r.reset && r.reset.afterReset === false), { cleared: r.cleared, reset: r.reset });
g.check("a jump to a beat after the teaching one counts as taught (ch1JumpBeat 44)", r.past.after44 === true, r.past);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await ctx.close();
// (5) the playtest links past beat 37 set the flag, and ROLL · ball shows where a ball spot is
for (const link of ["?beat=escape:mopoff", "?beat=pickup:horns"]) {
  const t = await g.open(link, phone);
  await t.page.evaluate(() => window.__ss.lockedReady);
  const q = await t.page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    const settle = () => {
      for (let i = 0; i < 40; i++) {
        n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
        ss.tick(0.05);
      }
    };
    settle();
    const rolled = !!n.ch1Rolled;
    // (then the lunch's hallway robot, a ball spot that needs the flag: the older program's own step jump leaves the flag as the link set it)
    n.q = [];
    n.cur = null;
    n.ch1Escape = null;
    n.ch1Pickup = null;
    n.ch1Day2 = true;
    n.scene = "QB";
    window.SSQ.beat("ch1-lunch").jump("plant");
    settle();
    n.q = [];
    n.cur = null;
    n.ctrl = true;
    const shown = [];
    for (const [x, y] of [[140, 430], [300, 470], [480, 440], [640, 500], [800, 420], [900, 380]]) {
      n.sq.x = x;
      n.sq.y = y;
      n.sqPose = "stand";
      n.ctrl = true;
      ss.tick(0.02);
      ss.drawFrame();
      const a = ss.offerNow();
      shown.push(a && a.verb ? a.verb + " · " + a.cap : "ACTION");
    }
    return { rolled, rolledAfter: !!n.ch1Rolled, shown };
  });
  g.check(`${link}: rolling counts as taught, and the lunch's hallway then offers ROLL · ball`, q.rolled === true && q.rolledAfter === true && q.shown.includes("ROLL · ball"), q);
  await t.ctx.close();
}
await g.finish();
