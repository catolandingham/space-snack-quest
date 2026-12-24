<!-- section-index -->
**Section index.** Read this index, then only the section you need. Do not read this file whole.

| Lines | Heading |
| --- | --- |
| 18–29 | # Ship trip words |
| 30–34 | ## Tags on the rides (PROPOSED, Dec 23, 2026) |
| 35–40 | ## Still Brian's, left as they are |
| 41–48 | ## The ostrich card (PROPOSED, switched off) |
| 49–64 | ## The rip in the hold (APPROVED Dec 11, 2026; in Chapter 1's hold since the same day) |
| 65–93 | ## New shelf words (APPROVED Dec 11, 2026) |
| 94–101 | ## Zip's Riddles (Dec 23, 2026) |
| 102–110 | ## Classic shelf rules (PROPOSED, Dec 12, 2026) |
| 111–120 | ## Squatch's cabin lines (PROPOSED) |
| 121–128 | ## Poses the ship draws that the game does not |
| 129–136 | ## Where the rides sit |
<!-- /section-index -->
# Ship trip words

Every word on the three rides, copied from the pages in `ship/`. A line marked **PROPOSED** is waiting for Brian's yes. Leg 1's card and Leg 3's "Will they know me?" / "You're hard to miss." are Brian's yes (Dec 11, 2026). The three hold lines and the rip picture are APPROVED (Dec 11, 2026) and play in Chapter 1's hold now, not on a ride. The new shelf words below are APPROVED (Dec 11, 2026). Nothing else here is approved just because it is in the game.

The games' own lines stay in each game file (`ship/tictactoe.html` and the rest). The new shelf words listed below are APPROVED (Dec 11, 2026). The other lines in those files stay PROPOSED. They are not repeated here.

| Ride | Words |
| --- | --- |
| Leg 1, Stormtop Station to the gas stop | [ship-trip-leg1-words.md](ship-trip-leg1-words.md) |
| Leg 2, the gas stop to Phobos | [ship-trip-leg2-words.md](ship-trip-leg2-words.md) |
| Leg 3, Phobos to Mars | [ship-trip-leg3-words.md](ship-trip-leg3-words.md) |

## Tags on the rides (PROPOSED, Dec 23, 2026)

- Beside Mops, before the talk: TALK · Mops
- Beside the shelf, after the talk: LOOK · shelf

## Still Brian's, left as they are

- Which ship they ride after the gas stop (decision O17). Since 2026-12-23 Leg 2 draws Zip's pretzel ship, as boarding, the pump bell and Leg 3 do, PROPOSED until he picks.
- Reversi's name. The shelf says REVERSI. COOKIE FLIP was offered and is not used.
- Mops's line after a lost game or a SKIP: "The goat stays champion!" His question about that line is still open.

## The ostrich card (PROPOSED, switched off)

Switched off on 2026-12-11 (`OSTRICH_CARD_ON = false` in `src/modules/ship-trip.js`) until Brian decides whether finding the ostrich opens Battle Ostriches. With it off, finding the ostrich is only recorded on the device; no card shows and no link opens. When switched on, it shows after the hidden ostrich runs and waits for a tap. Not approved.

