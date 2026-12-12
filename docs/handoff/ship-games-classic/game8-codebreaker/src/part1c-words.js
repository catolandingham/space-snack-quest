
/* ---------------------- words (all on-screen text; every one PROPOSED, see WORDS.md) ---------------------- */
const WORDS = {
  title: 'CODE BREAKER',
  playMops: 'PLAY MOPS',
  twoPlayers: '2 PLAYERS',
  playAgain: 'PLAY AGAIN',
  backToShip: 'BACK TO SHIP',
  check: 'CHECK',
  lockIt: 'LOCK IT',
  ready: 'READY',
  next: 'NEXT',
  youWin: 'YOU WIN!',
  squatchWins: 'SQUATCH WINS!',
  mopsWins: 'MOPS WINS!',
  tie: 'TIE!',
  theCode: 'THE CODE',
  // two players: the hidden-code screens
  mopsMakes: 'MOPS MAKES THE CODE',
  squatchMakes: 'SQUATCH MAKES THE CODE',
  squatchLook: 'Squatch, look away!',
  mopsLook: 'Mops, look away!',
  makeCode: 'Tap 4 lights. Then LOCK IT.',
  passSquatch: 'PASS TO SQUATCH',
  passMops: 'PASS TO MOPS',
  crackIt: 'Crack the code!',
  cracked: 'CRACKED IT!',
  inGuesses: (n) => n === 1 ? 'IN 1 GUESS' : 'IN ' + n + ' GUESSES',
  notCracked: 'NOT CRACKED',
  notCrackedBest: (n) => 'NOT CRACKED · ' + n + (n === 1 ? ' RIGHT SPOT' : ' RIGHT SPOTS'), // PROPOSED: the tie-break when nobody cracks it
  hideForMops: 'HIDE A CODE FOR MOPS',  // PROPOSED: vs Mops, round 2 (Dec 11, 2026)
  squatchName: 'SQUATCH',
  mopsName: 'MOPS',
  // Mops's lines (all under 8 words)
  mStart: 'Crack my code, kiddo. Weeee-eenn-nnttt!',
  mClose: 'Hey! Too close, kiddo!',
  mCold: 'Baaa-ha-ha! Not even warm!',
  mSmug: 'Two guesses left. Tick tock.',
  mWin: 'Weeee-eenn-nnttt! My code stands!',
  mLose: 'You cracked it! Good game, kiddo.',
  // two players
  mStart2: 'My turn to crack. Hmm.',
  mMissed2: 'Baaa. That code beat me.',
  m2Win: 'Weeee-eenn-nnttt! Goat brain wins!',
  mTie: 'A tie? Rematch, kiddo!',
};

/* =====================================================================
   CHARACTERS: all drawing of Squatch is in drawSquatch, all drawing of
   Mops is in drawMops. (x, y) = point between the feet, size = height.
   ===================================================================== */
/* @@ART@@ */
