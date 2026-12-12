
/* =====================================================================
   SHIP GAME 8: CODE BREAKER  (Space Snack Quest)
   Classic: hide a code of 4 snack lights; crack the other's code in 10 guesses. Fewer guesses wins.
   Every number you might want to change is in TUNING.
   ===================================================================== */
const TUNING = {
  // ---- rules ----
  slots: 4,                   // lights in a code
  colors: 6,                  // how many kinds of snack light there are (up to 6)
  guesses: 10,                // guesses to crack a code (classic: 10), the same for everyone at every level
  repeatsAllowed: true,       // a code may use the same light twice (classic)

  // ---- how hard Mops is (classic game, Brian Dec 11 2026: you crack Mops's code, then Mops cracks yours; fewer guesses wins) ----
  // His code: noRepeatChance = how often it has no light twice (easier); otherwise any code with minRepeats..maxRepeats doubled-up lights.
  // His guessing: smart = the real thing (only guesses that fit every clue, picked by Knuth's minimax: he always cracks it in 5 or fewer);
  //   otherwise he guesses like a kid: full = how often he checks EVERY clue (else only the last `mem` rows), fuzzy = how often
  //   "off by one dot" is close enough, slip = how often he ignores the clues, noRepeat = how often he won't use a light twice.
  mopsLevel: 'normal',        // 'easy' | 'normal' | 'hard'   (normal = a kid wins about half the time)
  mops: {
    easy:   { noRepeatChance: 1.0, minRepeats: 0, maxRepeats: 0, smart: false, full: 0.05, mem: 1, fuzzy: 0.8, slip: 0.2, noRepeat: 0.8 },
    normal: { noRepeatChance: 0.0, minRepeats: 0, maxRepeats: 3, smart: false, full: 0.20, mem: 1, fuzzy: 0.6, slip: 0.10, noRepeat: 0.7 },
    hard:   { noRepeatChance: 0.0, minRepeats: 0, maxRepeats: 3, smart: true },
  },

  // ---- speed (milliseconds) ----
  pegMs: 170,                 // the clue dots pop in one at a time
  afterCheckMs: 250,          // beat after the last clue dot before the next row opens
  endCardDelayMs: 1300,       // after the code is cracked (or the last guess), the code shows, then the card comes up
  endCardTapGuardMs: 450,     // end-card buttons ignore taps this soon after showing (no accidental taps)
  bubbleMs: 2400,             // how long a speech bubble stays
  squatchReactMs: 1500,       // how long Squatch cheers / facepalms
  mopsReactMs: 1600,          // how long Mops gloats / groans
  fidgetAfterMs: 6000,        // Squatch fidgets with his beard if the player waits this long
  pulseAfterMs: 3000,         // the CHECK button gets the real game's soft ring after waiting this long with a full row
  mopsThinkMs: 700,           // Mops cracking: the beat before each guess
  mopsTapMs: 260,             // Mops cracking: between his lights going in
  smugWhenLeft: 2,            // Mops's smug line when this many guesses are left and nobody is close

  // ---- points reported to the main game ----
  pointsWin: 100,             // cracking Mops's code (in 2 players: Squatch wins the match)
  pointsPerSpareGuess: 10,    // plus this for every guess not used

  // ---- sizes (CSS pixels) ----
  boardMargin: 10,
  maxBoardW: 460,
  rowH: 34,                   // a used or waiting row (squeezed to fit if needed)
  rowHNow: 54,                // the row being filled in (taller: its lights are tap targets)
  lightBtn: 52,               // the six snack-light buttons
  sidePanelMin: 250,          // landscape: width kept for Mops and Squatch beside the board
  sidePanelMax: 360,
  bubbleFont: 18,
  buttonFont: 20,
  titleFont: 34,

  // ---- sound ----
  sound: false,               // off by default (rule: sound starts off). PROPOSED: no sound switch on screen yet; set true to hear it
  volume: 0.22,
};

/* The six snack lights. Each has a colour AND a shape, so a colour-blind kid can play. No yellow or gold (yellow means "go here"). PROPOSED ART */
const LIGHTS = [
  { fill: '#e2453c', dark: '#9e2620', shape: 'heart' },
  { fill: '#2f6fe4', dark: '#1b4396', shape: 'square' },
  { fill: '#27b26b', dark: '#167043', shape: 'triangle' },
  { fill: '#8e4fd6', dark: '#5a2d93', shape: 'star' },
  { fill: '#ff6fb5', dark: '#b8407c', shape: 'diamond' },
  { fill: '#f4f6fb', dark: '#9aa6b8', shape: 'circle' },
];
