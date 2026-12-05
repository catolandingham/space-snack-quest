# Brian's Squatchbot asks, checked against the game

This is a report only. It does not change how the game plays. Do not merge it until Brian says yes in the pull request.

Checked against main commit `b754cfda70fcb3c2e58de650fb0c8206eec18528` (30 Nov 2026, 9:56 PM Pacific, "Merge pull request #144"). That is the newest main. A note in a doc that says "done" was not treated as done. The code under `src/` was.

**27 Nov 2026 had no messages in this thread.** The saved messages run from Saturday 28 Nov, 11:48 AM Pacific, through Monday 30 Nov, 10:18 PM Pacific. 107 messages. Some are job notes from the coordinator, not Brian talking. Those are listed at the end as jobs. A design line is included only when the message quotes what he wanted, or when the words are his.

The game was opened on this computer at phone size (390 by 844), from that same main, with `SSQ_PORT_OFFSET=2950` (page on port 11716). Beat links do not work on the live site, so the pictures are from the local copy of this commit, not from squatch.onrender.com. Each picture is one moment, not a play-through.

## Counts

| Mark | How many |
| --- | --- |
| NOT BUILT | 1 |
| PARTLY BUILT | 4 |
| CHANGED LATER | 6 |
| BUILT | 7 |

Two things he said could not be checked, because he never named them. They are under "Not a clear ask" after the built list.

---

## NOT BUILT

### 1. Grab snacks only at the pile, and let the group photo wait

**Small or medium?** Medium.

**When:** Sunday 29 Nov 2026, 3:25 PM Pacific, and again at 3:29 PM.

**His words:** "He also seems to be standing in the cone for a really long time without being caught, and in order to grab a snacks, he should have to walk to the end of the bar where the snacks actually are."

Then: "Fix the snack spot and photo timing, leave the costume rule."

**What the game does:** The snack pile sits at the front end of the bar. I looked at the party hall and the pile is there, on the right.

The grab does not require that spot. The button is offered at a standing circle in the middle of the bar (`src/modules/party-hall.js` line 184, `src/modules/party-free.js` around line 548). You can grab without walking to the pile.

When the first song ends during a snack close-up, the game shuts the close-up and starts the group photo (`src/modules/party-free.js` line 357). The photo does not wait.

The fix for both is written, and it is not in the game. It is draft pull request **#122**, branch `fix/party-snack-grab`, still open. See the jobs list.

**The cone:** the party code waits 0.8 seconds in a cone, then the alarm (`src/modules/party-watch.js` line 33). I did not stand in a cone, so I did not see whether that still feels too long.

**The costume rule:** he said leave it. This thread never says what that rule is. The next day a different note hid every cone while the full party costume is on (`docs/DECISIONS.md`, "No cones in a whole disguise", 30 Nov). If that is the rule he meant to leave alone, it was changed the next day. If he meant something else, this check cannot tell.

**Looked at:** the party hall still, `party-hall.png`. I did not press grab, and I did not wait out a cone.

![Party hall, snack pile at the right end of the bar](asks-squatchbot/party-hall.png)

---

## PARTLY BUILT

### 2. The beard scene in the vent room

**Size:** Large.

**When:** Sunday 29 Nov 2026, 4:07 PM, 4:20 PM, and 4:21 PM Pacific.

**His words (4:07 PM):** "it should always look like a beard, and then I don't actually see Mop's cutting off his beard for Squatch, and the order kind of seems off, like the fact that take it, you need it more is like the dramatic term, but it said before he cuts off the beard."

**His yes (4:20 PM):** "Yes, do all three: bubbles off his face, real-looking beard, show the cut with 'Take it, you need it more' last."

**Then (4:21 PM):** "Yeah, I think we should do a close end, and then we actually click the scissors to cut across the beard as the janitor. And then let's move the tape recorder to the desk, and it's kind of now an Easter egg where you have to click on it in order to hear the baby noise. ... and then when you're putting on the clothes, Right now, it doesn't actually put the things on in order. And also, it feels a little bit weird where it's like the toy bucket and then hops to the other bucket. It doesn't actually show you picking up things."

At 6:00 PM the same day he stopped this work and handed it to the other chat. The other chat did not put this version into the game. Main still plays the older snip.

