# Leg 1 — notes (Stormtop Station to the gas stop)

File: `leg1.html` (one file, plain JavaScript, one canvas, no libraries, no network, no fonts or pictures loaded).
Start: `startLeg(canvas, { leg: 1, onEnd, onSecret })`. It returns `{ stop() }`.
Opened on its own, the page plays Leg 1 and shows a small end card with PLAY AGAIN.
A host page sets `window.SHIP_LEG_HOSTED = true` before the script so it doesn't start by itself.

## What happens, in order
1. Take-off (3.2 s, no words): the delivery ship waits on the clouds beside Stormtop's dome, shakes, and shoots off to the right.
2. The card: a tiny map (Stormtop, then gas stop, then Mars) and one line. It waits for a tap (OK, or anywhere). Space/Enter do nothing.
3. The cabin: tap the floor to walk Squatch. The approved gold dashed outline shows the next thing to try: first Mops (the talk), then the game shelf, then the bench.
   Things to tap: Mops, Squatch himself (he scratches the itchy beard and puts it in his lap; tap again to press it back on), the snack-cake crate, the NO FUR sign, the shiny steel panel (shows his reflection), the shelf, and the bench.
4. The window, the whole time: Stormtop shrinks behind on the left, the gas stop grows ahead on the right, stars drift past.
5. The shelf: six games (backgammon added Dec 10) or WALK AWAY. Any game, as many times as you like (Dec 10: the one-game limit is gone, and so is Mops's "One game per trip" line).
6. The secret: 8 faint, still stars make an ostrich (head, neck, chest, back, tail, belly, knee, foot). Tap them dot to dot from the head (or from the foot) and it runs across the window, then `onSecret()` fires once. A wrong star quietly resets it. No yellow, no hint.
7. Done playing: after the talk, a DONE PLAYING button (bottom-right, 196x52) shows; it does the same as tapping the bench. Squatch walks to the bench, they sit and belt in (two clicks). Never automatic.
8. The end-of-trip cutscene (Dec 10): 19 shots, one line each, each waits for a tap; SKIP jumps to the landing (see the Cutscene section).
9. The landing (3.6 s, no words): the ship comes down onto its pedestal at the gas stop. The last frame shows the crate (Squatch's eyes in the gap) and Mops on the lot, and a NEXT button; NEXT calls `onEnd()`.

SKIP (bottom-left, 72x48) calls `onEnd()` at any moment of the leg (in the cutscene it skips to the landing instead), including take-off, the card, the shelf and the stub game. While a real game is running, that game's own SKIP is in charge.

## Plugging in the real games
Each slot looks for its game in this order: `startLeg`'s `opts.games[id]`, then `window.SHIP_GAMES[id]`, then falls back to the stub (name + DONE).
The ids and folders: tictactoe (game1-tictactoe), connect4 (game2-connect4), mancala (game3-mancala), checkers (game4-checkers), dots (game5-dots).
Picking a game calls `startShipGame(canvas, { onEnd })` on the same canvas; the leg stops drawing and ignores taps until the game calls `onEnd(result)`, then the cabin comes back and Mops reacts (`won: true` → he groans; otherwise he gloats and rears up).
Every game file defines a global named `startShipGame`, so a host that loads several on one page should save each one into `window.SHIP_GAMES[id]` right after loading it (or load each in its own frame). Tested with a fake game: it ran and came back to the cabin with no errors.

## The combined playable file
`leg1-with-games.html` is leg1.html with the six real games built in (backgammon added Dec 10) (made by `build-with-games.mjs`, which only reads the game files; re-run `node build-with-games.mjs` after any game changes).
Each game's code is sealed in its own scope (so their TUNING, drawSquatch and so on can't clash with each other or the leg) and registered in `window.SHIP_GAMES`; their stand-alone auto-start is switched off.
Tested on phone and iPad sizes: each of the six games opens from the shelf, and its own SKIP brings you back to the cabin with Mops's line, with no errors.
Picking a game waits for the finger to lift before the game starts, so that lift can't press a button on the game's first screen.

## PROPOSED choices (the repo didn't settle these)
- Where Leg 1 sits in the story: the repo's Chapter 1 ends inside this ship (beat 58 "the ship goes", then beat 61 in the cargo hold: the cake, the call from Stormtop, "Found him." / "Then you're both off."), and Chapter 2 opens with "They put us off here. This is the gas stop." PROPOSED: this leg is the quiet first stretch of that ride, after boarding (58) and before the call (61), so Squatch still has the disguise on (the beard already slipped off once in 58, so he keeps it in his lap a lot). The main game can play beat 61 between the bench and the landing, or right after the leg.
- The ship: the repo's grey UPS ship (see Scenery). Its flames and where it waits at Stormtop are PROPOSED.
- The cabin: a little passenger room on that ship: a big window, a bench with belts, a game shelf, a crate of snack cakes ("cargo"), a NO FUR sign (a callback to Stormtop's rule) and a shiny steel panel (a callback to "Two goats." in beat 56).
- Squatch's horns: the repo's approved disguise uses two toy boomerangs (red on his left, blue on his right) as horns, so that is what "little horns" means here. The jacket is the spare plain blue jacket (repo R39/R45). His fake beard is Mops's white beard.
- The talk: worry (will his family know him?), a joke (the itchy beard is Mops's own beard), and hope ("Fur and all."). Squatch only talks to Mops.
- The card's why: the ship stops for fuel on the way to Mars.
- The trip's end: SKIP ends the whole leg straight away (no landing). NEXT ends it after the landing.
- One game per leg (repo L23: "at most one per leg"); trying the shelf again gets "One game per trip, kiddo."
- The talk has to happen before the bench works, so nobody skips the story beat by accident (SKIP is still there). Before the talk, the bench just lets Squatch bounce on it.
- Mops follows Squatch around: when Squatch goes to a thing, Mops walks to stand beside him, a little in front, so he never hides a thing to tap. A tap on a character counts before a tap on a thing behind him.
- After a game, any result that isn't a win (including the game's SKIP) gets Mops's gloat ("The goat stays champion!").
- Talk bubbles wait for a tap. Small reaction bubbles (crate, sign, panel, bleat) fade after 2.8 s or at the next tap.
- The only yellow is the "go here" cue: a pulsing ring with a little arrow on a thing to tap, or a pulsing outline around the OK and NEXT buttons. Everything else avoids yellow (Mops's horns are a dull tan, the flames are orange-red, the gas stop's lights are teal).
- Leg 2 and Leg 3 aren't built in this file; asking for them plays Leg 1 and logs a warning.
- Sound is made in code (Web Audio) and only starts after the first tap: blips for taps and steps, a rumble on take-off and landing, a wobbly goat bleat, a click per seat belt, a rising chime per ostrich star and a jingle when it runs.

## Drawing rules kept
All of Squatch is in `drawSquatch(ctx, x, y, size, mood)` and all of Mops is in `drawMops(ctx, x, y, size, mood)`; nothing else draws them (the steel panel's reflection and the stub screen call those two functions).
mood is a list of words. Squatch: stand, walk, worry, scratch, lap, nobeard, cheer, facepalm, sit, peek, happy. Mops: stand, walk, talk, think, gloat, groan, rear, sit, bleat, headbutt, plus left/right for the way he faces.
`(x, y)` is where the feet touch the floor and `size` is the full height, so swapped-in drawings line up.

## TUNING (top of the file)
takeoffSeconds 3.2, landingSeconds 3.6, nextButtonDelay 0.7, cruiseSeconds 120 (time for the gas stop to grow), cruiseMaxProgress 0.82, walkSpeed 2.3 and mopsWalkSpeed 1.9 (heights per second), charSizePortrait 0.165 and charSizeLandscape 0.20 (share of screen height), reactBubbleSeconds 2.8, talkTapDelay 0.35, starCount 80, starSpeed 0.035, fixedStarCount 22, ostrichStarAlpha 0.42 (how faint the ostrich is), ostrichHitRadius 30, ostrichBothWays true, ostrichRunSeconds 2.8, cueColor (the only yellow), volume 0.55, minTextPx 16, minButtonPx 48.

## Tested (headless Chromium, playwright)
Phone upright 390x844 with touch taps, and 1024x768 sideways with a mouse: 86 checks passed, no console errors.
Checked: take-off → card → cabin → walking → the 6-line talk → crate, sign, panel, Squatch's beard, Mops's bleat → the ostrich (a middle star doesn't start it; in order it runs; onSecret fires once) → shelf → WALK AWAY → a stub game → DONE → back with Mops's line → one game per leg → bench → landing → last frame waits (Enter does nothing) → NEXT calls onEnd once → PLAY AGAIN. SKIP ends the leg during take-off, the card, the cabin, the shelf and the stub. Space/Enter never move a card on. No yellow pixels anywhere once the cues are hidden. Smallest text 16 px, smallest button 48 px.
Screenshots: `shots/` (phone-* and ipad-*, plus character-sheet.png with every mood).
The test scripts are in `test/` (run.mjs, realgame.mjs, combined.mjs, sheet.mjs). Combined-file screenshots: `shots/combined-*`.

## Approved art (Dec 9, 2026, ~10:30 PM PT)

Squatch and Mops are now drawn with the approved art from the game's repo, not the earlier hand-drawn stand-ins.
The same two functions, `drawSquatch` and `drawMops`, sit in all six ship files: leg1.html and the five games.
Each copy sits between `APPROVED ART START` and `APPROVED ART END` markers. The master copy is
`/workspace/ship-trip/art-port/characters.js`, and `art-port/inject.mjs` puts it into the six files.

- Squatch: the engine's Squatch (`src/game/60-frame-draw.js`, function `Re`, look `m5`). On the ship he wears the
  repo's pickup-day disguise:
  - the spare blue jacket (`src/modules/squatch-jacket.js`)
  - Mops's beard, worn short (`src/modules/pickup-people-art.js`, `drawMopsBeardShape`, WORN_BEARD)
  - the two toy boomerangs as horns (`src/modules/disguise-art.js`, `drawBoomerang`)
- Mops: the engine's Mops (`60-frame-draw.js`, function `Fe`) with his badge (`src/modules/ganitor.js`). He has the
  approved snipped short beard (`src/modules/mops-beard.js`, SNIPPED_BEARD_LEN 0.5).
- PROPOSED (my posing of the approved shapes, not repo art):
  - Squatch's bent-arm poses: cheer, facepalm, think, scratch, and holding the beard in his lap (fidget/lap)
  - his frown and worry brows
  - Mops's head tilts (think, gloat, groan), his rear-up and bow body tilts, and his sitting pose
- Layout fixes so the long side-on Mops doesn't cover Squatch:
  - Leg 1: Mops stands 1.15 to 1.2 Squatch-widths away. On the bench he sits on whichever side has room.
  - Checkers: the phone layout and the menu and end cards.
- Tests: run.mjs 86/86, realgame.mjs and combined.mjs (all 5 games, both sizes) pass with no console errors.
  Every game's own tests also pass.
- Side-by-side check: `/workspace/ship-trip/art-compare.png`. New screenshots are named `shots/approved-*.png`.


## Scenery from the repo (Dec 10, 2026, PT)

Brian asked whether I really looked at how the repo draws the station, the spaceship and the first planet. I had not: those three were my own stand-ins (a ring station with spokes, a rock with a hut, a red-and-white rocket). They are now ported from the game's own drawings. Backup of the old file: `leg1.html.before-approved-scenery`. Picture: `/workspace/ship-trip/scenery-compare.png` (repo left, ours right).

What the repo draws:
- Stormtop Station: no ring station. The opening card ("Stormtop Cloud Resort, floating above Jupiter.", `src/game/60-frame-draw.js`, card "jupiter", function `M5`) is a white dome with four windows and a red flag, on a bank of white clouds, above banded Jupiter (`Ut` in `src/game/00-core.js`). Midnight-blue sky `#1b2140`, white star dots.
- The spaceship: the UPS ship in the loading bay window (`docs/locked-rooms/delivery_room.py`, `_window`; Brian-approved locked room): grey hull `#c4c8d2`, darker belly stripe `#969caa`, four round blue portholes `#78aadc`, a dark door, a white UPS plate. At the gas stop (`src/game/20-ch2.js`, `JA`) the ship sits on a grey pedestal with a fuel box beside it.
- The first planet / gas stop: not seen from space. It is the ground-level lot "Gloop's Gas & Grub" (`20-ch2.js`, `JA`): dark sky `#1e2430`, tan ground `#9c8f80` with craters, a cream building with a navy sign, a red door, a red GAS pump.
- Mars: the title screen's Mars (`Ut "mars"`, three orange bands).
- The window: the bay window (`delivery_room.py`): flat navy `#323860`, white dots, a dark `#22242c` 6 px outline, a cream sill.

What is in the file now (markers `APPROVED SCENERY START/END` in leg1.html): `drawBandedPlanet`, `drawStormtopOnJupiter` (+ `drawDome`), `drawShip` (UPS hull), `drawGasLot`, `drawGasStop`. Used by the take-off (dome on Jupiter, zooming out as the ship leaves), the card's little map, the cabin window (Stormtop shrinking, gas stop growing), and the landing (the Gloop lot, Mars up high, the ship settling onto its pedestal).

PROPOSED (the repo has nothing like it): the gas stop seen from space as a small rock carrying the building and pump; the ship's flames and the belly flames; the ship waiting on the clouds beside the dome; the cabin itself; the exact framing. Two small changes from the repo: the dome's four windows are porthole blue instead of the card's gold (gold is only for "go here"), and the UPS letters, Gloop in his window and any text under 14 px are left out.
The five games draw only stars and planets as backdrops (no station, ship or gas stop), so there was nothing to fix in them.

## The yellow outline (Dec 10, 2026, PT)

Brian: the yellow lines around things differed from what was approved. Source: `src/modules/outline.js` (`highlightLine`, `plainOutline`, `bandOutline`, `OUTLINE`): gold `#ffcf33`, DASHED (dash 12, gap 8.4, flat ends), 7.5 px wide on the game's 960 px picture, no glow, pulses between 70% and 100% (alpha 0.85 + 0.15 sin 4t), 4 px padding, a rounded box (radius 8) or a straight-sided band of up to 12 corners (radius 7). Never a circle, arrow, dot or glow. Yellow means only "go here and act". Picture: `/workspace/ship-trip/yellow-compare.png`. Backups: `*.before-approved-yellow` next to each of the six files.
All six files now carry one shared block (`APPROVED YELLOW START/END`: `goLine`, `goBox`, `goBand`, `goRound`, `goSegment`). Width, dash and padding scale down with the screen using the same ratios (3 px on a 390 px phone, 7.5 px at full size).
- Leg 1: dashed box round Mops, then the shelf, then the bench, and round OK / NEXT (was a yellow floor oval + bobbing arrow + thick ring).
- Tic-tac-toe: box round each free square (was a yellow dot in each).
- Four in a row: box over each open column (was bobbing yellow arrows).
- Mancala: box round each pit you can tap (was a glowing thick yellow pill). The hint now reads "TAP A DASHED PIT".
- Checkers: box round each square you can move to (was a solid yellow dot).
- Dots and boxes: band round the line you touch or the hint line, plus one box round the "play again" button (was a fat solid yellow line and yellow-filled menu buttons; those buttons are now sky blue).
Open question for Brian: the repo outlines ONE goal at a time. Boxing every free square or open column (as the games did with dots/arrows) is busier. It is easy to cut down to just the best move or the hovered one.

## Games: no limit (Dec 10)

Removed `gamesPerLeg` and Mops's "One game per trip, kiddo." line. The shelf opens every time and any game can be replayed. (The repo's L23 said "at most one per leg"; Brian overruled it on Dec 10: "we should be able to play as many games as we want during the trip.")

## Story check: the hold, being found, the tape (Dec 10, 2026)

See the report. In short: the repo has them as stowaways in the cargo hold (hidden in a crate), found by the crew, and put off at the gas stop; Chapter 1's manager recognises that Squatch is not a goat from the security tape. Leg 1's passenger cabin does not match that. Not changed in the build (see below); both options are written up. Dialogue is rewritten (PROPOSED) to be hopeful but unsure about the family: see WORDS.md.

## Tested Dec 10 (headless Chromium, 390x844 phone with touch, 1024x768 iPad)
- Leg 1 `test/run.mjs`: 92 checks, 0 failed (two games in a row now checked), no console errors, no yellow once cues are hidden, smallest text 16 px, smallest button 48 px.
- `realgame.mjs` and `combined.mjs` (all five real games from the shelf, both sizes): pass, no errors.
- Each game's own tests: Four in a row all pass, Mancala 44/44, Dots all pass, Checkers no errors at both sizes (its yellow-pixel check only looks at the start screen). Tic-tac-toe has no test file; `yellow/ttt-test.mjs` (new) checks the gold boxes, text size and errors at both sizes: pass.
- Screenshots: `shots/scenery-phone-*.png`, `shots/scenery-ipad-*.png`; each game's `shots/yellow-*.png`.

## Brian's decision, Dec 10, 10:45 AM PT: the cabin stays
Leg 1 stays in the passenger cabin. It is the PROPOSED ship ride (the repo puts them in the cargo hold, in their crate). The hold now appears only in the end-of-trip cutscene, where they go back to their crate.

## The rubber band, v2 (Dec 10, about 11 AM PT)
Brian (10:47 AM): our yellow looked different from the approved "rubber band". What the repo really draws (read from `src/modules/outline.js` and measured in the running game): the band is the convex hull of the thing's own drawn pixels, padded 4 px, at most 12 corners, corners rounded (radius 7). The line is gold `#ffcf33`, 7.5 px on the 960 px picture, dashes 12 long with 8.4 gaps, with ROUND ends and round corners (v1 had flat ends, which was the visible difference), no glow, and no marching. The only motion is the breathing: alpha 0.85 + 0.15 sin(4t). People standing in front of a thing cover its band. Plain boxes (`highlightBox`) use flat ends.
There is no stretch, snap or elastic animation in the repo: "rubber band" is the shape (stretched round the thing like a band), not a motion. The older marching-dash ring with a glow and an arrow (`ringZone`) is legacy and not approved.
All six files now share block v2 (`APPROVED YELLOW START/END`): `goBand`, `goThingDrawn` (band round a drawing, from its own pixels), `goThingOnScreen` (band round something already on screen), `goPill`, `goBox`, `goRound`, `goSegment`. Multi-target outlines are back (Brian, 10:47: outlining every open spot is fine); the one-at-a-time change was undone.
Picture: `/workspace/ship-trip/yellow-rubberband-compare.png` (repo frames vs ours). Animated: `rubberband/hi.gif` (repo), `rubberband/ours-leg1.gif`, `rubberband/ours-ttt.gif`.

## The end-of-trip cutscene (Dec 10, PT) — PROPOSED
Brian's story: when the player says they're done, Mops goes to the bathroom by the cockpit. Isfred watches the security tape and calls the pilot. Mops overhears. He runs back ("Squatch, quick! We gotta hide."), they hide in the crate in the hold, the crew finds them, and they're put off at the gas stop in the crate.
Shots (one tap each; words in WORDS.md):
1. Cabin: Mops gets up and leaves.
2. The security tape (the repo's own tape close-up: the very tall goat on the ramp, beard in his paws). Isfred: "That is not a goat."
3. Isfred's office (the locked office picture). He jumps.
4–11. The cockpit: Isfred on the call screen, the pilot at the console, Mops listening at the bathroom door.
12–13. Cabin: Mops runs back; Squatch: "Weent?"
14–19. The hold: Squatch gets into the crate; the crew member comes down the stairs; Mops bleats; the lid comes up; "Then you're both off."
Then the landing at the gas stop, with the crate and Mops on the lot, and NEXT.
Art from the repo (rendered from the running game by `cutscene/assets.mjs`, stored in leg1.html between `CUTSCENE ART START/END`): Isfred (`drawIsfred`), the crew member (`drawCrew`), the office (`office-room-empty-v3.png`), the tape screen (`drawTapeScreen`), the hold (`drawHold`, a placeholder picture in the repo itself), the crate (`drawPkCrate`). Squatch and Mops are the approved ports already in the file.
Changed from the repo, so gold stays only for "go here": the crew member's gold buckle and cap button, and the office poster's little yellow sun, are turned the cap's orange `#f08a24`; the crate is shown without its yellow bucket.
PROPOSED (no repo art): the cockpit (window, console, call screen), the bathroom door and its toilet sign, the pilot (drawn as the repo's crew member), all staging and timing, name tags "Pilot" and "Crew".
Fits the decided beats: beat 61 (found in the hold), "That is not a goat." (repo), R50/R54 (the office tape scene), and Chapter 2's opening "They put us off here. This is the gas stop." (the leg ends just before that line, so Chapter 2 can say it).

### Open questions for Brian
1. Names: is the pilot one of the crew, or someone new? Does the pilot need a name (or just "Pilot")? Is the crew member who finds them the same person?
2. Who finds them: the crew member (as in the repo's beat 61), the pilot, or both?
3. Does the pilot also fly the ship (one person), or is there a separate pilot and crew?
4. How Chapter 2 opens: the leg ends with the crate and Mops on the lot and the ship still parked. Should the ship fly off first, and does Chapter 2's "They put us off here. This is the gas stop." come right after NEXT?
5. Isfred's lines: is "I own that goat" the right kind of funny, or too mean?
6. Is it OK to recolor the crew's gold buckle and the poster's sun orange (gold is only the cue), and to leave the yellow bucket off the crate?
7. The pilot has no approved art: draw a pilot, or keep the crew look?
8. The cutscene is 19 taps. Shorter?

## Tested Dec 10, about 11:30 AM PT
See the report; logs in `yellow/logs/`. Cutscene shots: `shots/cutscene-phone-NN.png`, `shots/cutscene-ipad-NN.png` (NN = shot 00–18, 99 = the gas stop).

## Backgammon on the shelf (Dec 10, about 11:20 AM PT)
A sixth shelf slot (burnt orange, a board-points icon, "BACKGAMMON") launches `game6-backgammon/backgammon.html`, added to `build-with-games.mjs`. Backgammon's yellow block was swapped for the rubber band v2 (in `src/part0-yellow.js`, `src/part1-head.html` and the built file; backups `*.before-rubber-band`).

## Speech bubbles and SKIP, the repo's way (Dec 10, about 12:30 PM PT)
Brian, 12:04 PM: "there's a line in many of them and it cuts through red talk box in places. make sure your skip button follows the rules from elsewhere."
- The stray line: our bubbles drew the tail first, then a wide white "rubber-out" stroke and a grow-in, so a dark edge line showed through the
  bubble near the tail; in the cockpit the tail under Isfred's screen ran straight through the red "Isfred Bar Neshuman" name tag.
- Now every bubble (the cabin, the cutscene, all six games) is the repo's bubble, copied from src/game/60-frame-draw.js and
  src/modules/bubble-tail.js: white, outline 4 (3 small), corners 18, name tag on the top left (30 high, corners 12), the tail drawn
  AFTER the bubble with a small white patch over the seam, no "..." dots, no grow-in. The shared code is shipui/ship-ui.js.
- SKIP is the repo's button (src/modules/skip.js, DECISIONS.md lines 727 and 1550-1554, CLAUDE.md line 64): white, dark text, 2px dark
  border, corners 14, 14px bold, 44 high, top right 6px in, "SKIP · thing". It shows 3 seconds into the watch-only parts (takeoff, the
  cutscene, landing) and jumps to their end; in the cabin it is always there (the ship brief says the trip can be left any time).
- Words PROPOSED: SKIP · trip, SKIP · scene, the name tags (see WORDS.md).

## Progress, Dec 10, 12:57 PM PT (bubbles, SKIP, rules cards)
- Done: the repo bubble and SKIP are in Leg 1, the cutscene and all six games (shared code shipui/ship-ui.js, put in by shipui/insert.py).
  The HOW TO PLAY card is in all six games (words in shipui/rules.py and each game's WORDS.md, all PROPOSED; test shipui/rules-test.mjs).
- A full test run at 12:21-12:44 PM PT passed everything (logs in yellow/logs). Afterwards one more bubble fix: a tail coming out of
  the top of a bubble now goes to the right of the name tag (phone cockpit: the tail was poking out from behind Isfred's red tag).
- Next: final rebuild + full re-run (cutscene/runall.sh), cutscene sheets, bubble-skip-compare.png.

## Dec 10, about 2:35 PM PT: Brian's "your call" decisions
- No SKIP on any game's end card (it already has PLAY AGAIN, the mode switch and BACK TO SHIP); SKIP stays everywhere else.
  On the end card the "?" moves into the top-right corner. Done in all six games and in leg1-with-games.html (rebuilt).
  Backups: *.before-endcard-skip. Tests changed to expect no SKIP on end cards; new test shipui/endcard-skip-test.mjs (tic-tac-toe).
- Kept as they are: "SKIP · trip", "SKIP · scene", "SKIP · game"; the "Mops" name tags on game bubbles; Mops's "Weeee-eenn-nnttt!" in backgammon.

## Dec 10, about 3:30 PM PT: Brian's review ("ganitor should be in bathroom when he overhears")
- Staging fixed: Mops is now INSIDE the little bathroom (new bathroom shots, with the door, mirror, sink, toilet), ear to the door, while Isfred
  and the pilot talk in the cockpit. In the cockpit the bathroom door is SHUT and nobody is next to the pilot. Two bathroom shots: "That sounds
  like Isfred." (before the call) and "Uh-oh." (after). He only leaves to run back to Squatch. The cutscene is now 20 shots (was 19).
- Overheard lines (the cockpit call) now carry the repo's ear icon (60-frame-draw.js about line 1279; CLAUDE.md rule 10 "overheard lines get an ear icon").
- Lines changed (PROPOSED): cockpit talk now uses the repo's "best worker" idea and drops "I own that goat" (the repo's Isfred never owns Mops).
- Tag for the ship's crew in the cockpit is "UPS" (the repo's speaker), not "Pilot".
- Card line now "Heading for Mars, to find Squatch's family." (the repo names the gas stop and Phobos only later: REVIEW-RULES 20, first mention).
- Shelf name "FOUR IN A ROW" now matches the game's own title "STACK FOUR".
- Backups: *.before-review.

## Dec 10, about 3:50 PM PT: art review, button review, cutscene order
- Art: drawSquatch/drawMops are byte-identical in all seven files and match the repo's engine drawing (art-compare-review.png). Office = the locked office-room-empty-v3 (pixel-checked).
- Cutscene re-ordered (Brian): cabin "Be right back" -> Mops visibly walks to the bathroom and the door shuts (silent shot) -> card "Meanwhile, back on Stormtop..." -> tape -> office -> Isfred on the phone -> card "Back on the ship..." -> cockpit call (ear icon, Mops overhears from the bathroom) -> "Uh-oh." -> run back -> hold. 25 taps (was 20). Nothing auto-advances.
  The repo has no meanwhile card nor an Isfred-calls-the-ship scene (searched src, docs, tests; the clone is shallow, one commit; the GitHub CLI is not logged in so PR #199 could not be read). Card style copied from the repo's "later" card.
- Buttons now follow the real game (90-input-shell.js big button, scoreboard.js NEXT, continue.js, spacesuit-parkour.js): flat, no drop shadow, no gloss;
  green #2bc48a pill with white words (OK, NEXT, DONE, GOT IT, PLAY AGAIN), blue #3478f6 for the mode switch, white plain buttons for the rest (BACK TO SHIP, WALK AWAY, DONE PLAYING, SKIP, ?, HOW TO PLAY); 3px dark border; pressed = darker, never smaller.
  Yellow on a button: only the soft pulsing ring the real big button gets after waiting 3 s for a tap. The dashed band is gone from buttons (it is for things in a picture).
  End cards and rules card use the repo's dark #1e2430 card with a white border. Shared code: shipui/ship-ui.js ssDrawBtn, ssPulseRing.
- Mops's names for Squatch: "kiddo" in every game.
- Backups: *.before-artreview. Comparison: /workspace/ship-trip/buttons-before-after.png

## Dec 10, about 4:15 PM PT: best of both (Brian: "Keep your new version, consider any part of hold scene that should be merged in")
- Kept the bathroom / meanwhile / cockpit version. Merged from the real game's beat 61 (pickup-lines.js 217-262, pickup.js 1405-1545), word for word:
  the ship's speaker "A Wookiee snuck on board." heard in the cabin (ear icon, a drawn wall speaker, PROPOSED art), Squatch "A Wookiee? Where?!",
  Mops "...They mean you.", Squatch "I'm a SASQUATCH.", and in the hold the crew's "Out of the way, goat." before Mops's bleat.
- Trimmed: the "Back on the ship..." card, "Maybe he ran away?", "From Employee of the Month? Never!", "Squatch, quick! We gotta hide.", "Weent?". Still 25 taps.
- Left out: "They checked their security tapes." (already shown) and the cake box (would slow the rush; it is the repo's own Chapter 1 moment).
- Backups: *.before-merge.
- 5:00 PM: combined.mjs "SKIP leaves the game open" was the test, not the game: it tapped the bottom-left corner first, which is HOW TO PLAY, and the rules card then swallowed the SKIP tap. SKIP (top right) works in all six embedded games. The test now taps SKIP top right and exits 1 unless every game goes back to the cabin (12/12 pass). Backup: test/combined.mjs.before-skipfix.
- Speaker line in the cabin: a small round wall speaker (PROPOSED art), bubble under it with the ear icon.

## Dec 11, 2026, about 1:45 AM PT: the rip in the hold — APPROVED by Brian (Dec 11, 2026): the three lines and the rip art
- New lines (APPROVED), between "Nice try." and the end of the hold scene, with the lid up and Squatch in the crate in his goat disguise:
  UPS crew "Hold still, goat." / Squatch "My disguise!" / UPS crew "That is no goat. Found him." (this replaces the plain "Found him."). The cutscene is now 27 taps.
- New art (APPROVED): the rip frame. 0.6 s into "Hold still, goat." a quick burst of white rip lines, then the blue jacket, the red and blue boomerang horns and the white fake beard fly off, spin and land on the hold floor (simple flat shapes in the disguise's own colours, thick dark outlines). A soft whoosh plays (sound is still off until the player turns it on). The pieces stay on the floor for the rest of the hold scene.
- From the rip on, Squatch is drawn plain (no jacket, no horns, no beard) for the rest of Leg 1 (flag st.sqPlain; the arrival at the gas stop only shows his eyes in the crate gap). Mops keeps his snipped beard.
- Squatch's "My disguise!" bubble points at him in the crate.
- Not changed: Chapter 1, the handshake, the title screen, the repo (read-only; a cloud agent is adding the same rip to PR #223).
- SKIP: DECIDED by Brian (Dec 11, 2026): in Leg 1 SKIP stays top right, matching the real game (the repo's skip.js, "SKIP · scene"). The bottom-left rule is only for the chapter pieces.
- Backups: *.before-rip (leg1.html, leg1-with-games.html, WORDS.md, NOTES.md, test/cut.mjs). Test cut.mjs now expects 27 shots.
- Before/after close-up at phone size: /workspace/ship-trip/rip-before-after-phone.png. Close-up script: test/rip-closeup.mjs.

## Dec 11, 2026: end-card title size
- The standalone "Leg 1 is done." title is now 24 px, the one end-card title size for every piece and leg (backup leg1.html.before-endtitle). Nothing else changed in Leg 1.
