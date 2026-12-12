# Ship game 7: Hide the Snacks (notes)

File: `hidesnacks.html` (one file, plain JavaScript, one canvas, no libraries, nothing loaded from anywhere).
Start: `startShipGame(canvas, { onEnd })` → `onEnd({ won, passed: true, points })`. SKIP → `{ won: false, passed: true, points: 0 }`.
Opened on its own it starts by itself and shows "BACK ON THE SHIP" + "PLAY HIDE THE SNACKS" after it ends (same as the other six).
Built from `src/` by `node build.mjs`. The build puts in the shared approved Squatch and Mops art from `../art-port/characters.js`
(byte-identical to the other games) and the shared ship UI from `../shipui/ship-ui.js` (via `shipui/insert.py`).
All character drawing is only in `drawSquatch` and `drawMops`.
Built Dec 10, 2026 (evening PT) while Brian was away ("go as far as you can without more input"). Not yet added to leg1-with-games.html
(that is Leg 2's shelf: game 7 belongs to Leg 2).

## How it plays
- Start screen: PLAY MOPS or 2 PLAYERS (both figures on each button), HOW TO PLAY bottom left, SKIP top right.
- Hiding: your 5 crates (lengths 5, 4, 3, 3, 2) are already hidden at random in your 8x8 hold. Tap a crate to pick it (white edge),
  tap a square to move it there (it shifts to fit), tap it again to turn it. SHUFFLE = new random spots. READY = done.
- Playing: the big hold on top is the other side's. Tap a square: a white scanner drops onto it, then a red burst (hit) or a grey dot (miss),
  and "HIT!", "MISS" or "CRATE SUNK!" floats up. A sunk crate is shown (darker wood). The small hold below is yours, with Mops's taps on it.
  The little crate pictures next to the heading show which crates are still hidden.
- Against Mops: Squatch taps, Mops answers by himself, one tap each. Nothing else moves on by itself.
- 2 players: PASS TO SQUATCH → he hides → PASS TO MOPS → he hides → PASS TO SQUATCH → tap → DONE → PASS TO MOPS → tap → DONE → ...
  The pass screen covers both holds completely (tested: not one crate pixel shows) and waits for I'M READY.
  Mops still talks in 2 players. PLAY AGAIN keeps 2 players, and whoever lost goes first.
- End: once the last crate is found, every crate is shown for 1.5 s, then the end card (waits for a tap; Enter and Space do nothing):
  Mops's line in the repo bubble, YOU WIN! / SQUATCH WINS! / MOPS WINS!, PLAY AGAIN, the mode switch, BACK TO SHIP. No SKIP on it.

## Yellow (only "go here and act")
- The approved rubber band (APPROVED YELLOW block, from the repo's outline.js: gold #ffcf33, dashed, round ends, no glow, gentle 85-100% fade)
  hugs the big hold when it's your turn to tap. Gone while the scanner drops, during Mops's turn, after a 2-player tap, and on every card.
- The green READY, I'M READY and DONE buttons get the real game's soft pulsing ring after waiting 3 s (ssPulseRing). No button gets a yellow outline.
- Nothing else is yellow: crates are brown wood (#b8642e), hits red, misses grey-blue.

## PROPOSED choices for Brian
- One tap per turn, hit or miss (TUNING.extraShotOnHit false). Some families play "hit = go again"; flip the switch for that.
- Your crates start already hidden at random (TUNING.startShuffled), so a kid can tap READY straight away.
- Squatch taps first against Mops (TUNING.firstTurn).
- No letters or numbers on the hold.
- Points: 100 for a win, plus 10 for each Mops crate Squatch sinks (the 10s count even in a loss). A loss with no crates sunk = 0.
- The smug line ("One more crate and I win!") replaces Mops's sink line when he leaves Squatch with 1 crate and is ahead.
- The "Hidden information" screens are the pass screens (2 players). Against Mops, Mops's crates stay hidden and Mops does not cheat:
  he only knows what Squatch's hits and misses tell him.
- Squatch's moods: cheer (he hits or sinks), worry (Mops hits, or Mops is smug), facepalm (Mops sinks his crate, or he loses), fidget (waiting 6 s).
  Mops's moods: talk, think (his turn), groan (hit), gloat (he hits), headbutt (he sinks), shrug (he misses), rear up (wins), bow (loses).

## PROPOSED ART (no approved art yet)
- The cargo hold: dark steel wall panels with rivets, a deck strip at the bottom.
- The hold grid: a steel frame with corner rivets, blue floor squares in a soft checker.
- The snack crates: wooden planks, steel corner bolts, a little pink snack-cake sticker.
- The hit burst (red star with a white middle), the miss dot (grey-blue), the white scanner ring, the floating HIT! / MISS / CRATE SUNK! tags.
- The pass screen card (the repo's dark card with the next player's figure).

## How hard Mops is (`node test/sim.mjs`, the file's own rules engine; results in test/sim-results.txt)
Kid model: when he has a hit he hasn't finished, 8 times in 10 he taps next to it (and along the line 6 times in 10 when two hits line up);
otherwise he taps any open square. He hides his crates with SHUFFLE. He needs about 43 taps to find all 5 crates.
- normal (default, smartChance 0.05, followHitChance 0.45): kid wins 59.8% of 4000 games.
  A sharper kid (9.5 in 10 next to hits, 9 in 10 along the line) wins 62%; a sloppier one (6 in 10, 3 in 10) wins 50%.
- easy (follows up a hit only 1 time in 4, else random): kid wins 80.9%.
- hard (probability-density targeting every tap: counts every way each crate still hidden could fit, taps the likeliest square,
  and finishes off hits first): kid wins 16.5%. Mops needs about 33 taps.
- Mops's believable mistakes on normal: he often forgets to follow up a hit and taps somewhere random instead.

## Length
About 40 taps each against Mops on normal. Mops's turn takes about 1.5 s, the kid's perhaps 2 s, so a game is about 2 to 3 minutes.

## Sizes
- Phone 390x844: the squares you tap are 46 px; your small map's squares 22 px (not tapped). Buttons 44-60 px high.
- iPad 1024x768: squares 61 px, small map 21 px. Smallest text 14 px.

## Tests (`node test/test.mjs`, headless Chromium, playwright from leg1/test/node_modules; log in test/test-log.txt)
Phone 390x844 and iPad 1024x768 with touch taps, plus a desktop 1280x800 mouse check.
124 checks passed, 0 failed (final run Dec 10, 2026, evening PT). Screenshots in `shots/`.

## Not checked
- Not played on a real phone or iPad, and the sounds were never heard (made in code: scanner whoosh, hit thud, miss plop, sink fanfare, bleat).
- The kid model is a guess at a typical 10 to 11-year-old; real playtests should re-tune TUNING.mops.normal.

## Classic-rules pass (Dec 11, 2026, Brian's ask: classic rules, normal about 50/50, hard with real lookahead)
- Rules: classic hidden fleet on an 8x8 hold; crates of 5, 4, 3, 3 and 2 squares, tap a square, hit/miss, sink a crate by hitting every square, first to sink all 5 wins.
- Mops: easy mostly random; normal hunts around a hit about half the time; hard = probability targeting (counts every place a remaining crate could still fit and shoots the likeliest square,).
- Sim (4000 games): easy kid wins 80.9%, normal 50.3%, hard 17.1%.
- Tests: 184 passed, 0 failed (the pulse-ring checks are timing-sensitive on a busy box).
- Sound is OFF by default (`TUNING.sound = false`). PROPOSED: there is no on-screen sound switch yet; set `sound: true` to hear it.
- Backups before this pass: `*.html.before-classic`, `src-before-classic/`, `test-before-classic/`, `WORDS.md.before-classic`, `NOTES.md.before-classic`.
- Checked at 390x844, 1024x768 and 844x390 (a phone on its side now has its own short layout and a wide end card with the three buttons in a right-hand column).