**What is in the game, and I looked at it:**

- Mops strokes the long beard. Then, after a snip, he says "Take it. You need it more." The bubble in that picture sits over him and does not cover his face. The piece in his hands is a fluffy beard, not a white triangle. His chin beard is shorter. (`src/modules/pickup.js` lines 895 to 917, `src/modules/pickup-lines.js` the "Take it" line.)

**What is missing:**

- There is no close-up where you tap scissors and cut across the beard. He turns his back, there is a snip sound, and he turns around already holding the piece (`src/modules/pickup.js` lines 895 to 913). An older note had asked for no close-up (`docs/DECISIONS.md`, round 9 group B, 28 Nov, the other chat). His 29 Nov ask replaced that, and the game still does the old way.
- The toy tape recorder is still on the TOYS box, not on his desk (`src/modules/pickup-place.js` around line 245, `src/modules/pickup.js` line 1532). The secrets hint says "Something on a desk remembers a song" (`src/modules/egg-lines.js` line 57), which does not match the box.
- The clothes are two button presses (horns at the toy box, jacket at the caddy), then a dress-up where a piece can sit on the wrong body spot. The game does not walk him to each piece and show it in his hand, one at a time (`src/modules/pickup.js` lines 937 to 997).

**Two things he asked to confirm, and the code does them:** the baby singing starts when you press play on the tape recorder (`src/modules/pickup.js` lines 953 to 960). The Infinite Nerf picture opens only if you pick it up (`src/modules/pickup.js` lines 967 to 974). I did not press either one.

**Looked at:** the stroke, and the "Take it" line. I did not play the dress-up or the tape.

![Mops stroking the long beard. No scissors.](asks-squatchbot/beard-stroke.png)

![After the snip: "Take it. You need it more." The beard in his hands is fluffy.](asks-squatchbot/beard-take-it.png)

### 3. The Mop-Off still plays the old floor wipe

**Size:** Large.

**When:** Sunday 29 Nov 2026, 3:47 PM Pacific.

**His words:** "Man, I really hate the mop off. It's super odd to me. It reads like carpet, and then somehow that erases over the things that are on the left-hand side. I just dislike everything about it. How can we reimagine it?"

At 6:00 PM he stopped this bot's redo and said the other chat would build it.

**What a player gets:** the old contest. A zoomed dirty floor, robots on the left, the goat on the right, a 45 second clock (`src/modules/mopoff-game.js`, and `src/modules/escape.js` line 347 uses that game). I looked at the opening. It still reads as a dirty carpet, and the left half is the robot side, which is the side he said gets erased over. I did not play a wipe, so I did not watch the erase itself.

**What is in the code but not on the website:** a newer swipe-to-clean game (`src/modules/mopoff2.js`). It turns on only with `?mopoff=2` on a local page. The live site never uses it. The file says the old game stays the one players get until Brian says yes (`src/modules/mopoff2.js` lines 5 to 6).

**Looked at:** the opening of the old contest, `mopoff.png`.

![The cleaning game a player gets: dirty floor, robots on the left, goat on the right.](asks-squatchbot/mopoff.png)

### 4. The potato picture is his, and the close-up plays by itself. She does not set it down.

**Size:** Small.

**When:** Sunday 29 Nov 2026. 4:22 PM he said it does not read as a potato. 4:22 PM he first said yes to a lumpy potato with sprouts. 4:54 PM "Yes, make it closer to one I shared." 5:00 PM "Potato still isn't good. Any reason we can't just use the drawing is shared?" 5:01 PM "Let's just flatten it a bit." 5:02 PM "Yes, put the flattened potato in for the close-up and bar." 6:03 PM "Need the closeup of the potato when bartender puts it on bar, with thought bubble. Otherwise, great. And closeup should happen without having to click on potato."

**What is in the game:** his flattened potato picture is used both on the bar and in the close-up (`src/modules/egg-potato-art.js` lines 15 to 16). Squatch thinks "Hello, me!" (`src/modules/egg-lines.js` line 18). Once she has put it on the bar, the close-up plays on its own. You do not tap the potato (`src/modules/egg-potato.js` lines 17 to 19). You do still tap the bar to start the "Got any snacks?" talk, which matches "without having to click on potato", not "without tapping anything".

