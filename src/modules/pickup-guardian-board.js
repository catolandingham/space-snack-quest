/**
 * Pickup day: Mops hides the Guardian board before Squatch comes into the vent room (Brian, 2026-12-08, Snack Quest Chat).
 * Brian: "before squatch comes into this room, ganitor would need to hide all stuff about guardians, right?" Mops is secretly
 * The Guardians (Chapter 4 tells it), and his vent room has the IDEAS FOR GUARDIANS board on its wall.
 *   grate     Squatch waits at the grate, only his eyes showing (as on the escape night); Mops comes in: "Wait here a moment."
 *   headbutt  (plays by itself, about 4.6 seconds) Mops runs to the board, rears up (R2, 48 degrees), pounds the wall under it
 *             with his front hooves (two notes come off and flutter down), rears back and head-butts the board: a hard stop,
 *             impact marks, the clang; the board jolts, flies off the wall, tumbles and lands upside down on the floor by the
 *             desk. He stands proud, chin up. Brian: "headbutt a bunch of stuff off the wall and push it into the corner ... rear
 *             up on legs, headbutt items past desk", "it should be fun/silly, him rearing up dramatically", "R2, but make sure it
 *             looks like he's actually headbutting things, and or using his hoofs".
 *   marswall  Squatch comes in, sees the search wall that stays (the HAVE YOU SEEN? flyers, the crossed-out planets, MARS, the
 *             baby photo): "You really did look for other Sasquatches." (Brian approved it, echoing Mops's "I looked.")
 *   nod       Mops gives a small nod, no words. Then the vent room goes on as before (the three lines, the snip).
 * After the board is down the room is the locked picture vent-room-empty-v3.png (v2 with the board taken off the wall) and the
 * board lies on the floor as a picture cut from v2, in the room's depth order. The escape night keeps v2.
 * Everything the scene shows is worked out from its clock alone (gbFrame), so a jump, a test or a still can stand at any moment.
 * Its state is ch1Pickup.gb (the step restart and the chapter reset clear it with the rest of pickup day).
 */
import { VENT_ROOM } from "./escape-place.js";
import { PK_VENT } from "./pickup-place.js";
import { drawNamedGlow } from "./named-glow.js";
import { roomImage } from "./picture-cutout.js";
import { gbMopsPose, gbDrawBoard, gbDrawNote, gbImpact, gbGrateEyes, gbBoardCorners, GB_BOARD_MID, GB_NOTES, GB_MARK_FOR } from "./pickup-guardian-board-art.js";

/** The steps, in order (pickup.js PK_RESTART_TO sends each back to "tovent"). */
export const GB_STEPS = Object.freeze(["grate", "headbutt", "marswall", "nod"]);
/** The locked picture of the room with the board off the wall (tools/vent-room-v3-picture.mjs). */
export const GB_PICTURE = "docs/locked-rooms/vent-room-empty-v3.png";

