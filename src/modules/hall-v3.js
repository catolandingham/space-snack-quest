/**
 * Round 9, fix 37: the party hall v3 picture (the speaker's sound waves "))" painted out of the locked v2, so nothing
 * says music is playing when none is) is made and waits for Brian's yes (docs/picture-candidates/hall-room-empty-v3.png,
 * made by tools/hall-v3-picture.mjs). Until then the hall is v2. On his yes: lock the picture (docs/locked-rooms,
 * manifest, README) and set HALL_V3 to true with its path there. On a local test page `?hallv3=1` turns it on.
 * Its own small file: party-hall.js reads it while loading, and the bridge swaps the older program's hall picture.
 */
export const HALL_V3 = false;
export const HALL_V3_PICTURE = "docs/picture-candidates/hall-room-empty-v3.png";
export const HALL_V2_PICTURE = "docs/locked-rooms/hall-room-empty-v2.png";
export function hallV3On() {
  if (HALL_V3) return true;
  if (typeof location === "undefined") return false;
  return /(^|[?&])hallv3=1(&|$)/.test(location.search || "") && /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(location.hostname || "");
}
/** The hall's picture: the locked v2 `img`, or (with the switch on) the v3 proposal once it has loaded. */
let hallV3Img = null;
export function hallPicture(img) {
  if (!hallV3On()) return img;
  if (!hallV3Img && typeof Image !== "undefined") hallV3Img = Object.assign(new Image(), { src: HALL_V3_PICTURE });
  return hallV3Img && hallV3Img.complete && hallV3Img.naturalWidth ? hallV3Img : img;
}
