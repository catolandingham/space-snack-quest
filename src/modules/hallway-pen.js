/**
 * The penned robot and the teasing janitor (Brian's decision spec, 2026-11-29; it replaces the pizza bot, which peeked from
 * behind a stack of crates and read as a robot who should already have seen Squatch). On the escape night's walk through the
 * hallway, someone has boxed a robot into its bottom-right corner: the room's right wall and bottom edge close two sides,
 * and tall crates the other two. He is the Chapter 1 hallway robot (the game's own drawing, unchanged), going round in
 * circles: he rolls at a wall or a crate, bumps it, beeps, bounces back, turns, and goes at the next one. He turns at a
 * steady pace (one fixed clock, never random) so a kid can pick the moment to slip by. His cone is the shared watcher cone
 * (party-watch.js coneFrom, bay-watch.js SIGHT: the same shape, size, colours and catch rule), starting at his red light.
 * The crates trap his body, not his eyes: the cone reaches over them into the hall. Facing the top crates he looks into the
 * hall and the cone covers part of the path; facing the right wall, the bottom edge or the left crates, the path is safe.
 * On the way back the same night (escape steps tohall and tobar) a guard stands by the pen laughing at him (Brian 2026-12-12: the
 * three alien janitors left on their ship in the loading bay six days earlier, so it is the party's security guard,
 * party-art.js LOOKS.guard, not Lou; the object is still called `janitor` in this file). He leans toward
 * the crates and says the one approved line, then keeps looking at the robot, and every so often glances down the hall
 * (a steady rhythm, his own standard cone). Squatch rolls into a ball (ROLL · ball) to get past him while timing the robot's
 * cone too: a ball is never seen. The guard is the game's own guard drawing (party-art.js drawPerson, LOOKS.guard), drawn at the
 * hallway's grown-up height, so he is taller than Squatch.
 * Nothing decorative: the crates, the robot, the guard.
 */
import { LOCKED_LOOK, lookRound, lookFill } from "./locked-look.js";
import { LOOKS } from "./party-art.js";
import { bodyPoints, SIGHT } from "./bay-watch.js";
import { distToCone } from "./party-watch.js";

/** The robot's drawing is 47 of its own units tall (src/game/60-frame-draw.js, the hallway robot), and its red light sits 38 up. */
export const ROBOT_UNITS = Object.freeze({ tall: 47, light: 38, arm: 34, back: 15 });

/** The numbers (one table). Feet positions are game pixels on the 960 x 640 canvas; the hallway's floor ends at y 613. */
export const PEN = Object.freeze({
  id: "pen-robot",
  steps: Object.freeze(["sneak", "tohall", "tobar"]), // the robot and the crates, on every walk through this hallway that night
  backSteps: Object.freeze(["tohall", "tobar"]), // the way back: the janitor stands there too
  // the crates, as drawn (top-left and size), back to front: the back row along the top of the pen out to the right wall,
  // then the tall one on the left, down to the bottom edge. They are as tall as he is, so he cannot see out round them.
  crates: Object.freeze([
    Object.freeze({ x: 756, y: 412, w: 170, h: 98 }),
    Object.freeze({ x: 676, y: 430, w: 94, h: 184 }),
  ]),
  // what feet cannot cross (floor footprints): the pen's two crate walls, sealed at the corner they meet, and reaching up
  // past the crates' tops so nobody walks behind them
  solids: Object.freeze([
    Object.freeze({ x0: 676, x1: 770, y0: 410, y1: 620 }),
    Object.freeze({ x0: 770, x1: 930, y0: 410, y1: 510 }),
  ]),
  // where the robot's feet may be: inside the pen, x 806 to 850, y 514 to 604 (his drawing is 33 wide on his left, 76 on his
  // arm's side, and the pen's floor runs from the left crates at x 770 to the right wall at x 926)
  room: Object.freeze({ x0: 806, x1: 850, y0: 514, y1: 604 }),
  center: Object.freeze({ x: 826, y: 560 }),
  lead: 0.4, // seconds a leg begins turning (no cone)
  roll: 0.8, // seconds he rolls at his wall
  bounce: 0.25, // seconds he bounces back
  leg: 2.0, // seconds a leg lasts: four legs, a fixed eight seconds round
  back: 11, // pixels he bounces back
  start: 2.0, // the clock he starts at (the right wall's leg: his first turn to the hall comes 4 seconds in)
  // the four things he faces, in the order he goes round (clockwise): what he hits, the angle his cone points, the spot he
  // bumps at; "hall" says whether the cone covers the path
  legs: Object.freeze([
    Object.freeze({ id: "crates-top", hall: true, a: -1.9, at: Object.freeze({ x: 826, y: 514 }), from: Object.freeze({ x: 826, y: 526 }) }),
    Object.freeze({ id: "wall-right", hall: false, a: 0.12, at: Object.freeze({ x: 850, y: 560 }) }),
    Object.freeze({ id: "wall-bottom", hall: false, a: Math.PI / 2, at: Object.freeze({ x: 826, y: 604 }) }),
    Object.freeze({ id: "crates-left", hall: false, a: Math.PI - 0.85, at: Object.freeze({ x: 806, y: 560 }) }),
  ]),
  // the guard who stands by the pen (key kept: `janitor`)
  janitor: Object.freeze({
    id: "pen-janitor",
    who: "guard", // (Lou until 2026-12-12; the speaker name the game already has for him is "Guard")
    look: LOOKS.guard,
    tall: 1.02, // drawn 1.02 times the hallway's grown-up height, as the party's guards are
    x: 640,
    y: 415,
    line: "janitor-tease",
    sayAfter: 0.8, // seconds after he is in the picture before he says it
    line2: "janitor-swap", // and, once the first has been up long enough to read, this one (same speaker, same ear style)
    gap2: 4.1, // seconds from the first line to the second: the engine keeps an overheard line up 1.4 s plus 0.035 s a letter (3.1 s for the first), plus a breath
    aim: Object.freeze({ x: 760, y: 300 }), // where his glance goes: up and to the right across the strip above the crates, from beside the crates, so a clear lane runs between him and the back wall
    // ONE TIMED PUZZLE (Brian 2026-11-29: "timing cones in hallway so there's a small window to run thru"; "Lou needs to be higher
    // up so his cone reaches other side of hallway"): his clock is the robot's. The strip above the crates (feet y 256 to 450,
    // between the back wall and the crates) is the one way from the bay's door to the rest of the hall. His cone runs along it
    // from the strip's west mouth, so it covers the back, middle and front lanes of it; the robot's hall-facing cone covers
    // the same strip (the middle and front lanes; the back lane is 209 px above his light, out of reach of a 210 px cone).
    // They take turns, never on together. A normal walk through the strip takes 1.26 s (measured), so the one gap each
    // round, with neither on, is 1.55 s (the stretch plus about 0.3: his cone stops covering the walk at 1.12 s, so any longer and a walker 1 s late would slip through), from the moment the robot's cone swings away.
    gap: 1.55,
    turn: 0.4, // seconds he turns before his cone comes on (his warning; no cone)
    foot: Object.freeze({ x0: 616, x1: 664, y0: 404, y1: 426 }), // what feet cannot cross
  }),
  round: 8, // the robot's round and the janitor's: four legs of two seconds
});

