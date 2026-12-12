/**
 * The lines Chapter 3 may show, for tests/ch3-playthrough.mjs. Two kinds:
 *   - Lines already in the game (the story's own bubbles in src/game/25-capture.js (the Chapter 3 block at its end), and the old temple's and old pad's lines
 *     that pieces/temple.html and pieces/ramp.html play word for word; tests/ch3-temple.mjs and tests/ch3-ramp.mjs read
 *     them from git history and keep this list honest).
 *   - PROPOSED lines (Zip's found scene, the riddles, Rope Rescue): listed in docs/later/CH3-END-NOTE.md, not yet approved.
 *     They are not listed one by one here; the playthrough accepts only words that are written in that piece's own file.
 * A new line anywhere in the chapter shows up in the playthrough as an odd word until it is added here on purpose.
 */
export const ENGINE_LINES = [
  "Phobos! Mars is RIGHT next door!", "Folks here jump at a Squatch. Keep your head down.", "The address is under the coffee.",
  "My star map's locked in the old temple.", "Door only opens for sunlight. Rovers guard the mirrors.",
  "I'll sing to the rovers.", "You sing, I turn.",
  "My map! You two are something.", "Sasquatches on Mars? Sure, they buy all my pretzels.", "A whole family. Like ME. Singing out loud!",
  "Will you still sing our song there?", "Maybe. They'll have their own songs.", "...", "Ship leaves at sunset. Rovers, load up!",
  "Rover's on the ramp. Go on. Sing it.", "...It's still our song. For now.", "I'll... get some air.", "Whoa. Low gravity.", "MOPS?!",
  "Rovers, cargo hold!", "I'll always come get you.", "...I know, kiddo.",
  "HANDS OFF THE MIRRORS, GOAT.", "Just... dusting.", "Back. Out.",
  "WOOKIE?!", "Just a fuzzy mop! In a barrel. Very fuzzy.", "...Back to the ramp.",
  "Loose rug! ROLL IT UP!", "That's pretzel packing! Back in the barrel, uh, pretzels.",
];
export const TEMPLE_LINES = [
  "You sing, I turn. Echo spot's over there.",
  "HANDS OFF THE MIRRORS, GOAT.", "Just... dusting.", "Back. Out.",
  "They're... WALTZING?!", "One-two-three, one-two-three.",
  "SINGING WELCOME?!", '"Singing welcome." Huh.',
  "Squatch, stay hid. Someone's coming.", "My map! You two are something.",
  "Sasquatches on Mars? Sure, they buy all my pretzels.", "A whole family. Like ME. Singing out loud!",
  "Will you still sing our song there?", "Maybe. They'll have their own songs.", "...",
  "Ship leaves at sunset. Rovers, load up!", "...Huh. Look at that.",
  "Squatch: hide in the echo spot", "Squatch: sing the rovers away from the mirrors", "Mops: turn the first mirror", "Mops: turn the second mirror", "Mops: go out the temple door",
];
export const RAMP_LINES = [
  "Rover's on the ramp. Go on. Sing it.", "...It's still our song. For now.",
  "WOOKIE?!", "Just a fuzzy mop! In a barrel. Very fuzzy.", "...Back to the ramp.",
  "Loose rug! ROLL IT UP!", "That's pretzel packing! Back in the barrel, uh, pretzels.",
  "I'll... get some air.", "Whoa. Low gravity.", "MOPS?!",
  "Rovers, cargo hold!", "I'll always come get you.", "...I know, kiddo.",
  "Squatch: hide in the barrel", "Squatch: get the rover off the ramp", "Squatch: run to the ship", "Squatch: get on board",
  "ZIP'S PRETZELS", "Mars deliveries daily!", "PRETZELS", "EDGE", "ZIP",
];
export const LABELS = [
  "HIDE · barrel", "SING · song", "STOP · singing", "BOARD · ship",
  "HIDE · echo spot", "TURN · mirror", "EXIT · temple", "NO SINGING", "SINGING", "WELCOME", "PHOBOS", "MARS",
];
export const CHROME = ["NEXT", "SKIP", "Squatch", "Mops", "Zip", "Rover", "!", "♪", "Z"];
/** The pieces whose own words are PROPOSED (docs/later/CH3-END-NOTE.md). */
export const PIECE_FILES = ["ch3-found.html", "zipriddles.html", "roperescue.html"];
export const TALLY_WORDS = { never: "Never caught!" };
