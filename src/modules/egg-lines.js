/**
 * The Chapter 1 Easter eggs' words, in one table. Brian approved the crate, potato and bucket ideas and those lines
 * word for word on 2026-11-28 (the owner's message to the builder that day): keep every character, the three dots and
 * the capitals included. They are optional taps for curious players: no yellow outline, no hint glow, no chip.
 *   (The morning beard squeeze is not a secret: Brian dropped it, 2026-11-29, "Let's just drop it entirely, especially since it risks messing with the song".)
 *   crate   (egg-crate.js)  the word POOP scratched into the crate bed.
 *   potato  (egg-potato.js) the potato the bartender brings out once the snack bar is empty; potatoBar, the octopus
 *           guest and the bartender's exchange that brings it out. Brian 2026-11-29: the thought is "Hello, me!" ("Exclamation point not question mark")
 *   bucket  (egg-bucket.js) Mops's mop bucket. Brian 2026-11-29 replaced the two old lines (see below).
 *   goating (mops-goating.js) Mops's rare line while he stands idle (Brian 2026-12-08, "Rare, at random").
 *   bucketAfter  (egg-bucket.js) Squatch's line in the room once the bath flashback ends (Brian 2026-12-08, "1, 2, 13, 14, 16").
 *   poker   (card-night-cutaway.js) a poke on the peeking cards of the bartender's seat in the card-night cutaway: a Texas Hold'em royal
 *           flush, the guard's lines, then the guest's line (Brian 2026-11-29, exact words; speakers, t238u/t239u). The janitors
 *           left on their ship, so the third player is the party's octopus, speaker "tourist" (the tag he already has at the party, "octopus-hic", tagged
 *           "Tourist"), not Lou (Brian 2026-12-12: "1 and 2, guard, bartender and a party guest"). The words are unchanged.
 * `who` is the speaker, `style` the engine's bubble style; the potato's "thought" is drawn in the game's thought cloud
 * (thought-bubble.js), not as a bubble, so it has no name tag (egg-potato.js). A "thought" style on a card-night line
 * is the engine's thought bubble (a trail of circles, no voice).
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
  // Ranger Pip, the toy junior space ranger in the toy box at home (egg-pip.js). Brian's line, kept as he wrote it (2026-11-28, "Love
  // 1,2,3,4", number 2; 2026-12-08: the line stays, docs/DECISIONS.md "Ranger Pip"). Said in two bubbles by the line-split rule
  // (line-split.js: 14 words), its words unchanged.
  pip: Object.freeze([Object.freeze({ who: "sq", text: "Hey there stranger, are you in danger? Have no fear, I'm a junior ranger!", style: "say", status: "approved", source: "Brian 2026-11-28 (\"Love 1,2,3,4\", number 2) and 2026-12-08 (the line stays; docs/DECISIONS.md, Ranger Pip)" })]),
  // Mops, now and then while he stands idle (mops-goating.js). Brian asked for the egg (t88u: "there should be an Easter egg
  // where mops says “I'm goating in space” and it should be unexpected and funny, and obvious"); on 2026-12-08 (Snack Quest
  // Chat) he picked "Rare, at random" and the words "I'm goating in space."
  goating: Object.freeze([Object.freeze({ who: "mops", text: "I'm goating in space.", style: "say", status: "approved", source: "Brian 2026-12-08, Snack Quest Chat: \"Rare, at random\" (his ask t88u: Mops says \"I'm goating in space\")" })]),
  // Back in the room after the bath flashback, Squatch at the bucket (egg-bucket.js; the bucket glows while it is up).
  // One of the 17 lines removed by accident in 29e72eb5 (the old home room's mop bucket, PULL · bucket). Brian 2026-12-08,
  // Snack Quest Chat, picking from docs/BRIAN-ASKS-OPEN.md N17: "1, 2, 13, 14, 16" (this is 2), word for word.
  bucketAfter: Object.freeze([
    Object.freeze({ who: "sq", text: "My baby bed! A mop bucket. Still smells like lemons.", style: "say", status: "approved", source: "Brian 2026-12-08, Snack Quest Chat: \"1, 2, 13, 14, 16\" (N17, the removed hall jokes; this is 2), the original words from commit 2dfe6ffc" }),
  ]),
  // card night, a poke on the bartender's cards in the cutaway (Brian 2026-11-29, exact words; the guard, then the third player, t238u/t239u; he was Lou, now the party guest, 2026-12-12)
  poker: Object.freeze([
    Object.freeze({ who: "guard", text: "A royal flush, right after four aces?", style: "say", status: "approved", source: "Brian 2026-11-29/30: \"Keep the lines as is, don't remove four aces\"" }),
    Object.freeze({ who: "guard", text: "That's like getting hit by lightning while holding a winning lottery ticket.", style: "say", status: "approved", source: "Brian 2026-11-29/30: \"Keep the lines as is, don't remove four aces\"" }),
    Object.freeze({ who: "tourist", text: "And trusting a fart and it turning out okay.", style: "say", status: "approved", source: "Brian 2026-11-29/30: \"Keep the lines as is, don't remove four aces\"" }),
  ]),
});

/** Story order of the Chapter 1 secrets (the tally and the hints walk this list). */
// (pip, Brian 2026-12-08, is last: the newest secret. Its found name "Ranger Pip" is approved; it has no picture words or riddle yet
// (no new words without Brian's yes), so the Secrets list shows no picture card for it; see docs/DECISIONS.md)
export const EGG_ORDER = Object.freeze(["crate", "potato", "bucket", "kick", "tape", "drawing", "poster", "cards", "pip"]);
export const EGG_TOTAL = EGG_ORDER.length;

