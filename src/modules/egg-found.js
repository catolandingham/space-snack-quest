/**
 * A record of which Chapter 1 Easter eggs the player found this playthrough, and the tally card's
 * page-text line and HINT · egg button (Brian 2026-11-29, pick A).
 *
 *   - markEggFound(id) records one egg (beard, crate, potato, bucket). The record lives in the
 *     game-state field ch1Eggs, so the chapter reset (ch1ResetState) clears it, and ↺ (the step
 *     restart) keeps it. Continue keeps it the same way other Chapter 1 progress is kept, in
 *     localStorage under ssqKey("ch1-eggs"), restored when a later part starts.
 *   - The beard call itself is left out of morning.js (Snack Quest Chat is changing that tap):
 *     whichever of the two PRs merges second adds markEggFound("beard") when the player taps the
 *     beard before it squirts by itself. This module still counts four eggs.
 *   - On the Chapter 1 tally card: "Easter eggs found: N of 4" and a HINT · egg button (page text,
 *     not canvas text). Each tap shows the next unfound egg's hint, in story order. When all four
 *     are found, no button, and the line says 4 of 4.
 *
 * The four hint lines, the count line and the button are NEW words, pending Brian's yes (egg-lines.js).
 */
import { EGG_ORDER, EGG_TOTAL, EGG_TALLY_LINES, eggTallyCount, eggHintLine } from "./egg-lines.js";

const SAVE = "ch1-eggs";

let engineGet = null;
let engineSet = null;
let engineKey = null;
/** Eggs found this playthrough, kept even if ↺ restores an earlier ch1Eggs snapshot. Cleared on chapter reset. */
let playFound = [];
/** Index into the unfound list for the hint last shown, or -1 before the first tap on this card. */
let hintAt = -1;
let shownHint = "";
let root = null;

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
  return unique([...playFound, ...asList(engineGet ? engineGet("ch1Eggs") : null)]);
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
  const ids = unique([...merged(), id]);
  writeState(ids);
  writeStorage(ids);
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

function fontFamily() {
  const h = typeof document !== "undefined" && document.getElementById("ss-hud");
  return (h && getComputedStyle(h).fontFamily) || 'Trebuchet MS, "Segoe UI", sans-serif';
}

function ensureRoot() {
  if (typeof document === "undefined") return null;
  if (root && root.isConnected) return root;
  root = document.createElement("div");
  root.id = "ss-egg-tally";
  root.setAttribute("data-egg-tally", "1");
  root.style.cssText =
    "position:absolute;z-index:8;display:none;flex-direction:column;align-items:center;gap:8px;pointer-events:none;box-sizing:border-box;text-align:center;padding:10px 14px;background:#1e2430;border-radius:16px;";
  const line = document.createElement("div");
  line.id = "ss-egg-count";
  line.style.cssText =
    "font-size:16px;font-weight:800;line-height:1.2;color:#ffffff;text-shadow:0 1px 2px #1e2430;pointer-events:none;";
  const btn = document.createElement("button");
  btn.id = "ss-egg-hint-btn";
  btn.type = "button";
  btn.style.cssText =
    "pointer-events:auto;min-width:44px;min-height:44px;padding:8px 16px;font-size:16px;font-weight:800;font-family:inherit;color:#1e2430;background:#fff;border:2px solid #1e2430;border-radius:16px;cursor:pointer;touch-action:none;";
  btn.textContent = EGG_TALLY_LINES.button.text;
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    tapEggHint();
    syncEggTally();
  });
  const hint = document.createElement("div");
  hint.id = "ss-egg-hint";
  hint.style.cssText =
    "font-size:15px;font-weight:700;line-height:1.25;color:#fff6dc;text-shadow:0 1px 2px #1e2430;max-width:90%;pointer-events:none;";
  root.append(line, btn, hint);
  (document.getElementById("ss-hud") && document.getElementById("ss-hud").parentElement
    ? document.getElementById("ss-hud").parentElement
    : document.body
  ).appendChild(root);
  return root;
}

/**
 * Show or hide the tally card's page-text line and button. Called from the HUD update (also while
 * the tally panel is up, when the rest of the HUD is hidden).
 */
export function syncEggTally() {
  const el = ensureRoot();
  if (!el) return;
  el.style.fontFamily = fontFamily();
  const engine = engineGet && { get: engineGet, current: engineCurrent };
  const show = onTallyCard({ current: engineCurrent });
  el.style.display = show ? "flex" : "none";
  if (!show) return;
  if (hintAt < 0) shownHint = "";
  const info = eggsFound();
  const line = document.getElementById("ss-egg-count");
  const btn = document.getElementById("ss-egg-hint-btn");
  const hint = document.getElementById("ss-egg-hint");
  if (line) line.textContent = eggTallyCount(info.count);
  if (btn) btn.style.display = info.all ? "none" : "inline-flex";
  if (hint) {
    hint.textContent = info.all ? "" : shownHint;
    hint.style.display = shownHint && !info.all ? "block" : "none";
  }
  const cv = document.querySelector("canvas");
  if (!cv) return;
  const r = cv.getBoundingClientRect();
  const width = Math.min(r.width, Math.max(240, r.width - 16));
  el.style.left = r.left + r.width / 2 + "px";
  el.style.width = width + "px";
  el.style.transform = "translateX(-50%)";
  // Sit in the page space above the picture when there is room (a phone's 390x844 tally has a gap
  // under the sound button). Otherwise sit just below the picture, never over the card's own lines.
  const need = Math.max(el.offsetHeight || 0, 96) + 8;
  // The walk stick and NEXT sit just under the picture; leave that row clear (~120 CSS px).
  const underControls = 148;
  const above = r.top;
  const below = window.innerHeight - r.bottom;
  if (above >= need + 48) el.style.top = r.top - need + "px";
  else if (below >= need + underControls) el.style.top = r.bottom + underControls + "px";
  else if (below >= need) el.style.top = r.bottom + Math.max(8, below - need) + "px";
  else el.style.top = Math.max(8, r.top - need) + "px";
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