// Where things are (game positions; the room is VENT_ROOM, its floor strip y 400 to 470). PLACEHOLDERS for Brian to see in play.
//   say       where Mops turns back to the grate to speak (clear of it, so Squatch's eyes show)
//   hit       where Mops's hind hooves stand to rear up under the board
//   heap      where the board lands: its middle and its turn (upside down, so its title is under the floor's edge), on the floor
//             in front, left of the desk; clear of the desk's cut-out box (room-model.js VENT_BASELINES.desk, x 552 on), which
//             is painted over anyone behind the desk
//   notes     the two notes the hooves knock off (GB_NOTES: the bottom row's third and fourth) and where each lands on the floor
//   sqPath    Squatch's walk from the grate to the search wall before his line (Brian 2026-12-08 on PR #208: "he should walk to
//             board before he says 'you really did look for other sasquatches'"): behind Mops along the back of the floor, then
//             along the floor behind the desk to under the wall's left part (VENT_ROOM.wall x 560 to 940), facing it. It keeps
//             to the back of the floor (y 440 to 450), clear of the caddy (y 476 on), the heap (y 517 on) and the desk (its feet
//             at y 598 to 606; behind it the desk top crosses his middle, as it does Mops's)
//   sqTo      where that walk ends
export const GB_PLACE = Object.freeze({
  say: Object.freeze({ x: 320, y: 466 }),
  hit: Object.freeze({ x: 440, y: 466 }),
  heap: Object.freeze({ x: 366, y: 636, rot: Math.PI - 0.07 }),
  notes: Object.freeze([Object.freeze({ i: 6, x: 176, y: 604, rot: 0.42 }), Object.freeze({ i: 7, x: 126, y: 628, rot: -0.3 })]),
  sqPath: Object.freeze([Object.freeze({ x: 330, y: 440 }), Object.freeze({ x: 610, y: 448 })]),
  sqTo: Object.freeze({ x: 610, y: 448 }),
});
// The headbutt's clock (seconds from its start). PLACEHOLDERS. `pounds`: the two hoof strikes; `snap`/`hit`: the head-butt's
// snap forward and the moment of contact; `stop`: how long he holds still on it (the hard stop); `land`: the board on the floor.
export const GB_PACE = Object.freeze({
  run: 0.75,
  rear: 1.15,
  pounds: Object.freeze([1.38, 1.72]),
  pound: 0.12,
  windup: 2.3,
  snap: 0.1,
  hit: 2.4,
  stop: 0.15,
  land: 3.55,
  noteFall: 1.25,
  down: 3.15,
  proud: 3.9,
  end: 4.6,
  nod: 0.7,
});
// The poses (gbMopsPose: tilt and cock in degrees; front and knee for [far, near] front legs). R2 is the rear-up Brian picked.
const POSE = Object.freeze({
  stand: { tilt: 0, cock: 0, front: [0, 0], knee: [0, 0], lift: 0 },
  R2: { tilt: 48, cock: 20, front: [75, 105], knee: [70, 80], lift: 0 },
  pound: { tilt: 44, cock: 6, front: [100, 128], knee: [6, 10], lift: 0 },
  windup: { tilt: 62, cock: 40, front: [80, 100], knee: [95, 100], lift: 0 },
  snap: { tilt: 50, cock: -20, front: [60, 90], knee: [60, 70], lift: 6 },
  proud: { tilt: 0, cock: 16, front: [0, 0], knee: [0, 0], lift: 0 },
  nod: { tilt: 0, cock: -14, front: [0, 0], knee: [0, 0], lift: 0 },
});

const gb_clamp = (v) => Math.max(0, Math.min(1, v));
const gb_ease = (u) => u * u * (3 - 2 * u);
const gb_easeOut = (u) => 1 - (1 - u) * (1 - u);
const gb_lerp = (a, b, u) => a + (b - a) * u;
function gb_mix(a, b, u) {
  const out = {};
  for (const k of Object.keys(a)) out[k] = Array.isArray(a[k]) ? a[k].map((v, i) => gb_lerp(v, b[k][i], u)) : gb_lerp(a[k], b[k], u);
  return out;
}
const gb_span = (t, t0, t1) => gb_clamp((t - t0) / (t1 - t0));

/**
 * The scene at `t` seconds into the headbutt (t < 0: before it, the board on the wall; t >= GB_PACE.end: after it).
 *   mops    { x, f, walk, pose } (pose null: his plain drawing)
 *   board   { cx, cy, rot, gone, where: "wall" | "air" | "floor" }
 *   notes   the knocked-off notes: [{ i, x, y, rot, squash, where }]
 *   marks   impact marks: [{ x, y, age, dir, size, by }]
 *   shake   the board's rattle on the wall (game pixels)
 */
