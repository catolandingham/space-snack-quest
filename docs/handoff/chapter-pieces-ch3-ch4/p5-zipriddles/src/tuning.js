/* =====================================================================
   ZIP'S RIDDLES  (Space Snack Quest, Chapter 3, Phobos, Zip's pretzel stand)
   Every number Brian might want to change. Times are in seconds unless the name says ms.
   The riddles are in ONE list (RIDDLES) just below. Add, change or cut a line there and nothing else needs touching.
   ===================================================================== */
const TUNING = {
  disguiseOn: false,      // the pilot rips the disguise off at the end of Leg 1 (PROPOSED STORY, audit/AUDIT.md): plain Squatch here. true = the goat disguise (no cones then, R1)
  // --- the deal ---
  pretzelsToWin: 10,          // pretzels needed to win the ride (a picked answer = 1, a typed answer = 2)
  typedPretzels: 2,           // pretzels for a right answer that was TYPED instead of picked
  strikesToLose: 3,           // wrong answers (or run-out clocks) before the rover sees Squatch
  coolEvery: 3,               // this many right answers in a row cool the rover down by one strike
  riddleSeconds: 20,          // the clock for ONE riddle (picking or typing). It only runs while a riddle is open.
  // --- which riddles a game uses (easy first, hard last) ---
  deckLevels: [1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3],   // the level (1 easy, 2 medium, 3 hard) of each question in turn
  // --- typing ---
  decoyLetters: 3,            // extra wrong letters mixed in with the answer's letters (tiles total never pass maxTiles)
  maxTiles: 12,
  maxTypeLetters: 10,         // an answer longer than this can only be picked
  // --- points ---
  pointsPerPretzel: 100,
  pointsSpeedMax: 60,         // a quick answer earns up to this many extra points
  pointsPerSpareStrike: 100,  // at a win, for each strike you never used
  pointsWin: 200,
  pointsPerPretzelLost: 50,   // on a loss you still keep this for each pretzel
  // --- the rover (field units, the scene is 400 x 380) ---
  roverBackX: [352, 384],     // where it patrols while it is calm (strikes 0)
  roverX: [346, 318, 296],    // where it waits at strikes 1, 2 and 3 (3 = it has found him)
  coneLength: [70, 120, 200, 238],     // how far its eye reaches at strikes 0, 1, 2, 3
  coneHalf: [0.2, 0.3, 0.36, 0.3],     // how wide the cone opens (radians)
  coneSweep: [0.0, 0.1, 0.12, 0.0],    // how far the cone wobbles side to side
  // --- the feel ---
  pulseAfterMs: 3000,         // a green button that waited this long gets the soft pulse ring
  buttonLockMs: 450,          // a card's buttons ignore taps for this long when it opens (no double tap skipping it)
  minTextPx: 14,
  volume: 0.5,
  lastTickSeconds: 5,         // the clock ticks in the last few seconds
};

/* =====================================================================
   THE RIDDLES. PROPOSED (all of them: every word is new, none comes from the repo).
     q      what Zip asks
     a      the answer, one short word (what typing checks; letters only, no spaces)
     show   how the answer reads on its button and in Zip's reply ("An echo")
     alts   other spellings that also count when typed (the answer itself always counts; "a", "an", "the" are ignored)
     wrong  the two funny wrong buttons
     lvl    1 easy, 2 medium, 3 hard
     right  (optional) Zip's own reply when it is right, instead of the usual one
     echo   true on the echo riddle: Zip makes fun of himself for asking it
   ===================================================================== */
