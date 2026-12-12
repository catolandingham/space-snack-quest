/**
 * The picture hints on the Secrets list (Brian, 2026-11-29, "Yes to all"): for each secret not yet found, a small white card with a
 * navy border, a picture of the PLACE, and big words (egg-lines.js EGG_PICTURE_WORDS); from the second finish of Chapter 1 the secret's
 * riddle shows under them. Every picture is the game's own, whole room, one framing ("all pics should be zoomed out, too obvious when
 * zoomed in"): a locked room picture (docs/locked-rooms, nobody in it), sometimes with what the game draws there at that moment:
 *   crate    SCRATCHED IN   home, Mops standing (the secret only plays while he stands there)
 *   potato   HUNGRY, HUNGRY the party hall mid-party, the game's own capture (tools/hint-pictures.mjs), nobody of ours in it
 *   kick     ALPHA          home at night (the game's night look), Mops asleep on the floor, his "z z z"
 *   bucket   RUB-A-DUB      home, the game's mop bucket, nobody in it
 *   tape     ON REPEAT      the vent room
 *   drawing  A LITTLE OFF   the hallway's photo wall
 *   poster   UNSTUCK        the office at night (the game's night look)
 *   cards    ALL IN         the main hall at night with the card game at the snack bar (the party's octopus, the guard and the bartender), the game's own capture
 *                           (tools/hint-pictures.mjs), nobody of ours in it (Brian 2026-11-30)
 * The people are the game's own drawing code (Mops: mops-asleep-art.js, the engine's drawMopsOn; the bucket: mop-bucket.js), never
 * hand-drawn or generated; Squatch is never in a hint picture. No yellow. Page text and canvases, like the Continue screen's tiles.
 */
import { EGG_PICTURE_WORDS, EGG_TALLY_LINES } from "./egg-lines.js";
import { mopsSleepAt } from "./evening-place.js";
import { drawMopsTurned, mopsTurnedHead, MOPS_SLEEP } from "./mops-asleep-art.js";
import { BEDTIME_NIGHT } from "./bedtime-story.js";
import { drawMopBucketBack, drawMopBucketFront, HOME_BUCKET } from "./mop-bucket.js";
import { drawNightTint } from "./night-look.js";

/** The locked room pictures' size in pixels (all 1280 x 830). */
export const HINT_PICTURE_SIZE = Object.freeze({ w: 1280, h: 830 });
/** The game draws every room picture across its 960 x 640 canvas. */
const GAME = Object.freeze({ w: 960, h: 640 });
const LOCKED = "docs/locked-rooms/";
/** The same framing for every picture: the whole room, nearly edge to edge (picture pixels, 300 : 170); in the game's own positions: x 0 to 960, y 40 to 584. */
const ROOM = Object.freeze([0, 52, 1280, 725]);
const ROOM_GAME = Object.freeze([0, 40, 960, 544]);
/** The vent room: all but its top right, where the flyers' faces are pinned (no character of ours in any picture). */
const VENT = Object.freeze([0, 270, 989, 560]);
/** The office: all but its right edge, where its poster's cat and yellow moon hang. */
const OFFICE_GAME = Object.freeze([0, 40, 750, 425]);
/** Where Mops stands in the home room for the crate's picture (the game's positions, his feet). */
const HOME_STANDING = Object.freeze({ x: 700, y: 576 });

/**
 * Where each secret is. `scene` says what the game draws on the picture (a canvas); otherwise the picture is a plain crop (CSS).
 * `game`: the crop in the game's positions (scenes); `crop`: in the picture's pixels (plain). The home room is v7 (the painted bucket
 * painted out; locked on main since PR #123, docs/locked-rooms/manifest.json): the game's bucket is drawn over it.
 */
