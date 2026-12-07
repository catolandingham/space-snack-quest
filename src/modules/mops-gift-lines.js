/**
 * Every word the Day 1 gift beat shows (docs/BRIAN-ASKS-OPEN.md N1, docs/DECISIONS.md "Play as Mops at the end of Day 1"):
 * at the end of Day 1 the player is Mops and leaves the Guardians' rocket for Squatch and stamps its note. Brian, 2026-12-04:
 * the goal chip "Mops: leave a gift for Squatch" and the buttons "PUT · rocket" and "STAMP · note": "Great, yes". Nothing else
 * is said or written in this beat.
 *   id      the line's name in the code and in tests/play-as-mops.mjs
 *   who     "chip" (the goal chip), "button" (the big action button), "card" (the reason line under "You are MOPS now."
 *           and "You are SQUATCH now.", the one switch rule, announced)
 *   text    the words, exactly as shown
 *   status  "approved" (Brian's yes, `source` says where), "needs-yes" (Brian has not approved these words in this place)
 *   source  where the words came from
 */
const N1 = "Brian 2026-12-04, docs/BRIAN-ASKS-OPEN.md N1: \"Great, yes\"";

export const MOPS_GIFT_LINES = Object.freeze(
  [
    { id: "chip-gift", who: "chip", text: "Mops: leave a gift for Squatch", status: "approved", source: N1 },
    { id: "button-put", who: "button", text: "PUT · rocket", status: "approved", source: N1 },
    { id: "button-stamp", who: "button", text: "STAMP · note", status: "approved", source: N1 },
    // The switch cards must say why (party-cleanup.js and escape.js do; a switch with no line shows no card, so it would not be
    // announced). No new words: the reasons are Brian's own approved goal words, reused. Placement waits for his yes.
    { id: "switch-mops", who: "card", text: "Mops: leave a gift for Squatch", status: "needs-yes", source: "the approved chip words, reused as the reason on the card \"You are MOPS now.\" (no new words); the placement is Brian's to confirm" },
    { id: "switch-squatch", who: "card", text: "Squatch: pick up the gift", status: "needs-yes", source: "the home morning's approved goal chip (home-morning-lines.js chip-gift), reused as the reason on the card \"You are SQUATCH now.\" (no new words); the placement is Brian's to confirm" },
  ].map((l) => Object.freeze(l)),
);

/** The words of one line, by id. Throws on an unknown id, so a typo cannot show empty words. */
export function giftWords(id) {
  const l = MOPS_GIFT_LINES.find((x) => x.id === id);
  if (!l) throw new Error(`no Mops gift line ${id}`);
  return l.text;
}