const RIDDLES = [
  // ---------- level 1: easy ----------
  { lvl: 1, echo: true, q: "I speak without a mouth and hear without ears. Shout at me and I shout right back.", a: "echo", show: "An echo", alts: [], wrong: ["A parrot", "A radio"] },
  { lvl: 1, q: "I have two hands but I can't clap. I tick all day, and I'm always telling you you're late.", a: "clock", show: "A clock", alts: [], wrong: ["A drummer", "A spider"] },
  { lvl: 1, q: "I follow you everywhere in the sunshine, but I vanish in the dark.", a: "shadow", show: "A shadow", alts: [], wrong: ["A puppy", "A ghost"] },
  { lvl: 1, q: "I have no doors and no windows, but something alive can break out of me.", a: "egg", show: "An egg", alts: [], wrong: ["A cage", "A rocket"] },
  { lvl: 1, q: "Look at me and you see yourself, but backwards. I hang on the wall and never say a word.", a: "mirror", show: "A mirror", alts: [], wrong: ["A window", "A TV"] },
  { lvl: 1, q: "I have legs but I never walk. You sleep on me every night.", a: "bed", show: "A bed", alts: [], wrong: ["A table", "A horse"] },
  { lvl: 1, q: "I get shorter the longer I stand, and a little flame sits on my head.", a: "candle", show: "A candle", alts: [], wrong: ["A pencil", "A tree"] },
  { lvl: 1, q: "I open up when it rains and close when it stops. You hold me over your head.", a: "umbrella", show: "An umbrella", alts: [], wrong: ["A window", "A cloud"] },
  { lvl: 1, q: "I'm twisted into a knot and sprinkled with salt. Zip sells me by the bagful.", a: "pretzel", show: "A pretzel", alts: [], wrong: ["A donut", "A rope"], right: "Yes! The best snack in the whole galaxy!" },
  { lvl: 1, q: "I change my shape every few days, and I glow at night without being a lamp.", a: "moon", show: "The moon", alts: ["phobos"], wrong: ["A star", "A lamp"] },
  { lvl: 1, q: "I have a space bar, but there's no space inside me. You type on me.", a: "keyboard", show: "A keyboard", alts: [], wrong: ["A spaceship", "A piano"] },
  { lvl: 1, q: "I show you mountains and oceans, and I fold up to fit in your pocket.", a: "map", show: "A map", alts: [], wrong: ["A tent", "A backpack"] },
  { lvl: 1, q: "I come out of the freezer solid and cold. Leave me on the counter and I turn into water.", a: "ice", show: "Ice", alts: ["ice cube", "icecube"], wrong: ["A lemon", "A straw"] },
  { lvl: 1, q: "I have a spine and lots of pages, and I tell stories when you open me.", a: "book", show: "A book", alts: [], wrong: ["A skeleton", "A sandwich"] },
  { lvl: 1, q: "Knock on me before you come in. I have hinges and a handle, but I never answer.", a: "door", show: "A door", alts: [], wrong: ["A cat", "A pizza"] },
  { lvl: 1, q: "I'm full of air and I float up to the ceiling. Poke me and I go BANG.", a: "balloon", show: "A balloon", alts: [], wrong: ["A cloud", "A bubble"] },
  { lvl: 1, q: "I go UP with a roar and fire at my bottom. Everybody counts down before I leave.", a: "rocket", show: "A rocket", alts: [], wrong: ["A kite", "A pigeon"] },
  { lvl: 1, q: "I'm curved, I wear a peel, and monkeys love me.", a: "banana", show: "A banana", alts: [], wrong: ["A boomerang", "An orange"] },
  { lvl: 1, q: "I have horns and a beard, I'll eat almost anything, and I say Baaa.", a: "goat", show: "A goat", alts: [], wrong: ["A sheep", "A cow"], right: "A goat! Like your friend over there!" },
  { lvl: 1, q: "I'm big, hairy and shy, and I leave giant footprints in the forest. Some folks think I'm only a story.", a: "sasquatch", show: "A Sasquatch", alts: ["bigfoot", "squatch", "sasquach", "sasquatche"], wrong: ["A gorilla", "A mop"], right: "Ha! Wait... is that YOU? ...Kidding. Mostly." },
  { lvl: 1, q: "I'm round and cheesy. You cut me into triangles, but I come in a square box.", a: "pizza", show: "A pizza", alts: [], wrong: ["A cookie", "A tire"] },
  { lvl: 1, q: "I jump and pop when I get hot, and you eat me at the movies.", a: "popcorn", show: "Popcorn", alts: [], wrong: ["A frog", "A cricket"] },
  { lvl: 1, q: "I beep, I roll, and I'm full of wires and gears.", a: "robot", show: "A robot", alts: [], wrong: ["A goat", "A skateboard"] },
  { lvl: 1, q: "I show up after the rain. I'm a bridge made of colors, and nobody can walk across me.", a: "rainbow", show: "A rainbow", alts: [], wrong: ["A bridge", "A crayon box"] },
  { lvl: 1, q: "I'm under your feet in every room. Mops spends all day on me.", a: "floor", show: "The floor", alts: [], wrong: ["The ceiling", "A wall"], right: "The floor! Mops knows it well." },
  { lvl: 1, q: "I carry water, I have a handle, and Mops keeps me next to his mop.", a: "bucket", show: "A bucket", alts: ["pail"], wrong: ["A boot", "A hat"] },
  // ---------- level 2: medium ----------
  { lvl: 2, q: "Wood on the outside, a gray stick on the inside. Sharpen me and I get shorter.", a: "pencil", show: "A pencil", alts: [], wrong: ["A twig", "A crayon"] },
  { lvl: 2, q: "We're white, we live in a row, and we hide behind your lips.", a: "teeth", show: "Teeth", alts: ["tooth"], wrong: ["Pearls", "Popcorn"] },
  { lvl: 2, q: "I'm a star you can see in the daytime. Without me, nothing on Earth would grow.", a: "sun", show: "The sun", alts: [], wrong: ["A lamp", "Mars"] },
  { lvl: 2, q: "You can feel me push your hair, but you can never see me. I blow.", a: "wind", show: "The wind", alts: [], wrong: ["A ghost", "A mouse"] },
  { lvl: 2, q: "I come in pairs, and one of me always goes missing in the dryer.", a: "sock", show: "A sock", alts: ["socks"], wrong: ["A shoe", "A twin"] },
  { lvl: 2, q: "I get smaller every time you use me, and I make lots of bubbles.", a: "soap", show: "Soap", alts: [], wrong: ["A pencil", "A balloon"] },
  { lvl: 2, q: "I'm built, not born. I have a carrot for a nose, and I'm gone when it gets hot.", a: "snowman", show: "A snowman", alts: [], wrong: ["A scarecrow", "An igloo"] },
  { lvl: 2, q: "I float in the sky and look like cotton, but I'm full of rain.", a: "cloud", show: "A cloud", alts: [], wrong: ["A sheep", "A marshmallow"] },
  { lvl: 2, q: "I'm lighter than a feather, yet even the strongest kid can't hold me for ten minutes.", a: "breath", show: "Your breath", alts: ["breath"], wrong: ["A balloon", "A sneeze"] },
  { lvl: 2, q: "The more of me you dig up, the bigger I get.", a: "hole", show: "A hole", alts: [], wrong: ["A mountain", "A garden"] },
  { lvl: 2, q: "You can catch me, but you can never throw me. Sneezes spread me.", a: "cold", show: "A cold", alts: [], wrong: ["A ball", "A fish"] },
  { lvl: 2, q: "I have five fingers but no bones, and you wear me when it's chilly.", a: "glove", show: "A glove", alts: ["mitten"], wrong: ["A hand", "A claw"] },
  { lvl: 2, q: "I have an eye but I can't see, and I pull thread behind me.", a: "needle", show: "A needle", alts: [], wrong: ["A hurricane", "A camera"] },
  { lvl: 2, q: "I run, but I have no legs. I have a mouth, but I never eat.", a: "river", show: "A river", alts: [], wrong: ["A car", "A dog"] },
  { lvl: 2, q: "Flip me to decide who goes first. I have a head and a tail, but no body.", a: "coin", show: "A coin", alts: [], wrong: ["A comet", "A snake"] },
  { lvl: 2, q: "I get licked and stuck in the corner of an envelope, then I travel the whole world.", a: "stamp", show: "A stamp", alts: [], wrong: ["A pilot", "A bee"] },
  { lvl: 2, q: "I have twelve months, but I never have a birthday. You hang me on the wall.", a: "calendar", show: "A calendar", alts: [], wrong: ["A clock", "A cake"] },
  { lvl: 2, q: "I have teeth, but I never bite. I hold your jacket shut.", a: "zipper", show: "A zipper", alts: ["zip"], wrong: ["A shark", "A comb"], right: "A zipper! Named after me. Probably." },
  { lvl: 2, q: "I eat wood, I need air, and water is the only thing that scares me.", a: "fire", show: "Fire", alts: [], wrong: ["A goat", "A fish"] },
  { lvl: 2, q: "I'm soft, I sit under your head, and I'm there for all of your dreams.", a: "pillow", show: "A pillow", alts: [], wrong: ["A sandwich", "A hat"] },
  { lvl: 2, q: "I sit on your nose and help you see, but I'm not a bird.", a: "glasses", show: "Glasses", alts: ["glass", "specs", "spectacles", "eyeglasses"], wrong: ["A hat", "A fly"] },
  { lvl: 2, q: "I'm full of holes, yet I hold water. I live by the kitchen sink.", a: "sponge", show: "A sponge", alts: [], wrong: ["A bucket", "A donut"] },
  { lvl: 2, q: "I come right after the lightning. I'm loud, but I can't hurt anyone.", a: "thunder", show: "Thunder", alts: [], wrong: ["A drum", "A siren"] },
  { lvl: 2, q: "I'm a dirty snowball with a long glowing tail, zooming around the Sun.", a: "comet", show: "A comet", alts: [], wrong: ["A firefly", "A broom"] },
  { lvl: 2, q: "I keep your feet on the floor. On Phobos I'm so weak, you could jump over a house.", a: "gravity", show: "Gravity", alts: [], wrong: ["Glue", "Magic"], right: "Gravity! And ours is TINY here. Boing!" },
  { lvl: 2, q: "You need me every minute, but you can't see me. Plants make me.", a: "oxygen", show: "Oxygen", alts: ["o2"], wrong: ["Helium", "Glitter"] },
  { lvl: 2, q: "I'm a mountain with a hot temper. I spit out melted rock.", a: "volcano", show: "A volcano", alts: [], wrong: ["A dragon", "A chimney"] },
  { lvl: 2, q: "I have eighty-eight keys, but I can't open a single door.", a: "piano", show: "A piano", alts: [], wrong: ["A janitor", "A guitar"], right: "A piano! ...Not a janitor. Sorry, Mops." },
  { lvl: 2, q: "I have a trunk but no car, and lots of bark, but I never bite.", a: "tree", show: "A tree", alts: [], wrong: ["An elephant", "A dog"] },
  { lvl: 2, q: "I have a neck but no head, and I hold your drink.", a: "bottle", show: "A bottle", alts: [], wrong: ["A giraffe", "A shirt"] },
  { lvl: 2, q: "I show up when you're asleep. Nobody else can see me, and some of me are scary.", a: "dream", show: "A dream", alts: [], wrong: ["A ghost", "A movie"] },
  { lvl: 2, q: "I fill a whole room but take up no space. Flip a switch and I'm there.", a: "light", show: "Light", alts: [], wrong: ["Smoke", "A balloon"] },
  { lvl: 2, q: "You can make me and you can break me, but you can't hold me.", a: "promise", show: "A promise", alts: [], wrong: ["A plate", "A window"] },
  { lvl: 2, q: "I fall from clouds, I run in rivers, and you can't live a week without me.", a: "water", show: "Water", alts: ["rain"], wrong: ["Milk", "Juice"] },
  { lvl: 2, q: "Twenty-six friends line up in the same order every time. Every word you read is made from us.", a: "alphabet", show: "The alphabet", alts: ["abc", "abcs"], wrong: ["A class", "A train"] },
  { lvl: 2, q: "I'm a tiny room sewn into your pants. You hide snacks in me.", a: "pocket", show: "A pocket", alts: [], wrong: ["A closet", "A hat"] },
  { lvl: 2, q: "I'm loud, I suck up crumbs, and I live in the closet.", a: "vacuum", show: "A vacuum", alts: ["vacuum cleaner", "hoover"], wrong: ["A cat", "A hippo"] },
  // ---------- level 3: hard ----------
  { lvl: 3, q: "It belongs to you, but everyone else uses it more than you do.", a: "name", show: "Your name", alts: ["name"], wrong: ["A bike", "A shadow"] },
  { lvl: 3, q: "If you share me, I stop being me. Everyone has at least one of me.", a: "secret", show: "A secret", alts: [], wrong: ["A joke", "A pretzel"], right: "A secret! ...Not that I'd know anybody with one." },
  { lvl: 3, q: "I'm always ahead of you. You can walk toward me all day and never arrive, and you can't see me yet.", a: "future", show: "The future", alts: [], wrong: ["A wall", "The horizon"] },
  { lvl: 3, q: "I show up once in a minute, twice in a moment, and never in a thousand years. I'm a letter.", a: "m", show: "The letter M", alts: ["letter m", "the letter m"], wrong: ["The letter E", "The letter T"] },
  { lvl: 3, q: "There's one place where \"today\" always comes before \"yesterday\". Where?", a: "dictionary", show: "A dictionary", alts: [], wrong: ["A calendar", "A time machine"] },
  { lvl: 3, q: "I'm a word with five letters. Add two more letters to me and I get SHORTER!", a: "short", show: "Short", alts: [], wrong: ["Small", "Tiny"] },
  { lvl: 3, q: "There's one word that every dictionary spells wrong. Which word?", a: "wrong", show: "Wrong", alts: [], wrong: ["Oops", "Spelling"] },
  { lvl: 3, q: "I have a bottom at my top.", a: "legs", show: "Your legs", alts: ["leg", "your legs"], wrong: ["A hat", "A mountain"] },
  { lvl: 3, q: "I go up every birthday, and I never come back down.", a: "age", show: "Your age", alts: ["age"], wrong: ["A kite", "A balloon"] },
  { lvl: 3, q: "I'm a kind of \"room\" with no doors and no walls. I like to grow in the dark.", a: "mushroom", show: "A mushroom", alts: [], wrong: ["A closet", "A basement"] },
  { lvl: 3, q: "I begin with the letter T and end with the letter T, and I'm usually full of tea.", a: "teapot", show: "A teapot", alts: [], wrong: ["A tent", "A toast"] },
  { lvl: 3, q: "Which snack is named after something that goes around a planet?", a: "moonpie", show: "A moon pie", alts: ["moon pie", "moonpies", "moon pies"], wrong: ["A sun chip", "A star cookie"] },
  { lvl: 3, q: "An astronaut packs her sandwich for the trip in a special ____ box.", a: "launch", show: "A launch box", alts: ["lunch", "launch box", "lunch box", "launchbox", "lunchbox"], wrong: ["A moon boot", "A helmet"], right: "A launch box! Lunch box! Both! Ha!" },
  { lvl: 3, q: "I'm a band that never plays music. You stretch me.", a: "rubber", show: "A rubber band", alts: ["rubber band", "rubberband", "band"], wrong: ["A drum", "A choir"] },
  { lvl: 3, q: "Say my name and I disappear.", a: "silence", show: "Silence", alts: ["quiet"], wrong: ["A whisper", "A bubble"] },
  { lvl: 3, q: "Pull on me and I get tighter. Shoelaces and ropes are full of me.", a: "knot", show: "A knot", alts: [], wrong: ["A spring", "A magnet"] },
  { lvl: 3, q: "I have steps, but I never take a single one.", a: "stairs", show: "Stairs", alts: ["stair", "steps", "staircase", "ladder"], wrong: ["A snail", "An elevator"] },
  { lvl: 3, q: "I'm what's left when you turn out the light, and one flashlight scares me away.", a: "darkness", show: "Darkness", alts: ["dark", "the dark"], wrong: ["A shadow", "A cave"] },
];

