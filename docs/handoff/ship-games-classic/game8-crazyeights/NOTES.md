# Ship game 8: Crazy Eights - notes (built Dec 10, 2026; the number 8 is PROPOSED, Code Breaker is being built as game8-codebreaker)

File: `crazyeights.html` (one file, plain JavaScript, one canvas, no libraries, nothing loaded from anywhere).
Start: `startShipGame(canvas, { onEnd })` -> `onEnd({ won, passed: true, points })`. SKIP -> `{ won: false, passed: true, points: 0 }`.
Opened on its own it starts by itself and shows "BACK ON THE SHIP" + "PLAY CRAZY EIGHTS" after it ends (same as the other games).
Built from `src/` by `node build.mjs`, which puts in the shared approved Squatch and Mops art from `../art-port/characters.js`
(byte for byte the same block as backgammon.html; all character drawing is only in `drawSquatch` and `drawMops`) and then the shared
ship UI from `../shipui/ship-ui.js` with `shipui/insert.py`. The APPROVED YELLOW block is copied unchanged from backgammon.
Tests: `node test/test.mjs` (log in test/test-log.txt, pictures in shots/). Win rates: `node test/sim.mjs [games] [level]` (test/sim-results.txt).

## How it plays (kid version)
- 7 cards each from a 40-card deck: four snacks (donut, cookie, ice pop, pickle), numbers 1 to 10. One card is turned up to start.
- Match the top card by snack or by number. An 8 matches anything; then you pick the snack (PICK A SNACK, four big buttons).
  After an 8, a round chip beside the pile shows the snack to match.
- The cards that fit sit a little higher and get the approved yellow rubber band. Cards that don't fit stay plain (a tap just wiggles them).
- Nothing fits? The deck gets the yellow band. Tap it to draw one card. If that card fits, it is the only card with the band and you play it;
  if not, your turn is over. An empty deck is made from the pile (shuffled). If nobody can play or draw, the fewer cards win.
- First to play all their cards wins. Mops's turn plays by itself with short pauses (he looks at his cards, then plays or draws).
- Two players: before every turn a PASS TO MOPS / PASS TO SQUATCH screen covers the whole table; READY shows that player's hand.
  The hand at the bottom is always the player whose turn it is; the other hand is face down at the top with a name tag and a count.

## PROPOSED choices for Brian
- Numbering: game 8 (Code Breaker is also being built as game 8; one of them needs a new number).
- The deck: 40 cards (1 to 10 in four snacks, TUNING.maxNumber), no picture cards; the first face-up card is never an 8.
- The four snacks and their colours: donut (pink), cookie (brown), ice pop (blue), pickle (green). None yellow or gold.
- The 8s are drawn as wild cards (a big 8 on a four-colour wheel) because their own snack never matters.
- Draw one card, not "draw until you can play" (shorter turns, smaller hands). If the drawn card fits it is played
  (TUNING.drawnMustPlay). You may only draw when nothing fits (TUNING.drawOnlyWhenStuck).
- No "your turn" words and no DRAW button: the yellow band shows where to act.
- Your hand is sorted by snack and number, 8s at the end (TUNING.sortHand).
- Squatch goes first against Mops (TUNING.firstTurn). In 2 players, Squatch first, then whoever lost goes first.
- A tie is possible only in a dead end (nobody can play, nothing to draw, same number of cards). The simulations never saw one.
- At the end, Mops's leftover cards turn face up.
- Turn marker: the player whose turn it is glows soft blue, the other is dimmed (same as the other ship games).
- Mops's lines play in both modes. "Hungry, kiddo? Have another!" comes every other time Squatch draws, so it doesn't nag.
- Moods: Squatch: happy (plays), cheer (8, Mops draws, one card left, wins), worry (Mops plays an 8 or has one card), facepalm (draws, loses),
  fidget (waiting 6 s), think (tie). Mops: think (his turn), gloat, groan, rear up (wins), bow (loses), shrug (tie), talk.

## PROPOSED ART (new, needs approval)
- The cards: white faces, dark outline, number and a small snack in the top-left corner (what peeks out of a fanned hand), a big snack
  in the middle. The wild 8: lavender face, purple 8, a four-colour wheel. The back: navy with a light-blue frame, a red ringed planet and stars.