/**
 * The tally card's own words (src/modules/egg-found.js). All NEW, pending Brian's yes.
 *   count      "Easter eggs found: N of 9" (`n` is filled in).
 *   all        the same line when N is 4 (it already says so); no button then.
 *   button     "HINT · egg"
 *   hints      one line per egg, shown in story order for the next egg not yet found.
 */
export const EGG_TALLY_LINES = Object.freeze({
  count: Object.freeze({ id: "egg-tally-count", who: "hud", text: "Secrets {n} / {total}", label: "Secrets", status: "approved", source: "Brian 2026-11-29 4:33 PM: one list called Secret finds, it just counts, no points" }),
  button: Object.freeze({ id: "egg-tally-hint", who: "button", text: "HINT \u00b7 secret", status: "retired", source: "Brian 2026-11-29, pick B removed the HINT button (renamed with Secret finds; the game's VERB \u00b7 thing buttons)" }),
  hints: Object.freeze({
    crate: Object.freeze({ id: "egg-hint-crate", who: "hint", text: "Someone left a message where Squatch sleeps.", status: "approved", source: "Brian 2026-11-29: riddles, not easy hints; \"A\" on the secret hints" }),
    potato: Object.freeze({ id: "egg-hint-potato", who: "hint", text: "Leave the party bar empty and see who's left.", status: "approved", source: "Brian 2026-11-29: riddles, not easy hints; \"A\" on the secret hints" }),
    kick: Object.freeze({ id: "egg-hint-kick", who: "hint", text: "Someone snores. Someone has a beard.", status: "approved", source: "Brian 2026-11-29, \"A\" on the secret hints" }),
    bucket: Object.freeze({ id: "egg-hint-bucket", who: "hint", text: "Baby Squatch had a favorite bath. Mops did not.", status: "approved", source: "Brian 2026-11-29, \"C\" (replaces \"Something at home likes attention. Lots of it.\")" }),
    drawing: Object.freeze({ id: "egg-hint-drawing", who: "hint", text: "A crooked photo is hiding something.", status: "approved", source: "Brian 2026-11-29: riddles, not easy hints; \"A\" on the secret hints" }),
    tape: Object.freeze({ id: "egg-hint-tape", who: "hint", text: "Something on a desk remembers a song.", status: "approved", source: "Brian 2026-11-29: riddles, not easy hints; \"A\" on the secret hints" }),
    poster: Object.freeze({ id: "egg-hint-poster", who: "hint", text: "Not everything on the wall stays there.", status: "approved", source: "Brian 2026-11-29: riddles, not easy hints; \"A\" on the secret hints" }),
    cards: Object.freeze({ id: "egg-hint-cards", who: "hint", text: "Know when to hold 'em.", status: "approved", source: "Brian 2026-11-29, t278u/t279u, exact words; 2026-11-30: \"Keep the lines as is, don't remove four aces\"" }),
  }),
});

