<!-- section-index -->
**Section index.** Read this index, then only the section you need. Do not read this file whole.

| Lines | Heading |
| --- | --- |
| 28–37 | # Brian's asks that are not in the game yet |
| 38–110 | ## 1. Build next |
| 111–147 | ## 2. Needs your eyes |
| 148–151 | ## 3. Your instructions disagree |
| 152–153 | ## 4. Everything else not built |
| 154–167 | ### Morning and home |
| 168–177 | ### Party |
| 178–189 | ### Playthrough 2026-11-23 (party, for the party rebuild) |
| 190–200 | ### Playthrough 2026-11-30 (party and dress-up) |
| 201–204 | ### Party video notes and answers, 2026-11-24 (not built yet) |
| 205–209 | ### Snacks and dress-up |
| 210–218 | ### Day 2 and night |
| 219–223 | ### Escape and later chapters |
| 224–227 | ### Looks and lines |
| 228–235 | ### Sound |
| 236–239 | ### Words and rules |
| 240–252 | ### How the bots work |
| 253–260 | ### Ideas kept from closed pull requests (Brian's "10a", 2026-11-23) |
| 261–265 | ### Added 2026-12-04 (audit of 2026-11-30 and the open pull requests) |
| 266–294 | ## 5. Merged, in a pull request, and being built |
| 295–307 | ## 6. Corrections to the checkers |
<!-- /section-index -->
# Brian's asks that are not in the game yet

> **The snack is now Stars Cakes** (Brian, 2026-11-26, question 86). Dated entries below keep the old name as it was said then.


This page lists everything Brian asked for that is not in the game yet, checked against main on 2026-12-04 (commit 329196b9), against the Fable-checked audit of 2026-11-30 and the open pull requests. The first version was checked on 2026-11-23.
When an ask gets built, it leaves this page. Bots: read "Build next" before choosing work.
The full lists are in ~/Code/space-snack-quest-private/asks/ and audit-2026-11-30/. Source tags: G = G Bot, S = Squatchbot, K = Grok Bot, P = Nov 8 playtest; later rows name the thread and date.
Brian's G Bot messages 419 to 603 were written while he looked at the old "v2" build, so a few faults he named there may not exist in today's game. Those rows say so.

## 1. Build next

Order: the 2026-11-30 audit's "Suggested order", which Brian accepted: "the lists in that order, slowly, one piece at a time as agreed, seems fine" (Snack Quest Chat, 2026-11-30). First finish what is started: those items are in section 5 (open pull requests), not here. Nothing below is in an open pull request, except where a row names one (items 13 and 19 are partly in #159 and #145's notes). Checked against main 329196b9 on 2026-12-04; the audit read b754cfda, and only #150, #151 and #154 reached main since, none of which touches an item below.
Brian's answers of 2026-11-23 and 2026-11-30 win over older words. Where a row says "his exact words are not in the notes", the ask is as logged in the Snack Quest Chat record of that day.

