/**
 * The swipe-to-clean Mop-Off's full-screen view and its hooks (round 10, Brian 2026-11-29). The rules are in
 * mopoff2-rules.js, the drawing in mopoff2-art.js; this file opens the full-screen canvas, puts the clock, the two
 * scores and the end board in the page (HUD text is page text, not canvas), plays the sounds, and keeps his best on the
 * device. escape.js has the smallest hook: it asks `mopOff2On()` (true everywhere: this is THE Mop-Off since Brian,
 * 2026-11-30, "We redid the whole mopping game but you still show the old one"; the old one in mopoff-game.js is retired
 * and opens only with `?mopoff=1` on a local page, for comparing until it is deleted), keeps the state in its ch1Escape
 * field, and calls `mopOff2Advance` each frame.
 * Two things for the other branches to wire (PR #118, the Chapter 1 scoreboard and the Continue screen): `mopOffBestPercent()`
 * is what the scoreboard's "Mop-Off" row reads (one point per percent of Mops's half cleaned, his best), and
 * `startMopOffReplay({ onExit })` is what a Continue tile calls: it opens the Mop-Off straight away, outside the story,
 * and calls `onExit` when he taps GO ON.
 */
import { openFullScreen } from "./fullscreen.js";
import { buses } from "./sound-mix.js";
import { BOARD, tone } from "./party-board-sounds.js";
import { escapeWords } from "./escape-lines.js";
import { WASH, newWash, washBegin, washStep, washSwipe, washLift, washPct, washStore, washBestRead, washBestPercent, washClearBest, washRestart, washBuf, washClean } from "./mopoff2-rules.js";
import { drawWash, washToField, washLayout } from "./mopoff2-art.js";

const WASH_INK_V = "#1e2430";
const eng = () => (typeof window !== "undefined" && window.SSQ && window.SSQ.engine && window.SSQ.engine()) || null;

// ---------- the switch, and the best on the device ----------
/**
 * True: the swipe-to-clean Mop-Off is the one that runs, on the live site and everywhere (Brian 2026-11-30: "We redid the
 * whole mopping game but you still show the old one"). Only `?mopoff=1` on a local page (localhost, 127.0.0.1) opens the
 * retired old one (mopoff-game.js), for comparing.
 */
export function mopOff2On() {
  try {
    const loc = window.location;
    return !(new URLSearchParams(loc.search).get("mopoff") === "1" && ["localhost", "127.0.0.1", "[::1]"].includes(loc.hostname));
  } catch {
    return true;
  }
}
const storeKey = () => {
  const e = eng();
  return e && e.ssqKey ? e.ssqKey("mopoff-best") : "ssq-mopoff-best";
};
function useStore() {
  washStore({
    read: () => {
      try {
        return window.localStorage.getItem(storeKey());
      } catch {
        return null;
      }
    },
    write: (v) => {
      try {
        v ? window.localStorage.setItem(storeKey(), v) : window.localStorage.removeItem(storeKey());
      } catch {
        /* a blocked store still lets him play */
      }
    },
  });
}
useStore();
/** His best percent of Mops's half cleaned (0 to 100): the Chapter 1 scoreboard's "Mop-Off" row (one point a percent). */
export function mopOffBestPercent() {
  useStore();
  return washBestPercent();
}
/** Forgets his best score and percent (a fresh "Start over"). */
export function mopOffClearBest() {
  useStore();
  washClearBest();
}
/** His best score and percent ({ score, pct }), for the tests. */
export function mopOffBest() {
  useStore();
  return washBestRead();
}

