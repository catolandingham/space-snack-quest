/**
 * His outfit during the party in disguise (party plan P6, "Losing pieces"). The kid chose it in the dress-up
 * (dress-up.js): { head, face, body, legs } -> piece id. Nothing tips or hangs crooked (Brian 2026-11-24, his click
 * "Lose it all": "nothing tips. Pieces only come off in the big moments: the snack pyramid falling and the
 * octopus's second hug"). A piece knocked off flies off on screen (rule 13: never an outcome without its event)
 * and fur shows at that spot; from then on guests treat him as in P2 ("?" then "!").
 *
 * The state lives on the party's game-state object `p`:
 *   p.outfit  what he chose (kept whole for a P6 restart)
 *   p.lostPieces the spots whose piece is gone (kept for a P7 restart)
 *   p.flying  pieces in the air: { id, spot, x0, y0, x1, y1, k, to ("floor") }
 *   p.fallen  pieces lying where they landed: { id, x, y, rot, to }
 */
import { BODY_SPOTS, PIECES, pieceStack, spotCovered } from "./party-art.js";

// Which piece goes first: what sticks out most (the hat).
export const KNOCK_ORDER = Object.freeze(["head", "body", "face", "legs"]);
export const PIECE_FLY = Object.freeze({ seconds: 0.7 });

/** Pieces still on `spot`: a lost spot is empty; a knocked layer (`lostIds`) is gone and what was under it stays. */
function stillOn(p, spot) {
  if ((p.lostPieces || []).includes(spot)) return [];
  const gone = p.lostIds || [];
  return pieceStack(p.outfit, spot).filter((id) => !gone.includes(id));
}
/** What he has on now: the top piece of each spot that is still there. */
export function wornNow(p) {
  const out = {};
  for (const spot of Object.keys(BODY_SPOTS)) {
    const stack = stillOn(p, spot);
    out[spot] = stack.length ? stack[stack.length - 1] : "";
  }
  return out;
}
/**
 * The stacks he still has on, bottom layer first, for drawing. A lost spot is an empty list. A knocked layer is
 * left out and the pieces under it stay. `order` is kept so later pieces still draw on top (party-art.js drawOutfit).
 */
export function partyWornLayers(p) {
  const out = { order: (p.outfit && p.outfit.order) || null };
  for (const spot of Object.keys(BODY_SPOTS)) out[spot] = stillOn(p, spot);
  return out;
}
/** True when the dress-up left him with at least one piece (empty lists do not count). */
export function partyOutfitChosen(outfit) {
  return !!outfit && Object.keys(BODY_SPOTS).some((s) => pieceStack(outfit, s).length > 0);
}
/**
 * The piece Mops comments on, from what Squatch wore in the photo (Brian 2026-12-06): the shirt if worn, else the
 * first worn of the others in this order. Returns { id, spot } (spot: where he wore it), or null when he wore none
 * of them. The lines are "mops-my-<id>" (the cleanup tap) and "mops-nice-<id>" (after TELL). Only pieces the closet
 * has: the scarf and tutu lines are gone with those pieces (#189).
 */
export const COMMENT_ORDER = Object.freeze(["shirt", "tophat", "shades", "bow", "stache", "boots"]);
export function commentPiece(worn) {
  for (const id of COMMENT_ORDER) {
    const spot = Object.keys(BODY_SPOTS).find((k) => pieceStack(worn, k).includes(id));
    if (spot) return { id, spot };
  }
  return null;
}
/**
 * What he has on right now (stacks, for drawing) while the party is on (its record, and a Q scene), or null when it is
 * not (another chapter's picture never gets the costume). The pictures that the older program draws ask this (catch
 * moment, LOCKUP).
 */
export function partyWornNow(engine) {
  const p = engine && engine.get && engine.get("ch1PartyNow");
  return p && p.outfit && p.scene && p.scene !== "done" && String(engine.get("scene") || "")[0] === "Q" ? partyWornLayers(p) : null;
}
// Pieces that cover his feet when they are on the legs spot, so a drawing can leave his own feet out.
const FEET_PIECES = new Set(["pants", "flippers", "slippers", "boots"]);
/**
 * True when a feet piece (pants, flippers, bunny slippers, the yellow boots) is on his legs: they stand where his
 * feet are, so a drawing that can leave his own legs and feet out does (the dance), and he is drawn once. The same
 * pieces worn anywhere else leave his feet alone.
 */
