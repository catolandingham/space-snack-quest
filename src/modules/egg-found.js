/**
 * A record of which Chapter 1 secrets the player found this playthrough, and how many times Chapter 1 has been finished
 * (the Secrets list's picture hints, egg-hint-cards.js, and the scoreboard, scoreboard.js).
 *
 *   - markEggFound(id) records one secret (the ids are EGG_ORDER in egg-lines.js: crate, potato, bucket, kick, tape, drawing,
 *     poster, cards, pip). The record lives in the game-state field ch1Eggs, so the chapter reset (ch1ResetState) clears it, and ↺ (the
 *     step restart) keeps it. Continue keeps it the way other Chapter 1 progress is kept, in localStorage under
 *     ssqKey("ch1-eggs"), restored when a later part starts (keepEggs and putEggs).
 *   - finishCount() / noteFinish(): the finishes of Chapter 1, in saved storage; a finish counts once per playthrough
 *     (finishCounted, markFinishCounted, clearFinishFlag). The riddles show from the second finish.
 *   - The old "HINT" button and its one-riddle-at-a-time list are gone: the scoreboard's Secrets row shows a picture card for each
 *     secret not found (egg-hint-cards.js).
 */
import { EGG_ORDER, EGG_TOTAL, eggHintLine } from "./egg-lines.js";

const SAVE = "ch1-eggs";

let engineGet = null;
let engineSet = null;
let engineKey = null;
/** Eggs found this playthrough, kept even if ↺ restores an earlier ch1Eggs snapshot. Cleared on chapter reset. */
let playFound = [];
/** Index into the unfound list for the hint last shown, or -1 before the first tap on this card. */
let hintAt = -1;
let shownHint = "";

function asList(v) {
  if (Array.isArray(v)) return v.filter((id) => EGG_ORDER.includes(id));
  if (v && typeof v === "object") return EGG_ORDER.filter((id) => v[id]);
  return [];
}

function unique(ids) {
  const out = [];
  for (const id of ids) if (EGG_ORDER.includes(id) && !out.includes(id)) out.push(id);
  return out;
}

