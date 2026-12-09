/**
 * Easter egg 2, the potato the bartender brings out (Brian approved the idea and the lines, 2026-11-28).
 *
 *   - Unless he stole every snack (party-snacks.js snackRecord `all`; a toppled pile does not count; Brian 2026-11-29: "You
 *     only get to potato if you stole all the food during the party, that's what makes it a secret") there is no potato,
 *     and a tap on the bar is an ordinary tap (t188u, t200u).
 *   - Once every snack is gone it starts ON ITS OWN, at the next free moment (Brian 2026-11-30: "we did take every snack from
 *     bar but didn't get potato line"; his 2026-11-29 words: the close-up "plays on its own ... only after stealing all the
 *     food"): not over another scene (the snack close-up, the dance, the photo, the conga, an octopus chase, an alarm, a
 *     bubble), and not while he is walking. A tap on the bar at a free moment starts it too (it never has to). It walks
 *     Squatch to the bar's standing spot (SNACK_SPOT, the engine's walk) and plays the exchange in the guests' and the bartender's own bubbles:
 *     the octopus guest "Got any snacks?", the bartender "Somehow it's all gone. This is all we've got left." (each waits
 *     for NEXT, t200u). Then the bartender brings the potato out (t201u: "Bartender brings out potato, it doesn't just
 *     appear"): she walks up her aisle behind the counter (her own hall walk: the party's p.bartenderAt with `walk`, as the
 *     closing-time ending walks her), stops, and walks back carrying it in her hand (her own hanging hand: drawPerson's
 *     arm, nothing added to her), then the potato slides across the counter top from her side to its spot, and she
 *     goes back to her place. Brian, 2026-12-08 (Snack Quest Chat), picked "Slide it across" for how it gets there: no
 *     new pose for her (drawPerson's `reach` is the guard's catch arm, never hers), the potato's own picture leaves her
 *     hand, drops to the counter's top at her side and slides along it to its spot over SLIDE.seconds, with the board's
 *     short "swish" as it goes.
 *   - As soon as she has put it on the bar, the close-up of the potato plays on its own (Brian 2026-11-29; egg-potato-art.js,
 *     his flattened picture). In that picture Squatch thinks "Hello, me!" in the game's thought cloud over him
 *     (thought-bubble.js), and the picture waits for NEXT; then she walks home and play goes on. Nothing is tapped.
 * Optional taps for curious players: no yellow outline, no glow, no chip; the goal's own yellow thing comes first
 * (egg-run.js eggYields). Party free play (P6) only, when nothing is up, nobody is chasing him and the close-up is shut.
 * That the potato is out is kept here, against this party's own state object (a WeakSet), so a restart or the chapter
 * reset (a new party state) has no potato; nothing is written into the game state. The bartender's place and the talker
 * are put back as they were.
 *
 * Brian said yes to the potato on 2026-11-29.
 */
import { EGG_LINES } from "./egg-lines.js";
import { markEggFound } from "./egg-found.js";
import { eggFree, eggOn, eggYields, startEgg, settleEgg, eggWalk, eggPause } from "./egg-run.js";
import { snackRecord } from "./party-snacks.js";
import { SNACK_SPOT, HALL_COUNTER, CAST } from "./party-hall.js";
import { drawPotato, POTATO_SIZE, potatoZoomThought, clearPotatoZoom } from "./egg-potato-art.js";
import { cutawaySteps } from "./cutaway.js";

export { drawPotato };

/** The potato on the counter end's top (game positions; where the pyramid stood, left of it): its middle, and its box. */
export const POTATO = Object.freeze({
  x: 846,
  y: 563,
  w: POTATO_SIZE.w,
  h: POTATO_SIZE.h,
  box: Object.freeze({ x0: 846 - POTATO_SIZE.w / 2, y0: 563 - POTATO_SIZE.h / 2, x1: 846 + POTATO_SIZE.w / 2, y1: 563 + POTATO_SIZE.h / 2 }),
});
/** Where Squatch stands to think at it: the floor at the counter end's left end. */
export const POTATO_STAND = Object.freeze({ x: 790, y: 574 });
/** The bar a tap starts the exchange on: the counter and its end (party-hall.js HALL_COUNTER, without the aisle wall). */
export const BAR_TAP = Object.freeze(HALL_COUNTER.filter((b) => b.id !== "aisle-wall"));
/**
 * The bartender's trip for it: up her aisle to `back`, a `wait` there, back down to `counter` behind the counter end
 * (her hanging hand then over the counter), the cut, then home. Speed in game px a second. PLACEHOLDERS.
 */