**What is missing:** she has no motion of setting it down. The potato jumps from her hand onto the counter in one cut (`src/modules/egg-potato.js` lines 14 to 16). The file says that was left for him to decide.

The lumpy-with-sprouts look was his earlier yes the same hour. He replaced it himself with the flattened drawing. The game uses the drawing.

**Looked at:** his picture file only. I did not open the close-up in the game. **Only read in code.**

### 5. The robot duck sits above the words, not under them

**Size:** Small.

**When:** Sunday 29 Nov 2026, 5:06 PM Pacific.

**His words:** "Yes, make the robot duck bigger and put it under the words."

Earlier the same hour: "Maybe robot duck can be more of s thought bubble? Or cutaway?" And at 3:37 PM he had asked for a tap on the hidden ball, a thought that says "robot duck", and a little waddling robot duck.

**What the game does:** there is a thought cloud, a waddling robot duck, and the words "Robot duck?" The words are drawn under the duck, so the duck is above the words (`src/modules/office-robot-art.js` lines 205 to 218). That is the opposite of "put it under the words".

The tap on the ball is gone. A later decision says the picture zooms in by itself about a second after Mops says "Robot! Duck!" (`docs/DECISIONS.md`, the office robot section, round 2, 29 Nov: "The tap on the ball is gone"). The code does that (`src/modules/escape.js` lines 1101 to 1108). That sentence is in the decision file. It is not in this thread's saved messages, so it may have been said in the other chat. This thread's last word on the office was that pull request #120 was replaced by a rebuild from his spec (29 Nov, 6:00 PM).

**Looked at:** the office after that zoom is skipped by the debug link. I saw the ball and the cone (picture under BUILT). I did **not** see the duck zoom. **Only read** the duck.

---

## CHANGED LATER

### 6. Redraw the Employee of the Month photos

**When:** Saturday 28 Nov 2026, 11:52 AM and 2:38 PM Pacific. He asked to keep every gag and change only Mops to the game's goat, with the beard a little longer in each newer photo, and to make Squatch match the game in every photo, especially photo 11 (the moon bike). Photo 04 was a copy of photo 03 and should be its own gag, the crooked photo with a banana taped to the horns.

**He stopped it the same day, 2:59 PM:** "Please stop the photo redraw: Grok Bot is already redoing those same photos, so we'd have two sets."

**Later the same day, the other chat** (`docs/DECISIONS.md`, "the beard-longer photo wall dropped", and "Employee of the Month photos and the alien workers come back"): drop the beard-grows-each-photo idea. Keep 14 of Grok's photos (01 to 09 and 14 to 18). Do not use photos 10, 11, 12, and 13. Do not redraw them.

**What is in the game now:** those 14 files, in that order (`src/modules/eotm-photos.js` lines 10 to 15). Photo 03 and photo 04 are different files (they are not the same picture twice). Photo 04 in the files is a goat in soap bubbles, not the banana-on-the-horns photo. Photo 11 is not on the wall, so the moon-bike Squatch is not in the gallery.

**Looked at:** the photo wall as one grid in the hallway (`photo-wall.png`), and the photo 04 file on its own. I did not open each photo inside the gallery.

![The photo wall in the hallway, as one grid.](asks-squatchbot/photo-wall.png)

### 7. The Continue screen was redesigned the next day

**When:** Saturday 28 Nov 2026, 3:52 PM to 4:26 PM Pacific. He had approved "Continue", "Start over", and a scene list (option 3). The job then said: big tiles, about four across, a number only on each tile, no new words, the saved part's picture on the Continue button, only parts already played, and each tile the room where most of that part happens (home, party hall, home, hall, loading bay by day, the photo hallway, the vent room, the pickup loading bay), the whole locked room, not a crop.

**Changed 29 Nov** (`docs/DECISIONS.md`, "The Continue screen, pick A"): tiles two across, each named ("1 · Morning at home" and so on), the big button names where you pick up ("Continue: the party"), and the pictures are stills from the game with Squatch and Mops in them. He had asked "Is this really how the continue screen looks now?" and picked A.

