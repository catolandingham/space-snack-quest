/**
 * The three Chapter 1 Easter eggs' words, in one table. Brian approved these ideas and these lines word for word on
 * 2026-11-28 (the owner's message to the builder that day): keep every character, the three dots and the capitals
 * included. They are optional taps for curious players: no yellow outline, no hint glow, no chip.
 *   crate   (egg-crate.js)  the word POOP scratched into the crate bed.
 *   potato  (egg-potato.js) the potato the bartender brings out once the snack bar is empty; potatoBar, the octopus
 *           guest and the bartender's exchange that brings it out.
 *   bucket  (egg-bucket.js) Mops's mop bucket, and the rubber duck.
 *   poker   (card-night-cutaway.js) a poke on Bob's peeking cards in the card-night cutaway: a Texas Hold'em royal
 *           flush, the guard's line, then Lou's line (Brian 2026-11-29, exact words; speakers, t238u/t239u).
 * `who` is the speaker, `style` the engine's bubble style; the potato's "thought" is drawn in the game's thought cloud
 * (thought-bubble.js), not as a bubble, so it has no name tag (egg-potato.js). A "thought" style on a card-night line
 * is the engine's thought bubble (a trail of circles, no voice).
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
  // card night, a poke on Bob's cards in the cutaway (Brian 2026-11-29, exact words; the guard, then Lou, t238u/t239u)
  poker: Object.freeze([
    Object.freeze({ who: "guard", text: "A royal flush, right after four aces?", style: "say" }),
    Object.freeze({ who: "guard", text: "That's like getting hit by lightning while holding a winning lottery ticket.", style: "say" }),
    Object.freeze({ who: "lou", text: "And trusting a fart and it turning out okay.", style: "say" }),
  ]),
});
