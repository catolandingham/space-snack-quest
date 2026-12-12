# Leg 2: notes (the gas stop to Phobos)

Files:
- `leg2.html`: the leg on its own (one file, plain JavaScript, one canvas, no libraries, no network, no fonts or pictures loaded). Every shelf game runs the stub (name + DONE) here.
- `leg2-with-games.html`: the same leg with every ship game file that exists built in. Made by `build-with-games.mjs`, which only reads the game files. Re-run `node /workspace/ship-trip/leg2/build-with-games.mjs` whenever a game file changes or a new one lands. A game whose file is missing (or has no `startShipGame`) is left out and its slot shows the stub. It looks for Crazy Eights in `game8-crazyeights/` or `game9-crazyeights/`.
- `WORDS.md`: every word on screen. `test/`: the tests. `shots/`: screenshots and contact sheets.
- `work/make-leg2.py` + `work/parts/`: how leg2.html is made (see "How it's built").

Start: `startLeg(canvas, { leg: 2, onEnd, onSecret })`. It returns `{ stop() }`. A host page sets `window.SHIP_LEG_HOSTED = true` before the script so it doesn't start by itself. Opened on its own, it plays Leg 2 and shows a small end card with PLAY AGAIN.

## What happens, in order
1. Take-off (3.2 s, no words): Gloop's Gas & Grub lot (the repo's Chapter 2 picture). The ride sits on its pedestal beside the FUEL box, whose light is green (full tank). It shakes, lifts on two belly flames, and shoots off up and to the right. The pedestal and the FUEL box stay behind. Mars is small and far off, high in the sky.
2. The card: a tiny map (gas stop, then Phobos, then Mars, with the ship flying the first gap) and one line. It waits for OK, or a tap anywhere. Space and Enter do nothing.
3. The cabin, a different ship from Leg 1, so it's sea-green, not blue. Tap the floor to walk Squatch. The gold dashed rubber band shows the next thing to try: Mops first (the talk), then the shelf, then the bench.
   Things to tap:
   - Mops: the talk, then his bleat.
   - Squatch: the itchy beard comes off into his lap, or goes back on.
   - The route board: Mops says "The board says Phobos. Then Mars." (repo).
   - The fuel gauge: "We filled the tank. That's our ticket."
   - The soup spill on the floor: Mops can't help it. He scrubs it with his short beard, it shines, then he says "Old habits, kiddo."
   - The shelf and the bench.
4. The window, the whole time: the gas stop shrinks behind on the left. Phobos grows ahead on the right, with Mars, much bigger and farther away, rising at the right edge. Stars drift past.
5. The shelf: nine games, newest first (Crazy Eights, Code Breaker, Hide the Snacks, then the six from Leg 1), and WALK AWAY. You can play as many as you like (Brian, Dec 10).
6. The secret: the same 8-star ostrich as Leg 1 (head to foot, or foot to head), placed higher and nearer the middle of the window, a little smaller, among different faint stars. Tap the stars dot to dot and it runs across, then `onSecret()` fires once. A wrong star quietly resets it. No yellow, no hint.
7. Done playing: after the talk, DONE PLAYING (bottom right) or the bench. They sit and belt in (two clicks). Never automatic.
8. Landing (3.6 s, no words): Chapter 3's landing pad on Phobos, with Mars big in the sky. The ride comes down on its belly flames, puts out two little legs and settles on a painted ring. The last frame: the door slides open, and Squatch (still in his goat disguise) and Mops stand on the pad looking at Mars. A NEXT button shows; NEXT calls `onEnd()`. Chapter 3 then opens right there ("Phobos! Mars is RIGHT next door!").

SKIP is the repo's button, top right, "SKIP · trip". It shows 3 s into the take-off and the landing, and is always there in the card, cabin, shelf, stub game and on the last frame. It calls `onEnd()` at once. While a real game runs, that game's own SKIP is in charge. Leg 2 has no end-of-trip cutscene (Leg 1's hold-and-crate cutscene belongs to Leg 1's story), so there is no "SKIP · scene".

## Story beats found in the repo (decided-beats check, read-only, repo at commit bf392fe, the same as GitHub's main today)
Where Leg 2 starts (the end of Chapter 2, `src/game/20-ch2.js`):
- Line 1166: Chapter 2 opens with "They put us off here. This is the gas stop." (where Leg 1 ends).
- Lines 1216, 1510, 1545-1550: they earn coins (Squatch washes dishes, Mops cooks tickets), "New jar. Thirty coins. Tank time.", then Rusty says "Coins? Pump's yours." and Mops says "Full tank."
- Line 6 (`C0 = { x: 820, y: 250 }`), line 864 (the BOARD spot on "ship"), and lines 1873-1905 (function `JA`): the ship on the lot is a pale grey rounded hull with three sky-blue portholes, on a grey pedestal, with a FUEL box whose light blinks red until the tank is full, then turns green. The chip at line 411 says "Squatch: run to the ship and get on board".
- Lines 1560-1575 (function `YA`): they board and hide. Squatch: "Next stop: Phobos!" Mops: "The board says Phobos. Then Mars." Then the Chapter 2 tally, then Chapter 3.
- Also in Chapter 2: the soup note (lines 1455-1459), "THE GUARDIANS FOUND ME IN SPACE!" / "...Eat up, kiddo."; the greasy pot Mops scrubs with his beard (lines 1314-1342, "Twenty years of floors. Pots are easy."); Squatch sings from the crate to lure the bots (line 1551). The Mars postcard (line 2282, "Greetings from MARS! Big furry ...", signed "B.") is an optional secret, so the talk doesn't lean on it.

