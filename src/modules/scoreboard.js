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
import { EGG_TOTAL, EGG_TALLY_LINES } from "./egg-lines.js";
import { eggsFound, tapEggHint, currentHint, onTallyCard, setBoardSync, setOnEggFound, currentStep } from "./egg-found.js";
import { menuScreen } from "./menu-screen.js";
import { DANCE_CAP } from "./party-dance.js";
import { SNACK_STARS } from "./party-snacks.js";
import { PHOTO_BONUS } from "./party-photo.js";
import { CLEAN } from "./party-cleanup.js";

/** Snacks at the party (the bar holds ten). */
export const SNACK_COUNT = 10;
/** Each secret pays this (a placeholder number, Brian 2026-11-29). The drawing's 25 is paid by pickup.js itself. */
export const SECRET_STARS = 25;
/** The Mop-Off pays its best MOPS percent, one star for each percent. */
export const MOPOFF_MAX = 100;
/** The five late-night walks, 20 each when crossed with no "?" and no alarm: four in evening.js and the escape-week sneak (escape.js). */
export const SNEAK_WALKS = Object.freeze(["nighthall", "nightway", "backway", "backhall", "escape"]);
export const SNEAK_EACH = 20;
/** The never-caught bonus (ch1ChapterEnd in 14-ch1-day2.js). */
export const NEVER_CAUGHT_STARS = 250;
export const NEVER_CAUGHT_WORDS = Object.freeze({
  label: "Never caught!",
  why: "Squatch got through this whole chapter without being caught.",
  todo: "Get through without a catch for +250",
});

/**
 * The skill rows, in order, and how to get the rest of each ("?" shows the line, only when the row is not full).
 * Every label and line is NEW, pending Brian's yes (docs/CH1-LINES-FOR-BRIAN.md).
 */
export const SKILL_ROWS = Object.freeze([
  Object.freeze({ id: "snacks", label: "Stealing snacks", max: SNACK_STARS * SNACK_COUNT, how: "Take every snack from the party bar." }),
  Object.freeze({ id: "dance", label: "Dancing", max: DANCE_CAP, how: "Hit every spot, then dance faster." }),
  Object.freeze({ id: "photo", label: "Group photo", max: PHOTO_BONUS, how: "Get everyone into the party photo." }),
  Object.freeze({ id: "clean", label: "Cleaning up", max: CLEAN.bonus, how: "Clean every bit of fur off the hall." }),
  Object.freeze({ id: "mopoff", label: "Mop-Off", max: MOPOFF_MAX, how: "Mop more of the floor than the robots." }),
  Object.freeze({ id: "sneak", label: "Never seen at night", max: SNEAK_WALKS.length * SNEAK_EACH, how: "Cross every night walk without a ?" }),
]);

export const BOARD_WORDS = Object.freeze({
  title: "Chapter 1 \u00b7 Stormtop",
  next: "NEXT",
  caught: "Times caught",
  how: "?",
  score: "Chapter score \u2605 {n} of {max}",
});

/** Stars the chapter awarded this playthrough, by where they came from (cleared with the chapter). */
let ledger = {};
let sneaks = {};
let engine = null;

export function resetLedger() {
  ledger = {};
  sneaks = {};
}
export function ledgerNow() {
  return { ...ledger };
}
function note(k, why) {
  if (why && k) ledger[why] = (ledger[why] || 0) + k;
}
/** Raise a ledger entry to `total` (never lower) and pay the difference into the star count. */
function raise(why, total, cap) {
  const to = Math.min(cap, Math.max(0, Math.round(total)));
  const add = to - (ledger[why] || 0);
  if (add > 0 && engine && engine.addStars) engine.addStars(add, why);
}
/** The Mop-Off's best MOPS percent so far this playthrough (the new Mop-Off feeds its own score in through here too). */
export function awardMopOff(pct) {
  raise("mopoff", pct, MOPOFF_MAX);
}
/** One night walk crossed unseen (once per walk, however often a section restarts). */
export function awardSneak(walk) {
  if (!SNEAK_WALKS.includes(walk) || sneaks[walk]) return;
  sneaks[walk] = true;
  raise("sneak", (ledger.sneak || 0) + SNEAK_EACH, SNEAK_WALKS.length * SNEAK_EACH);
}

