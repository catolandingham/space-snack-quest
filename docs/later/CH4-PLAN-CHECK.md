<!-- section-index -->
**Section index.** Read this index, then only the section you need. Do not read this file whole.

| Lines | Heading |
| --- | --- |
| 12–25 | # Chapter 4 plan, checked against what Chapter 1 got wrong |
| 26–39 | ## The stand (story pass 159 to 164) |
| 40–53 | ## The van and the house (story pass 162, 165 to 167) |
| 54–68 | ## The port, the apology and the Reunion Dance (story pass 166 to 170) |
| 69–83 | ## The ending (story pass 171 to 173) |
<!-- /section-index -->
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

## The van and the house (story pass 162, 165 to 167)

The van plays as `pieces/ch4-slip.html` and the house as `pieces/ch4-house.html`, opened from the stand's end and the van's end. Every line is the old van's and house's, word for word; story-pass 164, 165 and 166 (the ship, the real pink slip, the walk to Zip's ship) are PROPOSED and not on screen.

| What Chapter 1 got wrong | What this section does |
| --- | --- |
| Too much watching | Each line on NEXT. Mops's walk out is the one watch, about four seconds with no words, and it ends on the empty van with a wordless NEXT, so the kid chooses when to move on. |
| An outcome with no cause | The searchlight never catches him (Decision 162). Squatch's eyes go wide when it nears him, and ROLL · ball makes it fade. Mops leaves because of the slip the kid just saw. |
| A move used before it is taught | One tap at a time, each named by its yellow label: MOP · floor, LOOK · under the seat, ROLL · ball, EXIT · door, GRAB · Guardian Box. |
| A line names something not on screen | The Guardian Box glows soft white on "His Guardian Box"; the slip and the drawing are shown full screen; Mom and Dad are on screen for their lines; the van is empty for "Mops? ...Mops?". |
| The goal is unclear | One yellow band and label at a time. After 20 seconds idle the old chip shows. |
| Yellow used for anything else | Yellow only on the band and its label. The searchlight is cool white, the glow soft white. |
| Text too small, buttons too small | Lines 18 px on a phone, labels 16 px, every tap target at least 44 px, bubbles go above anyone they would cover (checked in `tests/ch4-house.mjs`). |

## The port, the apology and the Reunion Dance (story pass 166 to 170)

The port plays as `pieces/reunion.html`, opened from the house's end. Every line is the old port's, apology's and song's, word for word; story pass 168's new apology line is PROPOSED and not on screen.

| What Chapter 1 got wrong | What this section does |
| --- | --- |
| Too much watching | Each line on NEXT. The one watch is Squatch's walk to Mops, about two seconds with no words, started by the kid's tap. Mom and Dad walking in and Mops's hearts take about four seconds together. |
| An outcome with no cause | Nothing can catch him (Decision 162). In the dance a stumble always follows a miss the kid can see: the ring closed, or the tap landed away from the glowing spot (a grey cross marks it). |
| A move used before it is taught | The dance is Chapter 1's party dance, already taught there. The leader shows each pose first, and only one spot glows at a time. |
| A line names something not on screen | Mops is on screen for every apology line and turns to face Squatch before he answers; Mom and Dad are on screen for Dad's line. |
| The goal is unclear | One yellow band at a time (Mops). In the dance four hearts at the top fill one per dance, and a dot per move shows how many are left. After 20 seconds idle the old chip shows. |
| Yellow used for anything else | Yellow only on the band. The glowing spot is the party dance's pale glow and its ring is green, orange, red. No yellow while a line is up (checked). |
| Text too small, buttons too small | Lines 18 px on a phone, every tap target and the glowing spot at least 44 px, bubbles go above anyone they would cover, everyone fits sideways at 844x390 (checked in `tests/ch4-reunion.mjs`). |
| Losing for a young kid | A miss retries the same move, the ring is slow (5 seconds for Mom's dance, 3.5 for the last), and SKIP is always there. |

## The ending (story pass 171 to 173)

The ending plays as `pieces/theend.html`, opened after the song. Every word is the old code's or the credits screen's; story pass 173's postcard signature is PROPOSED and not on screen.

| What Chapter 1 got wrong | What this section does |
| --- | --- |
| Too much watching | Ten screens, each on NEXT. Nothing moves on by itself (checked). |
| An outcome with no cause | The tally rows are the game's own counts; the never-caught bonus shows only with no catches. |
| A move used before it is taught | One move only: NEXT. SKIP on the pictures. |
| A line names something not on screen | The pictures have no words; each shows one part of the old "Ever since" card. |
| The goal is unclear | Five dots under the pictures show how many are left. |
| Yellow used for anything else | No yellow anywhere (checked); the earned stars are light blue. |
| Text too small, buttons too small | Tally rows up to 24 px and shrink only to fit, no row overlaps at 390x844 or 844x390; the credits fit above the buttons sideways; every tap target at least 44 px (checked in `tests/ch4-theend.mjs`). |

