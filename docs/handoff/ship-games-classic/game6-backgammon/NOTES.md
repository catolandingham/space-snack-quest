# Ship game 6: Backgammon — notes

File: `backgammon.html` (one file, plain JavaScript, one canvas, no libraries, nothing loaded from anywhere).
Start: `startShipGame(canvas, { onEnd })` → `onEnd({ won, passed: true, points })`. SKIP → `{ won: false, passed: true, points: 0 }`.
Opened on its own it starts by itself and shows "BACK ON THE SHIP" + "PLAY BACKGAMMON" after it ends (same as the other five).
Built from `src/` by `node build.mjs`, which also puts in the shared approved Squatch and Mops art from `../art-port/characters.js`
(all character drawing is only in `drawSquatch` and `drawMops`).

## How it plays (kid version)
- The board stands upright so it fits a phone held upright: two columns of 12 spots, the bar across the middle.
  Squatch starts bottom-left, goes up the left side, across the top, down the right side and into his home tray (bottom right).
  Mops goes the other way round into his tray (bottom left).
- Tap the dice to roll (they get the yellow line when it's time). The pieces that can move get a green ring.
  Tap one: it lifts with a white ring, and every spot it can go to gets the yellow line. Tap a yellow spot to move.
  Tapping another green-ringed piece picks that one instead; tapping the same piece again puts it down.
- If only one stack can move (for example a piece on the bar), it is picked for you (TUNING.autoPickOnlyPiece). PROPOSED.
- Can't move at all? Mops gloats, the dice go grey with the yellow line, and a tap on them passes. Nothing moves on by itself.
- Full standard rules: 15 pieces each, doubles = four moves, hits go to the bar and must come back in first,
  bearing off only when all your pieces are home (exact roll, or a bigger roll from your furthest piece),
  you must use both dice when you can, and the bigger one if only one fits.
- Mops's turn plays by itself (he rolls, thinks, moves) with short pauses.

## PROPOSED choices for Brian
- No doubling cube (kept simple). There is no switch to build one; `TUNING.doublingCube` is only a reminder.
- A "gammon" (winning before Mops has any piece home) gives bonus points. No "backgammon" triple win.
- Who goes first: Squatch, in a game against Mops (TUNING.firstTurn). Two players: Squatch first, then whoever lost goes first.
  (Real backgammon starts with each side rolling one die; skipped to keep it simple.)
- No ROLL button and no words for "your turn": the dice are the button.
- No undo.
- Colours: coral and teal spots on a navy board in the purple frame the other ship games use; Squatch's pieces brown with a paw,
  Mops's white with little horns (same pieces as checkers). No yellow anywhere except the "go here" line.
- Turn marker: the player whose turn it is glows soft blue, the other is dimmed (same as the other ship games).
- Squatch's moods: cheer (he hits, rolls doubles, wins), facepalm (he's hit, stuck, loses), worry (Mops about to win), fidget (waiting 6 s).
  Mops's moods: think (his turn), headbutt (he hits), gloat, groan, rear up (wins), bow (loses), talk.

## Points (reported in onEnd)
- 100 for a win, plus 50 if it's a gammon (Mops had no piece home), plus 10 every time Squatch knocks a Mops piece to the bar
  (the 10s count even in a loss, like checkers' captures). A loss with no hits = 0. All in TUNING.

## Yellow
- Uses the APPROVED YELLOW block at the top of the file, copied unchanged from the teammate's port in checkers.html
  (from the main game's `src/modules/outline.js`): gold #ffcf33, dashed (12 on / 8.4 off), 7.5 px on the game's 960-wide picture
  and scaled with the screen (about 3 px on a phone, 7.5 px on an iPad), gentle pulse (0.85 + 0.15 sin 4t), no glow, no fill.
- Triangles (with any pieces on them) get the rubber band: the hull of the triangle and its pieces, padded, at most 12 sides.
  The home tray and the dice get the rounded box (radius 8).
- Yellow shows only on: the dice when it's time to roll or pass, and the spots the picked piece can go to.
  Never on the start screen, the end card, Mops's turn, or the pieces.

## How hard Mops is (simulated with the file's own rules engine: `node test/sim.mjs`)
Kid model: about a third of the time he plays any legal move; otherwise he goes for the obvious (knock a piece off, make pairs,
get pieces home, avoid lone pieces), with some randomness. Results in `test/sim-results.txt`:
- normal (default): kid wins 60.9% of 4000 games; about 59 turns a game (both sides), so roughly 30 rolls for the kid.
- easy: 82.9%. hard: 6.3%.
- Mops's believable mistakes on normal: he often doesn't spot a chance to hit you, and often guesses instead of thinking it through.
- Shorter games: TUNING.layout 'short' (10 pieces each: about 42 turns, kid wins 71% at normal) or 'quick'
  (9 pieces already near home, a pure race: about 22 turns, 49%). If you switch layout, Mops's normal numbers should be re-tuned.

## Length
A standard game is about 30 rolls each. Mops's turn takes about 2.5 s; a kid's turn (roll, two moves) perhaps 6 to 8 s,
so a game is about 4 to 6 minutes — longer than the 1–3 minute rule, in line with checkers' 8. 'short' is about 3 to 4 minutes.

## Sizes
- Phone 390x844: each spot is 177x44 px to tap, pieces 40 px, the bar 110x48, the dice 141x48, the trays 182x46.
- iPad 1024x768: spots 243x53, pieces 48 px.
- All buttons ≥ 44 px; smallest text 14 px (the stack counts on the phone).

## Not checked
- Not played on a real phone or iPad, and the sounds were never heard (they're made in code: dice rattle, slide, knock, home, doubles, bleat).
- Not plugged into leg1-with-games.html yet (build-with-games.mjs lists five games; adding a sixth line is all it needs, but the leg's
  shelf has five slots).
