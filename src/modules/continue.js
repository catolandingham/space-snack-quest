/**
 * Continue (Brian 2026-11-28, his pick 3). The furthest Chapter 1 part is saved with ssqKey()
 * in localStorage. Chapter 1 on the title, when a save exists, shows Continue, Start over,
 * and one picture tile per part already reached. A tile is that part's locked room,
 * the whole picture scaled down and letterboxed, and a tap starts the part's first checkpoint.
 * Tiles wrap about four across and fill the space under the buttons. Numbers only, besides
 * the two approved words. The Continue button still shows the room where that part starts.
 * Parts: continue-parts.js.
 */
import { continueWord } from "./continue-lines.js";
import { CONTINUE_PARTS, CONTINUE_LEFT_OUT, continuePartIndex, continuePartNow } from "./continue-parts.js";
import { VENT_ROOM } from "./escape-place.js";
import { keepEggs, putEggs } from "./egg-found.js";

const SAVE = "ch1-part";
const VENT = "vent";
const COLS = 4;

const ventImg = typeof Image !== "undefined" ? Object.assign(new Image(), { src: VENT_ROOM.picture }) : null;
const roomShot = new Map();
const tileImg = new Map();

function lockedTile(src) {
  if (!src || typeof Image === "undefined") return null;
  let img = tileImg.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    tileImg.set(src, img);
  }
  return img;
}

// The locked file, whole, scaled down to fit. Bars fill the rest of the tile. Nothing is added to the picture.
function letterbox(ctx, src, x, y, w, h) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, w, h);
  const img = lockedTile(src);
  if (!img || !img.complete || !img.naturalWidth) return;
  const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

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

