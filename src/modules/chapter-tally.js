/**
 * The end-of-chapter tally for Chapters 3 on (the old panel drew its rows as canvas text: on a phone the two-line "never
 * caught" reason overlapped and the card cut off at "Total", 2026-12-11, shot ch3-ramp/21-tally.png). Rows are page text over
 * the dark panel, laid out the way Chapter 1's scoreboard (scoreboard.js) lays out its rows: a flex column, a label on the left
 * and its number on the right, the chapter score and NEXT on a footer that stays in view. It shows exactly the words the older
 * program hands it (title and lines), no others; the joystick and the big NEXT hide while it is up (menu-screen.js) and one
 * NEXT sits on the board.
 *
 * The older program calls showChapterTally(title, lines) every frame the tally panel is up; syncChapterTally() runs from the
 * HUD update and hides the board a moment after the calls stop.
 *
 * The same board shows the final score (showFinalScore) when the ending's page cannot open (ch4-end-cards.js): its title, the
 * Total, three stars, the rating and the best score, in the ending page's own words and colours, and the one NEXT.
 */
import { menuScreen } from "./menu-screen.js";

const GREEN = "#2bc48a";
const HOLD_MS = 250;
let root = null;
let pending = null;
let shownKey = "";
let press = null;

const el = (tag, id, css, text) => {
  const n = document.createElement(tag);
  if (id) n.id = id;
  if (css) n.style.cssText = css;
  if (text != null) n.textContent = text;
  return n;
};

const SUMS = /^(Chapter score|Total)/;
/** Has the chapter anything to count? The chapter score and the running Total are sums, not rows: with nothing else, no card is shown. Pure. */
export function tallyHasRows(lines) {
  return lines.some((line) => !SUMS.test(line));
}

/** Splits "Times caught 0" into its label and its number; a line with no number at the end (the reason) has no value. Pure. */
export function splitTallyLine(line) {
  const m = /^(.*?)\s+((?:★\s*)?\+?\d+(?:\/\d+)?)$/.exec(String(line));
  return m ? { label: m[1], value: m[2] } : { label: String(line), value: "" };
}

function build() {
  if (typeof document === "undefined") return null;
  if (root && root.isConnected) return root;
  const hud = document.getElementById("ss-hud");
  const host = hud && hud.parentElement;
  root = el(
    "div",
    "ss-chapter-tally",
    "position:absolute;z-index:8;display:none;flex-direction:column;gap:2px;box-sizing:border-box;padding:12px 18px;background:#1e2430;border-radius:12px;overflow:auto;font-family:" +
      ((hud && getComputedStyle(hud).fontFamily) || "Trebuchet MS, sans-serif") + ";",
  );
  root.setAttribute("data-chapter-tally", "1");
  (host || document.body).appendChild(root);
  root.addEventListener("pointerdown", (ev) => ev.stopPropagation());
  return root;
}

function paint(title, lines) {
  root.textContent = "";
  root.append(el("div", "ss-tally-title", "font-size:22px;font-weight:800;line-height:1.2;color:#fff;text-align:center;margin-bottom:6px;", title));
  const foot = [];
  lines.forEach((line, i) => {
    const { label, value } = splitTallyLine(line);
    const green = /^Never caught!/.test(line) || /without being caught\.$/.test(line);
    const color = green ? GREEN : "#fff";
    const last = lines.length - i <= 2 && SUMS.test(line);
    const r = el("div", null, "display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:" + (value ? 16 : 14) + "px;font-weight:700;line-height:1.25;color:" + color + ";" + (value ? "" : "justify-content:center;text-align:center;"));
    r.setAttribute("data-tally-row", String(i));
    r.append(el("span", null, null, label));
    value && r.append(el("span", null, "white-space:nowrap;", value));
    last ? foot.push(r) : root.append(r);
  });
  root.append(footer(foot));
}

function footer(rows) {
  const f = el("div", "ss-tally-foot", "position:sticky;bottom:-12px;background:#1e2430;margin-top:auto;padding:8px 0 4px;display:flex;flex-direction:column;gap:6px;border-top:2px solid #3a4560;");
  rows.forEach((r) => ((r.style.fontSize = "20px"), (r.style.fontWeight = "800"), f.append(r)));
  const next = el("button", "ss-tally-next", "align-self:center;min-width:140px;min-height:52px;padding:10px 28px;font-size:20px;font-weight:800;font-family:inherit;color:#fff;background:" + GREEN + ";border:3px solid #fff;border-radius:14px;", "NEXT");
  next.type = "button";
  next.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    press && press();
  });
  f.append(next);
  return f;
}

/** The final score on the board: the card is { title, score, stars (1 to 3 lit), rating, best }, every word handed in. */
function paintFinal(card) {
  root.textContent = "";
  const mid = "text-align:center;line-height:1.15;";
  root.append(el("div", "ss-tally-title", mid + "font-size:22px;font-weight:800;color:#8fdcff;margin-top:auto;", card.title));
  root.append(el("div", "ss-final-score", mid + "font-size:44px;font-weight:900;color:#fff;", card.score));
  // (light blue when earned, as on the ending page: yellow is only for "go here")
  const stars = el("div", "ss-final-stars", "display:flex;justify-content:center;gap:14px;font-size:44px;font-weight:900;line-height:1.15;");
  for (let i = 0; i < 3; i++) {
    const s = el("span", null, "color:" + (i < card.stars ? "#8fdcff" : "#3b414a") + ";", "\u2605");
    s.setAttribute("data-earned", i < card.stars ? "1" : "0");
    stars.append(s);
  }
  root.append(stars);
  root.append(el("div", "ss-final-rating", mid + "font-size:20px;font-weight:800;color:#fff;", card.rating));
  root.append(el("div", "ss-final-best", mid + "font-size:16px;font-weight:700;color:#8fdcff;margin-bottom:8px;", card.best));
  root.append(footer([]));
}

/** Called by the older program each frame the tally panel is drawn. Returns true when the board will show it. */
export function showChapterTally(title, lines, onNext) {
  if (typeof document === "undefined") return false;
  pending = { title, lines, at: performance.now() };
  press = onNext || null;
  return true;
}

/** The final score, on the same board, called each frame it is up. Returns true when the board will show it. */
export function showFinalScore(card, onNext) {
  if (typeof document === "undefined" || !card) return false;
  pending = { title: card.title, lines: [], final: card, at: performance.now() };
  press = onNext || null;
  return true;
}

/** Called from the HUD update: show, refresh or hide the board. */
export function syncChapterTally() {
  const up = !!pending && performance.now() - pending.at < HOLD_MS;
  const box = up ? build() : root && root.isConnected ? root : null;
  menuScreen("chapter-tally", up);
  if (!box) return;
  box.style.display = up ? "flex" : "none";
  if (!up) {
    shownKey = "";
    return;
  }
  const key = JSON.stringify([pending.title, pending.lines, pending.final || 0]);
  if (key !== shownKey) {
    shownKey = key;
    pending.final ? paintFinal(pending.final) : paint(pending.title, pending.lines);
  }
  const cv = document.querySelector("canvas");
  if (!cv) return;
  const r = cv.getBoundingClientRect();
  const h = Math.max(r.height, window.innerHeight - r.top - 8);
  const op = box.offsetParent && box.offsetParent !== document.body ? box.offsetParent.getBoundingClientRect() : { left: -window.scrollX, top: -window.scrollY };
  box.style.left = r.left - op.left + "px";
  box.style.width = r.width + "px";
  box.style.top = r.top - op.top + "px";
  box.style.height = h + "px";
  box.style.maxHeight = h + "px";
}
