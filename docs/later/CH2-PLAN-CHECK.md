<!-- section-index -->
**Section index.** Read this index, then only the section you need. Do not read this file whole.

| Lines | Heading |
| --- | --- |
| 14–19 | # Chapter 2 plan, checked against what Chapter 1 got wrong |
| 20–31 | ## The mistakes, and the guard on every later step |
| 32–41 | ## Settled, so the steps are built this way |
| 42–50 | ## The steps, in order |
| 51–56 | ## Calls made here without a new question |
| 57–60 | ## PROPOSED ART |
| 61–72 | ## Words |
<!-- /section-index -->
# Chapter 2 plan, checked against what Chapter 1 got wrong

Written before any Chapter 2 scene is rebuilt. The rulebook is `docs/later/ch1-rulebook-for-later-chapters.md`. Brian's Chapter 2 answers (questions 134 to 144, and the settled calls in the brief for this rebuild) win over the old Chapter 2 code.

This step does not play a new story scene. Play seconds: 0. Watch seconds: 0. The proof screen (`?piece=cast-check` on a preview) is one still of Squatch and Mops and one button. It is not a chapter beat.

## The mistakes, and the guard on every later step

| What Chapter 1 got wrong | What Chapter 2 will do |
| --- | --- |
| Too much watching | Each step reports play seconds and watch seconds. A stretch with nothing to do offers SKIP at 3 seconds. A piece's own SKIP stays bottom-left. A leg's SKIP stays top-right. |
| An outcome with no cause | Arrival is the cause of the lot (they were put off the ship). The crate is the cause of needing coins. Wages are the cause of the soup. The soup note is the cause of the next ride. Zip's ship is the cause of Leg 2. |
| A move used before it is taught | Roll-up is taught before Rusty's cone can catch him. Washing is taught before the rush. The pump bell is taught before it has to work. One new idea per beat. |
| A line names something not on screen | Nothing is named until it is drawn, and it glows soft white only while the line is up. Yellow is only the go-here hint. |
| The goal is unclear | A goal chip is up the whole time, in the Chapter 1 zone, naming who acts. |
| Yellow used for anything else | Rubber-band outlines from `outline.js`. No second label. No yellow on an optional tap. |
| Text too small, buttons too small | Text at least 14 px. Buttons at least 44 px. Same phone layout as Chapter 1. Sound off until the speaker is on. |

## Settled, so the steps are built this way

- Zip's pretzel ship is the ride. The crate goes on to Mars without them. The player writes the soup note as Mops. The pump bell replaces the song lure. Blorp says "Sass-something".
- The UPS crew rips off the goat disguise in the Leg 1 hold. Squatch is plain from then on in Chapters 2 to 4, including if the ride is skipped. Mops keeps the snipped beard. His colour is whatever the core already draws.
- Cones, getting caught and stars follow Chapter 1: seen, alarm, time to hide, "They lost you", or the LOCKUP card and the section starts over. Cones are dashed pale, and yellow when he is seen.
- Jail bars match the pieces: Squatch stands between two bars.
- Soup Note extras stay parked. The pump bell's bell stays.
- Pieces plug in through `startPiece`. The ship plugs in through `startLeg` (already on the ship-trip branch this work stacks on). Squatch and Mops in a piece are the game's drawers, never the piece's copies.
- `?ch=2` and the end of Chapter 1 still lead into Chapter 2. The old `src/game/20-ch2.js` is deleted only in the last Chapter 2 step, once each part has a module. `src/game/` only shrinks.

## The steps, in order

1. **Shared pieces (this step).** The host and the cast. No Chapter 1 beat changes. Chapter 1 still opens on the fur card, and NEXT still reaches the resort card.
2. **The lot.** Built. Arrival (they were put off), then Dodge Rusty, then the crate goes to Mars without them. Roll-up is the second intro line, before the sneak starts. Play is the sneak (the piece's own sim: a win is about 44 seconds). The lines that only wait for a tap are the card, one arrival line, two intro lines, the Mars card and one Mops line.
3. **Diner and kitchen.** Dish Rush (Squatch washes, Mops cooks), the orders board, Gloop and Blorp. The board reads ORDERS in dark ink. Ticket 1's orange NEXT becomes a dark marker inside the card (PROPOSED). The extra green COOK button goes. Pip's hand must not cover ticket 3. Fix the same kinds of problems on every Chapter 2 screen.
4. **Search and the soup note.** Soup Note (the player writes it as Mops) and the Pump Bell. The bell is the lure, not a song. Teach the bell before it is needed.
5. **The ride.** They leave on Zip's pretzel ship, and the hand-off is Leg 2. Leg 2's pages still say the gas-stop ship until that step replaces them. That is the settled answer to the old open question about which ship they take.
6. **Delete the old Chapter 2 code** in `src/game/20-ch2.js` once the modules cover it. Shared helpers that other chapters still call move out first, in a change that does not alter play, or they move with the beat that owns them.

## Calls made here without a new question

- A piece's `size` becomes the game's scale by dividing by 53, and Mops is 1.15 times that. Reason: that is how the pieces were already matched to the rooms' drawing, and the rooms are the approved size.
- Moods the game cannot pose yet use the standing drawing and closed or wide eyes. Reason: rule 16, no new pose without a yes. They are listed under PROPOSED ART below.
- The proof screen's button says "BACK · story". PROPOSED. Reason: buttons read VERB · thing. It is not a story line.

## PROPOSED ART

Poses a piece may ask for that the game's standing drawer does not do yet: cheer, sit, facepalm, scratch, think, lap, a rear, a bow. Until a pose is approved, the host draws him standing (or the ball, which the game already has) with the closest eyes.

## Words

- PROPOSED: "BACK · story" on the proof screen only.
- Step 2, cut: "Locals still fear Sasquatches. Troopers are the greater danger. Neither is safe." Reason: Brian, 2026-11-04, he did not know what that meant.
- Step 2, cut: "Not the scrubbers? ...Ooh, chili." Reason: chili was dropped, and the line named food that was not shown.
- Step 2, cut: "Hide by the pump first. Stay out of sight." The sneak teaches roll-up instead, while Rusty and the crate are on screen.
- Step 2, PROPOSED: goal chip "Squatch: cross the lot to the crate".
- Step 2, PROPOSED, changed: the sneak's first line was "Crate's past Rusty. Stay hidden, kiddo." It is now "Past Rusty. Stay hidden, kiddo." The crate is not on screen yet. Rusty is.
- Step 2, PROPOSED: on the crate at the end of the sneak, the word MARS. Mops, while that crate is still there: "To Mars. It goes on without us."
- Step 2, PROPOSED: after the sneak, back on the lot, Mops: "It goes on without us."
- Dodge Rusty's own lines stay PROPOSED, as in the piece. They were not rewritten here.
