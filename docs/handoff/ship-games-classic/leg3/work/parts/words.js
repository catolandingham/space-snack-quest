/* Every word on screen. All PROPOSED until Brian approves them. (repo) marks the repo's own words. */
const WORDS = {
  card: "Last stop: Mars, to find Squatch's family.", // PROPOSED. Repo: Chapter 3 ends with Zip's "Sasquatches on Mars? Sure, they buy all my pretzels." and Chapter 4 opens on the Mars dock
  ok: "OK",
  skip: "SKIP · trip",          // the repo's SKIP words are "SKIP · thing" (skip.js); same as Legs 1 and 2
  nameSq: "Squatch", nameMops: "Mops", // the name tags over the bubbles (the repo's names)
  next: "NEXT",
  walkAway: "WALK AWAY",
  done: "DONE",
  talk: [ // PROPOSED. The beat: nearly home. Nerves (will the family like him?), a joke about the goat disguise, and hope ("A whole family. Like ME.", Chapter 3). Mops is glad for him and a little quiet about it.
    ["sq", "Mops, what if they don't like me?", "worry"],
    ["mops", "Who wouldn't, kiddo?", "talk"],
    ["sq", "Will they think I'm a goat?", "think"],
    ["mops", "Only if you bleat.", "gloat", "beardoff"],   // Squatch takes the itchy beard off and holds it
    ["sq", "A whole family. Like ME.", "cheer"],             // (repo: 30-ch3.js, his whisper after Zip's star map)
    ["mops", "...Like you, kiddo.", "think"],               // (quiet: Chapter 3's "...It's still our song. For now.")
  ],
  board: "Zip's star map. Mars, dead ahead.",     // PROPOSED (Chapter 3: Zip gets his star map back from the temple)
  spot: "Still our song, kiddo.",                 // PROPOSED: Squatch hums the sleepy rover back to sleep (Chapter 3: "...It's still our song. For now.")
  barrel: "Shh. Barrels don't talk.",             // PROPOSED: a pretzel barrel like the one he hid in (Chapter 3: "...Did that barrel just talk?")
  bleat: "Weeee-eenn-nnttt!",                      // his bleat, as on Legs 1 and 2
  gameWon: "Lucky paws, kiddo.",                   // PROPOSED (Leg 1: "Beginner's luck, kiddo."; Leg 2: "Beginner's luck again, kiddo.")
  gameLost: "The goat stays champion!",            // PROPOSED (same as Legs 1 and 2)
  donePlaying: "DONE PLAYING",
  standaloneEnd: "Leg 3 is done.",
  playAgain: "PLAY AGAIN",
};

/* The shelf: every ship game, newest at the front (top of the list, left of the shelf). Leg 3 adds three. A real game plugs in by
   putting its startShipGame into window.SHIP_GAMES[id] (or startLeg's opts.games[id]); until then the slot runs the stub (name + DONE). */
const SHIP_GAME_SLOTS = [
  { id: "yacht", folder: "game12-yacht", name: "YACHT", color: "#0369a1", icon: "yacht" },                       // PROPOSED name (new on Leg 3)
  { id: "morris", folder: "game11-morris", name: "NINE MEN'S MORRIS", color: "#be123c", icon: "morris" },        // PROPOSED name (new on Leg 3)
  { id: "reversi", folder: "game10-reversi", name: "REVERSI", color: "#0f766e", icon: "reversi" },               // PROPOSED name (new on Leg 3)
  { id: "crazyeights", folder: "game8-crazyeights", name: "CRAZY EIGHTS", color: "#db2777", icon: "eights" },
  { id: "codebreaker", folder: "game8-codebreaker", name: "CODE BREAKER", color: "#4338ca", icon: "code" },
  { id: "hidesnacks", folder: "game7-hidesnacks", name: "HIDE THE SNACKS", color: "#8b5a2b", icon: "hide" },
  { id: "tictactoe", folder: "game1-tictactoe", name: "TIC-TAC-TOE", color: "#e5533d", icon: "ttt" },
  { id: "connect4", folder: "game2-connect4", name: "STACK FOUR", color: "#3d7be0", icon: "c4" },
  { id: "mancala", folder: "game3-mancala", name: "MANCALA", color: "#2fae6b", icon: "mancala" },
  { id: "checkers", folder: "game4-checkers", name: "CHECKERS", color: "#8b5cf6", icon: "checkers" },
  { id: "dots", folder: "game5-dots", name: "DOTS AND BOXES", color: "#14a3b8", icon: "dots" },
  { id: "backgammon", folder: "game6-backgammon", name: "BACKGAMMON", color: "#c2410c", icon: "bg" },
];
// where the sleeping rover sits on the floor (share of the floor: across, then front-to-back)
const SPOT_NX = 0.5, SPOT_NY = 0.9;