export function gbFrame(t) {
  const P = GB_PACE,
    H = GB_PLACE.hit,
    from = GB_PLACE.say;
  const out = { t, mops: { x: H.x, f: 1, walk: 0, pose: null, beard: 0 }, board: null, notes: [], marks: [], shake: 0 };
  // ---- Mops ----
  if (t < 0) out.mops = { x: from.x, f: -1, walk: 0, pose: null, beard: 0 };
  else if (t < P.run) out.mops = { x: gb_lerp(from.x, H.x, gb_ease(t / P.run)), f: 1, walk: t * 16, pose: null, beard: 0 };
  else {
    let pose;
    if (t < P.rear) pose = gb_mix(POSE.stand, POSE.R2, gb_easeOut(gb_span(t, P.run, P.rear)));
    else if (t < P.pounds[1] + P.pound * 2) {
      // two quick strikes, each out and back
      const k = P.pounds.map((p) => (t >= p - P.pound && t < p + P.pound ? 1 - Math.abs(t - p) / P.pound : 0)).reduce((a, b) => Math.max(a, b), 0);
      pose = gb_mix(POSE.R2, POSE.pound, gb_ease(k));
    } else if (t < P.windup) pose = gb_mix(POSE.R2, POSE.windup, gb_ease(gb_span(t, P.pounds[1] + P.pound * 2, P.windup)));
    else if (t < P.hit) pose = gb_mix(POSE.windup, POSE.snap, Math.pow(gb_span(t, P.windup, P.hit), 0.6));
    else if (t < P.hit + P.stop) pose = { ...POSE.snap }; // the hard stop
    else if (t < P.down) pose = gb_mix(POSE.snap, POSE.stand, gb_ease(gb_span(t, P.hit + P.stop, P.down)));
    else if (t < P.proud) pose = gb_mix(POSE.stand, POSE.proud, gb_ease(gb_span(t, P.down + 0.2, P.proud)));
    else pose = { ...POSE.proud };
    // the beard swings: thrown back on the snap, then a slight sway that dies away
    const sway = t < P.hit ? 6 * Math.sin(t * 7) : 22 * Math.exp(-(t - P.hit) * 3) * Math.cos((t - P.hit) * 14) + 3 * Math.sin(t * 5);
    out.mops = { x: H.x, f: t >= P.down + 0.2 ? -1 : 1, walk: 0, pose, beard: sway };
  }
  // ---- the hoof strikes and the head-butt's marks ----
  // (where: pickup's drawing fills it in from the pose it drew, his near front hoof and the top of his head)
  P.pounds.forEach((p) => t >= p && t - p < GB_MARK_FOR && out.marks.push({ age: t - p, dir: 1, size: 0.6, by: "hoof" }));
  t >= P.hit && t - P.hit < GB_MARK_FOR && out.marks.push({ age: t - P.hit, dir: 1, size: 1, by: "head" });
  // ---- the board ----
  const M = GB_BOARD_MID,
    E = GB_PLACE.heap;
  const gone = GB_PLACE.notes.filter((_, n) => t >= P.pounds[n]).map((q) => q.i);
  P.pounds.forEach((p) => t >= p && t - p < 0.2 && (out.shake = Math.max(out.shake, 3 * (1 - (t - p) / 0.2))));
  if (t < P.hit) out.board = { cx: M.x, cy: M.y, rot: 0, gone, where: "wall" };
  else if (t < P.hit + P.stop) {
    // the jolt: knocked up and twisted on the wall
    const u = gb_easeOut(gb_span(t, P.hit, P.hit + 0.06));
    out.board = { cx: M.x + 4 * u, cy: M.y - 12 * u, rot: -0.07 * u, gone, where: "jolt" };
  } else if (t < P.land) {
    // off the wall: up a little, over and down, tumbling once and a half to land upside down
    const u = gb_span(t, P.hit + P.stop, P.land),
      x0 = M.x + 4,
      y0 = M.y - 12;
    const r0 = -0.07,
      r1 = E.rot + 2 * Math.PI;
    out.board = { cx: gb_lerp(x0, E.x, u) + 70 * Math.sin(Math.PI * u), cy: y0 - 90 * u + (E.y - y0 + 90) * u * u, rot: gb_lerp(r0, r1, gb_easeOut(u)), gone, where: "air" };
  } else {
    // landed: a small settle
    const s = t - P.land,
      w = s < 0.3 ? 0.06 * Math.sin(s * 30) * (1 - s / 0.3) : 0;
    out.board = { cx: E.x, cy: E.y, rot: E.rot + w, gone, where: "floor" };
  }
  // ---- the notes the hooves knock off: a flutter down to the floor ----
  GB_PLACE.notes.forEach((q, n) => {
    const t0 = P.pounds[n];
    if (t < t0) return;
    const N = GB_NOTES[q.i],
      x0 = (N.x0 + N.x1) / 2,
      y0 = (N.y0 + N.y1) / 2,
      u = gb_span(t, t0, t0 + P.noteFall);
    if (u >= 1) return out.notes.push({ i: q.i, x: q.x, y: q.y, rot: q.rot, squash: 0.45, where: "floor" });
    out.notes.push({ i: q.i, x: gb_lerp(x0, q.x, gb_ease(u)) + 26 * Math.sin(u * 9) * (1 - u), y: gb_lerp(y0, q.y, u * u * 0.4 + u * 0.6), rot: gb_lerp(0, q.rot, u) + 0.7 * Math.sin(u * 8) * (1 - u), squash: gb_lerp(1, 0.45, u * u), where: "air" });
  });
  return out;
}

/**
 * The scene, made by pickup.js with its helpers: E (the engine), L (ch1Pickup), go (the step), sayP (a line), sfx, pick (a sound
 * pick), wait, bridgeWalk, glow is drawn here.
 */
