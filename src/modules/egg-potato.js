/**
 * Easter egg 2, the potato on the party's snack bar (Brian approved the idea and the line, 2026-11-28): a potato among
 * the snacks. Tap it: Squatch thinks, in a thought bubble, "Hello, me."
 *
 * The thought is the game's own thought bubble (thought-bubble.js drawThoughtCloud: the smooth oval of round 9 fix 44 and
 * its three-circle trail down to his head, as the party draws his crayon Guardians thought): no speech box and no name
 * tag (Brian 2026-11-28, t186u). The words are drawn in it with the engine's own text (e.text), and the step is the
 * engine's wordless tap wait (e.tapWait), so it waits for NEXT like every bubble. No pose or face is added.
 * An optional tap for curious players: no yellow outline, no glow, no chip. It plays in the party's free play (P6),
 * when nothing is up, nobody is chasing him and the snack bar's close-up is shut, and only once the bar's food is gone
 * (every snack taken, or the pyramid knocked down: party-snacks.js snackRecord), so it is a real Easter egg (Brian
 * 2026-11-28, t188u). Before that the potato sits on the counter and a tap on it does nothing (an ordinary tap).
 * Squatch first walks to the snack bar's own standing spot (party-hall.js SNACK_SPOT, the engine's walk) and faces the
 * potato, so he is right beside it when he thinks (t188u: "way closer to potato"); he stays there, as after any walk.
 *
 * PENDING BRIAN'S YES: the potato is a new small prop (flat style: a brown oval with a dark outline, two little eyes,
 * sitting on the counter's left end, clear of the pyramid and its GRAB · snacks box).
 */
import { EGG_LINES } from "./egg-lines.js";
import { eggFree, eggOn, startEgg, settleEgg, eggWalk } from "./egg-run.js";
import { snackRecord } from "./party-snacks.js";
import { SNACK_SPOT } from "./party-hall.js";
import { drawThoughtCloud } from "./thought-bubble.js";

/** The thought's words: the size and weight of the engine's thought lines (its "whisper" text: 21 px, 800). */
const THOUGHT_TEXT = Object.freeze({ size: 21, weight: 800, color: "#1e2430", pad: 8 });
/** Where the trail ends, in his party scale: the top of his head (his party hat's top), so the trail reaches him. */
const HEAD_UP = 36;

/** The potato on the counter (game positions): its middle, and its box. */
export const POTATO = Object.freeze({ x: 819, y: 551, w: 24, h: 15, box: Object.freeze({ x0: 807, y0: 543, x1: 831, y1: 559 }) });
/** Pending Brian's yes (the new prop). */
export const EGG_POTATO_PENDING = true;
// the hall shows the bar's pyramid (and so the potato) from P6 on (party-view.js LATE)
const POTATO_SCENES = new Set(["P6", "P7", "P8a", "P8b", "P8c", "P9", "P9b"]);

/** Draws the potato on `ctx`. */
export function drawPotato(ctx) {
  const P = POTATO;
  ctx.save();
  ctx.translate(P.x, P.y);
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
  const party = () => bridge.beat("ch1-party");
  const sceneNow = () => {
    const p = party();
    return p && p.active && p.active() && p.now ? p.now() : null;
  };
  bridge.addDepthSource((room, ctx) => {
    const e = E();
    if (!e || !ctx) return [];
    settleEgg(e, run);
    const now = sceneNow();
    const thinking = run && !run.ended && run.thinking;
    thinking || (lastThought = null);
    if (room !== "hall" || !now || !POTATO_SCENES.has(now.scene)) return [];
    const out = [{ y: POTATO.y + 8, d: () => (drawn++, drawPotato(ctx)) }];
    // the thought, over everything in the room (the evening's held-up brochure's way: last in the list)
    thinking && out.push({ y: 9999, d: () => drawPotatoThought(e, ctx) });
    return out;
  });
  /** True once the snack bar has no food left: every snack taken, or the pyramid knocked down. */
  const foodGone = (e) => {
    const p = e.get("ch1PartyNow"),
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
  const egg = {
    id: "potato",
    tapAt(e, x, y) {
      if (!eggOn(POTATO.box, x, y, 10) || !free(e) || (run && !run.ended)) return false;
      run = startEgg(e, {}, () => ((run.thinking = false), (lastThought = null)));
      e.set("ctrl", false);
      const r = run;
      // he walks to the bar's standing spot (the engine's walk), faces the potato, then thinks; the engine's wordless
      // tap wait keeps the thought up until NEXT, then control comes back with him standing there
      r.play([
        eggWalk(e, "sq", SNACK_SPOT.x, SNACK_SPOT.y, 230),
        e.run(() => (e.still("sq"), e.face("sq", POTATO.x >= e.pos("sq").x ? 1 : -1), (r.thinking = true))),
        e.tapWait(),
        e.run(() => r.end(true)),
      ]);
      return true;
    },
    running: () => !!run && !run.ended,
    /** Tests: what this egg last drew (a count, or what the bucket's duck and wiggle were). */
    drawn: eggPotatoDrawn,
    /** Tests: the thought up now (eggPotatoThought). */
    thought: eggPotatoThought,
  };
  bridge.addEgg(egg);
  return egg;
}
