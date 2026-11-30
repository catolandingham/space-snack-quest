/**
 * The end-of-Chapter-1 scoreboard (Brian 2026-11-29, 4:33 PM). Page text over the dark tally panel, not canvas text
 * (CLAUDE.md, HUD rules). The joystick and the big ACTION/NEXT button are hidden while it is up (menu-screen.js; a
 * one-screen exception to the 2026-11-23 "always show controls" rule), and one NEXT sits on the board itself.
 *
 * Rows (every label needs Brian's yes; see docs/CH1-LINES-FOR-BRIAN.md):
 *   Snacks, Dance, Group photo, Spotless hall, The drawing, The poster: earned / possible, from the stars the chapter
 *   really awarded (a ledger of the engine's addStars, tagged by where they came from).
 *   Never caught!: 250 / 250 or 0 / 250, with the approved reason line when earned.
 *   Times caught: a count, no points. Secret finds: a count out of EGG_TOTAL, no points, then HINT · secret and its line.
 *   Snack Bandit: the party's honor line, only when earned. Chapter score: the sum of the rows shown, and their sum.
 */
import { EGG_TOTAL, EGG_TALLY_LINES, eggHintLine } from "./egg-lines.js";
import { eggsFound, tapEggHint, currentHint, onTallyCard, setBoardSync, currentStep } from "./egg-found.js";
import { menuScreen } from "./menu-screen.js";
import { DANCE_CAP } from "./party-dance.js";
import { SNACK_STARS } from "./party-snacks.js";
import { PHOTO_BONUS } from "./party-photo.js";
import { CLEAN } from "./party-cleanup.js";

/** Snacks at the party (the bar holds ten). */
export const SNACK_COUNT = 10;
/** The optional hallway drawing's stars (pickup.js PK_KEEPSAKE_STARS; tests/egg-tally.mjs checks they match). */
export const DRAWING_STARS = 25;
/** The escape office's NO FUR poster gulp (escape.js). */
export const POSTER_STARS = 50;
/** The never-caught bonus (ch1ChapterEnd in 14-ch1-day2.js). */
export const NEVER_CAUGHT_STARS = 250;
export const NEVER_CAUGHT_WORDS = Object.freeze({
  label: "Never caught!",
  why: "Squatch got through this whole chapter without being caught.",
  todo: "Get through without a catch for +250",
});

/** Words for the rows. All needs-yes except the approved ones (Never caught, Times caught, Snack Bandit, title). */
export const BOARD_WORDS = Object.freeze({
  title: "Chapter 1 · Stormtop",
  next: "NEXT",
  caught: "Times caught",
  score: "Chapter score ★ {n} of {max}",
  rows: Object.freeze({ snacks: "Snacks", dance: "Dance", photo: "Group photo", clean: "Spotless hall", drawing: "The drawing", poster: "The poster" }),
});

/** Stars the chapter awarded this playthrough, by where they came from (cleared with the chapter). */
let ledger = {};
let engine = null;

export function resetLedger() {
  ledger = {};
}
export function ledgerNow() {
  return { ...ledger };
}
function note(k, why) {
  if (why && k) ledger[why] = (ledger[why] || 0) + k;
}

