/**
 * The one capture rule at the party (party plan, "One capture rule"; Brian 2026-11-23 "Runs to wall alarm"; K10;
 * K29; CLAUDE.md "Capture: one rule everywhere"). The same in P2 and P4 (and P7 in half two):
 *   1. "shout": whoever saw Squatch shouts FUR! (drawn over them) ...
 *   2. "run":   ... and runs to the red FUR alarm on the back wall by the hallway doorway.
 *   3. "pull":  the first time in a play, a full-screen close-up shows a hand pulling it.
 *   4. "ring":  the bell rings, the alarm's own light flashes, the guests back away to the walls, and two guards
 *               in blue come in through the hallway doorway with cones.
 *   5. "search": the guards walk the hall from point to point, looking round. A guard that sees him walks at him;
 *               one that reaches him catches him (the LOCKUP card naming who saw him and where; the scene restarts).
 *               (At home only the guard's beam finds him; after a party alarm the guard looks round until he is
 *               under the bed.)
 *               Hidden in either plant while no guard is looking, the guards search, give up and leave: "They lost
 *               you." Through his home door, a guard follows him home a second and a half later and searches the room
 *               (HIDE · bed); not seeing him, he gives up and leaves: "home".
 *   6. "calm":  shown every time: the alarm stops, the guards walk out through the hallway doorway, the witness
 *               walks back and the guests drift back to their spots. After a hide at home this is watched from
 *               the door gap (the peek view), except in P4 with the flyer: he is home, and stays (party-capture.js).
 * The state lives in the party's game-state field (P.alarm), so a restart clears it. Numbers marked "pinned" are
 * Brian's approved values (docs/TUNING-PINS.json: guard-speed, guard-catch, home-search-delay, cone-feet).
 */
import { SPOTS, HALL, HOME_ROOM, HALL_SOLIDS, HALL_COUNTER, stepTo } from "./party-hall.js";
import { findPath } from "./tap-path.js";
import { stepRound } from "./room-model.js";
import { LUNCH_SOLIDS } from "./lunch-sneak-place.js";
import { coneFrom, coneSees, coneSeesPoint, lookAt } from "./party-watch.js";
import { SIGHT } from "./bay-watch.js";
import { torchShift } from "./party-guard-look.js";
import { adultPxFor } from "./room-sizes.js";

export const ALARM = Object.freeze({
  shout: 0.9, // seconds the FUR! shows before the witness runs
  run: 420, // PLACEHOLDER (was 320; a guest across the hall took 1.7 s, over the old 1.5 s rule) the witness's run to the alarm (pixels a second)
  closeUp: 2.4, // the first alarm's close-up of the hand pulling it: wordless, so it plays itself (Brian 30a: about 2 to 4 seconds)
  guardGap: 0.5, // the second guard comes in this long after the first
  guard: 120, // pinned: guard-speed
  reach: 36, // pinned: guard-catch
  feet: 70, // pinned: cone-feet (a guard notices him this close whichever way he faces)
  // pinned: home-search-delay (a guard follows him home this long after he goes through). 0.5 to 1.5, Brian
  // 2026-11-28: "it should have a second for him to get running in and get over toward the bed before security comes in".
  homeDelay: 1.5,
  search: 3.5, // how long the guards search a hidden Squatch before giving up
  homeSearch: 3, // how long the guard searches the home room
  doorLook: 0.8, // the home guard first looks round from the doorway
  bell: 2.1, // the alarm (three whoops, 1.8 s) sounds again this often while it is on (was 1.6 for the old bell)
  backAway: 34, // how far guests back away toward the walls
  calm: 140, // walking back to calm (pixels a second)
});
// The home room: where the guard comes in and where he searches from (party-hall.js HOME_ROOM).
const HOME = Object.freeze({ door: HOME_ROOM.guardDoor, look: HOME_ROOM.guardLook });

const step = stepTo;

/**
 * A guard in the hall walks round the furniture, never over it (Brian 2026-11-26, showing 6: "Security looks like
 * they're on top of plant"; they walked straight from point to point, through the middle plant's pot). `GUARD_AROUND`
 * is the floor a guard's feet may not touch: the stage, the bar's two stools and the two plant pots, each grown by a
 * person's feet box (party.js solids: 25 either side, 14 behind, 8 in front). The bar's strip is left out: the
 * guards come in past it, from the hallway doorway, and leave that way. The counter itself is in (party-hall.js
 * HALL_COUNTER, Brian 2026-11-28: "security ... keep walking over the bar"; before that the whole bar box was left out
 * with the strip, so a guard after Squatch behind the counter, or on his way out, walked straight over it). It grows
 * only on the hall's side and the top: the aisle behind it stays as wide as it is, so a guard can still follow him in.
 */
