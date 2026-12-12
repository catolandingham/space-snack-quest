# Ship game 10: Reversi (notes)   (the number 10 is PROPOSED)

File: `reversi.html` (one file, plain JavaScript, one canvas, no libraries, nothing loaded from anywhere).
Start: `startShipGame(canvas, { onEnd })` → `onEnd({ won, passed: true, points })`. SKIP → `{ won: false, passed: true, points: 0 }`.
Opened on its own it starts by itself and shows "BACK ON THE SHIP" + "PLAY REVERSI" after it ends (same as the other games).
A host sets `window.SSQ_EMBEDDED = true` first so it doesn't start by itself.
Built from `src/` by `node build.mjs`. The build puts in the shared approved Squatch and Mops art from `../art-port/characters.js`
(byte-for-byte the same as hidesnacks.html and codebreaker.html) and the shared ship UI from `../shipui/ship-ui.js` (via `shipui/insert.py`).
All character drawing is only in `drawSquatch` and `drawMops`.
Built Dec 10, 2026 (evening PT) while Brian was away ("go as far as you can without more input"). Not added to any leg file
(Reversi belongs to Leg 3's shelf; no leg file was touched).

## How it plays
- Start screen: PLAY MOPS or 2 PLAYERS (both figures on each button), HOW TO PLAY bottom left, SKIP top right.
- An 8x8 snack tray, two cookies of each side crossed in the middle. Squatch's cookies are chocolate side up, Mops's are frosting side up.
- On your turn every square you may use has the approved yellow rubber band. Tap one: your cookie drops in, and every Mops cookie
  trapped in a straight line (across, up and down, slanted) between it and another of yours flips over, nearest first.
  A tap on any other square does nothing but a short red edge. The newest cookie has a white ring.
- Against Mops: Squatch goes first (TUNING.firstTurn), Mops leans in to think and answers by himself.
- No move? The player whose turn it is sees NO MOVES! and a green PASS button (it waits; after 3 s it gets the soft ring).
  When Mops has no move, he says "No moves? Your turn, kiddo." and it is your turn again.
- The game ends when nobody can move (usually a full tray; a wipe-out ends it early). Most cookies wins; an even count is a tie.
  The full tray stays up for 1.6 s, then the end card (waits for a tap; Enter and Space do nothing): Mops's line in the repo bubble,
  YOU WIN! / SQUATCH WINS! / MOPS WINS! / IT'S A TIE!, the final counts, PLAY AGAIN, the mode switch, BACK TO SHIP. No SKIP on it.
- 2 players: no pass screen (nothing is hidden in this game), the two just take turns on the same screen. Both get the yellow band
  on their turn. The turn marker: the player's figure glows and the other dims, and the score chip of whoever's turn it is has a white edge.
  Mops still talks. PLAY AGAIN keeps 2 players, and whoever lost goes first (after a tie, whoever went second).

## Yellow (only "go here and act")
- The approved rubber band (APPROVED YELLOW block: gold #ffcf33, dashed, round ends, no glow, gentle fade) round each square you may use,
  only on a person's turn. Gone the moment you tap, during Mops's turn, while cookies flip, on PASS, and on every card.
  Tested: never a yellow pixel outside the tray on your turn, none at all while Mops plays.
- PASS is the only green button during play; it gets the real game's soft pulsing ring after 3 s (ssPulseRing). No button has a yellow outline.
- Nothing else is yellow: cookies are chocolate brown and white frosting with pink and blue sprinkles, the tray teal and steel.

## PROPOSED choices for Brian
- The name on screen: REVERSI (a friendlier name like COOKIE FLIP is one word in WORDS.title). Game number 10.
- 8x8, the standard crossed start, standard flipping, pass when you have no move, most cookies wins (TUNING.boardSize can make it 6x6 for a shorter game).
- Squatch goes first against Mops.
- Points: 100 for a win, 50 for a tie, plus 1 for each chocolate cookie on the tray at the end (counts win, tie or lose). SKIP = 0.
- When Mops talks: a big flip (4 or more) or a corner by Squatch gets a groan; the same by Mops gets a gloat; once a game, late and well
  ahead, he gets smug. Ordinary moves get no line, so he doesn't chatter.
- When Mops has no move, the turn comes back to you by itself after his line (it's his move, like any of his moves). When YOU have no move,
  you tap PASS (nothing moves on by itself).
- The hint line shows under the tray on Squatch's turn only, until 2 cookies have been put down.
- Squatch's moods: cheer (his big flip or corner, his win), worry (Mops's big flip, Mops smug), facepalm (Mops takes a corner, Squatch stuck,
  Squatch loses), happy (tie), fidget (waiting 6 s). Mops's moods: talk, think (his turn), groan, gloat, headbutt (he takes a corner),
  shrug (pass, tie), rear up (wins), bow (loses).

## PROPOSED ART (no approved art yet)
- The cookies: one side chocolate with dark chips (Squatch), the other white vanilla frosting with pink and blue sprinkles on a thin
  baked rim (Mops). Thick dark outline. They flip like a coin (squash, lift, other side), one after another along the line.
- The snack tray: a steel frame with corner rivets, teal squares in a soft checker, thin dark lines.
- The snack lounge behind: dark blue wall panels, a long low window with stars (phone upright only), a deck strip.
- The score chips (dark pills with a cookie and the count) and the white ring on the newest cookie.
- The rules card picture: a row before (chocolate, frosting, frosting, new chocolate) and after (all chocolate).

## How hard Mops is (`node test/sim.mjs`, the file's own rules engine; results in test/sim-results.txt)
Kid model (a guess at a typical 10 to 11-year-old): grabs an open corner half the time; otherwise 6 times in 10 takes the move that flips
the most (the obvious "big flip"), else any square with the dashed line.
- normal (default: giftChance 0.12, randomChance 0.7, depth 1): kid wins 60.1% of 5000 games (ties 3.4%).
  A sharper kid (corners 85%, big flip 75%) wins 67%; a sloppier one (25%, 40%) wins 53%.
- easy (gift 0.2, always any legal square otherwise): kid wins 81.8%.
- hard (randomChance 0.35, otherwise looks 3 moves ahead counting corners, edges and how many moves each side has): kid wins about 10 to 12%.
  (With randomChance 0 he wins every game against this kid; that's too much for a 10-year-old.)
- Mops's believable mistakes on normal: 7 times in 10 he just puts his cookie anywhere he may, and now and then he puts it right next to an
  empty corner, which hands you that corner. Otherwise he likes corners and edges and avoids the squares next to an empty corner.

## Length
About 30 moves each. Mops takes about 1.3 s a move (think + flips), a kid perhaps 2 to 3 s, so a game is about 2 to 3 minutes.

## Sizes
- Phone 390x844: squares 46 px. Buttons 44 to 56 px high (PASS 56). Smallest text 14 px.
- iPad 1024x768: squares 66 px. Desktop 1280x800 works with a mouse.

## Tests (`node test/test.mjs`, headless Chromium, playwright from leg1/test/node_modules; log in test/test-log.txt)
Phone 390x844 and iPad 1024x768 with touch taps, plus a desktop 1280x800 mouse check. Full games by real taps in both modes,
the rules card (and pausing Mops), PASS for Squatch, for Mops, and for the Mops player in 2 players, the last move for a win, a loss
and a tie (positions taken from real random games by `test/positions.mjs`, then the last cookie is tapped), BACK TO SHIP points,
SKIP at 10 different moments on each size, end-card waits, yellow checks, sizes, smallest text, no page errors.
167 checks passed, 0 failed (final run Dec 10, 2026, evening PT).
Screenshots in `shots/` (phone-*, ipad-*, desktop-mouse.png).

## Not checked
- Not played on a real phone or iPad, and the sounds were never heard (made in code: drop pop, rising flip ticks, corner chime, pass blips, bleat, win/lose/tie tunes).
- The kid model is a guess; real playtests should re-tune TUNING.mops.normal (randomChance is the main knob: lower = harder).

## Classic-rules pass (Dec 11, 2026, Brian's ask: classic rules, normal about 50/50, hard with real lookahead)
- Rules: classic 8x8 Reversi (4 centre cookies, move must flip, pass only with no move, most cookies wins).
- Mops: easy = 1 move ahead plus mistakes; normal = 1 move ahead, gifts squares and plays at random about half the time; hard = real alpha-beta search 4 moves ahead, solving the last 9 squares exactly.
- Sim (3000 games, kid model corner .5 / greedy .6): easy kid wins 82.9%, normal 52.5%, hard 0.0%.
- Tests: 250 passed, 0 failed (`node test/test.mjs`).
- Sound is OFF by default (`TUNING.sound = false`). PROPOSED: there is no on-screen sound switch yet; set `sound: true` to hear it.
- Backups before this pass: `*.html.before-classic`, `src-before-classic/`, `test-before-classic/`, `WORDS.md.before-classic`, `NOTES.md.before-classic`.
- Checked at 390x844, 1024x768 and 844x390 (a phone on its side now has its own short layout and a wide end card with the three buttons in a right-hand column).
