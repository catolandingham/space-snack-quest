/**
 * The Ranger Pip secret's drawings (egg-pip.js): the toy box in Squatch's home room, and the cutaway when a double tap opens it.
 *
 * Brian, 2026-12-08: "Okay, let's move forward with build if we can - cutaway like others once triggered." and "It shoudl be a space
 * ranger." Pip is Brian's own picture (docs/approved-art/ranger-pip/ranger-pip-wave.png, from his pip-b.png: the yellow sparkle
 * erased, the white round him made clear). He picked where Pip is found the same day: "Toy box in Squatch's room".
 *
 * The locked home picture has no toy box, so one is drawn on top of it (the locked picture is not changed), the way the tape
 * recorder is drawn on Mops's desk: a small red toy box with its lid shut, under the desk (Brian 2026-12-08: "let's mvove the box
 * ndeneath the desk").
 * It is a PLACEHOLDER look in the game's style (dark outline, flat colours) until Brian approves it. No words on it, no yellow.
 *
 * The cutaway is ONE picture from first frame to last (as the crate's zoom, Brian 2026-11-30 "super glitchy and overlapping"):
 * the same toy box close up with its lid open, Pip rising out of it and waving (a short wordless look, EGG_PIP_LOOK), and Squatch
 * (the game's own close-up drawing) on the left. Then Squatch's line is said over the same picture and waits for NEXT.
 */
import { drawSquatchArt } from "./squatch-art.js";

/** Brian's picture of Pip waving, prepared as the README beside it says. Do not recolor it. */
export const PIP_SRC = "docs/approved-art/ranger-pip/ranger-pip-wave.png";
export const PIP_SHA256 = "72c8e50876cc300ec7a8f1626e0f3c5f5385fe70401e85507dc8a62027aa8f1e";
export const PIP_IMAGE = Object.freeze({ w: 319, h: 360 });
const pipImg = typeof Image !== "undefined" ? Object.assign(new Image(), { src: PIP_SRC }) : null;

/** True once Brian's picture can be drawn. */
export function pipImageReady() {
  return !!(pipImg && pipImg.complete && pipImg.naturalWidth);
}

export const EGG_PIP_ID = "eggpip";
/** Seconds of the wordless look (Pip rises out of the box and waves) before Squatch's line (Brian 30a: 2 to 4). */
export const EGG_PIP_LOOK = 2.2;
/** Seconds Pip takes to rise out of the box (inside the look). */
const PIP_RISE = 0.9;

const PIP_INK = "#1e2430";
const BOX = "#d65a4a",
  BOX_DARK = "#a8402f",
  BOX_LIGHT = "#e98272",
  BOX_INSIDE = "#5c2b24",
  PIP_WALL = "#f4f1ea",
  PIP_FLOOR = "#ebe6da";

/**
 * The toy box in the home room (game pixels, 960 x 640): its drawn edges, outline included. Brian, 2026-12-08 on PR #210: "let's
 * mvove the box ndeneath the desk". It sits in the gap under the locked picture's desk, between its two legs (picture x 549 to 553
 * and 669 to 673, game x 412 to 415 and 502 to 505) and clear of both, its bottom on the line the legs stand on (picture y 447, game
 * 345), its lid below the desk top (game 291). It covers the small grey bowl the picture has under the desk. Behind it is only the
 * wall: people's feet never come further back than the home floor's back row (room-floor.js: 372), so they are always in front of it.
 * The double tap counts only inside this box (no finger margin, the Easter egg rule). It lies inside the desk's LOOK box
 * (home-alone.js HOME_THINGS.desk), and the secrets are asked first (bridge.js thingTap): a tap on the toy box is the toy box's.
 */
export const TOY_BOX = Object.freeze({ x0: 421, y0: 308, x1: 496, y1: 345 });

