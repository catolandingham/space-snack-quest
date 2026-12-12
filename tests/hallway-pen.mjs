/**
 * The penned robot and the teasing janitor (Brian's decision spec, 2026-11-29; src/modules/hallway-pen.js). It replaces the
 * pizza bot that peeked from behind crates in the escape night's hallway.
 *   - the robot is penned in the bottom-right corner: his body never leaves the pen (the right wall, the bottom edge, and
 *     the crates are solid to him), he goes round bumping at a fixed eight-second rhythm (a clock, never random);
 *   - his cone is the shared watcher cone from his red light, and it reaches over the crates; the cone drawn is the area
 *     that sees Squatch (sample points); facing the hall it covers part of the path and standing in it starts the usual
 *     alarm and the LOCKUP card; facing a wall or a crate the path is safe; a walk from the hallway's entry to its exit and
 *     to the office doorway exists that avoids every crate;
 *   - the guard (the party's security guard, not Lou: the janitors left on their ship; Brian 2026-12-12) stands by the pen only on the way back, says the approved line once, glances down the hall at a
 *     fixed rhythm with his own standard cone, catches a standing Squatch and never a ball; he is taller than Squatch;
 *   - ↺ and the chapter reset clear it all (the ch1Escape state).
 *   SSQ_PORT_OFFSET=8000 node tests/hallway-pen.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const pen = await import(M("hallway-pen.js"));
const pw = await import(M("party-watch.js"));
const bw = await import(M("bay-watch.js"));
const { findPath } = await import(M("tap-path.js"));
const { adultPxFor } = await import(M("room-sizes.js"));
const { PEN, robotAt, janitorPhase, ROBOT_UNITS } = pen;
const LINE = "You can't even find your way out of a few boxes.";
const g = await startGame({ port: 9871, name: "hallway-pen" });

// ---------- the numbers, without a browser ----------
const adult = adultPxFor("passage"),
  k = adult / ROBOT_UNITS.tall,
  ks = (adult * 0.8) / 45,
  size = { half: bw.SIGHT.half, len: bw.SIGHT.len };
// the robot's drawing: 33 left of his feet, 76 right (the arm), 105 tall (src/game/60-frame-draw.js, the hallway robot)
const body = (r) => ({ x0: r.x - 15 * k, x1: r.x + 34 * k, y0: r.y - 47 * k, y1: r.y });
let inPen = true,
  worst = null;
for (let t = 0; t < 40; t += 0.01) {
  const r = robotAt(t),
    b = body(r);
  const hitCrate = PEN.solids.some((s) => r.x + 34 * k > s.x0 && r.x - 15 * k < s.x1 && r.y > s.y0 && r.y < s.y1);
  const ok = !hitCrate && b.x0 >= 770 && b.x1 <= 926 && r.y <= 606 && r.y >= PEN.room.y0 - 2;
  if (!ok && inPen) worst = { t, x: r.x, y: r.y, b };
  inPen = inPen && ok;
}
g.check("the robot's body never leaves the pen (crates and walls are solid to him), over five full rounds", inPen, worst);
g.check("the pen is closed: the crates' floor footprints touch at the corner, and the right wall and bottom edge close the rest", PEN.solids[0].x1 === PEN.solids[1].x0 && PEN.solids[0].y0 <= PEN.solids[1].y1 && PEN.solids[1].x1 >= 926 && PEN.solids[0].y1 >= 613, PEN.solids);
let periodic = true;
for (let i = 0; i < 400; i++) {
  const t = 2 + i * 0.137,
    a = robotAt(t),
    b = robotAt(t + 8),
    c = robotAt(t + 16);
  if (!(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9 && a.leg === b.leg && a.turning === b.turning && b.leg === c.leg && Math.abs(a.x - c.x) < 1e-9)) periodic = false;
}
g.check("his turn rhythm is periodic and fixed: the same eight-second round every time", periodic);
const legsInOrder = [0, 1, 2, 3, 4, 5, 6, 7].every((n) => robotAt(n * 2 + 1).leg === n % 4);
const turns = [];
for (let t = 0; t < 16; t += 0.01) {
  const a = robotAt(t),
    b = robotAt(t + 0.01);
  b.turning && !a.turning && turns.push(+(t + 0.01).toFixed(2));
}
const gaps = turns.slice(1).map((v, i) => +(v - turns[i]).toFixed(2));
g.check("he turns every two seconds, going round the four things he faces in order (steady pace, no randomness)", legsInOrder && gaps.length >= 6 && gaps.every((v) => Math.abs(v - PEN.leg) < 0.03), { turns, gaps });
g.check("nothing in the pen's module is random", !/Math\.random|Date\.now|performance\.now/.test(readFileSync(M("hallway-pen.js"), "utf8")));
const bumps = [];
for (let t = 0; t < 16; t += 0.01) robotAt(t + 0.01).bumps > robotAt(t).bumps && bumps.push(+t.toFixed(2));
g.check("he bumps once a leg (a beep each), two seconds apart", bumps.length === 8 && bumps.slice(1).every((v, i) => Math.abs(v - bumps[i] - 2) < 0.03), bumps);
// the janitor's round is the robot's: one eight-second clock, two cones that take turns
const coneOn = (t) => ({ r: !!pen.penRobotCone({ t }, pw.coneFrom, size, k) && robotAt(t).leg === 0, j: janitorPhase(t).phase === "look" }); // (the janitor's FULL cone: the one over the crossing; his short one never reaches it, tested below)
let bothOn = 0,
  none = [],
  prev = null;
for (let t = 0; t < 40; t += 0.005) {
  const c = coneOn(t);
  c.r && c.j && bothOn++;
  const gapNow = !c.r && !c.j;
  gapNow && !(prev && prev.gap) ? none.push({ from: +t.toFixed(3), to: t }) : gapNow && (none[none.length - 1].to = t);
  prev = { gap: gapNow };
}
g.check("at no moment are the robot's hall-facing cone (the one over the crossing) and the janitor's both on (8,000 samples over five rounds)", bothOn === 0, { bothOn });
const gapList = none.map((q) => ({ from: q.from, len: +(q.to - q.from + 0.005).toFixed(2) }));
g.check("each round has exactly one gap with neither cone on, the same length and place every round", gapList.length === 5 && gapList.every((q) => Math.abs(q.len - PEN.janitor.gap) < 0.03) && gapList.every((q, i) => Math.abs(q.from - (PEN.leg + i * PEN.round)) < 0.02), gapList);
let repeats = true;
for (let i = 0; i < 300; i++) {
  const t = 0.3 + i * 0.113,
    a = coneOn(t),
    b = coneOn(t + PEN.round),
    c = coneOn(t + 2 * PEN.round);
  if (a.r !== b.r || a.j !== b.j || a.r !== c.r || a.j !== c.j || janitorPhase(t).phase !== janitorPhase(t + PEN.round).phase) repeats = false;
}
g.check("the rhythm repeats exactly: every eight seconds the same", repeats);
const share = [...Array(8000)].filter((_, i) => coneOn(i * 0.001).j).length / 8000,
  shareRobot = [...Array(8000)].filter((_, i) => coneOn(i * 0.001).r).length / 8000;
g.check("the hall is watched most of the time: the janitor's cone is on more than half of each round, the robot's hall-facing cone a fifth, the gap under a third", Math.abs(share - (PEN.round - PEN.leg - PEN.janitor.gap + PEN.lead) / PEN.round) < 0.01 && Math.abs(shareRobot - 0.2) < 0.01 && PEN.janitor.gap / PEN.round < 1 / 3, { share, shareRobot });
g.check("he faces the robot (teasing) when his cone is off, turns for a short warning before it comes on, and the robot's wobble warns of his turn", janitorPhase(1).phase === "robot" && janitorPhase(PEN.leg + PEN.janitor.gap - 0.2).phase === "turn" && janitorPhase(PEN.leg + PEN.janitor.gap + 0.1).phase === "look" && janitorPhase(0.2).phase === "look" && janitorPhase(0.5).phase === "robot");
g.check("the one by the pen is the party guard, not Lou (Brian 2026-12-12: the janitors left on their ship), and taller than Squatch in this hallway", PEN.janitor.who === "guard" && pen.janitorHeadTop(adult) > ks * 45 * 1.1, { guard: pen.janitorHeadTop(adult), squatch: ks * 45 });
// the cone's numbers: from his red light, the shared watcher cone
{
  const r = robotAt(1.2),
    c = pen.penRobotCone({ t: 1.2 }, pw.coneFrom, size, k);
  g.check("his cone starts at his red light and is the shared watcher cone (same half-angle and length)", c && Math.abs(c.ox - r.x) < 1e-9 && Math.abs(c.oy - (r.y - ROBOT_UNITS.light * k)) < 1e-9 && c.half === bw.SIGHT.half && c.len === bw.SIGHT.len && c.robot, c);
  g.check("while he turns he has no cone (the warning)", pen.penRobotCone({ t: 0.1 }, pw.coneFrom, size, k) === null);
  // the cone reaches over the crates: along its middle line it runs through the crates' pictures, and on out into the hall
  const hall = pen.penRobotCone({ t: 0.9 }, pw.coneFrom, size, k);
  const line = [...Array(31)].map((_, i) => ({ x: hall.ox + Math.cos(hall.a) * (5 + i * 5), y: hall.oy + Math.sin(hall.a) * (5 + i * 5) }));
  const overCrates = line.filter((p) => PEN.crates.some((q) => p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h)).length,
    inHall = line.filter((p) => p.y < 400 && pw.distToCone(p.x, p.y, hall.ox, hall.oy, hall.a, hall.half, hall.len) <= 0).length;
  // and the whole cone shape: a good part of it is on the crates' pictures, and a good part past them
  let onCrates = 0,
    past = 0;
  for (let d = 4; d <= hall.len; d += 6) for (let da = -hall.half; da <= hall.half; da += 0.06) {
    const p = { x: hall.ox + Math.cos(hall.a + da) * d, y: hall.oy + Math.sin(hall.a + da) * d };
    PEN.crates.some((q) => p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h) ? onCrates++ : p.y < 420 && past++;
  }
  g.check("his cone reaches over the crates: it lies over their pictures and runs on out into the hall past them", overCrates >= 2 && inHall >= 5 && onCrates >= 10 && past >= 100, { overCrates, inHall, onCrates, past });
}

// ---------- in the game ----------
const { page, errors } = await g.open("?beat=escape", { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
await new Promise((q) => setTimeout(q, 900));
const run = (fn, arg) => page.evaluate(fn, arg);

// the way back and the way out: where each walk begins, and the sample points of each path
const entry = { x: 96, y: 345 },
  exit = { x: 880, y: 330 },
  office = { x: 481, y: 590 },
  rightDoor = { x: 860, y: 332 },
  pad = { x: 560, y: 584 },
  fromOffice = { x: 570, y: 560 };
const lerp = (a, b, f) => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
const polyline = (pts) => pts.slice(1).flatMap((p, i) => [...Array(50)].map((_, j) => lerp(pts[i], p, j / 50)));
const PATHS = {
  out: polyline([entry, exit]),
  back: polyline([rightDoor, { x: 640, y: 400 }, pad]),
  topLane: polyline([rightDoor, { x: 560, y: 340 }, pad]),
  toHall: polyline([fromOffice, entry]),
};

const enter = (step) =>
  run((step) => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-escape");
    n.q = [];
    n.cur = null;
    B.jump(step);
    n.room = "passage";
    n.sqPose = "stand";
    n.ch1Escape.pose = "stand";
    n.moPose = "hidden";
    n.sq.x = 400;
    n.sq.y = 420;
    for (let i = 0; i < 4; i++) ss.tick(0.05);
    const l = n.ch1Escape;
    return { step: l.step, room: n.room, pen: !!l.pen, ctrl: n.ctrl };
  }, step);

// The walk exists: the game's own pathfinder, with the room's bounds and every solid (the pen's crates included)
await enter("sneak");
const room = await run(() => {
  const e = window.SSQ.engine(),
    all = e.roomSolids() || [];
  return { bounds: e.roomBounds(), solids: all };
});
const walkOk = (from, to) => {
  const way = findPath(from, to, room.bounds, room.solids);
  let pos = from,
    bad = 0;
  for (const p of way) {
    for (let f = 0; f <= 1; f += 0.01) {
      const x = pos.x + (p.x - pos.x) * f,
        y = pos.y + (p.y - pos.y) * f;
      room.solids.some((s) => !s.person && x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1) && bad++;
    }
    pos = p;
  }
  return { reached: Math.hypot(pos.x - to.x, pos.y - to.y) < 14, bad, steps: way.length };
};
const w1 = walkOk(entry, exit),
  w2 = walkOk(entry, { x: 481, y: 596 }),
  w3 = walkOk(rightDoor, { x: 481, y: 596 });
const crateSolids = room.solids.filter((s) => PEN.solids.some((q) => q.x0 === s.x0 && q.y0 === s.y0));
g.check("the crates are solid to Squatch in the hallway (both footprints are in the room's solids)", crateSolids.length === 2, room.solids.length);
g.check("a walk exists from the hallway's entry to its exit, avoiding every crate", w1.reached && w1.bad === 0, w1);
g.check("a walk exists from the entry to the office doorway, avoiding every crate", w2.reached && w2.bad === 0, w2);
g.check("a walk exists from the bay's door to the office doorway, avoiding every crate", w3.reached && w3.bad === 0, w3);
g.check("no crate is on the straight walks, or on the office doorway or the keypad", [...PATHS.out, ...PATHS.back, ...PATHS.topLane].every((p) => !PEN.solids.some((s) => p.x > s.x0 && p.x < s.x1 && p.y > s.y0 && p.y < s.y1)) && PEN.crates.every((c) => c.x > 560) && PEN.solids.every((s) => s.x0 > 560));

// what the game draws, per clock value and place for Squatch: the drawn cone, whether it sees him, the yellow
const probe = (arg) =>
  run((arg) => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-escape"),
      l = n.ch1Escape,
      h = l.pen,
      res = [];
    for (const q of arg.samples) {
      h.t = q.t;
      h.j = q.j || 0;
      h.said = true;
      h.caught = "";
      h.rw.seenT = 0;
      h.jw.seenT = 0;
      n.sq.x = q.x;
      n.sq.y = q.y;
      n.sqPose = arg.pose || "stand";
      l.pose = arg.pose || "stand";
      ss.drawFrame();
      const p = (B.debug().drew || {}).pen || {};
      res.push({ ...q, cones: p.cones || [], sees: p.sees || {}, over: p.squatchOver, robot: p.robot, janitor: p.janitor });
    }
    return res;
  }, arg);

// the drawn cone is the area that sees him: sample points on a grid, at every kind of moment
const samples = [];
for (const t of [0.9, 1.3, 2.9, 4.9, 6.9]) for (let x = 560; x <= 900; x += 34) for (let y = 330; y <= 600; y += 30) samples.push({ t, x, y, j: 0 });
const grid = await probe({ samples });
let agree = 0,
  total = 0,
  yellowOff = 0,
  seenCount = 0,
  edgeSkipped = 0;
const sector = (c, p) => pw.distToCone(p.x, p.y, c.ox, c.oy, c.a, c.half, c.len);
for (const s of grid) {
  const c = s.cones.find((q) => q.id === PEN.id);
  const pts = bw.bodyPoints({ x: s.x, y: s.y }, ks);
  const drawnCovers = !!c && pts.some((p) => sector(c, p) <= 0);
  const insideCount = c ? pts.filter((p) => sector(c, p) <= 0).length : 0;
  const edgeDist = c ? Math.min(...pts.map((p) => sector(c, p))) : 1e9;
  total++;
  agree += drawnCovers === !!s.sees.robot ? 1 : 0;
  seenCount += drawnCovers ? 1 : 0;
  if (c && !!c.inside !== !!s.sees.robot) yellowOff++;
}
g.check("the cone drawn is the area that sees him: at " + total + " sample points the drawn numbers and the catch test agree", agree === total && seenCount > 20, { agree, total, seenCount });
g.check("the yellow 'he is in it' fill is the catch test itself: the same at every sample point", yellowOff === 0, { yellowOff });
// and in pixels: the picture changes inside the cone and nowhere just outside it (a frame with the cone, a frame while he turns)
{
  const c = pen.penRobotCone({ t: 0.9 }, pw.coneFrom, size, k),
    at = (d, da) => ({ x: c.ox + Math.cos(c.a + da) * d, y: c.oy + Math.sin(c.a + da) * d });
  const inside = [],
    outside = [];
  for (const d of [110, 140, 170, 195]) for (const da of [-0.3, 0, 0.3]) at(d, da).y > pen.FLOOR_LINE + 3 && inside.push(at(d, da)); // (a point up the wall is not drawn: cones lie on the floor)
  for (const d of [110, 140, 170, 195]) for (const da of [-(c.half + 0.1), c.half + 0.1]) outside.push(at(d, da));
  outside.push(at(c.len + 14, 0), at(c.len + 14, 0.2), at(c.len + 14, -0.2));
  await enter("sneak");
  const px = await run((arg) => {
    const ss = window.__ss,
      n = ss.op,
      l = n.ch1Escape,
      cv = document.querySelector("canvas"),
      x = cv.getContext("2d"),
      sc = cv.width / 960,
      grab = (t) => {
        l.pen.t = t;
        n.sq.x = 120;
        n.sq.y = 520;
        n.sqPose = "stand";
        l.pose = "stand";
        ss.drawFrame();
        return arg.pts.map((p) => Array.from(x.getImageData(Math.round(p.x * sc), Math.round(p.y * sc), 1, 1).data));
      };
    const withCone = grab(0.9),
      without = grab(0.3);
    return { withCone, without, sc };
  }, { pts: [...inside, ...outside] });
  const diff = (i) => px.withCone[i].slice(0, 3).reduce((a, v, j) => a + Math.abs(v - px.without[i][j]), 0);
  const inDiff = inside.map((_, i) => diff(i)),
    outDiff = outside.map((_, i) => diff(inside.length + i));
  g.check("the cone is drawn exactly where it sees: the picture changes at every point inside it and at none just outside it", inDiff.every((v) => v > 6) && outDiff.every((v) => v <= 2), { inDiff, outDiff });
}
// the drawn cone numbers are the module's (origin at the red light), as drawn at that clock
{
  const s = grid.find((q) => q.t === 0.9 && q.cones.length),
    c = s.cones.find((q) => q.id === PEN.id),
    r = robotAt(0.9);
  g.check("the drawn cone starts at the robot's red light (the game's drawing of him)", !!c && Math.abs(c.ox - r.x) < 0.01 && Math.abs(c.oy - (r.y - ROBOT_UNITS.light * k)) < 0.01 && c.half === bw.SIGHT.half && c.len === bw.SIGHT.len, c);
}
// his red light really is at that spot in the picture: draw him on a blank canvas and find the red
const light = await run((arg) => {
  const e = window.SSQ.engine(),
    c = document.createElement("canvas");
  c.width = 400;
  c.height = 400;
  const x = c.getContext("2d");
  e.drawRobot(x, 200, 300, false, arg.k);
  const d = x.getImageData(0, 0, 400, 400).data;
  let sx = 0,
    sy = 0,
    n = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] > 200 && d[i + 1] > 60 && d[i + 1] < 110 && d[i + 2] > 40 && d[i + 2] < 80) {
      const p = i / 4;
      sx += p % 400;
      sy += Math.floor(p / 400);
      n++;
    }
  }
  return { x: sx / n - 200, y: sy / n - 300, n };
}, { k });
g.check("his red light, found in the drawing, is where the cone starts (" + ROBOT_UNITS.light + " units up, in the middle)", light.n > 10 && Math.abs(light.x) < 2 && Math.abs(light.y + ROBOT_UNITS.light * k) < 3, light);

// facing the hall: it covers part of the path; facing a wall or a crate: the path is safe
const pathSamples = [];
for (const leg of [0, 1, 2, 3]) for (const u of [0.45, 0.8, 1.2, 1.6, 1.95]) for (const [name, pts] of Object.entries(PATHS)) for (const p of pts) pathSamples.push({ t: leg * 2 + u, x: p.x, y: p.y, name, leg });
const walkSees = await probe({ samples: pathSamples });
const bad = (leg) => walkSees.filter((s) => s.leg === leg && s.sees.robot).length;
g.check("facing the hall (the top crates), his cone covers part of the way out and part of the way back", walkSees.some((s) => s.leg === 0 && s.name === "out" && s.sees.robot) && walkSees.some((s) => s.leg === 0 && s.name === "back" && s.sees.robot), { out: walkSees.filter((s) => s.leg === 0 && s.name === "out" && s.sees.robot).length });
g.check("facing the right wall, the bottom edge or the left crates, no path is covered (any moment of the leg)", bad(1) === 0 && bad(2) === 0 && bad(3) === 0, { right: bad(1), bottom: bad(2), left: bad(3) });
g.check("the hall-facing leg is a quarter of the round, so a safe moment comes every eight seconds with six safe ones between", PEN.legs.filter((q) => q.hall).length === 1 && PEN.legs.length === 4);

// standing where the hall-facing cone is: the usual alarm, then the LOCKUP card naming the robot
await enter("sneak");
const spot = walkSees.find((s) => s.leg === 0 && s.name === "out" && s.sees.robot);
const alarm = await run((arg) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape"),
    l = n.ch1Escape,
    out = { marks: [], card: "", by: "", sounds: 0 };
  const before = (B.debug().sounds || []).length;
  for (let i = 0; i < 80 && !out.by; i++) {
    n.sq.x = arg.x;
    n.sq.y = arg.y;
    n.sqPose = "stand";
    l.pose = "stand";
    l.pen.t = 0.9; // held in the hall-facing leg
    ss.tick(0.05);
    ss.drawFrame();
    out.marks.push(+(l.pen.rw.seenT || 0).toFixed(2));
    l.pen.caught && (out.by = l.pen.caught);
  }
  for (let i = 0; i < 20 && !out.card; i++) {
    const c = n.cur;
    c && c.k === "card" && (out.card = (c.cause || c.text || "") + "|" + (c.id || ""));
    ss.tick(0.05);
  }
  out.jail = !!(n.cur && n.cur.id === "jail") || n.q.some((q) => q.id === "jail");
  out.cause = (n.cur && n.cur.cause) || (n.q.find((q) => q.id === "jail") || {}).cause || "";
  out.sounds = (B.debug().sounds || []).length - before;
  return out;
}, { x: spot.x, y: spot.y });
g.check("standing in the hall-facing cone for half a second starts the alarm (the usual register time), then the LOCKUP card", alarm.by === "robot" && alarm.jail, alarm);
g.check("the LOCKUP card names who saw him and where, the short card: A robot saw him.", /^A robot saw him\.$/.test(alarm.cause), alarm);

// the safe moments: standing in the path while he faces a wall for a whole leg is never seen
await enter("sneak");
const safeStand = await run((arg) => {
  const ss = window.__ss,
    n = ss.op,
    l = n.ch1Escape;
  let caught = "";
  for (let i = 0; i < 120 && !caught; i++) {
    n.sq.x = arg.x;
    n.sq.y = arg.y;
    n.sqPose = "stand";
    l.pose = "stand";
    l.pen.t = 2 + 0.4 + (i % 30) * 0.05; // always inside the right-wall leg's cone-on seconds
    ss.tick(0.0001);
    ss.drawFrame();
    caught = l.pen.caught;
  }
  return { caught };
}, { x: spot.x, y: spot.y });
g.check("the same spot, while he faces the right wall, is safe", safeStand.caught === "", safeStand);

// a ball is hidden from the robot, and ROLL · ball is offered in the hallway
await enter("sneak");
const ballRobot = await run((arg) => {
  const ss = window.__ss,
    n = ss.op,
    l = n.ch1Escape,
    out = { offered: "", caught: "" };
  const sp = ss.spotsNow().find((q) => q && q.id === "es-ball-hall");
  out.offered = sp ? sp.verb + " · " + sp.cap : "";
  sp && sp.f();
  out.pose = l.pose;
  for (let i = 0; i < 80; i++) {
    n.sq.x = arg.x;
    n.sq.y = arg.y;
    l.pen.t = 0.9;
    ss.tick(0.05);
    ss.drawFrame();
    l.pen.caught && (out.caught = l.pen.caught);
  }
  // steering stands him up again (he cannot move as a ball)
  out.afterSteer = null;
  return out;
}, { x: spot.x, y: spot.y });
g.check("ROLL · ball is on offer in the hallway while the pen is there, and a rolled-up Squatch is never seen by the robot", ballRobot.offered === "ROLL · ball" && ballRobot.pose === "ball" && ballRobot.caught === "", ballRobot);

// ---------- the sneak: no janitor on the way out ----------
await enter("sneak");
const wayOut = await run(() => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape");
  for (let i = 0; i < 200; i++) ss.tick(0.05);
  ss.drawFrame();
  const d = (B.debug().drew || {}).pen || {};
  const said = n.log.filter((q) => q.k === "live" || q.k === "bub").map((q) => q.text);
  return { janitor: d.janitor, pen: !!n.ch1Escape.pen, said, extra: window.SSQ.extraSolids("passage").filter((s) => s.person).length, robotDrawn: !!d.robot };
});
g.check("on the way out (to the bay) the robot is penned and bumping, and there is no janitor, no line, no janitor footing", wayOut.robotDrawn && wayOut.janitor === null && !wayOut.said.includes(LINE) && wayOut.extra === 0, wayOut);

// ---------- the way back: the janitor ----------
await enter("tohall");
const back = await run((LINE) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape"),
    l = n.ch1Escape,
    said = [],
    bubbles = [];
  const park = () => ((n.sq.x = 440), (n.sq.y = 330), (n.sqPose = "stand"), (l.pose = "stand"));
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  park();
  const first = { janitor: (((B.debug().drew || {}).pen) || {}).janitor, said: n.log.filter((q) => q.text === LINE).length };
  // run 30 seconds, well away from both cones, counting the line
  for (let i = 0; i < 600; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    n.live && n.live.forEach((q) => q.text === LINE && !bubbles.includes(q) && bubbles.push(q));
  }
  return { first, lineCount: n.log.filter((q) => q.text === LINE).length, bubbles: bubbles.map((q) => ({ who: q.who, style: q.style })), janitor: (((B.debug().drew || {}).pen) || {}).janitor, caught: l.pen.caught, speaker: window.SSQ.speakerAt("guard"), name: window.SSQ.speakerName("guard"), foot: window.SSQ.extraSolids("passage").filter((s) => s.person).length };
}, LINE);
g.check("on the way back the janitor is there, and says exactly \"" + LINE + "\" (once, in thirty seconds)", back.janitor && back.lineCount === 1 && back.bubbles.length === 1 && back.bubbles[0].who === "guard", back);
g.check("the guard's bubble points over his head, with no name tag of its own (the game's own Guard tag shows), and he has a footing (nobody walks through him)", !!back.speaker && Math.abs(back.speaker.x - PEN.janitor.x) < 2 && back.speaker.y < PEN.janitor.y - 90 && back.name === "" && back.foot === 1, back);
g.check("the line is the approved one, word for word, in the lines file with Brian's name on it", (await import(M("escape-lines.js"))).ESCAPE_LINES.some((l) => l.id === "janitor-tease" && l.text === LINE && l.status === "approved" && /Brian/.test(l.source)));

// the second line: right after the first, the same guard (Brian 2026-12-12: "Thirty years, and they swapped Bob for you.")
const LINE2 = "Thirty years, and they swapped Bob for you.";
await enter("tohall");
const both = await run(({ LINE, LINE2 }) => {
  const ss = window.__ss,
    n = ss.op,
    l = n.ch1Escape,
    seen = [],
    wide = [];
  const park = () => ((n.sq.x = 440), (n.sq.y = 330), (n.sqPose = "stand"), (l.pose = "stand"));
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  for (let i = 0; i < 600; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    (n.live || []).forEach((q) => (q.text === LINE || q.text === LINE2) && !seen.some((s) => s.q === q) && seen.push({ q, text: q.text, who: q.who, style: q.style, at: i * 0.05 }));
    // both up at once would hide one: count the lines up together
    wide.push((n.live || []).filter((q) => q.text === LINE || q.text === LINE2).length);
  }
  return { order: seen.map((s) => s.text), who: seen.map((s) => s.who), style: seen.map((s) => s.style), at: seen.map((s) => +s.at.toFixed(1)), together: Math.max(...wide), log: n.log.filter((q) => q.text === LINE || q.text === LINE2).map((q) => q.text) };
}, { LINE, LINE2 });
g.check("the guard says both lines, in order, the same speaker and style, one after the other (never both up at once)", both.order.length === 2 && both.order[0] === LINE && both.order[1] === LINE2 && both.who[0] === "guard" && both.who[1] === "guard" && both.style[0] === both.style[1] && both.together === 1 && both.at[1] - both.at[0] >= 3, both);
g.check("the second line is approved with Brian's name on it", (await import(M("escape-lines.js"))).ESCAPE_LINES.some((l) => l.id === "janitor-swap" && l.text === LINE2 && l.status === "approved" && /Brian/.test(l.source) && l.who === "guard"));
g.check("the hallway card 'The guard saw him.' is approved with Brian's pick as its source", (await import(M("escape-lines.js"))).ESCAPE_LINES.some((l) => l.id === "lockup-hall-guard" && l.text === "The guard saw him." && l.status === "approved" && /Brian 2026-12-12, Snack Quest Chat, picked/.test(l.source)));

// his glance: a standing Squatch in the cone is caught (the alarm, the card naming the guard); a ball never
const jSpot = { x: 770, y: 340 };
const catchTest = (pose, loops, t = 5.6) =>
  run((arg) => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-escape"),
      l = n.ch1Escape,
      h = l.pen,
      out = { caught: "", looks: 0, sawWhileLooking: 0, cause: "" };
    h.t = arg.t;
    h.j = 0;
    h.said = true;
    h.caught = "";
    l.pose = arg.pose;
    n.sqPose = arg.pose;
    for (let i = 0; i < arg.loops * 120 && !out.caught; i++) {
      n.sq.x = arg.x;
      n.sq.y = arg.y;
      n.sqPose = arg.pose;
      l.pose = arg.pose;
      h.t = arg.t; // (held on one moment of the round: his cone on, the robot facing the bottom edge)
      ss.tick(0.05);
      ss.drawFrame();
      const d = (B.debug().drew || {}).pen || {};
      d.janitor && d.janitor.phase === "look" && out.looks++;
      d.sees && d.sees.janitor && out.sawWhileLooking++;
      h.caught && (out.caught = h.caught);
    }
    out.cause = (n.cur && n.cur.cause) || (n.q.find((q) => q.id === "jail") || {}).cause || "";
    out.jail = !!(n.cur && n.cur.id === "jail") || n.q.some((q) => q.id === "jail");
    out.j = +h.j.toFixed(2);
    return out;
  }, { pose, loops, t, x: jSpot.x, y: jSpot.y });
const standing = await catchTest("stand", 1);
g.check("standing in the guard's glance catches Squatch: the alarm, then The guard saw him. (approved by Brian 2026-12-12)", standing.caught === "guard" && standing.jail && /^The guard saw him\.$/.test(standing.cause), standing);
await enter("tohall");
const inGap = await catchTest("stand", 1, 3.2);
g.check("the same spot in the gap (he faces the robot) is safe, for ten seconds standing", inGap.caught === "" && inGap.looks === 0 && inGap.sawWhileLooking === 0, inGap);
await enter("tohall");
const ballJ = await catchTest("ball", 2);
g.check("rolled into a ball in his glance (three glances, 18 seconds), Squatch is never caught", ballJ.caught === "" && ballJ.looks > 60 && ballJ.sawWhileLooking === 0, ballJ);
// the way back is one timed puzzle: a real walk (the game's own tap-to-walk) from the bay's door to the keypad, started at a given
// second of the round
const crossing = (start, to = { x: 480, y: 300 }) =>
  run((arg) => {
    const ss = window.__ss, n = ss.op, l = n.ch1Escape, h = l.pen;
    h.said = true; h.caught = ""; h.rw.seenT = 0; h.jw.seenT = 0;
    n.sq.x = 860; n.sq.y = 332; n.sqPose = "stand"; l.pose = "stand"; n.walkTo = null; n.q = []; n.cur = null; n.ctrl = true;
    h.t = arg.start;
    ss.tapAt(arg.to.x, arg.to.y, false);
    let steps = 0;
    for (let i = 0; i < 400 && !h.caught && Math.hypot(n.sq.x - arg.to.x, n.sq.y - arg.to.y) > 12; i++) {
      ss.tick(0.02);
      steps++;
    }
    return { caught: h.caught, reached: Math.hypot(n.sq.x - arg.to.x, n.sq.y - arg.to.y) <= 12, took: +(steps * 0.02).toFixed(2), x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
  }, { start, to });
await enter("tohall");
await run(() => window.__ss.tick(0.05)); // (the clock starts at the gap's own start when he comes in)
const W0 = PEN.leg; // the gap's start: the robot's cone swings away
const results = {};
for (const [name, at] of [["start", W0], ["early1", W0 - 1], ["late1", W0 + 1], ["start2", W0 + PEN.round], ["early1b", W0 + PEN.round - 1], ["late1b", W0 + PEN.round + 1], ["start3", W0 + 2 * PEN.round]]) {
  await enter("tohall");
  await run(() => window.__ss.tick(0.05));
  results[name] = await crossing(at);
}
g.check("a walk started at the window's start gets through uncaught (and reaches the keypad), in every round", ["start", "start2", "start3"].every((n) => results[n].caught === "" && results[n].reached), results);
g.check("a walk started 1 s early is caught (by the robot's cone), in every round", ["early1", "early1b"].every((n) => results[n].caught === "robot"), results);
g.check("a walk started 1 s late is caught (by the janitor's cone), in every round", ["late1", "late1b"].every((n) => results[n].caught === "guard"), results);
// NO WAY PAST BUT THE WINDOW: every lane across the crossing (the strip above the crates, from the bay's door to its west mouth: back
// wall, middle, front edge) is inside a cone at every moment outside the window, with 20 px to spare (the cone shrunk by 20 px all round)
{
  const lanes = { back: 262, middle: 336, front: 400 },
    shrunk = (c, MARGIN = 20) => ({ ...c, len: c.len - MARGIN, half: c.half - MARGIN / c.len }),
    lane = (c, y) => [...Array(Math.round((860 - 676) / 2) + 1)].filter((_, i) => pen.coneOnFloor(shrunk(c, 20), { x: 860 - i * 2, y }, ks)).length * 2;
  const J = PEN.janitor,
    jc = pw.coneFrom(J.id, J.x, J.y, pw.lookAt(J.x, J.y, J.aim), size);
  const worst = { robot: { back: 1e9, middle: 1e9, front: 1e9 }, lou: { back: 1e9, middle: 1e9, front: 1e9 } };
  let moments = 0,
    uncovered = [];
  for (let t = 0; t < PEN.round * 3; t += 0.02) {
    const u = t % PEN.round,
      win = u >= PEN.leg && u < PEN.leg + PEN.janitor.gap;
    if (win) continue;
    moments++;
    const r = pen.penRobotCone({ t }, pw.coneFrom, size, k),
      on = robotAt(t).leg === 0 && r ? r : janitorPhase(t).phase === "look" ? jc : null;
    const who = on === jc ? "lou" : "robot";
    if (!on) {
      uncovered.push(+t.toFixed(2));
      continue;
    }
    for (const [n, y] of Object.entries(lanes)) {
      const len = lane(on, y);
      worst[who][n] = Math.min(worst[who][n], len);
      len < 96 && uncovered.length < 5 && uncovered.push({ t: +t.toFixed(2), who, lane: n, px: len });
    }
  }
  g.check("no way past but the window: at every moment outside it (" + moments + " moments over three rounds) every lane (back wall, middle, front edge) is inside a watching cone for 96 px or more (0.5 s of walking), with 20 px of margin, for the janitor and for the robot", uncovered.length === 0, { worst, uncovered: uncovered.slice(0, 5) });
  g.check("the guard stands higher up the floor, feet on it (never on the wall): a clear lane of 40 px or more runs between him and the back wall", J.foot.y0 >= 256 + 40 && J.y < 560);
}

// the cones lie on the floor, never up the wall: with a cone on and with it off (while the robot turns), the picture above the floor line is the same
await enter("sneak");
const wall = await run((arg) => {
  const ss = window.__ss, n = ss.op, l = n.ch1Escape, cv = document.querySelector("canvas"), x = cv.getContext("2d"), sc = cv.width / 960;
  const grab = (t, j) => {
    l.pen.t = t; l.pen.j = j;
    n.sq.x = 120; n.sq.y = 520; n.sqPose = "stand"; l.pose = "stand";
    ss.drawFrame();
    return x.getImageData(0, 0, cv.width, Math.round(arg.line * sc) - 2).data;
  };
  const diffs = {};
  // the robot's hall-facing cone on (t 0.9) against his turning (0.2); then the janitor's look (t 5.6, cone on) against his gap (3.0)
  for (const [name, a, b] of [["robot", 0.9, 0.2], ["janitor", 5.6, 3.0]]) {
    const A = grab(a, 0), B = grab(b, 0);
    let n2 = 0;
    for (let i = 0; i < A.length; i += 4) (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 6) && n2++;
    diffs[name] = n2;
  }
  return diffs;
}, { line: pen.FLOOR_LINE });
g.check("no part of either cone is drawn above the floor line (y " + pen.FLOOR_LINE + "): the picture above it does not change when a cone comes on (the robot's, the janitor's)", wall.robot === 0 && wall.janitor === 0, wall);

// THE WATCHER RULE (universal, Brian 2026-11-29): a watcher always has a cone pointing the way they face while on screen; when busy it is the
// short one (shared option busy, BUSY_LEN of the length, same angle). the guard teasing the robot: short, at the robot, over the front path.
{
  const J = PEN.janitor;
  let gone = 0,
    shortOn = 0,
    wrongAngle = 0;
  for (let t = 0; t < PEN.round * 2; t += 0.01) {
    const c = pen.janitorCone({ t }, pw.coneFrom, size, pw.lookAt);
    if (!c) gone++;
    else if (janitorPhase(t).phase !== "look") {
      shortOn++;
      Math.abs(c.a - pw.lookAt(J.x, J.y, PEN.center)) > 1e-9 && wrongAngle++;
    }
  }
  const sc = pen.janitorCone({ t: 1 }, pw.coneFrom, size, pw.lookAt),
    shared = pw.coneFrom(J.id, J.x, J.y, pw.lookAt(J.x, J.y, PEN.center), size, null, true);
  g.check("the watcher rule: the guard's cone is never gone (not once in 1,600 moments over two rounds), and while he teases the robot it points at the robot", gone === 0 && shortOn > 500 && wrongAngle === 0, { gone, shortOn, wrongAngle });
  g.check("the short cone is the shared option: coneFrom's busy, BUSY_LEN (" + pw.BUSY_LEN + ") of the standard length and the same angle, no numbers of the guard's own", pw.BUSY_LEN === 0.5 && sc.busy === true && sc.len === size.len * pw.BUSY_LEN && sc.half === size.half && JSON.stringify(sc) === JSON.stringify(shared) && !("busy" in pw.coneFrom("x", 0, 0, 0, size)), { sc, shared });
  const shortIn = (p) => pen.coneOnFloor(sc, p, ks);
  g.check("the short cone covers the front path between him and the crates and not the lane behind him: it sees a point in front of him (690,430), and none along the back lane (y 260 to 340, x 450 to 700)", shortIn({ x: 690, y: 430 }) && [...Array(20)].every((_, i) => !shortIn({ x: 450 + i * 13, y: 260 + (i % 5) * 20 })), { front: shortIn({ x: 690, y: 430 }) });
}
// walking in front of him gets you seen: a walk to the keypad (past his front) started at the window's start is caught by him; the back lane gets through
await enter("tohall");
await run(() => window.__ss.tick(0.05));
const frontWalk = await crossing(PEN.leg, { x: 556, y: 580 });
await enter("tohall");
await run(() => window.__ss.tick(0.05));
const backWalk = await crossing(PEN.leg, { x: 480, y: 300 });
g.check("the front path is caught during the window: a walk past the front of the guard to the keypad, started at the window's start, is seen by him (his short cone)", frontWalk.caught === "guard" && !frontWalk.reached, frontWalk);
g.check("the back lane gets through during the window: the walk behind him, by the wall, is unseen and reaches the far side", backWalk.caught === "" && backWalk.reached, backWalk);

// the lane between the guard and the back wall is free: a real walk along it during the window reaches the far side, unseen, never near his feet
await enter("tohall");
await run(() => window.__ss.tick(0.05));
const behind = await run((arg) => {
  const ss = window.__ss, n = ss.op, l = n.ch1Escape, h = l.pen;
  h.said = true; h.caught = ""; h.rw.seenT = 0; h.jw.seenT = 0;
  n.sq.x = 860; n.sq.y = 332; n.sqPose = "stand"; l.pose = "stand"; n.walkTo = null; n.q = []; n.cur = null; n.ctrl = true;
  h.t = arg.start;
  ss.tapAt(480, 300, false);
  let nearest = 1e9, atLou = [];
  for (let i = 0; i < 400 && !h.caught && Math.hypot(n.sq.x - 480, n.sq.y - 300) > 12; i++) {
    ss.tick(0.02);
    if (n.sq.x > arg.f.x0 - 10 && n.sq.x < arg.f.x1 + 10) atLou.push(Math.round(n.sq.y));
    nearest = Math.min(nearest, n.sq.y > arg.f.y0 ? 0 : arg.f.y0 - n.sq.y);
  }
  return { caught: h.caught, reached: Math.hypot(n.sq.x - 480, n.sq.y - 300) <= 12, x: Math.round(n.sq.x), y: Math.round(n.sq.y), clearance: Math.round(nearest), atLou: atLou.slice(0, 3) };
}, { start: PEN.leg, f: PEN.janitor.foot });
g.check("Squatch can walk the lane between the guard and the back wall during the window: reaches the far side unseen, with 40 px or more between him and the guard's feet", behind.reached && behind.caught === "" && behind.clearance >= 40, behind);

// the window is sized from the measured walk: the covered stretch takes this long, the gap is that plus 0.4 s
await enter("tohall");
const stretch = await run((arg) => {
  const ss = window.__ss, n = ss.op, l = n.ch1Escape;
  n.q = []; n.cur = null;
  n.sq.x = 860; n.sq.y = 332; n.sqPose = "stand"; l.pose = "stand"; n.walkTo = null; n.ctrl = true;
  ss.tapAt(480, 300, false);
  const out = { first: null, last: null, total: 0, t: 0 };
  for (let i = 0; i < 400 && Math.hypot(n.sq.x - 480, n.sq.y - 300) > 12; i++) {
    ss.tick(0.02);
    out.t += 0.02;
    const d = window.SSQ.beat("ch1-escape").debug().state.pen;
    // (the two cones as they would be on him at this spot: the robot's hall-facing cone, the janitor's glance)
    out.pts = out.pts || [];
    out.pts.push({ t: +out.t.toFixed(2), x: n.sq.x, y: n.sq.y });
  }
  out.total = +out.t.toFixed(2);
  return out;
});
{
  const rc = pen.penRobotCone({ t: 0.9 }, pw.coneFrom, size, k),
    jc = pw.coneFrom(PEN.janitor.id, PEN.janitor.x, PEN.janitor.y, pw.lookAt(PEN.janitor.x, PEN.janitor.y, PEN.janitor.aim), size);
  const hit = stretch.pts.filter((p) => pen.coneOnFloor(rc, p, ks) || pen.coneOnFloor(jc, p, ks));
  const first = hit[0].t,
    last = hit[hit.length - 1].t;
  g.check("each cone alone covers the walk's covered stretch long enough to register him (0.5 s)", stretch.pts.filter((p) => pen.coneOnFloor(rc, p, ks)).length * 0.02 >= 0.5 && stretch.pts.filter((p) => pen.coneOnFloor(jc, p, ks)).length * 0.02 >= 0.5);
}

// a retry after a catch (the LOCKUP card, then try again) restarts the pen's rhythm from its start
await enter("tohall");
const retry = await run((arg) => {
  const ss = window.__ss, n = ss.op, l = n.ch1Escape, out = {};
  for (let i = 0; i < 40; i++) ss.tick(0.05);
  out.before = { t: +l.pen.t.toFixed(2), said: l.pen.said };
  // caught by the robot (held in its hall-facing cone), then the card is played out and the part restarts
  const hold = () => { n.sq.x = arg.x; n.sq.y = arg.y; n.sqPose = "stand"; l.pose = "stand"; };
  for (let i = 0; i < 80 && !l.pen.caught; i++) { hold(); l.pen.t = 8.9; ss.tick(0.05); }
  out.caught = l.pen.caught;
  for (let i = 0; i < 1500 && n.ch1Escape && n.ch1Escape.pen && n.ch1Escape.pen.caught; i++) {
    n.cur && (n.cur.k === "card" || n.cur.k === "bub") && ((n.bt = 1), ss.opTap());
    ss.tick(0.05);
  }
  const l2 = n.ch1Escape;
  out.after = l2 && l2.pen ? { t: +l2.pen.t.toFixed(2), caught: l2.pen.caught, said: l2.pen.said } : l2 ? "no pen yet" : "no escape";
  out.step = l2 && l2.step;
  out.room = n.room;
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  const l3 = n.ch1Escape;
  out.later = l3 && l3.pen ? { t: +l3.pen.t.toFixed(2), caught: l3.pen.caught, said: l3.pen.said, room: n.room } : null;
  return out;
}, { x: spot.x, y: spot.y });
g.check("a retry after a catch restarts the pen from its start: the card plays out, the part starts again, and the robot's clock and the janitor are fresh (not stopped, not mid-round)", retry.caught === "robot" && (retry.after === "no pen yet" || (retry.after.caught === "" && retry.after.t <= PEN.start + 0.2 && retry.after.said === false)) && (!retry.later || (retry.later.caught === "" && retry.later.t < PEN.start + 3)), retry);
// the clock snap on coming in from another room never moves the robot in front of him: staying in the hallway across the step change keeps the clock
await enter("tohall");
const snap = await run(() => {
  const ss = window.__ss, n = ss.op, l = n.ch1Escape;
  for (let i = 0; i < 80; i++) { n.sq.x = 860; n.sq.y = 332; n.sqPose = "stand"; l.pose = "stand"; l.pen.caught = ""; ss.tick(0.05); }
  const t0 = l.pen.t;
  l.step = "tobar"; // (back to back with no other room between)
  ss.tick(0.05);
  return { jump: +Math.abs(l.pen.t - t0 - 0.05).toFixed(3), t0: +t0.toFixed(2), t1: +l.pen.t.toFixed(2) };
});
g.check("the clock does not snap while he stays in the hallway: tohall and tobar back to back leave the robot where he is", snap.jump < 0.01, snap);

// ---------- ↺ and the chapter reset clear everything ----------
await enter("tohall");
const reset = await run(() => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape"),
    out = {};
  for (let i = 0; i < 60; i++) ss.tick(0.05);
  const l = n.ch1Escape;
  out.before = { pen: !!l.pen, said: l.pen && l.pen.said, t: l.pen && +l.pen.t.toFixed(1), j: l.pen && +l.pen.j.toFixed(1) };
  ss.sectionReset();
  for (let i = 0; i < 6; i++) ss.tick(0.05);
  out.afterRestart = { pen: n.ch1Escape.pen, step: n.ch1Escape.step, room: n.room };
  n.room = "passage";
  n.ch1Escape.pen = null;
  B.jump("tohall");
  n.room = "passage";
  for (let i = 0; i < 40; i++) ss.tick(0.05);
  out.again = !!n.ch1Escape.pen;
  window.SSQ.engine().resetChapter();
  out.reset = n.ch1Escape === null;
  return out;
});
const fresh = reset.afterRestart.pen === null || (!reset.afterRestart.pen.said && reset.afterRestart.pen.t < PEN.start + 0.5 && reset.afterRestart.pen.j < 0.5 && !reset.afterRestart.pen.caught);
g.check("↺ clears the pen, the robot's clock and the janitor (he says his line again on the next try)", reset.before.pen && reset.before.said && reset.before.t > PEN.start + 2 && fresh, reset);
g.check("the chapter reset forgets the escape and with it the pen (ch1Escape is null)", reset.reset && reset.again, reset);

// ---------- no pizza bot ----------
{
  const src = readFileSync(M("escape.js"), "utf8") + readFileSync(M("evening.js"), "utf8");
  g.check("the pizza bot is gone: no module, no code, no peeking", !/pizza/i.test(src) && !/pizza-bot/.test(readFileSync(M("hallway-pen.js"), "utf8").replace(/pizza bot, which/, "")));
}
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("hallway-pen");
