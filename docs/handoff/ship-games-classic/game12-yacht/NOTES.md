# Ship game 12: Yacht — notes   (the number 12 is PROPOSED)

File: `yacht.html` (one file, plain JavaScript, one canvas, no libraries, nothing loaded from anywhere).
Start: `startShipGame(canvas, { onEnd })` → `onEnd({ won, passed: true, points })`. SKIP → `{ won: false, passed: true, points: 0 }`.
Opened on its own it starts by itself and shows "BACK ON THE SHIP" + "PLAY YACHT" after it ends (same as the other games).
A host sets `window.SSQ_EMBEDDED = true` first so it doesn't start by itself. `opts.seed` (or `window.SSQ_SEED`) makes the dice repeatable (tests).
Built from `src/` by `node build.mjs`, which also puts in the shared approved Squatch and Mops art from `../art-port/characters.js`
(byte-for-byte the same as hidesnacks.html and codebreaker.html; all character drawing is only in `drawSquatch` and `drawMops`).
Shared code (yellow band, bubble, SKIP, buttons, soft ring, rules card, pause) is the same block as the other games (`shipui/ship-ui.js`;
after a change there, rebuild, or run `python3 ../shipui/insert.py yacht.html`). Bubbles, in play and on the end card, all come from `ssBubble`.
Not added to any leg (the brief puts it on Leg 3's shelf; I didn't touch leg files).

## How it plays (the classic public-domain Yacht rules, kid-sized)
- 5 dice, up to 3 rolls a turn. After a roll, tap dice to KEEP them (they sit on a blue plate with KEEP under them); tap again to let go.
- After any roll you may tap a row of the score sheet to score it; after the 3rd roll you must. Each row once.
- After every roll, every open row in your column shows in blue what it would score now. White numbers are scored.
- 8 rounds each (TUNING.rounds), 8 rows (TUNING.categories). Most points wins. Same total = TIE!.
- No bonus box and no extra rows (the commercial versions add those; this is plain Yacht).
- Against Mops: Squatch rolls first (TUNING.firstTurn). Mops plays his own turn on screen, slowly enough to follow:
  he rolls, looks, keeps dice one at a time, rolls again, leans in, then picks a row.
- Two players: pass and play, no hiding needed (nothing is secret). The lit column + the glowing figure show whose turn it is;
  the other figure and column are dimmed. Mops still talks about the rolls. PLAY AGAIN keeps 2 players and whoever lost goes first
  (after a tie, the other one goes first).

## PROPOSED choices for Brian
- Rows (8, PROPOSED): 4s, 5s, 6s, 3 + 2, 4 SAME, RUN, ANY, YACHT!. Classic Yacht has 12 rows (1s to 6s, full house, four of a kind,
  little straight, big straight, choice, yacht); I cut 1s, 2s, 3s (small, dull) and merged the two straights into one RUN worth 30
  (1-2-3-4-5 or 2-3-4-5-6). All of them can be turned back on in TUNING.categories ('ones', 'twos', 'threes', 'little', 'big').
  On a phone held upright, 9 rows is the most that keeps every row a 44 px tap target; more than 9 will squeeze below 44 px.
- Scoring follows old Yacht: 3 + 2 adds all five; 4 SAME adds the four matching dice; YACHT! is 50; five the same does not count as 3 + 2.
- One tap on a row scores it (no "are you sure"). A kid can't mis-tap a row before rolling or on Mops's turn.
- The yellow band goes round the open rows of whoever's turn it is once all 3 rolls are used (that's the one "go here" left).
  Before the first roll ROLL is the green go-on button and gets the real game's soft ring after 3 s of waiting.
  After roll 1 or 2 there's no yellow (the kid may roll again or score; both are fine). No yellow anywhere else.
- Rolls left: three little white dots under ROLL (filled = a roll left). Pictures only.
- The snack dice (PROPOSED ART): pale-pink marshmallow cubes with a soft pink bottom and chocolate-chip spots. Kept dice sit on a blue
  plate. Never yellow or gold. The tray is a purple snack tray. The score sheet is a dark #1e2430 card with a white border; the
  column names use the repo's name-tag colours (Squatch #b5562a, Mops #2bc48a); the lit column is pale blue.
- On the phone, Mops stands top left facing right (toward his bubble); Squatch bottom left beside ROLL. On the iPad both stand in a side panel.
- Points (onEnd): when Squatch wins, his sheet total (plus TUNING.pointsWinBonus, 0 now). Otherwise 0.
- Squatch's moods: happy (good roll or score), cheer (five the same, big score, he wins), facepalm (a zero, he loses), worry (Mops scores big),
  fidget with his beard (waiting 6 s), think (tie). Mops's moods: think (his turn, leaning in), gloat, groan, rear up (wins), bow (loses), shrug (tie), talk.
- Mops's lines (10): see WORDS.md. The reaction lines are said at most twice a game, so he doesn't nag.

## How hard Mops is (simulated with the game's own engine and TUNING: `node test/sim.mjs` → test/sim-results.txt, 4000 games a line)
Mops's brain (in the engine, used by the game and the simulation): which dice he keeps, when he stops rolling, which row he picks.
- smartKeep: chance he thinks ahead (tries every set of dice to keep and works out the next roll); otherwise he keeps his most common number,
  or chases a RUN when 4 in a row are there.
