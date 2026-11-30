/**
 * The words the Continue screen shows (src/modules/continue.js). "Continue" and "Start over" were approved by Brian
 * (2026-11-28, Snack Quest Chat, his pick 3). Everything else here was approved by Brian, 2026-11-29: "Yes to both"
 * (his pick A: the part's name on each tile, "Continue" naming where you pick up, Start over asking first).
 */
export const CONTINUE_SOURCE = "Brian 2026-11-28, Snack Quest Chat, his pick 3 (Continue with a scene list); names: Brian 2026-11-29, pick A, approved \"Yes to both\"";

const WORDS = Object.freeze({
  continue: "Continue",
  startOver: "Start over",
});

/** The tile's name, one per part in continue-parts.js (shown as "1 \u00b7 Morning at home"). All approved ("Yes to both", 2026-11-29). */
export const PART_NAMES = Object.freeze({
  morning: "Morning at home",
  party: "The party",
  home: "Night at home",
  lunch: "Day 2 lunch",
  bay: "The loading bay",
  evening: "Night in the hall",
  escape: "The vent room",
  pickup: "Pickup day",
});

/** Where you pick up, for the big button ("Continue: Day 2, the loading bay"). All approved ("Yes to both", 2026-11-29). */
export const PART_WHERE = Object.freeze({
  morning: "morning at home",
  party: "the party",
  home: "night at home",
  lunch: "Day 2, lunch",
  bay: "Day 2, the loading bay",
  evening: "night in the hall",
  escape: "the vent room",
  pickup: "pickup day",
});

/** The question when Start over is tapped. All approved ("Yes to both", 2026-11-29). */
const ASK = Object.freeze({ ask: "Start over from the beginning?", yes: "Yes, start over", no: "No, keep my place" });

export function continueWord(id) {
  return WORDS[id] || "";
}
export function continueName(id) {
  return PART_NAMES[id] || "";
}
export function continueWhere(id) {
  return PART_WHERE[id] || "";
}
export function continueLabel(id) {
  return WORDS.continue + ": " + continueWhere(id);
}
export function continueAsk(id) {
  return ASK[id] || "";
}
