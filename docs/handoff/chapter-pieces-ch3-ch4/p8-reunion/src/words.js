/* ---------- every word on screen (all PROPOSED unless marked REPO; see WORDS.md) ---------- */
const WORDS = {
  go: "GO",
  nextDance: "NEXT DANCE",
  danceOf: (n) => "DANCE " + n + " OF 4",
  leaders: ["MOM", "DAD", "MOM + DAD", "EVERYONE"],
  watch: "WATCH", yourTurn: "YOUR TURN", countIn: "GET READY",
  moves: { left: "LEFT", right: "RIGHT", up: "UP", spin: "SPIN" },
  // what the family says before each dance (one bubble, over the one speaking)
  intro: ["Copy me, sweetie!", "My turn! Keep up, Harry!", "Together now!", "All of us! One more!"],
  introWho: ["mom", "dad", "mom", "mops"],
  // short lines during a dance
  cheer: ["Yes!", "That's my boy!", "Look at him go!", "Perfect!"],
  cheerWho: ["mom", "dad", "mom", "dad"],
  oops: ["Whoops!", "Almost!", "Try again, sweetie!"],
  oopsWho: ["mom", "dad", "mom"],
  mopsBaa: "Baaa!",
  // dance results
  danceDone: ["Dance 1 done!", "Dance 2 done!", "Dance 3 done!", "Dance 4 done!"],
  doneLine: ["Again! Faster!", "Wait till you see this one.", "Mops, you too!", ""],
  doneLineWho: ["mom", "dad", "mom", "mom"],
  // the end
  winTitle: "ALL TOGETHER!",
  winMops: "Weeee-eenn-nnttt!",          // REPO: Mops's own word
  winSquatch: "Best night ever!",
  winMom: "Our Harry.",
  loseTitle: "TANGLED UP!",
  loseMom: "Shake it off, sweetie.",
  loseMops: "Again, kiddo?",
  cakesSign: "CAKES",
  pointsLabel: "Points", heartsLabel: "Hearts",
  playAgain: "PLAY AGAIN", backToStory: "BACK TO THE STORY", skip: "SKIP",
  perfect: "PERFECT", standaloneEnd: "Back to the story here.",
};
