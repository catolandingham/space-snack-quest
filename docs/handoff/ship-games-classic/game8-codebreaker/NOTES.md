# Ship game 8: Code Breaker — notes

File: `codebreaker.html` (one file, plain JavaScript, one canvas, no libraries, nothing loaded from anywhere).
Start: `startShipGame(canvas, { onEnd })` → `onEnd({ won, passed: true, points })`. SKIP → `{ won: false, passed: true, points: 0 }`.
Opened on its own it starts by itself and shows "BACK ON THE SHIP" + "PLAY CODE BREAKER" after it ends (same as the other games).
A host sets `window.SSQ_EMBEDDED = true` first so it doesn't start by itself.
Built from `src/` by `node build.mjs`, which also puts in the shared approved Squatch and Mops art from `../art-port/characters.js`
(byte-for-byte the same as backgammon.html; all character drawing is only in `drawSquatch` and `drawMops`).
Shared code (yellow band, bubble, SKIP, buttons, soft ring, rules card, pause) is the same block as the other games (`shipui/ship-ui.js`,
re-insert with `python3 ../shipui/insert.py codebreaker.html` after a change there, or rebuild).

## How it plays
- Mops hides a code of 4 snack lights from 6 kinds, repeats allowed. You have 10 guesses.
- Tap a light in the tray to put it in the next spot of your guess. Tap a light in your guess to take it out.
  When 4 are in, tap CHECK. Clue dots pop in one by one: a filled dot = right light, right spot; a ring = right light, wrong spot.
- Crack it within the guesses: YOU WIN! Run out: MOPS WINS! The code is shown either way (the caps lift off).
- Two players: Mops's player makes a code behind a "look away" screen, passes, and Squatch's player cracks it. Then they swap.
  Fewer guesses wins (not cracked counts as one more than the limit). Same number = TIE!
  PLAY AGAIN keeps 2 players, and whoever lost cracks first (after a tie, the other one cracks first).

## PROPOSED choices for Brian
- The six snack lights (PROPOSED ART): red with a heart, blue with a square, green with a triangle, purple with a star,
  pink with a diamond, white with a circle. Each has its own shape so colour-blind kids can play. No yellow, gold or orange.
- The code box at the top is a "snack lock": a grey metal box with 4 capped windows ("?") and a little padlock picture (PROPOSED ART).
  Beside it, a key: a filled dot and a ring (pictures only, no words).
- The yellow band goes round the tray of 6 lights while your guess still needs lights; it goes away when the guess is full.
  CHECK is the green go-on button; it gets the real game's soft ring after 3 s of waiting. No yellow anywhere else.
- The CHECK button is dimmed (not hidden) until 4 lights are in.
- Rows: 10 on the board, the one being filled in is taller (its lights are the tap targets) and has a white edge.
- Against Mops there is no "make a code" round for Squatch (the brief: Mops sets the code). Points are only for cracking it.
- Two players: the hidden-code screens are fully dark (no board behind), and the setter screen shows no earlier rounds.
- Turn marker: whoever is cracking glows soft blue. In 2 players the code maker is dimmed. Against Mops, Mops is never dimmed
  (he only talks; he never takes a turn).
- On the phone, Mops stands top left facing right (toward his bubble and the board); on the iPad he stands in the side panel.
- Mops's lines (10): see WORDS.md. Three of them are said only once a game, so he doesn't nag.
  "Two guesses left" is tied to TUNING.smugWhenLeft = 2; change both together.
- Squatch's moods: cheer (3 right, cracked it), facepalm (nothing right, Mops wins), worry (2 guesses left), happy (2 right),
  fidget with his beard (waiting 6 s), think. In the look-away screen he covers his face (facepalm) while Mops thinks.
- Mops's moods: gloat (start, nothing right, 2 left), groan (3 right), rear up (he wins), bow (he loses), think (his turn to crack), shrug (tie).

## Points (reported in onEnd)
- Against Mops: 100 for cracking it, plus 10 for every guess not used (crack it on guess 3 = 170). Not cracked = 0.
- Two players: if Squatch wins the match, 100 plus 10 for every guess Squatch didn't use. Otherwise 0. All in TUNING.

