<!-- section-index -->
**Section index.** Read this index, then only the section you need. Do not read this file whole.

| Lines | Heading |
| --- | --- |
| 43–56 | ## Pickup day's hold: the rip plays here (Brian 2026-12-11, Snack Quest Chat, "go ahead") |
| 57–64 | ## Opening card: why fur is not allowed (Brian 2026-12-08, branch feat/opening-fur-card), approved |
| 65–78 | ## The Mars letter is out (Brian 2026-12-05, branch fix/mars-letter-out) |
| 79–87 | ## Retired: the LIFT · photo button (2026-11-30, branch fix/photo-secret-tap) |
| 88–111 | ## Home looks: Squatch's things at home (2026-11-30, branch feat/home-looks, not merged) |
| 112–124 | ## Office close-ups: approved (Brian 2026-11-29, art/office-robot) |
| 125–131 | # Chapter 1 lines for Brian |
| 132–241 | ## Loading bay (beats 28 to 36, and 36b), 2026-11-26 rebuild (branch feat/ch1-loading-bay, not merged) |
| 242–294 | ## Round 7: night one, the Mop-Off, the plan, the vent desk and the office (2026-11-27, branch feat/ch1-r7-bay, not merged) |
| 295–304 | ## Home morning (beats 22 to 24), 2026-11-26 round D (branch feat/ch1-day2-morning, not merged) |
| 305–317 | ## Bedtime story (beat 21), 2026-11-26 (branch feat/ch1-bedtime-story, not merged) |
| 318–334 | ## Lunch sneak and Ganitor, 2026-11-26 (branch feat/ch1-lunch-sneak, not merged) |
| 335–350 | ## Calendar revision, Nov 16 (PR 58, not live) |
| 351–358 | ## Earlier chapter lines |
| 359–373 | ## Goal chips |
| 374–457 | ## What people say |
| 458–469 | ## The snack's name (2026-11-26, question 86) |
| 470–483 | ## Words painted on things |
| 484–507 | ## Buttons |
| 508–594 | ## Day 2 onward (beats 22–61), pending |
| 595–602 | ## Ball hiding |
| 603–610 | ## Off-screen lines, for Brian (playtest 12) |
| 611–620 | ## Homework desk, approved Nov 16 |
| 621–659 | ## Questions still open |
| 660–697 | ## After the party: the cleanup and truth or fib (story pass 28-52, E2), pending |
| 698–717 | ## Bedtime additions and the chart over his bed (story pass 28-52, E4), pending |
| 718–743 | ## Day 1 stand-ins, pending |
| 744–756 | ## Round 9, fixes 42 and 45 (Brian 2026-11-28, Snack Quest Chat), all approved |
| 757–786 | ## Round 9, Group B: pickup day and the vent room (Brian 2026-11-28, Snack Quest Chat) |
| 787–820 | ## Round 9, group C (Brian 2026-11-28, Snack Quest Chat) |
| 821–854 | ## Round 9 line review: the changes you approved (Brian 2026-11-28, Snack Quest Chat: "All as suggested") |
| 855–874 | ## Round 9, fixes after the combine (2026-11-28, branch feat/ch1-r9-all) |
| 875–887 | ## Card night Easter egg (2026-11-29, branch art/snacker-bar, not merged) |
| 888–941 | ## Chapter 1 scoreboard and secrets (2026-11-29, branch art/egg-tally), approved by Brian 2026-11-29 |
| 942–967 | ## The Continue screen (2026-11-29, branch art/egg-tally), approved by Brian 2026-11-29: "Yes to both" |
| 968–986 | ## Lines put back to Brian's own words, and lines that need his yes (2026-11-30, branch fix/restore-lines) |
<!-- /section-index -->
## Pickup day's hold: the rip plays here (Brian 2026-12-11, Snack Quest Chat, "go ahead")

Beat 61, in `src/modules/pickup-lines.js`. The rip moved here from Leg 1 of the ship trip, which no longer replays the search. The words are the ones Brian approved for Leg 1's hold on 2026-12-11, in the same order and by the same speakers; no other new words. After "Hold still, goat." the jacket, the two boomerangs and the beard fly off him (the game's own drawings, `src/modules/pickup-rip.js`) and he is plain to the end of the chapter, the tally card included.

| Where | Who | Words | Status |
| --- | --- | --- | --- |
| The hold, after "Nice try." and the lid | UPS crew | Hold still, goat. | Approved (Brian 2026-12-11) |
| Next, the disguise flies off | Squatch | My disguise! | Approved (Brian 2026-12-11) |
| Next | UPS crew | That is no goat. Found him. | Approved (Brian 2026-12-11), replaces "Found him." |
| (was, after the lid) | UPS crew | Found him. | Removed (Brian 2026-12-11) |
| (was, the crew takes the beard and the horns; the jacket stayed on him) | (no words) | | Removed (Brian 2026-12-11): everything flies off in the rip |

"You can stay, goat.", "He's with me." and "Then you're both off." follow as before.

## Opening card: why fur is not allowed (Brian 2026-12-08, branch feat/opening-fur-card), approved

Brian, 2026-11-30: "make it clearer upfront why squatch needs to hide". On 2026-12-08 he picked "Opening card" and approved the words word for word. Today the reason only comes in the Day 1 evening TV story ("We rely on the air scrubbers to keep us breathing. NO FUR.").

| Id | Where | Words | Status |
| --- | --- | --- | --- |
| card-fur | The first card of a new Chapter 1, before "Stormtop Cloud Resort, floating above Jupiter." (src/modules/morning-lines.js, row 21 of docs/MORNING-LINES-FOR-BRIAN.md) | On Stormtop Station, fur clogs the air scrubbers. So fur is not allowed. Not even a little. | Approved, Brian 2026-12-08, word for word |

## The Mars letter is out (Brian 2026-12-05, branch fix/mars-letter-out)

