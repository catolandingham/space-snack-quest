/**
 * The goating Easter egg (Brian's ask, t88u: "there should be an Easter egg where mops says “I'm goating in space” and it
 * should be unexpected and funny, and obvious"). On 2026-12-08 (Snack Quest Chat) he picked "Rare, at random": a small
 * chance any time Mops is idle, anywhere in Chapter 1 (home, the evening, the vent room, the party hall, the cleanup).
 *   - Idle: Chapter 1 is running, the player has control, nothing is up (no bubble, card or picture, no story step
 *     waiting, no line fading, no full-screen view or menu, no Easter egg playing), and Mops is in the picture, standing
 *     (or at his mop) and not walking. Whoever the player is: an idle Mops can be the one the player steers.
 *   - Every GOATING.every seconds of one idle stretch is one chance, GOATING.chance (about 1 in 200). A stretch that
 *     ends (he walks, a line comes up) starts the count again.
 *   - At most one per visit: once said, not again until the room changes.
 *   - The line, egg-lines.js `goating` ("I'm goating in space.", Brian's words), is an ambient bubble over Mops: it fades
 *     by itself (the engine's overheard-line rule, 1.4 s plus 0.035 s a letter) and never takes control or waits for NEXT.
 * Nothing is written into the game state. Not a secret: no star, no tally.
 */
import { EGG_LINES } from "./egg-lines.js";
import { fullScreenOpen } from "./fullscreen.js";
import { menuScreensUp } from "./menu-screen.js";

/** `chance`: the odds of the line at each chance; `every`: seconds of one idle stretch per chance. PLACEHOLDERS for Brian. */
export const GOATING = Object.freeze({ chance: 1 / 200, every: 5 });
/** Mops's poses in which he can say it (standing about, or at his mop): not asleep, hidden, singing or wringing. */
const IDLE_POSES = Object.freeze(["stand", "mop", "polish"]);

let odds = GOATING.chance;
let idleT = 0;
let saidIn = null; // the room it was said in this visit
let lastRoom = null;
let said = 0;
let rolls = 0;

/** Whether the engine `e` is in Chapter 1 now (the Q scenes and the party night), as the bridge's own room frame tells it. */
function chapterOne(e, partyOn) {
  return /^Q/.test(e.get("scene") || "") || !!partyOn;
}

/** True while Mops stands idle in Chapter 1 (see the top of this file). `eggOn`: an Easter egg is playing. */
export function mopsIdle(e, { partyOn = false, eggOn = false } = {}) {
  if (!e || !e.get("on") || !chapterOne(e, partyOn)) return false;
  if (!e.get("ctrl") || e.get("cur") || (e.get("q") || []).length || (e.get("live") || []).length) return false;
  if (eggOn || fullScreenOpen() || menuScreensUp().length) return false;
  const mo = e.get("mo"),
    pose = e.get("moPose");
  if (!mo || mo.moving || !IDLE_POSES.includes(pose)) return false;
  // in the picture (the engine draws a bubble only for a Mops it draws: 00-core.js speakerDrawn)
  return mo.x > 20 && mo.x < 940 && mo.y > 40 && mo.y < 620;
}

/** Every frame (bridge.frame): an idle stretch's chances, and the line when one comes up. */
export function tickGoating(e, dt, bridge) {
  if (!e) return;
  const room = e.room();
  room !== lastRoom && ((lastRoom = room), (saidIn = null), (idleT = 0));
  const party = bridge && bridge.beat && bridge.beat("ch1-party"),
    partyOn = !!(party && party.active && party.active()),
    eggOn = !!(bridge && bridge.eggPlaying && bridge.eggPlaying());
  if (saidIn === room || !mopsIdle(e, { partyOn, eggOn })) return void (idleT = 0);
  idleT += dt || 0;
  if (idleT < GOATING.every) return;
  idleT = 0;
  rolls++;
  if (Math.random() >= odds) return;
  const l = EGG_LINES.goating[0];
  saidIn = room;
  said++;
  e.ambient(l.who, l.text, l.style);
}

/** Tests: force the odds (1: every chance says it), read how often it was said and how many chances came up. */
export const goatingForTests = Object.freeze({
  setChance: (k) => void (odds = Number(k)),
  reset: () => void ((odds = GOATING.chance), (idleT = 0), (saidIn = null), (said = 0), (rolls = 0)),
  said: () => said,
  rolls: () => rolls,
  idleNow: () => idleT,
});