export function bootsOnFeet(worn) {
  return !!worn && pieceStack(worn, "legs").some((id) => FEET_PIECES.has(id));
}
/** True once any spot is bare (or he has nothing on): fur shows, and guests see him as in P2. The dress covers body and legs. */
export function furShows(p) {
  const shown = partyWornLayers(p);
  return Object.keys(BODY_SPOTS).some((s) => !spotCovered(shown, s));
}
/** True while he still has at least one piece on. */
export function anyWorn(p) {
  return Object.values(wornNow(p)).some(Boolean);
}
/** The piece the next big moment takes: the first one he still wears, in KNOCK_ORDER ("" with nothing on). */
export function nextSpot(p) {
  const w = wornNow(p);
  return KNOCK_ORDER.find((s) => w[s]) || "";
}
/** A big moment knocks his next piece off (it lands on the floor beside him). Returns the spot, or "" with nothing on. */
export function knockNext(p, sq, scale) {
  const spot = nextSpot(p);
  spot && knockOff(p, spot, sq, scale, "floor");
  return spot;
}
/** Knocks the piece at `spot` off: it flies from his body to the floor beside him (or to `land`). */
export function knockOff(p, spot, sq, scale, to, land) {
  const stack = stillOn(p, spot),
    id = stack.length ? stack[stack.length - 1] : "",
    s = BODY_SPOTS[spot];
  if (!id) return;
  // The last piece on a spot clears the spot (the old one-piece rule). A stack loses only its top layer.
  if (stack.length === 1) (p.lostPieces = p.lostPieces || []).push(spot);
  else (p.lostIds = p.lostIds || []).push(id);
  const x0 = sq.x + s.x * scale,
    y0 = sq.y + s.y * scale,
    at = land || { x: sq.x + 50 * (sq.f || 1), y: sq.y + 6 };
  (p.flying = p.flying || []).push({ id, spot, x0, y0, x1: at.x, y1: at.y, k: 0, to });
}
/** Every frame: pieces in the air keep flying until they land (alarm or not). */
export function tickPieces(p, dt) {
  for (const f of p.flying || []) f.k += dt / PIECE_FLY.seconds;
  const landed = (p.flying || []).filter((f) => f.k >= 1);
  p.flying = (p.flying || []).filter((f) => f.k < 1);
  for (const f of landed) {
    // A piece he picked up lands on him: it is worn again (Brian 2026-11-28, the hat that "magically reappeared")
    if (f.to === "worn") {
      p.lostPieces = (p.lostPieces || []).filter((s) => s !== f.spot);
      p.lostIds = (p.lostIds || []).filter((id) => id !== f.id);
    }
    // A piece that lands stays where it fell.
    else (p.fallen = p.fallen || []).push({ id: f.id, x: f.x1, y: f.y1, rot: 0.6, to: f.to });
  }
}
/**
 * PICK UP: the fallen piece `fl` (one of p.fallen) leaves the floor and flies back to his body, where it is worn again
 * when it lands (tickPieces), so it never comes back without its cause (rule 13). Returns the spot, or "" if none.
 */
export function pickUpPiece(p, fl, sq, scale) {
  const spot = Object.keys(BODY_SPOTS).find((k) => pieceStack(p.outfit, k).includes(fl.id) && ((p.lostPieces || []).includes(k) || (p.lostIds || []).includes(fl.id)));
  if (!spot) return "";
  p.fallen = (p.fallen || []).filter((q) => q !== fl);
  const s = BODY_SPOTS[spot];
  (p.flying = p.flying || []).push({ id: fl.id, spot, x0: fl.x, y0: fl.y, x1: sq.x + s.x * scale, y1: sq.y + s.y * scale, k: 0, to: "worn" });
  return spot;
}
/** Where each flying piece is now (for drawing): an arc from his body to where it lands, spinning. */
export function flyingNow(p) {
  return (p.flying || []).map((f) => {
    const k = Math.min(1, f.k),
      arc = Math.sin(k * Math.PI) * 60;
    const piece = PIECES.find((q) => q.id === f.id);
    return { id: f.id, x: f.x0 + (f.x1 - f.x0) * k, y: f.y0 + (f.y1 - f.y0) * k - arc, rot: k * 7, w: 26 * (piece && piece.h > 0.7 ? 0.8 : 1) };
  });
}
