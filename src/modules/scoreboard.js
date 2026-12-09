/**
 * The end-of-Chapter-1 scoreboard (Brian 2026-11-29, 4:33 PM). Page text over the dark tally panel, not canvas text
 * (CLAUDE.md, HUD rules). The joystick and the big ACTION/NEXT button are hidden while it is up (menu-screen.js; a
 * one-screen exception to the 2026-11-23 "always show controls" rule), and one NEXT sits on the board itself.
 *
 * Four rows (Brian 2026-11-29, pick B), each "earned / possible", then the chapter score and NEXT: Party (snacks, dancing,
 * group photo, cleaning up), Sneaking (never seen at night, never caught), Mop-Off, and Secrets (n / total found, their
 * points). Tap a row to open it in place (one at a time): its parts in small grey text with how to get the rest of any part
 * that is not full; Secrets opens one riddle for the next secret not found, and tapping the riddle shows the next.
 * Page text, no yellow, no "?" buttons.
 */
import { EGG_TOTAL, EGG_TALLY_LINES, EGG_ORDER, EGG_CARD_LINES, RIDDLES_FROM_FINISH, eggName } from "./egg-lines.js";
import { eggsFound, onTallyCard, setBoardSync, setOnEggFound, currentStep, finishCount, noteFinish, finishCounted, markFinishCounted, clearFinishFlag, resetEggs } from "./egg-found.js";
import { hintCard } from "./egg-hint-cards.js";
import { menuScreen } from "./menu-screen.js";
import { SNACK_STARS } from "./party-snacks.js";
import { PHOTO_BONUS } from "./party-photo.js";
import { CLEAN } from "./party-cleanup.js";
import { STAR_SPLIT, ROW_MAX, CHAPTER_MAX } from "./star-split.js";
import { SING } from "./morning-dance.js";

/** Each secret pays this (2 stars, Brian 2026-12-01; the chapter total is star-split.js CHAPTER_MAX). The drawing's stars are paid by pickup.js itself. */
export const SECRET_STARS = STAR_SPLIT.secrets.each;
/** The Mop-Off pays 1 star for each fifth of a perfect mop (5 in all, Brian 2026-12-01), from its best MOPS percent. */
export const MOPOFF_MAX = STAR_SPLIT.mopoff.fifths;
/** The five late-night walks, 1 each when crossed with no "?" and no alarm: four in evening.js and the escape-week sneak (escape.js). */
export const SNEAK_WALKS = Object.freeze(["nighthall", "nightway", "backway", "backhall", "escape"]);
export const SNEAK_EACH = STAR_SPLIT.sneaking.each;
/** The never-caught bonus (ch1ChapterEnd in 14-ch1-day2.js). */
export const NEVER_CAUGHT_STARS = STAR_SPLIT.sneaking.never;
export const NEVER_CAUGHT_WORDS = Object.freeze({
  label: "Never caught!",
  why: "Squatch got through this whole chapter without being caught.",
  todo: "Get through without a catch for +" + NEVER_CAUGHT_STARS,
});

/**
 * The skill rows, in order, and how to get the rest of each ("?" shows the line, only when the row is not full).
 * The labels and lines are Brian's approved ones (2026-11-29; docs/CH1-LINES-FOR-BRIAN.md, the scoreboard section).
 */
export const SKILL_ROWS = Object.freeze([
  Object.freeze({ id: "snacks", label: "Stealing snacks", max: SNACK_STARS, how: "Take every snack from the party bar." }),
  Object.freeze({ id: "dance", label: "Dancing", max: STAR_SPLIT.party.dance, how: "Hit every spot, then dance faster." }),
  Object.freeze({ id: "photo", label: "Group photo", max: PHOTO_BONUS, how: "Get everyone into the party photo." }),
  Object.freeze({ id: "clean", label: "Cleaning up", max: CLEAN.bonus, how: "Clean every bit of fur off the hall." }),
  Object.freeze({ id: "mopoff", label: "Mop-Off", max: MOPOFF_MAX, how: "Mop more of the floor than the robots." }),
  Object.freeze({ id: "sneak", label: "Never seen at night", max: SNEAK_WALKS.length * SNEAK_EACH, how: "Cross every night walk without a ?" }),
]);