| Id | Where | Words | Status |
| --- | --- | --- | --- |
| mops-asked | Vent room, after the wall | I asked Mars. Mars said no. | Removed (Brian's click) |
| mops-wrong | Vent room, after the chart | Maybe Mars was wrong. | Removed (Brian's click) |
| mops-cooks | Vent room, after the wall | But those cakes... | Removed (Brian's click) |
| letter | The Mars reply letter close-up | MARS LOST & FOUND. Re: a lost baby Sasquatch. We have NO record of any lost baby. There are NO Sasquatches on Mars. | Removed with the letter's picture |
| chip-note, button-note | Vent desk | Mops: write a Guardian note / WRITE · note | Removed: the writing is a wordless picture that plays by itself |
| flyer | The vent wall look | HAVE YOU SEEN? | Approved earlier, unchanged; the only word on the flyers |
| note-1, note-2, note-3, note-sign | The note, read on pickup morning | We know you're thinking about going to Mars. / Don't worry. / We'll always be with you. / The Guardians | Approved earlier, unchanged; now found in the Guardian Box |
| chip-pack-note | Pickup morning, after READ · note | Squatch: put the note back | APPROVED (Brian 2026-12-05, Snack Quest Chat: "New goal chip makes sense"; the goal chip for PACK · note; before, the chip read "open the Guardian Box" twice, a step back) |
| mops-looked | The fight, after "Squatch. There are no other Sasquatches." | I looked. For years. Everywhere. | Approved, Brian 2026-12-05 (his click) |

## Retired: the LIFT · photo button (2026-11-30, branch fix/photo-secret-tap)

Brian, 2026-11-30: "The hidden photo is too easy to find - has the big button to click on". The drawing behind the crooked photo is now found only by a double tap on the photo. Both buttons are retired and never shown; the lines stay listed here and in the lines files marked removed.

| Where | Kind | Words | Status |
| --- | --- | --- | --- |
| The photo wall, photo 4 (beat 37; `button-lift` in `evening-lines.js`) | Button | LIFT · photo | Retired (Brian, 2026-11-30: "The hidden photo is too easy to find - has the big button to click on"); the big button reads NEXT on every photo |
| Pickup day's push through the hallway (beat 53; `button-lift-photo` in `pickup-lines.js`) | Button | LIFT · photo | Retired (Brian, 2026-11-30: "The hidden photo is too easy to find - has the big button to click on"); a double tap on the photo shows the drawing, then TAKE · drawing as before |

## Home looks: Squatch's things at home (2026-11-30, branch feat/home-looks, not merged)

Brian, 2026-11-30: "if I click on stars cakes poster, it should explain briefly what it is, yeah? And maybe a funny line if I click on anything else in room or an explanation." The lines were approved the same day ("Yes, build all"); the label's line is Brian's own. The button words are new and need his yes. Optional: a tap on the thing, or the button where Squatch stands by it. Same words as `src/modules/home-looks-lines.js`.

| Where | Who | Words | Status |
| --- | --- | --- | --- |
| The Stars Cakes chart over his bed, after its close-up (1 of 2) | Squatch | My Stars Cakes chart. Every kind I've tried. | Approved (Brian 2026-11-30) |
| The chart (2 of 2; the crate bed glows) | Squatch | None are like the one from my crate. | Approved (Brian 2026-11-30) |
| By the chart | Button | LOOK · chart | Approved (Brian 2026-11-28) |
| The STAY IN HERE poster | Squatch | Mops made a sign. Like I could forget. | Approved (Brian 2026-11-30) |
| By the poster | Button | LOOK · poster | Approved (Brian 2026-11-30, "Yes to both") |
| The TV, while it is off | Squatch | Mops says too much TV makes your fur flat. | Approved (Brian 2026-11-30) |
| Under the TV | Button | LOOK · TV | Approved (Brian 2026-11-30, "Yes to both") |
| The wall speaker | Squatch | It talks all day. Never says hi to me. | Approved (Brian 2026-11-30) |
| Under the speaker | Button | LOOK · speaker | Approved (Brian 2026-11-30, "Yes to both") |
| Mops's bucket | Squatch | Mops's bucket. Do NOT drink the water. | Dropped (Brian 2026-11-30: "let's drop the bucket line then - too confusing"); the bucket is the egg's alone (its 2026-12-08 line, "My baby bed! A mop bucket. Still smells like lemons.", is said after the egg's flashback) |
| By the bucket | Button | LOOK · bucket | Dropped with the line (Brian 2026-11-30) |
| The desk, when the homework is not the goal | Squatch | Homework. Later. Much later. | Approved (Brian 2026-11-30) |
| At the desk | Button | LOOK · desk | Approved (Brian 2026-11-30, "Yes to both") |
| The snack tin on the desk (not on Day 1 home alone, where the desk is the homework) | Squatch | Mops's emergency Stars Cakes! | Approved (Brian 2026-12-08, "1, 2, 13, 14, 16": one of the removed hall jokes, word for word) |
| Just right of the desk | Button | LOOK · tin | Approved (Brian 2026-12-08, PR #213: "Yes, LOOK · tin") |
| The FRAGILE · THIS SIDE UP label: on Day 2 a tap anywhere on the crate bed, or one tap on POOP (Brian 2026-11-30: "fragile label should be anywhere on the bed, and poop is what requires specfiic double tap"); not on Day 1, where the bed is FLOP · bed's ("Agreed") | Squatch | Fragile. I ain't fragile! | Approved (Brian 2026-11-30, his wording) |
| In front of the crate bed (Day 2) | Button | LOOK · label | Approved (Brian 2026-11-30, "Yes to both") |

## Office close-ups: approved (Brian 2026-11-29, art/office-robot)

Brian, 2026-11-29, on the office's LOOK close-ups: "Mug should say assistant to the general manager of the galaxy and agree with all else in a". The mug's words changed; everything else in the five close-ups is approved as it is. The nameplate's edge is silver (no yellow).

| Where | Who | Words | Status |
| --- | --- | --- | --- |
| LOOK · mug, the mug | Painted or written | ASSISTANT TO THE GENERAL MANAGER OF THE GALAXY (was GALAXY'S OKAYEST MANAGER) | Approved (Brian 2026-11-29) |
| LOOK · frame, the brass tag | Painted or written | NEXT MONTH: MOPS | Approved (Brian 2026-11-29) |
| LOOK · cat poster, the poster | Painted or written | HANG IN THERE | Approved (Brian 2026-11-29) |
| LOOK · nameplate, the plate | Painted or written | Isfred Bar Neshuman | Approved (Brian 2026-11-29) |
| The office, by the desk | Button | LOOK · nameplate | Approved (Brian 2026-11-29) |
| The office, the poster | Button | LOOK · cat poster | Approved (Brian 2026-11-29) |
| The five close-up drawings | Pictures | the mug, the drawer's cake, the empty frame, the cat poster, the nameplate | Approved (Brian 2026-11-29) |
# Chapter 1 lines for Brian

> **The snack is now Stars Cakes** (Brian, 2026-11-26, question 86). Dated entries below keep the old name as it was said then.


The rebuilt morning (2026-11-23, draft PR, waking up to Mops leaving) has its own numbered sheet: `docs/MORNING-LINES-FOR-BRIAN.md`. Its words replace the Nov 14 morning lines below where they differ.

## Loading bay (beats 28 to 36, and 36b), 2026-11-26 rebuild (branch feat/ch1-loading-bay, not merged)

Every word is in `src/modules/loading-bay-lines.js`, word for word from the story pass of 2026-11-26. Every line marked NEW or CHANGED there waits for your yes as you watch. `tests/loading-bay.mjs` checks this table against the lines file.

| Who | Line | Where | Status |
| --- | --- | --- | --- |
| The station speaker (ear) | Universal Postal Service ship arriving! | Beat 28 (KEEP) | Pending |
| Squatch | The Stars Cakes ship! | Beat 28 (NEW) | Pending |
| Squatch | A new kind from the Guardians! | Beat 28 (NEW) | Pending |
| Squatch | I hope it's the kind we've been looking for! | Beat 28 (round 7, your note r5 0:07; q 133) | Pending |
| Mops | Maybe. | Beat 28 (NEW) | Pending |
| Mops | I better go see. | Beat 28 (CHANGED) | Pending |
| Squatch | Can I come? I'll be really sneaky. | Beat 28 (CHANGED) | Pending |
| Mops | Just this once. | Beat 28 (CHANGED) | Pending |
| Mops | Hide when I say hide. | Beat 28 (CHANGED) | Pending |
| Goal words | Squatch: follow Mops to the ship | Beat 29 (goal words, NEW) | Pending |
| Mops | Quick! Someone's coming! | Beat 29 (NEW; approved: Brian 2026-11-28, line review) | Approved |
| Mops | Hide! | Beat 29 (NEW) | Pending |
| Goal words | Squatch: hide | Beat 29: the goal at "Hide!", the plant outlined (round 9, fix 30, Brian 2026-11-28: "he should go straight to the bush at hide"; the same words as the evening's chip; the cargo's "Squatch: hide behind the cargo" is cut) | In the game already |
| Button | ROLL · ball | Brian, chat 2026-11-26 (lunch); Beat 29 | Approved |
| The fur scanner arch | NO FUR. PROCEED. | Beat 30 (NEW) | Pending |
| Goal words | Squatch: sneak to the plant | src/modules/party-lines.js (the party's sneak) | In the game already |
| Button | HIDE · plant | src/game/14-ch1-day2.js before this change | In the game already |
| Isfred | I wasn't sure we needed these robots. | Beat 30 (CHANGED, Brian's Nov 8 line split) | Pending |
| Isfred | But we keep getting fur in the vents. | Beat 30 (CHANGED) | Pending |
| Isfred | I'm convinced now. | Beat 30 (CHANGED) | Pending |
| Squatch (whisper) | Fur in the vents... that was me. | Beat 30 (NEW) | Pending |
| Isfred Bar Neshuman | And a camera. Just in case. | Beat 30 (round 7, r6 7:46: a robot puts it up, upper right by the speaker; q 123) | Pending |
| Isfred Bar Neshuman | I never watch the tapes. Unless something goes wrong. | Beat 30 (round 7, r6 7:46; q 123) | Pending |
| Isfred | Dot. Bob. Lou. | Beat 30 (NEW); Brian 2026-11-29: "Yes" (to the drawings of Dot and Bob and to this line) | Approved |
| Isfred | Thank you for thirty years. | Beat 30 (NEW) | Pending |
| Isfred | The robots will take it from here. | Beat 30 (NEW) | Pending |
| Dot | Thirty years. Replaced by a toaster. | Beat 30 (NEW) | Pending |
| Bob | Other way up, pal. | Beat 30; removed 2026-11-29: Brian cut the joke and its broom close-up entirely | Removed |
| The fur scanner arch | FUR. STOP. | Beat 30 (NEW); approved as it is: Brian 2026-11-29, his pick A (the scanner scene) | Approved |
| Lou | It's a HAT. | Beat 30; removed 2026-11-29: Brian 2026-11-29, his pick A (Lou keeps his hat on) | Removed |
| Lou | It's made of hair. | Beat 30; approved: Brian 2026-11-29 (replacing "It's my hair."; his pick A: Lou keeps his trapper hat on, pats it, and the arch lets him through) | Approved |
| The scanner arch (ear) | HAIR. PROCEED. | Beat 30; approved as it is: Brian 2026-11-29, his pick A (Lou keeps his hat on) | Approved |
| Lou | It's just hair. | Beat 30; removed 2026-11-29: Brian 2026-11-29, his pick A | Removed |
| Mops | Weee...? | Beat 30 (NEW) | Pending |
| Isfred | Mops, don't worry. | Beat 31 (CHANGED) | Pending |
| Isfred | You know how much we love you here. | Beat 31 (CHANGED) | Pending |
| Isfred | Even our visitors love you. | Beat 31 (CHANGED) | Pending |
| A tourist | The legendary beard! | Beat 31; approved: Brian 2026-11-29, his words (a tourist runs up to Mops from the ship and snaps a photo; a few tourists get on and off the ship during the talk) | Approved |
| Speaker names | Dot. Bob. Lou. Fan. (the name tags over the bay's bubbles; the tourist who says "The legendary beard!" is tagged "Fan") | Beat 31; approved: Brian 2026-11-29, "Tourist is fine", then changed: "Actually, fan is better" | Approved |
| Isfred | They fly in from all over just to see that beard! | Beat 31 (round 9 fix 79 b: a tourist behind him snaps the beard) | Approved |
| Mops | Weeee-eenn-nnttt! | Beat 31 (NEW) | Pending |
| Goal words | Squatch: peek at the form | Beat 32 (goal words, NEW) | Pending |
| Button | PEEK · form | Beat 32 (PEEK opens the close-up) | Pending |
| Isfred | Paper forms in triplicate? How is this the future?! | Beat 32, as the robot hands him the form (round 9, fix 32: Brian 2026-11-28, Snack Quest Chat, his wording) | Approved |
| A robot | Sign here. | Beat 32 (NEW) | Pending |
| A robot | Tick the box to order more robots. | Beat 32 (NEW) | Pending |
| Painted or written | ORDER MORE ROBOTS | Beat 32 (KEEP; the box is drawn) | Pending |
| Isfred | Oh, I don't need this order form. | Beat 32 (CHANGED, Brian's Nov 8 words) | Pending |
| Isfred | I wouldn't replace the Ganitor. | Beat 32 (CHANGED) | Pending |
| Isfred | He's why the tourists come here. | Beat 32 (CHANGED; approved: Brian 2026-11-28, line review) | Approved |
| Isfred | Please put this in my office. | Beat 32 (NEW) | Pending |
| Isfred | Oh, wait. | Beat 32 (NEW) | Pending |
| Isfred | Here's the code to unlock the door. | Beat 32 (NEW) | Pending |
| Switch card | Mops takes care of the copies. | Beat 33 (the switch card's line, NEW) | Pending |
| A robot | Left one of the copies in the office. | Beat 33 (KEEP; two bubbles, Brian 2026-11-28, line review) | Approved |
| A robot | What do I do with the other two? | Beat 33 (KEEP; the second bubble) | Approved |
| Mops | I'll take care of it. | Beat 33 (KEEP) | Pending |
| Goal words | Mops: take the copies | Beat 33 (goal words, NEW) | Pending |
| Button | TAKE · copies | Beat 33 (NEW) | Pending |
| Goal words | Mops: eat the copies | Beat 33 (goal words, NEW) | Pending |
| Button | EAT · copies | Beat 33 (NEW) | Pending |
| Mops | Delicious. | Beat 33 (KEEP) | Pending |
| A robot | Unit 1: clean the office. | Beat 34 (NEW) | Pending |
| A robot | Units 2 and 3: clean the great hall. | Beat 34 (NEW) | Pending |
| A robot | CLEANING. | Beat 34 (NEW) | Pending |
| Goal words | Mops: talk to Squatch | Beat 34 (goal words, NEW) | Pending |
| Button | TALK · Squatch | Beat 34 (NEW) | Pending |
| Mops (whisper) | Mee, Mwatch? Muffing moo mworry amout. | Beat 34 (CHANGED; whispered, mouth full) | Pending |
| Squatch | You're gumbling! (goat mumbling) | Beat 34 (KEEP, approved; the bracket stays) | Approved |
| Squatch | I can't understand you with paper in your mouth. | Beat 34 (NEW) | Pending |
| Goal words | Mops: spit them out | Beat 35 (goal words, NEW) | Pending |
| Button | SPIT · bin | Beat 35 (NEW) | Pending |
| Mops | Ptoo! | Beat 35 (KEEP) | Pending |
| Mops | See, Squatch? Nothing to worry about. | Beat 35 (NEW) | Pending |
| Goal words | Mops: pick up the little box | Beat 35 (goal words, NEW) | Pending |
| Button | PICK UP · box | Beat 35 (NEW; the home morning's PICK UP) | Pending |
| Goal words | Mops: give Squatch the box | Beat 35 (goal words, NEW) | Pending |
| Button | GIVE · box | Beat 35 (NEW) | Pending |
| Mops | Mail for you. | Beat 35 (NEW) | Pending |
| Painted or written | For S. A new kind to try. — The Guardians | Beat 35 (round 7, r5 3:28, the tag; q 133) | Pending |
| Squatch | They never forget. | Beat 35 (NEW) | Pending |
| Mops | The robots are gone. Let's get you home. | Beat 35 (NEW) | Pending |
| Mops | Stay close to me. | Beat 35 (NEW) | Pending |
| Switch card | Squatch goes home with Mops. | Beat 35 (the switch card's line, NEW) | Pending |
| Painted or written | FOR PICKUP. | Beat 30 (round 7, r5 15:23, the crate's tag; q 124) | Pending |
| Goal words | Squatch: go home with Mops | Beat 36 (goal words, NEW) | Pending |
| A robot | What's that? | Beat 36 (NEW) | Pending |
| Mops | Big hairball. | Beat 36 (NEW) | Pending |
| A robot | Does not compute. | Beat 36 (NEW) | Pending |
| Mops | We have to watch out for these robots. | Beat 36 (CHANGED) | Pending |
| Squatch | What's the difference between fur and hair? | Beat 36 (KEEP, decided) | Decided |
| Mops | Paperwork. | Beat 36 (KEEP, decided) | Decided |
| The lockup card | A robot | builder's words for the lockup card (NEW) | Pending |
| The lockup card | The manager | builder's words for the lockup card (NEW) | Pending |
| The lockup card | A worker | builder's words for the lockup card (NEW); Brian 2026-11-29: "Re 4, yes to all except make it say pink slip everywhere" | Approved |
| The lockup card | The scanner | the lockup card when the fur scanner sees him (Brian 2026-11-30: "If you walk thru the fur scanner it should set off the alarm."); Brian 2026-11-30: "Let's change it to the scanner saw him. That's fine." | Approved |
| The lockup card | in the delivery room | builder's words for the lockup card (NEW) | Pending |
| The lockup card | in the hallway | builder's words for the lockup card (NEW) | Pending |
| Goal words | Squatch: get past the robots | Beat 36b (goal words, NEW) | Pending |
| A robot | CLEANING. | Beat 36b (NEW) | Pending |
| A robot | MOVE, GOAT. | Beat 36b (NEW) | Pending |
| Mops | You missed a corner. | Beat 36b (NEW) | Pending |
| A robot | CORNERS ARE NOT EFFICIENT. | Beat 36b (NEW) | Pending |

## Round 7: night one, the Mop-Off, the plan, the vent desk and the office (2026-11-27, branch feat/ch1-r7-bay, not merged)
Every line here is new or changed from your video notes of 2026-11-27 and waits for your yes as you watch. The loading bay's round-7 lines are in the loading bay table above.

| Who | Line | Where | Status |
|---|---|---|---|
| Goal words | Squatch: look at the photos | Night one (beats 37 to 42c), your note r5 4:05; q 128 | Pending |
| Robot | NIGHT SHIFT. | Night one (beats 37 to 42c), your note r5 9:29; q 125 | Pending |
| Robot | CLEANING. | Night one (beats 37 to 42c), your note r5 9:29; q 125 | Pending |
| Mops | Must be Isfred. The manager. | The escape and the office (beats 43 to 52), your note r5 10:49; q 131 | Pending |
| Robot | NO. FRED IS NOT THE MANAGER. | The escape and the office (beats 43 to 52), your note r5 10:54; q 131 | Pending |
| Mops | No. ISFRED. | The escape and the office (beats 43 to 52), your note r5 10:54; q 131 | Pending |
| Robot | THAT IS WHAT I SAID. | The escape and the office (beats 43 to 52), your note r5 10:54; q 131 | Pending |
| Mops | Employee of the Month. Ha. | The escape and the office (beats 43 to 52), your note r5 11:22; q 128 | Pending |
| Mops | Crates ride out on the ship. | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Mops | Let's make a plan. | The escape and the office (beats 43 to 52), your note r5 12:19; q 132 | Pending |
| Goal words | Squatch: draw the plan at your desk | The escape and the office (beats 43 to 52), your note r5 12:19; q 132 | Pending |
| Button | DRAW · plan | The escape and the office (beats 43 to 52), your note r5 12:19; q 132 | Pending |
| Painted or written | GET THE CODE | The escape and the office (beats 43 to 52), your note r5 12:19; q 132 | Pending |
| Painted or written | BOOK THE CRATE | The escape and the office (beats 43 to 52), your note r5 12:19; q 132 | Pending |
| Painted or written | RIDE TO MARS | The escape and the office (beats 43 to 52), your note r5 12:19; q 132 | Pending |
| Squatch | It was on the form. I... never mind. | The escape and the office (beats 43 to 52), your note r5 12:33; q 133 | Pending |
| Squatch | Didn't a copy get sucked into a vent? | The escape and the office (beats 43 to 52), your note r5 13:18; q 125 | Pending |
| Mops | Everything the vents suck up ends up behind the big vent. | The escape and the office (beats 43 to 52), your note r5 13:18; q 125 | Pending |
| Switch card | Mops goes into the vent. Squatch keeps watch. | The escape and the office (beats 43 to 52), your note r5 13:29; q 125 | Pending |
| Painted or written | STARS CAKES. A NEW KIND. | The escape and the office (beats 43 to 52), your note r5 13:57; q 133 | Pending |
| Painted or written | Paid by: MOPS | The escape and the office (beats 43 to 52), your note r5 13:57; q 133 | Pending |
| Squatch | I hope he didn't read the order form. | The escape and the office (beats 43 to 52), your note r5 14:24; q 133 | Pending |
| Goal words | Squatch: book a pickup on the computer | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Button | LOOK · screens | The escape and the office (beats 43 to 52), your note r5 15:01; q 124 | Pending |
| Squatch | That's the loading bay. On TV! | The escape and the office (beats 43 to 52), your note r5 15:01; q 124 | Pending |
| Mops | Cameras. He never watches them. | The escape and the office (beats 43 to 52), your note r5 15:01; q 124 | Pending |
| Button | LOOK · poster | The escape and the office (beats 43 to 52), your note r5 15:01; q 124 | Pending |
| Button | LOOK · cabinet | The escape and the office (beats 43 to 52), your note r5 15:01; q 124 | Pending |
| Mops | Robot! Duck! | The escape and the office (beats 43 to 52), your note round 7 | Pending |
| Button | USE · computer | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Mops | You do it. I'll watch the door. | The escape and the office (beats 43 to 52), your note r6 0:41; q 124 | Pending |
| Painted or written | UNIVERSAL POSTAL SERVICE | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Painted or written | SCHEDULE A PICKUP | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Painted or written | How big? | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Painted or written | SMALL | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Painted or written | MEDIUM | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Painted or written | BIG | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Painted or written | What's inside? | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Painted or written | Where to? | The escape and the office (beats 43 to 52), Chapter 2 question 135 A (booked through to Mars); q 135 | Pending |
| Painted or written | MARS | The escape and the office (beats 43 to 52), the one lit choice on "Where to?"; q 135 | Pending |
| Painted or written | FOR PICKUP. TO: MARS. | The escape and the office (beats 43 to 52), the printed label (Day 2's crate tag stays FOR PICKUP.); q 135 | Pending |
| Painted or written | OLD MOPS | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Painted or written | GOAT STUFF | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Painted or written | ONE SASQUATCH | The escape and the office (beats 43 to 52), your note r5 15:23; q 124 | Pending |
| Mops | Not that one! | The escape and the office (beats 43 to 52), your note round 7 | Pending |
| Goal words | Squatch: go home | The escape and the office (beats 43 to 52), your note r5 15:47; q 133 | Pending |
| Mops | Wait. It's a long way to Mars. | The escape and the office (beats 43 to 52), your note r5 15:47; q 124 | Pending |

## Home morning (beats 22 to 24), 2026-11-26 round D (branch feat/ch1-day2-morning, not merged)

Every word of the home morning is in `src/modules/home-morning-lines.js`; these are the lines added on 2026-11-26 (round D).

| Who | Line | Status |
| --- | --- | --- |
| The wall speaker (the station PA), as the room comes up on Day 2, before Mops wakes | Good morning, Stormtop! / Ganitor Mops to the party hall. / The new robot janitors arrive today! | Approved (Brian 2026-11-28, line review: "All as suggested"): three bubbles, same words |
| Goal chip, after the closet shuts, while he walks to the bag by the door (words if stuck, after 20 s) | Squatch: go to the bag by the door | New, needs Brian's yes (for his video note 0:30, "he should have to walk over to the lunch and see it first") |
| The note close-up, as he picks up the rocket | Brave Sasquatches stay hidden. — The Guardians | Approved, Brian 2026-11-26 (unchanged words; shown now when he picks the rocket up, video note 0:24, not again in the box) |

## Bedtime story (beat 21), 2026-11-26 (branch feat/ch1-bedtime-story, not merged)

Every word of the bedtime story is in `src/modules/bedtime-story-lines.js`; these are the lines that changed or were added on 2026-11-26.

| Who | Line | Status |
| --- | --- | --- |
| Squatch, in bed, before the story pictures | Tell me about when we first met? | Approved word for word, Brian 2026-11-26 (his video note 0:12) |
| The old crate story's captions and bubbles (the crate caption renamed with the snack, question 86: "A delivery crate of Stars Cakes came to Stormtop."), the crate's stamp (now the family crate's worn "_ARS CAKES", no crayon yet: "The snack's name" below), the "!" and "z z z" marks, the mop bucket picture's "Tourists were coming! Mops hid him in the mop bucket." and "Nothing to see here!" | (as in `bedtime-story-lines.js`) | Approved, Brian 2026-11-26 (keep the old crate story words; the fourth picture on) |
| Mops, in the story picture of the baby holding his beard | ...Weeee-eenn-nnttt? | Brian 2026-11-26 (video note 0:28, "Goats say "weeeent" not baaaah"); his approved goat spelling (`MORNING-LINES-FOR-BRIAN.md` row 13, DECISIONS R96). Replaces "...Baaa?" |
| Mops, back in the room after the story pictures | You came to me in a Stars Cakes crate. / You've loved Stars Cakes ever since. | Approved (Brian 2026-11-28, line review: "All as suggested"): two bubbles, same words |
| Mops, after "You came to me in a Stars Cakes crate. You've loved Stars Cakes ever since.", over the picture of Squatch's crayon drawing of the Guardians | And you've always had your Guardians, watching over you. | Approved, Brian 2026-11-26, chat 18b A |
| A mark over each of the two tourists peeking in at the door, in the wordless picture before "Nothing to see here!" (Brian 2026-11-26, video note 0:39: "Would we actually want people to walk in so we see that tourists are suspicious?") | ? | Suggested, needs Brian's yes (a mark, no words) |

## Lunch sneak and Ganitor, 2026-11-26 (branch feat/ch1-lunch-sneak, not merged)

The words are in `src/modules/lunch-sneak-lines.js` and `src/modules/ganitor.js`. New lines this round, each approved word for word by Brian:

| Who | Line | Where | Source | Status |
| --- | --- | --- | --- | --- |
| Mops | ...you know the rule, grab one snack. | Behind the snack counter (beat 27), in place of the wordless one-pie thought bubble | Brian's own words (chat 2026-11-26), restored 2026-11-30 | REMOVED 2026-12-08 with the Day 2 snack (N9; Brian 2026-12-04: "What if we just dropped getting snack on day 2 enitrely? I think it reads dumb.") |
| The wall speaker (overheard, ear icon) | Ganitor Mops to the party hall. | Merged into the morning PA (2026-11-26, #41): no longer said on its own; its words are inside "Good morning, Stormtop! Ganitor Mops to the party hall. The new robot janitors arrive today!" (kept in `ganitor.js` as pa-ganitor, marked merged) | Brian, chat 2026-11-26 | Approved words; merged |
| Name tag on Mops's shirt | GANITOR | Every scene; the word shows where Mops is drawn big enough to read it (the close-ups), elsewhere a plain tag | Brian, chat 2026-11-26 | Approved |
| Plaque under Mops's photo on the hallway wall | MOPS, GANITOR | The hallway, Employee of the Month photo | Brian, chat 2026-11-26 | Approved |
| Squatch's crayon card on the hallway wall | MOPS THE GANITOR (with ME, unchanged) | The hallway, the keepsake card (was "MOPS") | Brian, chat 2026-11-26 | Approved |
| Button | ROLL · ball | The lunch sneak in the hall (the game's existing words for the ball) | Brian, chat 2026-11-26 (offer it) | Approved |
| Goal chip | Squatch: take Mops his lunch in the hallway | The lunch sneak in the hall, after 20 s (was "...take Mops his lunch"): round D, so the goal words point to the hallway, the one thing lit up (lunch note 0:38) | Claude, round D 2026-11-26 | Suggested, needs Brian's yes |
| Button | SNEAK · hallway | Retired (round D, 2026-11-26): the hallway doorway is walk-through (Brian #47), no button; kept in `lunch-sneak-lines.js` marked retired | In the game before | Retired |

Left out on purpose (Brian, chat 2026-11-26): Mops's "Squatch! You should be hiding." (he looks left and right instead).

## Calendar revision, Nov 16 (PR 58, not live)

Brian requested fake months, a calendar sponsor, "family Olympics night" and a few story-fitting items. Exact draft printed copy for visual approval:

- Month heading: "MOONMUNCH"
- Month beneath the heading: "FUZZUARY" (Brian's correction)
- Sponsor: "Sponsored by STARS CAKES"
- Day 2: "Sock hunt"
- Day 9: "family Olympics night" (Brian's requested words)
- Day 12: "Wash outside windows (remember space suit!)" (Brian's requested replacement; text extends into the next blank cell)
- Day 18: "Blanket fort night"

No spoken lines added. These are decorative plans, not new story beats or a change to the day-two delivery sequence. The circled Stars Cakes stays in its existing grid position.

Brian removed the calendar's Homework and Sing with Mops reminders on Nov 16; this does not cancel the desk-homework transition after Mops leaves. Earlier month-strip copy is superseded.

## Earlier chapter lines

These are the new words in the redesigned Chapter 1. Each one is in the game now so you can hear it while you play. Say yes, or write the line you want instead, in the pull request. Nothing merges until you say yes there.

2026-11-13, 4:10 AM ET. Brian approved Mops's Mars gate lines. They are Chapter 4, rows 19.19 and 19.20 in `docs/PHASE-3-LINES-FOR-BRIAN.md`. After "WOOKIE?!", Mops says "He's with me." After "...Do you need help?", Mops says "No thanks. We're getting my goat."

Words the game already had, and the one you already approved, are not in this list: "Stormtop Cloud Resort, floating above Jupiter.", "This is Squatch. He's a Sasquatch.", "My lunch! You're the best.", "You're gumbling! (goat mumbling)", "More bleat. Less roar.", "HAIR... PROBABLY. PROCEED.", "Brave Sasquatches stay hidden.", "— The Guardians", and the room labels STAY IN HERE, DELIVERY, STARS CAKES, FRAGILE, G, UPS, DOT, BOB, LOU.

## Goal chips

| # | When it shows | In the game now | Another way to say it |
| --- | --- | --- | --- |
| 1 | Walking to the ship with Mops | Squatch: go with Mops to the ship | Squatch: follow Mops to the delivery |
| 2 | In the plant in the delivery room | Squatch: hide and watch | Squatch: stay hidden and listen |
| 3 | Back home after the delivery | Squatch: talk with Mops at home | Squatch: listen to Mops |
| 4 | Night, the yellow copy is still in the bin | Squatch: get the yellow copy to the mailbox | Squatch: mail the yellow copy |
| 5 | Escape night, outside the vent | Squatch: roll into a ball by the vent | Squatch: ball up under the vent |
| 6 | Mops comes out with the pink slip | Squatch: grab the pink slip (approved, Brian 2026-11-29: "Re 4, yes to all except make it say pink slip everywhere") | Squatch: take the pink slip |
| 7 | The Stars Cakes page is on the manager's office computer | Squatch: return the empty crate | Squatch: send the empty crate |
| 8 | The wardrobe is open at home | Squatch: put on the spare jacket | Squatch: put on the spare blue jacket |
| 9 | The scanner is on | Squatch: walk through the scanner | Squatch: board the ship |
| 70 | At the party | Squatch: look around the party | NEEDS BRIAN |

## What people say

| # | Who | In the game now | Another way to say it |
| --- | --- | --- | --- |
| 10 | Mops, at home | I know you, Squatch, you're probably hungry... you know the rule, grab one snack. | Your words from 4:04. |
| 11 | The PA | Universal Postal Service ship arriving! | The Universal Postal Service ship is arriving. |
| 12 | Squatch | Please let me follow you, I'll be really sneaky. | Your words from 4:04. |
| 13 | Mops | Okay, just this time, but hide carefully. | Your words from 4:04. |
| 14 | Isfred Bar Neshuman (his name on the bubble) | Mops, don't worry, you know how much we love you here. Even our visitors always love you. | Your words from 4:14. The name on every one of his bubbles is Isfred Bar Neshuman. |
| 15 | A person in the delivery room | Isfred Bar Neshuman! The dock needs you. | See question 1 below. |
| 16 | The UPS robot | Left one of the copies in the office. What do I do with the other two? | Your words from 3:45. |
| 17 | Mops | I'll take care of it. | Your words from 3:45. |
| 18 | Mops | So futuristic and we still order on paper. | Your "maybe" from 3:45. |
| 19 | Mops | Delicious. | |
| 20 | Mops, mouth full | Mmf mrrf! | |
| 21 | Mops | Ptoo! | |
| 22 | Mops, walking home | We got to watch out for these robots. | |
| 23 | A tourist, by the snacks | I swear we had more Stars Cakes... is that what they stole at lunch? | Your words from 4:14. |
| 24 | Mops | Quick, hide. | |
| 25 | Mops, at home | Didn't you hear what Isfred Bar Neshuman said? They need me here, they're not going to replace me. Plus the Guardians are here. | Your words from 4:14, with his name. |
| 26 | Mops | I need to get back to work, we'll talk about it tonight. | Your words from 4:14. |
| 27 | Squatch, signing at night | Signed. With my paw. | The night panel had no line yet. |
| 28 | The mailbox | Mail scanned. Signature pawature accepted. | Mail scanned. Pawature accepted. Or no words, only paw prints. |
| 29 | A robot, a week later | We could wipe the floor with that beard. | The beard tease had no exact line yet. |
| 30 | A robot | HQ sent us a message. You're going to be replaced this week anyway. | Your words from 4:14. |
| 31 | Mops | The new robots come on the ship tomorrow. Let's go find the pancake stand. | In the game now (question 120, no pancakes): "Let's go find that Mars Cakes stand." |
| 32 | Squatch | Oh, it was on the form I sent, I mean, never mind. | Your words from 4:20. |
| 33 | Squatch | A copy got sucked into the vent. | |
| 34 | Squatch, at the grille | I hope Mops doesn't notice... | |
| 35 | The note Mops writes in the vent | We know you're thinking about going to Mars. Don't worry, we'll always be with you. | See question 3. It is readable now. |
| 36 | Mops, running out | Hurry, hurry, pink slip, got it! | |
| 37 | Squatch | Get it before he sees it. | |
| 62 | Squatch, in the hall, at the manager's computer | The code from the slip. His computer. | The office code. That's his computer. |
| 38 | Mops, at the wardrobe | The spare jacket. The beard. And the boomerangs. (Brian 2026-11-29: "I'm good with the line fix to say spare jacket, beards, and the boomerangs.") | Wear the spare. I'll keep mine. |
| 39 | (not used) | The manager does not say "Mops, it's a mistake!" at the ship. He is not there when they leave. | |
| 40 | A card | Later that evening... | |
| 41 | Isfred Bar Neshuman, in his office, fifth line. NEEDS BRIAN | I never ordered a replacement! Get me the security tapes. | |
| 63 | Isfred Bar Neshuman, in his office, first line. NEEDS BRIAN | Send in Mops for his Employee of the Month photo. | |
| 64 | Robot, in the office, second line. NEEDS BRIAN | Mops isn't here. | |
| 68 | Isfred Bar Neshuman, in his office, third line. NEEDS BRIAN | Not here? He can't live off the station! | |
| 69 | Robot, in the office, fourth line. NEEDS BRIAN | He was replaced by the new robot shipment. | |
| 67 | Name on that robot's bubble. NEEDS BRIAN | Robot | Security |
| 71 | Isfred, alone on the party stage. NEEDS BRIAN | Welcome, Bleep-Bloop Robotics delegation! | |
| 72 | A card at the party, after the peek. NEEDS BRIAN | Everybody has somebody. | |
| 73 | Squatch, curious, at the party. NEEDS BRIAN | Robots? | |
| 74 | Squatch, at the party snack. NEEDS BRIAN | One snack. That's the rule. | |
| 75 | A guest at the party. NEEDS BRIAN | Love the shirt. | |
| 76 | A guest, after two minutes. NEEDS BRIAN | Cool hat! | |
| 77 | The PA, when the disguise comes off. NEEDS BRIAN | FUR! Security! | |
| 78 | Mops, at home after the party. NEEDS BRIAN | A flyer. And fur on the floor. | |
| 79 | The balloon kid, if Squatch keeps the balloon. NEEDS BRIAN | Scary Wookiee! | |
| 80 | The octopus tourist. NEEDS BRIAN | *hic* Fellow tourist! | |
| 81 | The balloon, the last time Squatch is in the hall. NEEDS BRIAN | POP! | |
| 82 | Home, after SING. Squatch sings, then Mops. Approved 2026-11-13, 6:12 AM ET. The stand-in "See you after work." is gone | ♪ I'm floating in space! ♪ then ♪ Weeee-eenn-nnttt! ♪ | |
| 83 | Isfred, on the party stage. NEEDS BRIAN | Welcome, everybody, to the Stormtop Space Party! | |
| 84 | Isfred, on the party stage. NEEDS BRIAN | Let's give a big hello to our friends from Bleep-Bloop Robotics! | |
| 85 | Isfred, on the party stage. Helpers, not replacements. NEEDS BRIAN | Soon their helper robots will be here, to help with the heavy work. | |
| 86 | The robots poster. NEEDS BRIAN | COMING SOON! | |
| 87 | Isfred's party badge. Decided | Isfred | |
| 88 | Isfred, introducing the band. NEEDS BRIAN | And now... put your hands together for the Croc Boys! | |
| 89 | Squatch, before dress-up. NEEDS BRIAN | I've never gotten to dance at a party. | |
| 90 | The dress-up meter. NEEDS BRIAN | Disguised enough | |
| 91 | The dress-up button. NEEDS BRIAN | Shuffle | |
| 92 | The dress-up button. NEEDS BRIAN | Go! | |
| 93 | The bartender, first catch at the snack bar. NEEDS BRIAN | ...Nice gloves. | |
| 94 | The bartender, second catch, whole costume or not; then she runs to the alarm (Brian 2026-12-11: "Second catch always raises the alarm"). NEEDS BRIAN | Wait a second... fur! | |
| 95 | Dress-up piece. NEEDS BRIAN | top hat | |
| 96 | Dress-up piece. NEEDS BRIAN | sunglasses | |
| 97 | Dress-up piece. NEEDS BRIAN | shirt | |
| 98 | Dress-up piece. NEEDS BRIAN | boots | |
| 99 | Dress-up piece. NEEDS BRIAN | scarf | |
| 100 | Dress-up piece. NEEDS BRIAN | bow tie | |
| 101 | Dress-up piece. NEEDS BRIAN | button nose | |
| 102 | Dress-up piece. NEEDS BRIAN | pipe | |
| 103 | Action. NEEDS BRIAN | PEEK · doorway | |
| 104 | Action. NEEDS BRIAN | SHUFFLE · outfit | |
| 105 | Action. NEEDS BRIAN | GO · party | |
| 106 | Action. NEEDS BRIAN | OPEN · snack bar | |
| 107 | Action. NEEDS BRIAN | CLOSE · cut-in | |
| 108 | The cut-in exit button. NEEDS BRIAN | X | |
| 66 | Mops, on the walk home in the R51 hallway. Not in the game yet. NEEDS BRIAN | Paperwork. | Pending. This line waits for the hallway. |
| 42 | The PA, on the trip | The base called the ship. It has to stop. | |
| 43 | A card | Six days later | The week is decided. These are the words on the card. |

## The snack's name (2026-11-26, question 86)

The station's snack is Stars Cakes everywhere (Brian, 2026-11-26, question 86). The crate words live in `src/modules/snack-name.js` (SNACK_LINES).

| Where | Words | Status |
| --- | --- | --- |
| The station's crates (a blue star, thin blue letters) | STARS CAKES | approved (question 86) |
| The snack tin painted on the party hall's snack bar (a new lid, layered over the locked picture) | Stars Cakes | approved (question 86); the layer needs your yes |
| Squatch's crate bed, his family's crate, worn, the first letter scraped off | _ARS CAKES | approved (Brian's notes, 2026-11-26) |
| His crayon in the scraped gap | ST | NEW, needs your yes |
| Mops, bedtime picture | You came to me in a Stars Cakes crate. You've loved Stars Cakes ever since. | words changed by the rename: needs your yes again |

## Words painted on things

| # | Where | In the game now | Another way to say it |
| --- | --- | --- | --- |
| 44 | The wardrobe hook | (no words) A plain blue jacket hangs here until Squatch takes it. Then the hook is empty. | |
| 45 | The red alarm in the delivery room | FUR / PULL DOWN | |
| 46 | The vent desk | IDEAS FOR GUARDIANS | |
| 47 | A flyer in the vent | HAVE YOU SEEN? | |
| 48 | A planet label (painted in the locked vent room picture; no close-up of it any more) | MARS | |
| 49 | The stamp on the small letter (the letter is gone from the vent room picture too, v2 locked 2026-12-05; the letter close-up and its words are gone) | NO | |
| 50 | The bin in the vent | TOYS | |
| 51 | The manager's computer, the Stars Cakes page | Order new box | |
| 52 | The Stars Cakes page, the one Squatch presses | Return empty crate | |

## Buttons

| # | When | In the game now |
| --- | --- | --- |
| 53 | At the bin, night | GRAB · yellow copy |
| 54 | After he has the copy | SIGN · paw |
| 55 | At the robot mailbox | POST · mailbox |
| 56 | Night mailbox, anywhere; and only beside the vent on escape night | ROLL · ball |
| 57 | When Mops comes out | GRAB · pink slip (approved, Brian 2026-11-28: "Grab pink page") |
| 58 | At the manager's office computer | RETURN · empty crate |
| 59 | At the open wardrobe | PUT ON · jacket |
| 60 | At the scanner | BOARD · scanner |

| # | Who | In the game now | Another way to say it |
| --- | --- | --- | --- |
| 61 | Mops, pickup day, in the mail room. The open crate is out on the ramp. | Get out. They're checking a crate. | Get out now. They're opening one by the ship. |

The old "STAFF MAIL — collected before departure." sign is not in the game. The mailbox talks instead. Say if you still want the sign.

| 28.1 | Night, the delivery room, the LOCKUP card | A robot saw him. | A bot saw Squatch by the mailbox. Security caught him. (approved, Brian 2026-11-29, "good, but let's reduce down number of words in jail scene", his pick A)|
| 28.2 | Chapter 2 opening, Mops, when the ship puts them off | They put us off here. This is the gas stop. | The ship stopped. Here is the gas stop. |

The old line "Gas stop. Fuel light's blinking." is gone. The ship stopped because the base called. It did not run out of fuel.

## Day 2 onward (beats 22–61), pending

These are the new words in this build. Each one is in the game so you can hear it. Say yes, or write the line you want, in the pull request. Nothing here merges until you say yes.

| # | Who / where | In the game now | Another way to say it |
| --- | --- | --- | --- |
| 109 | Squatch, morning | The Guardians came! They always come when I'm scared. | The Guardians were here. They come when I'm scared. |
| 110 | The note in his paws | Rule #1: Brave Sasquatches stay hidden. — The Guardians | Stay hidden. — The Guardians |
| 111 | Squatch, the lunch bag. Walkthrough says this one is already decided. | He forgot his lunch! | Mops left his lunch. |
| 112 | Mops, in the hallway | Squatch! You should be hiding. | Squatch! You should be home. |
| 113 | Mops, when the speaker talks | I better go see what that is. | I should go see the ship. |
| 114 | A robot, calling Isfred away. Open question 9, the default. | Isfred! A crate is damaged in the mail room. | Isfred! The mail room needs you. |
| 115 | Squatch, walking past the robots. Walkthrough says this is already decided. | What's the difference between fur and hair? | Fur and hair. What's the difference? |
| 116 | Mops. Now said on that walk. | Paperwork. | It's the form. |
| 117 | Squatch, looking at the brochure | (cut in round 7, question 119: the brochure scene is played as Mops; Squatch stays hidden behind the bar) | At home now: "We always thought it said STARS." / "Maybe it's MARS!" (pending, evening-lines.js) |
| 118 | The family at the window (overheard) | "Oh, we loved Mars." / "What did you like best?" / "The MARS CAKES!" (in the game since round 7, pending; Brian kept the last two 2026-11-27) | Was "We ate at a pancake place on Mars." |
| 119 | The dad, to Mops | "In fact, I've got a brochure here." (round 7, pending), after "A family of Wookiees makes them." / "You can only get them at their stand." | Was "Here, a brochure." |
| 120 | Mops, that evening | Didn't you hear what the manager said? They need me here, they're not going to replace me. Plus the Guardians are here. | The manager said they need me. And the Guardians are here. |
| 121 | The mailbox. Shorter than row 28. | Mail scanned. Pawature accepted. | Row 28's longer line, or no words. |
| 122 | Mops, a week later | Replaced? The manager was lying to me. | Replaced? He lied. |
| 123 | Mops, at home | I'm going to be replaced. The new robots are coming on the ship tomorrow. Remember that pancake place? Let's go find out about it. | They're replacing me tomorrow. Let's find that pancake place. |
| 124 | Squatch | Didn't a copy get sucked into the vent? | A copy went into the vent. |
| 125 | Mops, escape night | This time, take all the snacks you want. | Take every snack. |
| 126 | Squatch | I'm worried about the Guardians. I'll leave them some food. | I'll leave food for the Guardians. |
| 127 | The order box | ORDER MORE ROBOTS | Order another robot |
| 128 | The Guardian Box, in the close-up. The spelling is on purpose. | MY GARDIANS | |
| 129 | The crayon, under photo 4 | TIED TOGETHER FOREVER | Approved 2026-11-13. Not "Always tied together". |
| 130 | The crayon labels | ME / MOPS | Approved 2026-11-13. |
| 131 | The hallway wall | EMPLOYEE OF THE MONTH | |
| 132 | The brochure (a placeholder drawing) | MARS CAKES, on the box at the stand; nobody is drawn on it (round 7, pending) | Was PANCAKES. |
| 133 | The Mars reply, on the vent desk | MARS LOST & FOUND. Re: a lost baby Sasquatch. We have NO record of any lost baby. There are NO Sasquatches on Mars. | No baby. No Sasquatches. — Mars |
| 134 | The tape screen | REC | |
| 135 | Photo 1, optional | Mops, with a cone on his head. | |
| 136 | Photo 2, optional | Mops, with a banana for a horn. | |
| 137 | Photo 3, optional | Mops, with a roll in his mouth. | |
| 138 | Photo 5, optional | Mops, and a ball of fur in the back. | |
| 139 | The robot, if you swipe past photo 5 | BEEP BEEP | Approved 2026-11-13. |
| 140 | Goal chip | Squatch: pick up the gift | Squatch: get the toy |
| 141 | Goal chip | Squatch: put the gift in the box | Squatch: put it away |
| 142 | Goal chip | Squatch: look at the calendar | Squatch: check the door |
| 143 | Goal chip | Squatch: take the lunch | Squatch: get the bag |
| 144 | Goal chip | Squatch: take Mops his lunch | Squatch: find Mops |
| 145 | Goal chip | Squatch: give Mops his lunch | Squatch: hand it over |
| 146 | Goal chip | Squatch: feed Mops | Squatch: let him eat |
| 147 | Goal chip | Squatch: grab one snack | REMOVED 2026-12-08 with the Day 2 snack (N9; Brian 2026-12-04: "What if we just dropped getting snack on day 2 enitrely? I think it reads dumb.") |
| 148 | Goal chip | Squatch: hide in the plant | Squatch: get in the plant |
| 149 | Goal chip | Squatch: go on | Squatch: keep going |
| 150 | Goal chip | Squatch: hide | Squatch: get out of sight |
| 151 | Goal chip | Squatch: go home | Squatch: head home |
| 152 | Goal chip | Squatch: get the copies from the bin | Squatch: get the papers |
| 153 | Goal chip | Squatch: check the order | Squatch: mark the box |
| 154 | Goal chip | Squatch: post the yellow copy | Squatch: mail the yellow one |
| 155 | Goal chip | Squatch: sneak home | Squatch: get back to bed |
| 156 | Goal chip | Squatch: type the code from the pink slip | Squatch: use the code |
| 157 | Goal chip | Squatch: take the snacks | Squatch: fill the bag |
| 158 | Goal chip | Squatch: leave food for the Guardians | Squatch: leave some food |
| 159 | Goal chip | Squatch: hide the pink slip | Squatch: put the slip in the box |
| 160 | Goal chip | Squatch: pack the crate | Squatch: load the crate |
| 161 | Goal chip | Squatch: go to the ship | Squatch: head for the ship |
| 162 | Button | TAKE · gift | |
| 163 | Button | PUT · box | |
| 164 | Button | DROP · box | |
| 165 | Button | LOOK · calendar | |
| 166 | Button | TAKE · lunch | |
| 167 | Button | SNEAK · hallway | |
| 168 | Button | GIVE · lunch | |
| 169 | Button | FEED · lunch | |
| 170 | Button | FEED · bag | |
| 171 | Button | TAKE · snack | |
| 172 | Button | DROP · snack | |
| 173 | Button | HIDE · plant | |
| 174 | Button | GO · hall | |
| 175 | Button | GO · home | |
| 176 | Button | GRAB · copies | The old button said yellow copy. |
| 177 | Button | MARK · order | The old button said SIGN · paw. |
| 178 | Button | GO · door | |
| 179 | Button | DROP · snacks | |
| 180 | Button | LEAVE · food | |
| 181 | Button | PUT · slip | |
| 182 | Button | PACK · box | |
| 183 | Button | PACK · bucket | |
| 184 | Button | GO · ship | |
| 185 | Button | LOOK · photos | |
| 186 | Button | TAKE · drawing | |

The old night button "GRAB · yellow copy" and "SIGN · paw" are not on this path. He grabs both copies and checks the box with his paw.

## Ball hiding

Decided (R43). When Squatch is balled up, a robot notices him only if it stays within 70 pixels (about one crate width) for 2.0 seconds in a row. Stepping outside that circle resets the timer. The same rule is used in every room and chapter. The two numbers are the constants BALL_NOTICE_RADIUS and BALL_NOTICE_SECONDS.

Standing and walking are unchanged. The night robot still uses the hall robot's cone: 210 pixels long, half-angle 0.42, and a 70-pixel circle at his feet. Those are not the ball constants. A plant hides completely. A ball is never noticed in a spot where standing would be safe, and a robot that only passes through the circle does not notice him.

On the night mailbox he can roll into a ball anywhere. On escape night the only ball button is beside the vent, and that one always works because it is the story.

## Off-screen lines, for Brian (playtest 12)

These lines were spoken with nobody on screen. The game no longer shows that bubble. The words are unchanged. Cut them, move them, or leave them for when that person is in the room.

- Mops, after a catch, when he is not in the room: "Just a fuzzy mop! Very fuzzy." / "Shedding season." and the other mop jokes in that same list ("Nothing to see! Just my rug.", "It walks. Fancy rug.", "Whoa! Biggest dust bunny EVER.", "I'll mop it up!", "That's my mop's winter coat.", "Very fashionable.").

"BEEP BEEP" is back in the photo hallway, with the UPS robot on screen. It is not on this list.

## Homework desk, approved Nov 16

Brian, Nov 16, 4:05 PM PT: "DO · homework, no line, then 'That evening…'."

- The button is `DO · homework`.
- There is no spoken line.
- Then the card already in the game: "That evening…".

Approved. Built 2026-11-23 on branch `feat/home-alone` (draft): every home-alone word is in `docs/HOME-ALONE-LINES-FOR-BRIAN.md`.

## Questions still open

1. What pulls the manager away after he tells Mops they love him?
   - A. Someone says "Isfred Bar Neshuman! The dock needs you." This is in the game.
   - B. The PA calls him by name.
   - C. He remembers a meeting on his own.

2. Is the UPS ship in the window on the night pictures?
   - A. No ship at night, and no scanner. This is in the game. It matches the ball-wait picture and the rule that the scanner is only there when a ship is docked.
   - B. The ship stays in the window at night, like the mailbox picture, but the scanner is down.
   - C. The ship and the scanner both stay up all night.

3. Can you read the new Guardian note in the vent?
   - A. Yes, as a close-up. This is in the game.
   - B. No. It is a scribble. Squatch already has the real notes.

4. How does the paw print get onto the pink copy? The pink copy flies into the vent at lunch. Squatch signs the yellow copy that night.
   - A. Show the paw on the pink copy anyway, and decide the how later.
   - B. Do not draw the paw until you say how it got there. This is in the game. The pink slip is the code copy. The yellow copy is the one he signs.
   - C. He signs before lunch, so the carbon is already on the pink copy. That changes the order you locked.

5. The old notice sneak is not what a new game plays. A debug link such as `?scene=S9` still opens those old scenes, and they are drawn in the new home room. The party is in the game (R49, R52). Squatch goes alone. Mops is not there. No robots are there. Isfred announces the delegation alone. "You have me" is not said at the party.

6. After Squatch grabs the pink slip, the game does not yet show it riding inside the Guardian Box all the way to Mars.

7. The snack stand still does not bring up the pancake brochure (the rest of that beat), and Squatch does not yet take all the snacks or leave food for the Guardians. The Stars Cakes line and "Quick, hide." are in.

The office computer is decided (R46). The code on the pink slip opens the manager's computer in the hall. Order new box and Return empty crate are on that screen. They are never on the home TV.

The walk route in this build still uses the existing hall, including a door between that hall and home, with a walk-off and a walk-in. The approved hallway (R51, R53, R55) is the next build. It is not in this build. The photo gags are still being picked, so the room and the gallery are not drawn yet.

R55. Hallway approved; the first walk to the loading bay is a cutscene; the hallway is interactive only on the walk home; the Employee of the Month wall is a swipeable gallery of funny Mops photos.

Layout for that build: the party hall exit is in the left end wall. The loading bay exit is in the right end wall. The Employee of the Month photo wall is centered on the back wall. The manager's office door is on the front wall, opposite the photos, locked with a code keypad until the code puzzle opens it. There is no door to home. The walk home past the robots, and Mops's line "Paperwork." (row 66, NEEDS BRIAN), happen in that hallway. Row 66 is not on screen.

R49 is in the game. Squatch goes to the party alone and hides it. Mops is never there. No robots are there, because the delegation is only announced. Guests are drawn at the same size as the game's people. R52: "You have me" is not said at the party. The disguise comes off if the plant, the vent, or the guard takes it, or when a guest says "Cool hat!" after 120 seconds of party play. That timer is COOL_HAT_SECONDS. Free-play moments are the list CH1_PARTY_FREE, so more can be added there. R58 and R59: a kid lets go of a balloon, gasps with a ! and points up. The balloon wobbles, glows while it can be grabbed, and takes about 6 seconds to reach the ceiling (R59, approved). One jump in reach grabs it. Walking it back, the kid goes wide-eyed, smiles, holds a finger to the lips, and gives a thumbs-up, with no words, and the disguise stays. Keeping it makes the kid yell "Scary Wookiee!" (row 79, NEEDS BRIAN) and starts the FUR alarm and the walk home. Letting it hit the ceiling only makes the kid sad. R60: the octopus says "*hic* Fellow tourist!" (row 80, NEEDS BRIAN). One hug tugs the hat. A second hug knocks the disguise off. A photo in the corner gives PHOTO_BONUS points if Squatch is in the shot. That amount is 25, approved by Brian on 2026-11-09, and is not drawn. The third snack spills the table. Guests look away for SNACK_LOOK_SECONDS (4), which Brian approved on 2026-11-09, and he can hide in the plant. The pair hunt is not built. R61: after the party the balloon stays in the hall. A miss stays on the ceiling. Giving it back or keeping it ties it to the plant by the kid, because he does not take it home. That state is in the save. The last hall visit pops it once, with "POP!" (row 81, NEEDS BRIAN) and a soft pop. Nobody reacts and the game does not pause.

R50 is in the game. When Mops and the disguised Squatch leave, the manager is not at the ship. There is no boarding chase and no "Mops, it's a mistake!" After they leave, the office cutscene is R54, rows 63, 64, 68, 69, and 41, in that order. All five are NEEDS BRIAN. The name on the robot's bubble is "Robot" (row 67, NEEDS BRIAN), not Security. Mops is not in that cutscene. The robots have arrived by then.

## After the party: the cleanup and truth or fib (story pass 28-52, E2), pending

Brian, story pass 28-52, E2/E4 (2026-11-26). Numbered with the party's lines in `docs/PARTY-LINES-FOR-BRIAN.md` (rows 89 to 119, where each one appears); all new ones need your yes.

| Party # | Who | Words | Status |
| --- | --- | --- | --- |
| 89 | speaker | Ganitor Mops to the party hall. | approved (reused) |
| 90 | mops | Stay in here. | approved (reused) |
| 91 | card | Mops cleans up the party hall. | needs your yes |
| 92 | chip | Mops: mop the party hall | needs your yes |
| 93 | chip | Mops: wring your beard at the bucket | needs your yes |
| 94 | button | WRING · beard | needs your yes |
| 95 | mops | Fur? | needs your yes |
| 96 | mops | No, no, no. | needs your yes |
| 97 | chip | Mops: mop up the fur | needs your yes |
| 98 | mops | Oh no. | needs your yes |
| 99 | mops | Nobody saw that. | needs your yes |
| 100 | button | PICK UP · photo | needs your yes |
| 101 | button | PICK UP · hat | needs your yes |
| 102 | button | PICK UP · fur | needs your yes |
| 103 | mops | That's MY shirt. | needs your yes |
| 104 | mops | Weee...?! | needs your yes |
| 105 | mops | Squatch. | needs your yes |
| 106 | mops | That's MY hat. | needs your yes |
| 107 | badge | Spotless! | needs your yes |
| 108 | chip | Mops: go home | needs your yes |
| 109 | card | Mops comes home. | needs your yes |
| 110 | mops | Did you go to the party? | needs your yes |
| 111 | button | TELL · the truth | needs your yes |
| 112 | button | FIB · "I stayed in" | needs your yes |
| 113 | sq | Yes. I went. | needs your yes |
| 114 | sq | I just wanted to dance. | needs your yes |
| 115 | mops | I know. | needs your yes |
| 116 | mops | Nice shirt. | needs your yes |
| 117 | sq | No. I stayed in here. | needs your yes |
| 118 | sq | ...I'm sorry I fibbed. | needs your yes |
| 119 | mops | You never have to hide from me. | needs your yes |

## Bedtime additions and the chart over his bed (story pass 28-52, E4), pending

Brian, story pass 28-52, E2/E4 (2026-11-26). Every line needs your yes. In the bedtime story (`src/modules/bedtime-story-lines.js`), in order:

| Where | Who | Words |
| --- | --- | --- |
| Back in the room after the crate story, before his snack line | Mops | I thought: a Wookiee! |
| the same | Mops | But you looked different. |
| the same | Mops | Maybe you were one of a kind. Like me. |
| the same | Mops | The only goat janitor. |
| the same | Mops | I know what it's like to be one of a kind. |
| the same | Mops | So I said: I'll take care of you. |
| After his snack line, in bed | Squatch | Tell me about the last cake. |
| Picture 1 of 3: the scraped crate, crumbs, one cake cut open, red in the middle, sparking | Mops | One cake left. Red in the middle. |
| Picture 2 of 3 | Mops | It fizzed. |
| Picture 3 of 3 | Mops | Never found one like it. |
| Back in the room; then Mops says nothing, one heart | Squatch | The Guardians will. |
| The crayon chart over his bed (a layer over the locked home picture), its title | crayon | the snack's name in capitals (snack-name.js) |
| The same chart, under the empty circle with the red dot | crayon | THE CRATE KIND |

## Day 1 stand-ins, pending

These are on screen in this unmerged slice so the day can be played. NEEDS BRIAN.

| # | Who | In the game now |
| --- | --- | --- |
| 86 | Squatch, after the party | Everyone out there has someone. |
| 87 | Mops, answer | You have me. |
| 88 | TV picture | Fur in the scrubber. |
| 89 | TV picture | Onto the ship. |
| 90 | Mops, bedtime picture (approved as written, Brian 2026-11-26, #36; words changed by the rename the same day, question 86: needs your yes again; see the bedtime story section) | You came to me in a Stars Cakes crate. You've loved Stars Cakes ever since. |
| 91 | Squatch, when the octopus comes | I gotta juke this fool. |
| 92 | Octopus | *hic* Fellow tourist! |
| 93 | Camera tourist | Say cheese! |
| 94 | Karaoke screen | Ay-ay-ay-ay, I love my Stars Cakes! |
| 95 | Karaoke screen | Round and chocolate-y, sweet as the starry skies! |
| 96 | Karaoke button | Sing |

The song at home uses the song button and a SING button. No new lyric. The dance game has arrows only.

The five office lines, in order, all NEEDS BRIAN: "Send in Mops for his Employee of the Month photo." "Mops isn't here." "Not here? He can't live off the station!" "He was replaced by the new robot shipment." "I never ordered a replacement! Get me the security tapes."

R54. Office cutscene dialogue (Brian t255/t256, shortened) — five lines above; Isfred no longer jumps straight to the tapes.

Pickup day is decided. The robots open one crate out on the ramp, by the ship. Squatch hides in a crate that is still in the mail room. Dot, Bob, and Lou are not there. Mops comes in and warns him. He slips out while the robots are busy by the ship, and they walk home. The disguise is a spare blue jacket, worn normally, plus a fake beard and horns. Mops keeps his own jacket on. The wardrobe hook holds a plain blue jacket with no words, and that hook is empty once Squatch takes it.

## Round 9, fixes 42 and 45 (Brian 2026-11-28, Snack Quest Chat), all approved

Beat 40, in `src/modules/evening-lines.js`. Source for the first two: "I like option 1" (Squatch pictures the Guardians as Sasquatches; plants the Chapter 4 reveal). Source for the next two: "split it up is perfect".

| Where | Who | Words | Status |
| --- | --- | --- | --- |
| Right after "Squatch. There are no other Sasquatches." | Squatch | What about the Guardians? | Approved |
| Mops glances away; his bubble waits a beat | Mops | ...The Guardians are different. | Approved |
| The end of the fight (replaces the line below) | Mops | Go to bed. | Approved |
| He turns away, grabs his beard (his mop) and mutters | Mops | These floors won't mop themselves. | Approved |
| (was: the end of the fight) | Mops | Bed. The floors don't mop themselves. | Removed |
| The put-back ending (was: three narration cards, picture, THE END?) | card | Squatch put it back. / Mops kept mopping. Squatch kept hiding. / They lived happily-ish ever after. | Removed (Brian 2026-11-28); the picture and "THE END?" stay |

## Round 9, Group B: pickup day and the vent room (Brian 2026-11-28, Snack Quest Chat)

Beats 53 to 61, in `src/modules/pickup-lines.js`. Every new line here is his own words or one he picked.

| Fix | Where | Who | Words | Status |
| --- | --- | --- | --- | --- |
| 72 | The mail room, right after the stamp's "ARS CAKES. LOADING." | Another robot | ARS CAKES SOUNDS GROSS. | Approved ("one of the other robot janitors should say, ours cakes sounds gross.") |
| 81 | The scanner, as Mops (he walks in; the scan starts by itself) | Button | GO · ship | Removed ("You should just be able to walk through the scanner and not have anything else happen.") |
| 82 | The scanner, right after "GOAT. PROCEED." | Robot | WE WILL NOTE THAT YOU ARE STEALING COMPANY EQUIPMENT. | Approved (his words) |
| 82 | The scanner, then he walks on | Mops | My beard is not company equipment. | Approved ("or my beard is not company equipment.") |
| 82 | (was, at the scanner) | Robot / Mops / Robot | HAND OVER YOUR TOOL. / It's attached. / A BEARD IS NOT A MOP. | Removed here; "A BEARD IS NOT A MOP." stays in 44b |
| 81, 83 | The scanner, as Squatch (he walks in; the beard moment plays in the room, no close-up) | Button | BOARD · scanner | Removed (PRESS · beard stays) |
| 73 | After the mailbox (the idea; 76 moves it to the vent room) | Squatch | They open every crate now. | Approved ("Yeah, I think we're good with the 3 new lines as suggested.") |
| 73 | Next | Mops | But goats walk right through. | Approved |
| 73 | Next, then the costume | Squatch | So make me a goat. | Approved |
| 73 | The crate at the scanner, after "ONE BOX. ONE BUCKET." | Scanner | NO FUR. PROCEED. (the beat 30 words, used again) | In the game |
| 73 | (was: the hair trick) | Mops / Mops / Mops / Scanner / Squatch / Squatch / Mops | The scanner stops fur. / It lets hair through. / So today you're a pile of hair. / HAIR. PROCEED. / The hair got through. / But they LOOKED. / Then you need hair... and you need to look like a goat. | Removed ("I don't like the beard fix because that foreshadows what happens later ... can't we just have him in the crate?") |
| 69 | (was: the things off the walls on pickup day; the walls now stay up) | Chip / Buttons / Squatch / Mops | Squatch: take the things off the walls / TAKE · chart, TAKE · brochure, TAKE · drawing / It looks so empty. / It was empty before you. | Removed (the walls stay up: "I'm fine either way"; the two lines were about the bare walls) |
| 76 | The bay, after the mailbox (Mops has led the robots to the far left) | Chip | Squatch: sneak into the big vent | Approved, Brian 2026-11-29: "yes to the 6 goal lines and pickup jacket." |
| 76 | The vent room, after the snip | Chip | Squatch: get the boomerangs from the toy box | Approved, Brian 2026-11-29: "yes to the 6 goal lines and pickup jacket." Brian 2026-11-29: "I kind of feel like the horn should be something else other than horns, but used as horns." Then: "I like the boomerangs." |
| 76 | At the TOYS box | Button | PICK UP · boomerangs | Approved, Brian 2026-11-29: "Re 4, yes to all except make it say pink slip everywhere". Brian 2026-11-29: "I kind of feel like the horn should be something else other than horns, but used as horns." Then: "I like the boomerangs." |
| 76 | Next | Chip | Squatch: get the spare jacket from Mops's things | Approved, Brian 2026-11-29: "yes to the 6 goal lines and pickup jacket." |
| 76 | At Mops's cleaning caddy | Button | PICK UP · jacket | Approved, Brian 2026-11-29: "yes to the 6 goal lines and pickup jacket." |
| 76 | After "Two goats." in the shiny panel, out by the big vent | Chip | Squatch: go out through the vent | Approved, Brian 2026-11-29: "yes to the 6 goal lines and pickup jacket." (replaces "Squatch: walk to the ship", removed) |
| 76 | (was: the walk home, and beat 57's last walk out the front way) | Chip / Button / Guests / Squatch / Card / Button / Squatch / Squatch / Sign / Mops | Squatch: walk home with Mops / BLEAT · guest / Hi, Mops! (57), Hi... other Mops?, Aww. Two of them! / Weeee-eenn-nnttt? (57) / A guest saw Squatch in the party hall. Security caught him. / LOOK · plate / They came! / They ate it all. / PHOTO DAY / Good wall. | Removed ("let's move it to the vent") |
| 58 | The scanner, once it says "PROCEED." (the button is CLIMB · ramp) | Chip | Squatch: climb the ramp | Approved, Brian 2026-11-29: "yes to the 6 goal lines and pickup jacket." |
| 80 | The vent room's TOYS box (optional) | Button | PICK UP · blaster | Pending |
| (baby voice) | The vent room's toy tape recorder, on Mops's desk (optional) | (none) | (no button: a double-tap secret, Brian 2026-12-07; "PLAY · tape recorder" and "STOP · tape recorder" removed) | Brian 2026-12-04: "Move to desk" (the office's security tape keeps PLAY · tape) |
| 80 | The Infinite Nerf close-up | Squatch | Infinite Nerf. Maybe the greatest invention in the galaxy. | Approved ("Just say 'infinite nerf- maybe the greatest invention in the galaxy.'") |
| 79 (b) | Beat 31, right after "Even our visitors love you." (a tourist behind him snaps the beard) | Isfred | They fly in from all over just to see that beard! | Approved ("Let's go with number 1") |
## Round 9, group C (Brian 2026-11-28, Snack Quest Chat)

Fix 51 (the Mop-Off cutaway, `src/modules/escape-lines.js`), fixes 57 and 60 (the postal page), fix 63 (`src/modules/home-morning-lines.js`), fix 53 (`src/modules/pickup-lines.js`). Sources: "Power Wash works great" and "I'm fine with the result words" (51); "...including Uranus" and "and Vashon Island" (57); "all good for the wrong lines" (60); "good with making star cakes tappable" (63); "1 but add that's the difference of someone who cares" (53).

| Where | Who | Words | Status |
| --- | --- | --- | --- |
| The Mop-Off's two scores | paper | ROBOTS / MOPS | Approved |
| The Mop-Off's result card | paper | MOPS WINS! / ROBOTS WIN | Approved |
| (was: the two bars on the bay wall) | paper | FAST / SPARKLE | Removed |
| (was: a robot taunt; the robots no longer skip corners) | robot | CORNERS ARE NOT EFFICIENT. | Removed |
| Where to? (greyed, a tiny picture each) | paper | URANUS / PLUTO (STILL COUNTS) / THE MOON (CLOSED FOR CLEANING) / SATURN (RINGS EXTRA) / JUPITER (NO PARKING) / VASHON ISLAND | Approved |
| After SMALL's NO | Mops | You'd never fit in that. | Approved |
| After MEDIUM's NO | Mops | Maybe if you skipped snacks for a year. | Approved |
| After OLD MOPS's NO | Mops | Hey! I'm not old. I'm vintage. | Approved |
| After URANUS's NO | Mops | We are NOT going there. | Approved |
| After PLUTO's NO | Mops | Too cold. My beard would freeze. | Approved |
| After THE MOON's NO | Mops | Closed. It says so right there. | Approved |
| After SATURN's NO | Mops | Rings cost extra. | Approved |
| After JUPITER's NO | Mops | We already live above it. | Approved |
| After VASHON ISLAND's NO | Mops | Is that even in space? | Approved |
| Day 2 morning, by the chart over his bed (optional) | button | LOOK · chart | Approved |
| Pickup day's tape, after the Mop-Off clip, before "My best worker." | Isfred | They went over it once. Mops got every spot. | Approved |
| Then | Isfred | That's the difference of someone who cares. | Approved |
| The party, P5: while the closet glows (goal chip) | chip | Squatch: get dressed for the party | Approved ("1 and 2, what you recommend") |
| Night two, the vent: after the bite | Mops | ~~And the code. In pen.~~ | Removed (it implied he read the slip; "1 and 2, what you recommend") |
| The hallway robot passes him balled up in time, after BEEP BEEP | Mops | Whoa! Biggest dust bunny EVER. | Approved (Brian 2026-11-28, Snack Quest Chat: "Okay with one"; the older program's after-catch joke, moved to the got-away branch, fix 34) |
| After any catch (modules) | Mops | the explain-away jokes ("Just a fuzzy mop! Very fuzzy." and the rest) | Removed after a catch (fix 34 and 36) |
| LOCKUP card, 1st, 4th... catch (holding pen) | card | Nice try, fuzzy. | NEEDS BRIAN'S YES (2026-11-30): approved only under delegation (the coordinator, 2026-11-28), not his own words |
| LOCKUP card, 2nd, 5th... (mugshot) | card | Smile for the camera! | NEEDS BRIAN'S YES (2026-11-30): approved only under delegation (the coordinator, 2026-11-28), not his own words |
| LOCKUP card, 3rd, 6th... (lost and found) | card | Lost and found. Again. | NEEDS BRIAN'S YES (2026-11-30): approved only under delegation (the coordinator, 2026-11-28), not his own words |
| Night two, the vent: after the bite | Mops | ~~The pink slip!~~ | Removed (Brian 2026-11-28: "Mops just grabs the slip with a bite and leaves") |
| The office, by the desk (optional) | button | LOOK · nameplate | Pending (fix 55) |
| The office, the HANG IN THERE poster (optional) | button | LOOK · cat poster | Pending (fix 55; LOOK · poster stays the NO FUR sign's) |

## Round 9 line review: the changes you approved (Brian 2026-11-28, Snack Quest Chat: "All as suggested")

From the read-only line review of round 9. Every line below is approved; the lines files say so with this source. A "/" marks where one bubble ends and the next begins (the words are unchanged).

| Where | Who | Was | Now |
| --- | --- | --- | --- |
| Night one, the walk back (evening) | Squatch | The floors don't mop themselves... | These floors won't mop themselves... (echoes Mops's "These floors won't mop themselves.") |
| The fight (evening) | Mops | I know what it's like to be one of a kind. | Removed from the fight (bedtime keeps it; the fight keeps "You're one of a kind. Like me.") |
| The party, P3 | Isfred | Let's give a big hello to our friends from Bleep-Bloop Robotics! | Let's give a big hello / to our friends from Bleep-Bloop Robotics! |
| The party, P3 | Isfred | Soon their helper robots will be here, to help with the heavy work. | Soon their helper robots will be here. / They'll do the heavy work. |
| The loading bay, beat 33 | A robot | Left one of the copies in the office. What do I do with the other two? | Left one of the copies in the office. / What do I do with the other two? |
| Bedtime story | Mops | You came to me in a Stars Cakes crate. You've loved Stars Cakes ever since. | You came to me in a Stars Cakes crate. / You've loved Stars Cakes ever since. |
| Day 2 morning, the PA | The wall speaker | Good morning, Stormtop! Ganitor Mops to the party hall. The new robot janitors arrive today! | Good morning, Stormtop! / Ganitor Mops to the party hall. / The new robot janitors arrive today! |
| Every LOCKUP card | Card | (who) saw him. | approved, Brian 2026-11-29, "good, but let's reduce down number of words in jail scene", his pick A: the card shows "LOCKUP" and this one line, then the picture and its saying; the where, "Security caught him.", "Holding pen" and "Holding pen. This part starts over." are removed (before: (who) saw Squatch (where). Security caught him. on two lines) |
| The party, P1 banner | Banner | ROBOTICS DELEGATION! | RESTORED 2026-11-30: stays ROBOTICS DELEGATION! (Brian's own words; the batch had changed it to ROBOT VISITORS!) |
| The party, P6 | Squatch | I gotta juke this fool. | RESTORED 2026-11-30: stays I gotta juke this fool. (Brian's own words; the batch had changed it to "I gotta dodge this guy!") |
| The party, P7 | The guard | You coming to poker night? | RESTORED 2026-11-30: stays You coming to poker night? (Brian's own words; the batch had changed it to "You coming to card night?". The card game at the snack bar is a different scene, so the two now use "poker" and "card" side by side.) |
| The party, P7 | Mops | You know I don't have opposable thumbs. | RESTORED 2026-11-30: stays You know I don't have opposable thumbs. (Brian's own words; the batch had changed it to "I can't hold the cards.") |
| The party, P7 | Mops | Sure. I'm hiding a Wookiee in here. | RESTORED 2026-11-30: stays Sure. I'm hiding a Wookiee in here. (Brian's own words; the batch had changed it to "big hairy guy") |
| The loading bay, beat 29 | Mops | Quick! The manager is coming! | Quick! Someone's coming! |
| Behind the snack counter, beat 27 | Mops | ...you know the rule, grab one snack. | RESTORED 2026-11-30: stays ...you know the rule, grab one snack. (Brian's own words; the batch had changed it to "Grab one snack. That's the rule.") REMOVED 2026-12-08 with the Day 2 snack (N9; Brian 2026-12-04: "What if we just dropped getting snack on day 2 enitrely? I think it reads dumb.") |
| The Mop-Off | A robot | WE ARE FAR MORE EFFICIENT. | WE ARE MUCH FASTER. |
| The Mop-Off | A robot | HQ ONLY COUNTS FAST. | THE BOSSES ONLY COUNT FAST. |
| The swipe Mop-Off score card | The card | THE BOSSES ONLY COUNT FAST. | Dropped from the card (Brian, 2026-12-07). Still said after GO ON. Under the score: You beat the robots! / The robots won this time. |
| The Mop-Off | A robot | HQ got the order form. | The bosses got the order form. |
| The loading bay, beat 32 | Isfred | He's part of the attraction that brings all the tourists here. | He's why the tourists come here. |
| The escape, the office | Button | LOOK · stubs | LOOK · papers |
| Pickup day, the push | Button | PUSH · pallet | PUSH · crate |
| Night two, the vent | Goal chip | Mops: take the pink slip | Mops: take the pink slip |
| Pickup day, eating the STAY IN HERE poster | Mops | Delicious. | Tastes like a rule. |
| The party, P8, "And why can't the Guardians and I be together?" | Squatch | (words only) | The same words, with his crayon drawing of the Guardians in a thought bubble over his head while he says it |

Kept as is (you agreed): "Dog Zylan", "PROCEED.", "You're gumbling! (goat mumbling)", "Paperwork.", "Ganitor", Mops's "Floating in space! It's our favorite song!" (he says it as the song comes on) and Squatch's "♪ I'm floating in space! ♪".

## Round 9, fixes after the combine (2026-11-28, branch feat/ch1-r9-all)

| Where | Who | Words | Status | Source |
| --- | --- | --- | --- | --- |
| Pickup day, the dress-up: goal chip while the big button reads PUT ON · beard | chip | Squatch: put on the beard | Removed 2026-12-08 (Brian: "no need for individual instructions on putting on boomerangs, etc. - obvious to just put on all 3"; the dress-up is now the party closet's drag and drop, with no goal line and no PUT ON button). Before: approved (Brian 2026-11-29: "yes to the 6 goal lines and pickup jacket.") | combine fix 2: the chip names the piece the button puts on next (before, it said "put on the spare jacket" while the button said PUT ON · beard) |
| Pickup day, the dress-up: goal chip while the big button reads PUT ON · boomerangs (button approved, Brian 2026-11-29: "Re 4, yes to all except make it say pink slip everywhere") | chip | Squatch: put on the boomerangs | Removed 2026-12-08 (Brian: "no need for individual instructions on putting on boomerangs, etc. - obvious to just put on all 3"; the dress-up is now the party closet's drag and drop, with no goal line and no PUT ON button). Before: chip approved (Brian 2026-11-29: "yes to the 6 goal lines and pickup jacket."); Brian 2026-11-29: "I kind of feel like the horn should be something else other than horns, but used as horns." Then: "I like the boomerangs." | combine fix 2, as above; with PUT ON · jacket the chip keeps "Squatch: put on the spare jacket" |
| Escape, the vent desk: goal chip at the papers (next to LOOK · papers) | chip | Mops: look at the papers (was "Mops: look at the stubs") | approved | Brian 2026-11-28: "Grab pink page" (answering: "buttons follow your new words: TAKE · pink slip, GRAB · pink slip, and the chip becomes Mops: look at the papers") |
| Escape, the vent desk: the pink slip's button | button | TAKE · pink slip (was "TAKE · pink slip") | approved | Brian 2026-11-28, as above |
| Escape, the bay: Mops comes out with the page in his mouth | button | GRAB · pink slip (was "GRAB · pink slip") | approved | Brian 2026-11-28, as above |
| Escape, the bay: the goal chip with GRAB · pink slip | chip | Squatch: grab the pink slip | approved (Brian 2026-11-29: "Re 4, yes to all except make it say pink slip everywhere") | combine fix 5: the chip names what the button names; the spoken story lines keep "pink slip" |
| Pickup morning, the switch to Mops after "Safe." | switch | Mops wipes the fur out of the crate. | removed | Brian 2026-11-28: "B remove" (the shed fur) and "A" (cut the wipe step too) |
| Pickup morning, the wipe's goal chip | chip | Mops: wipe the fur out of the crate | removed | as above |
| Pickup morning, the wipe's button | button | MOP · crate | removed | as above |
| Pickup morning, the switch to Mops after "Safe." | switch | Mops eats the STAY IN HERE poster. | approved (Brian 2026-11-29: "Re 4, yes to all except make it say pink slip everywhere") | combine fix 6: the switch card's reason now that the next step is the poster (the chip's own words) |
| Pickup morning, the switch back to Squatch after the poster | switch | The poster is gone. Squatch packs. (was "The crate is clean. Squatch packs.") | approved (Brian 2026-11-29: "Re 4, yes to all except make it say pink slip everywhere") | combine fix 6: with no wipe, nothing cleaned the crate |
| Pickup day, at the scanner: goal chip while the big button reads BLEAT · robot | chip | Squatch: bleat at the robot (was "Squatch: walk to the scanner") | approved, Brian 2026-11-30: "Yes" | second fixer (g): the chip names what the button does (an outside play check found the chip a step behind) |
| Pickup day, in the scanner: goal chip while the big button reads PRESS · beard | chip | Squatch: press the beard back on (was "Squatch: walk through the scanner") | approved, Brian 2026-11-30: "Yes" | second fixer (g), as above |
| Pickup day, the cargo hold: goal chip while the big button reads BITE · cake | chip | Squatch: bite the cake (was "Squatch: open this week's box") | approved, Brian 2026-11-30: "Yes" | second fixer (g), as above |
| Morning sing-along: the SKIP button, 3 s after Mops's "Floating in space!" line until his goodbye | button | SKIP · song | approved | Brian 2026-11-29: "I'm good with the button words skip song." Skip at 3 s (B), a tap goes to the goodbye; also line 20 of docs/MORNING-LINES-FOR-BRIAN.md |

## Card night Easter egg (2026-11-29, branch art/snacker-bar, not merged)

On a poke of Bob's peeking cards during the wordless poker cutaway on the night walk home (after Lou and the guard shove all in). The two approved lines are spoken: the guard first (split across two bubbles because the line is longer than the bubble word limit), then Lou. Approved Brian 2026-11-29, his exact words; speakers agreed t238u/t239u. Also in `src/modules/evening-lines.js` (`bob-royal-flush`, `bob-royal-flush-2`, `lou-trusting-a-fart`) and `src/modules/egg-lines.js` (`EGG_LINES.poker`).

| Who | Line | Where | Status |
| --- | --- | --- | --- |
| Guard | A royal flush, right after four aces? | Card-night cutaway, after Bob plays the royal flush (first speech bubble) | Approved, Brian 2026-11-29; spoken by the guard (t238u/t239u) |
| Guard | That's like getting hit by lightning while holding a winning lottery ticket. | The same egg (second speech bubble) | Approved, Brian 2026-11-29; spoken by the guard (t238u/t239u) |
| Tourist (the party's octopus, his existing tag; was Lou) | And trusting a fart and it turning out okay. | The same egg, after the guard's line | Approved, Brian 2026-11-29; the speaker changed from Lou to the party's octopus 2026-12-12 (the janitors left on their ship), words unchanged |
| Card | The guard saw him. | The hallway pen's LOCKUP card, six days later (was "A worker saw him.", Lou) | Approved, Brian 2026-12-12, Snack Quest Chat, picked "The guard saw him." |
| Guard | Thirty years, and they swapped Bob for you. | The hallway pen, right after "You can't even find your way out of a few boxes." | Approved, Brian 2026-12-12, Snack Quest Chat, picked this line |
| hint | Know when to hold 'em. | End-of-chapter Secrets list, when the cards secret was missed (from the second Chapter 1 finish) | Approved, Brian 2026-11-29, t278u/t279u, exact words |

## Chapter 1 scoreboard and secrets (2026-11-29, branch art/egg-tally), approved by Brian 2026-11-29

The board is page text (`src/modules/scoreboard.js`, `egg-lines.js`, `egg-hint-cards.js`). Four rows, each earned / possible; tap a row to open it. The names of the secrets found, shown in the opened Secrets row (`egg-lines.js` EGG_NAMES), are in the table below.

| Where | Who | Words | Status | Source |
| --- | --- | --- | --- | --- |
| Scoreboard title | hud | Chapter 1 · Stormtop | approved (unchanged) | the old tally card |
| Scoreboard row 1 | hud | Party (earned / 345) | approved, Brian 2026-11-29: "Yes to both" | Brian 2026-11-29 4:33 PM, pick B: four rows, each earned / possible; each opens to its parts |
| Scoreboard row 2 | hud | Sneaking (earned / 350) | approved, Brian 2026-11-29: "Yes to both" | same |
| Scoreboard row 3 | hud | Mop-Off (earned / 100) | approved, Brian 2026-11-29: "Yes to both" | same |
| Scoreboard row 4 | hud | Secrets n / 7 (earned / 175) | approved, Brian 2026-11-29: "Yes to both" | same; 25 for each secret found |
| Party, TALK button (group photo) | button | TALK · camera tourist | approved, Brian 2026-12-11: "Yes, photo back - trigger idea is perfect" | the old photo words (Group photo!, Say cheese!, JOIN · photo, the chip Squatch: join the group photo) are back as they were; the photo pays no stars; party sheet line 144 |
| Party, parts | hud | Stealing snacks (n / 50), Dancing (n / 250), Group photo (n / 25), Cleaning up (n / 20) | approved, Brian 2026-11-29: "Yes to both" | same |
| Party, how to get the rest | hint | Take every snack from the party bar. / Hit every spot, then dance faster. / Get everyone into the party photo. / Clean every bit of fur off the hall. | approved, Brian 2026-11-29: "Yes to both" | shown only for a part that is not full |
| Sneaking, parts | hud | Never seen at night (n / 100), Never caught! (250 / 250 or 0 / 250) | approved, Brian 2026-11-29: "Yes to both" | the old "Never caught! +250" |
| Sneaking, how to get the rest | hint | Cross every night walk without a ? / Get through without a catch for +250 | approved, Brian 2026-11-29 (the second unchanged): "Yes to both" | same |
| Never caught reason | hud | Squatch got through this whole chapter without being caught. | approved (unchanged) | earlier approval |
| Mop-Off, how to get the rest | hint | Mop more of the floor than the robots. | approved, Brian 2026-11-29: "Yes to both" | same |
| Snack Bandit | hud | Snack Bandit: took every snack at the party. (only when earned) | approved (unchanged) | party-snacks |
| Scoreboard total | hud | Chapter score ★ {n} of {max} | approved, Brian 2026-11-29: "Yes to both" | Brian 2026-11-29 4:33 PM |
| Scoreboard button | button | NEXT | approved (unchanged) | the game's NEXT |
| Secrets row, opened | hint | DOUBLE TAP TO FIND SECRETS WHILE PLAYING. (always) | approved, Brian 2026-11-29: "Yes to all", then "To find secrets while playing" | picture hints for the Secrets list |
| Secrets row, opened | hint | PLAY AGAIN FOR BIGGER HINTS. (after the first finish, while the riddles are hidden) | approved, Brian 2026-11-29: "Yes to all" | same |
| Secret picture card (crate) | hint | SCRATCHED IN | approved, Brian 2026-11-29: "Yes to all" | the big words under the place's picture |
| Secret picture card (potato) | hint | HUNGRY, HUNGRY | approved, Brian 2026-11-29: "Yes to all" | the big words under the place's picture |
| Secret picture card (kick) | hint | ALPHA | approved, Brian 2026-11-29: "Yes to all" | the big words under the place's picture |
| Secret picture card (bucket) | hint | RUB-A-DUB | approved, Brian 2026-11-29: "Yes to all" | the big words under the place's picture |
| Secret picture card (tape) | hint | ON REPEAT | approved, Brian 2026-11-29: "Yes to all" | the big words under the place's picture |
| Secret picture card (drawing) | hint | A LITTLE OFF | approved, Brian 2026-11-29: "Yes to all" | the big words under the place's picture |
| Secret picture card (poster) | hint | UNSTUCK | approved, Brian 2026-11-29: "Yes to all" | the big words under the place's picture |
| Secret picture card (cards) | hint | ALL IN (only if the cards secret exists) | approved, Brian 2026-11-29: "Yes to all" | the big words under the place's picture |
| Found-secret name (crate) | hud | Scratched in | approved, Brian 2026-11-30: "1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'" (potato and cards approved earlier) | the Secrets row, opened |
| Found-secret name (potato) | hud | Rescued potato | approved, Brian 2026-11-30: "1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'" (potato and cards approved earlier) | the Secrets row, opened |
| Found-secret name (bucket) | hud | Rub-a-dub baby | approved, Brian 2026-11-30: "1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'" (potato and cards approved earlier) | the Secrets row, opened |
| Found-secret name (kick) | hud | Sleepy head-butt | approved, Brian 2026-11-30: "1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'" (potato and cards approved earlier) | the Secrets row, opened |
| Found-secret name (tape) | hud | Baby's song | approved, Brian 2026-11-30: "1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'" (potato and cards approved earlier) | the Secrets row, opened |
| Found-secret name (drawing) | hud | A little off | approved, Brian 2026-11-30: "1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'" (potato and cards approved earlier) | the Secrets row, opened |
| Found-secret name (poster) | hud | Not hats | approved, Brian 2026-11-30: "1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'" (potato and cards approved earlier) | the Secrets row, opened |
| Found-secret name (cards) | hud | The royal flush | NEEDS BRIAN'S YES (2026-11-30): his list "1B, 2B, 3A, 4B, 5c, 6 - 'Not hats'" has no name for the cards secret; no yes found for "The royal flush" | the Secrets row, opened |
| Ranger Pip cutaway | Squatch | Hey there stranger, are you in danger? Have no fear, I'm a junior ranger! | approved, Brian 2026-11-28 ("Love 1,2,3,4", number 2) and 2026-12-08 (the line stays) | the Ranger Pip secret (`src/modules/egg-pip.js`), over the cutaway, in two bubbles by the line-split rule, words unchanged |
| Found-secret name (pip) | hud | Ranger Pip | approved, Brian 2026-12-08 on PR #210 | the Secrets row, opened |
| Secret picture card (pip) | hint | (none yet: no card shows for Pip) | NEEDS BRIAN'S WORDS (2026-12-08) | the big words under the place's picture |
| Secret riddle (pip) | hint | (none yet) | NEEDS BRIAN'S WORDS (2026-12-08) | shown under the picture from the second finish |
| Secret riddle (crate) | hint | Someone left a message where Squatch sleeps. | approved, Brian 2026-11-29 | shown under the picture only from the second time Chapter 1 is finished with that secret missing |
| Secret riddle (potato) | hint | Leave the party bar empty and see who's left. | approved, Brian 2026-11-29 | shown under the picture only from the second time Chapter 1 is finished with that secret missing |
| Secret riddle (kick) | hint | Someone snores. Someone has a beard. | approved, Brian 2026-11-29 | shown under the picture only from the second time Chapter 1 is finished with that secret missing |
| Secret riddle (bucket) | hint | Baby Squatch had a favorite bath. Mops did not. | approved, Brian 2026-11-29, "C" | shown under the picture only from the second time Chapter 1 is finished with that secret missing |
| Secret riddle (drawing) | hint | A crooked photo is hiding something. | approved, Brian 2026-11-29 | shown under the picture only from the second time Chapter 1 is finished with that secret missing |
| Secret riddle (tape) | hint | Something on a desk remembers a song. | approved, Brian 2026-11-29 | shown under the picture only from the second time Chapter 1 is finished with that secret missing |
| Secret riddle (poster) | hint | Not everything on the wall stays there. | approved, Brian 2026-11-29 | shown under the picture only from the second time Chapter 1 is finished with that secret missing |
| Secret riddle (cards) | hint | Late at night, a lucky hand wins big. | approved, Brian 2026-11-29 | shown under the picture only from the second time Chapter 1 is finished with that secret missing |

A finish counts once per playthrough; a new playthrough starts when Chapter 1 is started from its first part, or after Start over. The chapter's points (the party, sneaking, catches, the Mop-Off best) and the secrets are saved, so Continue keeps them. The old rows (Snacks, Dance, Spotless hall, The drawing, The poster, Secret finds N / 5), the one-riddle HINT list and the beard-squeeze hint are gone.

## The Continue screen (2026-11-29, branch art/egg-tally), approved by Brian 2026-11-29: "Yes to both"

"Continue" and "Start over" were approved 2026-11-28; the rest approved 2026-11-29 ("Yes to both") (`src/modules/continue-lines.js`).

| Where | Who | Words | Status | Source |
| --- | --- | --- | --- | --- |
| Continue screen, big button | button | Continue: {where} (for example "Continue: Day 2, the loading bay") | approved, Brian 2026-11-29: "Yes to both" | Brian 2026-11-29, pick A |
| Continue, where: morning | button | morning at home | approved, Brian 2026-11-29: "Yes to both" | same |
| Continue, where: party | button | the party | approved, Brian 2026-11-29: "Yes to both" | same |
| Continue, where: home | button | night at home | approved, Brian 2026-11-29: "Yes to both" | same |
| Continue, where: lunch | button | Day 2, lunch | approved, Brian 2026-11-29: "Yes to both" | same |
| Continue, where: bay | button | Day 2, the loading bay | approved, Brian 2026-11-29: "Yes to both" | same |
| Continue, where: evening | button | night in the hall | approved, Brian 2026-11-29: "Yes to both" | same |
| Continue, where: escape | button | the vent room | approved, Brian 2026-11-29: "Yes to both" | same |
| Continue, where: pickup | button | pickup day | approved, Brian 2026-11-29: "Yes to both" | same |
| Tile 1 | hud | 1 · Morning at home | approved, Brian 2026-11-29: "Yes to both" | Brian 2026-11-29, pick A |
| Tile 2 | hud | 2 · The party | approved, Brian 2026-11-29: "Yes to both" | same |
| Tile 3 | hud | 3 · Night at home | approved, Brian 2026-11-29: "Yes to both" | same |
| Tile 4 | hud | 4 · Day 2 lunch | approved, Brian 2026-11-29: "Yes to both" | same |
| Tile 5 | hud | 5 · The loading bay | approved, Brian 2026-11-29: "Yes to both" | same |
| Tile 6 | hud | 6 · Night in the hall | approved, Brian 2026-11-29: "Yes to both" | same |
| Tile 7 | hud | 7 · The vent room | approved, Brian 2026-11-29: "Yes to both" | same |
| Tile 8 | hud | 8 · Pickup day | approved, Brian 2026-11-29: "Yes to both" | same |
| Start over, tapped | hud | Start over from the beginning? | approved, Brian 2026-11-29: "Yes to both" | Brian 2026-11-29: Start over still asks before it clears |
| Start over, answers | button | Yes, start over / No, keep my place | approved, Brian 2026-11-29: "Yes to both" | same |

## Lines put back to Brian's own words, and lines that need his yes (2026-11-30, branch fix/restore-lines)

Brian, 2026-11-30: "you went back on language that was really important without checking with me ... you know I don't have opposable thumbs would be one example ... And there was a few others." The audit is in the private folder (audit-2026-11-30/line-changes.md).

| Id | Where | Words now | Status |
| --- | --- | --- | --- |
| mops-thumbs | P7, Mops | You know I don't have opposable thumbs. | Approved, Brian's own words (2026-11-24), restored 2026-11-30 |
| mops-wookiee | P7, Mops | Sure. I'm hiding a Wookiee in here. | Approved, Brian's own words (2026-11-24), restored 2026-11-30 |
| guard-poker | P7, the guard | You coming to poker night? | Approved, Brian's own words (2026-11-24), restored 2026-11-30 |
| sq-juke | P6, Squatch | I gotta juke this fool. | Approved, Brian's own words (2026-11-24, Yes to all), restored 2026-11-30 |
| banner-1 | P1, banner | ROBOTICS DELEGATION! | Approved, Brian's own words (walkthrough beat 3, kept 2026-11-07), restored 2026-11-30 |
| mops-one-snack | Beat 27, Mops | ...you know the rule, grab one snack. | REMOVED 2026-12-08 with the Day 2 snack (N9; Brian 2026-12-04: "What if we just dropped getting snack on day 2 enitrely? I think it reads dumb."); before: approved, Brian's own words (chat 2026-11-26), restored 2026-11-30 |
| EGG_NAMES.cards | Scoreboard found name | The royal flush | NEEDS BRIAN'S YES (left as is) |
| lockup-pen, lockup-mugshot, lockup-lost | LOCKUP card sayings | Nice try, fuzzy. / Smile for the camera! / Lost and found. Again. | NEEDS BRIAN'S YES (left as is) |

Five of these came back on 2026-12-08 (Brian, "1, 2, 13, 14, 16"): "Mops's emergency Stars Cakes!" (home look, the snack tin), "My baby bed! A mop bucket. Still smells like lemons." (the bucket secret, after its flashback), and, after LOOK · plaque in the Day 2 hallway, in turn, "The Great Wookie Clog. Never forget.", "It's a framed hairball. The size of a beanbag.", then "Still a framed hairball." every time after. Hypo-Alien-Genic and fur-and-hair are back elsewhere (docs/DECISIONS.md). The rest stay out.

Hall jokes removed with the old scoring (commit 29e72eb5), NOT restored, listed for Brian. They sat in the pre-replot hall scenes S2 and S6 (src/game/11-ch1-hall.js), which the Chapter 1 story (docs/CH1-STORY-WALKTHROUGH.md, Day 1 is the party) no longer includes; putting them back would also add code to src/game, which may only shrink. The words: "What's a GANITOR?" / "Goat janitor. First and only. They had to invent a word." (the badge), "Goats peak early.", "What's the difference between fur and hair?", "Why can YOUR hair be here?", "Goat hair. Hypo-Alien-Genic.", "On TV, the Wookiees got kicked out for fur. You're furry too!", "The Great Wookie Clog. Never forget.", "It's a framed hairball. The size of a beanbag.", "That's not even a good drawing.", "Still a framed hairball.", "REWARD: 1 free air filter. Rude.", "Mops's emergency Stars Cakes!", "My baby bed! A mop bucket. Still smells like lemons." Brian decides whether any of these have a new home.
