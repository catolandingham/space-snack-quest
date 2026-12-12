/**
 * How a side piece asks for Squatch and Mops, turned into the game's own drawing.
 *
 * A piece calls drawSquatch(ctx, x, y, size, mood) and drawMops(ctx, x, y, size, mood).
 * size is the piece's pixel height number: the pieces divide it by 53 to get the game's
 * scale (pixels per unit), and they draw Mops at 1.15 times that, which is what the
 * rooms do (room-model.js). Chapters 2 to 4 draw Squatch plain: the Leg 1 hold rips the
 * goat disguise off, and a skip does the same. Mops keeps the snipped beard (half length).
 *
 * Moods the game's drawer cannot pose (a cheer, a sit, a facepalm) stay the standing
 * drawing, with the closest eyes the game already has. A new pose is listed for Brian.
 * The piece's own drawSquatch and drawMops are never called.
 */

/** Pixels per one of his units, when a piece passes `size` as the old copies did. */
export const PIECE_UNIT = 53;
/** Mops is drawn this much taller than Squatch at the same piece size (the rooms' 1.15). */
export const MOPS_TALLER = 1.15;

function pieceMoodHas(mood, word) {
  return (" " + String(mood || "idle").toLowerCase() + " ").includes(" " + word + " ");
}

/**
 * Options for the engine's drawSquatch. Horns and the goat beard stay off.
 * `ball` is the engine's own rolled-up ball. Eyes are only "closed" or "wide", which the engine draws.
 */
export function pieceSquatchLook(mood) {
  const sad = pieceMoodHas(mood, "sad") || pieceMoodHas(mood, "happy") || pieceMoodHas(mood, "cheer");
  const wide = pieceMoodHas(mood, "peek") || pieceMoodHas(mood, "wide") || pieceMoodHas(mood, "worry");
  return {
    ball: pieceMoodHas(mood, "ball"),
    f: pieceMoodHas(mood, "left") ? -1 : 1,
    walk: pieceMoodHas(mood, "walk") ? 1 : 0,
    eyes: sad ? "closed" : wide ? "wide" : "",
    // "sing": the game's own singing pose (arms up, mouth open: the engine's `singing`), as he sings at a lure spot.
    singing: pieceMoodHas(mood, "sing"),
    horns: false,
    goatBeard: false,
  };
}

/**
 * Options for the engine's drawMopsOn. The beard is the snipped length unless a piece asks for the long one.
 * "mop" is the game's own mopping pose (the morning's: head down, the beard sweeping the floor).
 */
export function pieceMopsLook(mood) {
  const shut = pieceMoodHas(mood, "groan") || pieceMoodHas(mood, "bow") || pieceMoodHas(mood, "lose");
  return {
    f: pieceMoodHas(mood, "right") ? 1 : -1,
    walk: pieceMoodHas(mood, "walk") ? 1 : 0,
    beardLen: pieceMoodHas(mood, "longbeard") ? 1 : 0.5,
    mop: false,
    eyes: shut ? "closed" : "",
    headDown: pieceMoodHas(mood, "mop"),
  };
}

/** The game's scale for a piece's `size` number. */
export function pieceScale(size, who) {
  const k = Number(size) / PIECE_UNIT;
  return who === "mops" ? k * MOPS_TALLER : k;
}
