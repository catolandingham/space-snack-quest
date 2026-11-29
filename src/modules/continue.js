/**
 * Continue (Brian 2026-11-28, his pick 3). The furthest Chapter 1 part is saved with ssqKey()
 * in localStorage. Chapter 1 on the title, when a save exists, shows Continue, Start over,
 * and a row of picture tiles for the parts reached. No other words. Tiles are the part's
 * room picture, drawn by the game's own locked-room drawing, with no characters.
 * Parts and the ones left out: continue-parts.js.
 */
import { continueWord } from "./continue-lines.js";
import { CONTINUE_PARTS, CONTINUE_LEFT_OUT, continuePartIndex, continuePartNow } from "./continue-parts.js";
import { VENT_ROOM } from "./escape-place.js";

const SAVE = "ch1-part";
const VENT = "vent";

const ventImg = typeof Image !== "undefined" ? Object.assign(new Image(), { src: VENT_ROOM.picture }) : null;
const roomShot = new Map();

function shot(engine, id) {
  let cv = roomShot.get(id);
  if (!cv) {
    cv = document.createElement("canvas");
    cv.width = 960;
    cv.height = 640;
    roomShot.set(id, cv);
  }
  const c = cv.getContext("2d");
  if (id === VENT) {
    if (ventImg && ventImg.complete && ventImg.naturalWidth) c.drawImage(ventImg, 0, 0, 960, 640);
    else ((c.fillStyle = "#e2e5ed"), c.fillRect(0, 0, 960, 640));
  } else if (engine && engine.drawLocked) engine.drawLocked(c, id);
  return cv;
}

// Sizes in game pixels (the canvas is 960 wide) so every target is at least 44 CSS px.
export function continueLayout(cssWidth, count, scroll) {
  const css = cssWidth > 0 ? cssWidth : 375;
  const scale = css / 960;
  const min = Math.ceil(44 / scale);
  const gap = Math.max(8, Math.ceil(6 / scale));
  const margin = 16;
  // On a wide screen the sound button sits on the picture's top-left (80-hud.js). Start below it.
  let onPicture = css >= 600;
  try {
    if (window.innerWidth > window.innerHeight) onPicture = true;
  } catch {
    /* no window */
  }
  let y = onPicture ? Math.ceil(52 / scale) : 20;
  let contH = Math.max(min + 16, Math.ceil(58 / scale));
  const overFont = Math.ceil(16 / scale);
  const overW = Math.min(960 - margin * 2 - 80, Math.max(min, Math.ceil(overFont * 7.2)));
  const cont = { x: margin, y, w: 960 - margin * 2, h: contH };
  y += contH + gap;
  const over = { x: margin, y, w: overW, h: min };
  y += min + gap;
  let rowY = y;
  if (rowY + min > 624) {
    cont.h = Math.max(min, cont.h - (rowY + min - 624));
    over.y = cont.y + cont.h + gap;
    rowY = over.y + min + gap;
  }
  const row = { x: margin, y: rowY, w: 960 - margin * 2, h: min };
  const step = min + gap;
  const total = Math.max(0, count * step - gap);
  const maxScroll = Math.max(0, total - row.w);
  const at = Math.max(0, Math.min(maxScroll, scroll || 0));
  const tiles = [];
  for (let i = 0; i < count; i++) {
    const x = row.x + i * step - at;
    const shown = Math.min(x + min, row.x + row.w) - Math.max(x, row.x);
    tiles.push({ i, x, y: row.y, w: min, h: min, full: shown >= min - 1 });
  }
  return { min, gap, step, cont, over, row, tiles, maxScroll, scroll: at, contFont: Math.ceil(22 / scale), overFont };
}

function hit(box, x, y) {
  return !!box && x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;
}