export const GUARD_FEET = Object.freeze({ side: 25, up: 14, down: 8 });
// (behind a plant pot its leaves stand this much taller on the floor: a guard does not brush through them either)
// (the leaves stand about 44 above the pot's back edge in the hall picture; a guard's feet stay 16 further back, so his
// legs are never drawn in them)
export const PLANT_LEAVES = 60;
/**
 * The catch reach for a guard and Squatch at feet `sq`: the pinned guard-catch, and, with Squatch in the leaves behind
 * a pot (floor a guard does not walk on), that much more over the leaves, so a guard still catches him there (the one
 * capture rule).
 */
export function catchReach(sq) {
  const inLeaves = GUARD_AROUND.some((b, i) => GUARD_PLANT[i] && sq.x > b.x0 && sq.x < b.x1 && sq.y > b.y0 && sq.y < b.y1);
  return ALARM.reach + (inLeaves ? PLANT_LEAVES + GUARD_FEET.down + 6 : 0);
}
const GUARD_PLANT = HALL_SOLIDS.filter((b) => !b.bar).map((b) => !!b.plant);
export const GUARD_AROUND = Object.freeze([
  ...HALL_SOLIDS.filter((b) => !b.bar).map((b) => Object.freeze({ x0: b.x0 - GUARD_FEET.side, x1: b.x1 + GUARD_FEET.side, y0: b.y0 - GUARD_FEET.down - (b.plant ? PLANT_LEAVES : 0), y1: b.y1 + GUARD_FEET.up })),
  // (the counter's left face and the end grow by the feet box; the aisle's two sides do not)
  ...HALL_COUNTER.map((b) => Object.freeze({ id: b.id, x0: b.x0 - (b.x0 < 900 ? GUARD_FEET.side : 0), x1: b.x1, y0: b.y0 - GUARD_FEET.down, y1: b.y1 + GUARD_FEET.up })),
]);
const GUARD_FLOOR = Object.freeze({ x0: 40, x1: 960, y0: 290, y1: 600 });
const GUARD_REPATH = 20;
// True when the straight walk from (ax, ay) to (bx, by) touches none of GUARD_AROUND (checked every 4 pixels).
function clearOfFurniture(ax, ay, bx, by, around = GUARD_AROUND) {
  const k = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
  for (let i = 0; i <= k; i++) {
    const x = ax + ((bx - ax) * i) / k,
      y = ay + ((by - ay) * i) / k;
    if (around.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1)) return false;
  }
  return true;
}
/**
 * One step of a hall guard toward (x, y), round the furniture (tap-path.js findPath on GUARD_AROUND). A place on the
 * furniture is swapped for the free floor nearest it. True once there.
 */
export function guardStep(g, x, y, speed, dt, around = GUARD_AROUND, floor = GUARD_FLOOR) {
  // A new way is worked out when the place is new or has moved 20 or more since (a guard after Squatch follows him
  // without working it out every frame); a smaller move only moves the walk's last point, when that was the place
  // and the last stretch to the new place is still clear of the furniture.
  const moved = g.path ? Math.hypot(g.pathFor.x - x, g.pathFor.y - y) : Infinity,
    n = g.path ? g.path.length : 0,
    from = n > 1 ? g.path[n - 2] : g,
    keep = moved < GUARD_REPATH && g.path[n - 1].x === g.pathTo.x && g.path[n - 1].y === g.pathTo.y && clearOfFurniture(from.x, from.y, x, y, around);
  if (keep) g.path[n - 1] = { x, y };
  else if (moved > 0) {
    g.pathFor = { x, y };
    // (no way found: straight there only if that is clear of the furniture, else he stays where he is)
    g.path = findPath({ x: g.x, y: g.y }, { x, y }, floor, around) || [clearOfFurniture(g.x, g.y, x, y, around) ? { x, y } : { x: g.x, y: g.y }];
  }
  g.pathTo = { x, y };
  const at = step(g, g.path[0].x, g.path[0].y, speed, dt);
  if (!at || g.path.length === 1) return at;
  g.path.shift();
  return false;
}