/* =====================================================================
   EVERY WORD ON SCREEN (all PROPOSED; WORDS.md lists them the same way). {a} is filled in with the answer.
   ===================================================================== */
const WORDS = {
  // the opening, one card at a time (each waits for NEXT)
  intro: [
    { who: "zip", text: "Whoa! A Squatch! ...Pretzel?" },
    { who: "mops", text: "He's with me. We need a ride to Mars." },
    { who: "zip", text: "Mars? Maybe! Beat my riddles first." },
    { who: "zip", text: "Wrong answers get LOUD. That rover hates LOUD." },
  ],
  next: "NEXT",
  go: "GO",
  // Zip, when a riddle is right
  right: ["Ha! Right!", "Yes! Take a pretzel!", "Correct! Rude, how smart.", "Ooh, nice one!", "Right again! I'm impressed.", "You got it! My best one, wasted."],
  rightTyped: ["You TYPED it?! Take TWO!", "No buttons needed? Show-off! Two!", "Spelled it yourself! Double pretzel!"],
  // Zip, when a riddle is wrong ({a} = the right answer)
  wrong: ["NOPE! It was {a}!", "Ha! Wrong! It's {a}!", "So close! ...Not really. It was {a}!", "Whoops! It was {a}! And LOUD!"],
  timeout: ["Time's up! It was {a}!", "Too slow! It was {a}!"],
  // the echo riddle: Zip makes fun of himself for asking one so obvious
  echoPre: "Ugh, the echo riddle? So obvious! Come on, Zip. ...Fine. Here it is.",
  echoRight: "Of course you got it. It's the ECHO one. I'm so embarrassed.",
  echoWrong: "You missed the echo one?! It's an ECHO! ...Okay, I'm embarrassed for both of us.",
  echoTimeout: "Time! It's an echo! The EASY one! I'm so embarrassed.",
  // the rover, when it nears (a mark over its head, no words)
  typeIt: "TYPE IT · 2×",
  choices: "CHOICES",
  sayIt: "SAY IT",
  del: "DEL",
  // end cards
  winTitle: "ZIP IS IMPRESSED!",
  winZip: "Sure, if you help me first. My star map's locked in the old temple.",
  loseTitle: "OUT OF RIDDLES!",          // PROPOSED: the only way to lose now is to run out of riddles (a lockup restarts the section instead)
  loseMops: "Zip is out of riddles, kiddo. Again?",
  lockupCause: "A rover saw Squatch on the pad. Security caught him.",   // the repo's CAPTURES.rover1.cause
  lockupRover: "A rug with legs? Rugs get ROLLED UP!", lockupSquatch: "Mmmf! (Rolled all the way back!)", lockupRover2: "...Resuming patrol.",   // the repo's CAPTURES.rover1.joke
  lockupCaption: "Seen from the pad.",     // PROPOSED caption (the repo has none for the rover)
  tryAgain: "TRY AGAIN",
  pointsLabel: "Points",
  playAgain: "PLAY AGAIN",
  backToStory: "BACK TO THE STORY",
  skip: "SKIP",
  standaloneEnd: "Back to the story here.",
};
