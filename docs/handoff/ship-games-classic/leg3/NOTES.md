# Leg 3: notes (Phobos to Mars)

Files:
- `leg3.html`: the leg on its own (one file, plain JavaScript, one canvas, no libraries, no network, no fonts or pictures loaded). Every shelf game runs the stub (name + DONE) here.
- `leg3-with-games.html`: the same leg with every ship game file that exists built in. Made by `build-with-games.mjs`, which only reads the game files. Re-run `node /workspace/ship-trip/leg3/build-with-games.mjs` whenever a game file changes or a new one lands (Yacht in particular). A game whose file is missing (or has no `startShipGame`) is left out and its slot shows the stub.
- `WORDS.md`: every word on screen. `test/`: the tests. `shots/`: screenshots and the two contact sheets.
- `work/make-leg3.py` + `work/parts/`: how leg3.html is made (see "How it's built").

Start: `startLeg(canvas, { leg: 3, onEnd, onSecret })`. It returns `{ stop() }`. A host page sets `window.SHIP_LEG_HOSTED = true` before the script so it doesn't start by itself. Opened on its own, it plays Leg 3 and shows a small end card with PLAY AGAIN.

## What happens, in order
1. Take-off (3.4 s, no words): Chapter 3's Phobos landing pad (`m6`), Mars up in the sky. Zip's ship stands where the repo parks it (gf = 600,250). Its ramp folds up, it shakes, lifts on two belly flames, tips its nose up and flies off up and to the right, toward Mars.
2. The card: a tiny map (Phobos, then Mars, with Zip's ship flying the gap) and one line. It waits for OK, or a tap anywhere. Space and Enter do nothing.
3. The cabin is Zip's cargo hold (Chapter 3: "Rovers, cargo hold!"), so it's warm tan, not blue (Leg 1) or sea-green (Leg 2). Tap the floor to walk Squatch. The gold dashed rubber band shows the next thing to try: Mops first (the talk), then the shelf, then the bench.
   Things to tap:
   - Mops: the talk, then his bleat.
   - Squatch: the itchy beard comes off into his lap, or goes back on.
   - Zip's star map: "Zip's star map. Mars, dead ahead."
   - The pretzel barrel (like the one he hid in on Phobos): he peeks in, a pretzel hops out and drops back, and Mops says "Shh. Barrels don't talk." (Zip's "...Did that barrel just talk?")
   - The rover asleep on the floor: it wakes up (eye open, antenna blinking, a beep). Squatch hums a little tune (pink music notes, the repo's sung-note picture) and it goes back to sleep. Mops, quietly: "Still our song, kiddo." It can be done again.
   - The shelf and the bench.
4. The window, the whole time: Phobos shrinks behind on the left. Mars grows ahead on the right until it fills a good part of the window. Stars drift past.
5. The shelf: all twelve games, newest first (Yacht, Nine Men's Morris, Reversi, Crazy Eights, Code Breaker, Hide the Snacks, then the six from Leg 1), and WALK AWAY. On a phone it is one column of full-width rows, about 50 px high, starting below SKIP; sideways it is two columns of six. You can play as many as you like.
6. The secret: the same 8-star ostrich as Legs 1 and 2 (head to foot, or foot to head), this time upper left of the middle of the window, a little smaller, among different faint stars (clear of Phobos and of Mars even at its biggest). Tap the stars dot to dot and it runs across, then `onSecret()` fires once. A wrong star quietly resets it. No yellow, no hint.
7. Done playing: after the talk, DONE PLAYING (bottom right) or the bench. They sit and belt in (two clicks). Never automatic.
8. Landing (3.6 s, no words): Chapter 4's Mars dock by day (`P6`): orange sky, red ground, two lamp posts, the gate, the blue LOST+FOUND box and the three trash cans. Zip's ship comes down on its belly flames to the spot where Chapter 4 parks it (at the left), puts out its legs and settles. The last frame: the door slides open, and Squatch (still in his goat disguise) and Mops stand on the dock looking toward the gate. A NEXT button shows; NEXT calls `onEnd()`. Chapter 4 then opens right there (Zip: "Mars dock! ...").

SKIP is the repo's button, top right, "SKIP · trip". It shows 3 s into the take-off and the landing, and is always there in the card, cabin, shelf, stub game and on the last frame. It calls `onEnd()` at once. While a real game runs, that game's own SKIP is in charge.

## Story beats found in the repo (read-only, repo at commit bf392fe)
Where Leg 3 starts (the end of Chapter 3, `src/game/30-ch3.js`):
- Lines 446, 529-541: Zip ("Hot pretzels! Mars deliveries daily!") gets his star map back: "My map! You two are something." / "Sasquatches on Mars? Sure, they buy all my pretzels." Squatch whispers "A whole family. Like ME. Singing out loud!" Mops: "Will you still sing our song there?" Squatch: "Maybe. They'll have their own songs." Mops: "..." Zip: "Ship leaves at sunset. Rovers, load up!"
- Lines 585-586, 592-650: "Rover's on the ramp. Go on. Sing it." / "...It's still our song. For now." Squatch boards up the ramp (Pe = 620,470) and hides; Mops floats off in the low gravity and is pulled back ("Rovers, cargo hold!"); "I'll always come get you." / "...I know, kiddo." Both go up the ramp. Then the Chapter 3 tally and Chapter 4.
- Lines 38-41 and 840-855 (function `m6`): Zip's ship on the pad is a rounded box at gf = 600,250 (150 x 100, corners 20, filled gold) with "ZIP" and a pretzel (`xo`), and a brown ramp down to Pe. Lines 720-735 (`h2`): the rover. Lines 737-748 (`d6`): the pretzel barrel.
Where Leg 3 ends (the start of Chapter 4, `src/game/40-ch4.js`):
- Lines 338-372 (`nq`): Chapter 4 starts in the "port" room with Squatch at the left (vo = 80,520), Mops beside him; the card "Chapter 4 · Mars"; Zip: "Mars dock! The Cakes stand's past the gate. Tuesdays. Three dozen."; Mops's warning; "I'll walk on ahead. Nobody looks twice at a goat."
- Lines 778-800 (`P6`): the dock by day: sky #c96a43, ground #a8553a from y 380, Zip's box at 20,300 (140 x 110), lamp posts at x 200 and 760, the GATE at P0 = 900, the LOST+FOUND box at ia = 330, trash cans (`L6`) at xf.
Decisions (`docs/DECISIONS.md`): L15 (Phobos is the little moon by Mars), L19 (the Mars vehicle is a ship, not the van), L23 / D18 (a ship-window scene and one card per leg, optional mini-games), O22 (which ship they ride at Mars, "probably Zip's"; the Chapter 3 code has them board Zip's ship).

## PROPOSED choices (the repo didn't settle these)
- The ride is Zip's ship (the Chapter 3 code boards them up its ramp; O22 says "probably Zip's"). They ride in the cargo hold with a sleeping rover and pretzel barrels. Zip stays up front and is never seen (he isn't Squatch or Mops, and his first view of Squatch belongs to the main game). Squatch keeps the disguise on anyway.
- The talk: nerves ("what if they don't like me?"), a joke about the goat disguise, hope ("A whole family. Like ME.", the repo's line), and a quiet Mops ("...Like you, kiddo."). Nobody promises the family is surely there.
- The rover hum and "Still our song, kiddo." carry Chapter 3's song thread without saying goodbye out loud (Chapter 4 does the goodbye).
- The window: Phobos shrinking, Mars growing big. The ostrich sits upper left of the middle.
- The card: "Last stop: Mars, to find Squatch's family." (Leg 1 and 2 cards said "Next stop".)
- The shelf layout on a phone: one column of twelve full-width rows plus WALK AWAY, starting below SKIP (Leg 2's way of fitting would have put the top row under SKIP). In the room the shelf has two boards of six on a phone, one board of twelve sideways.
- The arrival frame: Zip's ship at the left where Chapter 4 parks it, Squatch and Mops standing just right of it by the LOST+FOUND box, looking toward the gate. Portrait framing: closer in, from the left edge (the gate is out of frame). Phobos is small in the Mars sky.
- The take-off doesn't show Leg 2's ride (it's not on the pad any more) or Zip's pretzel stand (its sign is gold).
- Mops's after-game lines: "Lucky paws, kiddo." (won, new); "The goat stays champion!" (anything else).
- The take-off is 3.4 s (Leg 2's is 3.2) so the ramp has time to fold up.

## PROPOSED ART (no approved art exists for these; please approve)
1. Zip's ship in flight: the repo's box shape in pretzel orange (the repo fills it gold, which is only for "go here"), a rounder nose, a red tail fin, a blue cockpit window (nobody visible in it), the repo's pretzel on a cream plate, a darker belly stripe, back and belly flames, two little legs, a door that slides open, and the repo's ramp folding up. The "ZIP" word is left off.
2. The cargo hold: warm tan walls, two brown cargo straps, a purple bench.
3. Zip's star map on the wall (pictures only: Phobos, Mars, a dotted line, an orange ship blip, a white arrow over Mars).
4. The rover asleep: the repo's rover with its gold light made white, a sleepy closed eye, and white zigzag "z" lines (shapes, not letters); awake it has an open eye and a blinking antenna.
5. The pretzel barrel: the repo's barrel without its 11 px word; the pretzel that hops out is the repo's pretzel.
6. Squatch's music notes: the repo's sung-note picture (a pale pink disc with a pink note), drawn as shapes.
7. Three new shelf icons: Yacht (two dice), Nine Men's Morris (three nested squares with two pieces), Reversi (four discs, two white and two pink).
8. Phobos small in the Mars sky; a few flat dips in the dock's ground; the dock's gate drawn without its words.
Used as the repo draws them: the Phobos pad (`m6`, without Zip's stand, the EDGE word, or the gas-stop ship), Mars (`Ut "mars"`), the Mars dock (`P6`, words left off), the trash cans (`L6`), Phobos from space (Leg 2's PROPOSED drawing, reused), and Squatch and Mops (the approved art block, byte for byte Leg 1's).

## Rules kept (Brian's, from the repo)
- Yellow appears in only two places: the dashed gold rubber band on the next thing to tap (Mops, the shelf, the bench), and the soft pulse ring on OK and NEXT after they've waited 3 s. The tests hide those two and check every screen for yellow: none. Zip's ship is pretzel orange, the flames orange, the barrel brown, the notes pink.
- Buttons: green pills for OK, NEXT and DONE; white for the rest; 3 px dark border; no yellow outline. Smallest button 48 px, smallest text 16 px.
- The bubbles are the shared repo bubble with name tags. One at a time, over the speaker.
- Nothing moves on by itself: the card, the talk, the shelf and the last frame all wait. Space and Enter never move a card on.
- Squatch talks only to Mops. Mops's lines are all under 8 words.
- All drawing of Squatch is in `drawSquatch` and all of Mops is in `drawMops` (the approved block, byte for byte Leg 1's; the tests' build checks it).
- Sound is made in code and only starts after the first tap. It's Leg 1's sounds plus a rover beep, Squatch's hum (a short made-up tune) and a pretzel pop.

## How it's built
Leg 2's file was being finished by another worker during this build, so Leg 3 doesn't share code with it at run time. `work/make-leg3.py` takes a frozen copy of leg2.html (`work/leg2-snapshot.html`, taken Dec 10 at about 4:47 PM PT; Leg 2 is itself Leg 1's file with Leg 2's changes) and applies a list of exact replacements from `work/parts/`. Every replacement must match exactly once, or the script stops. Then it puts in a fresh copy of the shared SHIP UI block from `shipui/ship-ui.js` (as `shipui/insert.py` does). To rebuild: `python3 work/make-leg3.py && node build-with-games.mjs`.
The snapshot's APPROVED ART and APPROVED YELLOW blocks were checked byte for byte against leg1.html at build time. Leg 2's own drawings (the gas stop, the gas-stop ship, Gloop's lot) are still in the file's scenery block but unused on Leg 3. Bug fixes made in Leg 1 or Leg 2 after the snapshot won't reach Leg 3 by themselves; the shared blocks carry START/END markers, so they can be re-synced.

## Tested (headless Chromium, playwright; phone upright 390x844 with touch, iPad sideways 1024x768 with a mouse)
- `test/run.mjs` (leg3.html), at both sizes: take-off, then the card (Space/Enter ignored), then the cabin; walking; the 6-line talk, each line waiting, matching WORDS; the beard; DONE PLAYING only after the talk; the star map line; the barrel pretzel and line; the rover waking, the hum, back to sleep and the line; the bleat; the ostrich (a middle star doesn't start it, a wrong star resets it, in order it runs, onSecret fires once, its stars sit inside the window); the shelf (twelve games plus WALK AWAY, all on screen, rows 48 px or more, none under SKIP, none overlapping, newest first; each of the twelve starts and DONE returns with a Mops line; twelve games counted); DONE PLAYING, seated, the landing (no SKIP for the first 3 s), arrived; the last frame waits, Enter/Space don't end it; NEXT calls onEnd once; PLAY AGAIN works; SKIP not up for the first 3 s of the take-off, then top right at 44 high; SKIP works in the take-off, card, cabin, shelf and stub; the bench does nothing before the talk; no yellow on any screen once the two cues are hidden; every Mops line under 8 words; buttons at least 44 px; text at least 14 px; no console errors.
- `test/combined.mjs` (leg3-with-games.html): every one of the twelve slots opens its game (real or stub) and comes back to the cabin with Mops's line, at both sizes, no errors.
- `test/sheet.py phone 8` and `test/sheet.py ipad 6` make `shots/contact-sheet-phone.png` and `shots/contact-sheet-ipad.png`.
- Not done: no real phone or iPad, and nobody has heard the sound.

## Dec 11, 2026: Squatch is plain (no disguise) from Leg 2 on
- Same change as Leg 2: drawSquatch() always draws him plain; Mops's beard stays snipped. The talk line "Will they think I'm a goat?" became "Will they think I'm weird?" (PROPOSED, because he has no disguise to joke about); "Only if you bleat." stays. No beard-off beat; tapping Squatch is a happy wave. The landing frame shows him plain. Tests changed to match; the ostrich stars still work.
- End card title: "Leg 3 is done." is 24 px (the one size everywhere). Backups: *.before-plain, *.before-endtitle.