**What I looked at:** after the game had saved "the party", Chapter 1 opened this screen. Two tiles, with words, a small picture on the Continue button, and Start over. The joystick was hidden, which is the menu rule from that same decision. The eight-room list is still the list of parts (`src/modules/continue-parts.js` lines 8 to 16). What changed is the look: two across, names, and pictures that include the characters.

![Continue, after the party has been reached. Two named tiles.](asks-squatchbot/continue.png)

### 8. The midnight snacker is a card game at the bar, not a vending machine

**When:** Saturday 28 Nov 2026, 6:26 PM Pacific. "On the first one, is that supposed to be a vending machine? If so, we shouldn't put it near the vent. I guess maybe between the speaker and the fur alarm?"

**His placement, 7:16 PM:** "Snacker on the Day 2 night's main hall walk home."

**Changed later** (`docs/DECISIONS.md`, "The midnight snacker stands at the bar counter; no vending machine", 29 Nov): no vending machine. They play cards at the bar the hall already has.

**What the game does:** on that walk home (the step called backhall), three players sit at the snack counter. A thunk is the warning, then each cone sweeps (`src/modules/snacker.js` lines 1 to 24 and 40 to 50). There is no vending machine in that scene.

**Only read in code.** The debug link does not open that step by itself, and I did not walk the night home.

### 9. The peeking robot was replaced by the boxed-in robot and the janitor

**When:** Sunday 29 Nov 2026. At 3:22 PM he said the robot peeking from behind crates did not read, and "They're like the stuck in the crates option ... bumping into them and going in a circle. That reads funny." At 4:25 PM: "It doesn't quite read as a pen yet" and he wanted the bottom right corner, crates, turning in circles, the cone seeing over the boxes. At 4:26 PM he said yes to that pen. At 4:26 PM he floated a line, "you can't even find your way out of three boxes in the hallway. I don't know, maybe that's not needed." At 4:28 PM he liked the idea of a janitor on the way back, after the robot is cornered, and Squatch rolling into a ball. At 4:29 PM: "Yes, add the teasing janitor on the way back, with the line, and Squatch rolls into a ball to get past."

At 5:55 PM: "you made a lot of mistakes." At 5:59 PM he stopped the old branch and said the other chat would rebuild it from his decision.

**What the game does now:** on the escape night's hallway, a robot is boxed into the bottom right by the wall and two crates. He bumps, turns, and his cone reaches over the crates (`src/modules/hallway-pen.js` lines 1 to 16 and 27 to 60). On the way back, a janitor stands there. The line in the game is "You can't even find your way out of a few boxes." (`src/modules/escape-lines.js` line 151). His spoken sample said "three boxes". The saved message does not include the exact words of the option he called "B", so "a few boxes" may be that option, or it may have been smoothed later. Squatch uses ROLL · ball to get past, and a ball is not seen (`src/modules/hallway-pen.js` lines 11 to 14).

**Only read in code.** I opened the walk that should enter that hallway and never got out of the loading bay, so I did not see the pen.

### 10. The POOP scratch was made small, and it is not there on the first morning

**When:** Sunday 29 Nov 2026, 3:33 PM and 3:38 PM Pacific.

**His words:** "show me the scratch word myself, and then we need to zoom in on it if we click on it, and Mops needs to look at it closely ... if you scratch it, then he needs to do the eyebrow raise, and then in the cutaway, that's when Squatch says, I don't know, maybe the guardians did it."

**His yes:** "Yes, build the POOP egg: bigger letters, zoom in, Mops eyebrow raise, then the Guardians line."

**Changed 30 Nov** (`docs/DECISIONS.md`, "The crate's POOP looks scratched in"): "it's way too big versus what I had approved in grok" and it "shouldn't be there" on morning one. He approved a small lower-left scratch.

**What the game does:** a double tap zooms in, Mops raises an eyebrow, then Squatch says "I don't know... maybe the Guardians did it!" (`src/modules/egg-crate.js` lines 1 to 5 and 65 to 75, `src/modules/egg-lines.js` line 17). The word is small, 20 by 9 pixels, scratched into the wood (`src/modules/egg-crate-art.js` lines 16 to 17). It is not drawn on the first morning (`src/modules/egg-crate.js` lines 29 to 35).

