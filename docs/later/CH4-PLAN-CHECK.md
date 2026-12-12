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
