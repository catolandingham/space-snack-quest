/**
 * The hall's floor vent (HALL.vent) and the bay's floor vent (BAY_VENT.floor) take fur whenever Squatch can walk and stands
 * near them, in every scene they appear (Brian, 2026-12-07, PR #167: "Yes, but please confirm hall vent and bay vent always
 * do this - there's no time they shouldn't", then "Always, with 3 pauses"). The rule is party-vent.js tickVent; the pauses
 * are: he is hidden (rolled up here), a scene plays by itself (no control), or an alarm already rings.
 * One check per gap the old rule left, each standing on the grille with real frames (the game's tick and draw), reading the
 * tufts the scene DREW this frame and the scene's alarm state, never a string:
 *   the lunch sneak's hall; Day 2's walk through the hall (bay:hall); the evening hall before the night steps; Day 2's bay
 *   outside "sneak" (bay:home); pickup day outside "sneak" (the goat-costume walk); the escape night outside "sneak"
 *   (the ball step) and in "sneak" with the robot not patrolling.
 * Then, for each of them: rolled up, nothing; and while the scene plays itself, nothing.
 *   SSQ_PORT_OFFSET=6000 node tests/vents-always.mjs
 */
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const { BAY_VENT } = await import(join(root, "src", "modules", "evening-place.js"));
const { HALL } = await import(join(root, "src", "modules", "party-hall.js"));
const g = await startGame({ port: 9868, name: "vents always" });
const SIZE = { width: 1100, height: 800 };

// How each scene is reached (a page, then a setup that leaves him free, standing, in the vent's room), where its vent is,
// and where its alarm and tufts live in the game's state.
const CASES = [
  {
    name: "the lunch sneak's hall",
    link: "?ch=1",
    beat: "ch1-lunch",
    field: "ch1Lunch",
    at: HALL.vent,
    setup: () => {
      const ss = window.__ss,
        n = ss.op;
      n.q = [];
      n.cur = null;
      ss.ch1JumpBeat(22);
      window.SSQ.beat("ch1-lunch").jump("plant");
      for (let i = 0; i < 4; i++) ss.tick(0.05);
    },
    alarm: (s) => !!s.alarm && s.alarm.where === "where-vent",
    vent: (s) => s.vent,
  },
  {
    name: "Day 2's walk through the hall",
    link: "?beat=bay:hall",
    beat: "ch1-bay",
    field: "ch1Bay",
    at: HALL.vent,
    setup: null,
    alarm: (s) => !!s.alarm && s.alarm.where === "where-vent",
    vent: (s) => s.vent,
  },
  {
    name: "the evening hall before the night steps",
    link: "?beat=evening:38", // (step "hide": the evening in the hall, before the night steps)
    beat: "ch1-evening",
    field: "ch1Evening",
    at: HALL.vent,
    setup: null,
    alarm: (s) => !!s.alarm && s.alarm.where === "where-vent",
    vent: (s) => s.vent,
  },
  {
    name: "Day 2's bay outside the sneak step (the walk home)",
    link: "?beat=bay:home",
    beat: "ch1-bay",
    field: "ch1Bay",
    at: BAY_VENT.floor,
    setup: null,
    alarm: (s) => !!s.alarm && s.alarm.where === "where-vent",
    vent: (s) => s.vent,
  },
  {
    name: "pickup day outside the sneak step (the walk to the scanner)",
    link: "?beat=pickup:toscan",
    beat: "ch1-pickup",
    field: "ch1Pickup",
    at: BAY_VENT.floor,
    setup: () => {
      window.__ss.op.ch1Pickup.bots = []; // (no robot's sight: only the vent can raise anything)
    },
    alarm: (s) => !!s.guard || s.furRangAt != null,
    vent: (s) => s.furVent && s.furVent.vent,
  },
  {
    name: "the escape night outside the sneak step (the ball step)",
    link: "?beat=escape:ball",
    beat: "ch1-escape",
    field: "ch1Escape",
    at: BAY_VENT.floor,
    setup: () => {
      const s = window.__ss.op.ch1Escape;
      s.robot && Object.assign(s.robot, { x: 900, f: -1 });
    },
    alarm: (s) => !!s.guard || s.furRangAt != null,
    vent: (s) => s.furVent && s.furVent.vent,
  },
  {
    name: "the escape night's sneak with the robot not patrolling (docked)",
    link: "?beat=escape:sneak",
    beat: "ch1-escape",
    field: "ch1Escape",
    at: BAY_VENT.floor,
    setup: () => {
      // (the escape's walk begins at home: bring him into the bay as the walk does, the night robot on its rounds; then it docks)
      const n = window.__ss.op,
        E = window.SSQ.engine();
      E.enterRoom("hangar", n.scene);
      E.set("ch1Night", true);
      n.ch1Escape.robot = { x: 900, y: 300, f: -1, phase: "asleep", t: 0, seenT: 0, near: 0, route: [] };
    },
    alarm: (s) => !!s.guard,
    vent: (s) => s.furVent && s.furVent.vent,
  },
];

