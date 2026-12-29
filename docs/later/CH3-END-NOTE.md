<!-- section-index -->
**Section index.** Read this index, then only the section you need. Do not read this file whole.

| Lines | Heading |
| --- | --- |
| 13–32 | # Chapter 3 end note |
| 33–43 | ## PROPOSED words |
| 44–54 | ## PROPOSED ART |
| 55–63 | ## What Chapter 3 still lacks (2026-12-12) |
<!-- /section-index -->
**Out of date since 2026-12-23:** Chapter 3 was rebuilt to outline version 2 (docs/DECISIONS.md). Kept for the record.

# Chapter 3 end note

Decisions made without waiting for Brian. One line each, with the reason.

- 2026-12-11 temple: the temple is one piece, `pieces/temple.html`, not the old walk-around room. Reason: Chapter 2 and the start of Chapter 3 were rebuilt this way, and the old room let a kid wander with no clear next step. It uses only the old temple's lines, word for word. A rover that sees Mops shoos him and the same step starts again inside the piece; Squatch is hidden for all of it, so the old temple LOCKUP is gone. See DECISIONS, "Chapter 3's temple is a piece".
- 2026-12-11 fixes: the old GRAB and THROW rope rescue no longer plays after the new piece, Zip's first line no longer plays a second time as the riddles piece's first card, and a lost riddle round asks again instead of moving the story on. See DECISIONS, "Chapter 3's rope rescue plays once".
- 2026-12-11 ramp: the ramp, Mops's float and the boarding are `pieces/ramp.html`, with Rope Rescue played once between its two parts. Reason: same as the temple, and the old pad let Squatch jump into the barrel by himself and walk an edge with no clear next step. A catch restarts the sneak inside the page instead of LOCKUP. Reason: the page keeps the cause on screen and the kid retries the same step.
- Zip finds them when he opens the hold. Reason: they rode in his ship, so the barrel hide is the wrong cause.
- "Whoa! A Squatch! ...Pretzel?" Reason: that is the line in the story pass. The pretzel is in his hand.
- Mops's warning is shorter: "Folks here jump at a Squatch. Keep your head down." Reason: the long line named searchlights that were not on screen. A person in a coat runs off and drops a pretzel, so the jump is shown.
- Riddles come before the temple job. Reason: the riddles win Zip's trust, and the star map is the ride. Mops answers. Squatch does not talk to Zip.
- The same riddle does not repeat inside one game, and PLAY AGAIN uses a new set. Reason: an 11-year-old spots a repeat. That is how the piece already works.
- Zip does not call security. Reason: he is the ride, not the danger. Rovers still are.
- Squatch sings to the rovers. He says "I'll sing to the rovers." Mops says "You sing, I turn." Reason: the old lines disagreed, and the pump bell replaced the gas-stop song.
- Mops floats off after a walk, then Rope Rescue. Reason: the walk shows he is hurt, and the piece is the catch. A miss that scored points tries again. SKIP lets the story go on.
- After the catch, the old lines stay: "I'll always come get you." and "...I know, kiddo." Reason: they are already in the game. (2026-12-11: they play once. The piece plays them on a win. The story plays them only after SKIP.)
- 2026-12-12 tally: the Chapter 3 tally is page text rows (`src/modules/chapter-tally.js`) laid out like Chapter 1's scoreboard, not canvas text. Reason: on a phone the two-line "never caught" reason overlapped and the card cut off at "Total". No word changed; the rows and the green "Never caught!" lines are the old ones. NEXT sits on the board and the joystick and big NEXT hide, as on Chapter 1's board (Brian, 2026-11-29).
- 2026-12-12 old pad hide: the pad's first phase (p1: hide in a barrel, the pad rover that sees Squatch, security, "Hot pretzels! Mars deliveries daily!") is out of the engine. Reason: no story path reaches it (a recording of every phase value through a full play and a full SKIP run saw only p2, p3 and p4); only a test checkpoint and tests used it. The pad's restart checkpoint is p2. "Hot pretzels! Mars deliveries daily!" and the rover's "A rug with legs?" lines are gone with it; they were never shown.
- 2026-12-12 whole-chapter test: `tests/ch3-playthrough.mjs` plays Chapter 3 from Leg 2's landing to Leg 3 with real touches, and again with SKIP on every piece.

## PROPOSED words

- "Whoa! A Squatch! ...Pretzel?"
- "Folks here jump at a Squatch. Keep your head down."
- "I'll sing to the rovers."
- "You sing, I turn."
- The riddle piece's own lines, including "He's with me. We need a ride to Mars." and "Mars? Maybe! Beat my riddles first."
- The rope piece's own lines, including "I'll always come get you." on the catch.
- The temple piece adds no new words. It reuses the old temple's lines, including "You sing, I turn." above, which is still PROPOSED here.
- The ramp piece adds no new words. It reuses the old ramp's lines and labels, word for word. Mops's walk to the edge has no words.

## PROPOSED ART

- Zip the raccoon in the hold picture, the pretzel in his hand, and the person who drops a pretzel and runs.
- The riddle stand and the rope gantry, as drawn in those pieces. Squatch and Mops in them are the game's drawings.
- The temple as drawn in `pieces/temple.html`: brick wall, window and sunbeam (warm white, not yellow), the sun door, the echo spot arch, two mirrors on stands, the rovers with white eyes, a red cone when a rover sees Mops (Chapter 1 fills a seen cone yellow), and the star map card with a white route.
- The landing pad as drawn in `pieces/ramp.html`: night sky and Mars, grey ground with an EDGE line, the ZIP'S PRETZELS stand with a red awning, Zip's ship with a dark door and a slatted ramp, the PRETZELS barrel with eyes, the rover's cone (red when it sees Squatch), and the notes from the barrel. Squatch, Mops, Zip and the rover are the game's drawings.

No preview link was published from here. Publish branch `cursor/ch3-play-40b0` and open `index.html?ch=3`.

Not yet played by a person.

## What Chapter 3 still lacks (2026-12-12)

- The pad before the ride (Mops walks to Zip's stand, LIFT · mug, the delivery log, ASK · Zip) is still the old engine room, now the last block of `src/game/25-capture.js` (from its "Chapter 3, Phobos" comment), drawn in code shapes. It is not a piece or a module. Moving it needs new drawings (the stand, the mug, the log), which are PROPOSED ART and wait for Brian.
- The pad rover is still drawn at that stand with a cone that sees nothing (since the old hide is gone). Cutting it changes the picture, so it waits for Brian.
- The tally is Chapter 3's old rows, not a star table like Chapter 1's (rule S6). The rows would need new labels, so they wait for Brian. "Sneaky! n/3" counts the barrel hide (`sneak-p1`), which can no longer be earned: at most 2 of 3 can show.
- `src/game/30-ch3.js` is deleted (2026-12-12, branch `chore/ch3-retire`). Its code is the last block of `25-capture.js`, joined in the same place, so the built game is the same program. `40-ch4.js` and `00-core.js` still use `go()` (the cone origin), `xo()` (the pretzel), `OV` and `Q`, and the pad's closure state cannot move into `src/modules/` without a wider bridge, so no Chapter 3 code moved to a module in that change.
- Leg 3 is still the old green ship with the barrel tap line (survey Step 5), and there is no `tests/routes/ch3.json` route file: the whole-chapter test plays the pieces directly.
- Every PROPOSED line and drawing above still waits for Brian's yes.