/** The "Other" row (Brian, 2026-11-30: "Can't there just be a row of other?"): for now only the on-time sing-along's stars (ledger "sing"). */
export const OTHER_LABEL = "Other";
export const OTHER_MAX = SING.stars;

export const BOARD_WORDS = Object.freeze({
  title: "Chapter 1 \u00b7 Stormtop",
  next: "NEXT",
  caught: "Times caught",
  groups: Object.freeze({ party: "Party", sneaking: "Sneaking", mopoff: "Mop-Off" }),
  score: "Chapter score \u2605 {n} of {max}",
});

/** Stars the chapter awarded this playthrough, by where they came from (cleared with the chapter). */
let ledger = {};
let sneaks = {};
let engine = null;
/** Catches before this sitting (kept from the save; the game counts the ones since). */
let caughtBase = 0;
let savedTotal = -1;
const SAVE = "ch1-score";
/** Saves written before the 42-star split (no `v`) hold the old numbers (snacks 50, dance 250, photo 25, clean 20, Mop-Off percent, sneak 20 a walk, sing 10). */
const SAVE_VERSION = 2;
/** An old save's ledger, scaled to the new split: each part keeps the same share of its row (rounded down). Pure. */
export function migrateLedger(led, sneaks) {
  const o = led || {};
  const share = (v, was, now) => Math.min(now, Math.floor(((v || 0) / was) * now + 1e-9));
  const out = { ...o };
  out.snacks = share(o.snacks, 50, STAR_SPLIT.party.snacks);
  out.dance = share(o.dance, 250, STAR_SPLIT.party.dance);
  out.photo = share(o.photo, 25, STAR_SPLIT.party.photo);
  out.clean = share(o.clean, 20, STAR_SPLIT.party.clean);
  out.mopoff = share(o.mopoff, 100, MOPOFF_MAX);
  out.sneak = Math.min(SNEAK_WALKS.length * SNEAK_EACH, SNEAK_WALKS.filter((w) => (sneaks || {})[w]).length * SNEAK_EACH);
  out.sing = share(o.sing, 10, STAR_SPLIT.other.sing);
  delete out.secret;
  return out;
}

const key = () => (engine && engine.ssqKey ? engine.ssqKey(SAVE) : null);
const caughtNow = () => caughtBase + (engine && engine.caught ? engine.caught() : 0);
/** Writes the chapter's points to saved storage (the party, sneaking, catches, the Mop-Off best), the way secrets are saved. */
function store() {
  try {
    const k = key();
    if (!k || typeof localStorage === "undefined") return;
    savedTotal = caughtNow();
    localStorage.setItem(k, JSON.stringify({ v: SAVE_VERSION, led: ledger, sneaks, caught: savedTotal }));
  } catch {
    /* a blocked store still lets the chapter play */
  }
}
function readStore() {
  try {
    const k = key();
    const raw = k && typeof localStorage !== "undefined" ? localStorage.getItem(k) : null;
    const v = raw ? JSON.parse(raw) : null;
    if (!v || typeof v !== "object") return null;
    const sn = v.sneaks || {};
    return { led: v.v === SAVE_VERSION ? v.led || {} : migrateLedger(v.led, sn), sneaks: sn, caught: v.caught | 0 };
  } catch {
    return null;
  }
}
/** What Continue keeps across a fresh start of a later part: this sitting's points merged with the saved ones (the larger of each). */
export function keepScore() {
  const st = readStore() || { led: {}, sneaks: {}, caught: 0 };
  const led = { ...st.led };
  for (const [k, v] of Object.entries(ledger)) led[k] = Math.max(led[k] || 0, v);
  return { led, sneaks: { ...st.sneaks, ...sneaks }, caught: Math.max(st.caught, caughtNow()) };
}
/** Puts kept points back after Continue's chapter reset (memory and the saved store). */
export function putScore(kept) {
  ledger = { ...((kept && kept.led) || {}) };
  sneaks = { ...((kept && kept.sneaks) || {}) };
  caughtBase = (kept && kept.caught) | 0;
  store();
}
/** Forgets the chapter's points (a new playthrough, Start over): memory and the saved store. */
export function clearScore() {
  ledger = {};
  sneaks = {};
  caughtBase = 0;
  savedTotal = -1;
  try {
    const k = key();
    k && typeof localStorage !== "undefined" && localStorage.removeItem(k);
  } catch {
    /* nothing to clear */
  }
}

