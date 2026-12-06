/**
 * Outlines from what is really drawn (round 9, fixes 66, 67, 68 and the lunch sneak's GIVE · lunch line; Brian
 * 2026-11-28: "outline doesn't seem correctly placed? We really need to fix this", "Yellow half disappears as he gets
 * closer", "This isn't right. Figure out why it happened here and try to make a universal fix").
 *
 * Two rules, one file:
 *   1. THE BOX IS THE DRAWING. A yellow line goes round the thing's drawn bounds that frame (`drawnBox`): the thing is
 *      drawn once more on a hidden canvas and the box of its painted pixels is read back, so the line can never sit
 *      off the thing (the lunch sneak's line round Mops was a typed box 15 px to his right, across his face). Things in
 *      a locked room picture are traced from the picture's own pixels (outline.js), as before.
 *   2. ONLY A PERSON REALLY DRAWN IN FRONT HIDES IT. The line is cut only where someone whose feet are in front of the
 *      thing's floor line (the depth rule, room-model.js) has painted pixels (`strokeBehindPeople`), never by a box
 *      round him (before: walking up to the STAY IN HERE poster, a box round Mops cut half its line away).
 * The engine hands over how to draw each person now (`setPeopleDrawers`, bridge.js).
 */

import { thingMask } from "./outline.js";

let scratch = null;
function scratchCtx() {
  if (typeof document === "undefined") return null;
  if (!scratch) {
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 640;
    scratch = c.getContext("2d", { willReadFrequently: true });
  }
  return scratch;
}

/**
 * The box (game positions) of what `draw(ctx)` paints inside `near` (a search box: the drawing is clipped to it), or
 * null when it paints nothing there (or there is no page). Pixels fainter than `minAlpha` (a soft shadow) do not count.
 */
export function drawnBox(draw, near, minAlpha = 40) {
  const g = scratchCtx();
  if (!g || !near) return null;
  const x0 = Math.max(0, Math.floor(near.x0)),
    y0 = Math.max(0, Math.floor(near.y0)),
    x1 = Math.min(960, Math.ceil(near.x1)),
    y1 = Math.min(640, Math.ceil(near.y1)),
    w = x1 - x0,
    h = y1 - y0;
  if (w <= 0 || h <= 0) return null;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(x0, y0, w, h);
  g.save();
  g.beginPath();
  g.rect(x0, y0, w, h);
  g.clip();
  try {
    draw(g);
  } finally {
    g.restore();
  }
  const d = g.getImageData(x0, y0, w, h).data;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(x0, y0, w, h);
  let bx0 = w,
    by0 = h,
    bx1 = -1,
    by1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] >= minAlpha) {
        x < bx0 && (bx0 = x);
        x > bx1 && (bx1 = x);
        y < by0 && (by0 = y);
        y > by1 && (by1 = y);
      }
  return bx1 < 0 ? null : { x0: x0 + bx0, y0: y0 + by0, x1: x0 + bx1 + 1, y1: y0 + by1 + 1 };
}

const kept = new Map();
/** drawnBox, kept under `key` (a thing that does not move: say what it is and where in the key). */
export function drawnBoxKept(key, draw, near) {
  if (!kept.has(key)) {
    kept.size > 300 && kept.clear();
    kept.set(key, drawnBox(draw, near));
  }
  return kept.get(key);
}

// ---------- people in front ----------
/**
 * A few pixels of give: feet this far above a thing's own foot line still count as in front of it (the thing's foot line is where it
 * meets the floor: `thing.foot` when the caller knows it, else the bottom of its box). Brian 2026-11-29: the line must not cut across
 * someone standing BEHIND a plant, so there is no slack beyond this; a traced box is a little bigger than its thing, so a goal's
 * foot line is the lowest row of the thing's own pixels (bridge.js drawGoalOutline), not the box's bottom.
 */
export const FRONT_TOL = 4;
let peopleNow = null;
/**
 * The engine says who stands in the room now and how to draw him: fn() returns [{ who, x, y, draw(ctx) }] (feet x and
 * y; `draw` paints him on `ctx` as the room draws him).
 */
export function setPeopleDrawers(fn) {
  peopleNow = typeof fn === "function" ? fn : null;
}
/** The people (setPeopleDrawers) whose feet are in front of `thing`'s floor line (its bottom), but not `except`. */
export function peopleInFront(thing, except, own) {
  if ((!peopleNow && !own) || !thing) return [];
  const skip = [].concat(except || []);
  return (own || peopleNow() || []).filter((p) => p && !skip.includes(p.who) && p.y >= (thing.foot != null ? thing.foot : thing.y1) - FRONT_TOL);
}

let layer = null;
/**
 * Strokes a highlight (`stroke(ctx)`) for `thing` so that only the painted pixels of people standing in front of the
 * thing (feet below its floor line) cover it. `except`: who is never counted (the person the line goes round).
 */