## How hard Mops is (simulated with the game's own engine and TUNING: `node test/sim.mjs` → test/sim-results.txt)
Mops can only pick the code, so his levels change what kind of code he picks and how many guesses you get:
- easy: never the same light twice, 12 guesses. normal: about a third of the time no repeats, otherwise at most one doubled light, 10 guesses.
  hard: always 2 or more doubled lights (like pink-pink-pink-red, or blue-blue-green-green), 7 guesses.
- The kid model (a "typical" 10-11-year-old): after the first guess, about 1 time in 4 he checks his new guess against every clue so far;
  otherwise only against the last row. Half the time he checks only roughly (one dot off is "close enough"). 7 times in 10 he avoids
  using a light twice in a guess. 8% of guesses are hunches that ignore the clues.
- Results, typical kid, 6000 games each: easy 80%, normal 62%, hard 36%.
  A practised, careful kid wins 97% on normal; a younger brother or sister about 23%.
- This model is a guess about how kids play; real playtests should decide. The quickest knob is TUNING.guesses
  (normal: 9 guesses ≈ 53%, 11 ≈ 69%, 12 ≈ 73%).

## Length
About 5 to 9 guesses; each guess is 5 taps (4 lights and CHECK), so a round is about 1 to 3 minutes. Two players: two rounds.

## Sizes
- Phone 390x844: each spot in the guess is 61x54, the six light buttons 52x52, CHECK 56 high; smallest text 14 px (row numbers).
- iPad 1024x768: spots 103x54, light buttons 62x62.

## Tests (`node test/test.mjs`, headless Chromium, phone 390x844 and iPad 1024x768) → test/test-log.txt, pictures in shots/
128 checks, all passing: start screen, rules card (opens, pauses, swallows taps, GOT IT), a won game and a lost game against Mops by taps
(clue dots checked against the rules, points, Mops's lines), a whole 2-player match (look-away, setter, pass, round card, swap, end card),
a 2-player tie, PLAY AGAIN and the mode switch, SKIP on every screen (start, look-away, setter, pass, play, while the dots pop in,
round card), no SKIP on the end card, Space/Enter never skip, yellow only where it should be, every button >= 44 px, words >= 14 px,
no page errors, Mops's lines (10, all under 8 words, no em dashes), lights never yellow, art byte-identical to backgammon, embedded start.

## Not done / not checked
- Not played on a real phone or iPad, and the sounds were never heard (made in code: a note per light, clicks, clue-dot pings, lock clunk, bleat).
- Not added to a leg's shelf yet: brief says game 8 belongs to Leg 2's shelf, and Leg 2 isn't built. Plugging it in is one line in the
  leg's build script (id `codebreaker`, folder game8-codebreaker), like the others.

## Classic-rules pass (Dec 11, 2026, Brian's ask: classic rules, normal about 50/50, hard with real lookahead)
- Rules: classic Mastermind: code of 4 from 6 snack lights (shaped, no yellow), repeats allowed, 10 guesses for everyone.
- vs Mops is now the two-sided classic race: you crack Mops's code first, then you hide a code for Mops (no look-away screen, it is just the two of you) and he cracks it by himself, lights going in one at a time; your code stays open in his box. Fewer guesses wins; same = TIE; if nobody cracks it the most lights in the right spot in one row wins (PROPOSED tie-break). Points: 100 + 10 for each spare guess when you win.
- Mops: easy guesses sloppily and often ignores the clues; normal guesses like a kid (checks all clues 20% of the time, forgets older rows, tolerates off-by-one); hard = Knuth's minimax (only guesses that fit every clue, first guess 2+2), cracks any code in 5 or fewer (tested on 60 codes).
- Sim (4000 matches, typical kid): easy kid wins 72.0%, normal 48.5%, hard 4.8%; careful kid 93.4 / 82.1 / 18.1%; younger kid 57.0 / 27.9 / 1.8%.
- Tests: 212 passed, 0 failed.
- Sound is OFF by default (`TUNING.sound = false`). PROPOSED: there is no on-screen sound switch yet; set `sound: true` to hear it.
- Backups before this pass: `*.html.before-classic`, `src-before-classic/`, `test-before-classic/`, `WORDS.md.before-classic`, `NOTES.md.before-classic`.
- Checked at 390x844, 1024x768 and 844x390 (a phone on its side now has its own short layout and a wide end card with the three buttons in a right-hand column).
