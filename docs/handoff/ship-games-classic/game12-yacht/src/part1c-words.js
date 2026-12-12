
/* The snack dice: marshmallow cubes with chocolate-chip spots. No yellow or gold (yellow means "go here"). PROPOSED ART */
const DICE_LOOK = { fill: '#fff3f7', shade: '#f4cddb', chip: '#6b3a22', chipShine: '#a0674a', plate: '#4fa3ff', plateDark: '#2f6fd0' };

/* ---------------------- words (all on-screen text; every one PROPOSED, see WORDS.md) ---------------------- */
const WORDS = {
  title: 'YACHT',
  playMops: 'PLAY MOPS',
  twoPlayers: '2 PLAYERS',
  playAgain: 'PLAY AGAIN',
  backToShip: 'BACK TO SHIP',
  roll: 'ROLL',
  keep: 'KEEP',
  total: 'TOTAL',
  round: (n, of) => 'ROUND ' + n + '/' + of,
  squatchTurn: "SQUATCH'S TURN",
  mopsTurn: "MOPS'S TURN",
  youWin: 'YOU WIN!',
  squatchWins: 'SQUATCH WINS!',
  mopsWins: 'MOPS WINS!',
  tie: 'TIE!',
  squatchName: 'SQUATCH',
  mopsName: 'MOPS',
  // the score-sheet rows (the number rows also show a die)
  cat: { ones: '1s', twos: '2s', threes: '3s', fours: '4s', fives: '5s', sixes: '6s', full: '3 + 2', four: '4 SAME', run: 'RUN',
    little: '1 TO 5', big: '2 TO 6', choice: 'ANY', yacht: 'YACHT!' },
  // Mops's lines (all under 8 words)
  mStart: "Roll 'em, kiddo. Weeee-eenn-nnttt!",
  mYacht: 'Five the same?! Kiddo, how?!',
  mBig: 'Baaa! Lucky dice, kiddo.',
  mZero: 'A zero! Baaa-ha-ha!',
  mGood: 'Goat luck! Watch and learn.',
  mOops: 'Baaa. My dice hate me.',
  mSmug: 'Last rounds, kiddo. I smell victory.',
  mWin: 'Weeee-eenn-nnttt! Goat dice rule!',
  mLose: 'You won! Good game, kiddo.',
  mTie: 'A tie? Rematch, kiddo!',
};

/* =====================================================================
   CHARACTERS: all drawing of Squatch is in drawSquatch, all drawing of
   Mops is in drawMops. (x, y) = point between the feet, size = height.
   ===================================================================== */
/* @@ART@@ */