- An ostrich ran past the window.
- OPEN BATTLE OSTRICHES (opens https://ostriches.onrender.com, the address Brian kept)
- STAY ON THE SHIP

## The rip in the hold (APPROVED Dec 11, 2026; in Chapter 1's hold since the same day)

2026-12-11 (Brian, Snack Quest Chat, "go ahead"): the rip belongs in Chapter 1's own hold scene, and Leg 1 starts after it. The three lines below play in pickup day's hold where the plain "Found him." was (`src/modules/pickup-lines.js`, `docs/CH1-LINES-FOR-BRIAN.md`), the flying pieces drawn with the game's own jacket, boomerangs and beard (`src/modules/pickup-rip.js`). Leg 1's cutscene no longer has them: its lines from "Call from Stormtop." through "Then you're both off." are removed (`docs/ship-trip-leg1-words.md`). Squatch is plain on all three legs.

Brian approved these lines and the picture on Dec 11, 2026 (first for Leg 1's hold): in the crate, between "Nice try." and the old "Found him.", a UPS crew member rips off the goat disguise. The words and the flying jacket, horns and beard are APPROVED (Dec 11, 2026).

- UPS crew: Hold still, goat. APPROVED (Dec 11, 2026)
- Squatch: My disguise! APPROVED (Dec 11, 2026)
- UPS crew: That is no goat. Found him. APPROVED (Dec 11, 2026) (this replaces "Found him.")

Squatch is plain after that line, for the rest of Chapter 1 (the tally card included), on Legs 1, 2 and 3, and in Chapters 2, 3 and 4. Skipping the ride or the cutscene, or opening Chapter 2 without the ride, still leaves the costume off once Chapter 2 starts. Chapter 1 and pickup day dress him until the rip. Mops keeps the snipped beard.

2026-12-11 (Brian said "go" to these fixes in the Snack Quest Chat): on Legs 2 and 3 nothing shows or mentions the fake beard. Leg 2's "beardoff" step is gone (its line "One stop at a time." stays; it is about Mars, not the disguise). Tapping Squatch on Legs 2 and 3 no longer scratches and lays the beard in his lap. Leg 3's exchange Squatch "Will they think I'm a goat?" / Mops "Only if you bleat." is removed; new words are Brian's to choose. Backgammon is off every shelf (5, 8 and 11 games; `ship/backgammon.html` stays, unlinked). Leg 1's card now reads "Heading for the gas stop, to find Squatch's family." (was "Heading for Mars, to find Squatch's family.").

Later on 2026-12-11 (Brian, Snack Quest Chat, "go ahead"): Leg 1 is plain too. Its talk loses Squatch "And this beard itches!" and Mops "That's MY beard. Show some respect."; Mops's taps lose "Relax. Today you're a goat." (the NO FUR sign) and "Two goats. Very convincing." (the shiny panel). No replacements; new words are Brian's. The tap-Squatch beard reaction is gone on Leg 1 as well. Leg 1's card is Brian's words: "Heading for Mars, to find Squatch's family. First stop: the gas stop." Leg 3 gets two lines in the place of its goat exchange: Squatch "Will they know me?" / Mops "You're hard to miss.", APPROVED (Brian, 2026-12-11, Snack Quest Chat: "yes to the leg 3 lines").

## New shelf words (APPROVED Dec 11, 2026)

Brian said "go ahead" in the Snack Quest Chat on Dec 11, 2026. These words are APPROVED as written.

- NORMAL
- HARD
- CLASSIC
- BIG · 9 BOARDS
- ALL BOARDS
- 9 small boards make one big board.
- Get 3 in a row in a small board to win it.
- The square you pick sends the other player to that board.
- Sent to a finished board? Play in any open board.
- Win 3 small boards in a row to win!
- PASS
- No match? Draw until a card fits, then play it.
- Deck empty and no match? Tap PASS.
- 1 TO 5 or 2 TO 6: those five in a row is 30.
- MAKE A CODE FOR MOPS
- NOT CRACKED · n RIGHT SPOT(S)
- Crack Mops's code of 4 colors. Then make one for him.
- Tap colors to make a guess. Then tap CHECK.
- Filled dot: right color, right spot.
- Ring: right color, wrong spot.
- Tap 4 colors. Then LOCK IT.
- Nobody cracks it? Most colors in the right spot wins.

NORMAL and HARD are on every shelf game except Backgammon and Zip's Riddles (which has no opponent). Backgammon is on Leg 3 only (Brian, 2026-12-12: "Add backgammon wherever you think"); its tile reads BACKGAMMON, the game's own title. A full chapter reset forgets the ostrich find. ↺ keeps it. Brian, Dec 11, 2026, left that as it is.

## Zip's Riddles (Dec 23, 2026)

The title ZIP'S RIDDLES is APPROVED (Brian, 2026-12-13). The riddles, answers and Zip's replies are in `ship/riddles-data.js`, word for word from the old quiz, and so is TRY AGAIN. These three are PROPOSED.

- RIGHT FIRST TRY
- Zip asks a riddle. Tap the answer.
- Wrong? Try again.

## Classic shelf rules (PROPOSED, Dec 12, 2026)

Seven shelf games use the classic rules, and the start screen has NORMAL and HARD beside the mode buttons. HARD is a real search and does not move at random. NORMAL, HARD, and the rules lines in the list above are APPROVED (Dec 11, 2026).

- Tic-tac-toe, and Big Tic-tac-toe (nine small boards).
- Crazy Eights, a 52-card deck.
- Yacht, 12 rows.
- Reversi, Nine Men's Morris, Hide the Snacks, and Code Breaker.

## Squatch's cabin lines (PROPOSED)

These are the lines he says in the cabin, before any game. They are PROPOSED.

- Leg 1: "Mops? What if nobody's there?" "Weent!" ("And this beard itches!" removed 2026-12-11: he is plain on Leg 1)
- Leg 2: "Mops! The Guardians found me in space!" "But Mars is SO big." "My paws still smell like dish soap."
- Leg 3: "Mops, what if they don't like me?" "Will they know me?" "A whole family. Like ME." ("Will they know me?", and Mops's answer "You're hard to miss.", are APPROVED (Brian, 2026-12-11, Snack Quest Chat: "yes to the leg 3 lines"), in the place of the removed "Will they think I'm a goat?" / "Only if you bleat.")

"My disguise!" in Chapter 1's hold is APPROVED (Dec 11, 2026). It is not one of these cabin lines.

## Poses the ship draws that the game does not

Brian, 2026-12-11: the poses are approved, except Mops sitting, whose legs were floating. Sitting now folds the legs up onto his belly. Both drawings live in one file, `ship/characters.js`, and every ship page loads it. No new pose without a still for him.

- Squatch: cheer, facepalm, fidget, scratch, think, worry, sad, peek, sit, lap (the beard in his paws).
- Mops: gloat, groan, rear, bow, shrug, bleat, headbutt, sit (the legs fixed).
- The rip pieces are the game's own jacket, boomerang horns and beard, not new shapes. The rip is in Chapter 1 now (`src/modules/pickup-rip.js`); `ship/rip-draw.js` is deleted.

## Where the rides sit

- Leg 1 plays when Chapter 1's tally card is passed, then Chapter 2 begins.
- Leg 2 plays when Chapter 2's tally card is passed, then Chapter 3 begins.
- Leg 3 plays when Chapter 3's tally card is passed, then Chapter 4 begins.

On a preview or on this computer, `?ship=1`, `?ship=2` or `?ship=3` opens that ride. The live site ignores it. A reload in the middle of a ride starts that ride again. PROPOSED.