/**
 * One short hook from the older program's chapter reset (15-ch1-scene1.js ch1ResetState): the running star count starts at 0 and
 * shows all through Chapter 1 (Brian, 2026-11-29), the chapter's secrets are forgotten, and, unless Continue is starting a later
 * part (continuing), this is a new playthrough: its points and its finish start over.
 */
let continuingNow = false;
export function holdPlaythrough(on) {
  continuingNow = !!on;
}
export function chapterScoreStart(n) {
  n.stars = 0;
  n.starOn = true;
  n.ch1Eggs = null;
  resetEggs();
  if (continuingNow) return;
  clearScore();
  clearFinishFlag();
}

export function resetLedger() {
  ledger = {};
  sneaks = {};
  caughtBase = 0;
}
export function ledgerNow() {
  return { ...ledger };
}
function note(k, why) {
  if (why && k) ledger[why] = (ledger[why] || 0) + k;
  why && k && store();
}
/** Raise a ledger entry to `total` (never lower) and pay the difference into the star count. */
function raise(why, total, cap) {
  const to = Math.min(cap, Math.max(0, Math.round(total)));
  const add = to - (ledger[why] || 0);
  if (add > 0 && engine && engine.addStars) engine.addStars(add, why);
}
/** The Mop-Off's best MOPS percent so far this playthrough (the new Mop-Off feeds its own score in through here too). */
export function awardMopOff(pct) {
  raise("mopoff", Math.floor(Math.max(0, pct) / (100 / MOPOFF_MAX) + 1e-9), MOPOFF_MAX);
}
/** One night walk crossed unseen (once per walk, however often a section restarts). */
export function awardSneak(walk) {
  if (!SNEAK_WALKS.includes(walk) || sneaks[walk]) return;
  sneaks[walk] = true;
  raise("sneak", (ledger.sneak || 0) + SNEAK_EACH, SNEAK_WALKS.length * SNEAK_EACH);
  store();
}

/** The board's rows from the ledger and the game's own records. Pure given `inp`. */
export function boardRows(inp) {
  const { led, caught, honor, found } = inp;
  const rows = SKILL_ROWS.map((r) => ({ id: r.id, label: r.label, got: Math.min(led[r.id] || 0, r.max), max: r.max, how: r.how }));
  rows.push({ id: "never", label: NEVER_CAUGHT_WORDS.label, got: caught === 0 ? NEVER_CAUGHT_STARS : 0, max: NEVER_CAUGHT_STARS, how: NEVER_CAUGHT_WORDS.todo, note: caught === 0 ? NEVER_CAUGHT_WORDS.why : "" });
  const secrets = { id: "secrets", label: EGG_TALLY_LINES.count.label, found: found.count, total: EGG_TOTAL, got: found.count * SECRET_STARS, max: EGG_TOTAL * SECRET_STARS };
  const other = { id: "other", label: OTHER_LABEL, got: Math.min(led.sing || 0, OTHER_MAX), max: OTHER_MAX };
  const score = rows.reduce((a, r) => a + r.got, 0) + secrets.got + other.got;
  const max = rows.reduce((a, r) => a + r.max, 0) + secrets.max + other.max;
  const by = (id) => rows.find((r) => r.id === id);
  const part = (id) => ({ id, label: by(id).label, got: by(id).got, max: by(id).max, how: by(id).how, note: by(id).note || "" });
  const sum = (ids) => ({ got: ids.reduce((n, id) => n + by(id).got, 0), max: ids.reduce((n, id) => n + by(id).max, 0) });
  const grp = (id, label, ids) => ({ id, label, ...sum(ids), parts: ids.map(part) });
  const groups = [
    grp("party", BOARD_WORDS.groups.party, ["snacks", "dance", "photo", "clean"]),
    grp("sneaking", BOARD_WORDS.groups.sneaking, ["sneak", "never"]),
    grp("mopoff", BOARD_WORDS.groups.mopoff, ["mopoff"]),
    { id: "secrets", label: secrets.label, got: secrets.got, max: secrets.max, found: secrets.found, total: secrets.total, parts: [] },
    { ...other, parts: [] },
  ];
  return { rows, groups, secrets, score, max, caught, honor: honor || "", found, scoreLine: BOARD_WORDS.score.replace("{n}", score).replace("{max}", max) };
}