/** A fresh state (kept on the escape's own state, so ↺ and the chapter reset clear it). */
export function newHallPen() {
  return { t: PEN.start, j: 0, sync: "", said: false, said2: false, sayT: 0, caught: "", rw: { seenT: 0 }, jw: { seenT: 0 }, bumps: 0 };
}

const penEase = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const penMix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
/** The spot he bounces back to after bumping at leg `i`. */
function backTo(i) {
  const at = PEN.legs[i].at,
    c = PEN.center,
    d = Math.hypot(c.x - at.x, c.y - at.y) || 1;
  return { x: at.x + ((c.x - at.x) / d) * PEN.back, y: at.y + ((c.y - at.y) / d) * PEN.back };
}

/**
 * The robot at clock `t`: where his feet are, the leg he is on (0 to 3), the second in it, whether he is turning (his
 * cone is off), and how many bumps have been made (a beep each). A function of the clock alone.
 */
export function robotAt(t) {
  const P = PEN,
    n = Math.floor(t / P.leg),
    i = ((n % 4) + 4) % 4,
    u = t - n * P.leg,
    prev = backTo((i + 3) % 4),
    from = P.legs[i].from || P.center; // (the hall-facing leg starts from the top of the pen, so his cone is up from its first moment)
  let pos;
  if (u < P.lead) pos = penMix(prev, from, penEase(u / P.lead));
  else if (u < P.lead + P.roll) pos = penMix(from, P.legs[i].at, penEase((u - P.lead) / P.roll));
  else if (u < P.lead + P.roll + P.bounce) pos = penMix(P.legs[i].at, backTo(i), penEase((u - P.lead - P.roll) / P.bounce));
  else pos = backTo(i);
  const bumped = u >= P.lead + P.roll;
  return { x: pos.x, y: pos.y, leg: i, u, turning: u < P.lead, bumped, bumps: n * 1 + (bumped ? 1 : 0), a: P.legs[i].a };
}

/** The robot's cone, or null while he turns (coneFrom's shape, from his red light: `k` is his size in his own units). */
export function penRobotCone(h, coneFrom, size, k) {
  if (!h) return null;
  const r = robotAt(h.t);
  if (r.turning) return null;
  const c = coneFrom(PEN.id, r.x, r.y, r.a, size);
  return { ...c, oy: r.y - ROBOT_UNITS.light * k, robot: true };
}

/**
 * What the janitor does at the shared clock `t`: "robot" (faces the pen, teasing), "turn" (a short warning, no cone) or "look"
 * (down the hall, his cone on). His cone is on from the end of the gap until the very moment the robot's comes on again
 * (a round's seconds 4.4 to 8.4), so the two are never on together. `u` is the second in the round (0 to 8).
 */