**Looked at:** Day 2 at home. I did not see a big POOP on the crate. I did not double-tap it, so I did not see the zoom.

![Day 2 at home. The crate is there. No big POOP.](asks-squatchbot/day2-home.png)

### 11. Secrets got points, and there are eight, not "ten" and not "no points"

**When:** Sunday 29 Nov 2026, 4:21 PM Pacific. "Make sure to include it as part of the Easter egg bonuses, cause we've got ten of the, the end of chapter one."

The same hour a job note said he had set six finds, in order beard, crate, potato, bucket, tape, cards, and that secret finds earn no points.

**Changed later the same day** (`docs/DECISIONS.md`, the scoreboard section): "let's add points for all the Easter eggs now and just call them secrets." The beard squeeze was dropped: "Let's just drop it entirely, especially since it risks messing with the song."

**What the game does:** eight secrets, 25 points each: crate, potato, bucket, kick, tape, drawing, poster, cards (`src/modules/egg-lines.js` lines 37 to 38, `src/modules/scoreboard.js` lines 22 and 172). The tape is on that list. It is still on the toy box, not the desk (item 2).

**Only read in code.** I did not open the end-of-chapter board.

---

## BUILT

### 12. The big wall vent does not swirl

**When:** Saturday 28 Nov 2026, 9:54 PM Pacific. "The big vent does not need to swirl."

**What the game does:** the floor vent draws the blue swirl. The big wall vent does not (`src/modules/vent-pull.js` lines 112 to 116).

**Looked at:** the loading bay by day. The floor vent has the swirl. The vent on the right wall does not.

![Day loading bay. Swirl on the floor vent only.](asks-squatchbot/bay-vents.png)

### 13. A ball wears nothing. His eyes stay. The clothes come back when he stands.

**When:** he said it several times on 29 Nov. At 3:24 PM: "why does he have glasses when he rolls into a ball? That doesn't make sense. We probably need to do a universal fix there." At 3:37 PM: "he's not supposed to have glasses when he hides in the ball." The rule, written into a job that night: "when Squatch rolls into a ball he wears nothing: no glasses, hat, beard, horns, jacket or costume. His eyes stay. Everything comes back when he stands."

**What the game does:** while the pose is a ball, glasses, hat, horns, beard, mask, jacket, and costume are not drawn. A picture of him standing still shows them (`src/modules/ball-wear.js` lines 1 to 8 and 70 to 74). The office ball uses that same ball and draws nothing around it (`src/modules/office-robot-art.js` lines 3 to 5 and 29 to 32).

**Looked at:** the office, with him already a ball in the robot's cone. The ball is plain, with eyes, and no glasses. A "!" is up because he is seen. I did not roll him in every outfit (the beard, the jacket, the party costume), so those were **only read in code**.

![Office. Plain ball, eyes, no glasses, and the cone has seen him.](asks-squatchbot/office-ball.png)

### 14. He cannot travel while he is a ball

**When:** Sunday 29 Nov 2026, 4:29 PM Pacific. "And remember, a Squatch can't roll when he's a ball. He can't move when he's a ball."

**What the game does:** pushing the stick while he is a ball stands him up. The ball itself does not slide (`src/game/60-frame-draw.js` line 142, and the same idea in the escape at `src/modules/escape.js` lines 1514 to 1518). Under the office desk, the stick does not even stand him up. He stays in the knee-hole until the robot leaves (`src/modules/escape.js` lines 1154 to 1163).

**Only read in code.** I did not push the stick on a ball.

### 15. The button stays "ROLL · ball" when the goal says "roll up"

**When:** Sunday 29 Nov 2026, 3:17 PM Pacific. "Re:1, shouldn't the button say roll up? Or I might be wrong, maybe check rules." At 3:19 PM: "Yes, and then draft me a statement to share with Claude."

**What the game does:** the goal can say "Squatch: roll up!" and the button still says "ROLL · ball" (`src/modules/bridge.js` lines 85 and 455 to 458, `src/modules/evening-lines.js` the chip and the button). The closed note on pull request #116 was written to keep it that way. I am treating his "Yes" as a yes to that rules note, because he also said he might be wrong. If he meant the button itself should say "roll up", that word is not on the button.