/** The board's rows from the ledger and the game's own records. Pure given `inp`. */
export function boardRows(inp) {
  const { led, caught, honor, found } = inp;
  const rows = SKILL_ROWS.map((r) => ({ id: r.id, label: r.label, got: Math.min(led[r.id] || 0, r.max), max: r.max, how: r.how }));
  rows.push({ id: "never", label: NEVER_CAUGHT_WORDS.label, got: caught === 0 ? NEVER_CAUGHT_STARS : 0, max: NEVER_CAUGHT_STARS, how: NEVER_CAUGHT_WORDS.todo, note: caught === 0 ? NEVER_CAUGHT_WORDS.why : "" });
  const secrets = { id: "secrets", label: EGG_TALLY_LINES.count.label, found: found.count, total: EGG_TOTAL, got: found.count * SECRET_STARS, max: EGG_TOTAL * SECRET_STARS };
  const score = rows.reduce((a, r) => a + r.got, 0) + secrets.got;
  const max = rows.reduce((a, r) => a + r.max, 0) + secrets.max;
  return { rows, secrets, score, max, caught, honor: honor || "", found, scoreLine: BOARD_WORDS.score.replace("{n}", score).replace("{max}", max) };
}

/** The board's lines as plain text (tests, and the old window.__ss.chTally). */
export function boardLines() {
  const m = boardRows(inputs());
  return [
    ...m.rows.flatMap((r) => [r.label + " " + r.got + " / " + r.max, ...(r.note ? [r.note] : [])]),
    BOARD_WORDS.caught + " " + m.caught,
    m.secrets.label + " " + m.secrets.found + " / " + m.secrets.total + " " + m.secrets.got + " / " + m.secrets.max,
    ...(m.honor ? [m.honor] : []),
    m.scoreLine,
  ];
}

function inputs() {
  const e = engine;
  const party = typeof window !== "undefined" && window.SSQ && window.SSQ.beat && window.SSQ.beat("ch1-party");
  return {
    led: ledger,
    caught: e && e.caught ? e.caught() : 0,
    honor: party && party.snackHonor ? party.snackHonor() : "",
    found: eggsFound(),
  };
}

