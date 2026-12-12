/* Every word on screen. All PROPOSED until Brian approves them. (repo) marks the repo's own words. */
const WORDS = {
  card: "Next stop: Phobos, the little moon right by Mars.", // PROPOSED. Repo: the route board's "NEXT STOP: PHOBOS (moon of Mars)" (30-ch3.js p6) and L15 "Phobos is named as the little moon by Mars"
  ok: "OK",
  skip: "SKIP · trip",          // the repo's SKIP words are "SKIP · thing" (skip.js); same as Leg 1
  nameSq: "Squatch", nameMops: "Mops", // the name tags over the bubbles (the repo's names)
  next: "NEXT",
  walkAway: "WALK AWAY",
  done: "DONE",
  talk: [ // PROPOSED. The beat: Chapter 2's soup note ("THE GUARDIANS FOUND ME IN SPACE!", which Mops secretly wrote), the worry that Mars is big and they don't know where to look, and a joke about the dishes and the pots. Hopeful, never sure.
    ["sq", "Mops! The Guardians found me in space!", "cheer"],
    ["mops", "...Imagine that, kiddo.", "think"],            // (he wrote that note himself; the repo's "...Eat up, kiddo." tone)
    ["sq", "But Mars is SO big.", "worry"],
    ["mops", "One stop at a time.", "talk", "beardoff"],   // Squatch takes the itchy beard off and holds it
    ["sq", "My paws still smell like dish soap.", "facepalm"],
    ["mops", "My beard smells like pots.", "gloat"],       // (Chapter 2: he scrubbed the greasy pot with his beard)
  ],
  board: "The board says Phobos. Then Mars.",     // (repo, 20-ch2.js line 1570, Mops's last line of Chapter 2)
  gauge: "We filled the tank. That's our ticket.", // PROPOSED (Chapter 2: Mops pays Rusty, "Full tank.", then they board)
  spot: "Old habits, kiddo.",                      // PROPOSED: he scrubs a soup spill with his beard
  bleat: "Weeee-eenn-nnttt!",                      // his bleat, as on Leg 1
  gameWon: "Beginner's luck again, kiddo.",        // PROPOSED
  gameLost: "The goat stays champion!",            // PROPOSED (same as Leg 1)
  donePlaying: "DONE PLAYING",
  standaloneEnd: "Leg 2 is done.",
  playAgain: "PLAY AGAIN",
};

/* The shelf: Leg 2 adds three games, newest at the front (top of the list, left of the shelf). A real game plugs in by putting its
   startShipGame into window.SHIP_GAMES[id] (or startLeg's opts.games[id]); until then the slot runs the stub (name + DONE). */
const SHIP_GAME_SLOTS = [
  { id: "crazyeights", folder: "game8-crazyeights", name: "CRAZY EIGHTS", color: "#db2777", icon: "eights" },     // PROPOSED name; shelf game 9 (folder number PROPOSED)
  { id: "codebreaker", folder: "game8-codebreaker", name: "CODE BREAKER", color: "#4338ca", icon: "code" },       // PROPOSED name
  { id: "hidesnacks", folder: "game7-hidesnacks", name: "HIDE THE SNACKS", color: "#8b5a2b", icon: "hide" },      // PROPOSED name
  { id: "tictactoe", folder: "game1-tictactoe", name: "TIC-TAC-TOE", color: "#e5533d", icon: "ttt" },
  { id: "connect4", folder: "game2-connect4", name: "STACK FOUR", color: "#3d7be0", icon: "c4" },
  { id: "mancala", folder: "game3-mancala", name: "MANCALA", color: "#2fae6b", icon: "mancala" },
  { id: "checkers", folder: "game4-checkers", name: "CHECKERS", color: "#8b5cf6", icon: "checkers" },
  { id: "dots", folder: "game5-dots", name: "DOTS AND BOXES", color: "#14a3b8", icon: "dots" },
  { id: "backgammon", folder: "game6-backgammon", name: "BACKGAMMON", color: "#c2410c", icon: "bg" },
];
// where the soup spill is on the floor (share of the floor: across, then front-to-back)
const SPOT_NX = 0.5, SPOT_NY = 0.86;