export const HINT_PICTURES = Object.freeze({
  crate: Object.freeze({ file: "home-room-empty-closed-v7.png", dir: LOCKED, scene: "home-standing", game: ROOM_GAME, crop: ROOM, night: false }),
  potato: Object.freeze({ file: "hint-party.png", dir: "docs/continue-tiles/", scene: "party", game: ROOM_GAME, crop: ROOM, night: false, captured: true }),
  kick: Object.freeze({ file: "home-room-empty-closed-v7.png", dir: LOCKED, scene: "home-asleep", game: ROOM_GAME, crop: ROOM, night: true }),
  bucket: Object.freeze({ file: "home-room-empty-closed-v7.png", dir: LOCKED, scene: "home-bucket", game: ROOM_GAME, crop: ROOM, night: false }),
  tape: Object.freeze({ file: "vent-room-empty-v2.png", dir: LOCKED, crop: VENT, night: false }),
  drawing: Object.freeze({ file: "hallway-room-empty-v7.png", dir: LOCKED, crop: ROOM, night: false }),
  poster: Object.freeze({ file: "office-room-empty-v3.png", dir: LOCKED, scene: "office-night", game: OFFICE_GAME, crop: [0, 52, 1000, 566], night: true }),
  cards: Object.freeze({ file: "hint-cards.png", dir: "docs/continue-tiles/", scene: "card-night", game: ROOM_GAME, crop: ROOM, night: true, captured: true }),
});

const INK = "#1e2430";
const W = 300,
  H = 170,
  R = 2;

/** The game's mop bucket over the home picture (v7 has it painted out): its own drawing at its own place and size. */
function bucket(c) {
  const H0 = HOME_BUCKET;
  drawMopBucketBack(c, H0.cx, H0.floor, H0.k);
  drawMopBucketFront(c, H0.cx, H0.floor, H0.k, { water: true });
}

/**
 * One scene as a canvas: the locked picture across the game's 960 x 640 (as the game draws it), then what the game draws there, with
 * the people drawn by the game's own code. `data-hint-scene` names what is on it (tests).
 */
function sceneCanvas(pic) {
  const e = typeof window !== "undefined" && window.SSQ && window.SSQ.engine && window.SSQ.engine();
  const cv = document.createElement("canvas");
  cv.width = W * R;
  cv.height = H * R;
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;";
  const img = new Image();
  img.onload = () => {
    const c = cv.getContext("2d"),
      [gx, gy, gw] = pic.game,
      s = (W * R) / gw,
      drew = [];
    c.setTransform(s, 0, 0, s, -gx * s, -gy * s);
    c.drawImage(img, 0, 0, GAME.w, GAME.h);
    const scale = (e && e.squatchScale && e.squatchScale()) || 3; // the home room's scale, Squatch's and Mops's alike
    if (pic.scene.startsWith("home")) (bucket(c), drew.push("bucket"));
    if (pic.scene === "home-asleep" || pic.scene === "office-night") drawNightTint(c, pic.scene === "home-asleep" ? "closet" : "office", img, 1), drew.push("night");
    if (pic.scene === "home-standing" && e && e.drawMopsOn) (e.drawMopsOn(c, HOME_STANDING.x, HOME_STANDING.y, scale, { f: -1 }), drew.push("mops-standing"));
    if (pic.scene === "home-asleep" && e && e.drawMopsOn) {
      // the same sleeping pose and "z z z" as night one (evening.js), at the home room's scale
      const at = mopsSleepAt(scale),
        head = mopsTurnedHead(at.x, at.y, scale, -1, MOPS_SLEEP.turn, 0),
        Z = BEDTIME_NIGHT.zzz;
      drawMopsTurned(c, e, { x: at.x, floor: at.y, scale, f: -1, turn: MOPS_SLEEP.turn, eyes: "closed", headDrop: 0 });
      // (the game's "z z z": its words, size and colour; the engine's text draws on the game's own canvas, so it is set here)
      c.save();
      c.fillStyle = Z.color;
      c.textAlign = "center";
      c.font = "900 " + Z.size + "px " + (getComputedStyle(document.body).fontFamily || "sans-serif");
      c.fillText("z z z", head.x + 10, head.y - 60 - Z.rise * 0.5);
      c.restore();
      drew.push("mops-asleep");
    }
    cv.setAttribute("data-hint-scene", drew.join(","));
  };
  img.src = pic.dir + pic.file;
  return cv;
}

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
  if (pic.scene) frame.append(sceneCanvas(pic));
  else {
    const img = document.createElement("div");
    img.style.cssText = "position:absolute;inset:0;background:url('" + pic.dir + pic.file + "') no-repeat;background-size:" + HINT_PICTURE_SIZE.w * k + "px " + HINT_PICTURE_SIZE.h * k + "px;background-position:" + -x * k + "px " + -y * k + "px;";
    const dim = document.createElement("div");
    dim.style.cssText = "position:absolute;inset:0;background:#000;opacity:.12;";
    frame.append(img, dim);
  }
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
