/**
 * The Chapter 1 Easter eggs' words, in one table. Brian approved the crate, potato and bucket ideas and those lines
 * word for word on 2026-11-28 (the owner's message to the builder that day): keep every character, the three dots and
 * the capitals included. They are optional taps for curious players: no yellow outline, no hint glow, no chip.
 *   beard   the morning beard squeeze (Snack Quest Chat is changing the tap in morning.js; this file only holds the
 *           tally hint). The egg counts when the player taps the beard before it squirts by itself.
 *   crate   (egg-crate.js)  the word POOP scratched into the crate bed.
 *   potato  (egg-potato.js) the potato the bartender brings out once the snack bar is empty; potatoBar, the octopus
 *           guest and the bartender's exchange that brings it out.
 *   bucket  (egg-bucket.js) Mops's mop bucket, and the rubber duck.
 * `who` is the speaker, `style` the engine's bubble style; the potato's "thought" is drawn in the game's thought cloud
 * (thought-bubble.js), not as a bubble, so it has no name tag (egg-potato.js).
 *
 * The Chapter 1 tally card's count line, HINT · egg button, and the four hints (egg-found.js) are NEW words, pending
 * Brian's yes (status needs-yes). The count line fills in N.
 */
export const EGG_LINES = Object.freeze({
  crate: Object.freeze([Object.freeze({ who: "sq", text: "I don't know... maybe the Guardians did it!", style: "say" })]),
  potato: Object.freeze([Object.freeze({ who: "sq", text: "Hello, me.", style: "thought" })]),
  // the exchange at the emptied bar that brings the potato out (Brian 2026-11-28, t200u: "Yes, use those lines")
  potatoBar: Object.freeze([
    Object.freeze({ who: "tourist", guest: "octopus-guest", text: "Got any snacks?", style: "say" }),
    Object.freeze({ who: "bartender", text: "Somehow it's all gone. This is all we've got left.", style: "say" }),
  ]),
  bucket: Object.freeze([
    Object.freeze({ who: "mops", text: "Why are you wiggling?", style: "say" }),
    Object.freeze({ who: "mops", text: "No. No no no. OUT! Not in my bucket! Not AGAIN!", style: "say" }),
  ]),
});

/** Story order of the Chapter 1 secret finds (art/snacker-bar appends "cards": add the id here, the total follows) (the tally and the hints walk this list). */
export const EGG_ORDER = Object.freeze(["beard", "crate", "potato", "bucket", "tape"]);
export const EGG_TOTAL = EGG_ORDER.length;

/**
 * The tally card's own words (src/modules/egg-found.js). All NEW, pending Brian's yes.
 *   count      "Easter eggs found: N of 4" (`n` is filled in).
 *   all        the same line when N is 4 (it already says so); no button then.
 *   button     "HINT · egg"
 *   hints      one line per egg, shown in story order for the next egg not yet found.
 */
export const EGG_TALLY_LINES = Object.freeze({
  count: Object.freeze({ id: "egg-tally-count", who: "hud", text: "Secret finds {n} / {total}", label: "Secret finds", status: "needs-yes", source: "Brian 2026-11-29 4:33 PM: one list called Secret finds, it just counts, no points" }),
  button: Object.freeze({ id: "egg-tally-hint", who: "button", text: "HINT \u00b7 secret", status: "needs-yes", source: "Brian 2026-11-29, pick A, renamed with Secret finds; the game's VERB \u00b7 thing buttons" }),
  hints: Object.freeze({
    beard: Object.freeze({ id: "egg-hint-beard", who: "hint", text: "Mops's beard looks like it could use a squeeze.", status: "needs-yes", source: "suggested, 2026-11-29, needs Brian's yes" }),
    crate: Object.freeze({ id: "egg-hint-crate", who: "hint", text: "Something is scratched on the crate bed.", status: "needs-yes", source: "suggested, 2026-11-29, needs Brian's yes" }),
    potato: Object.freeze({ id: "egg-hint-potato", who: "hint", text: "One potato at the party has something to say.", status: "needs-yes", source: "suggested, 2026-11-29, needs Brian's yes" }),
    tape: Object.freeze({ id: "egg-hint-tape", who: "hint", text: "A toy tape recorder in the vent room can play a song.", status: "needs-yes", source: "suggested, 2026-11-29, needs Brian's yes" }),
    bucket: Object.freeze({ id: "egg-hint-bucket", who: "hint", text: "Mops's bucket likes to be tapped. A lot.", status: "needs-yes", source: "suggested, 2026-11-29, needs Brian's yes" }),
  }),
});

/** The count line with `n` filled in (0 to the total). */
export function eggTallyCount(n) {
  return EGG_TALLY_LINES.count.text.replace("{n}", String(n)).replace("{total}", String(EGG_TOTAL));
}

/** The hint line for one egg id, or "". */
export function eggHintLine(id) {
  const h = EGG_TALLY_LINES.hints[id];
  return h ? h.text : "";
}
