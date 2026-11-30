/**
 * Easter egg 2, the potato the bartender brings out (Brian approved the idea and the lines, 2026-11-28).
 *
 *   - Before the snack bar's food is all gone (every snack taken, or the pyramid knocked down: party-snacks.js
 *     snackRecord) there is no potato, and a tap on the bar is an ordinary tap (t188u, t200u).
 *   - Once it is gone, a tap on the bar (the counter, party-hall.js HALL_COUNTER) walks Squatch to the bar's standing
 *     spot (SNACK_SPOT, the engine's walk) and plays the exchange in the guests' and the bartender's own bubbles:
 *     the octopus guest "Got any snacks?", the bartender "Somehow it's all gone. This is all we've got left." (each waits
 *     for NEXT, t200u). Then the bartender brings the potato out (t201u: "Bartender brings out potato, it doesn't just
 *     appear"): she walks up her aisle behind the counter (her own hall walk: the party's p.bartenderAt with `walk`, as the
 *     closing-time ending walks her), stops, and walks back carrying it in her hand (her own hanging hand: drawPerson's
 *     arm, nothing added to her), then the potato is on the counter top and she goes back to her place.
 *     STUB: the hall bartender has no arm pose that reaches down to set a thing on the counter (drawPerson's `reach` is
 *     the guard's catch arm, never hers; `armUp` raises an arm), so on reaching the counter the potato goes from her
 *     hand to the counter top in one cut. Asked of Brian: a set-down (reach) pose for her.
 *   - Then a tap on the potato walks Squatch beside it, and he thinks "Hello, me." in the game's thought cloud
 *     (thought-bubble.js drawThoughtCloud: no speech box, no name tag, t186u), the engine's wordless tap wait (NEXT).
 * Optional taps for curious players: no yellow outline, no glow, no chip; the goal's own yellow thing comes first
 * (egg-run.js eggYields). Party free play (P6) only, when nothing is up, nobody is chasing him and the close-up is shut.
 * That the potato is out is kept here, against this party's own state object (a WeakSet), so a restart or the chapter
 * reset (a new party state) has no potato; nothing is written into the game state. The bartender's place and the talker
 * are put back as they were.
 *
 * PENDING BRIAN'S YES: the potato is a new small prop (flat style: a brown oval with a dark outline, little eyes).
 */
import { EGG_LINES } from "./egg-lines.js";
import { markEggFound } from "./egg-found.js";
import { eggFree, eggOn, eggYields, startEgg, settleEgg, eggWalk, eggPause } from "./egg-run.js";
import { snackRecord } from "./party-snacks.js";
import { SNACK_SPOT, HALL_COUNTER, CAST } from "./party-hall.js";
import { drawThoughtCloud } from "./thought-bubble.js";

/** The thought's words: the size and weight of the engine's thought lines (its "whisper" text: 21 px, 800). */
const THOUGHT_TEXT = Object.freeze({ size: 21, weight: 800, color: "#1e2430", pad: 8 });
/** Where the trail ends, in his party scale: the top of his head (his party hat's top), so the trail reaches him. */
const HEAD_UP = 36;

/** The potato on the counter end's top (game positions; where the pyramid stood, left of it): its middle, and its box. */
export const POTATO = Object.freeze({ x: 846, y: 563, w: 24, h: 15, box: Object.freeze({ x0: 834, y0: 555, x1: 858, y1: 571 }) });
/** Where Squatch stands to think at it: the floor at the counter end's left end. */
export const POTATO_STAND = Object.freeze({ x: 790, y: 574 });
/** The bar a tap starts the exchange on: the counter and its end (party-hall.js HALL_COUNTER, without the aisle wall). */
export const BAR_TAP = Object.freeze(HALL_COUNTER.filter((b) => b.id !== "aisle-wall"));
/**
 * The bartender's trip for it: up her aisle to `back`, a `wait` there, back down to `counter` behind the counter end
 * (her hanging hand then over the counter), the cut, then home. Speed in game px a second. PLACEHOLDERS.
 */
export const FETCH = Object.freeze({ back: Object.freeze({ x: 893, y: 400 }), counter: Object.freeze({ x: 893, y: 532 }), wait: 0.7, speed: 110, set: 0.35 });
/** Pending Brian's yes (the new prop). */
export const EGG_POTATO_PENDING = true;

