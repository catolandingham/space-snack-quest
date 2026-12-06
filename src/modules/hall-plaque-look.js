/**
 * LOOK · plaque (Brian 2026-12-05: "I'll go ahead and build the look ... tap as well"; the prompt was approved 2026-12-04).
 * In the Day 2 hallway at the lunch, Squatch near the memorial plaque (hall-jokes-art.js) has an optional big button
 * LOOK · plaque, and a tap on the plaque does the same (the reach rule, act-spot.js). Pressing it opens the plaque big and
 * readable on a full-screen card (fullscreen.js, as the home chart's close-up does): the same drawing scaled up, the same
 * four words, no other text, no line spoken. A tap, Enter, Space or Escape closes it and play goes on with the same goal.
 * Optional, like the home looks (home-looks.js): `extra: true` (the goal's button wins where both are in reach), no yellow,
 * no glow, no ring. It runs as an egg run (egg-run.js), so ↺ or the chapter reset ends it and shuts the card.
 */
import { actSpot } from "./act-spot.js";
import { openFullScreen, fullScreenOpen } from "./fullscreen.js";
import { startEgg, settleEgg, eggFree } from "./egg-run.js";
import { PLAQUE, PLAQUE_DESIGN, drawPlaqueAt } from "./hall-jokes-art.js";
import { PLAQUE_BUTTON } from "./hall-jokes-lines.js";

let plBridge = null;
let plRun = null; // the look playing now, or null
let plView = null; // the card while it is open
const plE = () => (plBridge ? plBridge.engine() : null);

/** The card: the wall's cream behind the plaque, the plaque as large as the screen allows (its drawing scaled up). */
function plOpenCard() {
  plView = openFullScreen({
    label: "plaque",
    draw(ctx, w, h) {
      const k = Math.min((w * 0.86) / PLAQUE_DESIGN.w, (h * 0.8) / PLAQUE_DESIGN.h);
      ctx.fillStyle = "#f4f1ea";
      ctx.fillRect(0, 0, w, h);
      drawPlaqueAt(ctx, (w - PLAQUE_DESIGN.w * k) / 2, (h - PLAQUE_DESIGN.h * k) / 2, k);
    },
    pointer(kind) {
      kind === "down" && plCloseCard();
    },
    key(code) {
      if (code !== "Enter" && code !== "Space" && code !== "Escape") return false;
      plCloseCard();
      return true;
    },
  });
}
function plCloseCard() {
  const v = plView;
  plView = null;
  v && v.close();
}

/** Starts the look. True when it started (nothing else up, he stands, the kid has him). */
export function plaqueLookStart() {
  const e = plE();
  if (!e || !eggFree(e) || e.get("sqPose") !== "stand" || (plRun && !plRun.ended) || plView) return false;
  e.set("walkTo", null);
  e.set("act", null);
  e.still("sq");
  e.set("ctrl", false);
  const at = e.pos("sq");
  Math.abs((PLAQUE.x0 + PLAQUE.x1) / 2 - at.x) > 4 && e.face("sq", (PLAQUE.x0 + PLAQUE.x1) / 2 < at.x ? -1 : 1);
  plRun = startEgg(e, { id: "plaque" }, () => plCloseCard());
  const run = plRun;
  run.play([
    e.run(plOpenCard),
    // (the wait ends when the card is closed, or when another full-screen view took its place: nothing is left stuck)
    e.until(() => {
      plView && fullScreenOpen() !== plView && (plView = null);
      return !plView;
    }),
    e.run(() => (run.end(true), e.chipNow && e.chipNow())),
  ]);
  return true;
}

/**
 * The spot the lunch's hallway steps add after their own (so the goal wins the big button where both are in reach). `body`
 * is Squatch's body width there (act-spot.js); the plaque is up on the wall, so its reach is twice the usual, from the floor under it. A tap on the plaque is the spot's tap through the lunch beat's reach rule.
 */
export function plaqueLookSpots(body) {
  const [verb, cap] = PLAQUE_BUTTON.text.split(" · ");
  return [{ ...actSpot({ id: "lu-plaque", verb, cap, thing: PLAQUE, body: body * 2, f: plaqueLookStart }), extra: true }];
}

export function createPlaqueLook(bridge) {
  plBridge = bridge;
  bridge.addFrameHook((e) => {
    // ↺ or the chapter reset cleared its steps: it ends (the card shuts)
    settleEgg(e, plRun);
    plRun && plRun.ended && plView && plCloseCard();
    // the room or scene changed under an open card (the chapter reset, a jump): it ends and the card shuts
    plView && !(e.room() === "passage" && e.get("ch1Lunch")) && (plRun && plRun.end(!e.get("ctrl") && !e.get("cur")), plCloseCard());
  });
  return {
    /** Tests: whether the card is open, and the run. */
    open: () => !!plView,
    running: () => !!plRun && !plRun.ended,
  };
}