Approved on 2026-12-04, built in this order (Brian's answers in chat that day; each row says where it replaces an older row below). Not played by a person.

N1. **Play as Mops at the end of Day 1: leave the rocket, stamp the note. Needed asap.** Brian, 2026-12-04, on the goal chip "Mops: leave a gift for Squatch" and the buttons "PUT · rocket" and "STAMP · note": "Great, yes". Question 1 (when the player learns Mops is the Guardians): A, "Decided" (end of Day 1, playing Mops). Source of the idea (2A, 2026-11-30): "I really like mops. You having to play mops to leave the rocket and stamp it." Also: "I thought we decided that a key build was switching to mops and puttin gout the rocket and that needs to be built asap, right?" Not built anywhere. This is the first story build after the fix branches.
N2. **Bigger fur tuft (#148).** "Tuft needs to be bigger" (review card 1). Do it in the shared drawing in `src/modules/party-vent.js`, so every vent gets it.
N3. **Hall jokes rework (#165): GANITOR off Day 1, the wanted poster out, Hypo-Alien-Genic kept, the memorial plaque in.** "I don't like ganitor reveal on day 1 - let's keep the current flow. Instead, why don't we move it to a conversation between robots and ganitor but that can be lower priority fo rnow unless you push bck. Drop the wnated poster idea" (card 8). Hypo-Alien-Genic stays; asked if row 24 still stands, he said "yes" to the change. The plaque comes back as a memorial built exactly like mockup 4 (`shots/feat-hall-jokes-back/plaque-memorial-mockup.png` in the private pickup folder): "Yes, build it". It is not a secret: "i don't think this counts as a secret, right? it's just more like looking around in the main room". So no star and not in the secrets count: an ordinary look in the Day 2 hallway, prompt "LOOK · plaque" (approved, "Yes"). The picture reuses `scrubber()` from `src/modules/tv-story-art.js`. No spoken line with it unless he approves one. Show him a still of the built plaque before pushing. Replaces row 24.
N5. **Crate eyes off the seam (#166).** "Move eyes off the seam so it can be seen more easily." (card 13): centred on a crate face, plant-eye size.
N6. **Mars letter out, the note slipped into the box with no writing scene.** Story answers of 2026-11-30: 3C ("take it out of the vent and it can just be slipped into the box, but it should say the same thing it currently does. We don't need to see him writing it.") and "Yeah, I agree with just dropping the Mars letter entirely." The letter is still in `src/modules/escape-art.js` and `cutaway.js`. Replaces the Mars part of row 23.
N7. **The party dance circle goes away after one dance.** "After you dance once, the circle should go away. but you can go back and keep goin gif you want. Agreed?" Answer: "Yes". He can walk back and dance again.
N8. **The ball fools everyone except guards, and a card teaches it.** Brian: "I think it's already that only guards see it...that's why mop can explain it with \"big hairball\" etc." The code today lets any watcher whose cone is on a ball within about 70 px for 2 s find him (R43; `lunch-sneak.js` ballWatch, evening, escape and pickup copies). Change it so guests and robots never find a ball; guards keep today's rule. Teach it at beat 37, right after the robot rolls past and the ball works, with one `teach(id, at)` card: "This is when we teach him that hiding in a ball doesn't work with guards - shoud just be a popup that says this appears to work with other characters but won't work with guards - improve langauge - maybe show a visual and indicatee he'll need to hide in objects or run if a guard comes?" The line, "Guards can spot a ball up close.": "Good, but let's maybe do a visual?" So that line with a picture made from the game's own drawings (the robot rolling past the ball, a guard looking straight at it, a plant or crate to hide in). Show him the still before building the rest.
N9. **Snacks leave the counter; no Day 2 snack.** "What if we just dropped getting snack on day 2 enitrely? I think it reads dumb. Also, food should actually disappear from counter on day 1 and be gone on day 2 if player took it all". Build: each snack he takes vanishes from the counter that night; on Day 2 the counter still shows them gone if he took them all; no one remarks on it. Check what the counter draws today first. Replaces row 22.
N10. **BUG: the shirt shows in close-ups when he is not wearing it.** "It's just that shirt shouldn't show up in bar close up when he's stealing food or other scenes if he isn't wearing it." Every picture draws only what he wears. Also check and report that the new clothes are in the closet and Squatch draws right with and without the shirt (make a still of both).
N11. **Dress-up, everything he asked for (high priority).** "But let's build out everthing asked fo rand make sure it can be dragged onto right parts of him, have asked a few times here." Pieces (2026-11-30, as logged): bow tie sized at the neck, mustache over the lips, pants or shorts, dress, pants with boots. Each drags onto the right part of him. New pieces need a drawing sheet for his yes first. Disguise meter: "What if it's percent of fur? make sense?", then "1A": the meter is the share of his fur covered; no piece is required ("shirt isn't required"); the "enough" number goes in TUNING-PINS with his yes. Replaces row 16.
N12. **After the bar, one short chip: "Squatch: keep partying!"** Answered "2A" (approved words). "I don't think picture is needed except when you're back in room if you get caught. LIkely just a \"keep partying\" prompt or similar? or maybe nothing..." The "more to find" pictures stay only on the caught or back-in-room card. Replaces row 9.
N13. **The toy is a space ranger, built as a secret with a cutaway.** "Okay, let's move forward with build if we can - cutaway like others once triggered." and "It shoudl be a space ranger". Squatch's line stays "Hey there stranger, are you in danger? Have no fear, I'm a junior ranger!". An original toy (no copy of any film or TV ranger); show him the drawing first. Placement hangs on the vent room in the story simplification: pick the spot and show a still first. Replaces row 26.
N14. **Octopus Chase as its own game, then Hit Balloon.** On the octopus chase: "yes" to the separate game. Brian, 2026-12-04: "I think we need ot create a mini game like how we do for the cleaning game. Think about a simple one where squatch is running and has to avoid hurdles of things in the room, know what I mean? totally different view, it's just that octopus is chasing him and almost like frogger, he needs to avoid people and jump over obstacles, etc." Then, less important, Hit Balloon: charge-and-aim, first to 5 points. The Grok prompts are written (`space-snack-quest-private/grok-prompts/2026-12-04-side-games.txt`) and were given to him; no branch for Hit Balloon yet. Replaces row 11. This overrides the older "balloon game" line in section 2: he has asked for it again.
N15. **Find which recording the tape plays.** "Good, did we use the second recording?" and "mark it as something for other claud to check, don't worry about it". Find the two recordings in the private sounds folder, check which one the tape plays, and tell him.
N16. **Four lines on screen that he never approved.** The Dec 1 morning note asked: keep "The royal flush" (the cards secret's name) and the three LOCKUP sayings "Nice try, fuzzy." / "Smile for the camera!" / "Lost and found. Again."? No answer recorded. They are live in the game.
N17. **The other hall jokes removed by accident.** Beyond GANITOR and Hypo-Alien-Genic (row 24 and N3), 17 lines were removed in 29e72eb5, such as "Goats peak early." and "My baby bed! A mop bucket. Still smells like lemons." Which others come back, and where, is unasked. Ask him once.
N18. **About 200 Chapter 1 lines still marked "pending".** The 2026-11-30 audit (X4) proposed one yes-or-no sitting after the story is decided. The story is decided; hold the sitting.
N19. **The Mop-Off robots still skip their corners.** Brian, 2026-11-28 (source: `space-snack-quest-private/audit-2026-11-30/asks-snack-quest-chat.md`, row 152): "during the game itself, I don't think you should force them from not cleaning the corners ... artificially having them not clean the corners doesn't totally make sense". Not in #153. Check on replay.

Rule fixes first (the same rule, built in some places and not others):

R1. **A cone shows only when Squatch is close enough to be caught and he is not in disguise.** Brian, 2026-12-04: "I thought all cones just came up when someone was close enough to squatch to trigger it and he's not in a disguise. So, yes, drop that". Busy watchers use a short cone under the same rule (Brian, 2026-11-29: "A and it should be universal"; and "Short cones for all, but only if squatch is so close they'd be triggered", r9 log lines 77 and 78). Not wanted: cones always on while a watcher is on screen; the branch for it was dropped. To do: on pickup day the robots showed cones while far from Squatch (Brian, 2026-12-04, review card 13: "On pickup day, why do all of the robots have cones? If they're not close to squatch they shouldn't, right?"). Check and fix them under this rule. Answered 2026-11-30: "Sleepwalker and Sleeping Bay robots don't need cones." (closed, no change).
R2. **Every vent whose swirl is drawn takes fur (or a costume piece, in disguise).** Brian, Squatchbot thread (`docs/grok-archive/squatchbot-brian-words.md` [26]): "I'm okay with the idea of a fur alert. Happening if there's a reason why, like if Squatch gets too close to the vent. That would make sense. And he learns early on, if he gets too close to the vent, that's one way to set off the alert." and "maybe we should show hair, like, getting to the vent." Today, 2026-12-04 (Squatch Pickup Chat), about the daytime Day 2 bay: "it seems like he can walk over vent without having it suck in his fur?" (the Day 2 bay is in PR #148). PR #163 lists where the rule is missing: the hall vent in the Day 2 lunch sneak and in 36b (not drawn, no pull), the pickup-day bay vent (swirl drawn, no fur, no costume tug), the escape-night bay vent (no fur), the hall vent in the escape bar trip and on pickup day. DECISIONS.md summarises an earlier ruling as the fur rule applying at night unless the vent is off; that is a summary, not his words, and the vent rule above settles it. Answered 2026-12-04: draw a swirl on the hall floor vents so they take fur too ("A"); show him a still of the swirl first.

The small sure wins (all seven answered "Yes" on 2026-12-04: go ahead with all seven):

1. **Shorter beard squeeze at the party cleanup.** "it just takes a little too long to do so. Maybe we can shorten that." (Snack Quest Chat playtest, 2026-11-30). The first WRING plays both morning pictures, 3.6 s and 5.6 s (`party-cleanup.js:274`); later ones take 0.7 s. Fix: one short picture, about 2 s, the first time.
2. **HIDE · bush any time.** "HIDE · bush any time, not only when lit" (Snack Quest Chat, 2026-11-30; as logged). In free play the plants are offered only when fur shows (`party.js:862`).
3. **The band never shows cones, the alarm included.** "Leave the band without cones" (Squatchbot, 2026-11-29). Cones are off only while the stage lights blind them (`party.js:177-181`).
4. **The tiny vacuum moves to the escape night's walk home.** Brian, 2026-11-29, "A": keep the jogger on the walk out and the vacuum on the walk back for the playtest, then move the vacuum to the escape night's walk home (`gohome`). The vacuum is only in the Day 2 evening code.
5. **The next song starts when one ends, and the speaker's notes stop with the music.** "i stayed in room long enough that floating in space stopped playing, but music is still coming out of the speaker ... should be that if one song is done, another goes I think?" (Snack Quest Chat, 2026-11-30). A finished song stays silent until he leaves and comes back (`music-picks.js:314`), and the notes follow the story step, not the sound. This also breaks his 2026-11-28 rule that speaker signs show only while it makes noise.
6. **The flyer is drawn behind the bed.** "look how he's got the poster, but it's showing in front of the bed rather than behind it" (Snack Quest Chat, 2026-11-28). Probably still wrong: the held flyer is drawn after the whole room with no behind-the-bed check (`party-view.js` `draw`). Not confirmed with a picture.
7. **The art rule into CLAUDE.md, and two stale notes.** Brian, 2026-11-28: never hand-draw or generate Squatch or Mops. The rule is in one art folder and some file headers but not in CLAUDE.md. Two code notes are out of date: the duck is still marked as waiting for his yes (he said "It's fine", 2026-11-28), and a note says secrets pay no points (they pay 25 now; #161 changes that to 2).

The medium ones (each needs one answer from him):

8. **After he loses clothes and hides under the bed, he cannot stay home and re-dress.** "it forces him to go back to the party" (2026-11-28); "if you lost clothes, you immediately get caught. So you need to be able to stay in the room and go to the closet and put on more clothes" (2026-11-30, Snack Quest Chat). The card offers "Back to the party" or "Keep going"; "Back" walks him out in what he has on (`party-after-alarm.js` `back`). Fix: after the guard leaves he gets control at home, OPEN · closet works, his door takes him back when he chooses. Answered 2026-12-04, closet B (only what he did not lose): "only what he didn't lose, also confirm that new clothes are in closet and that it will draw him correct whether or not he wears shirt (and shirt isn't required -but percent done is decided based on some other factor)". The lost pieces stay on the hall floor. See N10 and N11.
9. **After the photo and the bar, nothing tells him what to do next.** "it's unclear after you take your picture and get the food from the bar, what else are you supposed to do at the party?" (2026-11-30). Answered: see N12 ("Squatch: keep partying!").
10. **The conga line does not make sense.** "The conga line doesn't make sense." and "maybe drop Conga" (2026-11-30). Answered 2026-12-04: "drop for now".
11. **The octopus chase does not read.** "The way you're supposed to run from the octopus guy still doesn't read cleanly, so we need to come up with a different test for that." (2026-11-30). Answered: see N14 (its own game).
12. **Mops acts surprised by the fur although he was in the room with security.** "it seems that he probably knew Mops had snuck out. So then it's confusing that he's so surprised when he finds fur when he's cleaning up later." (2026-11-30). Answered 2026-12-04: "A": if the guard came to the room that night, Mops's line at the fur is a knowing one. The new line needs his yes.
13. **The vent room beard scene (pickup day).** "I think we should do a close end, and then we actually click the scissors to cut across the beard as the janitor." (Snack Quest Chat, 2026-11-29, approved "A"); "the thing going over Mop's face is what I'm confused by"; "It doesn't actually show you picking up things". Main has no close-up, a dark charcoal ellipse strokes down Mops's face (`pickup.js:2014-2021`), pickups are a sound and the piece vanishing, "Take it. You need it more." follows a cut nobody sees, and the dress-up takes pieces in any order. The tape recorder part is in PR #159 (section 5). The rest exists on `fix/vent-beard-scene`, which is 203 changes behind main and says "Do not merge this branch": rebuild on main, copying the scissors close-up, the hoof stroke, the pickups in hand. (Audit K1; Grok PR #145 agrees.)

The big four:

15. **The secret handshake is not in the game at all.** "I actually want them to be secret handshake style things between the players." and "Love this" (2026-11-28); "And what about the secret handshake moments??" (2026-11-30). The plan (12 pairs, one or two new each morning, the goodbye at the ship) is in the private folder; the sketches are on `art/handshake-eggs`, to be used only as a sketch. Step one is a motion sheet, drawn from the game's own code, for his yes. Brian, 2026-12-04: waiting on a picture, not a question.
16. **Dress-up.** "bow tie bow-tie sized at the neck, mustache over the lips, add pants or shorts, dress and pants with boots, disguised enough without the shirt" (2026-11-30, as logged). At the playtest: "It feels like you just ignored all of that." Answered: see N10 and N11 (percent of fur, "1A"; everything he asked for, dragged onto the right parts).
17. **SKIP on every long wait.** "maybe we have a skip button come up 3 seconds in? Should this be the case for all other long cutaways?" (2026-11-29; he picked B, first viewing too). Only the morning song has it (`morning.js:233`; its SKIP · song is the model). Answered 2026-12-04: "A", a SKIP button on every stretch where the player only watches for more than 8 s. Each button's words need his yes.
18. **The phone layout.** Brian, 2026-11-28, "A1": controls at thumb height, the bar below the notch, the sound button stays in the top bar. Only mock-ups exist (`art/phone-layout`, never to be merged). At 390 by 844 the picture is 374 by 249 and the HUD bar starts 8 px from the top, in the notch (Squatchbot Dos report, PR #146).

The rest:

19. **The morning sing-along's paw-and-hoof hold and open singing mouths.** "maybe they can sing a bit more together" and "close together singing and swaying or dancing" (2026-11-29). The spin and the 4 s close-up are built. The game has no drawing of Mops with a lifted hoof or of either one singing, so they are placeholders (`morning-dance.js:16-18`): a sheet for his yes first. A small fix that holds the close-up's last second was built and never merged (Grok report, PR #145). Brian, 2026-12-04: "nst sure on this one, need drawing and more context". Bring a drawing sheet and context before building; the branch with the hold fix is `art/morning-sing`.
20. **The flyer sneak still draws every cone whole.** "When he walks out to sneak at the party, it shows everyone's cones, and that's probably not needed." (2026-11-28). Answered 2026-12-04: "Agree": cones only when Squatch is close enough to be caught (the cone rule, R1).
21. **The potato jumps from the bartender's hand to the counter.** "Bartender brings out potato, it doesn't just appear" (Grok Bot, 2026-11-29). She carries it, then it cuts to the counter; she has no set-down pose. One reach-down pose for her.
22. **Nobody remarks on the empty snack bar the next day.** Answered: see N9 (dropped on Day 2).
23. **The rest of the story simplification, approved 2026-11-30.** His words: "make it clearer upfront why squatch needs to hide"; the Guardians "as made-up protectors like Santa" confuse; "I don't even know how to ask for help other than simplifying concepts and pulling thru theme." Then "I think the fact that they've been searching for the star pies isn't quite clear. Or why that matters." And on the Mars letter: "why is it that he's so confident they're not there?" Answers (Snack Quest Chat record): 4A, the vent room cut to one idea (the wall look and the pink slip); 5 A and B, "I think it can be A and B. I like the idea of mops secretly paying, and then it fits into the soup in chapter 2." (an open hunt for the cake, Mops secretly paying). Play-as-Mops is N1 and the letter is N6. The goodbye sayings that show why he hides are in PR #162.
24. **GANITOR, Hypo-Alien-Genic and the wanted poster.** "We need what's a ganitor, early on. And we need hypo alien geni back!! The wanted poster is fun, where can we add that" and "Let's try them all" (2026-11-30). The wanted poster text was REWARD: 1 free air filter. Rude. / That's not even a good drawing. Answered 2026-12-04: "yes" to the change in N3 (GANITOR off Day 1, poster out, Hypo in, memorial plaque in). GANITOR as a later conversation between the robots and Mops is low priority and sits in `docs/MASTER-BACKLOG.md` "Still open".
25. **Verse 3: already done as four secrets on 2026-11-28 (crate POOP, toy astronaut, potato, bucket bath); three built, the astronaut is N13. Brian said "Need more context" on 2026-12-04; tell him this and close it on his yes.**
26. **The toy space ranger secret.** "Love 1,2,3,4" (2026-11-28); number 2 was the upside-down astronaut and "Hey there stranger, are you in danger?". See N13.
27. **No outline unless required.** Answered 2026-12-04: "agreed with all but should we save old chapter 1 code somwhere just in case?" (rows 27 to 29). "I don't think we should have yellow outlines in Squatch when it's not actually requiring you to do the thing." (G 567). Outline of props the game draws itself, dashed and outside: "For the bush outline, I'd still like it to be outside of the object and dashed." (G 438). The glowing circle and bouncing arrow are still drawn by `ringZone` in `60-frame-draw.js:531`: "it doesn't need an arrow!!" (S 1153). Rule 4 of CLAUDE.md now says yellow means only "go here and act" (Brian, 2026-11-28).
28. **A check that catches drift.** "I think we basically need to have a recurring built-in check to make sure we're not drifting." (G 433). Agreed 2026-12-04 (see row 27). PR #34 was closed; nothing compares the game to DECISIONS.md.
29. **Delete the old Chapter 1.** "we didn't get rid of the wrong ideas as we went" (G 433); "deleting bad code" (G 516). Agreed 2026-12-04 (see row 27), with one step first: git keeps the old code, so before deleting, tag the last commit that still has `10-ch1.js` and `11-ch1-hall.js` (for example `old-chapter-1`), push the tag, and name it in the PR. `10-ch1.js` (1503 lines) and `11-ch1-hall.js` (1715 lines) are still in `src/game/`.
30. **Last, if time allows: karaoke.** Brian, 2026-11-23: "For karaoke, let's actually do a different song." (S 1013); "I'm good with the Moon Pie's song." (S 1019). Today it is tap-to-howl only. The audit's pick is drop, since the party was rebuilt without it (section 2, older asks).
31. **His 2026-11-30 playtest asks.** Eight asks in his words: "Playthrough 2026-11-30 (party and dress-up)" in section 4 below. Rows 8 to 12 above and N11 carry the same asks in his 2026-12-04 order.

## 2. Needs your eyes

- **The morning sing-along** (Brian, 2026-11-29). Built and live with round 9 (2026-11-29): the bop, SING ALONG 2 s before the first lyric, the sung line on the lyric, a 4 s close-up swaying with notes, a twirl on their spots till the chorus ends, then the goodbye. Two of your asks have no drawing in the game, so they are placeholders: the paw-and-hoof hold (they twirl apart) and open singing mouths in the close-up. The lyric times measured from the recording are 22.4, 24.55, 37.05 and 39.0 (you gave 22.8, 24.9, 37.5, 40.3); the 39.2 bleat stays and lands on the fourth line's "floating". Not yet played by a person.
- **The bedtime crate story (beat 21).** Brian 2026-11-25: the old crate story "is the bedtime story (beat 21) and gets the same sizing fix". Built on branch `feat/ch1-bedtime-story` (PR #89, draft, not merged) with the old captions (approved 2026-11-26, "keep the old crate story words") and his bedtime line (approved as written, #36); the mop bucket picture is on (his answer of 2026-11-26). His 2026-11-26 notes are built there too: Squatch asks "Tell me about when we first met?" (approved), Mops's "...Weeee-eenn-nnttt?", Joe's theme sung from his ask (#37), the Guardians picture with his approved line, the crate story's memory look (#38), the baby a furry ball in his mop bucket and two tourists peeking in before "Nothing to see here!" (video note 0:39), and falling asleep with a yawn, the tuck, Mops falling asleep beside the bed like a fainting goat (#33), the light going down and three snores. Waiting for his eyes. Open: the "?" over the tourists (suggested); the light goes down by itself as Mops settles (nobody turns it off); the new bucket is also drawn over the home room's painted bucket (his yes was said about the bedtime picture's bucket: confirm the room); the morning's beard-wringing close-up keeps its own bucket, not his new mop bucket (he approved that close-up separately): change it too?
- **The home morning (beats 22 to 24).** Built on branch `feat/ch1-day2-morning` (draft, not merged), including "Make the first gift obvious" ("that needs to be more obvious.", S 92): the rocket is the only thing outlined and glowing when he wakes. His 2026-11-26 notes are built there too: the box clearly bigger than the rocket (0:21), the first build's box view with the older notes and the crayon drawing (0:21), and his crayon Guardians in a thought bubble as he holds up the gift (0:30, the story hole; with Mops's Guardians line at bedtime). His answers of 2026-11-26 are built: the calendar optional, the box back in the closet, the note's words, MOPS on the bag, the two prompts approved. Placeholder drawings. Round D (his notes and answers of 2026-11-26) built there too: the PA wakes Mops, asleep by the bed since bedtime (#41, #33; the PA words are suggested, pick them), the note read when he picks up the rocket (0:24), bigger thought bubbles with a trail (0:11), no walking through the crate (0:18), the taller closet (0:20), walking to the bag first (0:30; the chip "Squatch: go to the bag by the door" needs your yes). Pick: the goal outline (options sheet A to E) and whether labels on the picture go (0:18, 0:20).
- **Home room objects.** "the new version of the crate in the room is off, at least in the picture you showed." (G 597). Covers crate, bed, bucket, bedtime-story look, janitor facing. Walls and furniture merged today; check.
- **The dance game.** A scrolling-arrow dance exists but you said it never worked. "The dance game, hopefully that can be done clean and simple. If not, forget it." (G 516). "the fur shows at the dance scene" (G 603) is unclear.
- **The balloon game.** "The balloon thing has just never worked when we've tried it before ... if it's all wonky and confusing, forget it." (G 516); "the balloon's just total nonsense" (K 336). Still in main (12-ch1-redesign.js:808-834).
- **Which music where** (2026-11-26, showing 6: "I don't think we should default to the vocal part of this song"; "let's find alts to very where else"). Built: his picks of 2026-11-26 in one table (`src/modules/music-picks.js`): Floating in Space (the new recording) the first time home on day one, a home rotation every other daytime visit (Carefree, then Rainbows; Morning left the rotation on 2026-11-29 and plays only from the Day 2 speaker), Joe's theme with its singing at bedtime, from Squatch's ask (bedtime branch, round D; it was Reawakening), Odyssey for the TV story, Lobby Time in the empty hall, Sneaky Snitch for sneaking, Der Kleber Sting when caught, Funky Chunk then Stormtop-Sylvania for his dance then Funky Chunk for the band, Run Amok for the octopus chase, Mops's hum at closing, Joe's opening tune on the title. The goat bleat plays on the morning song's bleat line, in Floating in Space's gaps and on the bedtime story's "...Weeee-eenn-nnttt?". The music stops when the alarm goes off and comes back only at the next place (Brian 2026-11-26, notes on the lunch video: "when alarm goes off, I presume music should stop").
- **The quiet room's mopping and the morning's sound** (PR #88, merged). Brian, 2026-11-24: "It's hard to tell the difference between the whistle and the squeaking. Can we make the snore and whistle a bit more prominent?" Built (`src/modules/mop-loop.js`, a louder snore, swish-only strokes while Squatch sleeps); no record of his yes after hearing it, so it still waits for his ears and eyes.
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

Added 2026-12-04 (from the 2026-11-30 audit, PRs #145 to #147, and Brian's answers to 2026-12-01):

- **Status of the branches named in this section.** `feat/party-half-two`, `feat/ch1-bedtime-story`, `feat/ch1-day2-morning` and `feat/ch1-lunch-sneak` reached main through the stacked rounds (round 7 and 8, PR #106; round 9, PR #111). "Draft, not merged" in the rows above means as of 2026-11-26. His eyes are still what is waiting.
- **The robot duck sits above the words, not under them.** "Robot duck" (Squatchbot, 2026-11-29, 5:06 PM): he asked for the duck under the words "Robot duck?". Still above (PR #147). A small fix; confirm that is what he meant.
- **"ROLL · ball" or "roll up" on the button.** His "Yes" on the roll-up button was read as a yes to keeping "ROLL · ball" (PR #147: guessed). If he wanted the button to say "roll up", that word is not on it.
- **"When he goes to put in the VHS tape, a heart lingers on"** (2026-11-28). The paw is fixed (it is Mops's hoof now). No lingering heart was found in code; one look at that step settles it.
- **The flashback's door frame.** "the door frame is over their shoulder" (2026-11-28). The code now draws the frame behind the tourists. If he meant the frame should be in front, it is the wrong way round.
- **"The robot comes out and the yellow is not in the cone in the right way"** (2026-11-28, hallway). The notes do not say which hallway. A screenshot of the cone turning yellow settles it.
- **"The code does not read correctly here at all"** (Squatchbot, 2026-11-29, right after the three-boxes line). Probably "cone", about the penned robot; the notes do not say what was wrong.
- **Three things from 2026-11-28 where the notes do not name the picture:** "double check that the return button actually does something", the jail pictures ("top pic, outline doesn't seem correctly placed"), and Mops "standing over the screen". The jail pictures and the Continue screen were both redone since.
- **Employee of the Month beards.** "Make his beard a little longer in each newer photo". Not checked across all 14. They are his approved, never-redraw photos; the audit would leave them.
- **The three-step stare.** The "?" grows, the guest leans, the cone turns yellow: built, but he asked for "a quick visual check on it before you build it" (2026-11-28) and there is no record he saw one.
- **The 42-star corner count.** "can we see at some point score out of what?" (Grok Bot, 2026-11-29). PR #161 makes the board read "Chapter score ★ n of 42". The corner still shows "★ n". Question: A (audit pick) always, as "★ 7 / 42"; B only on the end board.
- **Older asks from 2026-11-23 with no trace in the game.** None was ever marked dropped. Say keep or drop (audit pick in brackets): O1 karaoke with the Moon Pie song [drop: the party was rebuilt without it]; O2 Ganitor D, the robot janitor notice [dropped 2026-12-04: "I think we can just drop it"]; O3 the reason Mops dismisses Mars made obvious [held for the story; the Mars letter is dropped]; O4 hints on or off and a Settings button [park]; O5 the package-inspection announcement and the UPS nod [park]; O6 random conversations to join, guests' eyes pop after the spill, an alarm in every room, tripping on the bucket [drop]; O7 things to touch on the walk to the room [keep, small]; O8 the Hendersons theme or podcast clips [drop]; O9 Stars Cakes delivered "for a reason" and the TV line about Wookiees [held for the story]; O10 pretend to sleep and wait for the janitor [drop: the night sneak-out covers it].
- **Questions waiting inside open pull requests** (they are in section 5): the tape recorder on one tap or two (#159); keep the crooked photo's corner as a hint (#158); the joke's wording and the placement of the sleep-talk (#162); the one pinned number and one label for the 42 stars (#161).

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
- Day 2 and the snack bar (for the Day 2 build, not the party PR): "Next day, if he stole all the snacks, then they can go to the bar and [the gad (guard?)] could say that's strange. I've never seen the snack bar empty before, but if he didn't steal all the snacks then there's a chance to get one the next day". Who says the line is still to ask. The party saves it: `window.SSQ.beat("ch1-party").snackRecord()` gives { all, left, bag, toppled }.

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

### Added 2026-12-04 (audit of 2026-11-30 and the open pull requests)
- Chapter 2 room pictures. Draft gas-stop lot, diner and kitchen rooms are on `art/ch2-rooms`, with his three rounds of notes of 2026-11-28 (remove the grey arc, the diner bigger and central, the pad drawn as a pad, the back door and window, a bigger GLOOP'S sign, the pad's two lamps to soft white, the knob brass-brown, the framed sunset orange, the ring and cross in worn white paint). Not on main; the branch waits for his "locked" when Chapter 2 starts (PR #146).
- The pink and yellow slips, the "more to find" card and the rest of the party's free-play goals wait on item 9 of "Build next".
- Sound: more music and sounds in the silent stretches are tracked as problem 20 in `docs/CHAPTER-1-PROBLEMS.md`, not as an ask of his.

## 5. Merged, in a pull request, and being built

Checked 2026-12-04 against main 329196b9. Every open pull request is titled "Do not merge until Brian says yes in this PR" or is waiting on his yes; nothing merges without it.

Open pull requests (each says what it builds; the question for him, if any, is in the row):
- **#122, snacks are grabbed only at the snack end of the bar.** "in order to grab a snacks, he should have to walk to the end of the bar where the snacks actually are." (Squatchbot, 2026-11-29). Branch `fix/party-snack-grab`; the game code still merges with main (two notes files and the built page clash). Same message: "He also seems to be standing in the cone for a really long time without being caught"; no fix was ever named for that half. The group photo also holds until the close-up ends.
- **#148, walking through the fur scanner sets off the alarm.** "If you walk thru the fur scanner it should set off the alarm." (2026-11-30). Day 2 bay sneak step only. Answered: "Let's change it to the scanner saw him. That's fine." and "I think come back and hide?". Today's ask (2026-12-04, Squatch Pickup Chat): "it seems like he can walk over vent without having it suck in his fur? Also, when he gets back in plant, eyes aren't there". The vent fur rule at the Day 2 bay is being built on this branch (`fix/scanner-alarm`); the plant eyes are #157.
- **#149, Mops brings his bucket home on Day 1.** "the first night, Mops doesn't bring back in the bucket, and then it magically appears the second morning. We need to fix that." (2026-11-30). Then: "when he butted the bucket out the door, it didn't actually go out the door. And maybe we can have it read more of him actually head butting the bucket". Reworked: it goes out through the door, each butt is a wind-up, a clonk, a tip and a roll.
- **#155, six of his lines back word for word:** "Wookiee", "poker night", "opposable thumbs", the "ROBOTICS DELEGATION!" banner, "I gotta juke this fool.", "...you know the rule, grab one snack." His words (2026-11-30): "you went back on language that was really important without checking with me ... I don't have opposable thumbs would be one example". Adds the rule: no batch rewrites of his words.
- **#156, no Squatch eyes in the vent room.** "You still show eyes in the vent, which we've told you to get rid of numerous times." (2026-11-30); "didn't we take the eyes out of the grate when Mops is in the event?" (2026-11-28). Plants, crates, the mailbox slot and windows keep theirs.
- **#159, the tape recorder on Mops's desk.** Today's ask (2026-12-04, Squatch Pickup Chat): "Move to desk" (answering "Tape recorder: move it to Mops's desk as a tap-only secret, or leave it on the toy box?"); earlier "let's move the tape recorder to the desk" (2026-11-29). Built as a tap-only secret, no button. Open: it plays on one tap; the 2026-11-29 rule says hidden-tap secrets use a double tap. One tap or double tap?
- **#160, no capture at the party in a whole costume.** "when you join the party in costume, you can still get captured. So let's just drop that unless your costume gets sucked by the vent or taken off by the octopus. You can go stand in the picture and not have to worry about getting captured. You might have question marks, but you're not going to get captured." (2026-11-30). In the photo row a whole costume now gets no reaction unless a guest's cone also holds him.
- **#161, Chapter 1 pays exactly 42 stars.** "let's actually make it so that if you get all the stars possible it's exactly 42." and "Yeah, I'm good with the 42-star split you suggested." (2026-11-30). Party 10, Sneaking 10, Mop-Off 5, Secrets 16, Other 1. Needs his written yes on `PHOTO_BONUS` 25 to 2 and one label ("+250" becomes "+5"). Stacked on #153. His 2026-11-30 note: "the janitor wants to be able to clean up the whole party afterward to maximize points" stays weighted (3 of the party's 10).
- **#152, audit: where Squatch's eyes show when hidden** (look only). Failures: the Day 2 bay plant (#157), the lunch sneak's crate stack, the mailbox once Mops leads the robots away. The last two are being built on `fix/eyes-everywhere` (no PR yet).
- **#163, audit: rules that hold in some rooms but not others** (look only). Today's ask (2026-12-04, Squatch Pickup Chat): "can / should we audit for similar ones?" Failures, all the floor-vent rule: the pickup-day bay vent (swirl drawn, no fur, no costume tug); the escape-night bay vent (no fur); the hall vent in the escape bar trip and on pickup day (not drawn, no rule); the hall vent in the Day 2 lunch sneak and in 36b. The PR asks Brian whether the hall vent is on by day (it guessed); the vent rule R2 in "Build next" settles it. Not assessed: scripted walks round furniture outside the home, doorways in the party's walk home and home alone, solidity between people outside home.
- **Reports, not code:** #131 (cones always on; cones are missing on the band, the sleepwalker, sleeping bay robots, Lou at the machine, the office robot, two pickup-day guests, the hallway robot, the pizza bot's eye and the ramp worker, and come back only when he walks up: see R1), #132 (sound and music review: its two problems without an ask are in `docs/CHAPTER-1-PROBLEMS.md`, problem 20), #145 (Grok's audit, folded into items 13 and 19), #146 (Squatchbot Dos: the phone layout, item 18, and the Chapter 2 rooms, section 4), #147 (Squatchbot: items 13 and 21, and section 2's two questions).

Being built, no pull request yet: `fix/eyes-everywhere` (the lunch crate stack and the mailbox eyes, above) and `feat/hall-jokes-back` (the Ganitor hall jokes removed in 29e72eb5, back; see item 24).

Merges #68 to #79 and the earlier "merged today" notes are in git history and `docs/MASTER-BACKLOG.md`.

Merged since 2026-11-23 (the stacks that carried the party, the home morning, bedtime, the lunch sneak, pickup day and the escape are #106 for rounds 7 and 8 and #111 for round 9):
- Home alone and the morning: #82 to #86, #88 (the morning's sound and the mopping loop), the tap-path change (#83).
- Rounds 7 to 9: #98 to #101, #103 to #106, #111; the Chapter 1 showing tool, the three Easter eggs, the five late-night obstacles.
- 2026-11-28 to 2026-11-30: #112 (v3 on), #113 (SKIP on the morning song), #114, #115 (party flyer), #117 (no glasses on the ball), #118 (scoreboard and secrets), #123, #124 (game rules and the ROLL · ball rule), #125 (Mop-Off v2, behind a gate until #153), #127 (office robot), #128 (hallway pen), #129 (night obstacles), #130, #133 (music pass), #134, #135 (card night), #136 (lockup jingle), #137 (crate scratch), #138 (Day 1 evening: the bucket, the Stormtop bubble), #140 (no cones in a whole disguise), #141 (the faded button when a press does nothing), #142 (home LOOK lines, five labels approved), #143 (button size), #144 (TV volume), #150 (Bob and Dot out of the hallway walk), #151 (a steadier snore test), #154 (the crate no longer draws over Squatch as he climbs out; 10 stars for singing on time; an "Other" row on the scoreboard).
- Closed, not merged: #34 (rules check) and #35 (Mops's heart cone); the cones and guests were rebuilt in #75.

Settled 2026-11-23 in Snack Quest Chat: unattended work stops at 75% of weekly credit ("let's keep it to 75% for now"). Updated 2026-11-30: "You can go to 90% and okay to take fable to 75% if need be" (the week resets 2026-12-04).

## 6. Corrections to the checkers

- Bartender: a figure is drawn behind the bar (12-ch1-redesign.js:1342); the row is "more people", partly built.
- Banner: both checkers were right; moved to section 2 as a placement question, newest words win.
- "Mops carries no mop": already true in Chapter 1; narrowed to later chapters.
- Removed as wrong or moot: "Fart sounds" (a child asks, the adult says no, which matches decision A5); "Text runs over on the Sir Mopsalot award" (no award text exists); "Adopt the studio template fully" and "Bring over old games drawings" (said while starting v2); "The start of the game" (G 114, replaced by the specific morning rows).
- Status fixes: Wookiee TV panel is a question, not missing; warm theme and sneak and travel tunes exist, only stings missing; alarm runs and a photo bonus exist at the party, so those rows are partly built.
- Moved: the "red line" row (bedroom vent, maybe moot); the three hall rows (to Party); the prop-outline row (to the outline row); "Real transitions" reworded to show how he got hidden; karaoke is no longer "floating in space".
- The banner "move or remove" pair and the sing-button row were reworded; the playtest line numbers point at the first of two lines.
- Statuses re-run with grep and found right: no riddle, vania, laugh, growl, thought bubble, settings, tether, "Mom's" or "suspicious" in src.
- 2026-12-04: section 1 rewritten from the 2026-11-30 audit (Fable-checked) and Brian's answers to 2026-12-01. Rows built since 2026-11-23 moved to section 5. Row "Ganitor, D only" and the old rows 9, 11 and 12 (now 27, 28, 29) were re-checked in code and still stand. Closed by his word: "Sleepwalker and Sleeping Bay robots don't need cones." (2026-11-30).
- 2026-12-04: the audit's "Needs your eyes" rows that name no scene stay in section 2; they are not asks until he says which picture he meant.