/** Draws the potato on `ctx`. */
export function drawPotato(ctx, x = POTATO.x, y = POTATO.y) {
  const P = POTATO;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  ctx.beginPath();
  ctx.ellipse(0, 0, P.w / 2, P.h / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#c9945a";
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#1e2430";
  ctx.stroke();
  // a lighter patch and the little dents (its eyes)
  ctx.beginPath();
  ctx.ellipse(-3, -2.5, 4.5, 2, -0.2, 0, Math.PI * 2);
  ctx.fillStyle = "#dfb07c";
  ctx.fill();
  for (const [x, y] of [[3.5, 0.5], [-2, 2.6], [5.5, -2.2]]) {
    ctx.beginPath();
    ctx.arc(x, y, 0.9, 0, Math.PI * 2);
    ctx.fillStyle = "#7a4a22";
    ctx.fill();
  }
  ctx.restore();
}

let lastThought = null;
/** Tests: the thought last drawn ({ text, kind: "thought-cloud", tag: false, box, trail }), or null when none is up. */
export function eggPotatoThought() {
  return lastThought;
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
    const thinking = run && !run.ended && run.thinking;
    thinking || (lastThought = null);
    if (room !== "hall" || !now || now.scene !== "P6") return [];
    const out = [];
    const carry = run && !run.ended && run.carry;
    if (carry) {
      const at = partyState(e).bartenderAt || CAST.bartender,
        hand = handOf(e, at);
      out.push({ y: at.y + 1, d: () => (drawn++, drawPotato(ctx, hand.x, hand.y)) });
    } else if (isOut(e)) out.push({ y: POTATO.y - 12, d: () => (drawn++, drawPotato(ctx)) });
    // the thought, over everything in the room (the evening's held-up brochure's way: last in the list)
    thinking && out.push({ y: 9999, d: () => drawPotatoThought(e, ctx) });
    return out;
  });
  /** True once the snack bar has no food left: every snack taken, or the pyramid knocked down. */
  const foodGone = (e) => {
    const p = partyState(e),
      r = p && p.snacks ? snackRecord(p.snacks) : null;
    return !!r && (r.left === 0 || r.toppled);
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
      !(now.conga && now.conga.on) &&
      !(now.oct && ["chase", "hug", "lunge", "ready"].includes(now.oct.mode)) &&
      eggFree(e) &&
      foodGone(e) &&
      !e.get("walkTo") &&
      !(e.get("sq") || {}).moving
    );
  };
  // "Hello, me." in the game's thought cloud over his head: sized to the words, the words in the engine's text
  function drawPotatoThought(e, ctx) {
    const line = EGG_LINES.potato[0],
      T = THOUGHT_TEXT,
      sq = e.pos("sq"),
      sk = e.squatchScale(),
      head = { x: sq.x, y: sq.y - HEAD_UP * sk };
    ctx.save();
    ctx.font = `${T.weight} ${T.size}px system-ui, -apple-system, sans-serif`;
    const w = Math.ceil(ctx.measureText(line.text).width) + T.pad * 2;
    ctx.restore();
    const th = drawThoughtCloud(ctx, head, 1, { w, h: T.size + T.pad }, (c, cx, cy) => e.text(line.text, cx, cy, T.size, T.color, "center", T.weight));
    lastThought = { text: line.text, kind: "thought-cloud", tag: false, box: th.box, oval: th.oval, trail: th.trail };
  }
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
      // the stub: from her hand to the counter top in one cut (she has no set-down pose)
      e.run(() => ((r.carry = false), outFor.add(p))),
      eggPause(e, FETCH.set),
      walkBartender(e, home, false),
      e.run(() => r.end(true)),
    ]);
  }
  function playThought(e) {
    run = startEgg(e, {}, () => ((run.thinking = false), (lastThought = null)));
    e.set("ctrl", false);
    const r = run;
    // he walks beside the potato (the engine's walk), faces it, then thinks; the engine's wordless tap wait keeps the
    // thought up until NEXT, then control comes back with him standing there
    // NOTE FOR WIRING (Brian 2026-11-29: "let's have squatch grab it and it'll count as 'rescued potato' in secrets"): the
    // potato secret is found when Squatch GRABS the potato after its close-up (fix/poop-scratch-egg, PR #119), not on a tap.
    // Whichever of the two branches merges second must call markEggFound("potato") at that grab and drop this tap call.
    markEggFound("potato");
    r.play([
      eggWalk(e, "sq", POTATO_STAND.x, POTATO_STAND.y, 230),
      e.run(() => (e.still("sq"), e.face("sq", POTATO.x >= e.pos("sq").x ? 1 : -1), (r.thinking = true))),
      e.tapWait(),
      e.run(() => r.end(true)),
    ]);
  }
  const egg = {
    id: "potato",
    tapAt(e, x, y) {
      if ((run && !run.ended) || !free(e) || eggYields(e, x, y)) return false;
      if (isOut(e)) {
        if (!eggOn(POTATO.box, x, y, 10)) return false;
        playThought(e);
        return true;
      }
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
    out: () => !!E() && isOut(E()),
    carrying: () => !!run && !run.ended && !!run.carry,
  };
  bridge.addEgg(egg);
  return egg;
}