export function createGuardianBoard({ E, L, go, sayP, sfx, pick, wait, bridgeWalk }) {
  // (asked for with CORS like every room picture, picture-cutout.js roomImage: the desk cut-out is cut from v3 on preview hosts)
  const pic = (src) => roomImage(src);
  const v2 = pic(VENT_ROOM.picture),
    v3 = pic(GB_PICTURE);
  const ready = (p) => !!(p && p.complete && p.naturalWidth);

  // the scene's clock: -1 before the headbutt, END after it (and on any jump past it, ch1Pickup.gb missing)
  const clock = (l) => (!l.gb ? GB_PACE.end : l.gb.t);
  const frameOf = (l) => gbFrame(clock(l));

  /** Squatch at the grate, Mops comes in through it: "Wait here a moment." `then`: the vent room's talk (pickup.js). */
  function start(then) {
    const e = E(),
      l = L();
    l.gb = { t: -1, played: {}, glow: false, nodT: -1 };
    e.set("sqPose", "hidden");
    e.place("sq", PK_VENT.exitAt.x, PK_VENT.exitAt.y);
    e.set("moPose", "hidden");
    e.place("mops", PK_VENT.mopsIn.x, PK_VENT.mopsIn.y);
    go("grate");
    e.queue([
      wait(0.8),
      e.run(() => (e.set("moPose", "stand"), e.face("mops", 1), sfx("hide"))),
      ...bridgeWalk("mops", [GB_PLACE.say]),
      e.run(() => e.face("mops", -1)),
      ...sayP("mops", "mops-wait-here"),
      e.run(() => go("headbutt")),
      e.until((dt) => runTo(L(), (L().gb.t = Math.max(0, L().gb.t) + (dt || 0)))),
      e.run(() => comeIn()),
      ...rest(then),
    ]);
  }
  // one step of the headbutt: Mops where the clock says, its sounds as their moments pass; true at its end
  function runTo(l, t) {
    const e = E(),
      f = gbFrame(t),
      P = GB_PACE;
    e.place("mops", f.mops.x, GB_PLACE.hit.y);
    e.face("mops", f.mops.f);
    const once = (id, at, play) => t >= at && !l.gb.played[id] && ((l.gb.played[id] = true), play());
    P.pounds.forEach((p, n) => once("pound" + n, p, () => sfx("pop")));
    once("hit", P.hit, () => pick("clang"));
    once("land", P.land, () => sfx("pop"));
    if (t >= P.end) return (l.gb.t = P.end), true;
    return false;
  }
  // Squatch comes in through the grate; his eyes are gone from it
  function comeIn() {
    const e = E(),
      l = L();
    l.gb.t = GB_PACE.end;
    sfx("hide");
    go("marswall");
    e.place("mops", GB_PLACE.hit.x, GB_PLACE.hit.y);
    e.face("mops", -1);
    e.set("sqPose", "stand");
    e.place("sq", PK_VENT.exitAt.x, PK_VENT.exitAt.y);
    e.face("sq", 1);
  }

  /** A jump straight to `step` (?beat=pickup:<step>, tests, stills): the vent room at that moment, the rest as it plays. */
  function jump(step, then) {
    const e = E(),
      l = L();
    if (step === "grate") return start(then);
    l.gb = { t: step === "headbutt" ? 0 : GB_PACE.end, played: {}, glow: false, nodT: -1 };
    e.set("moPose", "stand");
    if (step === "headbutt") {
      e.set("sqPose", "hidden");
      go("headbutt");
      return e.queue([e.until((dt) => runTo(L(), (L().gb.t += dt || 0))), e.run(() => comeIn()), ...rest(then)]);
    }
    comeIn();
    if (step === "marswall") return e.queue(rest(then));
    e.place("sq", GB_PLACE.sqTo.x, GB_PLACE.sqTo.y);
    e.face("sq", 1);
    e.face("mops", 1);
    go("nod");
    l.gb.nodT = 0;
    e.queue([e.until((dt) => (L().gb.nodT += dt || 0) >= GB_PACE.nod + 0.3), ...ship(then)]);
  }
  // after the nod Mops turns the talk to the ship (Brian 2026-12-08: the jump to "They open every crate now." was awkward), then
  // the vent room's talk
  const ship = (then) => [...sayP("mops", "mops-about-ship"), E().run(() => then())];
  const rest = (then) => {
    const e = E();
    return [
      ...bridgeWalk("sq", GB_PLACE.sqPath),
      e.run(() => (e.face("sq", 1), e.face("mops", 1), (L().gb.glow = true))),
      ...sayP("sq", "sq-really-looked"),
      e.run(() => ((L().gb.glow = false), go("nod"), (L().gb.nodT = 0))),
      e.until((dt) => (L().gb.nodT += dt || 0) >= GB_PACE.nod + 0.3),
      ...ship(then),
    ];
  };

  /** The room's picture on pickup day: v3 (the board is a picture of its own from here on), or null to keep v2. */
  function picture(l) {
    return ready(v3) && ready(v2) ? v3 : null;
  }
  /** Over the picture, before anyone: the board while it is on the wall, and Squatch's eyes at the grate while he waits there. */
  function drawWall(ctx, l, pic) {
    const f = frameOf(l),
      out = {};
    // (on the wall, and knocked up on it at the hit: still behind his head, so his horns show on it)
    if (f.board && (f.board.where === "wall" || f.board.where === "jolt") && pic === v3) out.board = gbDrawBoard(ctx, v2, { ...f.board, cx: f.board.cx + (f.shake ? f.shake * Math.sin(f.t * 90) : 0) }) && f.board.where;
    if (E().get("sqPose") === "hidden" && (l.step === "grate" || l.step === "headbutt")) out.eyes = gbGrateEyes(ctx, pic, 1) && "grate";
    return out;
  }
  /** The board on the floor and the notes lying there, in the room's depth order (pickup.js sorts them with the people). */
  function depthItems(ctx, l, pic) {
    if (pic !== v3) return [];
    const f = frameOf(l),
      items = [];
    for (const n of f.notes) n.where === "floor" && items.push({ y: n.y, who: "note", f: () => gbDrawNote(ctx, v2, n.i, n) });
    f.board && f.board.where === "floor" && items.push({ y: GB_PLACE.heap.y, who: "board", f: () => gbDrawBoard(ctx, v2, f.board) });
    return items;
  }
  /** In front of everyone: the board in the air, the notes fluttering down, the impact marks, the glow on the search wall. */
  function drawFront(ctx, l, pic) {
    const f = frameOf(l),
      out = { marks: [] };
    if (pic === v3 && f.board && f.board.where === "air") (gbDrawBoard(ctx, v2, f.board), (out.boardAir = true));
    for (const n of f.notes) n.where === "air" && gbDrawNote(ctx, v2, n.i, n);
    for (const m of f.marks) {
      const at = m.by === "hoof" ? posed && posed.hooves[1] : posed && posed.poll;
      at && gbImpact(ctx, at.x, at.y, m.age, m.dir, m.size) && out.marks.push({ by: m.by, x: Math.round(at.x), y: Math.round(at.y) });
    }
    if (l.gb && l.gb.glow) for (const b of PK_VENT.flyers) drawNamedGlow(ctx, b, E().time(), 6);
    out.glow = !!(l.gb && l.gb.glow);
    out.board = f.board && f.board.where;
    out.boardAt = f.board && { cx: +f.board.cx.toFixed(1), cy: +f.board.cy.toFixed(1), rot: +f.board.rot.toFixed(3), corners: gbBoardCorners(f.board) };
    out.notes = f.notes.map((n) => n.where);
    out.t = +clock(l).toFixed(3);
    return out;
  }
  // the pose drawn last (where his hooves and head were: the impact marks go there)
  let posed = null;
  /** Mops as the scene poses him (reared up, the hit, proud, the nod); false when he is drawn the plain way. */
  function drawMops(ctx, l, m, km) {
    posed = null;
    if (!l.gb) return false;
    const e = E();
    if (l.step === "nod") {
      const u = gb_clamp(l.gb.nodT / GB_PACE.nod),
        k = Math.sin(Math.PI * u);
      return (posed = gbMopsPose(ctx, e, { x: m.x, y: m.y, k: km, f: m.f || -1, ...gb_mix(POSE.proud, POSE.nod, k), beard: 4 * k }));
    }
    if (l.step !== "headbutt" && l.step !== "marswall") return false;
    const f = frameOf(l);
    if (!f.mops.pose) return l.step === "headbutt" ? (e.drawMopsOn(ctx, m.x, m.y, km, { f: f.mops.f, walk: f.mops.walk }), { walk: true }) : false;
    // (after the headbutt he turns as the story turns him: to the grate as Squatch comes in, then to Squatch at the wall)
    return (posed = gbMopsPose(ctx, e, { x: m.x, y: m.y, k: km, f: l.step === "headbutt" ? f.mops.f : m.f || -1, ...f.mops.pose, beard: f.mops.beard }));
  }
  return { start, jump, picture, drawWall, depthItems, drawFront, drawMops, frame: gbFrame, owns: (step) => GB_STEPS.includes(step) };
}