export function createCh1Continue(bridge) {
  const eng = () => bridge.engine();
  let menu = false;
  let scroll = 0;
  let drag = null;
  let words = [];

  function key() {
    const e = eng();
    return e && e.ssqKey ? e.ssqKey(SAVE) : "";
  }
  function read() {
    try {
      const k = key();
      if (!k) return "";
      const id = localStorage.getItem(k) || "";
      return continuePartIndex(id) >= 0 ? id : "";
    } catch {
      return "";
    }
  }
  function write(id) {
    try {
      const k = key();
      if (k && continuePartIndex(id) >= 0) localStorage.setItem(k, id);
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
  function cssWidth() {
    const c = typeof document !== "undefined" ? document.querySelector("canvas") : null;
    return c && c.clientWidth ? c.clientWidth : 375;
  }
  function reached() {
    const i = continuePartIndex(read());
    return i < 0 ? [] : CONTINUE_PARTS.slice(0, i + 1);
  }
  function layout() {
    return continueLayout(cssWidth(), reached().length, scroll);
  }
  function fresh() {
    const e = eng();
    e.startChapter();
    e.resetRun();
    e.resetChapter();
  }
  function begin(id) {
    const part = CONTINUE_PARTS[continuePartIndex(id)];
    const e = eng();
    if (!e || !part) return;
    menu = false;
    drag = null;
    if (part.kind === "morning") {
      e.startChapter();
      return;
    }
    fresh();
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
    menu = false;
    drag = null;
    scroll = 0;
    eng().startChapter();
  }
  function tileAt(x, y) {
    const L = layout();
    if (!hit(L.row, x, y)) return null;
    const parts = reached();
    for (const t of L.tiles) {
      if (!t.full || !hit(t, x, y)) continue;
      return parts[t.i] || null;
    }
    return null;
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
      menu = true;
      scroll = 0;
      drag = null;
      return true;
    },
    /** Show the screen again (the save is already there). */
    open() {
      if (!read()) return false;
      menu = true;
      return true;
    },
    /** True while the Continue screen is up. */
    showing() {
      return menu;
    },
    /** Bring a tile fully into the row. */
    scrollTo(id) {
      const parts = reached();
      const i = parts.findIndex((p) => p.id === id);
      if (i < 0) return;
      const L = continueLayout(cssWidth(), parts.length, 0);
      scroll = Math.min(L.maxScroll, i * L.step);
    },
    /** Game-pixel box of a reached tile, after scrollTo. */
    box(id) {
      const parts = reached();
      const i = parts.findIndex((p) => p.id === id);
      if (i < 0) return null;
      const t = layout().tiles[i];
      return t ? { x: t.x, y: t.y, w: t.w, h: t.h, cx: t.x + t.w / 2, cy: t.y + t.h / 2, full: t.full } : null;
    },
    layout,
    /** The words drawn last frame (tests). */
    words() {
      return words.slice();
    },
    begin,
    /** A tap on the title, in game pixels. True when this screen took it. */
    tap(x, y) {
      if (!menu) return false;
      const L = layout();
      if (hit(L.cont, x, y)) {
        begin(read());
        return true;
      }
      if (hit(L.over, x, y)) {
        startOver();
        return true;
      }
      const tile = tileAt(x, y);
      drag = { x, y, scroll, moved: false, id: tile ? tile.id : "" };
      return true;
    },
    /** A move or a lift on the picture. True when this screen took it. */
    pointer(kind, x, y) {
      if (!menu || !drag) return menu;
      if (kind === "move") {
        const dx = x - drag.x;
        if (Math.abs(dx) > 20) drag.moved = true;
        const L = continueLayout(cssWidth(), reached().length, 0);
        scroll = Math.max(0, Math.min(L.maxScroll, drag.scroll - dx));
        return true;
      }
      const id = drag.id;
      const moved = drag.moved;
      drag = null;
      if (kind === "up" && !moved && id) begin(id);
      return true;
    },
    /** Cover the title. Pictures only, plus the two approved words. */
    draw(ctx) {
      if (!menu || !ctx) return;
      const e = eng();
      const parts = reached();
      const L = layout();
      words = [];
      ctx.save();
      ctx.fillStyle = "#eef3fb";
      ctx.fillRect(0, 0, 960, 640);
      button(ctx, L.cont, continueWord("continue"), L.contFont, words);
      button(ctx, L.over, continueWord("startOver"), L.overFont, words);
      ctx.beginPath();
      ctx.rect(L.row.x, L.row.y, L.row.w, L.row.h);
      ctx.clip();
      for (const t of L.tiles) {
        if (t.x + t.w < L.row.x || t.x > L.row.x + L.row.w) continue;
        const part = parts[t.i];
        if (!part) continue;
        const pic = shot(e, part.picture);
        // The middle of the room picture, not a squash of the wide frame.
        ctx.drawImage(pic, 160, 0, 640, 640, t.x, t.y, t.w, t.h);
      }
      ctx.restore();
    },
  };
}

function button(ctx, box, label, font, words) {
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#1e2430";
  ctx.stroke();
  ctx.font = "800 " + font + "px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#1e2430";
  ctx.fillText(label, box.x + box.w / 2, box.y + box.h / 2);
  words.push(label);
}
