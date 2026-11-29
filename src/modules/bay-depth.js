/**
 * The loading bay picture's own plant and bin in front of whoever stands behind them (round 9, GROUP A: "the bay
 * picture's own plant, bin and crates drawn over people behind them"). The locked bay pictures (v3, and the pickup v4)
 * paint the plant and the bin into the room; the bay's beats draw their people over the finished picture, so someone
 * walking behind the plant was drawn on top of it. Each thing is cut out of the picture on screen along its own edge
 * (picture-cutout.js) and put in the beat's back-to-front list at its floor line (`back`, the top of its solid in
 * 00-core.js CH1_FURNITURE hangar): everyone whose feet are above that line is drawn first, so the thing covers him;
 * everyone in front of it is drawn after. (The crates in the bay are drawn by the game itself, each in the list by its
 * own feet already; the picture has no crates.)
 */
import { pictureCutout } from "./picture-cutout.js";
import { nightPictureFor } from "./night-look.js";

/** The bay pictures by the older program's names (12-ch1-redesign.js LOCKED_ROOMS), for beats that paint them by name. */
const BAY_FILES = Object.freeze({
  "delivery-day": "docs/locked-rooms/delivery-room-empty-day-v3.png",
  "delivery-noship": "docs/locked-rooms/delivery-room-empty-day-noship-v3.png",
  "delivery-pickup": "docs/locked-rooms/delivery-room-empty-pickup-v4.png",
  "delivery-night": nightPictureFor("hangar"),
});
const bayImgs = new Map();
/** The bay picture called `id`, loaded once (null outside a page). */
export function bayPicture(id) {
  if (typeof Image === "undefined" || !BAY_FILES[id]) return null;
  bayImgs.has(id) || bayImgs.set(id, Object.assign(new Image(), { src: BAY_FILES[id] }));
  return bayImgs.get(id);
}

/** The picture's things, in game positions: `box` round the drawing (its edge all wall and floor), `back` the floor line. */
export const BAY_BASELINES = Object.freeze({
  plant: Object.freeze({ box: Object.freeze({ x0: 242, y0: 244, x1: 350, y1: 382 }), back: 346 }),
  bin: Object.freeze({ box: Object.freeze({ x0: 178, y0: 304, x1: 248, y1: 390 }), back: 350 }),
});

let bayDrawn = [];
/** Tests: which of the bay's things were painted since the last call (and forgets it). */
export function bayDepthDrawn() {
  const out = bayDrawn;
  bayDrawn = [];
  return out;
}

/**
 * The bay picture's things for a back-to-front list: [{ y, f }], `img` the bay picture just painted (an Image or a
 * canvas the size of the picture's own pixels). Each paints its piece of that picture again at its floor line.
 */
export function bayDepthItems(ctx, img) {
  if (!img) return [];
  return Object.entries(BAY_BASELINES).map(([id, t]) => ({
    y: t.back - 0.01,
    f: () => {
      const c = pictureCutout(img, t.box);
      if (!c) return;
      ctx.drawImage(c, c.at.x, c.at.y, c.at.w, c.at.h);
      bayDrawn.push(id);
    },
  }));
}
