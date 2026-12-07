/**
 * The party hall picture the game draws. v4 (Brian, 2026-12-05) is v3 plus a cabinet door on the lower front of the
 * snack bar: docs/locked-rooms/hall-room-empty-v4.png, made by docs/locked-rooms/hall_room_v4.py. v3 (the speaker's
 * waves painted out, Brian 2026-11-29) and v2 stay in the folder as history.
 * Its own small file: party-hall.js reads it while loading, and the bridge swaps the older program's hall picture.
 */
export const HALL_V3_PICTURE = "docs/locked-rooms/hall-room-empty-v4.png";
/** The hall's picture: the older program's image is swapped for the locked v4 once it has loaded. */
let hallV3Img = null;
export function hallPicture(img) {
  if (!hallV3Img && typeof Image !== "undefined") hallV3Img = Object.assign(new Image(), { src: HALL_V3_PICTURE });
  return hallV3Img && hallV3Img.complete && hallV3Img.naturalWidth ? hallV3Img : img;
}