Where Leg 2 ends (the start of Chapter 3, `src/game/30-ch3.js`):
- Lines 405-434: Chapter 3 starts on the "pad" (the Phobos landing pad) with Squatch and Mops at the right, then the card "Chapter 3 · Phobos", the ROUTE BOARD panel ("NEXT STOP: PHOBOS (moon of Mars)", lines 962-973), then "Phobos! Mars is RIGHT next door!", Mops's warning that folks here still jump at a Squatch, the brochure ("The address is under the coffee."), and "We need someone who knows the way." So Leg 2 leaves the address problem and Zip for Chapter 3.
- Line 786 (function `m6`): the pad is drawn with dark sky `#151a2c`, white dots, Mars at (560, 120) radius 70, grey ground `#8a8378` from y 380, flat craters `#766f65`, a dark EDGE post, and Zip's pretzel stand (gold sign).
- Lines 998-1000 (the "starmap" panel): Phobos as a plain grey `#9c8f80` dot. That is the only view of Phobos from space.

Decisions (`docs/DECISIONS.md`):
- S3 (line 2014): "They leave as passengers on the UPS ship... put off at the Gas Stop, and their Chapter 2 wages buy soup, then another ride."
- L15 (line 2217): Phobos is named as the little moon by Mars when they arrive. L23 (line 2225) and the D18 note (line 2408): a ship-window scene and one card per leg, with optional mini-games.
- Still open in the repo: L24 / O17 (lines 2226, 2308), "The next ride after the Gas Stop: another delivery driver, or a passenger shuttle, and the fare". O22 (line 2313): which ship they ride at Mars (probably Zip's).
- The ship: Leg 2's ship is NOT the UPS ship. The code has them fill up and board the ship on the gas-stop pedestal (JA), which is drawn differently from the UPS ship (three portholes, paler, no belly stripe). Leg 2 uses that ship as the repo draws it.

## PROPOSED choices (the repo didn't settle these)
- The ride's story: they paid with the full tank (Mops: "We filled the tank. That's our ticket."). This matches the code (coins, then a full tank, then boarding) while the repo's O17 (which ride, what fare) is still open. Nobody else is seen on board, and whoever flies it stays up front. Squatch keeps the disguise on anyway.
- The UPS ship is gone when Leg 2 starts: the gas-stop pedestal holds the next ride. Leg 1's last frame shows the UPS ship on that pedestal (its open question: should it fly off before Chapter 2?). If Brian wants both ships on the lot, Leg 1's arrival or Leg 2's take-off needs a small change.
- The cabin: sea-green walls, a blue bench, the game shelf (two boards on a phone, one on an iPad), a route board, a fuel gauge, and a soup spill. The talk carries this leg's beat: Squatch is thrilled about the Guardians' note (the player knows Mops wrote it), worried that Mars is so big, and they joke about the dishes and the pots.
- The talk must happen before the bench works (as on Leg 1). SKIP is always there.
- Mops stands level with Squatch at the route board and the gauge, so his bubble never covers Squatch. At the spill, they stand on opposite sides of it.
- The card names Phobos (the end of Chapter 2 already did). Its why is "the little moon right by Mars".
- The arrival frame leaves out Zip's stand: Zip is first seen in Chapter 3, and the stand's sign is gold, which is only for "go here". The landing ring painted on the pad is new.
- Portrait framing of the landing: closer in than the iPad's, with Mars placed up in the tall phone sky.
- Mops's after-game lines: "Beginner's luck again, kiddo." (won); "The goat stays champion!" (anything else).

## PROPOSED ART (no approved art exists for these; please approve)
1. The ride in flight: the repo's gas-stop ship with an orange back flame, two belly flames, two little grey landing legs, and a door under the middle porthole (it slides open on Phobos).
2. Phobos seen from space: a lumpy grey moon in the pad's own ground colours, with one big crater and a few small ones.
3. Mars at the window's edge, and big in the phone's sky at the landing. This is the repo's own Mars drawing (three orange bands); only where it sits and how big it is are new.
4. The sea-green cabin, the route board (pictures only: gas stop, Phobos, Mars, a dotted line and a moving ship blip under a white arrow), the fuel gauge (a dial with red and green, a needle on full, and a fuel drop), and the soup spill with white sparkles when it's clean.
5. Three new shelf icons: Crazy Eights (two fanned cards with an 8), Code Breaker (a row of pegs and two marker dots), Hide the Snacks (a grid with a crate).
6. The painted landing ring on the Phobos pad.

Used as the repo draws them: Gloop's lot (`JA`), the ship on its pedestal and the FUEL box (`JA`; the box's 10 px "FUEL" word is left off, being under 14 px), the gas stop rock (Leg 1's PROPOSED drawing, reused), the Phobos pad (`m6`, without Zip's stand or the tiny EDGE word), Mars (`Ut "mars"`), and Squatch and Mops (the approved art block, unchanged from Leg 1).