**Only read in code.** The hallway moment I opened was the photo wall, before the roll-up goal, and the button said ACTION.

### 16. The office robot: same cone as the hall, and he catches you if you do not hide

**When:** Sunday 29 Nov 2026. 3:20 PM: "the cone size on the robot doesn't quite make sense, and also I want to make sure that if we don't hide, it catches us." 3:36 PM: "Yes, fix the office robot, all four parts." 4:29 PM he asked for a see-through yellow cone, narrow at the light and wide on the floor. 5:06 PM: "I don't think cone is right yet and robot appears to roll over chair." 5:07 PM: "Yes, make the office cone the same wedge as the hall robot's."

The yellow wide cone was his ask at 4:29 PM. An hour later he replaced it himself with "the same wedge as the hall robot."

**What the game does:** the office cone is the same wedge the hall robot and the party guard use (`src/modules/office-robot.js` lines 9 to 12). Standing in it starts the usual alarm. His path goes left of the chair, not through it (`src/modules/office-robot.js` lines 42 to 48). He comes in on his own after the warning. The goal I saw on screen was "Squatch: hide under the desk."

**Looked at:** the cone and the "!" on the ball (picture under item 13). **Only read:** the path around the chair. I did not watch him drive into the chair.

### 17. The boxed-in hallway robot, the janitor, and the ball

This is the later form of item 9, and it is in the game. Same quotes as item 9. Code: `src/modules/hallway-pen.js` and the janitor line at `src/modules/escape-lines.js` line 151. The one wording difference is "a few boxes" in the game and "three boxes" in his sample.

**Only read in code.**

### 18. The bucket lines

**When:** Sunday 29 Nov 2026, 3:28 PM Pacific. "the baby Squatch needs to start saying, I go poop in the buck, and then that's when the janitor grabs him out and says, oh no, not again." At 3:39 PM: "I think we're good with going on the bucket line and the potato zoom."

**What the game does:** baby Squatch says "I go poop in the bucket", then Mops says "Oh no, not again." (`src/modules/egg-lines.js` lines 25 to 28, `src/modules/egg-bucket.js` lines 1 to 8). A double tap opens it. One tap only wobbles the bucket.

**Looked at:** the bucket sitting in the home on Day 2 (`day2-home.png`). I did not double-tap it, so the lines were **only read in code**.

---

## Not a clear ask

- Sunday 29 Nov, 3:20 PM: "Regarding two, I think we are changing that entirely, so let's come back to number two later." He never names what "two" was.
- Saturday 28 Nov, 6:26 PM: "Yeah, fix the other items too." The message does not say which items. The vending-machine note is the one next to it, and that one is item 8.

---

## Jobs from this thread that are not in main as that branch

