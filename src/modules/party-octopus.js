/**
 * The octopus at the party (party plan P6, "The octopus"; R60(b); Brian 2026-11-24, his click "20 seconds, keep
 * lines, add one"; Brian 2026-11-25, showing-5 note 7): an over-snacked, huggy tourist. He waits at the snacks until
 * Squatch walks up and presses TALK · octopus (Brian 2026-12-05: nothing in the party starts by itself); then he says
 * "*hic* Fellow tourist!", throws all his arms out and lunges: the first hug is
 * just a hug (a squeeze, his hat tips; nothing comes off). Only then does Squatch think "Those arms will pull off my
 * disguise!" and "I gotta juke this fool.", and the real chase starts: nearly as fast as Squatch, arms reaching,
 * hiccup puffs, for 20 seconds. A second hug knocks a piece of the disguise off. After his 20 seconds he gets bored
 * (his arms drop, a sigh) and walks back to the snacks, where everyone can see him go. Later chases (Squatch talks
 * to him again) have no lunge and no lines. Since Dec 7 2026 (Brian: "Spacesuit Parkour is finished and approved by
 * me (Brian). You have my yes to implement it into the main game and merge it.") Spacesuit Parkour replaces the
 * top-down chase in the story: after the first hug lets go and Squatch's thought, the party starts the run
 * (party-parkour.js), and a later TALK · octopus starts it straight away. The chase code below ("chase", "tired",
 * "bored", "hid", startChase) is no longer reached by the story. The whole trip counts as one game of the five
 * (party-game-starts.js).
 * The state is `p.oct` on the party's game-state object; the drawing is party-octopus-art.js.
 * "Pinned" numbers are Brian's approved values (docs/TUNING-PINS.json).
 */
import { OCTOPUS_SNACKS, stepClear, CLEAR_OF_SQUATCH } from "./party-hall.js";

// Pinned: he gives up after 20 seconds (Brian's yes of 2026-11-24 changed R68's 10), chases at 170 (Brian's written
// yes of 2026-11-25, showing-5 note 7: "octopus nearly as fast as Squatch"; R68's 90 before; Squatch walks at 190 in
// the hall), and hugs within 48 (R68).
export const OCT_CHASE_SECONDS = 20,
  OCT_SPEED = 170,
  OCT_CATCH = 48;
// PLACEHOLDERS for Brian: his stroll to the snacks, how long a hug squeezes, how long he
// hiccups on the spot after letting go (the kid's head start), how long he stands bored before walking back, how
// fast his arms come out and drop, and how fast his first lunge is.
// `headStart` (Brian 2026-11-26: "give Squatch a one-second head start before it chases"): every chase starts with him
// standing a second, arms out, before he moves (the first real chase, after Squatch's thoughts, waits `letGo`, longer).
// `tire` (Brian 2026-11-28: "Octopus, yes", his fix 21): the last seconds of a chase he visibly tires (arms droop, he
// slows to `tiredSpeed` of his speed, he huffs) so the kid sees the end coming.
export const OCT = Object.freeze({ stroll: 40, squeeze: 1.1, letGo: 1.6, bored: 1.4, armsOut: 5, armsDrop: 1.2, lunge: 300, headStart: 1, tire: 4, tiredSpeed: 0.45 });

/** How tired he is, 0 to 1, over the last `OCT.tire` seconds of a chase (and 1 while he stands bored after it). */
export const octTired = (o) => (o && (o.mode === "chase" || o.mode === "bored") ? Math.max(0, Math.min(1, (o.t - (OCT_CHASE_SECONDS - OCT.tire)) / OCT.tire)) : 0);

/** True while Spacesuit Parkour is up (party-parkour.js): he is in the run with Squatch, not on the party floor. */
export const inParkour = (o) => !!o && o.mode === "parkour";

/** True while his arms are out for Squatch (the lunge, the chase, a hug, and the pause before the chase). */
export const chasing = (o) => !!o && (o.mode === "chase" || o.mode === "hug" || o.mode === "lunge" || o.mode === "ready");

/**
 * One frame of the octopus (the approved octopus guest). `api`: { canChase (Squatch stands in the hall
 * with nothing else open), hidden (he is in a plant) }. Returns what just happened:
 *   "notice"  he has seen Squatch. The first time, he waits (`ready`) for his line, then lunges when the party says
 *             (lunge (p)); after that the chase starts straight away
 *   "hug"     he has caught him: the squeeze starts (Squatch is held until it ends)
 *   "letgo"   a first hug ends: nothing came off. After the first lunge he waits (`ready`) for Squatch's two
 *             thoughts, then the real chase starts (startChase (p)); otherwise the chase goes on after a hiccup
 *   "off"     a second hug (or a later one) ends: it knocks a piece off, and he goes back to the snacks
 *   "tired"   the last seconds of his chase begin: he huffs (and droops and slows from here, octTired)
 *   "bored"   his 20 seconds are up: his arms drop, then he walks back to the snacks (Squatch escaped)
 *   "hid"     he gives up because Squatch hid (Squatch escaped too)
 *   or "".
 */
