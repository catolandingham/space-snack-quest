/**
 * Continue (Brian 2026-11-28, his pick 3; redesigned 2026-11-29, his pick A). The furthest Chapter 1 part is saved
 * with ssqKey() in localStorage. Chapter 1 on the title, when a save exists, shows this screen, as page text over the
 * title: "Continue: <where you are>" (a big button), one big tile per part already reached, two across, each
 * named and showing a still of that part from the game itself (docs/continue-tiles/, made by
 * tools/continue-tiles.mjs, never drawn), and a small "Start over" at the bottom that asks before it clears.
 * The joystick and the big button are hidden on this screen (menu-screen.js). Parts: continue-parts.js.
 */
import { mopOffClearBest } from "./mopoff2.js";
import { continueWord, continueName, continueWhere, continueLabel, continueAsk } from "./continue-lines.js";
import { CONTINUE_PARTS, CONTINUE_LEFT_OUT, continuePartIndex, continuePartNow } from "./continue-parts.js";
import { keepEggs, putEggs, clearFinishes } from "./egg-found.js";
import { keepScore, putScore, clearScore, holdPlaythrough } from "./scoreboard.js";
import { menuScreen } from "./menu-screen.js";

const SAVE = "ch1-part";
export function createCh1Continue(bridge) {
  const eng = () => bridge.engine();
  let menu = false;
  let asking = false;
  let root = null;

  function key() {
    const e = eng();
    return e && e.ssqKey ? e.ssqKey(SAVE) : "";
  }
  function read() {
    try {
      const k = key();
      if (!k) return "";
      const id = localStorage.getItem(k) || "";
      const i = continuePartIndex(id);
      return i >= 0 ? CONTINUE_PARTS[i].id : "";
    } catch {
      return "";
    }
  }
  function write(id) {
    try {
      const k = key();
      if (k && continuePartIndex(id) >= 0) localStorage.setItem(k, CONTINUE_PARTS[continuePartIndex(id)].id);
    } catch {
      /* a blocked store still lets the chapter start */
    }
  }
  function clear() {
    try {
      const k = key();
      if (k) localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  }
  function where() {
    const e = eng();
    return e ? continuePartNow(e.get, e.room()) : "";
  }
  function note() {
    const id = where();
    const i = continuePartIndex(id);
    if (i > continuePartIndex(read())) write(id);
  }
  function reached() {
    const i = continuePartIndex(read());
    return i < 0 ? [] : CONTINUE_PARTS.slice(0, i + 1);
  }
  function fresh() {
    const e = eng();
    e.startChapter();
    e.resetRun();
    e.resetChapter();
  }
  // A later part is the same playthrough: its points and its finish are kept (scoreboard.js chapterScoreStart); only the first
  // part (the morning) is a new one.
  function begin(id) {
    const part = CONTINUE_PARTS[continuePartIndex(id)];
    holdPlaythrough(!!part && part.kind !== "morning");
    try {
      beginPart(id);
    } finally {
      holdPlaythrough(false);
    }
  }
  function beginPart(id) {
    const part = CONTINUE_PARTS[continuePartIndex(id)];
    const e = eng();
    if (!e || !part) return;
    show(false);
    if (part.kind === "morning") {
      e.startChapter();
      return;
    }
    // Eggs found earlier in this playthrough stay found (the chapter reset would forget them).
    const kept = keepEggs();
    const score = keepScore();
    fresh();
    putEggs(kept);
    putScore(score);
    if (part.kind === "party") {
      e.set("moPose", "hidden");
      bridge.beat("ch1-party").jump(part.step);
      return;
    }
    if (part.kind === "home" && part.step === "night") {
      e.day2Begin(false);
      return;
    }
    e.day2Begin(true);
    e.resetRun();
    if (part.kind === "home") {
      bridge.beat("ch1-home-morning").jump(part.step);
      return;
    }
    e.set("ch1HomeMorning", { step: "done", gift: "box", boxOut: false, door: false, bag: "taken", heart: -1 });
    const beat = bridge.beat({ lunch: "ch1-lunch", bay: "ch1-bay", evening: "ch1-evening", escape: "ch1-escape", pickup: "ch1-pickup" }[part.kind]);
    if (part.kind === "lunch" && part.step === "open") beat.start();
    else beat.jump(part.step);
  }
  function startOver() {
    clear();
    clearFinishes(); // the Secrets list's bigger hints start from the first finish again
    clearScore(); // and the chapter's saved points start over
    mopOffClearBest(); // (a fresh start forgets his Mop-Off best; ↺ and a replay keep it)
    show(false);
    eng().startChapter();
  }

  // ---- the page-text screen ----
  const mk = (tag, css, text) => {
    const n = document.createElement(tag);
    if (css) n.style.cssText = css;
    if (text != null) n.textContent = text;
    return n;
  };
  const INK = "#1e2430";
  function show(on) {
    menu = on;
    if (!on) asking = false;
    paint();
  }
  function paint() {
    if (typeof document === "undefined") return;
    menuScreen("continue", menu);
    if (!menu) {
      if (root) root.style.display = "none";
      return;
    }
    if (!root || !root.isConnected) {
      root = mk("div", "position:fixed;z-index:9;overflow-y:auto;box-sizing:border-box;background:#eef3fb;-webkit-overflow-scrolling:touch;font-family:system-ui,-apple-system,sans-serif;color:" + INK + ";");
      root.id = "ss-continue";
      root.setAttribute("data-continue", "1");
      document.body.appendChild(root);
    }
    root.style.display = "block";
    root.textContent = "";
    const parts = reached();
    const saved = parts[parts.length - 1];
    const G = 16;
    const box = mk("div", "padding:" + G + "px;display:flex;flex-direction:column;gap:" + G + "px;max-width:960px;margin:0 auto;");
    const cont = mk("button", "display:flex;align-items:center;gap:12px;min-height:72px;padding:10px 14px;background:#fff;border:3px solid " + INK + ";border-radius:16px;font-weight:800;font-size:22px;line-height:1.2;font-family:inherit;color:" + INK + ";text-align:left;cursor:pointer;");
    cont.id = "ss-continue-go";
    cont.type = "button";
    if (saved) cont.append(thumb(saved, "width:84px;height:56px;border-radius:8px;flex:0 0 auto;"));
    cont.append(mk("span", "flex:1 1 auto;", saved ? continueLabel(saved.id) : continueWord("continue")));
    cont.addEventListener("click", () => begin(read()));
    box.append(cont);
    const grid = mk("div", "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:" + G + "px;");
    grid.id = "ss-continue-tiles";
    parts.forEach((part, i) => {
      const t = mk("button", "display:flex;flex-direction:column;gap:8px;padding:0 0 10px;background:#fff;border:3px solid " + INK + ";border-radius:16px;overflow:hidden;cursor:pointer;font-family:inherit;color:" + INK + ";text-align:left;");
      t.type = "button";
      t.setAttribute("data-part", part.id);
      t.append(thumb(part, "width:100%;aspect-ratio:3/2;display:block;"));
      t.append(mk("span", "padding:0 10px;font-size:17px;font-weight:800;line-height:1.25;", i + 1 + " \u00b7 " + continueName(part.id)));
      t.addEventListener("click", () => begin(part.id));
      grid.append(t);
    });
    box.append(grid);
    const foot = mk("div", "display:flex;flex-direction:column;align-items:center;gap:10px;padding:8px 0 24px;");
    if (!asking) {
      const so = mk("button", "min-height:44px;min-width:44px;padding:8px 18px;background:#fff;border:2px solid " + INK + ";border-radius:14px;font-weight:700;font-size:16px;line-height:1.2;font-family:inherit;color:" + INK + ";cursor:pointer;", continueWord("startOver"));
      so.id = "ss-continue-over";
      so.type = "button";
      so.addEventListener("click", () => {
        asking = true;
        paint();
      });
      foot.append(so);
    } else {
      foot.append(mk("div", "font-size:16px;font-weight:700;text-align:center;", continueAsk("ask")));
      const row = mk("div", "display:flex;gap:12px;flex-wrap:wrap;justify-content:center;");
      const yes = mk("button", "min-height:44px;padding:8px 18px;background:#fff;border:2px solid " + INK + ";border-radius:14px;font-weight:800;font-size:16px;line-height:1.2;font-family:inherit;color:" + INK + ";cursor:pointer;", continueAsk("yes"));
      yes.id = "ss-continue-over-yes";
      yes.type = "button";
      yes.addEventListener("click", () => startOver());
      const no = mk("button", "min-height:44px;padding:8px 18px;background:#2bc48a;border:2px solid " + INK + ";border-radius:14px;font-weight:800;font-size:16px;line-height:1.2;font-family:inherit;color:#fff;cursor:pointer;", continueAsk("no"));
      no.id = "ss-continue-over-no";
      no.type = "button";
      no.addEventListener("click", () => {
        asking = false;
        paint();
      });
      row.append(yes, no);
      foot.append(row);
    }
    box.append(foot);
    root.append(box);
    place();
  }
  function thumb(part, css) {
    const img = mk("img", css + "object-fit:cover;background:#dfe6f2;");
    img.src = "docs/continue-tiles/" + part.id + ".png";
    img.alt = "";
    img.draggable = false;
    return img;
  }
  /** The screen covers the title: the whole phone width under the top bar, or the picture's box on a wide screen. */
  function place() {
    if (!root || !menu) return;
    const cv = document.querySelector("canvas");
    const r = cv ? cv.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth };
    const wide = window.innerWidth >= 600;
    root.style.left = (wide ? r.left : 0) + "px";
    root.style.width = (wide ? r.width : window.innerWidth) + "px";
    root.style.top = Math.max(0, r.top) + "px";
    root.style.bottom = "0px";
    root.style.paddingTop = wide ? "52px" : "0px";
  }
  /** Game-pixel box of a DOM element (for the old game-pixel taps and the tests). */
  function gameBox(elx) {
    const cv = document.querySelector("canvas");
    if (!elx || !cv) return null;
    const cr = cv.getBoundingClientRect();
    const er = elx.getBoundingClientRect();
    const k = 960 / cr.width;
    const x = (er.left - cr.left) * k, y = (er.top - cr.top) * k, w = er.width * k, h = er.height * k;
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2, css: { w: er.width, h: er.height } };
  }

  return {
    parts: CONTINUE_PARTS,
    leftOut: CONTINUE_LEFT_OUT,
    /** While Chapter 1 is playing: remember a further part than the one saved. */
    note,
    /** The part on screen now, or "". */
    where,
    /** The saved part id, or "". */
    saved: read,
    /** Chapter 1 was chosen. True when the Continue screen is up instead of starting. */
    chapter() {
      if (menu) return true;
      if (!read()) return false;
      show(true);
      return true;
    },
    /** Show the screen again (the save is already there). */
    open() {
      if (!read()) return false;
      show(true);
      return true;
    },
    /** True while the Continue screen is up. */
    showing() {
      return menu;
    },
    /** Bring a tile into view. */
    scrollTo(id) {
      const t = root && root.querySelector('[data-part="' + id + '"]');
      t && t.scrollIntoView && t.scrollIntoView({ block: "center" });
    },
    /** Game-pixel box of a reached tile (null when it is not on the screen). */
    box(id) {
      const t = root && menu && root.querySelector('[data-part="' + id + '"]');
      return t ? gameBox(t) : null;
    },
    /** Game-pixel boxes of the big button and Start over (tests). */
    buttons() {
      const q = (id) => (root && menu && root.querySelector("#" + id)) || null;
      return { cont: gameBox(q("ss-continue-go")), over: gameBox(q("ss-continue-over")) };
    },
    /** The words on the screen now (the big button, the tile names, Start over, the question), in reading order. */
    words() {
      return root && menu ? [...root.querySelectorAll("button")].map((b) => b.innerText.replace(/\s+/g, " ").trim()) : [];
    },
    /** The tile numbers on the screen, in play order. */
    numbers() {
      return root && menu ? [...root.querySelectorAll("[data-part]")].map((b, i) => String(i + 1)) : [];
    },
    begin,
    /** A tap on the title, in game pixels (the page's own buttons take real taps). True while this screen is up. */
    tap(x, y) {
      if (!menu) return false;
      const els = root ? [...root.querySelectorAll("button")] : [];
      for (const b of els) {
        const g = gameBox(b);
        if (g && x >= g.x && x < g.x + g.w && y >= g.y && y < g.y + g.h) {
          b.click();
          break;
        }
      }
      return true;
    },
    /** The screen is page text: its own scroll takes moves. True while it is up, so the game ignores them. */
    pointer() {
      return menu;
    },
    /** Called each frame the title is drawn: cover the title picture and keep the page screen in place. */
    draw(ctx) {
      if (!menu || !ctx) return;
      ctx.save();
      ctx.fillStyle = "#eef3fb";
      ctx.fillRect(0, 0, 960, 640);
      ctx.restore();
      place();
    },
  };
}
