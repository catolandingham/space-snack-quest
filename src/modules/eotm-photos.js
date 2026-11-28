/**
 * The Employee of the Month photos in the hallway's gallery (Brian approved them in the old build; brought over
 * 2026-11-28). Each is a picture Brian approved, cropped from the old gallery screen to just its picture
 * (tools/eotm-crop.mjs); the game draws its own frame, plaque and arrows round it (evening.js).
 *
 * To change a photo, replace its file in docs/approved-art/employee-of-the-month/game/ (photo 10's redraw went in
 * that way, 2026-11-28: a file replace, nothing else). Any size works: the picture is scaled to fit its frame, never stretched or cut.
 */
export const EOTM_DIR = "docs/approved-art/employee-of-the-month/game/";
// Photo 13 is left out (Brian 2026-11-28: "the only one I don't like"). Only the five photos redrawn with the game's
// own Mops are used (Brian 2026-11-28: "Sure" to using the five good ones now); the other eleven come back as Grok
// redraws them in the game's style.
export const EOTM_PHOTOS = Object.freeze(["01", "02", "03", "05", "07"]);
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