const checks = [];
/** Tests: what the goal outlines drawn since the last call checked, [{ thing, who: [people in front], all: [{ who, y }] }], and clears them. */
export function outlineChecks() {
  return checks.splice(0, checks.length);
}
export function strokeBehindPeople(ctx, thing, stroke, except, own) {
  // `own`: the people of a room the room model does not draw (the vent room: pickup.js), [{ who, x, y, draw(ctx) }]
  const front = typeof document === "undefined" ? [] : peopleInFront(thing, except, own);
  checks.length < 60 && checks.push({ thing: thing && { x0: thing.x0, y0: thing.y0, x1: thing.x1, y1: thing.y1, foot: thing.foot != null ? thing.foot : thing.y1 }, who: front.map((p) => p.who), all: ((own || (peopleNow && peopleNow()) || []).map((p) => ({ who: p.who, y: Math.round(p.y) }))) });
  if (!front.length || !ctx || !ctx.canvas) return stroke(ctx);
  const W = ctx.canvas.width,
    H = ctx.canvas.height;
  if (!layer) layer = document.createElement("canvas").getContext("2d");
  const L = layer;
  (L.canvas.width !== W || L.canvas.height !== H) && ((L.canvas.width = W), (L.canvas.height = H));
  L.setTransform(1, 0, 0, 1, 0, 0);
  L.globalCompositeOperation = "source-over";
  L.clearRect(0, 0, W, H);
  L.setTransform(ctx.getTransform());
  const out = stroke(L);
  L.save();
  L.globalCompositeOperation = "destination-out";
  for (const p of front) p.draw(L);
  L.restore();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.drawImage(L.canvas, 0, 0);
  ctx.restore();
  return out;
}

// ---------- a thing in a locked room picture ----------
/**
 * The box (game positions) of the thing inside `near` of `picture` (a locked room picture, any size, scaled to the
 * 960 x 640 game picture): what is not the wall or floor round it (outline.js thingMask), kept under `key`. `near` must
 * be a little bigger than the thing and touch nothing else. Null until the picture has loaded (or with no page).
 */
export function pictureThingBox(key, picture, near) {
  if (kept.has(key)) return kept.get(key);
  if (typeof document === "undefined" || !picture || !picture.complete || !picture.naturalWidth) return null;
  const x = Math.floor(near.x0),
    y = Math.floor(near.y0),
    w = Math.ceil(near.x1 - near.x0),
    h = Math.ceil(near.y1 - near.y0),
    sw = picture.naturalWidth,
    sh = picture.naturalHeight;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  let box = null;
  try {
    g.drawImage(picture, (x * sw) / 960, (y * sh) / 640, (w * sw) / 960, (h * sh) / 640, 0, 0, w, h);
    const m = thingMask(g.getImageData(0, 0, w, h).data, w, h);
    let bx0 = w,
      by0 = h,
      bx1 = -1,
      by1 = -1;
    for (let k = 0; k < w * h; k++)
      if (m[k]) {
        const px = k % w,
          py = (k - px) / w;
        px < bx0 && (bx0 = px);
        px > bx1 && (bx1 = px);
        py < by0 && (by0 = py);
        py > by1 && (by1 = py);
      }
    box = bx1 < 0 ? null : { x0: x + bx0, y0: y + by0, x1: x + bx1 + 1, y1: y + by1 + 1 };
  } catch (e) {
    box = null; // (a picture the browser will not let us read: the typed box stands)
  }
  kept.set(key, box);
  return box;
}

/**
 * The thing's own pixels inside `near` (game positions) of `source` (a locked picture of any size, or a canvas the size of the game picture),
 * as { m, w, h, x, y } for outline.js bandPoints, kept under `key`. Null when the picture cannot be read.
 */
export function thingPixels(key, source, near) {
  if (kept.has(key)) return kept.get(key);
  if (typeof document === "undefined" || !source || (source.complete === false) || !(source.naturalWidth || source.width)) return null;
  const x = Math.floor(near.x0),
    y = Math.floor(near.y0),
    w = Math.ceil(near.x1 - near.x0),
    h = Math.ceil(near.y1 - near.y0),
    sw = source.naturalWidth || source.width,
    sh = source.naturalHeight || source.height;
  let out = null;
  try {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(source, (x * sw) / 960, (y * sh) / 640, (w * sw) / 960, (h * sh) / 640, 0, 0, w, h);
    const m = thingMask(g.getImageData(0, 0, w, h).data, w, h);
    let bx0 = w, by0 = h, bx1 = -1, by1 = -1;
    for (let k = 0; k < w * h; k++)
      if (m[k]) {
        const px = k % w, py = (k - px) / w;
        px < bx0 && (bx0 = px), px > bx1 && (bx1 = px), py < by0 && (by0 = py), py > by1 && (by1 = py);
      }
    // (`box`: the box of the thing's own set pixels, whose bottom row is its foot line)
    out = { m, w, h, x, y, box: bx1 < 0 ? null : { x0: x + bx0, y0: y + by0, x1: x + bx1 + 1, y1: y + by1 + 1 } };
  } catch (e) {
    out = null; // (a picture the browser will not let us read: no line)
  }
  kept.set(key, out);
  return out;
}
