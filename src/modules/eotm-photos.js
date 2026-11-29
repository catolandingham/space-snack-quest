/**
 * The Employee of the Month photos in the hallway's gallery (Brian approved them in the old build; brought over
 * 2026-11-28). Each is a picture Brian approved, cropped from the old gallery screen to just its picture
 * (tools/eotm-crop.mjs); the game draws its own frame, plaque and arrows round it (evening.js).
 *
 * To change a photo, replace its file in docs/approved-art/employee-of-the-month/game/ (photo 10's redraw went in
 * that way, 2026-11-28: a file replace, nothing else). Any size works: the picture is scaled to fit its frame, never stretched or cut.
 */
export const EOTM_DIR = "docs/approved-art/employee-of-the-month/game/";
// Brian 2026-11-28: "Employee of the Month photos are finished and approved by me ... Keep: photo-01, 02, 03, 04,
// 05, 06, 07, 08, 09, 14, 15, 16, 17, 18. Dropped (leave the files, don't use them): photo-10, 11, 12, 13 ...
// wire the kept 14 photos into the Employee of the Month wall in that order, oldest to newest. Don't change the art."
// They are Grok Bot's, made on purpose with the game's own drawing parts (an approved exception to the rule that only
// the game's code draws Mops and Squatch): never redraw, re-render or "fix" them.
export const EOTM_PHOTOS = Object.freeze(["01", "02", "03", "04", "05", "06", "07", "08", "09", "14", "15", "16", "17", "18"]);
// The cropped pictures' size (tools/eotm-crop.mjs), so the gallery's frame can take their shape.
export const EOTM_SIZE = Object.freeze({ w: 520, h: 440 });

/** Where a picture `iw` x `ih` sits scaled to fit inside (x, y, w, h), centred, its shape kept. */
export function eotmFit(iw, ih, x, y, w, h) {
  const k = Math.min(w / iw, h / ih),
    dw = iw * k,
    dh = ih * k;
  return { x: x + (w - dw) / 2, y: y + (h - dh) / 2, w: dw, h: dh };
}

export function createEotmPhotos() {
  const images = {};
  const load = (n) => {
    if (images[n] || typeof Image === "undefined") return images[n];
    const img = new Image();
    img.src = `${EOTM_DIR}photo-${n}.png`;
    return (images[n] = img);
  };
  return {
    /** Starts loading these photos (a visit's five), so they are ready when the gallery opens. */
    preload(list) {
      for (const n of list) load(n);
    },
    /** True once photo `n` has loaded. */
    ready(n) {
      const img = load(n);
      return !!(img && img.complete && img.naturalWidth);
    },
    /**
     * Draws photo `n` scaled to fit inside (x, y, w, h) over `mat` (the colour round it when its shape differs
     * from the box). Returns false, after filling the box with `mat`, while the picture has not loaded.
     */
    draw(ctx, n, x, y, w, h, mat = "#f3efe4") {
      ctx.fillStyle = mat;
      ctx.fillRect(x, y, w, h);
      const img = load(n);
      if (!img || !img.complete || !img.naturalWidth) return false;
      const f = eotmFit(img.naturalWidth, img.naturalHeight, x, y, w, h);
      ctx.drawImage(img, f.x, f.y, f.w, f.h);
      return true;
    },
  };
}
