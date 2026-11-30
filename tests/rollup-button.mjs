/**
 * The big button on a roll-up goal (Brian, a recording of Day 2's night walk, ?beat=evening:42, the hallway):
 * the goal line says "Squatch: roll up!" and the button said plain ACTION.
 * One rule (bridge.js orderSpots): ROLL · ball takes the button only while a watcher's cone is near, except when
 * rolling up is the step itself (the goal asks him to). Then the button says ROLL · ball wherever he stands in
 * that spot's reach. A step whose goal is something else still hides the ball when no cone is near (tests/ball-button.mjs).
 *   SSQ_PORT_OFFSET=2500 node tests/rollup-button.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9933, name: "rollup-button" });
const phone = { width: 390, height: 844, isMobile: true, hasTouch: true };

// Evening: the hallway robot (dodge), the aisle (rollup), and night one's hallway once the jogger has seen him.
{
  const { page, errors, ctx } = await g.open("?beat=evening:42", phone);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      ev = window.SSQ.beat("ch1-evening");
    const ready = () => {
      for (let i = 0; i < 40; i++) {
        n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
        ss.tick(0.05);
      }
      n.q = [];
      n.cur = null;
      n.ctrl = true;
    };
    const button = () => {
      ss.tick(0.02);
      ss.drawFrame();
      const a = ss.offerNow();
      return a && a.verb ? a.verb + " · " + a.cap : "ACTION";
    };
    const stand = (x, y) => {
      n.sq.x = x;
      n.sq.y = y;
      n.sqPose = "stand";
      n.ch1Evening.pose = "stand";
      n.ctrl = true;
    };
    const out = {};
    n.q = [];
    n.cur = null;
    ev.jump("dodge");
    ready();
    out.dodge = [];
    for (const [x, y] of [[200, 400], [480, 430], [700, 430], [860, 500], [120, 320]]) {
      stand(x, y);
      out.dodge.push({ x, y, label: button(), chip: n.ch1Chip });
    }
    // seen by the hallway robot: the goal stays "Squatch: roll up!" (nowhere to hide)
    stand(400, 430);
    for (let i = 0; i < 400 && !n.ch1Evening.alarm; i++) {
      stand(400, 430);
      ss.tick(0.05);
    }
    out.dodgeAlarm = { alarm: !!n.ch1Evening.alarm, chip: n.ch1Chip, labels: [] };
    for (const [x, y] of [[200, 400], [480, 450], [800, 400]]) {
      stand(x, y);
      out.dodgeAlarm.labels.push(button());
      out.dodgeAlarm.chip = n.ch1Chip;
    }
    // down in the aisle the goal is the ball (the story's rollup step, chip set as the beat sets it)
    n.q = [];
    n.cur = null;
    ev.jump("hide");
    ready();
    n.ch1Evening.step = "rollup";
    n.ch1Step = "ev-rollup";
    n.ch1Chip = "Squatch: roll up!";
    n.ctrl = true;
    stand(860, 500);
    ss.tick(0.05);
    out.rollup = { step: n.ch1Evening.step, chip: n.ch1Chip, label: button(), at: { x: Math.round(n.sq.x), y: Math.round(n.sq.y) } };
    // night one's hallway (?beat=evening:42): before anyone sees him the goal is the bin, not the ball
    n.q = [];
    n.cur = null;
    ev.jumpBeat("nightway");
    ready();
    stand(140, 500);
    out.nightway = { chip: n.ch1Chip, label: button(), alarm: !!n.ch1Evening.alarm };
    const aim = () => {
      const j = n.ch1Evening.jogger;
      if (!j) return false;
      const a = j.f < 0 ? Math.PI + 0.22 : -0.22;
      stand(j.x + Math.cos(a) * 70, 400 + Math.sin(a) * 36);
      return true;
    };
    for (let i = 0; i < 80 && !n.ch1Evening.alarm; i++) {
      aim();
      ss.tick(0.05);
      ss.drawFrame();
    }
    out.nightAlarm = { alarm: !!(n.ch1Evening.alarm && n.ch1Evening.alarm.w && n.ch1Evening.alarm.w.id === "night-jogger"), chip: n.ch1Chip, labels: [] };
    for (const [x, y] of [[180, 400], [480, 450], [760, 400], [540, 360]]) {
      stand(x, y);
      out.nightAlarm.labels.push({ x, y, label: button() });
      out.nightAlarm.chip = n.ch1Chip;
    }
    stand(480, 450);
    const press = ss.offerNow();
    press && press.f && press.f();
    out.nightAlarm.rolled = n.ch1Evening.pose;
    return out;
  });
  const dodgeOk = r.dodge.length === 5 && r.dodge.every((s) => s.label === "ROLL · ball" && s.chip === "Squatch: roll up!");
  g.check("dodge (the hallway robot): wherever he stands, the button is ROLL · ball and the goal is roll up", dodgeOk, r.dodge);
  g.check("dodge, once the robot has seen him: the goal stays roll up and the button stays ROLL · ball", r.dodgeAlarm.alarm && r.dodgeAlarm.chip === "Squatch: roll up!" && r.dodgeAlarm.labels.every((l) => l === "ROLL · ball"), r.dodgeAlarm);
  g.check("the aisle (rollup): the button is ROLL · ball", r.rollup.step === "rollup" && r.rollup.chip === "Squatch: roll up!" && r.rollup.label === "ROLL · ball", r.rollup);
  g.check("night one's hallway, before anyone sees him: the button is not ROLL · ball", r.nightway.chip !== "Squatch: roll up!" && r.nightway.label !== "ROLL · ball" && !r.nightway.alarm, r.nightway);
  g.check("night one's hallway, once the jogger has seen him (?beat=evening:42): the goal is roll up and the button is ROLL · ball wherever he stands, and pressing it rolls him up", r.nightAlarm.alarm && r.nightAlarm.chip === "Squatch: roll up!" && r.nightAlarm.labels.length === 4 && r.nightAlarm.labels.every((s) => s.label === "ROLL · ball") && r.nightAlarm.rolled === "ball", r.nightAlarm);
  g.check("no page errors", errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}

// The escape's vent: ROLL · ball at the vent (in reach). Out in the bay the spot does not reach, so the button waits.
{
  const { page, errors, ctx } = await g.open("?beat=escape:ball", phone);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-escape"),
      vent = B.place.BAY.ventStand;
    for (let i = 0; i < 40; i++) {
      n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
    n.q = [];
    n.cur = null;
    n.ctrl = true;
    const button = () => {
      ss.tick(0.02);
      ss.drawFrame();
      const a = ss.offerNow();
      return a && a.verb ? a.verb + " · " + a.cap : "ACTION";
    };
    n.sq.x = 420;
    n.sq.y = 560;
    const away = button();
    n.sq.x = vent.x;
    n.sq.y = vent.y;
    return { chip: n.ch1Chip, step: B.debug().state.step, away, at: button() };
  });
  g.check("the vent (roll into a ball): at the vent the button is ROLL · ball", r.step === "ball" && r.chip === "Squatch: roll into a ball by the vent" && r.at === "ROLL · ball", r);
  g.check("the vent: out in the bay, not in reach, the button is not ROLL · ball", r.away !== "ROLL · ball", r);
  g.check("escape: no page errors", errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}

// The hairball: while the robot is out, rolling up is the step, wherever he stands.
{
  const { page, errors, ctx } = await g.open("?beat=bay:walkby", phone);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-bay");
    const button = () => {
      ss.tick(0.02);
      ss.drawFrame();
      const a = ss.offerNow();
      return a && a.verb ? a.verb + " · " + a.cap : "ACTION";
    };
    for (let i = 0; i < 400 && !(n.ctrl && n.room === "passage" && n.ch1Bay && n.ch1Bay.step === "walkby"); i++) {
      n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
    // past the office door, so it opens; then the moment he is to roll up
    n.sq.x = 600;
    n.sq.y = 360;
    for (let i = 0; i < 80 && !(n.ch1Bay && n.ch1Bay.rollBy > 0); i++) ss.tick(0.05);
    const labels = [];
    for (const [x, y] of [[600, 360], [520, 420], [700, 380]]) {
      if (!(n.ch1Bay && n.ch1Bay.rollBy > 0) || n.ch1Bay.ball) break;
      n.sq.x = x;
      n.sq.y = y;
      labels.push(button());
    }
    return { step: n.ch1Bay && n.ch1Bay.step, room: n.room, rollBy: n.ch1Bay && n.ch1Bay.rollBy, labels, chip: n.ch1Chip };
  });
  g.check("the hairball: while he is to roll up, the button is ROLL · ball wherever he stands", r.step === "walkby" && r.rollBy > 0 && r.labels.length === 3 && r.labels.every((l) => l === "ROLL · ball"), r);
  g.check("hairball: no page errors", errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}

await g.finish("rollup-button");