export const FETCH = Object.freeze({ back: Object.freeze({ x: 893, y: 400 }), counter: Object.freeze({ x: 893, y: 532 }), wait: 0.7, speed: 110, set: 0.35 });
/**
 * The slide across the counter (Brian 2026-12-08, "Slide it across"): `seconds` from her hand to its spot; the first `drop`
 * share of it goes from her hand down to the counter's top at her side, the rest slides along the top to POTATO, easing
 * out. PLACEHOLDERS for Brian.
 */
export const SLIDE = Object.freeze({ seconds: 0.7, drop: 0.2 });
/** Where the potato is `k` (0 to 1) of the way through the slide, from her hand `hand` (game positions). */
export function slidePoint(hand, k) {
  const f = Math.max(0, Math.min(1, k)),
    side = { x: hand.x, y: POTATO.y };
  if (f <= SLIDE.drop) {
    const d = f / SLIDE.drop;
    return { x: hand.x, y: hand.y + (side.y - hand.y) * d * d };
  }
  const s = (f - SLIDE.drop) / (1 - SLIDE.drop),
    ease = 1 - (1 - s) * (1 - s);
  return { x: side.x + (POTATO.x - side.x) * ease, y: side.y };
}
/** Brian approved the potato (2026-11-29). */
export const EGG_POTATO_PENDING = false;
export const EGG_POTATO_ID = "eggpotato";
/** After the close-up Squatch takes the potato (Brian 2026-11-29: "let\'s have squatch grab it and it\'ll count as \'rescued potato\' in secrets"): seconds it travels from the bar to his paw, and seconds he holds it before it is tucked away. PLACEHOLDERS. */
export const GRAB = Object.freeze({ reach: 0.55, hold: 0.45 });

/** Tests: the thought the zoom last drew ({ text, kind: "thought-cloud", tag: false, box, trail }), or null. */
export function eggPotatoThought() {
  return potatoZoomThought();
}

let drawn = 0;
/** Tests: how many times the potato was drawn. */
export function eggPotatoDrawn() {
  return drawn;
}