/** The board's rows from the ledger and the game's own records. Pure given `inp`. */
export function boardRows(inp) {
  const { led, drawing, caught, honor, found } = inp;
  const rows = [
    { id: "snacks", label: BOARD_WORDS.rows.snacks, got: Math.min(led.snacks || 0, SNACK_STARS * SNACK_COUNT), max: SNACK_STARS * SNACK_COUNT },
    { id: "dance", label: BOARD_WORDS.rows.dance, got: Math.min(led.dance || 0, DANCE_CAP), max: DANCE_CAP },
    { id: "photo", label: BOARD_WORDS.rows.photo, got: Math.min(led.photo || 0, PHOTO_BONUS), max: PHOTO_BONUS },
    { id: "clean", label: BOARD_WORDS.rows.clean, got: Math.min(led.clean || 0, CLEAN.bonus), max: CLEAN.bonus },
    { id: "drawing", label: BOARD_WORDS.rows.drawing, got: drawing ? DRAWING_STARS : 0, max: DRAWING_STARS },
    { id: "poster", label: BOARD_WORDS.rows.poster, got: Math.min(led.poster || 0, POSTER_STARS), max: POSTER_STARS },
    { id: "never", label: NEVER_CAUGHT_WORDS.label, got: caught === 0 ? NEVER_CAUGHT_STARS : 0, max: NEVER_CAUGHT_STARS, note: caught === 0 ? NEVER_CAUGHT_WORDS.why : NEVER_CAUGHT_WORDS.todo },
  ];
  const score = rows.reduce((a, r) => a + r.got, 0);
  const max = rows.reduce((a, r) => a + r.max, 0);
  return { rows, score, max, caught, honor: honor || "", found, scoreLine: BOARD_WORDS.score.replace("{n}", score).replace("{max}", max) };
}

/** The board's lines as plain text (tests, and the old window.__ss.chTally). */
export function boardLines() {
  const m = boardRows(inputs());
  return [
    ...m.rows.flatMap((r) => [r.label + " " + r.got + " / " + r.max, ...(r.id === "never" ? [r.note] : [])]),
    BOARD_WORDS.caught + " " + m.caught,
    EGG_TALLY_LINES.count.label + " " + m.found.count + " / " + EGG_TOTAL,
    ...(m.honor ? [m.honor] : []),
    m.scoreLine,
  ];
}

function inputs() {
  const e = engine;
  const party = typeof window !== "undefined" && window.SSQ && window.SSQ.beat && window.SSQ.beat("ch1-party");
  return {
    led: ledger,
    drawing: !!(e && e.get && e.get("ch1Keepsake")),
    caught: e && e.caught ? e.caught() : 0,
    honor: party && party.snackHonor ? party.snackHonor() : "",
    found: eggsFound(),
  };
}

/** Wraps the engine's addStars so each award is written in the ledger (addStars(k, "snacks")), and clears with the chapter. */
export function hookScoreboard(handover) {
  engine = handover;
  const add = handover.addStars;
  const reset = handover.resetChapter;
  const start = handover.startChapter;
  return {
    ...handover,
    addStars(k, why) {
      note(k, why);
      return add && add(k);
    },
    resetChapter() {
      reset && reset();
      resetLedger();
    },
    startChapter() {
      resetLedger();
      start && start();
    },
  };
}

let root = null;
const el = (tag, id, css, text) => {
  const n = document.createElement(tag);
  if (id) n.id = id;
  if (css) n.style.cssText = css;
  if (text != null) n.textContent = text;
  return n;
};
const ROW = "display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:17px;font-weight:700;line-height:1.3;color:#fff;";

function build() {
  if (typeof document === "undefined") return null;
  if (root && root.isConnected) return root;
  const host = document.getElementById("ss-hud") && document.getElementById("ss-hud").parentElement;
  root = el(
    "div",
    "ss-scoreboard",
    "position:absolute;z-index:8;display:none;flex-direction:column;gap:6px;box-sizing:border-box;padding:14px 18px;background:#1e2430;border-radius:12px;overflow:auto;font-family:" +
      ((document.getElementById("ss-hud") && getComputedStyle(document.getElementById("ss-hud")).fontFamily) || "Trebuchet MS, sans-serif") + ";",
  );
  root.setAttribute("data-scoreboard", "1");
  (host || document.body).appendChild(root);
  root.addEventListener("pointerdown", (ev) => ev.stopPropagation());
  return root;
}

function row(label, value, css = "") {
  const r = el("div", null, ROW + css);
  r.append(el("span", null, null, label), el("span", null, "white-space:nowrap;", value));
  return r;
}