/** The shut toy box on `ctx`, filling `b` (x0, y0, x1, y1). A lid strip on top, a lighter band across the front, two dark feet. */
export function drawToyBox(ctx, b = TOY_BOX, wob = 0) {
  const w = b.x1 - b.x0,
    h = b.y1 - b.y0,
    lid = h * 0.26,
    line = Math.max(2, w / 34);
  ctx.save();
  if (wob) {
    // a single tap: the lid gives a small rattle (the double-tap rule's reaction, egg-run.js)
    ctx.translate((b.x0 + b.x1) / 2, b.y1);
    ctx.rotate(wob * 0.05);
    ctx.translate(-(b.x0 + b.x1) / 2, -b.y1);
  }
  ctx.lineJoin = "round";
  ctx.strokeStyle = PIP_INK;
  ctx.lineWidth = line;
  // the body
  ctx.fillStyle = BOX;
  ctx.beginPath();
  ctx.roundRect(b.x0 + line / 2, b.y0 + lid, w - line, h - lid - line / 2, line);
  ctx.fill();
  ctx.stroke();
  // a lighter band across the front
  ctx.fillStyle = BOX_LIGHT;
  ctx.fillRect(b.x0 + line, b.y0 + lid + (h - lid) * 0.38, w - line * 2, (h - lid) * 0.2);
  // the lid, a little wider than the box
  ctx.fillStyle = BOX_DARK;
  ctx.beginPath();
  ctx.roundRect(b.x0 - line * 0.2 + line / 2, b.y0 + line / 2, w + line * 0.4 - line, lid, line);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  return { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 };
}

// ---------- the cutaway ----------
// Squatch on the left at the potato zoom's close-up size (egg-potato-art.js: scale 5.5), the open toy box on the right, its front
// running off the bottom of the picture, Pip standing up out of it. Pip is a toy: what shows of him above the box is well under
// Squatch's height.
export const EGG_PIP_SCALE = 5.5;
const PIP_SQ_AT = Object.freeze({ x: 250, y: 600, scale: EGG_PIP_SCALE });
const PIP_BIG_BOX = Object.freeze({ x0: 540, x1: 860, rim: 420, front: 446 });
/** Pip's size in the cutaway: his picture times this. */
const PIP_K = 0.75;
/** Where Pip's picture sits once he is up (game pixels): its box. The bottom of the picture is hidden behind the box's front. */
export const PIP_AT = Object.freeze({
  x0: Math.round((PIP_BIG_BOX.x0 + PIP_BIG_BOX.x1) / 2 - (PIP_IMAGE.w * PIP_K) / 2),
  y0: 196,
  x1: Math.round((PIP_BIG_BOX.x0 + PIP_BIG_BOX.x1) / 2 + (PIP_IMAGE.w * PIP_K) / 2),
  y1: Math.round(196 + PIP_IMAGE.h * PIP_K),
});
/** The speakers' heads in the picture (as egg-crate-art.js EGG_CRATE_HEADS), for the line's bubble (bridge addOverPlace). */
export const EGG_PIP_HEADS = Object.freeze({
  sq: Object.freeze({ x0: PIP_SQ_AT.x - 20 * PIP_SQ_AT.scale, y0: PIP_SQ_AT.y - 78 * PIP_SQ_AT.scale, x1: PIP_SQ_AT.x + 20 * PIP_SQ_AT.scale, y1: PIP_SQ_AT.y - 42 * PIP_SQ_AT.scale }),
});
/** What the line's bubble keeps off: Pip. */
export const EGG_PIP_CLEAR = Object.freeze([PIP_AT]);

function pipBackdrop(ctx) {
  ctx.fillStyle = PIP_WALL;
  ctx.fillRect(0, 0, 960, 640);
  ctx.fillStyle = PIP_FLOOR;
  ctx.fillRect(0, 430, 960, 210);
  ctx.strokeStyle = "rgba(30,36,48,.18)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(960, 430);
  ctx.stroke();
}