/** The board's lines as plain text (tests, and the old window.__ss.chTally). */
export function boardLines() {
  const m = boardRows(inputs());
  return [
    ...m.groups.map((g) => g.label + " " + g.got + " / " + g.max),
    ...m.rows.filter((r) => r.id === "never" && r.note).map((r) => r.note),
    ...(m.honor ? [m.honor] : []),
    m.scoreLine,
  ];
}

function inputs() {
  const e = engine;
  const party = typeof window !== "undefined" && window.SSQ && window.SSQ.beat && window.SSQ.beat("ch1-party");
  return {
    led: ledger,
    caught: caughtNow(),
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
  // a new secret found: the game's own "twinkle" (Brian 2026-11-29, from the sound review), at the effects level, only with sound on
  setOnEggFound((id) => {
    typeof window !== "undefined" && window.SSQ && window.SSQ.boardSound && window.SSQ.boardSound("twinkle");
    id !== "drawing" && wrapped.addStars(SECRET_STARS, "secret");
  });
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
const GREY = "#c9d1e0";

function row(label, value, css = "") {
  const r = el("div", null, ROW + css);
  r.append(el("span", null, null, label), el("span", null, "white-space:nowrap;", value));
  return r;
}

/** One open part: its name and earned / possible in small grey text, and under it (when not full) how to get the rest. */
function partLines(p, honor) {
  const out = [];
  const line = row(p.label, p.got + " / " + p.max, "font-size:15px;font-weight:600;color:" + GREY + ";min-height:28px;");
  line.setAttribute("data-part", p.id);
  out.push(line);
  const how = p.id === "never" ? (p.got ? p.note : p.how) : p.got < p.max ? p.how : "";
  if (how) {
    const h = el("div", null, "font-size:14px;font-weight:600;font-style:italic;color:" + GREY + ";margin:-2px 0 4px;", how);
    h.setAttribute("data-how", p.id);
    out.push(h);
  }
  if (p.id === "snacks" && honor) out.push(el("div", null, "font-size:14px;font-weight:700;color:#ffffff;margin:0 0 4px;", honor));
  return out;
}

function paint(model) {
  root.textContent = "";
  root.append(el("div", "ss-board-title", "font-size:22px;font-weight:800;color:#fff;text-align:center;margin-bottom:6px;", BOARD_WORDS.title));
  for (const g of model.groups) {
    const open = openRow === g.id;
    const secrets = g.id === "secrets";
    const head = el("button", null, "display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:52px;padding:6px 4px;background:transparent;border:0;border-bottom:1px solid #3a4560;color:#fff;font-family:inherit;font-size:18px;font-weight:800;text-align:left;cursor:pointer;");
    head.type = "button";
    head.setAttribute("data-group", g.id);
    head.setAttribute("aria-expanded", open ? "true" : "false");
    head.append(el("span", null, null, secrets ? g.label + " " + g.found + " / " + g.total : g.label), el("span", null, "white-space:nowrap;display:inline-flex;gap:10px;align-items:center;"));
    head.lastChild.append(el("span", null, null, g.got + " / " + g.max), el("span", null, "color:" + GREY + ";font-size:16px;", open ? "\u25be" : "\u25b8"));
    head.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      openRow = open ? "" : g.id;
            syncScoreboard();
    });
    root.append(head);
    if (!open) continue;
    const body = el("div", null, "display:flex;flex-direction:column;gap:2px;padding:4px 8px 8px;");
    body.setAttribute("data-open", g.id);
    if (secrets) {
      // the secrets already found, by name in story order (small grey lines), then the riddle for the next one
      // (a secret with no approved name yet, Ranger Pip, counts in the row but lists no name: no new words without Brian's yes)
      for (const id of EGG_ORDER.filter((q) => model.found.ids.includes(q) && eggName(q))) {
        const f = el("div", null, "font-size:15px;font-weight:600;color:" + GREY + ";min-height:28px;display:flex;align-items:center;", eggName(id));
        f.setAttribute("data-found", id);
        body.append(f);
      }
      // the two lines, then a picture card for each secret not found (story order); from the second finish, each with its riddle
      const finishes = finishCount(),
        left = EGG_ORDER.filter((q) => !model.found.ids.includes(q)),
        line = (id, text) => {
          const t = el("div", null, "font-size:14px;font-weight:800;letter-spacing:.3px;color:#ffffff;margin:6px 0 2px;", text);
          t.setAttribute("data-card-line", id);
          return t;
        };
      if (left.length && finishes >= 1 && finishes < RIDDLES_FROM_FINISH) body.prepend(line("again", EGG_CARD_LINES.again.text));
      body.prepend(line("double", EGG_CARD_LINES.double.text));
      if (model.found.all) body.append(el("div", "ss-egg-hint", "font-size:14px;font-weight:600;color:" + GREY + ";", "\u2713"));
      else for (const id of left) {
        const c = hintCard(id, finishes >= RIDDLES_FROM_FINISH);
        c && body.append(c);
      }
    } else for (const p of g.parts) body.append(...partLines(p, model.honor));
    root.append(body);
  }
  // the total and NEXT stay at the bottom of the board
  const foot = el("div", "ss-board-foot", "position:sticky;bottom:-12px;background:#1e2430;margin-top:auto;padding:8px 0 4px;display:flex;flex-direction:column;gap:6px;border-top:2px solid #3a4560;");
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
let counted = false;
/** Show, update or hide the board. Called from the HUD update every frame. */
export function syncScoreboard(state) {
  if (state !== undefined) menuScreen("title", state === "title"); // the title is a menu screen too (menu-screen.js)
  const el0 = build();
  if (!el0) return;
  const show = onTallyCard({ current: currentStep });
  // each time the board comes up is one finish of the chapter (saved, so replays add up)
  // (the board comes up: the game's own "tada", Brian 2026-11-29; once each time it comes up)
  if (show && !counted) {
    counted = true;
    // (a finish counts once per playthrough: replaying the last Continue tile is not a second finish, egg-found.js)
    finishCounted() || (noteFinish(), markFinishCounted());
    window.SSQ && window.SSQ.boardSound && window.SSQ.boardSound("tada");
  } else if (!show) counted = false;
  // the catches since the last save are saved as they happen, so a reload does not lose one
  // (the first look only learns the count: a page just loaded has nothing in memory and must not overwrite what is saved)
  if (engine && savedTotal < 0) savedTotal = caughtNow();
  else if (engine && caughtNow() !== savedTotal) store();
  menuScreen("scoreboard", show);
  el0.style.display = show ? "flex" : "none";
  if (!show) {
    lastKey = "";
    openRow = "";
    return;
  }
  const model = boardRows(inputs());
  const key = JSON.stringify([model, finishCount(), openRow]);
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
