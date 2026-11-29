/**
 * The three Chapter 1 Easter eggs' words, in one table. Brian approved these ideas and these lines word for word on
 * 2026-11-28 (the owner's message to the builder that day): keep every character, the three dots and the capitals
 * included. They are optional taps for curious players: no yellow outline, no hint glow, no chip.
 *   crate   (egg-crate.js)  the word POOP scratched into the crate bed.
 *   potato  (egg-potato.js) a potato among the snacks on the party's snack bar.
 *   bucket  (egg-bucket.js) Mops's mop bucket, and the rubber duck.
 * `who` is the speaker, `style` the engine's bubble style; the potato's "thought" is drawn in the game's thought cloud
 * (thought-bubble.js), not as a bubble, so it has no name tag (egg-potato.js).
 */
export const EGG_LINES = Object.freeze({
  crate: Object.freeze([Object.freeze({ who: "sq", text: "I don't know... maybe the Guardians did it!", style: "say" })]),
  potato: Object.freeze([Object.freeze({ who: "sq", text: "Hello, me.", style: "thought" })]),
  bucket: Object.freeze([
    Object.freeze({ who: "mops", text: "Why are you wiggling?", style: "say" }),
    Object.freeze({ who: "mops", text: "No. No no no. OUT! Not in my bucket! Not AGAIN!", style: "say" }),
  ]),
});
