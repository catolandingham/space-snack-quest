<!-- section-index -->
**Section index.** Read this index, then only the section you need. Do not read this file whole.

| Lines | Heading |
| --- | --- |
| 27–36 | # Brian's asks that are not in the game yet |
| 37–47 | ## 1. Build next |
| 48–67 | ## 2. Needs your eyes |
| 68–71 | ## 3. Your instructions disagree |
| 72–73 | ## 4. Everything else not built |
| 74–87 | ### Morning and home |
| 88–97 | ### Party |
| 98–109 | ### Playthrough 2026-11-23 (party, for the party rebuild) |
| 110–120 | ### Playthrough 2026-11-30 (party and dress-up) |
| 121–124 | ### Party video notes and answers, 2026-11-24 (not built yet) |
| 125–129 | ### Snacks and dress-up |
| 130–138 | ### Day 2 and night |
| 139–143 | ### Escape and later chapters |
| 144–147 | ### Looks and lines |
| 148–155 | ### Sound |
| 156–159 | ### Words and rules |
| 160–172 | ### How the bots work |
| 173–180 | ### Ideas kept from closed pull requests (Brian's "10a", 2026-11-23) |
| 181–198 | ## 5. Merged, in a pull request, and being built |
| 199–209 | ## 6. Corrections to the checkers |
<!-- /section-index -->
# Brian's asks that are not in the game yet

> **The snack is now Stars Cakes** (Brian, 2026-11-26, question 86). Dated entries below keep the old name as it was said then.


This page lists everything Brian asked for that is not in the game yet, checked against main on 2026-11-23 and against an independent review the same day.
When an ask gets built, it leaves this page. Bots: read "Build next" before choosing work.
The full lists are in ~/Code/space-snack-quest-private/asks/. Source tags: G = G Bot, S = Squatchbot, K = Grok Bot, P = Nov 8 playtest.
Brian's G Bot messages 419 to 603 were written while he looked at the old "v2" build, so a few faults he named there may not exist in today's game. Those rows say so.

## 1. Build next

Brian's answers of 2026-11-23 (Snack Quest Chat) are in the rows below and win over older words.

9. **No outline unless required.** Only the thing the player must go to next gets an outline. "I don't think we should have yellow outlines in Squatch when it's not actually requiring you to do the thing." (G 567). Outline of props the game draws itself, dashed and outside: "For the bush outline, I'd still like it to be outside of the object and dashed." (G 438). The glowing circle and bouncing arrow still draw outside Chapter 1 (60-frame-draw.js:522-545): "it doesn't need an arrow!!" (S 1153).
11. **A check that catches drift.** Open PR #34 checks his rules on each pull request; a first try is closed PR #34 (rules check on every PR); nothing compares the game to DECISIONS.md. "I think we basically need to have a recurring built-in check to make sure we're not drifting." (G 433).
12. **Delete the old Chapter 1.** "we didn't get rid of the wrong ideas as we went" (G 433); "deleting bad code" (G 516). The old opening is still in 10-ch1.js and 11-ch1-hall.js.
13. **Last, if time allows: karaoke.** Brian, 2026-11-23. Karaoke with the Moon Pie song: "For karaoke, let's actually do a different song." (S 1013); "I'm good with the Moon Pie's song." (S 1019). Today it is tap-to-howl only.
14. **"Ganitor", D only.** Brian, 2026-11-26: "Ganitor is what mops is - goat janitor - that should be an ongoing reference in the game." A, B, C and E are built on branch `feat/ch1-lunch-sneak` (round C, not merged; `src/modules/ganitor.js`). Left: D) the robot janitor notice (robots can be janitors, only Mops is a Ganitor); three wordings went to Brian in the round C report, not built until he picks one.
15. **His 2026-11-30 playtest asks.** Eight asks in his words, none built: "Playthrough 2026-11-30 (party and dress-up)" in section 4 below.

## 2. Needs your eyes

