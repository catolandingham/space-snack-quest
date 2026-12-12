/* =====================================================================
   THE REUNION DANCE  (Space Snack Quest, Chapter 4, Mars port at night)
   Every number Brian might want to change. Times are in seconds unless the name says ms.
   Four dances, each harder. A leader (Mom, Dad, both, then everyone) does a short string of moves; you copy it back on the beat.
   ===================================================================== */
const TUNING = {
  // --- the joy bar (the family's happiness) ---
  meterStart: 50,             // where the joy bar starts, out of 100
  passMeter: 75,              // the joy bar must be at least this when a dance ends, or it flops (the line on the bar)
  gainGood: 6, gainPerfect: 9,// joy for a move on the beat / dead on the beat
  lossMiss: 12,               // joy lost for a move you skipped or hit late/early
  lossWrong: 12,              // joy lost for the wrong move
  lossExtra: 4,               // joy lost for a tap that matches no move during YOUR TURN (tapping along during WATCH is free)
  // --- timing (a phone is slow; kept generous) ---
  goodWindowMs: 170,          // a tap this close to the move's time counts
  perfectWindowMs: 70,        // this close = PERFECT (more joy and points)
  inputLatencyMs: 35,         // taken off every tap (touch screens report taps a little late)
  useAudioLatency: true,      // also take off the speaker's own delay when the browser says what it is
  countInBeats: 4,            // beats of "one, two, three, four" before the first dance starts moving
  endHoldSeconds: 0.7,        // a short pause after the last move before the dance is judged
  // --- the four dances. leader: who shows the moves ("mom", "dad", "both", "all" = Mom, Dad and Mops).
  //     bpm = beats a minute. barBeats = beats in one phrase. slots = steps in a phrase's grid (4 = on the beat, 8 = half beats).
  //     steps = [fewest, most] moves in a phrase. rounds = how many show-and-copy pairs make the dance.
  //     show = how much the picture strip tells you:
  //       "guide" = the whole string is pictured before it is danced, and stays up while you copy
  //       "call"  = each move is pictured as it is danced; the pictures go away when it is your turn (from memory)
  //       "none"  = no pictures: only the dancers' bodies and a ring flash show you the moves
  //     noRepeat = never the same move twice in a row. noAdjacent = never two moves in neighbouring slots.
  dances: [
    { leader: "mom",  bpm: 76,  moves: ["left", "right", "up"],          barBeats: 4, slots: 4, steps: [3, 3], rounds: 3, show: "guide", noRepeat: true,  noAdjacent: true },
    { leader: "dad",  bpm: 88,  moves: ["left", "right", "up", "spin"],  barBeats: 4, slots: 4, steps: [4, 4], rounds: 3, show: "call",  noRepeat: true,  noAdjacent: true },
    { leader: "both", bpm: 96,  moves: ["left", "right", "up", "spin"],  barBeats: 4, slots: 8, steps: [5, 5], rounds: 3, show: "call",  noRepeat: false, noAdjacent: true },
    { leader: "all",  bpm: 104, moves: ["left", "right", "up", "spin"],  barBeats: 4, slots: 8, steps: [6, 6], rounds: 3, show: "none",  noRepeat: false, noAdjacent: false },
  ],
  // --- points ---
  pointsGood: 10, pointsPerfect: 15, pointsComboEvery: 4, pointsComboBonus: 10, pointsDance: 100, pointsPerHeartLeft: 20, pointsWin: 100,
  // --- what PLAY AGAIN does after a flop: true = start again at the dance you flopped on; false = from the first dance ---
  retryFromFlopped: true,
  // --- the look ---
  disguiseOn: false,          // false = Squatch dances without the goat disguise (the repo's Chapter 4 has it off). true = jacket, horns, beard.
  volume: 0.7,                // overall loudness (0 to 1)
  minTextPx: 14,              // no words smaller than this
  moveSeconds: 0.55,          // how long one dance move takes to show
  barkSeconds: 1.6,           // how long a short line during play stays up
  pulseAfterMs: 3000,         // a green button that has waited this long gets the game's soft pulsing ring
  winCardAfter: 2.4,          // the win scene plays this long before its card (which then waits for a tap)
  loseCardAfter: 1.2,
};
