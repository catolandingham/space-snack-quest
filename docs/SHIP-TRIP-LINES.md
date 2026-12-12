# Ship trip words

Every word on the three rides, copied from the pages in `ship/`. A line marked **PROPOSED** is waiting for Brian's yes. The three hold lines and the rip picture are APPROVED (Dec 11, 2026). Nothing else here is approved just because it is in the game.

The games' own lines stay in each game file (`ship/tictactoe.html` and the rest), each one marked PROPOSED in that file. They are not repeated here.

| Ride | Words |
| --- | --- |
| Leg 1, Stormtop Station to the gas stop | [ship-trip-leg1-words.md](ship-trip-leg1-words.md) |
| Leg 2, the gas stop to Phobos | [ship-trip-leg2-words.md](ship-trip-leg2-words.md) |
| Leg 3, Phobos to Mars | [ship-trip-leg3-words.md](ship-trip-leg3-words.md) |

## Still Brian's, left as they are

- Which ship they ride after the gas stop (decision O17). Leg 2 uses the gas-stop ship. PROPOSED to leave that until he picks.
- Reversi's name. The shelf says REVERSI. COOKIE FLIP was offered and is not used.
- Mops's line after a lost game or a SKIP: "The goat stays champion!" His question about that line is still open.

## The ostrich card (PROPOSED, switched off)

Switched off on 2026-12-11 (`OSTRICH_CARD_ON = false` in `src/modules/ship-trip.js`) until Brian decides whether finding the ostrich opens Battle Ostriches. With it off, finding the ostrich is only recorded on the device; no card shows and no link opens. When switched on, it shows after the hidden ostrich runs and waits for a tap. Not approved.

- An ostrich ran past the window.
- OPEN BATTLE OSTRICHES (opens https://ostriches.onrender.com, the address Brian kept)
- STAY ON THE SHIP

## The rip in the hold (Leg 1, APPROVED Dec 11, 2026)

Brian approved these lines and the picture on Dec 11, 2026: in the crate, between "Nice try." and the old "Found him.", a UPS crew member rips off the goat disguise. The words and the flying jacket, horns and beard are APPROVED (Dec 11, 2026).

- UPS crew: Hold still, goat. APPROVED (Dec 11, 2026)
- Squatch: My disguise! APPROVED (Dec 11, 2026)
- UPS crew: That is no goat. Found him. APPROVED (Dec 11, 2026) (this replaces "Found him.")

Squatch is plain after that line, including on Leg 2 and Leg 3, and in Chapters 2, 3 and 4. Skipping the ride or the cutscene, or opening Chapter 2 without the ride, still leaves the costume off once Chapter 2 starts. Chapter 1 and pickup day still dress him. Mops keeps the snipped beard.

2026-12-11 (Brian said "go" to these fixes in the Snack Quest Chat): on Legs 2 and 3 nothing shows or mentions the fake beard. Leg 2's "beardoff" step is gone (its line "One stop at a time." stays; it is about Mars, not the disguise). Tapping Squatch on Legs 2 and 3 no longer scratches and lays the beard in his lap. Leg 3's exchange Squatch "Will they think I'm a goat?" / Mops "Only if you bleat." is removed; new words are Brian's to choose. Backgammon is off every shelf (5, 8 and 11 games; `ship/backgammon.html` stays, unlinked). Leg 1's card now reads "Heading for the gas stop, to find Squatch's family." (was "Heading for Mars, to find Squatch's family.").

## Where the rides sit

- Leg 1 plays when Chapter 1's tally card is passed, then Chapter 2 begins.
- Leg 2 plays when Chapter 2's tally card is passed, then Chapter 3 begins.
- Leg 3 plays when Chapter 3's tally card is passed, then Chapter 4 begins.

On a preview or on this computer, `?ship=1`, `?ship=2` or `?ship=3` opens that ride. The live site ignores it. A reload in the middle of a ride starts that ride again. PROPOSED.