/**
 * The Secrets list's picture hints (Brian, 2026-11-29, "Yes to all"; egg-hint-cards.js draws them). Each secret not yet found shows a
 * small picture of its place and these big words; its riddle (EGG_TALLY_LINES.hints) shows under them only from the second time
 * the player finishes Chapter 1 with that secret still missing.
 */
const PIC = (id, text) => Object.freeze({ id: "egg-pic-" + id, who: "hint", text, status: "approved", source: "Brian 2026-11-29, \"Yes to all\" (picture hints for the Secret finds card)" });
export const EGG_PICTURE_WORDS = Object.freeze({
  crate: PIC("crate", "SCRATCHED IN"),
  potato: PIC("potato", "HUNGRY, HUNGRY"),
  kick: PIC("kick", "ALPHA"),
  bucket: PIC("bucket", "RUB-A-DUB"),
  tape: PIC("tape", "ON REPEAT"),
  drawing: PIC("drawing", "A LITTLE OFF"),
  poster: PIC("poster", "UNSTUCK"),
  cards: PIC("cards", "ALL IN"),
});
/** The two lines on the card: the first always; the second after the first finish while the riddles are still hidden. */
export const EGG_CARD_LINES = Object.freeze({
  double: Object.freeze({ id: "egg-card-double", who: "hint", text: "DOUBLE TAP TO FIND SECRETS WHILE PLAYING.", status: "approved", source: "Brian 2026-11-29, \"Yes to all\", then \"To find secrets while playing\"" }),
  again: Object.freeze({ id: "egg-card-again", who: "hint", text: "PLAY AGAIN FOR BIGGER HINTS.", status: "approved", source: "Brian 2026-11-29, \"Yes to all\"" }),
});
/** The riddles show from this many finishes of Chapter 1 (counted in saved storage, egg-found.js). */
export const RIDDLES_FROM_FINISH = 2;

/**
 * What each secret is called on the board once found (Secrets row, opened). "Rescued potato" is Brian's own word
 * (2026-11-29) and the other names are his (2026-11-30), all approved.
 */
export const EGG_NAMES = Object.freeze({
  crate: Object.freeze({ text: "Scratched in", status: "approved", source: "Brian 2026-11-30: the names, \"1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'\"" }),
  potato: Object.freeze({ text: "Rescued potato", status: "approved" }),
  bucket: Object.freeze({ text: "Rub-a-dub baby", status: "approved", source: "Brian 2026-11-30: the names, \"1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'\"" }),
  kick: Object.freeze({ text: "Sleepy head-butt", status: "approved", source: "Brian 2026-11-30: the names, \"1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'\"" }),
  drawing: Object.freeze({ text: "A little off", status: "approved", source: "Brian 2026-11-30: the names, \"1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'\"" }),
  tape: Object.freeze({ text: "Baby's song", status: "approved", source: "Brian 2026-11-30: the names, \"1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'\"" }),
  poster: Object.freeze({ text: "Not hats", status: "approved", source: "Brian 2026-11-30: the names, \"1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'\"" }),
  cards: Object.freeze({ text: "The royal flush", status: "approved", source: "Brian 2026-11-29/30: \"Keep the lines as is, don't remove four aces\" (the found name, \"The royal flush\")" }),
  pip: Object.freeze({ text: "Ranger Pip", status: "approved", source: "Brian 2026-12-08 on PR #210, Snack Quest Chat: Pip's name on the secrets board is \"Ranger Pip\"" }),
});

/** The display name of a secret, or "". */
export function eggName(id) {
  return EGG_NAMES[id] ? EGG_NAMES[id].text : "";
}

/** The count line with `n` filled in (0 to the total). */
export function eggTallyCount(n) {
  return EGG_TALLY_LINES.count.text.replace("{n}", String(n)).replace("{total}", String(EGG_TOTAL));
}

/** The hint line for one egg id, or "". */
export function eggHintLine(id) {
  const h = EGG_TALLY_LINES.hints[id];
  return h ? h.text : "";
}