export function tickOctopus(p, dt, s, api) {
  const g = p.people["octopus-guest"];
  if (!g) return "";
  const o = p.oct || (p.oct = { mode: "stroll", t: 0, hugs: 0, said: false, arms: 0, wait: 0, ht: 0 });
  // his arms come out fast for a chase and drop slowly when it is over
  o.arms = chasing(o) ? Math.min(1, o.arms + OCT.armsOut * dt) : Math.max(0, o.arms - OCT.armsDrop * dt);
  if (o.mode === "stroll" || o.mode === "back") {
    g.task = "octopus";
    const gx = g.x,
      gy = g.y,
      // round Squatch, never through him; if he stands on the snack spot, the octopus stops where he is
      there = stepClear(g, OCTOPUS_SNACKS.x, OCTOPUS_SNACKS.y, OCT.stroll, dt, s, CLEAR_OF_SQUATCH) || (g.x === gx && g.y === gy && Math.hypot(s.x - OCTOPUS_SNACKS.x, s.y - OCTOPUS_SNACKS.y) < CLEAR_OF_SQUATCH * 2);
    g.face = Math.atan2(OCTOPUS_SNACKS.y - g.y, OCTOPUS_SNACKS.x - g.x);
    there && ((o.mode = "snacks"), (g.face = Math.PI));
    return "";
  }
  if (o.mode === "snacks") {
    // He waits at the snacks until Squatch walks up and presses TALK · octopus (party-game-starts.js sets `talk`):
    // nothing starts him by itself (Brian 2026-12-05). A press at a moment that must not be cut in is dropped.
    const go = !!o.talk && api.canChase;
    o.talk = false;
    if (!go) return "";
    // the first time: arms out, and he waits for his line before he lunges; later: Spacesuit Parkour at once (the
    // party starts it on "notice", party-parkour.js)
    Object.assign(o, o.said ? { mode: "ready", t: 0, wait: 0, arms: 1, first: false } : { mode: "ready", t: 0, wait: 0, arms: 1, first: true });
    return "notice";
  }
  // (in Spacesuit Parkour he is not on the floor: party-parkour.js brings him back when the run ends)
  if (o.mode === "parkour") return "";
  if (o.mode === "ready") {
    g.face = Math.atan2(s.y - g.y, s.x - g.x);
    return "";
  }
  if (o.mode === "lunge") {
    const d = Math.hypot(s.x - g.x, s.y - g.y) || 1;
    g.face = Math.atan2(s.y - g.y, s.x - g.x);
    if (d < OCT_CATCH) return ((o.hugs += 1), (o.mode = "hug"), (o.ht = 0), "hug");
    const k = Math.min(1, (OCT.lunge * dt) / d);
    g.x += (s.x - g.x) * k;
    g.y += (s.y - g.y) * k;
    return "";
  }
  if (o.mode === "bored") {
    o.bt += dt;
    o.bt >= OCT.bored && ((o.mode = "back"));
    return "";
  }
  const d = Math.hypot(s.x - g.x, s.y - g.y) || 1;
  g.face = Math.atan2(s.y - g.y, s.x - g.x);
  if (o.mode === "hug") {
    o.t += dt;
    o.ht += dt;
    if (o.ht < OCT.squeeze) return "";
    // a first hug is just a hug: he lets go, hiccups a moment and the chase goes on; a later one knocks a piece off
    if (o.hugs >= 2) return ((o.mode = "back"), "off");
    // (after the first lunge he waits for Squatch's two thoughts: the party starts the real chase, startChase)
    if (o.first) return ((o.mode = "ready"), (o.first = false), "letgo");
    return ((o.mode = "chase"), (o.wait = OCT.letGo), "letgo");
  }
  if (o.mode === "chase") {
    const was = o.t;
    o.t += dt;
    // He gives up if Squatch hides; after his 20 seconds he is bored.
    if (api.hidden) return ((o.mode = "back"), "hid");
    if (o.t >= OCT_CHASE_SECONDS) return ((o.mode = "bored"), (o.bt = 0), "bored");
    const tireAt = OCT_CHASE_SECONDS - OCT.tire;
    if (was < tireAt && o.t >= tireAt) return "tired";
    if (!api.canChase) return "";
    if (o.wait > 0) return ((o.wait -= dt), "");
    const v = OCT_SPEED * (1 - (1 - OCT.tiredSpeed) * octTired(o));
    g.x += ((s.x - g.x) / d) * v * dt;
    g.y += ((s.y - g.y) / d) * v * dt;
    if (d < OCT_CATCH) return ((o.hugs += 1), (o.mode = "hug"), (o.ht = 0), "hug");
  }
  return "";
}

/** The first time: his line is over and he lunges at Squatch (the first hug is just a hug). */
export function lunge(p) {
  p.oct && p.oct.mode === "ready" && (p.oct.mode = "lunge");
}
/** After the first hug and Squatch's two thoughts: the real chase starts, his 20 seconds from now. */
export function startChase(p) {
  p.oct && p.oct.mode === "ready" && Object.assign(p.oct, { mode: "chase", t: 0, wait: Math.max(OCT.letGo, OCT.headStart) });
}