/**
 * One step of the alarm's witness (who saw him, running to pull the room's FUR alarm and back) toward (x, y): round the
 * room's things as the guards go round them (the place's `around` and `floor`, the hall's GUARD_AROUND), straight
 * where that is clear. True once there.
 */
function witnessStep(a, PL, x, y, speed, dt) {
  return stepRound("alarm-witness", a.w, x, y, speed, dt, PL.room, PL.around || GUARD_AROUND, PL.floor || GUARD_FLOOR, step);
}

/**
 * Rooms other than the party hall where the one capture rule runs (2026-11-26, the night's loading bay, evening.js):
 * by id, { room, run (where the witness runs to pull the room's FUR alarm), guardIn, search, around, floor, feet (the
 * "this close" circle, the pinned cone-feet when left out), register (seconds a guard's cone must stay on him before
 * he has seen him, 0 when left out) }. A room with no entry is the hall (SPOTS, SEARCH, GUARD_AROUND).
 */
const ALARM_PLACES = new Map();
export function addAlarmPlace(id, place) {
  ALARM_PLACES.set(id, Object.freeze({ ...place }));
}
const HALL_PLACE = Object.freeze({ room: "hall", run: SPOTS.alarmRun, guardIn: SPOTS.guardIn, search: null, around: null, floor: null, feet: null, register: 0 });
/** Tests: every room the rule runs in, [id, { room, run, guardIn, search, around, floor }], the hall ("") first. */
export function alarmPlaceList() {
  return [["", { ...HALL_PLACE, search: SEARCH, around: GUARD_AROUND, floor: GUARD_FLOOR }], ...ALARM_PLACES.entries()];
}
/**
 * The hall from the Day 2 lunch on: the stack of crates the lunch put there stays (lunch-sneak-place.js LUNCH_PLACES,
 * its floor in LUNCH_SOLIDS), so guards and the witness go round it too. Used by the lunch, the evening's snack bar
 * and the loading bay day's walk through the hall.
 */
export const HALL_FROM_LUNCH = "hall-lunch";
addAlarmPlace(HALL_FROM_LUNCH, {
  ...HALL_PLACE,
  around: [...GUARD_AROUND, ...LUNCH_SOLIDS.filter((b) => b.id === "crates").map((b) => ({ id: "crates", x0: b.x0 - GUARD_FEET.side, x1: b.x1 + GUARD_FEET.side, y0: b.y0 - GUARD_FEET.down, y1: b.y1 + GUARD_FEET.up }))],
  floor: GUARD_FLOOR,
  search: null,
});
const placeOf = (a) => (a && a.place && ALARM_PLACES.get(a.place)) || HALL_PLACE;

/**
 * Starts the rule: `witness` is { id, x, y } of who saw him, `where` the lockup card's "where-*" line id, `place` the
 * id of an addAlarmPlace room (none: the hall).
 */
export function startAlarm(P, witness, where, who = "who-tourist", place = "") {
  P.alarm = { phase: "shout", t: 0, w: { id: witness.id, x: witness.x, y: witness.y, hx: witness.x, hy: witness.y }, where, who, guards: [], bell: 0, last: null, hidden: "", lost: false, ...(place ? { place } : {}) };
}

/**
 * One frame. `api`: { E, size (the cone size), sq () (Squatch's feet), hidden () ("plant", "bed" or ""), room (),
 * closeUp (done) (shows the close-up, calls done), firstTime (), caught (whoId, whereId), lost (), calmDone (how),
 * people () (P.people: guests who back away and drift back), guardSearched (g) (optional: the home guard has
 * finished looking; true keeps him standing there, `held`, until someone sets him leaving) }.
 */
