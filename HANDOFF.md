# Handoff: feat/ch1-r9-fixes, round 9 (2026-11-28)

Draft PR into main. SSQ_PORT_OFFSET=1700. Brian's round 9 notes came in as 77 numbered fixes during the run; this branch holds the ones below, one commit (or one per pair) each, each with its own test. The full brief and the coordinator's later messages are the spec; Brian's words are quoted in each commit.

## Built here
1 guards and the alarm's witness walk round the snack counter (tests/security-paths.mjs) · 3 and 5 vents draw their pull everywhere they are on, and tug and take costume pieces from the start (vent-pull.js, tests/vent-pull.mjs) · 4 and 11 after "They lost you" the party carries on where he hid (plant in P7: back to free play; under the bed with the flyer: stays home) · 6 a fallen hat lies glowing and PICK UP · hat puts it back; nothing re-dresses him by itself · 7 the closet no longer sends him to the middle of the room (three closets) · 8 the peek draws only the glancer's teaching cone · 9 two kinds of light (named-glow.js; DECISIONS, REVIEW-RULES, CLAUDE.md rule 4) · 10 the Stormtop shout only while Stormtop plays · 13 the sound button sits beside ↺ · 14 dance stars fly to the count; top speed says "Keep dancing" · 15 a guest's stare builds in three steps, taught once · 17 Mops's talk with the home guard plays once · 18 the home guard comes in 1.5 s after him (pin home-search-delay changed, Brian's words quoted) · 19 hint tiles on the "more to find" card · 20 JOIN · conga spot, and an owed conga comes 2 s into the next song · 21 the octopus tires; "Escaped!" · 22 the flashback's door frame behind the tourists · 23 a ring shows the ↺ hold · 25 the home guard's held beam catches him; a catch moment before every lockup card · 27b Mops's hoof puts the tape in · 29 ducked at the counter, the stick does nothing until he stands · 33 MINI TEST ONLY: the reach-and-tap rule in the lunch sneak (act-spot.js; try link http://lunch.localhost:PORT/index.html?beat=25) · 35 one tap lifts the crooked photo · 41 guards always carry a lit flashlight, its beam is the cone · 42 the Guardians exchange and "Go to bed." / the mutter · 45 the put-back ending: dark back, narration cards cut · 47 the Mop-Off line is a wall; labels fade; robots and mess stay · 49 no Squatch eyes in the vent grate.

## Checked, no change
12 the next-door music never stopped in code (the sound button was pressed; 13 moves it).

## Held for Brian (questions in the PR)
2 harder from the bush to the brochure: the only plant-to-paper walk is the night bay (plant beside the bin), where every robot sleeps by his decision 125 A, so a new watcher would undo it · 16 the bar after the photo: P6 is "no outlines" (2026-11-22) and no chip line exists · 27a the lingering heart: not reproduced · 37 the speaker waves are painted into the locked hall picture: needs a new locked version.

## Not started (in order of size, small first)
72, 75 (superseded by 77), 63, 64, 65, 57, 60, 54, 53, 49 follow-up, 31, 30, 71, 73, 66, 67, 68, 69, 70, 61, 62, 43, 44, 48, 38, 39, 46, 26, 74, 76, 77, 34, 36, 40, 55, 56, 59, 52, 51, 24, 50, the universal depth and physics fix (28, 40a, 56, 58 and the push-out side), 33 rollout everywhere, 78 (the snipped beard moved up; the grey box and pale panel at the closet; the jacket as a blue box), 79 (the snip without a close-up; the beard as his Samson hair, foreshadowed).

## Gotchas
- Builders worked in their own worktrees (ssq-r9-w*) and were cherry-picked; lines sheets were renumbered on merge (party lines 120 to 126).
- tests/party-flyer.mjs and canvas-text's iPad checks failed on clean main too; party-round3's guard "!" check and party-round4's closet step were reported failing on the branch before this merge (see r9-test.log).
