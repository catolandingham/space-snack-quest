/* =====================================================================
   THE END  (Space Snack Quest, Chapter 4, the closing pictures and the credits)
   Every number Brian might want to change, then THE CREDITS LIST (fill it in: it is just a list of lines).
   ===================================================================== */
const TUNING = {
  creditsSpeed: 42,           // how fast the credits roll, in screen pixels a second
  dragScroll: true,           // a finger or mouse can drag the credits up and down
  endCardAfter: 0.6,          // the last picture's own THE END words come up this long after you tap NEXT (then they wait for a tap)
  finishCardAfter: 0.8,       // the credits' last line stops, then this long later the PLAY AGAIN card comes up (it waits for a tap)
  pointsForFinishing: 0,      // points BACK TO THE STORY reports (the game keeps its own stars, so 0)
  disguiseOn: false,          // false = Squatch has no goat disguise (the repo's Chapter 4 has it off). true = jacket, horns, beard.
  guestHeights: { teal: 150, camera: 146, backpack: 150, stilt: 190, octopus: 132, robot: 140 }, // the approved guests, in picture units (Squatch is 98)
  volume: 0.6,                // overall loudness (0 to 1)
  musicBpm: 66,               // the little music-box tune under the pictures
  minTextPx: 14,              // no words smaller than this
  pulseAfterMs: 3000,         // a green button that has waited this long gets the game's soft pulsing ring
};
/* ---------- THE CREDITS: edit this list. One line each, top to bottom. ----------
   t: "title" (big), "head" (a heading), "line" (plain), "gap" (space), "cast" (a drawn character + a name; who: squatch, mops, mom, dad, guests, zipship),
   "note" (a small grey line; a hint to you, delete it). Anything in [square brackets] is a blank for you to fill in. */
const CREDITS = [
  { t: "title", text: "SPACE SNACK QUEST" },
  { t: "gap" },
  { t: "head", text: "A game by" },
  { t: "line", text: "[YOUR NAME]" },
  { t: "gap" },
  { t: "head", text: "Story" },
  { t: "line", text: "[NAMES]" },
  { t: "head", text: "Art" },
  { t: "line", text: "[NAMES]" },
  { t: "head", text: "Building the game" },
  { t: "line", text: "[NAMES]" },
  { t: "gap" },
  { t: "head", text: "Starring" },
  { t: "cast", who: "squatch", text: "Squatch (Harry)", role: "[WHO GAVE HIM HIS VOICE]" },
  { t: "cast", who: "mops", text: "Mops", role: "[WHO GAVE HIM HIS VOICE]" },
  { t: "cast", who: "mom", text: "Mom", role: "[NAME]" },
  { t: "cast", who: "dad", text: "Dad", role: "[NAME]" },
  { t: "cast", who: "zipship", text: "Zip and his pretzel ship", role: "[NAME]" },
  { t: "cast", who: "guests", text: "And the guests of Stormtop Station", role: "" },
  { t: "gap" },
  { t: "head", text: "Special thanks" },
  { t: "line", text: "[NAMES]" },
  { t: "gap" },
  // The music and sound credits are the game's own Credits screen (src/modules/credits-lines.js), word for word: the licences ask for them as written.
  { t: "head", text: "Music" },
  { t: "line", text: "Main theme: Joe's song, used with permission" },
  { t: "line", text: "Floating in Space and Stormtop-Sylvania: Brian's songs, made with Suno" },
  { t: "line", text: "\"Carefree\", \"Der Kleber Sting\", \"Funky Chunk\", \"Lobby Time\", \"Morning\", \"Odyssey\", \"Rainbows\", \"Reawakening\", \"Run Amok\", \"Sneaky Snitch\" Kevin MacLeod (incompetech.com)" },
  { t: "line", text: "Licensed under Creative Commons: By Attribution 4.0 License, http://creativecommons.org/licenses/by/4.0/" },
  { t: "line", text: "Mops's hum: recorded for the game by a family member, used with permission" },
  { t: "head", text: "Sounds" },
  { t: "line", text: "\"Impact Sounds\" by Kenney (www.kenney.nl), CC0" },
  { t: "line", text: "Goat bleat: \"Herd of goats bleating\" by stephan, Wikimedia Commons, public domain" },
  { t: "line", text: "Party crowd: \"Crowd of 50-60 People #1\" by Joseph SARDIN, BigSoundBank.com, CC0" },
  { t: "line", text: "Voices: \"Dialog vocal samples\", OpenGameArt.org, CC0" },
  { t: "gap" },
  { t: "title", text: "Thanks for playing!" },
  { t: "gap" },
];