export function janitorPhase(t) {
  const J = PEN.janitor,
    R = PEN.round,
    u = ((t % R) + R) % R,
    on = PEN.leg + J.gap; // his cone comes on here (the robot's hall leg ends at PEN.leg)
  if (u >= on || u < PEN.lead) return { u, phase: "look" };
  if (u >= on - J.turn) return { u, phase: "turn" };
  return { u, phase: "robot" };
}

/**
 * The janitor's cone, never gone while he is on screen (the watcher rule, party-watch.js BUSY_LEN): looking down the hall it is the
 * full standard cone; while he turns to tease the robot he is busy, and it is the short one (coneFrom's `busy`) pointing at the
 * robot, over the front path between him and the crates. Walking in front of him gets you seen; the lane behind him, by the
 * wall, is out of both.
 */
export function janitorCone(h, coneFrom, size, lookAt) {
  if (!h) return null;
  const J = PEN.janitor;
  if (janitorPhase(h.t).phase === "look") return coneFrom(J.id, J.x, J.y, lookAt(J.x, J.y, J.aim), size);
  return coneFrom(J.id, J.x, J.y, lookAt(J.x, J.y, PEN.center), size, null, true);
}

/** One step of the clocks. `onBump(n)` is told when the robot's bump begins (a beep). */
export function penTick(h, dt, onBump, withJanitor) {
  if (!h) return;
  const before = robotAt(h.t).bumps;
  h.t += dt;
  const after = robotAt(h.t).bumps;
  after > before && onBump && onBump(after);
  if (withJanitor) h.j += dt;
}

/** The floor footprints feet cannot cross: the pen's crates, and the janitor when he is there. */
export function penSolids(withJanitor) {
  const out = PEN.solids.map((b) => ({ ...b }));
  withJanitor && out.push({ ...PEN.janitor.foot, person: 1 });
  return out;
}

/** One crate in the rooms' cardboard colours: a lid line and a strip of tape, no words. */
function oneCrate(ctx, x, y, w, h) {
  const L = LOCKED_LOOK;
  lookRound(ctx, x, y, w, h, 3);
  lookFill(ctx, L.crate, 2.5);
  ctx.fillStyle = L.crateDark;
  ctx.fillRect(x + 2, y + 2, w - 4, Math.min(7, h * 0.22));
  ctx.beginPath();
  ctx.moveTo(x + 2, y + Math.min(9, h * 0.24));
  ctx.lineTo(x + w - 2, y + Math.min(9, h * 0.24));
  ctx.lineWidth = 2;
  ctx.strokeStyle = L.ink;
  ctx.stroke();
  ctx.fillStyle = L.paper;
  ctx.fillRect(x + w / 2 - 4, y + 2, 8, h - 4);
}

/** The depth items of the pen for the room's one back-to-front list: [{ y, d }], each at its floor line. */
export function penCrateItems(ctx) {
  return PEN.crates.map((c) => ({ y: c.y + c.h, d: () => oneCrate(ctx, c.x, c.y, c.w, c.h) }));
}

/**
 * The hallway robot (the game's own drawing: bridge drawRobot, unchanged) at `r`, `k` times its size, wobbling a little
 * while he turns and when he bumps.
 */
export function drawPenRobot(ctx, drawRobot, r, k, t) {
  const wob = r.turning ? Math.sin(t * 40) * 0.07 : r.u > PEN.lead + PEN.roll && r.u < PEN.lead + PEN.roll + PEN.bounce ? Math.sin(t * 60) * 0.05 : 0;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(wob);
  drawRobot(ctx, 0, 0, false, k);
  ctx.restore();
}

/** How many game pixels above his feet the top of the guard's head (his cap) is, drawn for a grown-up `adult` tall (party-art.js: the cap's top is 104 units up). */
export function janitorHeadTop(adult) {
  return (PEN.janitor.tall * adult * 104) / 100;
}

/** Where the guard's bubble points: over his head. */
export function janitorHead(adult) {
  return { x: PEN.janitor.x, y: PEN.janitor.y - janitorHeadTop(adult) - 4 };
}

/** The floor's back edge (the wall's foot): cones lie on the floor, never up the wall (Brian, 2026-11-29). */
export const FLOOR_LINE = 256;
/**
 * True when cone `c` is on Squatch (feet `sq`, drawn at scale `k`) as the pen's two watchers see: any point of him that is on the
 * floor (the cone is drawn on the floor only, clipped at FLOOR_LINE, so what it covers is what sees him).
 */
export function coneOnFloor(c, sq, k) {
  return bodyPoints(sq, k).some((p) => p.y >= FLOOR_LINE && distToCone(p.x, p.y, c.ox, c.oy, c.a, c.half, c.len) <= 0);
}
/** bay-watch.js watchTick with coneOnFloor: `w.seenT` grows while the cone is on him; returns "", "?" or "!". */
export function penWatch(w, cone, sq, k, hidden, dt) {
  w.seenT = !hidden && coneOnFloor(cone, sq, k) ? (w.seenT || 0) + dt : 0;
  return w.seenT >= SIGHT.register ? "!" : w.seenT > 0 ? "?" : "";
}