/** The open box's back half: the lid standing up behind it and the dark inside. */
function pipBoxBack(ctx) {
  const b = PIP_BIG_BOX;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.strokeStyle = PIP_INK;
  ctx.lineWidth = 6;
  // the lid, open and leaning back against the wall
  ctx.fillStyle = BOX_DARK;
  ctx.beginPath();
  ctx.moveTo(b.x0 + 10, b.rim);
  ctx.lineTo(b.x0 + 28, b.rim - 74);
  ctx.lineTo(b.x1 - 28, b.rim - 74);
  ctx.lineTo(b.x1 - 10, b.rim);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // the dark inside, seen over the front edge
  ctx.fillStyle = BOX_INSIDE;
  ctx.beginPath();
  ctx.roundRect(b.x0, b.rim, b.x1 - b.x0, b.front - b.rim + 20, 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** The open box's front, over Pip's lower half. */
function pipBoxFront(ctx) {
  const b = PIP_BIG_BOX;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.strokeStyle = PIP_INK;
  ctx.lineWidth = 6;
  ctx.fillStyle = BOX;
  ctx.beginPath();
  ctx.roundRect(b.x0, b.front, b.x1 - b.x0, 640 - b.front + 20, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = BOX_LIGHT;
  ctx.fillRect(b.x0 + 6, b.front + 56, b.x1 - b.x0 - 12, 30);
  ctx.restore();
}

const pipEase = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);

let lastPip = null;
/** Tests: where Pip was last drawn in the cutaway (his picture's box), or null. */
export function pipDrawnAt() {
  return lastPip;
}

/** The one picture at `t` seconds: Pip rises out of the box over PIP_RISE seconds, then rocks a little as he waves; still from EGG_PIP_LOOK. */
function pipPicture(ctx, t) {
  const tt = Math.max(0, t || 0);
  pipBackdrop(ctx);
  pipBoxBack(ctx);
  const up = pipEase(tt / PIP_RISE),
    dy = (1 - up) * 260,
    // a small rock from side to side while he waves, ending upright at the end of the look
    rock = tt > PIP_RISE && tt < EGG_PIP_LOOK ? Math.sin(((tt - PIP_RISE) / (EGG_PIP_LOOK - PIP_RISE)) * Math.PI * 2) * 0.05 : 0;
  let drew = false;
  if (pipImageReady()) {
    ctx.save();
    // (only what is above the box's front shows: the inside of the box is behind him, its front over him)
    ctx.beginPath();
    ctx.rect(0, 0, 960, PIP_BIG_BOX.front + 4);
    ctx.clip();
    const cx = (PIP_AT.x0 + PIP_AT.x1) / 2;
    ctx.translate(cx, PIP_BIG_BOX.front + dy);
    ctx.rotate(rock);
    ctx.drawImage(pipImg, PIP_AT.x0 - cx, PIP_AT.y0 - PIP_BIG_BOX.front, PIP_AT.x1 - PIP_AT.x0, PIP_AT.y1 - PIP_AT.y0);
    ctx.restore();
    drew = true;
  }
  pipBoxFront(ctx);
  const sq = drawSquatchArt(ctx, PIP_SQ_AT.x, PIP_SQ_AT.y, PIP_SQ_AT.scale, { line: 4, shadow: true });
  lastPip = drew ? { x0: PIP_AT.x0, y0: Math.round(PIP_AT.y0 + dy), x1: PIP_AT.x1, y1: Math.min(PIP_BIG_BOX.front, Math.round(PIP_AT.y1 + dy)), up: +up.toFixed(3), rock: +rock.toFixed(3) } : null;
  return { pic: "pip", zoom: true, pip: drew, pipBox: lastPip, squatch: !!sq, box: { ...PIP_BIG_BOX } };
}

/** The cutaway (cutaway.js, id "eggpip"): one picture; the look runs EGG_PIP_LOOK seconds, then the line is said over it. */
export const EGG_PIP_PANELS = Object.freeze([pipPicture]);
/** The picture is not a step of its own (egg-pip.js plays it under its look and its line): nothing auto here. */
export const EGG_PIP_AUTOS = Object.freeze([0]);
