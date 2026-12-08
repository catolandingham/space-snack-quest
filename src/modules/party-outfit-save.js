/**
 * The party outfit the kid chose in the dress-up (dress-up.js), kept on the device so a page outside the game can
 * dress Squatch the same way: Spacesuit Parkour's opening (Brian, Dec 6 2026: "Squatch's outfit must match the
 * costume the player chose for the party").
 *
 * The party writes it when GO · party is tapped (party.js `dressed`), with the game's own ssqKey. A page that reads
 * it has no engine to ask for that key, so it looks under both of ssqKey's prefixes: on one site only one is ever
 * written. Nothing saved, or something that is not a whole outfit of real pieces: the game's default outfit, the one
 * the party puts on him when it is opened without the dress-up.
 */
import { PIECES, BODY_SPOTS } from "./party-art.js";

export const PARTY_OUTFIT_SAVE = "party-outfit";
// (the party's own default since main's closet change: the swim flippers on his feet; party.js JUMP_OUTFIT is this one)
export const PARTY_DEFAULT_OUTFIT = Object.freeze({ head: "tophat", face: "shades", body: "shirt", legs: "flippers" });
const PREFIXES = ["ssq-", "ssq-day2-"];

/** `key` is the game's ssqKey(PARTY_OUTFIT_SAVE). */
export function keepPartyOutfit(key, outfit) {
  try {
    if (key && outfit) localStorage.setItem(key, JSON.stringify(outfit));
  } catch {
    /* a blocked store still lets the party go on */
  }
}

/**
 * A copy of `o` if it is a real outfit, else null. Each body spot holds one piece id, a stack of them (the closet's
 * layers, bottom first), or nothing; every id is a real piece and at least one piece is on. The closet's `order`
 * (which piece went on last) is kept when it is a list of piece ids.
 */
export function wholeOutfit(o) {
  if (!o || typeof o !== "object") return null;
  const real = (id) => typeof id === "string" && PIECES.some((p) => p.id === id);
  const out = {};
  let any = false;
  for (const spot of Object.keys(BODY_SPOTS)) {
    const v = o[spot];
    if (v == null || v === "") out[spot] = "";
    else if (Array.isArray(v)) {
      if (!v.every(real)) return null;
      out[spot] = v.slice();
      any = any || v.length > 0;
    } else if (real(v)) ((out[spot] = v), (any = true));
    else return null;
  }
  if (Array.isArray(o.order) && o.order.every((x) => typeof x === "string")) out.order = o.order.slice();
  return any ? out : null;
}

/** The outfit saved on this device, or the game's default. Never writes. */
export function readPartyOutfit(store) {
  try {
    const s = store || localStorage;
    for (const pre of PREFIXES) {
      const raw = s.getItem(pre + PARTY_OUTFIT_SAVE);
      if (!raw) continue;
      const o = wholeOutfit(JSON.parse(raw));
      if (o) return o;
    }
  } catch {
    /* blocked store or a broken save: the default */
  }
  return { ...PARTY_DEFAULT_OUTFIT };
}
