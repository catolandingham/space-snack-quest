/**
 * Who starts which party game (P6; Brian 2026-12-05 and his clicks of 2026-12-06; design note on PR #173,
 * docs/party-talk-triggers/PARTY-TALK-TRIGGERS.md). Nothing in the party starts by itself: Squatch walks up to a
 * person and a TALK button shows only while he stands close to that person; pressing it starts that person's game.
 * Six games count: the friend dance (the teal guest), the octopus (hug, then the chase), the snack bar (the
 * bartender), the official dance (Isfred), Hit Balloon (the robot guest) and, since 2026-12-11, the group photo (the
 * camera tourist, party-photo.js). A loss counts as done, and replaying for fun is allowed (the photo is once a
 * party). After each game he is back on the floor. The night ends when every game is done, or when
 * the party's floor time runs out (COOL_HAT_SECONDS in party-free.js; the clock stops during a game, see tripOn).
 * A game's state lives on the party's own saved state (ch1PartyNow): `p.done[id]`, kept by a step restart (party.js
 * passes `done` on) and cleared with the chapter's reset, like the rest of the party.
 *
 * HOOK for Hit Balloon (PR #170, still a separate page, not in the game): when the game is added as a module it calls
 * `registerHitBalloon({ start(onEnd) })` (below; the bridge has it too, `window.SSQ.registerHitBalloon`) and calls
 * `onEnd("win" | "loss")` when its show is over. Until it is there, the robot has no TALK button, and the night's
 * "all done" means the five games that are in the game.
 * No yellow glow shows who is left (Brian 2026-12-06: "no glow").
 */
import { partyLine } from "./party-lines.js";
import { CAST } from "./party-hall.js";
import { chasing, inParkour } from "./party-octopus.js";
import { photoActive } from "./party-photo.js";

// How close his feet must be to a person for that person's TALK button (game pixels). Guests keep CLEAR_OF_SQUATCH
// (56) away from him, so a little more than that; the bartender stands behind her counter, so further.
export const TALK_NEAR = Object.freeze({ guest: 96, bartender: 130 });

/**
 * The six games. `id` is the key in `p.done`; `who` the person he talks to; `line` the button's words.
 * (`done.dance` is the friend dance, as it was the dance before; the others are new keys on the same object.)
 */
export const GAMES = Object.freeze([
  Object.freeze({ id: "dance", who: "teal", line: "button-talk-dancer", near: TALK_NEAR.guest }),
  Object.freeze({ id: "octopus", who: "octopus-guest", line: "button-talk-octopus", near: TALK_NEAR.guest }),
  Object.freeze({ id: "snacks", who: "bartender", line: "button-talk-bartender", near: TALK_NEAR.bartender }),
  Object.freeze({ id: "official", who: "isfred", line: "button-talk-isfred", near: TALK_NEAR.guest }),
  Object.freeze({ id: "balloon", who: "robot", line: "button-talk-robot", near: TALK_NEAR.guest, hook: "hitBalloon" }),
  // the group photo (Brian 2026-12-11, "Yes, photo back - trigger idea is perfect"): the camera tourist with his tripod
  Object.freeze({ id: "photo", who: "camera", line: "button-talk-camera", near: TALK_NEAR.guest }),
]);

let balloon = null;
/**
 * Hit Balloon's hand-over (a module of its own, or the bridge's `registerHitBalloon` for the older program and the
 * tests): `{ start(onEnd) }`. Pass null to take it away.
 */
export function registerHitBalloon(impl) {
  balloon = impl && typeof impl.start === "function" ? impl : null;
}
/** Hit Balloon's hand-over, or null while the game is not in the build (see the HOOK note above). */
export const balloonHook = () => balloon;

/** The games that are in the build now (all five once Hit Balloon is). */
export const gamesIn = () => GAMES.filter((g) => !g.hook || balloonHook());

/** True once every game that is in the build is done (a loss counts). */
export const allDone = (p) => !!p && !!p.done && gamesIn().every((g) => p.done[g.id]);

/**
 * True while a game is on and the party's floor clock stands still (Brian 2026-12-06, clicked: the 3 minutes count
 * only floor time): a dance (the friend's or Isfred's), the snack close-up, the octopus's hug, Spacesuit Parkour, Hit Balloon, the group photo (from the press on TALK · camera tourist until everyone is back).
 */
