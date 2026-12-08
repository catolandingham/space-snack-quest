/**
 * Spacesuit Parkour in the story (Brian, Dec 7 2026: "Spacesuit Parkour is finished and approved by me (Brian). You
 * have my yes to implement it into the main game and merge it."). It replaces the party's top-down octopus chase.
 *
 * When the octopus's first hug lets go (party-octopus.js "letgo"), and Squatch has had his thought, the party calls
 * `startPartyParkour`: the finished game (spacesuit-feel.js, the same run as side-games/spacesuit-parkour-feel.html)
 * comes up full screen over the game on a canvas of its own, opening first, in the outfit he has on right now
 * (party-outfit.js partyWornLayers). Talking to the octopus again later starts it again. The party waits under it
 * (its floor clock stands still, party-game-starts.js tripOn) until the run says it is over:
 *   a win (BACK TO PARTY): his goodbye with the octopus has played inside the run (the hatch, the bonk, the vent),
 *     so the story says nothing more. He is back at the party at the snack bar, the octopus at his snacks.
 *   GIVE UP ({ won: false, passed: true, points: 0 }): he is back on the floor where he was, and the octopus walks
 *     back to his snacks.
 * Either way the octopus counts as done (a loss counts, party-game-starts.js).
 *
 * Tests only: `window.__parkourTest` (if set before the run starts) adds the run's own test options (from, speed,
 * drive, seed, intro); `window.__parkourRun` is the run while it is up ({ game, canvas }); `window.__parkourLast`
 * is the last run's result. Nothing on screen.
 */
import { startSpacesuitFeel } from "./spacesuit-feel.js";
import { finishGame } from "./party-game-starts.js";
import { OCTOPUS_SNACKS, SNACK_SPOT } from "./party-hall.js";

/** Where a win puts them back at the party: Squatch at the snack bar, the octopus at his snacks beside it. */
export const PARKOUR_BACK = Object.freeze({ sq: Object.freeze({ x: SNACK_SPOT.x, y: SNACK_SPOT.y }), octopus: OCTOPUS_SNACKS });

let live = null;

/** True while the run is up over the game. */
export const parkourLive = () => !!live;

/**
 * Puts the run up full screen, in `outfit`. `onEnd(result)` runs once, with the run's own result, after the run has
 * gone. Returns a function that takes it away without a result (the night moved on).
 */
export function mountParkour(doc, win, outfit, onEnd) {
  leaveParkour();
  const canvas = doc.createElement("canvas");
  canvas.id = "ssq-parkour";
  canvas.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;display:block;border:0;background:#1b2140;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;z-index:2147483000";
  doc.body.appendChild(canvas);
  const test = (win && win.__parkourTest) || {};
  const me = { canvas, game: null, over: false };
  const leave = () => {
    if (me.over) return;
    me.over = true;
    me.game && me.game.stop();
    canvas.remove();
    live === me && (live = null);
    win && win.__parkourRun === me && (win.__parkourRun = null);
  };
  me.leave = leave;
  live = me;
  me.game = startSpacesuitFeel(canvas, {
    ...test,
    intro: test.intro === undefined ? true : !!test.intro,
    // the party has just played the hug, so the opening starts at his line (one hug, not two)
    introFrom: "line",
    forever: false,
    embedded: true,
    outfit,
    onEnd: (result) => {
      if (me.over) return;
      leave();
      const r = result || { won: false, passed: true, points: 0 };
      win && (win.__parkourLast = r);
      onEnd(r);
    },
  });
  win && (win.__parkourRun = me);
  return leave;
}

/** Takes the run away (no result), if one is up. */
export function leaveParkour() {
  live && live.leave();
}

/**
 * The party's side: the octopus is in the run (`p.oct.mode` "parkour") until it ends, then he is back at his snacks
 * (a win) or walking back to them (GIVE UP), the octopus counts as done, and `onBack(result)` runs (the party puts
 * Squatch back and gives control back). `outfit` is what Squatch has on now.
 */
export function startPartyParkour(p, outfit, onBack, doc = document, win = window) {
  const o = p.oct || (p.oct = { mode: "snacks", t: 0, hugs: 0, said: true, arms: 0, wait: 0, ht: 0 });
  Object.assign(o, { mode: "parkour", t: 0, wait: 0, first: false });
  mountParkour(doc, win, outfit, (result) => {
    const g = p.people && p.people["octopus-guest"];
    if (result && result.won) {
      Object.assign(o, { mode: "snacks", arms: 0 });
      g && Object.assign(g, { x: PARKOUR_BACK.octopus.x, y: PARKOUR_BACK.octopus.y, face: Math.PI, task: "octopus" });
    } else Object.assign(o, { mode: "back", arms: 0 });
    finishGame(p, "octopus");
    onBack(result);
  });
}
