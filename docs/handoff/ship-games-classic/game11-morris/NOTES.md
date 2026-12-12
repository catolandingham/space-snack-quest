# Ship game 11 (number PROPOSED): Nine Men's Morris (notes)

File: `morris.html` (one file, plain JavaScript, one canvas, no libraries, nothing loaded from anywhere).
Start: `startShipGame(canvas, { onEnd })` → `onEnd({ won, passed: true, points })`. SKIP → `{ won: false, passed: true, points: 0 }`.
Opened on its own it starts by itself and shows "BACK ON THE SHIP" + "PLAY MORRIS" after it ends (same as the other ship games).
Built from `src/` by `node build.mjs`. The build puts in the shared approved Squatch and Mops art from `../art-port/characters.js`
(byte-identical to game 7 and game 8, checked) and the shared ship UI from `../shipui/ship-ui.js` (via `shipui/insert.py`; identical, checked).
All character drawing is only in `drawSquatch` and `drawMops`.
Built Dec 10, 2026 (evening PT) while Brian was away ("go as far as you can without more input"). Belongs to Leg 3's shelf; not added to any leg file.

## How it plays (standard rules)
- 24 dots on three nested squares. Each side has 9 pieces. Squatch: brown with a paw print. Mops: white with a hoof print.
- Placing: take turns tapping an empty dot to put a piece down (it drops in from your tray).
- Moving: once all 18 are down, tap one of your pieces, then a dot next to it along a line. Tap the piece again to put it back.
- Flying (TUNING.flying, on by default): a side down to 3 pieces may jump to any empty dot.
- A mill (3 in a row on a line) takes one of the other side's pieces. Pieces in a mill are safe while the other side has any piece
  not in a mill (TUNING.millPiecesSafe).
- You lose with 2 pieces (TUNING.loseAt), or if you can't move.
- Draw rule: 40 moves in a row with no mill once everything is placed (TUNING.drawAfterQuietMoves), or 160 moves in all
  (TUNING.drawAfterTotalMoves), is a tie. Longest possible game is about 5 minutes; a normal one is under 2.
- Against Mops: Squatch goes first (TUNING.squatchFirst). Mops thinks 0.65 s, then moves; after his mill he waits 0.5 s, then takes.
- 2 players: the same screen, the side whose turn it is gets the blue glow and the other figure is dimmed. Mops still talks.
  PLAY AGAIN keeps 2 players and whoever lost goes first (after a tie, the other side starts).
- End: the board stays 1.5 s, then the end card (waits for a tap; Enter and Space do nothing; no SKIP on it):
  Mops's line in the repo bubble, YOU WIN! / SQUATCH WINS! / MOPS WINS! / TIE!, PLAY AGAIN, the mode switch, BACK TO SHIP.

## Yellow (only "go here and act")
- Only the approved rubber band (APPROVED YELLOW block, goRound):
  - placing: round every empty dot;
  - moving, nothing touched: round each of your pieces that can move;
  - a piece touched: round the dots it can go to (the touched piece itself gets a white ring and lifts up);
  - after your mill: round only the other side's pieces you may take (they also shiver a little), with the "MILL! TAKE ONE." sign.
- No band while Mops plays, while a piece is moving, or on any card. No buttons get a yellow outline; there are no in-game go buttons.
- Nothing else is yellow or gold: board blue/light blue, pieces brown and white, the "lost" slash red, the last move a dashed white ring.

## How hard Mops is (test/sim.mjs, 1000 games a level, Squatch first; results in test/sim-results.txt)
Kid model: makes a mill when he can 85% of the time, blocks a mill Mops can make next move 50%, sets up two-in-a-row 40%,
otherwise any move; takes a piece out of Mops's two-in-a-rows half the time.
- easy   (looks 1 ahead, 85% of moves careless): kid wins about 79%
- normal (looks 2 ahead, 77% careless): kid wins about 60%
- hard   (looks 3 ahead, 60% careless): kid wins about 19%. With no careless moves at all he almost never loses.
On a careless move Mops plays any move, but half the time he still sees his own mill or a block (missMillChance).
These are model numbers: real kids may differ, and `mistakeChance` is the one number to turn.

## PROPOSED choices for Brian
- Game number 11 and the title NINE MEN'S MORRIS (a kid-friendlier name could be "MILL" or "THREE IN A ROW").
- Squatch goes first against Mops.
- Flying on by default (TUNING.flying), the draw rule numbers (40 quiet moves, 160 in all).
- Points: 100 for a win, plus 10 for every piece Squatch takes (the 10s count in a loss or tie too).
- The two signs ("MILL! TAKE ONE.", "3 LEFT: FLY!") are dark cards with white words, not buttons.
- The trays: pieces still to place are solid; the ones taken by the other side show faded with a red slash.
- Bands round movable pieces (not a green ring like checkers): the band means "act here", and it hides once a piece is touched.
- Squatch moods: cheer (his mill or take), happy (he blocks Mops), worry (Mops's mill, or Squatch down to 3), facepalm (loses a piece, loses),
  fidget (waiting 6 s), think (tie). Mops: think (his turn), gloat (his mill), groan (Squatch's mill or block), shrug, rear up (wins), bow (loses).

## PROPOSED ART (no approved art yet)
- The board: a blue steel plate with corner bolts, three squares of light-blue track with dark edges, dark round dot sockets with a light rim.
- The pieces: Squatch's brown with a peach paw print; Mops's white with a navy split-hoof print. Both with a dark outline and soft shadow.
- The mill flash (a white glow along the line), the take "pop" (the piece rises, shrinks and puffs into white dots), the flying hop.
- The trays, the red "lost" slash, the dashed white last-move rings, the rules card picture (3 Squatch pieces in a mill, 1 Mops piece).

## Tests
- `node test/test.mjs`: headless Chromium, phone 390x844 and iPad 1024x768 by real taps, plus a 1280x800 mouse check. Log: test/test-log.txt.
- `node test/sim.mjs [games]`: the win rates above.
- Screenshots: shots/.

## Classic-rules pass (Dec 11, 2026, Brian's ask: classic rules, normal about 50/50, hard with real lookahead)
- Rules: classic (9 pieces each, mills take a piece, slide once all are placed, a player down to 3 flies to any dot, down to 2 loses, no moves loses, a long stretch with no mill = draw).
- Mops: easy depth 1 with many mistakes; normal depth 2 with mistakes 70%; hard = alpha-beta 4 moves ahead, never misses a mill.
- Sim (1000 games per level): easy kid wins 78.9%, normal 52.1%, hard 0.0% (Mops 99.8%).
- Tests: 159 passed, 0 failed.
- Sound is OFF by default (`TUNING.sound = false`). PROPOSED: there is no on-screen sound switch yet; set `sound: true` to hear it.
- Backups before this pass: `*.html.before-classic`, `src-before-classic/`, `test-before-classic/`, `WORDS.md.before-classic`, `NOTES.md.before-classic`.
- Checked at 390x844, 1024x768 and 844x390 (a phone on its side now has its own short layout and a wide end card with the three buttons in a right-hand column).
