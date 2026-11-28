/**
 * A thing in a locked room picture, cut out of the picture along its own edge (round 9, fix 56; Brian 2026-11-28:
 * "look at the physical issue with him standing over the screen here"). The engine draws the whole picture first and
 * the people over it; a thing someone stands behind (the office desk with its computer) is painted again over him, and
 * only its own pixels: a box cut from the picture would paint the wall behind the monitor over his body too.
 *   pictureCutout(img, box)  a canvas of the thing's pixels inside `box` (game positions; the box's edge must be all
 *                            wall and floor), made once per picture (the day and night looks are two pictures)
 *   cutoutDepthItems(things, people, img, drawn)  depth items (room-model.js: [{ y, d }]) for `things`
 *                            ({ id: { box, back, x0, x1 } }): each is painted at its floor line `back`, over whoever
 *                            stands behind it (feet above `back`, overlapping x0..x1); `drawn` collects what was
 *                            painted over whom (tests).
 */
import { thingMask } from "./outline.js";

const cuts = typeof WeakMap !== "undefined" ? new WeakMap() : null;

export function pictureCutout(img, box) {
  if (!cuts || typeof document === "undefined" || !img || !img.naturalWidth || !img.naturalHeight || (img.complete === false)) return null;
  let mine = cuts.get(img);
  mine || cuts.set(img, (mine = new Map()));
  const key = [box.x0, box.y0, box.x1, box.y1].join(",");
  if (mine.has(key)) return mine.get(key);
  const kx = img.naturalWidth / 960,
    ky = img.naturalHeight / 640,
    sx = Math.floor(box.x0 * kx),
    sy = Math.floor(box.y0 * ky),
    w = Math.ceil((box.x1 - box.x0) * kx),
    h = Math.ceil((box.y1 - box.y0) * ky);
  let out = null;
  try {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, sx, sy, w, h, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h),
      m = thingMask(px.data, w, h, undefined, 0);
    for (let k = 0; k < w * h; k++) m[k] || (px.data[k * 4 + 3] = 0);
    g.putImageData(px, 0, 0);
    // (where it goes, from the whole picture pixels it was cut along: exactly where the room's picture drew them)
    c.at = { x: sx / kx, y: sy / ky, w: w / kx, h: h / ky };
    out = c;
  } catch (err) {
    out = null; // (a picture the page may not read: nothing is painted over anyone, as before)
  }
  mine.set(key, out);
  return out;
}

export function cutoutDepthItems(things, people, img, drawn) {
  const out = [];
  for (const [id, t] of Object.entries(things)) {
    out.push({
      y: t.back - 0.01,
      d: (ctx) => {
        const behind = people.filter((q) => q.y < t.back && q.x + q.half > t.x0 && q.x - q.half < t.x1);
        if (!behind.length) return;
        const c = pictureCutout(img, t.box);
        if (!c) return;
        ctx.drawImage(c, c.at.x, c.at.y, c.at.w, c.at.h);
        drawn && drawn.push({ id, over: behind.map((q) => q.who) });
      },
    });
  }
  return out;
}
