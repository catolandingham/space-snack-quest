# Yacht: every word on screen (all PROPOSED)

## Screens and buttons
YACHT — PROPOSED (title on the start screen; "Yacht" is the old public-domain name of the game)
PLAY MOPS — PROPOSED (start button: play against Mops; also the end-card switch button after a 2-player game)
2 PLAYERS — PROPOSED (start button: pass and play; also the end-card switch button after a game vs Mops)
HOW TO PLAY — PROPOSED (start screen, opens the rules card)
? — PROPOSED (in the game, opens the rules card)
SKIP · game — PROPOSED (the repo's SKIP button, top right)
ROLL — PROPOSED (green button: roll the dice that are not kept)
KEEP — PROPOSED (under a kept die)
SQUATCH'S TURN — PROPOSED (in the dice tray before the first roll of Squatch's turn)
MOPS'S TURN — PROPOSED (same, Mops's turn)
ROUND 1/8 — PROPOSED (top left of the score sheet; the numbers change)
SQUATCH — PROPOSED (score-sheet column name; also "SQUATCH 134" on the end card)
MOPS — PROPOSED (same for Mops)
TOTAL — PROPOSED (bottom row of the score sheet)
YOU WIN! — PROPOSED (end card, vs Mops)
MOPS WINS! — PROPOSED (end card, both modes)
SQUATCH WINS! — PROPOSED (end card, 2 players)
TIE! — PROPOSED (end card: same totals)
PLAY AGAIN — PROPOSED
BACK TO SHIP — PROPOSED
BACK ON THE SHIP — PROPOSED (only when the file is opened on its own, after it ends)
PLAY YACHT — PROPOSED (same)
Score numbers (0 to 50, totals) — PROPOSED (white = scored, blue = what that row would score now)

## The score-sheet rows (the default 8; the number rows also show a die)
4s — PROPOSED
5s — PROPOSED
6s — PROPOSED
3 + 2 — PROPOSED (three the same and two the same: add all five)
4 SAME — PROPOSED (four the same: add those four)
RUN — PROPOSED (1 2 3 4 5 or 2 3 4 5 6: 30)
ANY — PROPOSED (anything: add all five)
YACHT! — PROPOSED (all five the same: 50)
Only if Brian turns them on in TUNING.categories: 1s, 2s, 3s, 1 TO 5, 2 TO 6 — PROPOSED

## Rules card (title, lines, button)
HOW TO PLAY — PROPOSED
1. Tap ROLL to roll the 5 dice. — PROPOSED
2. Tap dice to KEEP them. Roll the rest. 3 rolls a turn. — PROPOSED
3. Then tap a row to score it. Blue numbers show what you get. — PROPOSED
4. Each row only once. — PROPOSED
5. 4s, 5s, 6s: add up just those dice. — PROPOSED
6. 3 + 2: three the same and two the same. Add them all. — PROPOSED
7. 4 SAME: add up those four. — PROPOSED
8. RUN: 1 2 3 4 5 or 2 3 4 5 6 is 30. — PROPOSED
9. ANY: add them all. — PROPOSED
10. YACHT!: all five the same is 50. — PROPOSED
11. Most points after 8 rounds wins! — PROPOSED
GOT IT — PROPOSED
(If TUNING.categories adds rows, the card adds: "1 TO 5: 1 2 3 4 5 is 30." / "2 TO 6: 2 3 4 5 6 is 30." — PROPOSED)

## Mops's lines (10, all under 8 words, no em dashes)
Roll 'em, kiddo. Weeee-eenn-nnttt! — PROPOSED (start, vs Mops)
Five the same?! Kiddo, how?! — PROPOSED (Squatch scores YACHT!)
Baaa! Lucky dice, kiddo. — PROPOSED (Squatch scores 25 or more; at most twice a game)
A zero! Baaa-ha-ha! — PROPOSED (Squatch scores 0; at most twice)
Goat luck! Watch and learn. — PROPOSED (Mops scores 25 or more or YACHT!; at most twice)
Baaa. My dice hate me. — PROPOSED (Mops scores 0; at most twice)
Last rounds, kiddo. I smell victory. — PROPOSED (Mops leads with 2 rounds left; once)
Weeee-eenn-nnttt! Goat dice rule! — PROPOSED (Mops wins)
You won! Good game, kiddo. — PROPOSED (Squatch wins)
A tie? Rematch, kiddo! — PROPOSED (tie)

Squatch never speaks: he cheers, looks happy, facepalms, worries and fidgets with his beard.

## Classic-rules pass (Dec 11, 2026), all PROPOSED
- Rows changed: `3 + 2`, `4 SAME`, `1 TO 5`, `2 TO 6`, `ANY`, `YACHT!` replace the old 8-row list (RUN is gone). PROPOSED.
- Rules card lines for those rows are PROPOSED (see `SHIP_RULES` in `src/part3-game.js`).
- ROUND 1/12 label, S and M name tags on the sheet: PROPOSED.
