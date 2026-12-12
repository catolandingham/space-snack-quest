
/* =====================================================================
   SHIP GAME 12: YACHT  (Space Snack Quest)       (the number 12 is PROPOSED)
   The old public-domain dice game: 5 dice, up to 3 rolls a turn, keep the
   dice you like, then fill one row of the score sheet. Most points wins.
   Every number you might want to change is in TUNING.
   ===================================================================== */
const TUNING = {
  // ---- rules ----
  // the rows on the score sheet, top to bottom. Pick any of:
  //   'ones' 'twos' 'threes' 'fours' 'fives' 'sixes'  (add up that number)
  //   'full' (3 + 2: add all), 'four' (4 the same: add those 4), 'run' (5 in a row: 30),
  //   'little' (1 to 5: 30), 'big' (2 to 6: 30), 'choice' (ANY: add all), 'yacht' (5 the same: 50)
  // The classic 12 rows (Brian, Dec 11, 2026: "the classic versions"). More than 8 rows: the sheet splits into two halves side by side
  // (1s to 6s on the left, the rest on the right) so every row stays a 44 px tap target.
  categories: ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'full', 'four', 'little', 'big', 'choice', 'yacht'],
  rounds: 12,                 // turns each (classic: one per row). Must not be more than the rows
  rollsPerTurn: 3,
  runPoints: 30,
  yachtPoints: 50,
  firstTurn: 'squatch',       // vs Mops: who rolls first ('squatch' | 'mops')

  // ---- how hard Mops is ----
  // smartKeep = chance he thinks ahead about which dice to keep (otherwise he keeps his most common number);
  // smartPick = chance he saves a row for later instead of taking the biggest number now; slip = chance of a silly move;
  // ev = real expected-value play: with 2 rolls left he works out the average score of every keep over both rolls still to come.
  mopsLevel: 'normal',        // 'easy' | 'normal' | 'hard'   (normal = a kid wins about half the time)
  mops: {
    easy:   { smartKeep: 0.0, smartPick: 0.0, slip: 0.45 },             // kid wins about 3 in 4
    normal: { smartKeep: 0.3, smartPick: 0.3, slip: 0.1 },              // kid wins about half the time
    hard:   { smartKeep: 1.0, smartPick: 1.0, slip: 0.0, ev: true },    // expected-value play every roll: kid wins about 1 in 4
  },

  // ---- speed (milliseconds) ----
  rollMs: 650,                // the dice tumble
  mopsLookMs: 750,            // Mops looks at his dice before he keeps some
  mopsKeepMs: 260,            // between each die Mops keeps
  mopsPickMs: 900,            // Mops leans in before he picks a row
  afterScoreMs: 900,          // the new score glows, then the next turn
  endCardDelayMs: 1300,       // after the last row is filled, then the end card
  endCardTapGuardMs: 450,     // end-card buttons ignore taps this soon after showing
  bubbleMs: 2400,             // how long a speech bubble stays
  squatchReactMs: 1500,
  mopsReactMs: 1600,
  fidgetAfterMs: 6000,        // Squatch fidgets with his beard if the player waits this long
  pulseAfterMs: 3000,         // ROLL gets the real game's soft ring after waiting this long
  bigScore: 25,               // a score this big makes the other one groan
  smugRoundsLeft: 2,          // Mops gets smug when he leads with this many rounds left

  // ---- points reported to the main game ----
  pointsWinBonus: 0,          // when Squatch wins: his sheet total plus this

  // ---- sizes (CSS pixels) ----
  boardMargin: 10,
  maxBoardW: 460,
  rowH: 46,                   // a score-sheet row (squeezed to 44 if needed; never less on purpose)
  rowHMin: 44,
  die: 60,                    // one die (phone); bigger on an iPad
  sidePanelMin: 250,
  sidePanelMax: 360,
  bubbleFont: 18,
  buttonFont: 20,
  titleFont: 34,

  // ---- sound ----
  sound: false,               // off by default (rule: sound starts off). PROPOSED: no sound switch on screen yet; set true to hear it
  volume: 0.22,
};
