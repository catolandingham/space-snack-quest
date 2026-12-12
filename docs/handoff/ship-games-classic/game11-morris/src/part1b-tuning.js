
/* =====================================================================
   SHIP GAME 11 (PROPOSED number): NINE MEN'S MORRIS  (Space Snack Quest)
   Put your 9 pieces on the dots, then slide them. Three in a row on a line (a "mill") takes one of the other side's pieces.
   Every number you might want to change is in TUNING.
   ===================================================================== */
const TUNING = {
  // ---- rules ----
  piecesEach: 9,              // pieces each side puts on the board
  flying: true,               // SWITCH: once a side is down to 3 pieces, its pieces may jump ("fly") to any empty dot
  flyAt: 3,                   // ...at this many pieces
  loseAt: 2,                  // a side with this many pieces (on the board plus still to place) loses
  millPiecesSafe: true,       // a piece in a mill can't be taken while the other side has a piece that isn't in a mill
  // the draw rule, so a game can't drag past about 8 minutes:
  drawAfterQuietMoves: 40,    // once everything is placed, this many moves in a row (both sides counted) with no mill = a tie
  drawAfterTotalMoves: 160,   // and no game goes past this many moves in all (placing counts) = a tie
  squatchFirst: true,         // against Mops, Squatch puts the first piece down (PROPOSED)

  // ---- how hard Mops is ----
  // depth = how many moves ahead he looks; mistakeChance = how often he just plays any move;
  // missMillChance = how often, on a "mistake" turn, he doesn't even see his own mill or a block (believable goat moments)
  mopsLevel: 'normal',        // 'easy' | 'normal' | 'hard'   (normal = a kid wins about half the time)
  mops: {
    easy:   { depth: 1, mistakeChance: 0.85, missMillChance: 0.5 },   // kid wins about 8 in 10
    normal: { depth: 2, mistakeChance: 0.70, missMillChance: 0.5 },   // kid wins about half the time
    hard:   { depth: 4, mistakeChance: 0, missMillChance: 0 },        // real lookahead: alpha-beta search 4 moves deep, no slips (a kid almost never wins)
  },

  // ---- speed (milliseconds) ----
  mopsThinkMs: 650,           // Mops "thinks" this long before each move
  moveMs: 280,                // a piece slides (or drops in from the tray) this long
  flyMs: 420,                 // a flying piece hops this long
  millFlashMs: 650,           // the three pieces of a new mill light up this long
  takeMs: 360,                // a taken piece pops off the board this long
  mopsTakeDelayMs: 500,       // after Mops makes a mill, this long before he takes a piece
  endCardDelayMs: 1500,       // after the last move, the board stays this long, then the end card comes up
  endCardTapGuardMs: 450,     // end-card buttons ignore taps this soon after showing
  bubbleMs: 2400,             // how long a speech bubble stays
  squatchReactMs: 1500,       // how long Squatch cheers / facepalms
  mopsReactMs: 1600,          // how long Mops gloats / groans
  fidgetAfterMs: 6000,        // Squatch fidgets with his beard if the player waits this long

  // ---- points reported to the main game ----
  pointsWin: 100,             // beating Mops (in 2 players: Squatch wins)
  pointsPerTake: 10,          // plus this for every piece Squatch takes (counts in a loss or a tie too)

  // ---- sizes (CSS pixels) ----
  boardMargin: 8,
  maxBoard: 720,
  pieceSize: 0.74,            // a piece's width, as a share of the gap between two dots
  traySize: 20,               // the little pieces in the trays (still to place)
  bubbleFont: 18,
  buttonFont: 20,
  titleFont: 34,

  // ---- sound ----
  sound: false,               // off by default (rule: sound starts off). PROPOSED: no sound switch on screen yet; set true to hear it
  volume: 0.22,
};

/* The pieces (PROPOSED ART). Squatch's: brown with a peach paw print. Mops's: white with a dark blue hoof print. No yellow or gold. */
const PIECES = {
  1:    { fill: '#8a5530', rim: '#5e3518', mark: '#f4c39a' },
  '-1': { fill: '#f4f6fb', rim: '#a9b4c6', mark: '#2b3a67' },
};
/* The board (PROPOSED ART): a steel plate on the ship's games shelf, three squares of light-blue track, round dot sockets. */
const BOARD = { plate: '#3a4688', plateIn: '#323d78', track: '#bfe9ff', socket: '#1b2147', socketRim: '#8fdcff' };

/* ---------------------- words (all on-screen text; every one PROPOSED, see WORDS.md) ---------------------- */
const WORDS = {
  title: "NINE MEN'S MORRIS",
  playMops: 'PLAY MOPS',
  twoPlayers: '2 PLAYERS',
  playAgain: 'PLAY AGAIN',
  backToShip: 'BACK TO SHIP',
  youWin: 'YOU WIN!',
  squatchWins: 'SQUATCH WINS!',
  mopsWins: 'MOPS WINS!',
  tie: 'TIE!',
  takeOne: 'MILL! TAKE ONE.',
  fly: '3 LEFT: FLY!',
  // Mops's lines (all under 8 words; no em dashes)
  mStart: 'Three in a row, kiddo. Weeee-eenn-nnttt!',
  mSlide: 'All placed. Now we slide!',
  mMill: 'Chomp! I take that one.',
  mGroan: 'Baaa! Not my piece!',
  mBlock: 'Hey! I wanted that spot.',
  mSmug: 'Three left. Tick tock, kiddo.',
  mFly: 'Three left? Now they fly!',
  mWin: 'Weeee-eenn-nnttt! Goat wins, kiddo!',
  mLose: 'You got me. Good game, kiddo.',
  mTie: 'A tie? Rematch, kiddo!',
};

/* =====================================================================
   CHARACTERS: all drawing of Squatch is in drawSquatch, all drawing of
   Mops is in drawMops. (x, y) = point between the feet, size = height.
   ===================================================================== */
/* @@ART@@ */