| Branch | Pull request | State | Should it still merge? |
| --- | --- | --- | --- |
| `fix/vent-beard-scene` (commit `3630466`) | none | 3 commits that are not in main. Last note is a handoff. | No. On 29 Nov at 6:00 PM he said stop, push what you have, no pull request, and the other chat builds the beard scene. This old branch should not be merged on top of today's game. The missing scissors, desk tape, and dress-up are still missing (item 2). If he still wants them, they need a new build from today's main. |
| `art/night-snacker` (commit `73a4a74`) | none | 3 commits not in main. | No. On 29 Nov at 5:59 PM he said this branch was replaced by the penned-robot rebuild. That rebuild is already in the game (item 17). |
| `art/continue` (commit `3a20de2`) | none | Nothing on this branch that main does not already have. | No. On 29 Nov at 6:00 PM he said it was replaced by pull request #118's Continue screen. That screen is in the game (item 7). |
| `art/squatchbot-redraw` | none | Not on GitHub. | No. On 28 Nov at 2:59 PM he said leave the branch, do not delete it, and that Grok was redoing the photos. It was never pushed, so there is nothing to merge. |
| `fix/office-robot-cone` | **#120**, closed, not merged | 3 commits not in main. | No. On 29 Nov at 6:00 PM he said #120 was replaced by a rebuild from his spec. That rebuild is in the game (items 5, 13, and 16). The duck-under-the-words gap is a small new fix, not a reason to merge this old branch. |
| `fix/rollup-button` | **#116**, closed, not merged | 1 commit not in main. | No. The button rule it was written for is already in the game (item 15). |
| `fix/poop-scratch-egg` | **#119**, closed, not merged | Nothing on this branch that main does not already have. | No. It was closed in favor of #118, which merged. |
| `fix/room-physics-36b` | **#114**, merged 30 Nov | In main. | Already merged. He said "Yes, keep the steadier counter check" at 3:47 PM on 29 Nov, then "Merge the counter check PR now", then "Actually, stop. Don't merge it." The merge happened later, from the other chat, with his yes recorded on that pull request. Nothing left to merge. |
| `fix/ball-no-glasses` | **#117**, merged 29 Nov | In main. | Already merged. A job note says the other chat merged it with his yes. |
| `fix/party-snack-grab` | **#122**, still open, still a draft | 1 commit not in main. | This is the one that still matches an unmet ask (item 1): grab only at the snack pile, and do not start the group photo until the snack close-up is finished. It should stay open for him to look at. It should not merge until he says yes in that pull request. |
| `art/egg-tally` | **#118**, merged 30 Nov | In main. | Already merged. This is the Continue screen and the secrets list. |
| `art/hallway-pen` | **#128**, merged | In main. | Already merged. This is the penned robot. |
| `art/office-robot` | **#127**, merged | In main. | Already merged. This is the office robot rebuild. |
| `art/ch1-polish` | **#123**, merged | In main. | Already merged. |
| `art/ch1-rules` | **#124**, merged | In main. | Already merged. Folded in the roll-up button rule. |
| `art/mopoff-v2` | **#125**, merged | In main, but the new cleaning game is not what the website plays (item 3). | The branch is already merged. Turning the new game on is a separate yes from him. |

Read-only jobs (reviews, test runs, clips) did not leave a branch that should merge. Pull request #108 (`feat/ch1-r9-c`) and #109 (`feat/ch1-r9-b`) were reviews he asked for, not branches this thread built. Both are closed. Their work went in through the combined round 9.

---

## What I looked at, and what I only read

**Looked at, on a local copy of this main, phone size 390 by 844:**

- The Continue screen, after a save of the party.
- The beard stroke, and the "Take it. You need it more." line.
- The opening of the old Mop-Off.
- The office ball in the robot's cone, with the "!" up. Not the duck zoom.
- The party hall, with the snack pile at the end of the bar. I did not press grab.
- The day loading bay, floor vent swirling, big wall vent not swirling.
- Day 2 at home: the crate and the bucket. I did not open either secret.
- The photo wall as one grid.

**Only read in code:**

- The hallway pen, the janitor, and his line.
- Card night at the bar (the snacker).
- The potato close-up and the bartender setting it down.
- The robot-duck zoom.
- The bucket flashback playing.
- The POOP zoom.
- The ROLL · ball button during a roll-up goal.
- The dress-up and the tape button.
- The ball in the beard, the jacket, and the party costume.
- The end-of-chapter secrets board.

## PASSED

- The code under `src/` on main `b754cfda` was read for every ask above.
- Nine stills were taken locally at 390 by 844. They are in `docs/audits/asks-squatchbot/`.

## FAILED

- none, as a report. The gaps are the NOT BUILT and PARTLY BUILT items, not a failed check of this file.

## NOT ASSESSED

- The live site squatch.onrender.com. Beat links are ignored there, so every picture is from the local copy of this same main.
- Playing any moment with the stick, the grab, a double tap, or a wipe. Stills only.
- What "number two" and "the other items" were.
- What "the costume rule" meant.
- The exact words of janitor option "B". The game says "a few boxes."
- Whether his "Yes" at 3:19 PM meant "change the button to roll up" or "yes, write up the rules." This report treats it as the rules note, which kept "ROLL · ball".

## GUESSED

- His "Yes" on the roll-up button was a yes to keeping "ROLL · ball" on the button. If that guess is wrong, the button word is a small missing change (item 15).
- "A few boxes" is the line he liked as option B. His own sample said "three boxes", and option B's words are not in the saved message.

Not yet played by a person. The moments above were looked at in stills, or only read in code. Nobody played through them.
