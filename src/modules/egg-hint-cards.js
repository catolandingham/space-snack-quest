/**
 * The picture hints on the Secrets list (Brian, 2026-11-29, "Yes to all"): for each secret not yet found, a small white card with a
 * navy border, a dimmed picture of the PLACE, and big words (egg-lines.js EGG_PICTURE_WORDS); from the second finish of Chapter 1
 * the secret's riddle shows under them. The pictures are crops of the game's own locked room pictures (docs/locked-rooms, the
 * "empty" pictures with nobody in them): never drawn, never generated, no characters, no yellow. Page text and CSS background
 * crops, like the Continue screen's tiles. Crops are in the pictures' own pixels (1280 x 830) and all 300 : 170.
 */
import { EGG_PICTURE_WORDS, EGG_TALLY_LINES } from "./egg-lines.js";

export const HINT_PICTURE_SIZE = Object.freeze({ w: 1280, h: 830 });
const DIR = "docs/locked-rooms/";
/** The same framing for every picture (Brian, 2026-11-29: "all pics should be zoomed out, too obvious when zoomed in"): the whole room, nearly edge to edge. It tells which room, not which spot. */
const ROOM = Object.freeze([0, 52, 1280, 725]);
/** The vent room: all but its top right, where the flyers' faces are pinned (no character in any picture). */
const VENT = Object.freeze([0, 270, 989, 560]);
/** The office: the whole room but the right edge, where its poster (a cat on a yellow moon) hangs, so no picture has a character or yellow in it. */
const OFFICE = Object.freeze([0, 52, 1000, 566]);
/** Where each secret is. `night` dims it blue (the home room at night). The home room is v7 (the painted bucket painted out; locked on art/ch1-polish). */
export const HINT_PICTURES = Object.freeze({
  crate: Object.freeze({ file: "home-room-empty-closed-v7.png", crop: ROOM, night: false }),
  potato: Object.freeze({ file: "hall-room-empty-v3.png", crop: ROOM, night: false }),
  kick: Object.freeze({ file: "home-room-empty-closed-v7.png", crop: ROOM, night: true }),
  bucket: Object.freeze({ file: "home-room-empty-closed-v7.png", crop: ROOM, night: false }),
  tape: Object.freeze({ file: "vent-room-empty-v1.png", crop: VENT, night: false }),
  drawing: Object.freeze({ file: "hallway-room-empty-v7.png", crop: ROOM, night: false }),
  poster: Object.freeze({ file: "office-room-empty-v3.png", crop: OFFICE, night: false }),
});

const INK = "#1e2430";
const W = 300,
  H = 170;

/** One hint card (a DOM node) for secret `id`; `riddle` shows the riddle under the words. Null when the secret has no picture yet. */
export function hintCard(id, riddle) {
  const pic = HINT_PICTURES[id],
    words = EGG_PICTURE_WORDS[id];
  if (!pic || !words) return null;
  const [x, y, w] = pic.crop,
    k = W / w;
  const card = document.createElement("div");
  card.setAttribute("data-hint-card", id);
  card.style.cssText = "box-sizing:border-box;width:100%;max-width:340px;margin:6px auto;background:#fff;border:3px solid " + INK + ";border-radius:18px;padding:14px 14px 16px;text-align:center;color:" + INK + ";";
  const frame = document.createElement("div");
  frame.setAttribute("data-hint-picture", id);
  frame.style.cssText = "position:relative;width:" + W + "px;max-width:100%;height:" + H + "px;margin:0 auto;border:2px solid " + INK + ";border-radius:10px;box-sizing:content-box;overflow:hidden;";
  const img = document.createElement("div");
  img.style.cssText = "position:absolute;inset:0;background:url('" + DIR + pic.file + "') no-repeat;background-size:" + HINT_PICTURE_SIZE.w * k + "px " + HINT_PICTURE_SIZE.h * k + "px;background-position:" + -x * k + "px " + -y * k + "px;";
  const dim = document.createElement("div");
  dim.style.cssText = "position:absolute;inset:0;" + (pic.night ? "background:rgb(14,22,58);opacity:.58;" : "background:#000;opacity:.12;");
  frame.append(img, dim);
  const big = document.createElement("div");
  big.style.cssText = "font-weight:900;font-size:28px;letter-spacing:1px;margin-top:12px;line-height:1.1;";
  big.textContent = words.text;
  card.append(frame, big);
  if (riddle && EGG_TALLY_LINES.hints[id] && EGG_TALLY_LINES.hints[id].status === "approved") {
    const r = document.createElement("div");
    r.setAttribute("data-hint-riddle", id);
    r.style.cssText = "font-weight:600;font-size:15px;margin-top:8px;line-height:1.35;opacity:.85;";
    r.textContent = EGG_TALLY_LINES.hints[id].text;
    card.append(r);
  }
  return card;
}