## Rules kept (Brian's, from the repo)
- Yellow appears in only two places: the dashed gold rubber band on the next thing to tap (Mops, the shelf, the bench), and the soft pulse ring on OK and NEXT after they've waited 3 s. The tests hide those two and check every screen for yellow: none. The flames are orange, the FUEL light is green, and the sparkles are white.
- Buttons: green pills for OK, NEXT and DONE; white for the rest; 3 px dark border; no yellow outline. Smallest button 48 px, smallest text 16 px.
- The bubbles are the shared repo bubble with name tags. One at a time, over the speaker.
- Nothing moves on by itself: the card, the talk, the shelf and the last frame all wait. Space and Enter never move a card on.
- Squatch talks only to Mops. Mops's lines are all under 8 words. Nobody is sure the family is on Mars.
- All drawing of Squatch is in `drawSquatch` and all of Mops is in `drawMops` (the approved block, byte-for-byte Leg 1's).
- Sound is made in code and only starts after the first tap. It's Leg 1's sounds plus a scrub (wipe) and a sparkle chime.

## How it's built (and why not one shared file yet)
Leg 1's file was being edited by another worker during this build (its cutscene), so Leg 2 doesn't share code with it at run time. `work/make-leg2.py` takes a frozen copy of leg1.html (`work/leg1-snapshot.html`, taken Dec 10 at about 4:20 PM PT) and applies a list of exact replacements from `work/parts/`. Every replacement must match exactly once, or the script stops. Leg 1's cutscene and its pictures are taken out. To rebuild: `python3 work/make-leg2.py && node build-with-games.mjs`.
A later step could turn these into one data-driven trip file for all three legs. The differences are already gathered in a few places (WORDS, SHIP_GAME_SLOTS, the scenery block, the take-off and landing, and the room's three wall things). That was left for after Leg 1's cutscene work settles, so nothing in Leg 1 could break.
Bug fixes made in Leg 1 after the snapshot won't reach Leg 2 by themselves. The shared blocks (APPROVED ART, APPROVED YELLOW, SHIP UI) carry START/END markers, so they can be re-synced.

## Tested (headless Chromium, playwright; phone upright 390x844 with touch, iPad sideways 1024x768 with a mouse)
- `test/run.mjs` (leg2.html), checked at both sizes:
  - take-off, then the card (Space/Enter ignored), then the cabin
  - walking, and the 6-line talk with each line waiting
  - the beard, DONE PLAYING only after the talk, the route board, the gauge, the spill scrub and its line, the bleat
  - the ostrich: a middle star doesn't start it; in order it runs; onSecret fires once; its stars sit inside the window
  - the shelf: nine games plus WALK AWAY, all on screen; newest first; each of the nine starts and DONE returns with a Mops line; nine games counted
  - DONE PLAYING, then seated, then the landing (no SKIP for the first 3 s), then arrived; the last frame waits, and Enter/Space don't end it; NEXT calls onEnd once; PLAY AGAIN works
  - SKIP: not up for the first 3 s of the take-off, then up top right at 44 high; it works in the take-off, card, cabin, shelf and stub
  - the bench does nothing before the talk
  - no yellow on any screen once the two cues are hidden; buttons at least 44 px; text at least 14 px; no console errors
- `test/combined.mjs` (leg2-with-games.html): every one of the nine slots opens its game and comes back to the cabin with Mops's line, at both sizes, no errors.
- `test/sheet.py` makes `shots/contact-sheet-phone.png` and `shots/contact-sheet-ipad.png`.
- Not done: no real phone or iPad, and nobody has heard the sound.

## Dec 11, 2026: Squatch is plain (no disguise) from Leg 2 on
- The crew rips the disguise off in the Leg 1 hold (Brian approved). drawSquatch() now always draws him plain: no spare jacket, no boomerang horns, no fake beard (`const plain = true`). Mops keeps his snipped beard (beardLen 0.5), unchanged.
- No itchy beard any more: the talk no longer takes it off ("beardoff" removed) and tapping Squatch in the cabin is just a happy wave. Tests changed to match (run.mjs). The ostrich stars are unchanged and tested.
- End cards: the standalone "Leg 2 is done." title is 24 px, the one end-card title size for every piece and leg (core: hit-balloon.html "You win!" 56 on a 960-wide stage = about 23 px on a phone).
- Backups: *.before-plain, *.before-endtitle. Picture: /workspace/chapter-pieces/audit/sheets-plain/squatch-before-after-legs2-3.png