// ---------- state, sounds ----------
let washRound = 1;
/** A fresh round (the state the escape keeps in its ch1Escape field). */
export function newMopOff2() {
  useStore();
  return newWash(washRound++, true);
}
const heard = [];
/** Every sound asked for so far (the tests). */
export const mopOff2Sounds = () => heard.slice();
const WASH_SOUNDS = {
  swish: (A, t) => BOARD.swish(A, t),
  ding: (A, t) => (tone(A, { t, f: 1568, d: 0.5, type: "triangle", v: 0.2, a: 0.002 }), tone(A, { t, f: 2352, d: 0.35, v: 0.06, a: 0.002 })),
  plus2: (A, t) => BOARD.pop(A, t),
  star: (A, t) => BOARD.twinkle(A, t),
  tick: (A, t) => BOARD.click(A, t),
  "robots-done": (A, t) => BOARD.robot(A, t),
};
function play(name) {
  heard.push(name);
  // the end buzzer is the game's own low "bzzt" (Brian 2026-11-29: not the morning's ding-dong); nothing new
  if (name === "buzzer") {
    try {
      const e = eng();
      e && e.sfx && e.sfx("bzzt");
    } catch {
      /* no sound is fine */
    }
    return;
  }
  heard.length > 200 && heard.shift();
  try {
    const b = buses(eng());
    b && WASH_SOUNDS[name] && WASH_SOUNDS[name]({ c: b.ctx, o: b.fx }, b.ctx.currentTime + 0.01);
  } catch {
    /* no sound is fine: every sound here is also drawn */
  }
}
/** One step of the game clock: the rules, then the sounds. Returns the events. */
export function mopOff2Advance(S, dt) {
  const ev = washStep(S, Math.min(dt, 0.1));
  ev.forEach(play);
  return ev;
}

// ---------- the view ----------
const CSS = {
  hud: "position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;z-index:2147483001;pointer-events:none;font-family:system-ui,-apple-system,sans-serif;font-weight:900;color:" + WASH_INK_V,
  clock: "position:absolute;text-align:center;font-size:62px;line-height:62px;color:#ffffff;-webkit-text-stroke:0;text-shadow:0 0 0 #000,-3px -3px 0 " + WASH_INK_V + ",3px -3px 0 " + WASH_INK_V + ",-3px 3px 0 " + WASH_INK_V + ",3px 3px 0 " + WASH_INK_V + ",0 4px 0 " + WASH_INK_V,
  bar: "position:absolute;height:10px;box-sizing:content-box;border:2px solid #ffffff;border-radius:7px;background:rgba(255,255,255,.2);overflow:hidden",
  pill: "position:absolute;height:34px;line-height:30px;box-sizing:border-box;padding:0 12px;background:#ffffff;border:3px solid " + WASH_INK_V + ";border-radius:12px;font-size:19px;white-space:nowrap",
  board: "position:absolute;box-sizing:border-box;background:#ffffff;border:5px solid " + WASH_INK_V + ";border-radius:20px;padding:12px 14px 14px;text-align:center;pointer-events:auto;box-shadow:0 8px 24px rgba(0,0,0,.35)",
  btn: "flex:1;min-height:48px;white-space:nowrap;border-radius:14px;border:4px solid " + WASH_INK_V + ";font:inherit;font-size:17px;cursor:pointer;padding:0 8px",
};
const el = (tag, css, text) => Object.assign(document.createElement(tag), text == null ? {} : { textContent: text }, css ? { style: css } : {});

/**
 * Opens the Mop-Off on the whole screen. `S` is the state; `alive()` says whether it should still be open (the escape's
 * state may have changed under it); `restart` is the view's own hold-to-restart (the ↺); `onGoOn` is the GO ON button;
 * `own` true: the view runs the clock itself (the Continue screen's replay); otherwise the escape's frame does.
 * Returns the full-screen handle plus `S`.
 */
