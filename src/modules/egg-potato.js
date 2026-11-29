/**
 * Easter egg 2, the potato on the party's snack bar (Brian approved the idea and the line, 2026-11-28): a potato among
 * the snacks. Tap it: Squatch thinks, in a thought bubble, "Hello, me."
 *
 * The thought bubble is the engine's own: Squatch's "whisper" bubble, which the game draws with the thought trail
 * (bubble-tail.js). No pose or face is added: Squatch stands as he stands.
 * An optional tap for curious players: no yellow outline, no glow, no chip. It plays in the party's free play (P6),
 * when nothing is up, nobody is chasing him and the snack bar's close-up is shut.
 *
 * PENDING BRIAN'S YES: the potato is a new small prop (flat style: a brown oval with a dark outline, two little eyes,
 * sitting on the counter's left end, clear of the pyramid and its GRAB · snacks box).
 */
import { EGG_LINES } from "./egg-lines.js";
import { eggFree, eggOn, startEgg, settleEgg } from "./egg-run.js";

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
    if (room !== "hall" || !now || !POTATO_SCENES.has(now.scene)) return [];
    return [{ y: POTATO.y + 8, d: () => (drawn++, drawPotato(ctx)) }];
  });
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
      !e.get("walkTo") &&
      !(e.get("sq") || {}).moving
    );
  };
  const egg = {
    id: "potato",
    tapAt(e, x, y) {
      if (!eggOn(POTATO.box, x, y, 10) || !free(e) || (run && !run.ended)) return false;
      run = startEgg(e, {}, null);
      e.set("ctrl", false);
      const line = EGG_LINES.potato[0];
      run.play([e.say(line.who, line.text, line.style), e.run(() => run.end(true))]);
      return true;
    },
    running: () => !!run && !run.ended,
    /** Tests: what this egg last drew (a count, or what the bucket's duck and wiggle were). */
    drawn: eggPotatoDrawn,
  };
  bridge.addEgg(egg);
  return egg;
}
