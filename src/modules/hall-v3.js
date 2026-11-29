/**
 * Round 9, fix 37: the party hall v3 picture (the speaker's sound waves "))" painted out of the locked v2, so nothing
 * says music is playing when none is), locked on Brian's yes 2026-11-29 ("Yes to office and hall v3"):
 * docs/locked-rooms/hall-room-empty-v3.png, made by tools/hall-v3-picture.mjs. v2 stays in the folder as history.
 * Its own small file: party-hall.js reads it while loading, and the bridge swaps the older program's hall picture.
 */
export const HALL_V3_PICTURE = "docs/locked-rooms/hall-room-empty-v3.png";
/** The hall's picture: the older program's v2 `img` is swapped for v3 once v3 has loaded. */
let hallV3Img = null;
export function hallPicture(img) {
  if (!hallV3Img && typeof Image !== "undefined") hallV3Img = Object.assign(new Image(), { src: HALL_V3_PICTURE });
  return hallV3Img && hallV3Img.complete && hallV3Img.naturalWidth ? hallV3Img : img;
}
