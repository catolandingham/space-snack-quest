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
export const PARTY_DEFAULT_OUTFIT = Object.freeze({ head: "tophat", face: "shades", body: "shirt", legs: "boots" });
const PREFIXES = ["ssq-", "ssq-day2-"];

/** `key` is the game's ssqKey(PARTY_OUTFIT_SAVE). */
export function keepPartyOutfit(key, outfit) {
  try {
    if (key && outfit) localStorage.setItem(key, JSON.stringify(outfit));
  } catch {
    /* a blocked store still lets the party go on */
  }
}

/** A copy of `o` if it is a whole outfit: every body spot holds a real piece, and no piece twice. Else null. */
export function wholeOutfit(o) {
  if (!o || typeof o !== "object") return null;
  const out = {};
  for (const spot of Object.keys(BODY_SPOTS)) {
    if (!PIECES.some((p) => p.id === o[spot])) return null;
    out[spot] = o[spot];
  }
  return new Set(Object.values(out)).size === Object.keys(out).length ? out : null;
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