async function open(c) {
  const o = await g.open(c.link, SIZE);
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  // the scene's own start, then every bubble and card tapped away until he is free
  await o.page.evaluate(
    ({ setup, c }) => {
      const ss = window.__ss,
        n = ss.op;
      for (let i = 0; i < 3000 && !(n.ctrl && !n.cur && !n.q.length); i++) {
        n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
        ss.tick(0.05);
        ss.drawFrame();
      }
      setup && new Function("return (" + setup + ")")()();
      for (let i = 0; i < 6; i++) (ss.tick(1 / 30), ss.drawFrame());
    },
    { setup: c.setup ? c.setup.toString() : null, c: { field: c.field } },
  );
  return o;
}

// Stand him on the grille and run frames: what the scene drew (the tufts, nearer the grate), and its alarm.
const stand = (page, c, mode, frames = 200) =>
  page.evaluate(
    ({ c, mode, frames, alarmSrc, ventSrc }) => {
      const ss = window.__ss,
        n = ss.op,
        alarm = new Function("return (" + alarmSrc + ")")(),
        vent = new Function("return (" + ventSrc + ")")(),
        beat = window.SSQ.beat(c.beat),
        st = () => n[c.field] || {};
      n.sq.x = c.at.x;
      n.sq.y = c.at.y;
      if (mode === "ball") {
        st().pose = "ball";
        n.sqPose = "ball";
        st().ball = true;
        st().hidden = c.beat === "ch1-bay" ? true : st().hidden;
      }
      const r = { room: n.room, ctrl: !!n.ctrl, drawn: 0, state: 0, alarm: false, alarmAfter: -1, step: st().step };
      for (let i = 0; i < frames; i++) {
        // (a watcher's sight would raise its own alarm first: hold its timer at zero, so only the vent can ring)
        st().seenT = 0;
        st().seenBy = "";
        mode === "scripted" && (n.ctrl = false);
        ss.tick(1 / 30);
        ss.drawFrame();
        const d = (beat.debug() || {}).drew || {};
        r.drawn = Math.max(r.drawn, (d.tufts || []).length);
        const v = vent(st());
        r.state = Math.max(r.state, v ? v.tufts.length + (v.stuck || []).length : 0);
        if (alarm(st()) && !r.alarm) ((r.alarm = true), (r.alarmAfter = i));
      }
      return r;
    },
    { c: { beat: c.beat, field: c.field, at: c.at }, mode, frames, alarmSrc: c.alarm.toString(), ventSrc: c.vent.toString() },
  );

for (const c of CASES) {
  // 1: standing on the grille, free: a tuft is drawn and the FUR alarm rings
  {
    const { page, ctx, errors } = await open(c);
    const r = await stand(page, c, "stand");
    g.check(c.name + ": standing on the vent, a tuft of fur is DRAWN", r.drawn > 0 && r.state > 0, r);
    g.check(c.name + ": staying, the FUR alarm rings (after the tuft has landed)", r.alarm && r.alarmAfter > 30, r);
    g.check(c.name + ": no page errors", errors.length === 0, errors.slice(0, 3));
    await ctx.close();
  }
  // 2: rolled up: nothing
  {
    const { page, ctx } = await open(c);
    const r = await stand(page, c, "ball", 150);
    g.check(c.name + ": rolled up on the vent (hidden), it takes nothing: no tuft, no alarm", r.drawn === 0 && r.state === 0 && !r.alarm, r);
    await ctx.close();
  }
  // 3: a scene that plays itself (no control): nothing
  {
    const { page, ctx } = await open(c);
    const r = await stand(page, c, "scripted", 150);
    g.check(c.name + ": while the scene plays itself (no control), it takes nothing: no tuft, no alarm", r.drawn === 0 && r.state === 0 && !r.alarm, r);
    await ctx.close();
  }
}
await g.finish("vents always");
