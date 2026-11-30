/**
 * The three Chapter 1 Easter eggs' words, in one table. Brian approved these ideas and these lines word for word on
 * 2026-11-28 (the owner's message to the builder that day): keep every character, the three dots and the capitals
 * included. They are optional taps for curious players: no yellow outline, no hint glow, no chip.
 *   crate   (egg-crate.js)  the word POOP scratched into the crate bed.
 *   potato  (egg-potato.js) the potato the bartender brings out once the snack bar is empty; potatoBar, the octopus
 *           guest and the bartender's exchange that brings it out. Brian 2026-11-29: the thought is "Hello, me!" ("Exclamation point not question mark")
 *   bucket  (egg-bucket.js) Mops's mop bucket. Brian 2026-11-29 replaced the two old lines (see below).
 * `who` is the speaker, `style` the engine's bubble style; the potato's "thought" is drawn in the game's thought cloud
 * (thought-bubble.js), not as a bubble, so it has no name tag (egg-potato.js).
 */
export const EGG_LINES = Object.freeze({
  crate: Object.freeze([Object.freeze({ who: "sq", text: "I don't know... maybe the Guardians did it!", style: "say" })]),
  potato: Object.freeze([Object.freeze({ who: "sq", text: "Hello, me!", style: "thought" })]),
  // the exchange at the emptied bar that brings the potato out (Brian 2026-11-28, t200u: "Yes, use those lines")
  potatoBar: Object.freeze([
    Object.freeze({ who: "tourist", guest: "octopus-guest", text: "Got any snacks?", style: "say" }),
    Object.freeze({ who: "bartender", text: "Somehow it's all gone. This is all we've got left.", style: "say" }),
  ]),
  // Brian 2026-11-29, replacing "Why are you wiggling?" and "No. No no no. OUT! Not in my bucket! Not AGAIN!"
  bucket: Object.freeze([
    Object.freeze({ who: "sq", text: "I go poop in the bucket", style: "say" }),
    Object.freeze({ who: "mops", text: "Oh no, not again.", style: "say" }),
  ]),
});
