/**
 * A thing in a locked room picture, cut out of the picture along its own edge (round 9, fix 56; Brian 2026-11-28:
 * "look at the physical issue with him standing over the screen here"). The engine draws the whole picture first and
 * the people over it; a thing someone stands behind (the office desk with its computer) is painted again over him, and
 * only its own pixels: a box cut from the picture would paint the wall behind the monitor over his body too.
 *   pictureCutout(img, box)  a canvas of the thing's pixels inside `box` (game positions; the box's edge must be all
 *                            wall and floor), made once per picture (the day and night looks are two pictures)
 *   cutoutDepthItems(things, people, img, drawn, tint)  depth items (room-model.js: [{ y, d }]) for `things`
 *                            ({ id: { box, back, x0, x1 } }): each is painted at its floor line `back`, over whoever
 *                            stands behind it (feet above `back`, overlapping x0..x1); `drawn` collects what was
 *                            painted over whom (tests); `tint(g)`, the room's own tint drawn
 *                            over its picture (the party lights), drawn over the cut-out too.
 */
import { thingMask } from "./outline.js";

const cuts = typeof WeakMap !== "undefined" ? new WeakMap() : null;
const RETRY_MS = 2000;

// A room picture the page may read back (for the cut-outs): asked for with CORS on http(s), so a copy served through a
// preview host that redirects pictures to another host (raw.githack.com to raw.githubusercontent.com, Brian 2026-12-08:
// "They're both completely in front of desk now") still reads; on the game's own host it changes nothing
export function roomImage(src) {
  if (typeof Image === "undefined") return null;
  const img = new Image();
  if (typeof location !== "undefined" && /^https?:$/.test(location.protocol)) img.crossOrigin = "anonymous";
  img.src = src;
  return img;
}

export function pictureCutout(img, box) {
  if (!cuts || typeof document === "undefined" || !img || !img.naturalWidth || !img.naturalHeight || (img.complete === false)) return null;
  let mine = cuts.get(img);
  mine || cuts.set(img, (mine = new Map()));
  const key = [box.x0, box.y0, box.x1, box.y1].join(",");
  if (mine.has(key)) {
    const kept = mine.get(key);
    // (a failed read is tried again after a while, not kept for the whole visit: Brian 2026-12-08, Mops cut off at the desk)
    if (!kept || !kept.failedAt) return kept;
    if (Date.now() - kept.failedAt < RETRY_MS) return null;
  }
  const kx = img.naturalWidth / 960,
    ky = img.naturalHeight / 640,
    sx = Math.floor(box.x0 * kx),
    sy = Math.floor(box.y0 * ky),
    // (never past the picture's own edge, so where it goes matches what was cut)
    w = Math.min(img.naturalWidth - sx, Math.ceil((box.x1 - box.x0) * kx)),
    h = Math.min(img.naturalHeight - sy, Math.ceil((box.y1 - box.y0) * ky));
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
  mine.set(key, out || { failedAt: Date.now() });
  return out;
}

let cutoutTint = null;
// The cut-out with the room's own tint over it (the party's lights dim the whole hall after its picture is drawn, so a
// plant painted again over him must be dimmed the same way): `tint(g)` draws in game positions, kept to the thing.
function withTint(c, tint) {
  if (!tint) return c;
  cutoutTint || (cutoutTint = document.createElement("canvas"));
  cutoutTint.width = c.width;
  cutoutTint.height = c.height;
  const g = cutoutTint.getContext("2d");
  g.drawImage(c, 0, 0);
  g.save();
  g.globalCompositeOperation = "source-atop";
  g.scale(c.width / c.at.w, c.height / c.at.h);
  g.translate(-c.at.x, -c.at.y);
  tint(g);
  g.restore();
  return cutoutTint;
}

export function cutoutDepthItems(things, people, img, drawn, tint) {
  const out = [];
  for (const [id, t] of Object.entries(things)) {
    out.push({
      y: t.back - 0.01,
      d: (ctx) => {
        const behind = people.filter((q) => q.y < t.back && q.x + q.half > t.x0 && q.x - q.half < t.x1);
        if (!behind.length) return;
        const c = pictureCutout(img, t.box);
        if (!c) return;
        ctx.drawImage(withTint(c, tint), c.at.x, c.at.y, c.at.w, c.at.h);
        drawn && drawn.push({ id, over: behind.map((q) => q.who) });
      },
    });
  }
  return out;
}