- **The morning sing-along** (Brian, 2026-11-29). Built and live with round 9 (2026-11-29): the bop, SING ALONG 2 s before the first lyric, the sung line on the lyric, a 4 s close-up swaying with notes, a twirl on their spots till the chorus ends, then the goodbye. Two of your asks have no drawing in the game, so they are placeholders: the paw-and-hoof hold (they twirl apart) and open singing mouths in the close-up. The lyric times measured from the recording are 22.4, 24.55, 37.05 and 39.0 (you gave 22.8, 24.9, 37.5, 40.3); the 39.2 bleat stays and lands on the fourth line's "floating". Not yet played by a person.
- **The bedtime crate story (beat 21).** Brian 2026-11-25: the old crate story "is the bedtime story (beat 21) and gets the same sizing fix". Built on branch `feat/ch1-bedtime-story` (PR #89, draft, not merged) with the old captions (approved 2026-11-26, "keep the old crate story words") and his bedtime line (approved as written, #36); the mop bucket picture is on (his answer of 2026-11-26). His 2026-11-26 notes are built there too: Squatch asks "Tell me about when we first met?" (approved), Mops's "...Weeee-eenn-nnttt?", Joe's theme sung from his ask (#37), the Guardians picture with his approved line, the crate story's memory look (#38), the baby a furry ball in his mop bucket and two tourists peeking in before "Nothing to see here!" (video note 0:39), and falling asleep with a yawn, the tuck, Mops falling asleep beside the bed like a fainting goat (#33), the light going down and three snores. Waiting for his eyes. Open: the "?" over the tourists (suggested); the light goes down by itself as Mops settles (nobody turns it off); the new bucket is also drawn over the home room's painted bucket (his yes was said about the bedtime picture's bucket: confirm the room); the morning's beard-wringing close-up keeps its own bucket, not his new mop bucket (he approved that close-up separately): change it too?
- **The home morning (beats 22 to 24).** Built on branch `feat/ch1-day2-morning` (draft, not merged), including "Make the first gift obvious" ("that needs to be more obvious.", S 92): the rocket is the only thing outlined and glowing when he wakes. His 2026-11-26 notes are built there too: the box clearly bigger than the rocket (0:21), the first build's box view with the older notes and the crayon drawing (0:21), and his crayon Guardians in a thought bubble as he holds up the gift (0:30, the story hole; with Mops's Guardians line at bedtime). His answers of 2026-11-26 are built: the calendar optional, the box back in the closet, the note's words, MOPS on the bag, the two prompts approved. Placeholder drawings. Round D (his notes and answers of 2026-11-26) built there too: the PA wakes Mops, asleep by the bed since bedtime (#41, #33; the PA words are suggested, pick them), the note read when he picks up the rocket (0:24), bigger thought bubbles with a trail (0:11), no walking through the crate (0:18), the taller closet (0:20), walking to the bag first (0:30; the chip "Squatch: go to the bag by the door" needs your yes). Pick: the goal outline (options sheet A to E) and whether labels on the picture go (0:18, 0:20).
- **Home room objects.** "the new version of the crate in the room is off, at least in the picture you showed." (G 597). Covers crate, bed, bucket, bedtime-story look, janitor facing. Walls and furniture merged today; check.
- **The dance game.** A scrolling-arrow dance exists but you said it never worked. "The dance game, hopefully that can be done clean and simple. If not, forget it." (G 516). "the fur shows at the dance scene" (G 603) is unclear.
- **The balloon game.** "The balloon thing has just never worked when we've tried it before ... if it's all wonky and confusing, forget it." (G 516); "the balloon's just total nonsense" (K 336). Still in main (12-ch1-redesign.js:808-834).
- **Which music where** (2026-11-26, showing 6: "I don't think we should default to the vocal part of this song"; "let's find alts to very where else"). Built: his picks of 2026-11-26 in one table (`src/modules/music-picks.js`): Floating in Space (the new recording) the first time home on day one, a home rotation every other daytime visit (Carefree, then Rainbows; Morning left the rotation on 2026-11-29 and plays only from the Day 2 speaker), Joe's theme with its singing at bedtime, from Squatch's ask (bedtime branch, round D; it was Reawakening), Odyssey for the TV story, Lobby Time in the empty hall, Sneaky Snitch for sneaking, Der Kleber Sting when caught, Funky Chunk then Stormtop-Sylvania for his dance then Funky Chunk for the band, Run Amok for the octopus chase, Mops's hum at closing, Joe's opening tune on the title. The goat bleat plays on the morning song's bleat line, in Floating in Space's gaps and on the bedtime story's "...Weeee-eenn-nnttt?". The music stops when the alarm goes off and comes back only at the next place (Brian 2026-11-26, notes on the lunch video: "when alarm goes off, I presume music should stop").
- **The guards' flashlights** (2026-11-26, showing 6: "should they always come with flashlights on?"). In the hall the guards carry none (plain sight cones while they are in the hall); at home the guard's beam is on from the doorway until Mops sends him off. On only while searching, off walking in and out? Not changed until he says.
- **Hallway and corners.** "Adding The Airlock Button Here For No Reason Doesn't Really Make Sense" (P L198). "The Alarm Can Not Be In The Bush Here" (P L163). The hall asks about the speaker and FUR alarm on one wall and the window wrap (S 457, 463, 466) are checked against the locked hall picture, which has the speaker and alarm on the back wall and no wrap.
- **Sizes and looks of people.** Room-door sizing is built, cutscene sizes unchecked. "please go ahead with sizing people by each room's door, even tho it risks running out" (S 1163). "It could just be is Fred." (S 982). "I hate the arms on the green guys - just make them normal" (K 314).
- **Room changes and camera.** "it kind of jumps to him dropping into the middle of the next scene versus like a smooth walk" (S 195); "the camera being in off placement and so so so many of those things" (K 328). Characters jumping: "All Of A Sudden You're Hidden Like We Need An Actual Transition Here" (P L90) means show how he got hidden.
- **Extra lit-up things.** "the purple extra thing on the bed", "the extra thing next to the planter" (K 328); "The thoughts aren't above the bush. The bar is lit up for no reason." (K 332); "there's multiple lit up yellow things on the screen" (K 336). Not checked by eye.
- **Smaller drawings.** "Highlights The Square In The Middle Of The Room Doesn't Make Sense" (P L73). "balloon is underneath the speaker." (S 968). "I don't know about the font" (S 580). "I do like option one on the shirt when we go with it" (S 497).
- **Night and escape.** Step restart merged today; "maybe it's that it restarts the last scene" (S 1224). Robots: "maybe it needs to be a cut scene that the robots roll out of storage and he runs back there." (S 1065). "Just remember to have action button lead to him squatting" (S 693). "It should be the same mechanism." (S 383).
- **Story clarity.** "We need to make sure we really clean up story to be as understandable as a kids book" (S 294); "Feels like there's a lot of dialogues to get through right at the beginning of the game" (S 175).
- **Unclear messages.** "Illustrations. it's really about the illustrations for the, the shelves." (G 543); "have you hidden Easter eggs like previously discussed" (S 118).
- **The red line.** "some visual to remind him not to go past there, like a, a red line on the wall or something" (S 347) was about the bedroom vent, which G 313 says the docs now drop. Confirm it is moot.