export function tickAlarm(P, dt, api) {
  const a = P.alarm;
  if (!a) return;
  a.t += dt;
  const E = api.E,
    sq = api.sq(),
    hidden = api.hidden(),
    PL = placeOf(a);
  if (a.phase === "shout") {
    a.t >= ALARM.shout && ((a.phase = "run"), (a.t = 0));
    return;
  }
  if (a.phase === "run") {
    // (round the room's things, never through them: room-model.js; Brian 2026-11-27, r5 9:29 "the robot appears to just be able to move through things")
    if (witnessStep(a, PL, PL.run.x, PL.run.y, ALARM.run, dt)) {
      a.phase = "pull";
      a.t = 0;
      if (api.firstTime()) ((a.closeUp = true), api.closeUp(() => ((a.closeUp = false), ring(a, E))));
      else ring(a, E);
    }
    return;
  }
  if (a.phase === "pull") return;
  // The bell keeps ringing while the alarm is on; the guests back away toward the walls. (Not for a guard who
  // follows him home after the hall has calmed down, `quiet`, nor while the guard at home stands talking, `held`.)
  // `over`: Mops has sent the guard off (party-after-alarm.js); the alarm is over for good, nothing rings again.
  if ((a.phase === "ring" || a.phase === "search" || a.phase === "home") && !a.quiet && !a.over && !(a.homeGuard && a.homeGuard.held)) {
    a.bell -= dt;
    a.bell <= 0 && ((a.bell = ALARM.bell), api.bell ? api.bell() : E.sfx("alarm"));
    for (const g of Object.values(api.people())) step(g, g.hx + g.ax, g.hy + g.ay, ALARM.calm, dt);
  }
  if (a.phase === "ring") {
    a.guards.length < 2 && a.t >= a.guards.length * ALARM.guardGap && a.guards.push({ x: PL.guardIn.x, y: PL.guardIn.y, a: PL.room === "hall" ? Math.PI : 0, room: PL.room });
    a.guards.length === 2 && ((a.phase = "search"), (a.t = 0));
  }
  if (a.phase === "ring" || a.phase === "search") {
    if (api.room() !== PL.room) {
      // He went through his door: a guard follows him home a moment later (homeDelay).
      a.phase = "home";
      a.t = 0;
      a.homeGuard = null;
      return;
    }
    searchHall(a, dt, api, sq, hidden, PL);
    return;
  }
  if (a.phase === "home") {
    searchHome(a, dt, api, sq, hidden);
    return;
  }
  if (a.phase === "calm") {
    let still = false;
    for (const g of a.guards) {
      const out = { x: PL.guardIn.x + (PL.room === "hall" ? 40 : -40), y: PL.guardIn.y },
        gone = g.room !== PL.room || guardStep(g, out.x, out.y, ALARM.guard, dt, PL.around || GUARD_AROUND, PL.floor || GUARD_FLOOR);
      g.a = Math.atan2(out.y - g.y, out.x - g.x);
      gone ? (g.room = "out") : (still = true);
    }
    witnessStep(a, PL, a.w.hx, a.w.hy, ALARM.calm, dt) || (still = true);
    for (const g of Object.values(api.people())) step(g, g.hx, g.hy, ALARM.calm, dt) || (still = true);
    if (!still && a.t > 0.6) {
      const how = a.hidden;
      P.alarm = null;
      api.calmDone(how);
    }
  }
}

function ring(a, E) {
  a.phase = "ring";
  a.t = 0;
  a.bell = 0;
}

/** The guards' cones (for drawing and for sight). */
export function guardCones(a, size) {
  const room = placeOf(a).room;
  return (a ? a.guards : []).filter((g) => g.room === room).map((g, i) => ({ ...torchCone("guard" + i, g, size), hot: !!g.sees }));
}
/**
 * A guard's cone is his flashlight's beam, always shown (Brian 2026-11-28, #41: "security, it's because they're always
 * carrying their flashlights, right? ... their cones are their flashlights"; it replaces "flashlights only while
 * searching", #27): it starts at the flashlight in his hand (drawPerson LOOKS.guard, drawn 1.02 grown-ups tall, facing
 * the way he looks) and lies along the floor the way he looks. The catch rule is unchanged.
 */
function torchCone(id, g, size) {
  const c = coneFrom(id, g.x, g.y, g.a, size),
    t = torchShift(g, adultPxFor(g.room) * 1.02, Math.cos(g.a) < 0 ? -1 : 1);
  return { ...c, ox: c.ox + t.dx, oy: c.oy + t.dy, beam: true, always: true };
}

// Where the guards look when nobody has seen him: they walk the hall from point to point, looking round at each.
export const SEARCH = Object.freeze([
  { x: 470, y: 460 },
  { x: 300, y: 520 },
  { x: 650, y: 540 },
  { x: 480, y: 575 },
  { x: 220, y: 430 },
  { x: 700, y: 430 },
]);

