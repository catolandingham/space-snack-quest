/**
 * Crops the Employee of the Month photos Brian approved (docs/approved-art/employee-of-the-month/photo-NN.png,
 * 1280 x 830 screenshots of the old gallery screen) to just the picture inside the frame, for the game:
 * docs/approved-art/employee-of-the-month/game/photo-NN.png (520 x 440).
 *
 *   node tools/eotm-crop.mjs            crops every photo the game uses (src/modules/eotm-photos.js EOTM_PHOTOS)
 *   node tools/eotm-crop.mjs 10         crops one photo again (for example after photo-10.png is replaced)
 *
 * A redrawn photo that arrives as the picture alone (not a gallery screenshot) needs no crop: copy it over
 * game/photo-NN.png. The game scales each picture to fit its frame, whatever its size.
 */
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { root } from "./build.mjs";
import { EOTM_PHOTOS } from "../src/modules/eotm-photos.js";

// The picture inside the old screen's frame: inside the black frame and its 16 px cream mat (measured 2026-11-28,
// the same in all eighteen screenshots).
const CROP = { x: 380, y: 122, w: 520, h: 440 };
const dir = join(root, "docs", "approved-art", "employee-of-the-month");
const pick = process.argv.slice(2).map((n) => String(n).padStart(2, "0"));
for (const n of pick.length ? pick : EOTM_PHOTOS) {
  const from = join(dir, `photo-${n}.png`),
    to = join(dir, "game", `photo-${n}.png`);
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", from, "-vf", `crop=${CROP.w}:${CROP.h}:${CROP.x}:${CROP.y}`, to]);
  console.log(`photo-${n}: cropped to ${to}`);
}
