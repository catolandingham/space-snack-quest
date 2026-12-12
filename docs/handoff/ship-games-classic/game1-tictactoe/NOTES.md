# Tic-Tac-Toe: notes

File: `tictactoe.html` (one file, hand-edited, no src folder). Backups: `tictactoe.html.before-classic`, `WORDS.md.before-classic`.

## Classic-rules pass (Dec 11, 2026)
- New second game: **Big Tic-tac-toe** (nine small boards make one big board; the square you play in sends the other player to that board; sent to a finished board = play in any open board; win 3 small boards in a row; all boards finished with no line = tie). Pick it with the CLASSIC / BIG · 9 BOARDS switch on the start screen; HOW TO PLAY then shows the Big rules.
- Play: all nine boards show; the boards you may play in have the approved yellow band; tap one and it comes up close (ALL BOARDS goes back, with a little map of which board it is). Sent to a single board = it comes up by itself after a beat. The last move has a mint ring (not yellow). Won boards get one big paw or horns mark.
- Mops (Big): easy spots a board-win about 30% of the time; normal 75% win / 45% block / 20% avoids sending you to a board you can win; hard = alpha-beta 4 moves ahead (more near the end, one less on a free choice), about 0.1 s a move.
- Mops (classic board): new normal level (seeWin .9, seeBlock .6, smart .3) is now the default; hard is perfect minimax and never loses.
- Sim: classic board typical kid wins vs easy 55.9%, normal 46.0%, hard 0.0% (20000 games). Big: typical kid vs easy 79.0%, normal 50.0%, hard 1.0% (2000 / 300 games); careful kid 82.5 / 56.9 / 3.0%; younger kid 67.8 / 39.0 / 1.0%. Files: `test/classic-sim-results.txt`, `test/big-sim-results.txt`.
- Tests: `test/big-test.mjs` 79 passed, 0 failed (3 sizes); the old classic test `../audit/tests/ttt-full.js` ALL OK.
- Sound is OFF by default (`TUNING.sound = false`; PROPOSED: no on-screen switch yet).
- Checked at 390x844, 1024x768, 844x390 (on a phone on its side the board is bigger and the CLASSIC / BIG switch sits at the bottom).