## 3. Your instructions disagree

- **May bots merge while you are away?** "Nothing merges without my yes in the pull request." (S 227) against "merge without checking with me" (S 1286), and in the newest thread "I want you to just make decisions and update the live game without me having to verify anything further" (G 516) and "no need to ask for permission, i'm walking away" (G 365). Two waivers or a standing rule; confirm.

## 4. Everything else not built

### Morning and home
- Thought bubbles for animals. "Thought bubble is fine just was pointing out it was not in the version you showed" (S 593).
- Mops goat body and tail. "Full beard to floor, remember!! And more goat body" (S 522). He is called "Janitor, goat janitor is what mops is called." (G 565); humor "where do we have humor about him being the planet's first goat / janitor - aka ganitor? Need to add that in." (S 218). Old unused scenes hold some of these words.
- Things to touch on the walk to the room. "maybe look around, maybe there's another thing or two he can interact with on the way." (S 405).
- Bedtime story flashback: Mops at his desk, Guardians, big furry Sasquatches. "I agree with A, that works really well." (S 429).
- Sasquatch family visits and is sent back. "We Should Show Sasquatch Family Coming To Visit" (P L120).
- Pretend to sleep, wait for the janitor. "You Would Just Pretend To Go To Sleep And Then Wait For The Ganitor To Actually Fall Asleep" (P L168).
- Package inspection announcement. "due to suspicious activity, we will be inspecting every package" (S 408).
- The slip is the confirmation and mail-back form. "this is the confirmation form and also what you mail back to us if you want to order any more." (S 405).
- UPS-replacing-Amazon joke. "Maybe there's kind of a funny nod, like UPS replacing Amazon" (S 408).
- Reason Mops dismisses Mars, made obvious. "there's a reason why he thinks it's a waste of time to go to Mars." (S 1058).
- Order signed in triplicate. "I like Paul signs the order, but it's in triplicate" (S 380).
- Moon Pies delivered for a reason. "Actually make sure the moonpies get delivered and maybe there's a reason why ?" (K 156).