function searchHall(a, dt, api, sq, hidden, PL = HALL_PLACE) {
  const size = api.size();
  // A hide only counts if no guard was looking at him as he stepped in (a.spotted is set then).
  const safe = !!hidden && !a.spotted;
  a.guards.forEach((g, i) => {
    const c = torchCone("guard" + i, g, size),
      feet = PL.feet == null ? ALARM.feet : PL.feet,
      onHim = !safe && ((api.sees ? api.sees(c, sq) : coneSees(c, sq)) || Math.hypot(sq.x - g.x, sq.y - g.y) < feet);
    // (a place with `register`: the cone must stay on him that long before the guard has seen him; the hall: at once)
    g.seeT = onHim ? (g.seeT || 0) + dt : 0;
    const sees = onHim && g.seeT >= (PL.register || 0);
    g.sees = sees;
    sees && (a.last = { x: sq.x, y: sq.y });
    // Seen: at him. Lost him: to where he was last seen. Otherwise the search walk, point to point.
    g.next = g.next == null ? i * 3 : g.next;
    const search = PL.search || SEARCH,
      to = sees || (a.last && !safe) ? a.last : search[g.next % search.length];
    const there = guardStep(g, to.x, to.y, ALARM.guard, dt, PL.around || GUARD_AROUND, PL.floor || GUARD_FLOOR);
    if (there && !sees) {
      // (where he was last seen may be on the furniture: the guard got as near as the floor lets him)
      a.last && to === a.last && (a.last = null);
      g.look = (g.look || 0) + dt;
      g.a += Math.sin(g.look * 3) * dt * 2.5;
      g.look > 1.2 && ((g.look = 0), (g.next = g.next + 1));
    } else g.a = Math.atan2(to.y - g.y, to.x - g.x);
    if (!safe && a.phase !== "caught" && Math.hypot(sq.x - g.x, sq.y - g.y) < (PL.room === "hall" ? catchReach(sq) : ALARM.reach)) {
      api.caught(a.who, a.where);
      a.phase = "caught";
    }
  });
  if (safe) {
    a.hidden = hidden;
    a.st = (a.st || 0) + dt;
    if (a.st >= ALARM.search) {
      a.phase = "calm";
      a.t = 0;
      api.lost();
    }
  } else a.st = 0;
}

