
/* =====================================================================
   SHIP GAME 7: HIDE THE SNACKS  (Space Snack Quest)
   Each side hides 5 snack crates in an 8x8 cargo hold, then they take turns
   tapping a square in the other side's hold. Find every crate first to win.
   Every number you might want to change is in TUNING.
   ===================================================================== */
const TUNING = {
  // ---- rules ----
  gridSize: 8,                // the cargo hold is gridSize x gridSize squares
  crates: [5, 4, 3, 3, 2],    // crate lengths (each crate is 1 square wide)
  firstTurn: 'squatch',       // who shoots first in a game against Mops: 'squatch' or 'mops'
  extraShotOnHit: false,      // PROPOSED: false = strictly one tap each; true = a hit earns another tap
  startShuffled: true,        // PROPOSED: your crates start already hidden at random; move them or tap READY

  // ---- how hard Mops plays ----
  mopsLevel: 'normal',        // 'easy' | 'normal' | 'hard'   (normal = a kid wins about half the time)
  mops: {
    // smartChance = how often he really thinks (counts every way the crates that are left could still fit, taps the likeliest square);
    // otherwise: followHitChance = how often he remembers to tap next to a hit he hasn't finished off; else he taps any square at random
    easy:   { smartChance: 0.00, followHitChance: 0.25 },   // kid wins about 8 in 10
    normal: { smartChance: 0.12, followHitChance: 0.55 },   // kid wins about half the time
    hard:   { smartChance: 1.00, followHitChance: 1.00 },   // real probability targeting every tap: kid wins about 1 in 6
  },

  // ---- speed (milliseconds) ----
  shotMs: 420,                // the little scanner dropping onto a square
  afterKidShotMs: 750,        // beat after your tap before Mops takes his turn
  mopsThinkMs: 650,           // Mops leans in this long before he taps
  afterMopsShotMs: 450,       // beat after Mops's tap before it is your turn again
  labelMs: 1000,              // how long "HIT!", "MISS" and "CRATE SUNK!" float
  overDelayMs: 1500,          // beat after the last crate is found (all crates shown) before the end card
  endCardTapGuardMs: 450,     // end-card buttons ignore taps this soon after showing (no accidental taps)
  pulseAfterMs: 3000,         // a green button that has waited this long for a tap gets the game's soft pulsing ring
  bubbleMs: 2300,             // how long a speech bubble stays
  squatchReactMs: 1500,       // how long Squatch cheers / facepalms
  mopsReactMs: 1600,          // how long Mops gloats / groans
  fidgetAfterMs: 6000,        // Squatch fidgets with his beard if the player waits this long
  smugWhenCratesLeft: 1,      // Mops gets smug when Squatch has this many crates left (and Mops is ahead)

  // ---- points reported to the main game ----
  pointsWin: 100,
  pointsPerCrate: 10,         // each Mops crate Squatch sinks (counts win or lose)

  // ---- sizes (CSS pixels) ----
  margin: 10,
  maxCell: 64,                // biggest a square of the big hold may get
  minCell: 44,                // smallest (it is a tap target)
  ownCellMax: 28,             // the small "your hold" map
  ownCellMin: 16,
  sidePanelMin: 240,          // landscape: width kept for Mops and Squatch beside the holds
  sidePanelMax: 340,
  bubbleFont: 18,
  buttonFont: 20,
  titleFont: 34,
  labelFont: 16,

  // ---- sound ----
  sound: false,               // off by default (rule: sound starts off). PROPOSED: no sound switch on screen yet; set true to hear it
  volume: 0.22,
};

/* ---------------------- words (all on-screen text; every one PROPOSED, see WORDS.md) ---------------------- */
const WORDS = {
  title: 'HIDE THE SNACKS',
  playMops: 'PLAY MOPS',
  twoPlayers: '2 PLAYERS',
  playAgain: 'PLAY AGAIN',
  backToShip: 'BACK TO SHIP',
  youWin: 'YOU WIN!',
  squatchWins: 'SQUATCH WINS!',
  mopsWins: 'MOPS WINS!',
  hideTitle: 'HIDE YOUR CRATES',
  hideHint: 'Tap a crate, then a square. Tap it again to turn it.',
  shuffle: 'SHUFFLE',
  ready: 'READY',
  done: 'DONE',
  imReady: "I'M READY",
  passToSquatch: 'PASS TO SQUATCH',
  passToMops: 'PASS TO MOPS',
  passHide: 'Time to hide your crates.',
  passShoot: 'Your turn to find snacks.',
  noPeeking: 'No peeking!',
  holdMops: "MOPS'S HOLD",
  holdSquatch: "SQUATCH'S HOLD",
  holdYours: 'YOUR HOLD',
  hit: 'HIT!',
  miss: 'MISS',
  sunk: 'CRATE SUNK!',
  // Mops's lines (all under 8 words)
  mHide: "Hide 'em good, kiddo.",
  mStart: 'Find my snacks, kiddo! Weeee-eenn-nnttt!',
  mOw: 'Hey! Paws off my snacks!',
  mYouSank: 'You sank my crate, kiddo!',
  mFound: 'Ha! Found a crunchy one!',
  mISank: 'Sank your crate! Baaa-ha-ha!',
  mSmug: 'One more crate and I win!',
  mWin: 'Weeee-eenn-nnttt! Your snacks are mine!',
  mLose: 'You found them all. Good game, kiddo.',
};

/* =====================================================================
   CHARACTERS: all drawing of Squatch is in drawSquatch, all drawing of
   Mops is in drawMops. (x, y) = point between the feet, size = height.
   ===================================================================== */
/* @@ART@@ */
