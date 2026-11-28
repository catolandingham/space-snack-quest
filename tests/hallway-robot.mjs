/**
 * Round 9, fix 34 (Brian 2026-11-28): the hallway robot's walk-by (evening beat 37), every path.
 *   - standing in front of it, it rolls in slowly and ROLL · ball pulses ("it's not obvious that Squatch is supposed
 *     to roll up into a ball");
 *   - rolled up in time: BEEP BEEP, it keeps rolling while it beeps (before, it froze mid-floor, cone and all), then
 *     Mops's dust-bunny line, only on this branch;
 *   - seen: the catch, the LOCKUP card and no Mops joke after it ("he's already been caught, and that doesn't make sense").
 *   node tests/hallway-robot.mjs
 */
import { readFileSync } from "node:fs";
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9923, name: "hallway-robot" });
const PHONE = { width: 812, height: 375, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const { page } = await g.open("?beat=evening:37", PHONE);
await new Promise((r) => setTimeout(r, 900));
const run = (path) =>
  page.evaluate((path) => {
    const ss = window.__ss, n = ss.op, b = window.SSQ.beat("ch1-evening");
    const tick = (secs, each) => { for (let i = 0; i < secs * 20; i++) { each && each(); n.cur && (n.cur.k === "bub" || n.cur.k === "card") && (n.bt || 0) > 0.6 && ((n.bt = 1), ss.opTap()); ss.tick(0.05); } };
    const spot = (label) => ss.spotsNow().find((q) => q && q.verb + " · " + q.cap === label) || null;
    n.q = []; n.cur = null; ss.ch1JumpBeat(37); ss.tick(0.05);
    const look = spot("LOOK · photos");
    look && ((n.sq.x = look.x), (n.sq.y = look.y), ss.tick(0.05), ss.offerNow().f());
    for (let i = 0; i < 6; i++) b.viewAct();
    n.sq.x = 300; n.sq.y = 400; ss.tick(0.05);
    const out = { ball: spot("ROLL · ball"), xs: [], said: [], beepMoves: false };
    out.hot = !!(out.ball && out.ball.hot);
    path === "ball" && out.ball.f();
    let beepX = null;
    tick(path === "ball" ? 9 : 14, () => {
      const r = n.ch1Evening.robot, c = n.cur;
      r && out.xs.push(Math.round(r.x));
      c && c.b && out.said[out.said.length - 1] !== c.b.text && out.said.push(c.b.text);
      c && c.k === "card" && out.said[out.said.length - 1] !== "card:" + c.text && out.said.push("card:" + c.text);
      if (c && c.b && c.b.text === "BEEP BEEP" && r) beepX == null ? (beepX = r.x) : r.x > beepX + 20 && (out.beepMoves = true);
    });
    out.step = n.ch1Evening.step;
    return out;
  }, path);
const stand = await run("stand");
// the robot's x after it is in the hallway, while he stands in front of it: about 0.45 of its speed (260 px/s)
const inX = stand.xs.filter((x) => x > 0 && x < 100);
g.check("standing, ROLL · ball is offered and pulses (hot)", !!stand.ball && stand.hot, stand.ball);
g.check("standing in front of it, it rolls in slowly (more than 0.25 s across its first 100 px)", inX.length >= 5, inX);
const ci = stand.said.findIndex((t) => t.startsWith("card:LOCKUP"));
g.check("seen standing: the LOCKUP card", ci >= 0, stand.said);
g.check("after the LOCKUP card no Mops joke (no fuzzy mop, rug, dust bunny or winter coat)", ci >= 0 && !stand.said.slice(ci).some((t) => /fuzzy mop|rug|dust bunny|winter coat|Shedding|Fancy|fashionable|mop it up/i.test(t)), stand.said.slice(ci));
const ball = await run("ball");
g.check("rolled up in time: BEEP BEEP, then Mops's dust-bunny line, and the hallway is his again", ball.said.join("|") === "BEEP BEEP|Whoa! Biggest dust bunny EVER." && ball.step === "past", ball.said);
g.check("it keeps rolling while it beeps (no freeze mid-floor)", ball.beepMoves, ball.xs.slice(-40));
// (round 9, fix 34) caught by the hall's doorway: the guard steps up on the floor's side, not squeezed against the
// picture's left edge on top of him and Mops; and the chip is never "Squatch: hide" in the hallway (nowhere to hide)
const edge = await page.evaluate(() => {
  const ss = window.__ss, n = ss.op, b = window.SSQ.beat("ch1-evening");
  const spot = (label) => ss.spotsNow().find((q) => q && q.verb + " · " + q.cap === label) || null;
  n.q = []; n.cur = null; ss.ch1JumpBeat(37); ss.tick(0.05);
  const look = spot("LOOK · photos");
  look && ((n.sq.x = look.x), (n.sq.y = look.y), ss.tick(0.05), ss.offerNow().f());
  for (let i = 0; i < 6; i++) b.viewAct();
  ss.tick(0.05); ss.tick(0.05);
  n.sq.x = 110; n.sq.y = 330; ss.tick(0.05);
  const out = { chips: new Set(), m: null };
  for (let i = 0; i < 200 && !(n.cur && n.cur.k === "card"); i++) {
    out.chips.add(n.ch1Chip);
    const m = window.SSQ.catchMomentNow && window.SSQ.catchMomentNow();
    m && (out.m = m);
    ss.tick(0.05);
  }
  out.chips = [...out.chips];
  out.mops = { x: n.mo.x, y: n.mo.y };
  return out;
});
g.check("caught by the hall's doorway: the guard steps up beside him on the room's side (not against the picture's left edge) and not onto Mops", edge.m && edge.m.toX > edge.m.tall * 0.75 && Math.abs(edge.m.toX - edge.mops.x) >= edge.m.tall * 0.4, edge);
g.check("in the hallway the chip never says \"Squatch: hide\" (nowhere to hide): the ball step's words stay", edge.chips.length && !edge.chips.includes("Squatch: hide") && edge.chips.includes("Squatch: roll up!"), edge.chips);
const { EVENING_LINES } = await import(new URL("../src/modules/evening-lines.js", import.meta.url));
g.check("Mops's dust-bunny line is approved (Brian 2026-11-28: \"Okay with one\")", EVENING_LINES.find((l) => l.id === "mops-dust-bunny").status === "approved");
const core = readFileSync(new URL("../src/game/15-ch1-scene1.js", import.meta.url), "utf8");
g.check("the modules' one capture plays no joke after the card", /catchSquatch: \(cause\) => \(\(CAPTURES\.party = \{ cause, joke: \(\) => \[\] \}\)/.test(core));
await g.finish("hallway-robot");