function paint(model) {
  root.textContent = "";
  root.append(el("div", "ss-board-title", "font-size:22px;font-weight:800;color:#fff;text-align:center;margin-bottom:6px;", BOARD_WORDS.title));
  for (const r of model.rows) {
    const line = row(r.label, r.got + " / " + r.max, r.id === "never" ? "color:" + (r.got ? "#2bc48a" : "#fff") + ";" : "");
    line.setAttribute("data-row", r.id);
    root.append(line);
    if (r.id === "never") root.append(el("div", "ss-board-never", "font-size:14px;font-weight:600;color:" + (r.got ? "#2bc48a" : "#c9d1e0") + ";margin:-2px 0 4px;", r.note));
  }
  const c = row(BOARD_WORDS.caught, String(model.caught));
  c.setAttribute("data-row", "caught");
  root.append(c);
  const f = row(EGG_TALLY_LINES.count.label, model.found.count + " / " + EGG_TOTAL, "color:#8fdcff;");
  f.id = "ss-egg-count";
  f.setAttribute("data-row", "secret");
  root.append(f);
  const btn = el("button", "ss-egg-hint-btn", "align-self:flex-start;min-width:44px;min-height:44px;padding:8px 16px;font-size:16px;font-weight:800;font-family:inherit;color:#1e2430;background:#fff;border:2px solid #fff;border-radius:16px;cursor:pointer;", EGG_TALLY_LINES.button.text);
  btn.type = "button";
  btn.style.display = model.found.all ? "none" : "inline-flex";
  btn.style.alignItems = "center";
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    tapEggHint();
    syncScoreboard();
  });
  root.append(btn);
  const hint = currentHint();
  root.append(el("div", "ss-egg-hint", "font-size:15px;font-weight:700;color:#fff6dc;min-height:0;display:" + (hint && !model.found.all ? "block" : "none") + ";", model.found.all ? "" : hint));
  if (model.honor) root.append(el("div", "ss-board-honor", "font-size:17px;font-weight:800;color:#ffffff;text-align:center;", model.honor));
  root.append(el("div", "ss-board-score", "font-size:22px;font-weight:800;color:#ffffff;text-align:center;margin-top:6px;border-top:2px solid #3a4560;padding-top:10px;", model.scoreLine));
  const next = el("button", "ss-board-next", "align-self:center;min-width:140px;min-height:52px;padding:10px 28px;font-size:20px;font-weight:800;font-family:inherit;color:#fff;background:#2bc48a;border:3px solid #fff;border-radius:26px;cursor:pointer;margin-top:6px;", BOARD_WORDS.next);
  next.type = "button";
  next.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    engine && engine.press && engine.press();
  });
  root.append(next);
}

let lastKey = "";
/** Show, update or hide the board. Called from the HUD update every frame. */
export function syncScoreboard(state) {
  if (state !== undefined) menuScreen("title", state === "title"); // the title is a menu screen too (menu-screen.js)
  const el0 = build();
  if (!el0) return;
  const show = onTallyCard({ current: currentStep });
  menuScreen("scoreboard", show);
  el0.style.display = show ? "flex" : "none";
  if (!show) {
    lastKey = "";
    return;
  }
  const model = boardRows(inputs());
  const key = JSON.stringify([model, currentHint()]);
  if (key !== lastKey) {
    lastKey = key;
    paint(model);
  }
  const cv = document.querySelector("canvas");
  if (!cv) return;
  const r = cv.getBoundingClientRect();
  const h = Math.max(r.height, window.innerHeight - r.top - 8);
  const op = el0.offsetParent && el0.offsetParent !== document.body ? el0.offsetParent.getBoundingClientRect() : { left: -window.scrollX, top: -window.scrollY };
  el0.style.left = r.left - op.left + "px";
  el0.style.width = r.width + "px";
  el0.style.top = r.top - op.top + "px";
  el0.style.height = h + "px";
  el0.style.maxHeight = h + "px";
}

setBoardSync(syncScoreboard);
export { eggHintLine };
