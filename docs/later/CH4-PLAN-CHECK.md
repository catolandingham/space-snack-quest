# Chapter 4 plan, checked against what Chapter 1 got wrong

The decisions are in `docs/later/story/CH3-CH4-STORY-PASS.md`. This first section is the Mars dock: the chapter card, Zip's "Mars dock!", Mops wheels the crate (157) and Searchlight Sneak with Mops at the gate (158). It plays as one piece, `pieces/searchlight.html`, opened by `src/modules/ch4-dock.js`.

| What Chapter 1 got wrong | What this section does |
| --- | --- |
| Too much watching | The card and four lines, each on NEXT. Mops wheeling the crate to the gate is the only watch, about four seconds, with no words. Then every move is a tap. |
| An outcome with no cause | A catch always has one on screen: the lit patch turns orange with a "?" over its lamp, then red with a "!"; the Port Bot's cone turns orange, then red. SECURITY! comes, and the LOCKUP card names who saw him, in the game's own cause lines. Hidden in a can, nothing sees him. |
| A move used before it is taught | HIDE · trash can comes first, three times. SING · song comes only at the last can, where the Port Bot's cone covers the run to the gate. The gate has no label yet (see PROPOSED in the pull request). |
| A line names something not on screen | Each line's things glow soft white while it is up: the gate for Zip, the three lamps and a peeking security guard for Mops's "Troopers and searchlights", the three cans for Squatch. |
| The goal is unclear | One yellow band at a time: the next can, then SING, then the gate. During a chase it moves to the can he can still reach. After 20 seconds idle the old chip shows ("Squatch: sneak to the gate"). |
| Yellow used for anything else | Yellow only on the band and its label. The track arrows are white, the sign's "→ CRATER ROW" is white now (it was yellow in the old dock), the warning colors are orange and red. |
| Text too small, buttons too small | Lines are 18 px on a phone, labels 16 px, every tap target at least 44 px (checked in `tests/ch4-dock.mjs`). NEXT bottom middle, SKIP bottom left. |

## The stand (story pass 159 to 164)

The reunion at the family's stand plays as one piece, `pieces/ch4-stand.html`, opened by `src/modules/ch4-stand.js` from the story's stand beat (`b2`). Every line is the old stand's, word for word; the story-pass lines 159, 160, 163 and 164 are PROPOSED and not on screen yet.

| What Chapter 1 got wrong | What this section does |
| --- | --- |
| Too much watching | Twelve lines, each on NEXT, and the two pictures (the MISSING poster, the birthday menu) each on NEXT. The only watching is short walks the kid started: Mops to the poster, to the door, the knock (about a second), Squatch stepping out. |
| An outcome with no cause | Nothing can catch him here. After the hugs the cones are off for good, as before (Decision 162). |
| A move used before it is taught | One tap at a time, each named by its yellow label: READ · poster, then KNOCK · door, then HUG! · Mom and Dad. |
| A line names something not on screen | The poster is on the wall when Mops reads it and shown full screen; Mom and Dad are on screen for their lines; the crate is there when Mops says to stay behind it. |
| The goal is unclear | One yellow band and label at a time. Five heart outlines over the door fill one per hug, so the kid sees how many are left. After 20 seconds idle the old chip shows. |
| Yellow used for anything else | Yellow only on the band and its label (and the shared NEXT pulse after 3 seconds, the same as every piece). |
| Text too small, buttons too small | Lines 18 px on a phone, labels 16 px, every tap target at least 44 px, and the label never covers anyone (checked in `tests/ch4-stand.mjs`). |
