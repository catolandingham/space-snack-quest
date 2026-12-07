/**
 * The seven places a piece can sit on Squatch, where each piece belongs, how much of his fur each place covers, and
 * how an older four-place outfit becomes a seven-place one (Brian, docs/BRIAN-ASKS-OPEN.md N10 and N11: "make sure
 * it can be dragged onto right parts of him"; "What if it's percent of fur?" then yes, 2026-12-06).
 *
 * An outfit is { head, eyes, mouth, neck, body, legs, feet } -> piece id or "". Any piece may sit on any place
 * (Brian 2026-11-23: "pants on the head"): on its own home place it is drawn at its proper size, on another place
 * it is sized to fit that place.
 */

export const SPOT_LIST = Object.freeze(["head", "eyes", "mouth", "neck", "body", "legs", "feet"]);
/** Back to front: what is drawn first sits under what is drawn later. */
export const DRAW_ORDER = Object.freeze(["legs", "feet", "body", "neck", "mouth", "eyes", "head"]);

/** Where each piece belongs. Pants with boots are two pieces that work together: pants on legs, boots on feet. */
export const HOME_SPOT = Object.freeze({
  tophat: "head",
  shades: "eyes",
  stache: "mouth",
  bow: "neck",
  scarf: "neck",
  shirt: "body",
  dress: "body",
  tutu: "legs",
  shorts: "legs",
  pants: "legs",
  boots: "feet",
});

/**
 * The share of his fur each place covers (adds up to 1). Whatever sits on a place covers it, whether or not it
 * belongs there.
 */
export const FUR_WEIGHT = Object.freeze({ body: 0.4, legs: 0.25, head: 0.1, feet: 0.08, neck: 0.07, eyes: 0.05, mouth: 0.05 });

/**
 * The place itself, in his units (feet at 0, up is negative; squatch-art.js): its middle and how wide a piece is
 * drawn there when it is not that piece's home. A head piece sits on top of his head.
 */
export const BODY_SPOTS = Object.freeze({
  head: Object.freeze({ x: 0, y: -47, w: 26, sit: true }),
  eyes: Object.freeze({ x: 0, y: -30.5, w: 16 }),
  mouth: Object.freeze({ x: 0, y: -26.5, w: 11 }),
  neck: Object.freeze({ x: 0, y: -19.5, w: 14 }),
  body: Object.freeze({ x: 0, y: -14, w: 25 }),
  legs: Object.freeze({ x: 0, y: -6, w: 18 }),
  feet: Object.freeze({ x: 0, y: -2.6, w: 20 }),
});
/** How tall boots are on his feet, against their closet height: just his ankles, so pants above them show. */
export const BOOT_SHORT = 0.45;
/** A piece on its home place: where its middle sits and how wide it is (the hat keeps the head place's own). */
export const PIECE_HOME = Object.freeze({
  shades: { y: -31, w: 16 },
  stache: { y: -26.3, w: 11 },
  bow: { y: -19.7, w: 10 },
  scarf: { y: -18.5, w: 19 },
  shirt: { y: -14, w: 25 },
  dress: { y: -12, w: 22 },
  tutu: { y: -7, w: 20 },
  pants: { y: -8, w: 18 },
  shorts: { y: -9.5, w: 18 },
  boots: { y: -2.6, w: 20 },
});
/** Where a piece is drawn on `spot`: { x, y, w, sit }. On its home place, its own size; elsewhere, sized to fit. */
export function placeOf(spot, id) {
  const s = BODY_SPOTS[spot],
    h = HOME_SPOT[id] === spot && PIECE_HOME[id];
  return h ? { x: s.x, y: h.y, w: h.w, sit: false } : { x: s.x, y: s.y, w: s.w, sit: !!s.sit };
}

/** A fresh outfit: nothing on. */
export function emptyOutfit() {
  return { head: "", eyes: "", mouth: "", neck: "", body: "", legs: "", feet: "" };
}
// An older outfit had four places: head, face, body, legs.
const OLD_FACE = Object.freeze({ shades: "eyes", stache: "mouth", bow: "neck", scarf: "neck" });
/** True for an outfit saved with the four older places. */
export const isOldOutfit = (o) => !!o && typeof o === "object" && "face" in o;
/**
 * An older outfit as a seven-place one, with where each older place went: { outfit, map }. Head stays on the head
 * and body on the body. The face place goes by the piece (shades to the eyes, mustache to the mouth, bow tie and
 * scarf to the neck, anything else to the eyes), and boots on the legs go to the feet.
 */
export function upgradeOutfit(old) {
  const out = emptyOutfit(),
    map = { head: "head", face: "eyes", body: "body", legs: "legs" };
  if (!old) return { outfit: out, map };
  old.head && (out.head = old.head);
  old.body && (out.body = old.body);
  if (old.face) {
    map.face = OLD_FACE[old.face] || "eyes";
    out[map.face] = old.face;
  }
  if (old.legs) {
    map.legs = old.legs === "boots" ? "feet" : "legs";
    out[map.legs] = old.legs;
  }
  return { outfit: out, map };
}
/** The seven-place outfit for any saved outfit, new or old (a new one is copied, missing places empty). */
export function outfitOf(o) {
  return isOldOutfit(o) ? upgradeOutfit(o).outfit : { ...emptyOutfit(), ...(o || {}) };
}
/**
 * Brings a party record `p` ({ outfit, lostPieces }) up to seven places, in place, when it still has the older four
 * (a save from before): the outfit, and the places the alarm took. Does nothing for a new one.
 */
export function upgradeParty(p) {
  if (!p || !isOldOutfit(p.outfit)) return p;
  const { outfit, map } = upgradeOutfit(p.outfit);
  p.outfit = outfit;
  p.lostPieces && (p.lostPieces = p.lostPieces.map((s) => map[s] || s));
  return p;
}
/** How much of his fur an outfit covers, 0 to 1: the weights of the places that have a piece on. */
export function furCovered(outfit) {
  const o = outfitOf(outfit);
  return Math.min(1, SPOT_LIST.reduce((k, s) => k + (o[s] ? FUR_WEIGHT[s] : 0), 0));
}