export function createEggPotato(bridge) {
  const E = () => bridge.engine();
  let run = null;
  // the parties (their state objects) whose bartender has brought the potato out
  const outFor = new WeakSet();
  // the parties whose Squatch has taken it (it is tucked away: no longer drawn, and not offered again)
  const takenFor = new WeakSet();
  const party = () => bridge.beat("ch1-party");
  const sceneNow = () => {
    const p = party();
    return p && p.active && p.active() && p.now ? p.now() : null;
  };
  const partyState = (e) => e.get("ch1PartyNow");
  const isOut = (e) => {
    const p = partyState(e);
    return !!p && typeof p === "object" && outFor.has(p);
  };
  const isTaken = (e) => {
    const p = partyState(e);
    return !!p && typeof p === "object" && takenFor.has(p);
  };
  // her hanging hand (drawPerson: the arm at 17.5 from her middle, hand 38 up, in a grown-up's hundredths), on the
  // counter's side of her as she faces the room; her bob is drawPerson's own
  const handOf = (e, at) => {
    const h = e.hallSizes().adult,
      k = h / 100,
      t = e.time(),
      bob = Math.sin(t * 2 + at.x * 0.01) * h * 0.012;
    return { x: at.x - 17.5 * k, y: at.y - 38 * k + bob + 3 * k };
  };
  bridge.addDepthSource((room, ctx) => {
    const e = E();
    if (!e || !ctx) return [];
    settleEgg(e, run);
    const now = sceneNow();
    if (room !== "hall" || !now || now.scene !== "P6") return [];
    const out = [];
    const carry = run && !run.ended && run.carry;
    if (carry) {
      const at = partyState(e).bartenderAt || CAST.bartender,
        hand = handOf(e, at);
      out.push({ y: at.y + 1, d: () => (drawn++, drawPotato(ctx, hand.x, hand.y)) });
    } else if (run && !run.ended && run.slide) {
      // the slide: from her hand down to the counter's top at her side, then along it to its spot (drawn over the counter)
      const at = slidePoint(run.slide.hand, (e.time() - run.slide.t0) / SLIDE.seconds);
      out.push({ y: POTATO.y - 12, d: () => (drawn++, (run.slide.at = at), drawPotato(ctx, at.x, at.y)) });
    } else if (run && !run.ended && run.grab) {
      // the grab: the potato goes from the bar to his paw (his own drawing is unchanged), and is held there a moment
      const sq = e.pos("sq"),
        sk = e.squatchScale(),
        paw = { x: sq.x + (sq.f || 1) * 12 * sk, y: sq.y - 16 * sk },
        f = Math.max(0, Math.min(1, (e.time() - run.grab.t0) / GRAB.reach)),
        at = { x: POTATO.x + (paw.x - POTATO.x) * f, y: POTATO.y + (paw.y - POTATO.y) * f };
      out.push({ y: sq.y + 1, d: () => (drawn++, drawPotato(ctx, at.x, at.y)) });
    } else if (isOut(e) && !isTaken(e)) out.push({ y: POTATO.y - 12, d: () => (drawn++, drawPotato(ctx, POTATO.x, POTATO.y)) });
    return out;
  });
  /** True only when he stole every snack (Brian 2026-11-29: "You only get to potato if you stole all the food"; a toppled pile does not count). */
  const foodGone = (e) => {
    const p = partyState(e),
      r = p && p.snacks ? snackRecord(p.snacks) : null;
    return !!r && r.all && r.left === 0;
  };
  const free = (e) => {
    const now = sceneNow();
    return (
      !!now &&
      e.room() === "hall" &&
      now.scene === "P6" &&
      now.phase === "free" &&
      now.pose === "stand" &&
      !now.alarm &&
      !now.dance &&
      !now.snack &&
      !now.stare &&
      !now.card &&
      !now.close &&
      !now.shot &&
      !(now.oct && ["chase", "hug", "lunge", "ready"].includes(now.oct.mode)) &&
      eggFree(e) &&
      foodGone(e) &&
      !e.get("walkTo") &&
      !(e.get("sq") || {}).moving
    );
  };
  // the bartender's own walk: her place in the party state, with `walk` while she heads up her aisle (party-view.js)
  const walkBartender = (e, to, away) =>
    e.until((dt) => {
      const p = partyState(e);
      if (!p) return true;
      const at = p.bartenderAt,
        dx = to.x - at.x,
        dy = to.y - at.y,
        d = Math.hypot(dx, dy),
        s = FETCH.speed * dt;
      if (d <= s) return (p.bartenderAt = { x: to.x, y: to.y, walk: away }), true;
      p.bartenderAt = { x: at.x + (dx / d) * s, y: at.y + (dy / d) * s, walk: away };
      return false;
    });
  // the exchange at the bar, then she brings the potato out
  function playBar(e) {
    const p = partyState(e),
      had = { at: Object.prototype.hasOwnProperty.call(p, "bartenderAt"), was: p.bartenderAt, talker: Object.prototype.hasOwnProperty.call(p, "talker"), talkerWas: p.talker };
    const home = p.bartenderAt || CAST.bartender;
    run = startEgg(e, {}, () => {
      const q = partyState(e);
      if (q === p) {
        had.at ? (q.bartenderAt = had.was) : delete q.bartenderAt;
        had.talker ? (q.talker = had.talkerWas) : delete q.talker;
      }
      run.carry = false;
      run.slide = null;
    });
    e.set("ctrl", false);
    const r = run,
      [oct, bar] = EGG_LINES.potatoBar;
    r.play([
      eggWalk(e, "sq", SNACK_SPOT.x, SNACK_SPOT.y, 230),
      e.run(() => (e.still("sq"), e.face("sq", 1), (p.talker = oct.guest))),
      e.say(oct.who, oct.text, oct.style),
      e.say(bar.who, bar.text, bar.style),
      e.run(() => {
        had.talker ? (p.talker = had.talkerWas) : delete p.talker;
        p.bartenderAt = { x: home.x, y: home.y, walk: true };
      }),
      walkBartender(e, FETCH.back, true),
      eggPause(e, FETCH.wait),
      e.run(() => (r.carry = true)),
      walkBartender(e, FETCH.counter, false),
      eggPause(e, FETCH.set),
      // Brian 2026-12-08, "Slide it across": it leaves her hand and slides along the counter to its spot (no new pose)
      e.run(() => {
        const at = partyState(e).bartenderAt || CAST.bartender;
        r.slide = { t0: e.time(), hand: handOf(e, at), at: null };
        r.carry = false;
        bridge.boardSound && bridge.boardSound("swish");
      }),
      eggPause(e, SLIDE.seconds),
      e.run(() => ((r.slide = null), outFor.add(p))),
      eggPause(e, FETCH.set),
      // Brian 2026-11-29: the potato's close-up plays on its own when she has put it on the bar (his flattened picture,
      // his thought "Hello, me!" over Squatch); NEXT ends it. Then Squatch grabs it, and that is the potato secret.
      ...cutawaySteps(EGG_POTATO_ID),
      // then Squatch takes it: from the bar into his paw, held a moment, then tucked away (not drawn after that)
      eggWalk(e, "sq", POTATO_STAND.x, POTATO_STAND.y, 230),
      e.run(() => (e.still("sq"), e.face("sq", POTATO.x >= e.pos("sq").x ? 1 : -1), (r.grab = { t0: e.time() }))),
      eggPause(e, GRAB.reach + GRAB.hold),
      e.run(() => {
        r.grab = null;
        takenFor.add(p);
        // THE POTATO SECRET ("Rescued potato", Brian 2026-11-29): found when Squatch grabs it, not on a tap or the close-up.
        markEggFound("potato");
      }),
      walkBartender(e, home, false),
      e.run(() => r.end(true)),
    ]);
  }
  // Brian 2026-11-30: it starts by itself once the bar is empty, at the first free moment (free(): nothing else is playing)
  bridge.addFrameHook &&
    bridge.addFrameHook((e) => {
      if ((run && !run.ended) || isOut(e) || !free(e)) return;
      playBar(e);
    });
  const egg = {
    id: "potato",
    tapAt(e, x, y) {
      if ((run && !run.ended) || !free(e) || eggYields(e, x, y)) return false;
      // once the potato is out there is nothing to tap: its close-up played by itself
      if (isOut(e)) return false;
      if (!BAR_TAP.some((b) => eggOn(b, x, y, 0))) return false;
      playBar(e);
      return true;
    },
    running: () => !!run && !run.ended,
    /** Tests: what this egg last drew (a count of potatoes drawn). */
    drawn: eggPotatoDrawn,
    /** Tests: the thought up now (eggPotatoThought). */
    thought: eggPotatoThought,
    /** Tests: the potato is out on the counter for this party; and the potato's place now (in her hand, or on it). */
    out: () => !!E() && isOut(E()) && !isTaken(E()) && !(run && !run.ended && run.grab),
    /** Tests: the potato is in his paw now; and it has been tucked away. */
    held: () => !!run && !run.ended && !!run.grab,
    taken: () => !!E() && isTaken(E()),
    carrying: () => !!run && !run.ended && !!run.carry,
    /** Tests: the potato slides across the counter now; and where it was last drawn in the slide (game positions). */
    sliding: () => !!run && !run.ended && !!run.slide,
    slideAt: () => (run && !run.ended && run.slide && run.slide.at) || null,
  };
  bridge.addEgg(egg);
  return egg;
}
