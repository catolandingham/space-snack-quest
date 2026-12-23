<!-- section-index -->
**Section index.** Read this index, then only the section you need. Do not read this file whole.

| Lines | Heading |
| --- | --- |
| 13–26 | # Chapter 3 plan, checked against what Chapter 1 got wrong |
| 27–40 | ## The ramp, float and boarding (2026-12-11, `pieces/ramp.html`) |
| 41–54 | ## The temple (2026-12-11, `pieces/temple.html`) |
| 55–68 | ## The tally (2026-12-12, `src/modules/chapter-tally.js`) |
<!-- /section-index -->
**Out of date since 2026-12-23:** Chapter 3 was rebuilt to outline version 2 (docs/DECISIONS.md). Kept for the record.

# Chapter 3 plan, checked against what Chapter 1 got wrong

The decisions are in `docs/later/story/CH3-CH4-STORY-PASS.md`. This first scene is Zip finding them (146).

| What Chapter 1 got wrong | What this opening does |
| --- | --- |
| Too much watching | One card, one picture, one line, then the pad. NEXT is the tap. |
| An outcome with no cause | They rode in his hold. He opens it and finds them. That is why he can ask for something back. |
| A move used before it is taught | No new move. The next step is asking Zip, and the chip says so. |
| A line names something not on screen | The line names a Squatch and a pretzel. Both are on the picture. Zip is the raccoon saying it. |
| The goal is unclear | After the picture, the chip is "Mops: ask Zip for a ride to Mars". |
| Yellow used for anything else | No yellow on this picture. |
| Text too small, buttons too small | The line is 16 px. NEXT is 48 px. SKIP is bottom left. |

## The ramp, float and boarding (2026-12-11, `pieces/ramp.html`)

It is the same piece twice, the sneak and float, then the boarding, with Rope Rescue between. It replaces the old pad patrol, the cart and the edge.

| What Chapter 1 got wrong | What the ramp does |
| --- | --- |
| Too much watching | Four things to do: hide, sing, stop, board. Mops's walk and float are about 6 seconds with no words. Every line is on NEXT, and SKIP is always there. |
| An outcome with no cause | The rover leaves the ramp because it rolls toward the song, and goes back when the song stops and it has looked around. A catch happens because the rover reaches the barrel or its drawn cone covers Squatch, and the cone turns red. |
| A move used before it is taught | Hiding and singing are Chapter 1 moves. STOP is new and is offered only while the song plays. |
| A line names something not on screen | "Rover's on the ramp" is said with the rover on the ramp. "Low gravity" is said while Mops floats. |
| The goal is unclear | The one thing to tap next has the yellow band and its "VERB · thing" label. The old goal chips come back only after 20 seconds with no progress. |
| Yellow used for anything else | Only the band, its label, and the waiting pulse on NEXT. The rover's alert cone is red, the stand's awning red, the sign cream. |
| Text too small, buttons too small | Lines are 18 px on a phone. Labels 16, the chip 15. NEXT is 140 by 52, SKIP 72 by 46, every tap target at least 44 px. |

## The temple (2026-12-11, `pieces/temple.html`)

The decisions are 147 (the temple job wins the ride), 150 and 151 (Squatch sings to the rovers, Mops turns), and 152 (keep the song talk). It is one piece opened from the old scene, not a rebuilt walk-around room.

| What Chapter 1 got wrong | What the temple does |
| --- | --- |
| Too much watching | Four things to do: hide, sing, turn the first mirror, turn the second. The talk after the door is nine lines, each on NEXT, and SKIP is always there. |
| An outcome with no cause | The rovers leave the mirrors because they roll over to hear the song, and roll back when the notes run out. The door opens because the sunlight reaches it from the second mirror. A shoo happens because a rover's cone, drawn, covers Mops, and the cone turns red. |
| A move used before it is taught | Hiding and singing are Chapter 1 moves. The mirror is new, and the light from the window shows what turning it does before the second one is needed. |
| A line names something not on screen | "Echo spot" is said with the dark arch on screen. The star map is shown as a card on the line after "My map!". Squatch speaks only from the echo spot, where his eyes are. |
| The goal is unclear | The one thing to tap next has the yellow band and its "VERB · thing" label. The old goal chips come back only after 20 seconds with no progress. |
| Yellow used for anything else | Only the band and the label are yellow. The sunlight is warm white, the sun on the door is cream, the star map's route is white, and the rovers' eyes are white. |
| Text too small, buttons too small | Lines are 18 px on a phone. Labels 16, the chip 15, map labels 16. NEXT is 140 by 52, SKIP 72 by 46, every tap target at least 44 px. |

## The tally (2026-12-12, `src/modules/chapter-tally.js`)

The end of the chapter shows the old rows as page text, laid out like Chapter 1's scoreboard.

| What Chapter 1 got wrong | What the tally does |
| --- | --- |
| Too much watching | One screen, one tap: NEXT sits on the board. |
| An outcome with no cause | Each row is a count the player made (finds, sneaky stars, times caught). "Never caught!" shows only with a reason line. |
| A move used before it is taught | No move. |
| A line names something not on screen | The reason names the chapter and the catches; both are on the board. |
| The goal is unclear | NEXT is the only thing to tap. |
| Yellow used for anything else | No yellow. The never-caught lines are green. |
| Text too small, buttons too small | Rows 16 px, the reason 14 px, the score 20 px, NEXT 140 by 52. Checked at 390x844 and 844x390: no overlap, nothing off screen. |