- smartPick: chance he saves a row for later (score minus what the row is usually worth); otherwise he takes the biggest number.
- slip: chance of a silly move (keeping random dice, or picking a random row).
- easy { smartKeep 0, smartPick 0, slip 0.45 }, normal { 0.1, 0.1, 0.16 }, hard { 1, 1, 0 }.
- The kid model (a "typical" 10-11-year-old with the blue would-score numbers in front of him): 1 time in 4 he thinks ahead about keeping;
  3 times in 10 he saves a row for later, otherwise takes the biggest blue number; 6% of moves are silly.
- Results, typical kid: easy 77%, normal 60%, hard 29%. A practised, careful kid: 87 / 74 / 43%. A younger brother or sister: 61 / 43 / 15%.
  Two equal kids: first player wins 50%. Ties about 1%.
- Dice luck dominates; even a perfect Mops loses about 3 games in 10 to a typical kid. This model is a guess about how kids play;
  real playtests should decide. Quickest knob: TUNING.mops.normal.slip (more slips = easier).

## Length
A kid's turn is about 15-25 s (3 rolls, some taps, a row); Mops's turn about 5-7 s. 8 rounds ≈ 3 to 4 minutes vs Mops,
about 5 minutes for 2 players. Fewer rows/rounds in TUNING make it shorter.

## Sizes
- Phone 390x844: rows 362x45 (the whole row is the tap target), dice 60x60 (tap area 68x88 with the KEEP space), ROLL 240x60;
  smallest text 14 px (ROUND, KEEP, SKIP).
- iPad 1024x768: rows 532x54, dice 72x72 (tap area 80x100), ROLL 300x60.

## Tests (`node test/test.mjs`, headless Chromium, seeded dice; phone 390x844, iPad 1024x768, and mouse at 1024x768) → test/test-log.txt, pictures in shots/
182 checks, all passing:
start screen; rules card (opens, pauses, fits, swallows taps, GOT IT); a whole seeded game vs Mops by taps (no tapping rows before rolling,
keep / let go of dice, kept dice stay put, 3 rolls then ROLL and dice lock, the blue numbers match the rules for every open row,
scoring adds up, Mops can't be interrupted and fills one row a turn, 8 rounds each, result and points add up);
a rigged loss (Mops rolls sixes: MOPS WINS, YACHT! = 50) and a rigged win (YOU WIN, points = total, BACK TO SHIP reports it);
a whole 2-player game by taps (Mops's player rolls and keeps, Mops still talks, SQUATCH WINS!, PLAY AGAIN keeps 2 players and the loser
goes first) and a 2-player tie (TIE!, then the other player goes first); SKIP at 12 moments (start, before a roll, mid-roll, with dice kept,
with the band showing, just after scoring, Mops rolling / keeping / picking, Mops's player's turn, between the last row and the end card,
after the end-card switch); no SKIP on the end card and the "?" moves into its corner; Space/Enter never skip the end card;
a tap the instant the end card shows does nothing; "?" on Mops's turn freezes him until GOT IT;
yellow: none on start, rules, Mops's turn, end cards, or while rolls are left; only ROLL's soft ring after 3 s; only the band round
the open rows when rolling is done; every button, die and row >= 44 px; words >= 14 px; no console or page errors;
Mops's lines (10, under 8 words, "kiddo", "Weeee-eenn-nnttt", no em dashes); no trademarked names in the file; dice never yellow;
art byte-identical to game7 and game8; the shared ship UI block is current; gold only in the shared code; nothing loaded;
the same seed rolls the same dice; embedded start.

## Not done / not checked
- Not played on a real phone or iPad, and the sounds were never heard (made in code: dice rattle and land, keep / let go, score ping, zero thud, YACHT! fanfare, bleat).
- Not added to Leg 3's shelf (no leg files touched). Plugging it in is one line in the leg's build script (id `yacht`, folder game12-yacht).
- On the phone a two-line Mops bubble comes close to the top edge of the score sheet (it doesn't cover any row).

## Classic-rules pass (Dec 11, 2026, Brian's ask: classic rules, normal about 50/50, hard with real lookahead)
- Rules: classic 12 rows (1s to 6s, 3 + 2 full house, 4 SAME, 1 TO 5 and 2 TO 6 straights, ANY, YACHT!), 12 rounds, 3 rolls a turn.
- Mops: easy sloppy; normal keeps/picks well about 30% of the time; hard = expected-value play (looks at every keep and the 2-roll outcome, takes the best average score).
- Sim (2000 games per line): typical kid wins vs easy 79.3%, normal 51.9%, hard 27.6% (a practised kid 90.0 / 67.0 / 40.9%, a younger kid 66.3 / 33.7 / 13.4%).
- The sheet is now two columns (6 rows each) so 12 rows fit a phone; ROUND n/12 sits in the TOTAL row.
- Tests: 269 passed, 0 failed.
- Sound is OFF by default (`TUNING.sound = false`). PROPOSED: there is no on-screen sound switch yet; set `sound: true` to hear it.
- Backups before this pass: `*.html.before-classic`, `src-before-classic/`, `test-before-classic/`, `WORDS.md.before-classic`, `NOTES.md.before-classic`.
- Checked at 390x844, 1024x768 and 844x390 (a phone on its side now has its own short layout and a wide end card with the three buttons in a right-hand column).