function drawRoom(ctx, engine, id, x, y, w, h) {
  const pic = shot(engine, id);
  // Cover the box with the room picture, cropped, not stretched.
  const scale = Math.max(w / 960, h / 640);
  const dw = 960 * scale;
  const dh = 640 * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(pic, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

// Sizes in game pixels (the canvas is 960 wide) so every target is at least 44 CSS px.
// About four tiles across, wrapping into rows that fill the space under the buttons.
// If the rows would be shorter than 44 CSS px, the tiles stay at 44 and the rows scroll down.
export function continueLayout(cssWidth, count, scroll) {
  const css = cssWidth > 0 ? cssWidth : 375;
  const scale = css / 960;
  const min = Math.ceil(44 / scale);
  const gap = Math.max(8, Math.ceil(8 / scale));
  const margin = 16;
  // On a wide screen the sound button sits on the picture's top-left (80-hud.js). Start below it.
  let onPicture = css >= 600;
  try {
    if (window.innerWidth > window.innerHeight) onPicture = true;
  } catch {
    /* no window */
  }
  let y = onPicture ? Math.ceil(52 / scale) : 20;
  const contH = Math.max(min + 8, Math.ceil(56 / scale));
  const overFont = Math.ceil(16 / scale);
  const overW = Math.min(960 - margin * 2 - 80, Math.max(min, Math.ceil(overFont * 7.2)));
  const cont = { x: margin, y, w: 960 - margin * 2, h: contH };
  y += contH + gap;
  const over = { x: margin, y, w: overW, h: min };
  y += min + gap;
  const area = { x: margin, y, w: 960 - margin * 2, h: Math.max(min, 640 - margin - y) };
  const n = Math.max(0, count);
  const cols = Math.min(COLS, Math.max(1, n));
  const rows = n ? Math.ceil(n / cols) : 0;
  const cellW = cols ? (area.w - gap * (cols - 1)) / cols : area.w;
  const cellH = rows ? (area.h - gap * (rows - 1)) / rows : area.h;
  // Scale the tiles down until the rows fit. Never below 44 CSS px.
  let tileW = cellW;
  let tileH = cellH;
  let vScroll = false;
  if (n && (tileH < min || tileW < min)) {
    tileW = Math.max(min, cellW);
    tileH = min;
    const stack = rows * tileH + gap * Math.max(0, rows - 1);
    vScroll = stack > area.h + 0.5;
  }
  const stack = rows ? rows * tileH + gap * Math.max(0, rows - 1) : 0;
  const maxScroll = vScroll ? Math.max(0, stack - area.h) : 0;
  const at = Math.max(0, Math.min(maxScroll, scroll || 0));
  const tiles = [];
  for (let i = 0; i < n; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = area.x + col * (tileW + gap);
    const ty = area.y + row * (tileH + gap) - at;
    const full = ty >= area.y - 0.5 && ty + tileH <= area.y + area.h + 0.5;
    tiles.push({ i, n: i + 1, x, y: ty, w: tileW, h: tileH, full });
  }
  return {
    min,
    gap,
    scale,
    cont,
    over,
    area,
    tiles,
    cols,
    rows,
    tileW,
    tileH,
    vScroll,
    hScroll: false,
    maxScroll,
    scroll: at,
    contFont: Math.ceil(22 / scale),
    overFont,
    numFont: Math.ceil(14 / scale),
  };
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
  let numbers = [];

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
    // Eggs found earlier in this playthrough stay found (the chapter reset would forget them).
    const kept = keepEggs();
    fresh();
    putEggs(kept);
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
    if (!hit(L.area, x, y)) return null;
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
    /** Bring a tile fully into the area (only needed when the rows scroll). */
    scrollTo(id) {
      const parts = reached();
      const i = parts.findIndex((p) => p.id === id);
      if (i < 0) return;
      const L = continueLayout(cssWidth(), parts.length, 0);
      const row = Math.floor(i / L.cols);
      scroll = Math.max(0, Math.min(L.maxScroll, row * (L.tileH + L.gap)));
    },
    /** Game-pixel box of a reached tile. */
    box(id) {
      const parts = reached();
      const i = parts.findIndex((p) => p.id === id);
      if (i < 0) return null;
      const t = layout().tiles[i];
      return t ? { x: t.x, y: t.y, w: t.w, h: t.h, cx: t.x + t.w / 2, cy: t.y + t.h / 2, full: t.full, n: t.n } : null;
    },
    layout,
    /** The words drawn last frame (the two approved words only). */
    words() {
      return words.slice();
    },
    /** The tile numbers drawn last frame, in play order. */
    numbers() {
      return numbers.slice();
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
      if (!L.vScroll) {
        if (tile) begin(tile.id);
        return true;
      }
      drag = { x, y, scroll, moved: false, id: tile ? tile.id : "" };
      return true;
    },
    /** A move or a lift. Vertical scroll only, and only when the rows do not fit. */
    pointer(kind, x, y) {
      if (!menu || !drag) return menu;
      if (kind === "move") {
        const dy = y - drag.y;
        if (Math.abs(dy) > 20) drag.moved = true;
        const full = continueLayout(cssWidth(), reached().length, 0);
        scroll = Math.max(0, Math.min(full.maxScroll, drag.scroll - dy));
        return true;
      }
      const id = drag.id;
      const moved = drag.moved;
      drag = null;
      if (kind === "up" && !moved && id) begin(id);
      return true;
    },
    /** Cover the title. The room pictures, the two words, and the tile numbers. */
    draw(ctx) {
      if (!menu || !ctx) return;
      const e = eng();
      const parts = reached();
      const L = layout();
      const saved = parts[parts.length - 1];
      words = [];
      numbers = [];
      ctx.save();
      ctx.fillStyle = "#eef3fb";
      ctx.fillRect(0, 0, 960, 640);
      continueButton(ctx, e, L.cont, saved && saved.picture, L.contFont, words);
      button(ctx, L.over, continueWord("startOver"), L.overFont, words);
      ctx.beginPath();
      ctx.rect(L.area.x, L.area.y, L.area.w, L.area.h);
      ctx.clip();
      for (const t of L.tiles) {
        const part = parts[t.i];
        if (!part) continue;
        if (t.y + t.h < L.area.y || t.y > L.area.y + L.area.h) continue;
        letterbox(ctx, part.tile, t.x, t.y, t.w, t.h);
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#1e2430";
        ctx.strokeRect(t.x + 1.5, t.y + 1.5, t.w - 3, t.h - 3);
        drawNumber(ctx, t, L.numFont, numbers);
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

// The saved room on the left of the button, the word on the white beside it.
function continueButton(ctx, engine, box, picture, font, words) {
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  const inset = Math.max(6, Math.round(box.h * 0.1));
  const side = box.h - inset * 2;
  if (picture && side > 8) drawRoom(ctx, engine, picture, box.x + inset, box.y + inset, side, side);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#1e2430";
  ctx.strokeRect(box.x + 1.5, box.y + 1.5, box.w - 3, box.h - 3);
  const label = continueWord("continue");
  const textX = box.x + inset + (picture ? side + inset : 0);
  const textW = box.w - (textX - box.x) - inset;
  ctx.font = "800 " + font + "px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#1e2430";
  ctx.fillText(label, textX + textW / 2, box.y + box.h / 2);
  words.push(label);
}

function drawNumber(ctx, tile, font, numbers) {
  const label = String(tile.n);
  ctx.font = "800 " + font + "px system-ui, -apple-system, sans-serif";
  const tw = ctx.measureText(label).width;
  const pad = Math.max(4, Math.round(font * 0.35));
  const bw = tw + pad * 2;
  const bh = font + pad;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(tile.x, tile.y, bw, bh);
  ctx.fillStyle = "#1e2430";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(label, tile.x + pad, tile.y + pad / 2);
  numbers.push(label);
}