export const tripOn = (p) => !!p && !!(p.dance || p.snack || chasing(p.oct) || inParkour(p.oct) || p.balloon || p.trip || photoActive(p));
// `p.trip` is set the moment TALK · bartender is pressed (the walk to the bar), so the clock stops from the press itself;
// `p.balloon` does the same from the press on TALK · robot (the invite line, then the frame).

/** Where a person stands now (feet, game positions), or null. */
export function personAtFeet(p, who) {
  if (who === "bartender") return p.bartenderAt || CAST.bartender;
  if (who === "isfred") return p.isfred || null;
  return (p.people && p.people[who]) || null;
}

/** A game is done: win or loss, it counts (Brian 2026-12-05, 1:33 AM). */
export function finishGame(p, id) {
  p.done = p.done || {};
  p.done[id] = true;
}

/**
 * The TALK buttons on offer now, as the big button's spot entries. `ctx`: { tall (a grown-up's height in the hall),
 * busy (a moment that must not be cut in: the pyramid crashing, everyone staring), furShows, snacksLeft, go: { dance,
 * octopus, snacks, official, balloon, photo: (game) => void } }. A button shows only while his feet are within the person's
 * `near`, which the big button's own distance test (the spot's x, y and r) takes care of.
 */
export function talkSpots(p, ctx) {
  const out = [];
  if (!p || p.scene !== "P6" || p.pose !== "stand" || photoActive(p) || p.dance || p.snack || p.balloon || p.alarm || chasing(p.oct) || inParkour(p.oct) || ctx.busy || ctx.furShows) return out;
  for (const g of gamesIn()) {
    const at = personAtFeet(p, g.who);
    if (!at) continue;
    // each game's own door: who is there to talk to right now
    if (g.id === "octopus" && !(p.oct && p.oct.mode === "snacks")) continue;
    if (g.id === "snacks" && (p.snacks.toppled || ctx.snacksLeft <= 0)) continue;
    if ((g.id === "dance" || g.id === "balloon") && p.people[g.who].task) continue;
    // the photo is done once a party, a miss included; the tourist is not offered while he is walking back or in the alarm
    if (g.id === "photo" && (p.done[g.id] || p.shot || p.people.camera.task)) continue;
    if (p.close && p.close.gone && p.close.gone[g.who]) continue;
    const [verb, cap] = partyLine(g.line).split(" · ");
    out.push({ id: "talk-" + g.id, verb, cap, who: "sq", x: at.x, y: at.y, r: g.near, thing: { x0: at.x - 28, x1: at.x + 28, y0: at.y - ctx.tall, y1: at.y }, f: () => ctx.go[g.id](g) });
  }
  return out;
}

/**
 * TALK · robot is pressed: the party's clock stops from now on (`p.balloon` is the flag) and the invite line comes
 * first. Returns false (and sets nothing) while the game is not in the build.
 */
export function beginBalloon(p) {
  if (!balloonHook()) return false;
  p.balloon = { t: 0 };
  return true;
}

/**
 * The robot has said his line: Hit Balloon starts. When the show ends, win or loss (or its page fails to load, which
 * counts as a loss), it counts as done and `onBack` runs (he is back on the floor). Does nothing if the night has
 * moved on since the press (an alarm clears `p.balloon`, `endBalloon`). Returns false when nothing started.
 */
export function startBalloon(p, onBack) {
  const hook = balloonHook();
  if (!hook || !p.balloon || p.balloon.on) return false;
  const mine = p.balloon;
  mine.on = true;
  mine.leave = hook.start((result) => {
    if (p.balloon !== mine) return;
    p.balloon = null;
    finishGame(p, "balloon");
    onBack(result);
  });
  return true;
}

/** The night moved on while Hit Balloon was up or about to be (an alarm): the frame goes and the flag is cleared. */
export function endBalloon(p) {
  const b = p.balloon;
  p.balloon = null;
  b && typeof b.leave === "function" && b.leave();
}

/** The slow sway while he walks the floor (his picture only, a few pixels either way; no feet move). */
export const SWAY = Object.freeze({ amp: 4, period: 2.6 });
export const swayX = (t) => SWAY.amp * Math.sin((2 * Math.PI * t) / SWAY.period);