### Party
- Hall: speaker and FUR alarm placement, window wrap, fur-alarm zoom. "let's have the viewing portal wrap from the far left wall all the way up behind the wall where the fur alarm and the speaker are" (S 457); "let's just make sure at some point we do a zoom in on the fur alarm." (S 466). Check against the locked hall picture.
- More people. The bartender (draft PR #85) and the Croc Boys are in; more guests wait until Brian sees this cast. "don't we need more people around than just one, two, three, four Five, six" (S 954).
- Random conversations to join. "there should be random conversations he could join and be part of" (S 361).
- Guests' eyes pop after the spill. "why are there eyeballs if they can't see us?" (S 65).
- An alarm on the wall of every room. "There Should Be An Alarm In Every Room Too" (P L107).
- Trip on the bucket; janitor turns around. "Should he Trip on the Bucket Sure Yeah" (P L41).
- A photo drawing kept as a memory. A bonus for the party photo exists; the keepsake drawing does not. "you get bonus points if you stop and take it with you as a memory." (S 853).
- Manager's office look. "Think about hallway and entrance to managers office and how it should look inside (door type and placement), then think about how an office would actually look and what fun quirks can be added" (S 1120).

### Playthrough 2026-11-23 (party, for the party rebuild)
Brian played the live game on his iPhone on 2026-11-23. His party comments, in his words, in the order he said them. These are for the party rebuild, not for the morning fixes. Two of them are built in the morning-fixes PR and left off this list: the faces at the top right ("that's supposed to tell me who I'm playing") show only where a switch is possible (19a), and "The yellow flashing light on the bottom right doesn't make sense" (the bobbing arrow on story waits) is gone; NEXT is the only cue (18a).
- The banner and the camera: "The 'coming soon' is not on the actual sign. The camera's pointing in the wrong direction."
- Guest sizes (unclear on the recording; best reading, the guests are different sizes in a way that looks wrong): "The creatures are kind of various sizes, the way that doesn't make sense."
- One sign: "It's not clear that's an actual sign. I think we could just have 'Robotics Delegation, coming soon' on the same sign, if we want."
- Sideways: "Notice how when I've got it landscape, that label is behind Chapter One. But this is fine."
- Placement, at the host on the stage: "And then what's this random thing here? And then that's like a truncated, oddly shaped thing. Got to think about placement of everyone."
- "Why are there no eyeballs on this?"
- The host's welcome speech: "Just think about the order of this too. And then, again, coming from the exact wrong place. Now the eyeballs. And then just magically back in there. I shouldn't have to talk you through this. They should make sense. This is just random now."
- The disguise screen: "Come on. You should be able to audit all these things, like what is this?"
- Brian in Snack Quest Chat, 2026-11-23: "line of sights are cut off": the drawn sight cones are cut short.

### Playthrough 2026-11-30 (party and dress-up)
Brian's playtest of 2026-11-30, in his words. None of these is built.
- The janitor's surprise at the fur. "If the janitor went into the room and security was in there during the party, it seems that he probably knew Mops had snuck out. So then it's confusing that he's so surprised when he finds fur when he's cleaning up later."
- The beard squeeze at the bucket in the clean-up. "when he squeezes his beard into the bucket after starting to clean the party the first time, it just takes a little too long to do so. Maybe we can shorten that."
- What to do after the photo and the food. "it's unclear after you take your picture and get the food from the bar, what else are you supposed to do at the party?"
- Running from the octopus guy. "The way you're supposed to run from the octopus guy still doesn't read cleanly, so we need to come up with a different test for that."
- The conga line. "The conga line doesn't make sense."
- Getting dressed again at home after losing clothes. "if you lose some clothes in the party, and then you hide underneath the bed, then when Squatch and security leaves, then you're forced back out to the party if you want to keep going. And if you lost clothes, you immediately get caught. So you need to be able to stay in the room and go to the closet and put on more clothes if you lost some out there."
- Dress-up (his asks of 2026-11-30): the bow tie bow-tie sized at the neck; the mustache over the lips; add pants or shorts; a dress, and pants with boots; disguised enough without the shirt. He added at the playtest: "did you ever take my instructions on what to do about getting dressed and how we need to be able to get dressed without the shirt, and the mustache needs to actually go on the lips ... It feels like you just ignored all of that."
- "HIDE · bush" any time, not only when lit (2026-11-30).

### Party video notes and answers, 2026-11-24 (not built yet)
Brian watched the party video and answered every question the same evening (his clicks and words; the builder's copy is the private ANSWERS file of 2026-11-24). Built already and left off this list: the dance drawn once, the small camera flash, no walk ring on an outlined place, the hallway bounce and its line, the guard's flashlight beam and searching look, no yellow cones in a whole disguise. Still to build, in his words:
- Day 2 and the snack bar (for the Day 2 build, not the party PR): "Next day, if he stole all the snacks, then they can go to the bar and [someone] could say that's strange. I've never seen the snack bar empty before, but if he didn't steal all the snacks then there's a chance to get one the next day". Who says the line is still to ask. The party saves it: `window.SSQ.beat("ch1-party").snackRecord()` gives { all, left, bag, toppled }.

### Snacks and dress-up
- A hint on/off option and a Settings button. "Maybe we have like a Hints on Hints off Option" (P L21); "Maybe We just have like a Settings button Or something" (P L23).
- Explain each part of the screen at the start. "ways to kind of interact with each part of the screen right out of the gate" (S 30).
- Ball-hide in every room. "I like the idea he can do it to hide when he wants" (S 705).

### Day 2 and night
- Janitor gets sucked out when robots land. "Is there a way where, like, the janitor can get sucked out when the robots land or something?" (S 223).
- Squatch sneaks to the grate, music distracts robots. "we should have squatch sneak over to grate after distracting robots with music" (S 596).
- Foreshadow rolling into a ball. "Foreshadowing The Fact That You Can Roll Up Into A Ball" (P L182).
- Ship cutscene, security cameras. "We got a call from The From Stormtop Uh Security cameras" (P L222).
- Hurtful line, then "I didn't mean that". "He Should Say Something More Like Um I Wish You Would Have Left Me In That Crate Or Something" (P L176).
- Loading-bay banishment shown, and the office rule issued. "It Should Actually Show Them Getting On The Ship At The Loading Bay" (P L50); "Then Show Him In Like The Office Issuing A New Rule On The Computer" (P L53).
- Lobby crowd obvious. "I kind of think it should be obvious that they're coming in, it needs to be a change" (S 33).

### Escape and later chapters
- Zip's riddle changes every game. "Riddle should change every game though" (S 274).
- Dirty dish put away, Gloop upset. "maybe for 5 you can out the dish away dirty and gloop gets upset" (S 266).
- Cut or fix a confusing line in Chapter 2. "Troopers are the greater danger I don't know what that means" (P L220).

### Looks and lines
- Squatch also says hi. "I do like the idea of Squatch also saying hi, that would be fine." (S 20).
- Squatch refers to the TV. "I saw on TV about when the Wookiees got kicked out." (S 96). Old unused scenes hold the words.

### Sound
- Snoring in the crate flashback. "By the Way We Should Have Snoring Noises Here" (P L119).
- Music during the dance. "it's not making any noise music when it's happening" (K 341).
- More music and laughing. "We need way more music And sounds throughout" (P L24). The morning and home alone have their sounds (branch feat/morning-sound, Brian 34A); the party, Day 2 and the night do not yet, and there is no laughing.
- Robot janitor always bleeping. "the robot janitor should always be making cool robot noises I think." (S 195).
- Short stings on heart moments (the warm theme, sneak and travel tunes already play). "the music I uploaded is really the, the warm theme for the heart moments." (S 359).
- Hendersons theme or podcast clips. "there was a Sasquatch theme from Harry and the Henderson." (S 347).

### Words and rules
- Lines go in a lines file first, with a test. "Any new on-screen words go in a lines file for me first." (S 232).
- No tuning change without a yes beyond the 36 pinned numbers. "No difficulty, timer, price or range changes without my yes." (S 232).

### How the bots work
- Early versions set the look, later versions give ideas. "Some of our concepts improved as we went later on. It's just that I think the execution got really messy" (G 586).
- One list of the plan, checked against the game. "Just remember to check that you're not drifting off the plan we have in GitHub, the decided beats research." (G 579).
- Questions one at a time with context. "Give them to me one at a time with context" (S 1366).
- Watch my recordings first. "See if you can view some older cideos to get a sense of gameplay" (G 526).
- Check what a person would expect. "what would a human expect to see here? Is there something confusing?" (G 262).
- Use the robots to find issues. "let's maximize the robots as much as possible to find out all the issues" (G 338).
- Rules must be followed, not just written. "I think all of them should be the actual rules as opposed to violating really" (G 297).
- Change as little as possible. "think about how to do so with reusing current scenes and minimizing code rebuilds." (S 380).
- Show a cartoon, not a script. "If you build it as a cartoon then I would!" (S 555).
- Audit each mini-game alone. "Really think having sn agent just sudit each mini game or interaction like the bar or dancing or balloon on their own in isolation" (S 1091).
- A separate reviewer agent, proven. "I think you might need like a new agent to look at this maybe." (S 729).

### Ideas kept from closed pull requests (Brian's "10a", 2026-11-23)

Each of these is checked against main first; guests and cones were rebuilt in #75.

- From closed PR #35 (Mops's heart cone, decisions R98 and R104). Check against main first; guests and cones were rebuilt in #75. Mops gets a warm cone and pops hearts when Squatch is in it, while everyone else shows "!". Bigger and brighter (R104). Hearts act just like the "!" marks. Brian: "eyesight lights up way sooner than it should." Rebuild it on the cones in `src/modules/party-watch.js`.
- From closed PR #60 (playtest 15 fixes). Check against main first; guests and cones were rebuilt in #75. The pink and yellow slips stay in the hangar bin so they do not cover Squatch after BEEP BEEP. Party guests step and lean with their arms on their bodies (the robot dance in pairs is in draft PR #85; milling waits for half two). The guard in blue, the teal guest off the vent and the who-and-where lockup card are in draft PR #85.
- From closed PR #33 (party notes). No "Oops. Fur in the vent." line in the bedroom. The plant outline, the low eyes, the readable banner and the Croc Boys' line from the stage are in draft PR #85. Its music swap is not wanted (Brian's newer asks are the Floating in Space recording and Joe's theme).

## 5. Merged, in a pull request, and being built

Merged today on main: one sound button, off by default (PR #77); squatch.onrender.com shows the game (PR #76); walls and furniture, step restart, outlines, lunch alarm, goal words after 20 s, plant eyes (PRs #68 to #73).
Merged 2026-11-23: cones on everyone and the six approved guests (#75), controls always shown (#79), the hall v2 and home v6 pictures (this change).

Merged 2026-11-23: home alone after Mops leaves (#84, morning plan PR 3): the homework goal and cutaway, OPEN · closet with the G box, FLOP · bed, the calendar already bitten (13A to 16A).

Not merged yet:
- The lunch sneak, beats 25 to 27 (draft PR #91, branch feat/ch1-lunch-sneak, stacked on feat/ch1-day2-morning): the sneak past the guests to the hallway, GIVE · lunch, Mops eats a hay sandwich and the bag, one snack behind the counter. Brian's answers of 2026-11-26 are built there (round C: the one-snack line, ROLL · ball, the counter close-up, the bigger MOPS bag, Ganitor A, B, C and E; round D: only the hallway lit up, two wandering guests, the walk-through doorway, crate eyes at the seam, Mops mopping with his beard by his bucket, a slow look and hearts, the duck as the ball). Its questions for Brian are in docs/MASTER-BACKLOG.md.
- The party night (draft PR #87, branch feat/party-half-two): Brian's showing-5 decisions of 2026-11-25 and his showing-6 notes of 2026-11-26 are built (sight sees his whole body, no hiss under the crowd, no singing away from bedtime, his Croc Boys song, the photo right after the dance, guards round the furniture); his showing-7 notes 12 to 18 of 2026-11-26 are built (voices under bubbles, thought trails, the slower band start with the mic and the close-up, notes from the band, notes under his door, the flyer's size, the shirt for a disguise); his answers of 2026-11-26 are built too (the flyer on the bed, the band order, the chase music, the photo rule, the dance speed words, closing time, the Credits screen and the rest: DECISIONS "Brian's answers of 2026-11-26").
- The quiet room's mopping (the same branch, draft PR #88), Brian after its video, 2026-11-24: "It's hard to tell the difference between the whistle and the squeaking. Can we make the snore and whistle a bit more prominent? ... see the janitor walking around, mopping the floor with his beard ... the water on the floor kind of following ... And then walking back to the bucket to squeeze it out." Built: Mops's loop before the first tap, a louder snore, swish-only strokes while Squatch sleeps (`src/modules/mop-loop.js`). Waiting for his ears and eyes.
- The morning's sound (branch feat/morning-sound, draft), Brian's answers of 2026-11-24: 34A (every MY PICK on the sound board, in the morning and home alone), 31a (the beard squirts when tapped; "Hey, stop that!"), 30a (a cutaway with no words and nothing to tap plays by itself), the music and effects levels and Brian's recording turned up 10 dB. The morning fixes (18a to 21a) merged on 2026-11-24 as PR #86.
- The tap-path change.
- Mops's heart cone in Chapter 1 (PR #35, open since Nov 13) and the rules check on pull requests (PR #34).


Settled 2026-11-23 in Snack Quest Chat: unattended work stops at 75% of weekly credit ("let's keep it to 75% for now").

## 6. Corrections to the checkers

- Bartender: a figure is drawn behind the bar (12-ch1-redesign.js:1342); the row is "more people", partly built.
- Banner: both checkers were right; moved to section 2 as a placement question, newest words win.
- "Mops carries no mop": already true in Chapter 1; narrowed to later chapters.
- Removed as wrong or moot: "Fart sounds" (a child asks, the adult says no, which matches decision A5); "Text runs over on the Sir Mopsalot award" (no award text exists); "Adopt the studio template fully" and "Bring over old games drawings" (said while starting v2); "The start of the game" (G 114, replaced by the specific morning rows).
- Status fixes: Wookiee TV panel is a question, not missing; warm theme and sneak and travel tunes exist, only stings missing; alarm runs and a photo bonus exist at the party, so those rows are partly built.
- Moved: the "red line" row (bedroom vent, maybe moot); the three hall rows (to Party); the prop-outline row (to the outline row); "Real transitions" reworded to show how he got hidden; karaoke is no longer "floating in space".
- The banner "move or remove" pair and the sing-button row were reworded; the playtest line numbers point at the first of two lines.
- Statuses re-run with grep and found right: no riddle, vania, laugh, growl, thought bubble, settings, tether, "Mom's" or "suspicious" in src.
