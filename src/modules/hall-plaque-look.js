/**
 * LOOK · plaque (Brian 2026-12-05: "I'll go ahead and build the look ... tap as well"; the prompt was approved 2026-12-04).
 * In the Day 2 hallway at the lunch, Squatch near the memorial plaque (hall-jokes-art.js) has an optional big button
 * LOOK · plaque, and a tap on the plaque does the same (the reach rule, act-spot.js). Pressing it opens the plaque big and
 * readable on a full-screen card (fullscreen.js, as the home chart's close-up does): the same drawing scaled up, the same
 * four words, no other text. A tap, Enter, Space or Escape closes it.
 * Then Squatch says one line about it, the plaque glowing soft white while it is up (rule 4, named-glow.js), and NEXT gives
 * play back with the same goal (Brian 2026-12-08, "1, 2, 13, 14, 16": three of the removed hall jokes come back here). The
 * first look says "The Great Wookie Clog. Never forget.", the second "It's a framed hairball. The size of a beanbag.",
 * the third and every one after "Still a framed hairball." (hall-jokes-lines.js PLAQUE_LINES). How many looks there have
 * been is the lunch's own state (`ch1Lunch.plaqueLooks`), so ↺ brings back the count of the step it restarts and the
 * chapter reset starts it over.
 * Optional, like the home looks (home-looks.js): `extra: true` (the goal's button wins where both are in reach), no yellow,
 * no ring. It runs as an egg run (egg-run.js), so ↺ or the chapter reset ends it and shuts the card.
 */
import { actSpot } from "./act-spot.js";
import { openFullScreen, fullScreenOpen } from "./fullscreen.js";
import { startEgg, settleEgg, eggFree } from "./egg-run.js";
import { PLAQUE, PLAQUE_DESIGN, drawPlaqueAt } from "./hall-jokes-art.js";
import { PLAQUE_BUTTON, plaqueLine } from "./hall-jokes-lines.js";
import { drawNamedGlow } from "./named-glow.js";
import { FLOOR } from "./room-model.js";

let plBridge = null;
let plRun = null; // the look playing now, or null
let plView = null; // the card while it is open
let plSaid = null; // the bubble (story step) of the line said after the card, while the plaque glows
let plSaidText = ""; // its words
let plGlowDrawn = null; // tests: the plaque's glow drawn last frame ({ box, line }), or null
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
  // the next line in turn: the looks are counted on the lunch's own state (↺ and the chapter reset know it), when
  // the card closes and the line comes up (a look cut off while the card is open, by ↺ say, does not use one up)
  const l0 = e.get("ch1Lunch"),
    n = ((l0 && l0.plaqueLooks) || 0) + 1;
  plSaidText = plaqueLine(n).text;
  plSaid = e.say("sq", plSaidText);
  plRun = startEgg(e, { id: "plaque" }, () => plCloseCard());
  const run = plRun;
  run.play([
    e.run(plOpenCard),
    // (the wait ends when the card is closed, or when another full-screen view took its place: nothing is left stuck)
    e.until(() => {
      plView && fullScreenOpen() !== plView && (plView = null);
      return !plView;
    }),
    // the line, in the hallway, the plaque glowing while it is up
    e.run(() => {
      const l = e.get("ch1Lunch");
      l && (l.plaqueLooks = n);
    }),
    plSaid,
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
  // the plaque glows soft white while its line is up (drawn just after the plaque, before anyone standing in the room)
  bridge.addDepthSource((room, ctx) => {
    const e = plE();
    plGlowDrawn = null;
    if (!e || !ctx || room !== "passage" || !plSaid || e.get("cur") !== plSaid) return [];
    return [{ y: FLOOR + 0.01, d: () => ((plGlowDrawn = { box: PLAQUE, line: plSaidText }), drawNamedGlow(ctx, PLAQUE, e.time(), 4)) }];
  });
  return {
    /** Tests: whether the card is open, and the run. */
    open: () => !!plView,
    running: () => !!plRun && !plRun.ended,
    /** Tests: the plaque's glow drawn last frame ({ box, line }), or null. */
    glow: () => plGlowDrawn,
  };
}