export function openMopOff2({ S, alive, restart, onGoOn, own }) {
  const hud = el("div", CSS.hud),
    clock = hud.appendChild(el("div", CSS.clock, "30")),
    bar = hud.appendChild(el("div", CSS.bar)),
    fill = bar.appendChild(el("div", "height:100%;width:100%;background:#2bbf86")),
    pr = hud.appendChild(el("div", CSS.pill, "")),
    pm = hud.appendChild(el("div", CSS.pill, ""));
  clock.id = "mopoff2-clock";
  pr.id = "mopoff2-robots";
  pm.id = "mopoff2-mops";
  hud.setAttribute("aria-label", "Mop-Off clock and scores");
  // the rules overview before the clock starts (every line a draft, pending Brian's yes: escape-lines.js "wash-*")
  const intro = hud.appendChild(el("div", CSS.board + ";display:none;padding:14px 14px 16px")),
    row = (swatches, id) => {
      const r = intro.appendChild(el("div", "display:flex;align-items:center;gap:10px;text-align:left;margin:8px 0;font-size:17px;line-height:21px")),
        box = r.appendChild(el("div", "flex:none;display:flex;gap:4px;width:108px"));
      for (const sw of swatches) box.appendChild(el("div", "flex:none;width:28px;height:26px;" + sw)).setAttribute("aria-hidden", "true");
      r.appendChild(el("div", "", escapeWords(id)));
    },
    INK = WASH_INK_V,
    dirt = "border-radius:46% 54% 50% 50%;background:radial-gradient(circle at 30% 35%,#4a3322 0 18%,transparent 19%),radial-gradient(circle at 70% 65%,#4a3322 0 14%,transparent 15%),#7a5636;border:2px solid " + INK,
    soda = "border-radius:50% 44% 56% 48%;background:radial-gradient(circle at 28% 30%,#e8d6fc 0 8%,transparent 9%),radial-gradient(circle at 66% 58%,#e8d6fc 0 7%,transparent 8%),radial-gradient(circle at 40% 75%,#e8d6fc 0 6%,transparent 7%),#7032a8;border:2px solid " + INK,
    gum = "border-radius:54% 46% 50% 50%;background:radial-gradient(circle at 30% 32%,#ffe2f0 0 11%,transparent 12%),#e8549c;border:2px solid " + INK;
  intro.id = "mopoff2-intro";
  intro.appendChild(el("div", "font-size:26px;margin-bottom:8px", escapeWords("wash-how")));
  row([dirt], "wash-dirt");
  row([soda, gum], "wash-sticky");
  row([dirt, soda, gum], "wash-early");
  intro.appendChild(el("div", "height:10px"));
  const startBtn = intro.appendChild(el("button", CSS.btn + ";width:100%;flex:none;background:#2f6fd8;color:#ffffff", escapeWords("wash-start")));
  startBtn.id = "mopoff2-start";
  startBtn.addEventListener("click", () => washBegin(S));
  const board = hud.appendChild(el("div", CSS.board + ";display:none"));
  board.id = "mopoff2-board";
  const lines = board.appendChild(el("div", "font-size:19px;line-height:25px")),
    scoreRow = board.appendChild(el("div", "display:flex;justify-content:center;align-items:baseline;gap:18px;margin:8px 0 2px;font-size:30px")),
    verdict = board.appendChild(el("div", "font-size:22px;line-height:28px;margin:2px 0 4px", "")),
    bosses = board.appendChild(el("div", "font-size:19px;line-height:25px", "")),
    nb = board.appendChild(el("div", "font-size:20px;color:#1c7c4d;height:24px;line-height:24px")),
    btnRow = board.appendChild(el("div", "display:flex;gap:10px;margin-top:6px")),
    again = btnRow.appendChild(el("button", CSS.btn + ";flex:1.7;font-size:15px;background:#2f6fd8;color:#ffffff", escapeWords("wash-again"))),
    goOn = btnRow.appendChild(el("button", CSS.btn + ";background:#ffffff;color:" + WASH_INK_V, escapeWords("wash-go-on")));
  again.id = "mopoff2-again";
  goOn.id = "mopoff2-goon";
  document.body.appendChild(hud);
  let last = null,
    down = false,
    shown = "",
    prev = performance.now();
  const art = () => {
    const e = eng();
    return { mops: (c, x, y, k, o) => e && e.drawMopsOn(c, x, y, k, o), robot: (c, x, y, k) => e && e.drawRobot(c, x, y, false, k) };
  };
  let view = null;
  const layout = () => {
    const w = window.innerWidth,
      h = window.innerHeight,
      L = washLayout(w, h),
      cx = L.x + L.fw / 2;
    Object.assign(clock.style, { left: cx - 60 + "px", width: "120px", top: "4px" });
    Object.assign(bar.style, { left: cx - 70 + "px", width: "140px", top: "70px" });
    const pw = Math.min(180, (L.fw - 24) / 2);
    Object.assign(pr.style, { left: L.x + 8 + "px", top: L.top - 38 + "px", width: pw + "px" });
    Object.assign(pm.style, { left: L.x + L.fw - 8 - pw + "px", top: L.top - 38 + "px", width: pw + "px" });
    Object.assign(intro.style, { left: L.x + 8 + "px", width: L.fw - 16 + "px", top: L.y + L.fh * 0.14 + "px", bottom: "auto" });
    Object.assign(board.style, { left: L.x + 8 + "px", width: L.fw - 16 + "px", top: "auto", bottom: Math.max(8, h - (L.y + L.fh)) + 10 + "px" });
    pr.style.fontSize = pm.style.fontSize = (pw < 150 ? 16 : 19) + "px";
  };
  layout();
  window.addEventListener("resize", layout);
  function reset() {
    washRestart(S);
    last = null;
    down = false;
    shown = "";
    board.style.display = "none";
    intro.style.display = "none";
  }
  again.addEventListener("click", () => S.phase === "over" && S.result && reset());
  goOn.addEventListener("click", () => S.phase === "over" && S.result && onGoOn && onGoOn());
  const sync = () => {
    const left = Math.max(0, WASH.time - S.t),
      n = String(Math.ceil(left)),
      red = left <= WASH.red && S.phase !== "ready";
    intro.style.display = S.phase === "intro" ? "block" : "none";
    clock.textContent !== n && (clock.textContent = n);
    clock.style.color = red ? "#ff4a3d" : "#ffffff";
    fill.style.width = (left / WASH.time) * 100 + "%";
    fill.style.background = red ? "#ff4a3d" : "#2bbf86";
    const a = `${escapeWords("score-robots")} ${washPct(S, 0)}%`,
      b = `${escapeWords("score-mops")} ${washPct(S, 1)}%`;
    pr.textContent !== a && (pr.textContent = a);
    pm.textContent !== b && (pm.textContent = b);
    // the end board, the instant the round ends (a clock at 0 never sits there alone)
    const R = S.result,
      key = S.phase === "over" && S.overAt >= WASH.over.board && R ? "over" + S.id : "";
    if (key !== shown) {
      shown = key;
      board.style.display = key ? "block" : "none";
      if (key) {
        lines.replaceChildren();
        const add = (t) => lines.appendChild(el("div", "", t));
        add(escapeWords("robot-time-w"));
        add(R.finished ? escapeWords("mops-time").replace("{n}", String(R.secs)) : escapeWords("mops-clean").replace("{n}", String(R.mops)));
        scoreRow.replaceChildren(el("span", "", `${escapeWords("wash-score")} ${R.score}`), el("span", "", `${escapeWords("wash-best")} ${R.best}`));
        // Brian 2026-12-07: under the score, above THE BOSSES ONLY COUNT FAST.
        verdict.textContent = escapeWords(R.win ? "wash-beat" : "wash-robots-won");
        bosses.textContent = escapeWords("robot-hq");
        nb.textContent = R.newBest ? escapeWords("wash-new-best") : "";
      }
    }
  };
  view = openFullScreen({
    label: "Mop-Off",
    draw(ctx, w, h, t) {
      if (!alive()) return void (view && view.close());
      if (!washBuf(S)) reset(); // (a copied state lost its pixels: a fresh washRound)
      if (own) {
        const now = performance.now();
        mopOff2Advance(S, (now - prev) / 1000);
        prev = now;
      }
      const out = drawWash(ctx, S, w, h, t, art());
      sync();
      window.__mopoff2Drew = out;
    },
    pointer(kind, x, y) {
      if (S.phase === "over" || S.phase === "intro") return;
      const w = window.innerWidth,
        h = window.innerHeight,
        f = washToField(view.size().w || w, view.size().h || h, x, y);
      if (kind === "down") down || ((down = true), (last = f), washSwipe(S, f.x, f.y, f.x, f.y, true)); // (a second finger is ignored)
      else if (kind === "move" && down && last) (washSwipe(S, last.x, last.y, f.x, f.y, false), (last = f));
      else if (kind === "up") ((down = false), (last = null), washLift(S));
    },
    restart: restart || reset,
  });
  // the page's HUD ends with the canvas, however it is closed (another full-screen view may take the screen)
  const canvasClose = view.close;
  view.close = function () {
    window.removeEventListener("resize", layout);
    hud.remove();
    return canvasClose.call(this);
  };
  const close = () => view.close();
  return { el: view.el, size: view.size, S, close, reset };
}

/**
 * The Continue screen's tile: opens the Mop-Off straight away to play again, outside the story (a fresh washRound, the
 * best from the device), and calls `onExit` when he taps GO ON. Returns the view's handle.
 */
export function startMopOffReplay({ onExit } = {}) {
  const S = newMopOff2();
  let on = true,
    v = null;
  v = openMopOff2({
    S,
    own: true,
    alive: () => on,
    onGoOn: () => {
      on = false;
      v && v.close();
      onExit && onExit();
    },
  });
  return v;
}

/** Clean fraction of a region of Mops's half (the escape's floor copy at GO ON). */
export const mopOff2Clean = (S, u0, v0, u1, v1) => washClean(S, u0, v0, u1, v1);
