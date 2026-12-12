
/* =====================================================================
   SHIP GAME 10: REVERSI  (Space Snack Quest)   (the number 10 is PROPOSED)
   An 8x8 snack tray. Put a cookie down so the other side's cookies sit in a
   straight line between two of yours: they flip over to your side.
   No move? Pass. When nobody can move, whoever has more cookies wins.
   Squatch's cookies are chocolate side up; Mops's are vanilla-frosting side up.
   Every number you might want to change is in TUNING.
   ===================================================================== */
const TUNING = {
  // ---- rules ----
  boardSize: 8,               // the tray is boardSize x boardSize (even numbers only; 6 makes a quicker game)
  firstTurn: 'squatch',       // who puts the first cookie down in a game against Mops: 'squatch' or 'mops'

  // ---- how hard Mops plays ----
  mopsLevel: 'normal',        // 'easy' | 'normal' | 'hard'   (normal = a kid wins about half the time)
  mops: {
    // giftChance = how often he slips and puts his cookie right next to an empty corner (when he can), which hands you that corner;
    // randomChance = how often he just puts a cookie on any square he may;
    // otherwise he looks `depth` moves ahead: 1 = he likes corners and edges, hates the squares next to an empty corner;
    //   4 = real lookahead: an alpha-beta search 4 moves deep (his move, yours, his, yours), scoring corners, edges and how many moves each side has.
    // solveAt = with this many empty squares or fewer, the search goes right to the last cookie (he plays the ending perfectly).
    // noise = how fuzzy his liking is at depth 1 (bigger = more mistakes)
    easy:   { giftChance: 0.2, randomChance: 1.0, depth: 1, noise: 30 },                // kid wins about 8 in 10
    normal: { giftChance: 0.12, randomChance: 0.52, depth: 1, noise: 12 },              // kid wins about half the time
    hard:   { giftChance: 0.0, randomChance: 0.0, depth: 4, solveAt: 9, noise: 0 },     // real lookahead, no slips: a kid almost never wins
  },

  // ---- speed (milliseconds) ----
  dropMs: 260,                // the new cookie dropping onto its square
  flipMs: 300,                // one cookie flipping over
  flipStaggerMs: 90,          // each cookie further along the line starts flipping this much later
  mopsThinkMs: 750,           // Mops leans in this long before he puts his cookie down
  mopsPassMs: 1500,           // when Mops has no move, he says so, and after this beat it is your turn again
  overDelayMs: 1600,          // beat after the last cookie (the full tray shown) before the end card
  endCardTapGuardMs: 450,     // end-card buttons ignore taps this soon after showing (no accidental taps)
  pulseAfterMs: 3000,         // a green button that has waited this long for a tap gets the game's soft pulsing ring
  bubbleMs: 2300,             // how long a speech bubble stays
  squatchReactMs: 1500,       // how long Squatch cheers / facepalms
  mopsReactMs: 1600,          // how long Mops gloats / groans
  fidgetAfterMs: 6000,        // Squatch fidgets with his beard if the player waits this long
  wiggleMs: 320,              // a tap on a square you can't use: a short red edge

  // ---- when Mops talks ----
  bigFlip: 4,                 // flipping this many cookies or more in one go gets a groan (or a gloat)
  smugEmpties: 14,            // Mops gets smug (once a game) when this few squares are left...
  smugLead: 8,                // ...and he is ahead by this many cookies
  hintMoves: 2,               // the one short line under the tray shows until this many cookies have been put down

  // ---- points reported to the main game (PROPOSED) ----
  pointsWin: 100,
  pointsTie: 50,
  pointsPerCookie: 1,         // each chocolate cookie on the tray at the end (counts win, tie or lose)

  // ---- sizes (CSS pixels) ----
  margin: 10,
  maxCell: 66,                // biggest a square may get
  minCell: 44,                // smallest (it is a tap target)
  sidePanelMin: 240,          // landscape: width kept for Mops and Squatch beside the tray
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
  title: 'REVERSI',
  playMops: 'PLAY MOPS',
  twoPlayers: '2 PLAYERS',
  playAgain: 'PLAY AGAIN',
  backToShip: 'BACK TO SHIP',
  youWin: 'YOU WIN!',
  squatchWins: 'SQUATCH WINS!',
  mopsWins: 'MOPS WINS!',
  tie: "IT'S A TIE!",
  hint: "Trap Mops's cookies between yours to flip them.",
  noMoves: 'NO MOVES!',
  pass: 'PASS',
  // Mops's lines (all under 8 words; 10 lines)
  mStart: 'Your move, kiddo. Weeee-eenn-nnttt!',
  mBigFlip: 'Hey! Those were my cookies!',
  mCorner: 'Not my corner, kiddo!',
  mGloat: 'Flip, flip, flip! Baaa-ha-ha!',
  mPass: 'No moves? Your turn, kiddo.',
  mStuck: "Ha! You're stuck, kiddo!",
  mSmug: 'Almost all frosting now!',
  mWin: 'Weeee-eenn-nnttt! All frosting, all mine!',
  mLose: 'More cookies than me. Good game, kiddo.',
  mTie: "A tie? Let's call it snack time.",
};

/* =====================================================================
   CHARACTERS: all drawing of Squatch is in drawSquatch, all drawing of
   Mops is in drawMops. (x, y) = point between the feet, size = height.
   ===================================================================== */
/* @@ART@@ */