/** Wraps the engine's addStars so each award is written in the ledger (addStars(k, "snacks")), and clears with the chapter. */
export function hookScoreboard(handover) {
  const add = handover.addStars;
  const reset = handover.resetChapter;
  const start = handover.startChapter;
  const wrapped = {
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
  engine = wrapped;
  setOnEggFound((id) => id !== "drawing" && wrapped.addStars(SECRET_STARS, "secret"));
  return wrapped;
}

let root = null;
const el = (tag, id, css, text) => {
  const n = document.createElement(tag);
  if (id) n.id = id;
  if (css) n.style.cssText = css;
  if (text != null) n.textContent = text;
  return n;
};
const ROW = "display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:16px;font-weight:700;line-height:1.2;color:#fff;";

function build() {
  if (typeof document === "undefined") return null;
  if (root && root.isConnected) return root;
  const host = document.getElementById("ss-hud") && document.getElementById("ss-hud").parentElement;
  root = el(
    "div",
    "ss-scoreboard",
    "position:absolute;z-index:8;display:none;flex-direction:column;gap:2px;box-sizing:border-box;padding:12px 18px;background:#1e2430;border-radius:12px;overflow:auto;font-family:" +
      ((document.getElementById("ss-hud") && getComputedStyle(document.getElementById("ss-hud")).fontFamily) || "Trebuchet MS, sans-serif") + ";",
  );
  root.setAttribute("data-scoreboard", "1");
  (host || document.body).appendChild(root);
  root.addEventListener("pointerdown", (ev) => ev.stopPropagation());
  return root;
}

let openRow = "";
const BTN = "min-width:44px;min-height:44px;font-size:18px;font-weight:800;font-family:inherit;color:#1e2430;background:#fff;border:2px solid #fff;border-radius:22px;cursor:pointer;";

function row(label, value, css = "") {
  const r = el("div", null, ROW + css);
  r.append(el("span", null, null, label), el("span", null, "white-space:nowrap;", value));
  return r;
}

function paint(model) {
  root.textContent = "";
  root.append(el("div", "ss-board-title", "font-size:22px;font-weight:800;color:#fff;text-align:center;margin-bottom:4px;", BOARD_WORDS.title));
  for (const r of model.rows) {
    const full = r.got >= r.max;
    const line = row(r.label, r.got + " / " + r.max, "min-height:" + (full ? 34 : 44) + "px;align-items:center;" + (r.id === "never" && r.got ? "color:#2bc48a;" : ""));
    line.setAttribute("data-row", r.id);
    if (!full) {
      // a small "?" only on a row that is not full: it shows the one line that says how to get the rest
      const q = el("button", null, BTN + "margin-left:8px;", BOARD_WORDS.how);
      q.type = "button";
      q.setAttribute("data-how", r.id);
      q.setAttribute("aria-label", "How to get the rest of " + r.label);
      q.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openRow = openRow === r.id ? "" : r.id;
        syncScoreboard();
      });
      line.lastChild.append(q);
      line.lastChild.style.cssText += "display:inline-flex;align-items:center;";
    }
    root.append(line);
    if (r.note) root.append(el("div", "ss-board-never", "font-size:14px;font-weight:600;color:#2bc48a;margin:-4px 0 4px;", r.note));
    if (!full && openRow === r.id) root.append(el("div", "ss-board-how", "font-size:15px;font-weight:700;color:#e6eaf2;font-style:italic;margin:-2px 0 4px;", r.how));
  }
  const c = row(BOARD_WORDS.caught, String(model.caught));
  c.setAttribute("data-row", "caught");
  root.append(c);
  const sc = model.secrets;
  const f = row(sc.label + " " + sc.found + " / " + sc.total, sc.got + " / " + sc.max, "color:#8fdcff;min-height:44px;align-items:center;");
  f.id = "ss-egg-count";
  f.setAttribute("data-row", "secrets");
  const btn = el("button", "ss-egg-hint-btn", BTN + "padding:8px 14px;font-size:15px;margin-left:8px;", EGG_TALLY_LINES.button.text);
  btn.type = "button";
  btn.style.display = model.found.all ? "none" : "inline-flex";
  btn.style.alignItems = "center";
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    tapEggHint();
    syncScoreboard();
  });
  f.lastChild.append(btn);
  f.lastChild.style.cssText += "display:inline-flex;align-items:center;";
  root.append(f);
  const hint = currentHint();
  root.append(el("div", "ss-egg-hint", "font-size:15px;font-weight:700;color:#e6eaf2;font-style:italic;margin:0 0 4px;display:" + (hint && !model.found.all ? "block" : "none") + ";", model.found.all ? "" : hint));
  if (model.honor) root.append(el("div", "ss-board-honor", "font-size:17px;font-weight:800;color:#ffffff;text-align:center;", model.honor));
  // the total and NEXT stay at the bottom of the board while the rows scroll
  const foot = el("div", "ss-board-foot", "position:sticky;bottom:-14px;background:#1e2430;margin-top:auto;padding:8px 0 4px;display:flex;flex-direction:column;gap:6px;border-top:2px solid #3a4560;");
  foot.append(el("div", "ss-board-score", "font-size:22px;font-weight:800;color:#ffffff;text-align:center;", model.scoreLine));
  const next = el("button", "ss-board-next", "align-self:center;min-width:140px;min-height:52px;padding:10px 28px;font-size:20px;font-weight:800;font-family:inherit;color:#fff;background:#2bc48a;border:3px solid #fff;border-radius:26px;cursor:pointer;", BOARD_WORDS.next);
  next.type = "button";
  next.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    engine && engine.press && engine.press();
  });
  foot.append(next);
  root.append(foot);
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
    openRow = "";
    return;
  }
  const model = boardRows(inputs());
  const key = JSON.stringify([model, currentHint(), openRow]);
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
