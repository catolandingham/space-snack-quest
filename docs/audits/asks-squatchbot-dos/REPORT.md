# Asks vs main (Squatchbot Dos)

Read-only. No game code was changed. Nothing was merged.

Main checked: `b754cfda70fcb3c2e58de650fb0c8206eec18528` (Merge pull request #144, 2026-11-30 9:56 PM PT). The live site `https://squatch.onrender.com` serves that same `index.html` (sha256 `06a0793ded16e2de4bd9a44328e53d63f8eecffa9bd91aff761feaf41b83ca33`, last-modified 2026-11-30 9:56 PM PT).

Dates are Pacific (UTC−8). "Relayed" means a Snack Quest Chat job sent in this thread on Brian's behalf. "Brian" means the words were his own in this thread.

Counts: **NOT BUILT 2**, **PARTLY BUILT 1**, **BUILT 7**, **KEPT 1**, **report-only 9**. Four things that did get built were later changed on purpose: the octopus feed, the jogger's path, the vacuum's path, and how loud the babble is after the TV limiter. Process pings and the Badger screenshot are left out.

## NOT BUILT

### 1. Light phone layout. Medium. Not built.

Relayed, 2026-11-28, 3:28 PM PT:

> Don't build it: the HUD is being changed by other builders right now, and A moves the sound button back next to the big button, which Brian moved to the top bar on purpose. We'll do a light version of A later (controls at thumb height, bar below the notch, sound stays in the top bar).

The "don't build the proposal" part was kept. Branch `art/phone-layout` (`d22e6cd`) was never merged, and it should not be.

The later layout was never built. On a 390×844 screen the picture is still 374×249 and starts 134 px down. The HUD bar is still a fixed 126 px (`src/game/80-hud.js` line 121) starting 8 px from the top, so it sits in the notch. The joystick starts at y 393 and the action button at y 405, just under the picture, with about 335 px empty below them. The sound button is a 44 px target in the top bar beside ↺ (`src/game/80-hud.js` lines 108–109), which is the part he already asked for on 2026-11-28 (pick A1) and is in the game. `src/index.template.html` still sets `viewport-fit=cover` and does not inset for the notch.

Looked at: live title, and Day 2's gift on this same build (`local-day2-gift.png`).

### 2. Chapter 2 room pictures. Large. Not in the game. Waiting on a yes, not lost on the branch.

Relayed, 2026-11-28, 2:05 PM PT: draft three empty rooms (gas-stop lot, diner, kitchen) on `art/ch2-rooms`, no merge, not final until Brian says yes.

His follow-ups, all relayed, all landed on that branch and none of them on main:

- 2:20 PM: "remove the grey arc that pokes out past the top edge; make the diner building bigger and more central… draw the empty landing pad as a pad… add the back door… and the window Gloop sees the sink through… make the GLOOP'S sign bigger."
- 2:30 PM: "the pad's two lamps to soft white light with grey fittings, the kitchen back-door knob to brass-brown… the yellow circle in the diner's framed picture to an orange sunset. Leave the gold sign lettering."
- 2:36 PM: "change the pad's ring and cross to white painted markings (like runway paint), slightly worn."

Main has no `gas_stop_lot_room.py`, no diner room, and no kitchen room. Chapter 2 still draws its rooms with shapes. The branch tip `6caf5f3` ("Paint the gas-stop landing pad in worn white") is the last of those four commits and is not an ancestor of main. Do not merge it until Brian says yes to the pictures.

Not looked at in the live game. The pictures are not in it.

## PARTLY BUILT

### 3. Every watcher always has a cone. Large.

Relayed, 2026-11-29, 7:29 PM PT. The saved index quotes the rule (the rest of that job brief is cut off in the saved file):

> Brian's new universal rule (2026-11-29): every watcher (guard, alien worker, guest, robot, jogger, anyone who can catch Squatch) always has a cone pointing the way they face whenever they are on screen.

The code states the same rule at `src/modules/party-watch.js` lines 94–96: whenever they are on screen, and when busy the cone is shorter (`BUSY_LEN` 0.5) but never gone.

What is in the game:

- The night jogger, the vacuum, and the dancing couple are marked `onScreen`, and `coneShowFor` (`party-watch.js` lines 54–57) draws those at full strength the whole time they are on screen. Looked at: on the hallway the jogger's cone is drawn while Squatch stands at the far end (`local-nightway.png`); the vacuum's cone is drawn the same way (`local-backway.png`); the couple's cones are drawn in the hall (`local-nighthall.png`).
- Guards stay on flashlight beams (an earlier decision, 2026-11-28).

What is still missing:

- An ordinary cone still fades out. `coneShow` (`party-watch.js` lines 64–67) is 0 once Squatch is 120 px from the cone. Guests, the lunch watchers, and anyone else not marked `onScreen` can be on screen with no cone. That is the failure the cone check (PR #131) reported on the older main `345df9c`. This check did not re-open every one of those scenes on the newest main. The fade function is still the one they use.
- The sleepwalker's cone is `null` while his eyes are shut (`src/modules/sleepwalker.js` lines 62–65). Looked at: striped pajamas, nightcap, arms out, "z z z", no cone (`local-sleepwalker-bin.png`). His own approved look (2026-11-29, pick A) says the cone shows when his eyes open. That fights the "never gone" rule, and the shut cone is what shipped.
- The Croc Boys have no cones while the stage lights are in their eyes (`src/modules/party.js` lines 177–181). That exception is older (Brian, 2026-11-25) and is still in the code. Not looked at on this pass.

`docs/DECISIONS.md` line 284 is the heading for this rule, and the lines under it are a copy of the section index, not the decision. There is no later paragraph there that says the fade should stay.

The check itself is the open draft PR #131. It should be closed, not merged.

## BUILT

### 4. Office video feeds. Built. One joke was changed later.

Brian's words, quoted inside the relayed job, 2026-11-28, 3:52 PM PT:

> in the office, we should be able to go and look at the video feeds in the corner and see some different feeds and maybe something funny there as well

In the game (`src/modules/camera-feeds.js`, `src/modules/escape.js` lines 1058–1069 and 2122–2125):

- LOOK · screens, and a tap on the wall, open the same close-up. The first feed is the loading bay (`feedRoomAt`, line 137). Closing it (the ✕ or Escape) then says the existing lines.
- The ✕ sits in the dark band under the four screens (`feedLayout`, lines 55–73). Clocks sit clear of the corner brackets (`drawFeedStamp`, lines 584–607).
- Jokes that are there: a robot asleep on its charger with "z z z" and a puddle on the floor under the charger (lines 309–314), a jogger, a side-view vacuum bumping a table leg (`drawFeedVacuum`, line 409), and a patrolling robot.
- The wall's cue is a soft white glow, not a yellow goal line (`drawOfficeFeedGlow`, line 131). Yellow stays on the computer.

Looked at on this build (the live site will not open `?beat=`): the office (`local-office.png`), the close-up with the bay first, clocks reading as times, and the ✕ under the screens (`local-feeds-open.png`), then a later moment with the runner and the side-view vacuum under the table (`local-feeds-later.png`).

**CHANGED LATER.** The octopus asleep on a vending machine is gone. Brian, quoted in `docs/MASTER-BACKLOG.md` and in `camera-feeds.js` line 318 (2026-11-29): "yes let's get rid of octopus hug, maybe replace it with a robot??" A patrolling robot is there instead. He also approved the vacuum drawing (DECISIONS: "The robot vacuum in the office's camera feeds is approved. Brian answered A").

`art/camera-feeds` (`5ee2a57`) is in main, through PR #111.

### 5. The three late-night obstacles, the pair, and the approved hallway. Built. Two of the paths were changed later.

Relayed, 2026-11-28, 5:21 PM PT: a slow-dancing couple whose cones sweep like a lighthouse, a night jogger on a fixed loop, a tiny vacuum that wanders and beeps before the alarm. Cones were to show only when Squatch is near.

Brian, 2026-11-28, 6:35 PM PT:

> That's not the approved hallway :/

and "Tell me if you don't see it." The screenshots that night were hallway v6. Main now points the hallway at `docs/locked-rooms/hallway-room-empty-v7.png` (`src/game/12-ch1-redesign.js` line 119). Looked at: the photo wall is up, and the office end is an opening with no door slab (`local-nightway.png`, `local-backway.png`).

Relayed, 2026-11-28, 6:39 PM PT: draw the couple as one slow-dancing pair, sorted by their feet so they are never drawn over Squatch, and make the vacuum's cone big enough to see past him. Looked at: one pair holding each other, with cones, and Squatch in front of them (`local-nighthall.png`; `evening.js` lines 2419–2428). The vacuum's cone is on the screen (`local-backway.png`).

**CHANGED LATER** (DECISIONS, "Day 2 night watchers share one cone and keep a steady beat", Brian 2026-11-29):

> maybe he could run circles in the hall instead, so we'd have to follow behind him?

and "He just circles the hall and never leaves", then "make it a bit harder speed wise." The jogger now runs one oval and never leaves (`src/modules/night-jogger.js` lines 14–27, speed 171).

> Vacuum is too easy to get past, you just walk against wall.

The vacuum no longer wanders at random. It patrols one slanted line and still beeps and spins (`src/modules/night-vacuum.js` lines 15–25).

The "only when he is near" cone was replaced for these three by the shared cone, drawn whole whenever they are on screen (the same decision, and item 3 above). Their catch time is the shared 0.8 s.

`art/night-dancers` (`53626b0`) is in main. The later pass is `fix/night-obstacles`, PR #129, also in main.

One later question was left open in that same decision, not asked in this thread: moving the vacuum onto an escape-week walk. It is still on the way home (`backway`). Not done, and the decision says it is waiting on Brian's word.

### 6. Continue screen. Built. Code only.

Relayed as the outside-helper job that became `art/continue`. DECISIONS: "The Continue screen, pick A." One tile per Chapter 1 part, locked-room stills, in `src/modules/continue.js` and `src/modules/continue-parts.js` lines 8–17. The joystick and the big button hide on it (`menuScreen("continue")`, `continue.js` line 143). `art/continue` (`3a20de2`) is in main through PR #111.

Not looked at. A fresh browser has no save, and the live title shows the chapter buttons, not the Continue tiles.

### 7. Showing tool brought up to round 9. Built. Code only.

Relayed, 2026-11-28, 7:48 PM PT (sent twice): `tools/chapter-showing.mjs` stopped at party P2 because round 9 changed that moment. Main has the round 9 path: "P2: step into the glancer's look" then the LOCKUP card (`tools/chapter-showing.mjs` lines 315–328), plus the vent dress-up, the cut cargo sneak, and the office feeds (`day2-showing.mjs` imports `feedCloseAt`). `art/showing-tool` (`bf9e746`) is in main. The tool was not run on this pass.

### 8. Party-flyer test. Built. Code only.

Relayed, 2026-11-29, 2:49 PM PT: `tests/party-flyer.mjs` failed because the bubble on screen was already "They'll do the heavy work." while Squatch should be thinking "I have to show Mops." with the flyer glowing in Isfred's hand.

The test on main expects that order, including the line-review split, and checks the glow during "I have to show Mops." (`tests/party-flyer.mjs` lines 196 and 202). The lines are in `src/modules/party-lines.js` (`isfred-helpers-2` "They'll do the heavy work.", `sq-show-mops` "I have to show Mops."). PR #115 merged. The suite was not re-run here.

### 9. Music pass, and the two follow-up fixes. Built. One level was changed later. Code only. Not heard.

Relayed brief (the missing attachment, recovered as `music-pass-brief-t29ua1.txt`), 2026-11-29 about 8:45 PM PT. Brian had approved four items from the sound review (PR #132). DECISIONS, "Music: opening cards, the lunch hand-over, and two levels":

- Joe's theme on the opening cards, not a turn of Carefree. `src/modules/music-picks.js` lines 215–219 and 243–245. Home rotation is Carefree then Rainbows (`line 146`). Morning plays only as `day2am` (`line 149`).
- Sneaky Snitch keeps going through the lunch hand-over and fades. It does not cut at GIVE · lunch. `src/modules/lunch-sneak.js` lines 74–92. `src/modules/sneak-carry.js` lines 12–29 runs that fade from the music tick, so a restart, a catch, a skip, or a jump stops it. `tests/sneak-carry-leave.mjs` checks silence within 1 s for each of those. That is the follow-up relayed 2026-11-29, 10:37 PM PT.
- Bedtime snore gain 0.8 (`src/modules/bedtime-story-sound.js` line 14). Baby babble gain 2.2 (`src/modules/baby-voice.js` line 17). Lockup jingle 0.46 (`src/modules/party-board-sounds.js` line 46), merged on its own as PR #136.

**CHANGED LATER.** The 10:37 PM note said babble at 2.2 should keep at least 4 dB of headroom. That measurement was at master 0.5 (the comment in `baby-voice.js` lines 12–15 still says so, true peak −4.48 dBTP). PR #144, the same night, set the master to `1 * z` (`src/game/00-core.js` line 147) and added a limiter. DECISIONS, "The game plays louder, through a limiter": through that limiter the babble peaks at about −1.70 dBFS. The gain is still 2.2. The 4 dB number is not what the live mix does. Not heard on a speaker.

PR #133 merged. "Still working on music pass?" (Brian, 2026-11-29, 9:40 PM PT) was only a status ping.

### 10. Outlines behind people, button words not split, feet on the floor. Built.

Brian, 2026-11-29, 4:17 PM PT: "This one instead." The saved thread does not include the two choices those words picked between. The work that followed that afternoon is the outline-and-button check, and his rule is in DECISIONS ("Three rules…", 2026-11-29).

In the code: a yellow line is covered by the real pixels of anyone in front (`src/modules/outline.js` line 49, `strokeBehindPeople` in `drawn-bounds.js` line 117). The action button breaks only at spaces and shrinks a word that is too wide, never below 14 px (`src/game/90-input-shell.js` lines 592–605, `src/modules/button-text.js`). Feet: the vent room's walk starts at y 446 (`src/modules/room-floor.js` line 18). PR #124 merged. PR #121 was the report and was closed without merging.

Looked at: Day 2's button reads "PICK UP · rocket" on two lines, split at the space (`local-day2-gift.png`). The five outline cases from the sweep were not re-photographed.

### 11. Loading bay pictures stay. Sleepwalker drawn a little bigger. Kept, and the bigger drawing is built.

Relayed, 2026-11-29, 3:46 PM PT, two minutes after a smaller-bin job had been attached:

> Cancel the smaller-bin job (branch art/bay-bin-smaller). Brian changed his mind: the loading bay pictures stay exactly as they are, and Snack Quest Chat will draw the sleepwalker a little bigger instead.

No `art/bay-bin-smaller` branch exists. No delivery-room picture commit landed on main after 2026-11-28. The sleepwalker is scale 1.2 (`src/modules/sleepwalker.js` lines 26–27), in striped pajamas and a nightcap. Looked at: `local-sleepwalker-bin.png`.

## Report-only checks (no build was asked)

| When (PT) | What | Outcome |
| --- | --- | --- |
| 2026-11-28, 1:20 PM | Story and design review of Chapters 2–4. Relayed. Don't change anything. | A report was written in the thread. Nothing in the game was asked to change. |
| 2026-11-28, 2:56 PM | Chapter 1 line review, plus a short note on what this bot had been doing. Relayed. | Report written. Brian later said "All as suggested" in Snack Quest Chat (DECISIONS, the vacuum-drawing section). Those swaps are in the line files, for example the banner is now "ROBOT VISITORS!" (`party-lines.js`) and "Dog Zylan" was kept (`morning-lines.js`), which that same decision says to keep. |
| 2026-11-28, 3:11 PM | Portrait-phone layout proposal. Don't change code. | Done on `art/phone-layout`. See item 1. Do not merge. |
| 2026-11-28, 7:50 PM | Checks 4 and 5 on `feat/ch1-r9-all` (nothing changes without a cause; bubbles and cones). | Report written. The next message (8:16 PM) said no fixes from this bot: Snack Quest Chat's fixer takes them. The Day 2 ↺ rewind that report found is fixed: `ch1Day2Begin` sets `n.ch1Morning = null` (`src/game/14-ch1-day2.js` line 52) so ↺ on Day 2 does not replay Day 1. The other bubble notes in that report were not rechecked. NOT ASSESSED one by one. |
| 2026-11-29, 5:26 PM | Re-run the outline sweep on `art/ch1-rules`. | Report. The rules are in main. See item 10. |
| 2026-11-29, 6:09 PM | Read-only night-obstacle check on main. | Report. PR #126, closed, not merged. The fixes are PR #129, merged. See item 5. |
| 2026-11-29, 7:29 PM | Cones-always check. | Report. PR #131, still an open draft. See item 3. |
| 2026-11-29, 7:44 PM, and again 2026-11-30, 2:58 AM | Full `npm test` on `art/mopoff-v2` and `art/office-robot`, comment on the PRs, change nothing. | The first-pass list records the comments on PR #125 and PR #127. Both PRs were later merged. The comment text was not re-read here. |
| 2026-11-29, about 8:45 PM, the review before the build | Sound and music review. | Report. PR #132, still an open draft. Four items from it were approved and built. See item 9. Do not merge the report. |

Skipped on purpose: "Squatchbot Dos should be your name", the status pings ("did you get the party-flyer job", "Still working on music pass?"), and the Badger screenshot (Brian, 2026-11-29, 9:22 PM PT: "This is showing the Badgers view… Please send this to Ostrich's thread."). Not Space Snack Quest.

## Jobs from this thread that never merged

| Branch | PR | In main? | Should it merge? |
| --- | --- | --- | --- |
| `art/ch2-rooms` (`6caf5f3`) | none | No | No, not until Brian says yes to the pictures. The drafts are complete on the branch. |
| `art/phone-layout` (`d22e6cd`) | none | No | No. He said don't build it. |
| `audit/cone-always` | [#131](https://github.com/catolandingham/space-snack-quest/pull/131), open draft | No | No. Report only. Close it, don't merge it. |
| `audit/sound-music` | [#132](https://github.com/catolandingham/space-snack-quest/pull/132), open draft | No | No. Report only. The four approved fixes already merged as #133. Close it. |
| `audit/night-obstacles` | [#126](https://github.com/catolandingham/space-snack-quest/pull/126), closed | No | No. The fixes merged as #129. Leave it closed. |
| `audit/outlines-buttons` | [#121](https://github.com/catolandingham/space-snack-quest/pull/121), closed | No | No. The fixes merged as #124. Leave it closed. |
| `art/bay-bin-smaller` | none | Never pushed | No. He canceled it. |

These were named in the job and **did** merge, so they are not waiting:

- `art/camera-feeds` (`5ee2a57`) through #111.
- `art/continue` (`3a20de2`) through #111.
- `art/showing-tool` (`bf9e746`).
- `art/night-dancers` (`53626b0`), then revised by `fix/night-obstacles` #129.
- `fix/party-flyer` #115, `fix/music-pass` #133, `fix/lockup-jingle` #136.

## What was looked at, and what was only read

Looked at, phone size 390×844:

- The live title (`live-title.png`).
- The live site with `?beat=evening:142&debug=1` (`live-beat-ignored.png`). It stayed on the title. The beat did not open. A debug strip did appear under the title, because `debug=1` is not limited to localhost (`src/game/90-input-shell.js` lines 89 and 122). Scene stayed empty.
- The same `index.html` as main, served locally, because the live site ignores `?beat=`: Day 2's gift, the night hall with the couple, the hallway with the jogger, the hallway with the vacuum, the bay with the sleepwalker, the escape office, and the security feeds (`local-*.png`).

Code only, not opened: the Continue tiles, the party flyer glow, the music (not heard), the showing tool (not run), ordinary guests' cones on the newest main, and the Croc Boys under the stage lights.

## PASSED

- Newest `origin/main` after `git fetch`: `b754cfd`.
- Live `index.html` byte-for-byte the same as that commit.
- Each ask above checked in `src/` or `tests/`, or marked report-only.
- Phone-size stills of the live title and of the night, office, and feed moments on that same file.
- Branch tips compared with `git merge-base --is-ancestor` for every job named in the thread.

## FAILED

- none of the checks this report set out to run. The NOT BUILT and PARTLY BUILT items are the findings, not failed commands.

## NOT ASSESSED

- A person playing the game.
- Hearing any of the music or the babble on a speaker or a TV.
- Re-running `npm test`, `tests/party-flyer.mjs`, or `tools/chapter-showing.mjs`.
- Whether every bubble from the 2026-11-28 checks 4 and 5 report is fixed. Only the Day 2 ↺ rewind was read in the code.
- Re-opening every watcher from PR #131 on this main. The fade function they failed on is still there. The night three were looked at and do draw their cones while he is far.
- The Continue screen's tiles. No save was on the browser.
- The Chapter 2 draft pictures. They are not in this build.

## GUESSED

- none. The "This one instead" message is only those three words in the saved thread. What the other choice was is not in the file, so it is not guessed here.

Docs match main: yes. This branch adds the report and the stills only.

Not yet played by a person.