- The four snack pictures (donut with pink icing and sprinkles, chocolate-chip cookie, blue ice pop with a bite, bumpy pickle).
- The table: a teal mat under the deck and the pile, and a dark-blue tray for your hand, on the same starry purple room as the other ship games.
- The snack chip beside the pile after an 8. The pass screen (the repo's dark card with the next player's figure).

## Yellow
- Only through the APPROVED YELLOW block (goPill: the rubber band round a rounded card): on the cards that fit (round the part you can see)
  or on the deck when you have to draw. Never on the start screen, Mops's turn, the snack picker, the pass screen or the end card.
- Buttons follow the real game (Dec 10 review): green #2bc48a pill for PLAY AGAIN and READY, blue #3478f6 for the mode switch,
  white for BACK TO SHIP and the snack buttons, 3px dark border, pressed = darker; no yellow outline on any button.

## Tapping a fanned hand
- Cards are 78x109 on a phone and 88x123 on an iPad. Each card keeps at least 44 px of its width and 44 px of its height uncovered
  (TUNING.minTap, rowStepMin 56, liftPx 8); a big hand goes into more rows (a 21-card hand still passes the 44x44 test on both sizes).

## How hard Mops is (simulated with the file's own rules engine: `node test/sim.mjs`, 2 x 20,000 games each)
Kid model: the yellow band shows him what fits, so he never misses a match; about half the time he plays any card that fits, otherwise
the snack he has most of; he likes to slam an 8 early (35%); he usually calls the snack he has most of.
- normal (default): kid wins 60.0% / 60.1%. About 25 turns a game for both sides (about 12 for the kid): roughly 1.5 to 2.5 minutes.
- easy: 82.3% / 82.8% (Mops plays any card that fits 80% of the time, plays 8s early, often picks a snack at random, misses a match 30%).
- hard: 46.0% / 44.8%. Hard counts cards (remembers which snacks you had to draw on, and how many of each are still out), keeps his 8s,
  and uses an 8 to switch to a snack you don't have when you are nearly out. Crazy Eights is mostly luck, so even good play
  wins only a little over half.
- Mops's believable mistakes on normal: 7% of the time he doesn't spot a card that fits and draws instead; half the time he plays any card
  that fits without a plan; 40% of the time he spends an 8 early; 30% he picks a snack at random.

## Plugging into Leg 1
- Not done here (leg1/ is another builder's): add id `crazyeights` (folder game8-crazyeights) to leg1/build-with-games.mjs to put it on the shelf.

## Classic-rules pass (Dec 11, 2026, Brian's ask: classic rules, normal about 50/50, hard with real lookahead)
- Rules: classic 52 cards (A, 2-10, J, Q, K in four snacks standing in for the suits), 7 each, eights wild (then pick a snack), first upturned card is never an 8, play a card matching snack or rank, nothing fits = draw until a card fits and play it, deck empty and nothing fits = PASS, both stuck = blocked game (fewer cards wins, equal = tie). No reshuffle.
- Kid-friendly choices (listed for Brian): you may only draw when nothing fits; a drawn card that fits must be played right away; first card turned is never an 8; hand is sorted by snack then rank; blocked game goes to the fewer cards.
- Mops: easy misses cards and picks snacks at random; normal plays any legal card 35% of the time and keeps 8s for later; hard = card counting (remembers every card played and which snacks you could not follow, plays to the snacks you are void in).
- Sim (20000 games): easy kid wins 79.7%, normal 50.6%, hard 40.9% (ties 3-4%; hard Mops wins 55.5%).
- Tests: 169 passed, 0 failed.
- Sound is OFF by default (`TUNING.sound = false`). PROPOSED: there is no on-screen sound switch yet; set `sound: true` to hear it.
- Backups before this pass: `*.html.before-classic`, `src-before-classic/`, `test-before-classic/`, `WORDS.md.before-classic`, `NOTES.md.before-classic`.
- Checked at 390x844, 1024x768 and 844x390 (a phone on its side now has its own short layout and a wide end card with the three buttons in a right-hand column).