function readStorage() {
  try {
    const k = engineKey && engineKey(SAVE);
    if (!k || typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(k) || "";
    return unique(raw.split(",").map((s) => s.trim()).filter(Boolean));
  } catch {
    return [];
  }
}

function writeStorage(ids) {
  try {
    const k = engineKey && engineKey(SAVE);
    if (!k || typeof localStorage === "undefined") return;
    const list = unique(ids);
    if (list.length) localStorage.setItem(k, list.join(","));
    else localStorage.removeItem(k);
  } catch {
    /* a blocked store still lets the chapter play */
  }
}

function writeState(ids) {
  playFound = unique(ids);
  if (engineSet) engineSet("ch1Eggs", playFound.slice());
}

function merged() {
  // The drawing behind the crooked photo is found when the keepsake is taken (pickup.js now records it with markEggFound at the take; an older save with ch1Keepsake true and no saved "drawing" still counts once here).
  return unique([...playFound, ...asList(engineGet ? engineGet("ch1Eggs") : null), ...(engineGet && engineGet("ch1Keepsake") ? ["drawing"] : [])]);
}

let onFind = null;
/** scoreboard.js registers what a new secret pays (a callback: egg-found.js cannot import it, it would be a ring). */
export function setOnEggFound(f) {
  onFind = f;
}

/** Eggs found this playthrough (ids in story order), the count, and whether all four are in. */
export function eggsFound() {
  const ids = merged();
  if (ids.length && engineSet) {
    const have = asList(engineGet && engineGet("ch1Eggs"));
    if (ids.some((id) => !have.includes(id)) || have.length !== ids.length) engineSet("ch1Eggs", ids.slice());
  }
  return { ids, count: ids.length, total: EGG_TOTAL, all: ids.length >= EGG_TOTAL };
}

/** Record that the player found this egg. Unknown ids are ignored. Safe to call more than once. */
export function markEggFound(id) {
  if (!EGG_ORDER.includes(id)) return;
  const had = merged().includes(id);
  const ids = unique([...merged(), id]);
  !had && onFind && onFind(id);
  writeState(ids);
  writeStorage(ids);
}

const FINISH_SAVE = "ch1-finishes";
/**
 * How many times the player has finished Chapter 1 (the scoreboard coming up counts once per playthrough), kept in saved storage the way
 * the Mop-Off best is kept, so replays add up. The riddles under the Secrets list's pictures show from the second finish. It is
 * cleared by "Start over" on the Continue screen (clearFinishes, continue.js), never by a replay's chapter reset: a replay is how
 * the count reaches two. (Not ch1* state: ↺ and the chapter reset do not touch it.)
 */
export function finishCount() {
  try {
    const k = engineKey && engineKey(FINISH_SAVE);
    const n = k && typeof localStorage !== "undefined" ? parseInt(localStorage.getItem(k) || "0", 10) : 0;
    return n > 0 ? n : 0;
  } catch {
    return 0;
  }
}
/** One more finish of Chapter 1. Returns the count. */
export function noteFinish() {
  const n = finishCount() + 1;
  try {
    const k = engineKey && engineKey(FINISH_SAVE);
    k && typeof localStorage !== "undefined" && localStorage.setItem(k, String(n));
  } catch {
    /* a blocked store still lets the chapter play */
  }
  return n;
}
const FLAG_SAVE = "ch1-finish-counted";
/** True when the finish of this playthrough is already counted (the board comes up again when a later Continue tile is replayed). */
export function finishCounted() {
  try {
    const k = engineKey && engineKey(FLAG_SAVE);
    return !!(k && typeof localStorage !== "undefined" && localStorage.getItem(k));
  } catch {
    return false;
  }
}
export function markFinishCounted() {
  try {
    const k = engineKey && engineKey(FLAG_SAVE);
    k && typeof localStorage !== "undefined" && localStorage.setItem(k, "1");
  } catch {
    /* a blocked store still lets the chapter play */
  }
}
/** A new playthrough (Chapter 1 started from its first part): its finish is not counted yet. */
export function clearFinishFlag() {
  try {
    const k = engineKey && engineKey(FLAG_SAVE);
    k && typeof localStorage !== "undefined" && localStorage.removeItem(k);
  } catch {
    /* nothing to clear */
  }
}
/** Forget the finishes ("Start over"). */
export function clearFinishes() {
  clearFinishFlag();
  try {
    const k = engineKey && engineKey(FINISH_SAVE);
    k && typeof localStorage !== "undefined" && localStorage.removeItem(k);
  } catch {
    /* nothing to clear */
  }
}

/** What Continue should keep across a fresh start of a later part (memory and the saved store). */
export function keepEggs() {
  return unique([...merged(), ...readStorage()]);
}

/** Put a kept list back after Continue's chapter reset (state and the saved store). */
export function putEggs(ids) {
  hintAt = -1;
  shownHint = "";
  writeState(ids || []);
  writeStorage(ids || []);
}

/**
 * The chapter reset: forget this playthrough's eggs (the field, the cache, and the saved store).
 * Called from ch1ResetState and from engine.resetChapter / startChapter.
 */
export function resetEggs() {
  playFound = [];
  hintAt = -1;
  shownHint = "";
  if (engineSet) engineSet("ch1Eggs", null);
  writeStorage([]);
}

function unfound() {
  const have = new Set(eggsFound().ids);
  return EGG_ORDER.filter((id) => !have.has(id));
}

/** Show the next unfound egg's hint (story order, wrapping). Returns the line, or "" when all are found. */
export function tapEggHint() {
  const left = unfound();
  if (!left.length) {
    shownHint = "";
    return "";
  }
  hintAt = (hintAt + 1) % left.length;
  shownHint = eggHintLine(left[hintAt]);
  return shownHint;
}

/** True when the Chapter 1 tally panel is the step up now. */
export function onTallyCard(engine) {
  const cur = engine && engine.current && engine.current();
  return !!(cur && cur.k === "panel" && cur.id === "tally");
}

/** The hint now showing on the board ("" before the first tap, or when all are found). */
export function currentHint() {
  return hintAt < 0 ? "" : shownHint;
}

/** Called from the HUD update; the scoreboard (scoreboard.js) draws the board. */
export function syncEggTally() {
  return syncBoard();
}

let syncBoard = () => {};
/** scoreboard.js registers its drawing here (egg-found.js cannot import it: it would be a ring). */
export function setBoardSync(f) {
  syncBoard = f;
}

export function currentStep() {
  return engineCurrent ? engineCurrent() : null;
}

let engineCurrent = null;

/**
 * Hooks the engine once it is handed over: raw get/set for ch1Eggs (also in BEAT_WRITES), the
 * chapter-start reset, and the Continue key helper.
 */
export function hookEggFound(handover) {
  engineGet = handover.get;
  engineSet = (field, value) => handover.set(field, value);
  engineKey = handover.ssqKey || null;
  engineCurrent = handover.current || null;
  const reset = handover.resetChapter;
  const start = handover.startChapter;
  return {
    ...handover,
    resetChapter() {
      reset && reset();
      resetEggs();
    },
    startChapter() {
      // A fresh Chapter 1 from the start (Start over, or the morning Continue tile) forgets the eggs.
      // Continue's later parts stash with keepEggs() before this runs, then putEggs() after.
      resetEggs();
      start && start();
    },
  };
}