function searchHome(a, dt, api, sq, hidden) {
  if (!a.homeGuard) {
    if (a.t < ALARM.homeDelay) return;
    a.homeGuard = { x: HOME.door.x + 40, y: HOME.door.y, a: Math.PI, sweep: 0, room: "closet" };
    // the guard in the hall left it to follow him
    a.guards[0] && (a.guards[0].room = "out");
  }
  const g = a.homeGuard;
  if (g.leaving) {
    // (by the way he is given, `exit`, first: along the back of the room, clear of Mops)
    if (g.exit && g.exit.length) {
      const w = g.exit[0];
      step(g, w.x, w.y, ALARM.guard, dt) && g.exit.shift();
      g.a = Math.atan2(w.y - g.y, w.x - g.x);
      return;
    }
    if (step(g, HOME.door.x + 60, HOME.door.y, ALARM.guard, dt)) {
      a.homeGuard = null;
      a.phase = "calm";
      a.t = 0;
      a.hidden = "home";
      api.lost();
    }
    g.a = 0;
    return;
  }
  // Held: his search is over and someone has come in to talk to him (party-after-alarm.js lets him go, and may
  // send him a step aside first, `to`).
  if (g.held) {
    g.sees = false;
    if (g.to) {
      g.a = Math.atan2(g.to.y - g.y, g.to.x - g.x);
      step(g, g.to.x, g.to.y, ALARM.guard, dt) && ((g.to = null), g.faceTo != null && (g.a = g.faceTo));
    }
    return;
  }
  // While he sees Squatch (`after`: he saw him last frame) he does not look round or walk back to his looking
  // place: his light stays on Squatch and he keeps coming. Out of his light (under the bed, behind him, too far)
  // Squatch is lost again and he goes back to looking round. (Before, he stepped at Squatch and then back to his
  // looking place every frame, gave up, and "They lost you." was said to a kid standing in his flashlight's light.)
  if (!g.after) {
    g.door = (g.door || 0) + dt;
    const arrived = g.door > ALARM.doorLook && step(g, HOME.look.x, HOME.look.y, ALARM.guard, dt);
    // `turn` (-1 to 1) is how far his head is turned as he looks round: it follows the very swing his cone makes.
    if (arrived) {
      g.sweep += dt;
      g.turn = Math.sin(g.sweep * 1.6);
      // `back`: after a look round with Squatch not under the bed he turns and looks round the other way (the door
      // side), and so on, until he finds him or he is hidden (Brian 2026-11-25: only his beam finds him)
      g.a = (g.back ? 0 : Math.PI) + g.turn * 0.55 * (g.back ? -1 : 1);
    } else if (g.door > ALARM.doorLook) ((g.a = Math.atan2(HOME.look.y - g.y, HOME.look.x - g.x)), (g.turn = 0));
    else ((g.turn = Math.sin(g.door * 4)), (g.a = Math.PI + g.turn * 0.4));
  } else g.turn = 0;
  // At home only his flashlight's beam finds him (Brian 2026-11-25: "It's only if you're in the cone of the
  // security, they see you"): no "this close whichever way he faces" rule here, so he need not be under the bed
  // before the guard walks in.
  // Brian 2026-11-28: "if security comes in, it doesn't seem like they can actually catch you. You just walk around and
  // they keep shining the flashlight on you." A beam that holds him SIGHT.register (about half a second, the "?"
  // over the guard meanwhile) is the catch, as everywhere else (DECISIONS "A cone reacts only once it has held him");
  // before, only walking up to him caught him, and a kid who kept walking was never caught.
  const c = coneFrom("guard-home", g.x, g.y, g.a, api.size()),
    onHim = !hidden && !a.over && coneSeesPoint(c, sq);
  g.seeT = onHim ? (g.seeT || 0) + dt : 0;
  const sees = onHim && g.seeT >= SIGHT.register;
  g.sees = sees;
  g.after = onHim;
  if (onHim) {
    // He walks at Squatch, his light on him; it holding him (or reaching him) is the catch (a guard saw him at home).
    step(g, sq.x, sq.y, ALARM.guard, dt);
    g.a = lookAt(g.x, g.y, { x: sq.x, y: sq.y - 20 });
    if (sees || Math.hypot(sq.x - g.x, sq.y - g.y) < ALARM.reach) {
      api.caught("who-guard", "where-home");
      a.phase = "caught";
    }
  }
  // He gives up after a search with Squatch under the bed. He leaves, unless the party has something to say to him
  // first (`api.guardSearched`: Mops comes in, party-after-alarm.js).
  // Not seeing him, he gives up after a look round (under the bed or not: only the beam finds him). After a party
  // alarm (`api.hideFirst`: Mops comes in and sends him off, and the card waits under the bed) he gives up only once
  // Squatch is under the bed; until then he turns and looks round the other way.
  if (!onHim && g.sweep >= ALARM.homeSearch) {
    if (hidden !== "bed" && api.hideFirst && api.hideFirst()) return void ((g.sweep = 0), (g.back = !g.back));
    api.guardSearched && api.guardSearched(g) ? ((g.held = true), (g.turn = null)) : (g.leaving = true);
  }
}

/**
 * Whoever caught him, for the catch moment before the LOCKUP card (catch-moment.js; Brian 2026-11-28): the guard nearest
 * Squatch `sq` in `room` once the alarm has caught him, drawn `tall` (a grown-up and a bit when left out), or null.
 */
export function alarmCatcher(a, room, sq, tall = 0) {
  if (!a || a.phase !== "caught" || !sq) return null;
  const near = (a.homeGuard && room === "closet" ? [a.homeGuard] : a.guards.filter((g) => g.room === room)).sort((p, q) => Math.hypot(p.x - sq.x, p.y - sq.y) - Math.hypot(q.x - sq.x, q.y - sq.y))[0];
  return near ? { obj: near, tall: tall || adultPxFor(room) * 1.02 } : null;
}
/** The home guard's cone, while one is in the home room; `draw` moves where it is drawn (his flashlight). */
export function homeGuardCone(a, size, draw = null) {
  const g = a && a.homeGuard;
  return g ? { ...coneFrom("guard-home", g.x, g.y, g.a, size, draw), hot: !!g.sees } : null;
}
