# Cones always on: Chapter 1 check

Report only. No game code was changed.

Checked on main `345df9c` (Merge pull request #115, party flyer), which is the squatch.onrender.com code. Every page was opened at phone size 390 by 844. The game clock moves in steps of 0.05 seconds, so times below are to the nearest step.

Brian's rule (2026-11-29): every watcher has a cone pointing the way they face whenever they are on screen. Busy (talking, teasing, working) makes the cone shorter. It is never gone. Walking right in front of someone gets you seen.

Two different failures showed up.

- **Gone.** The watcher is on screen and the cone is not drawn at all. Standing in front of the face does not catch Squatch.
- **Fades.** The cone is not drawn while Squatch is far from it. Walk up to the face and the cone comes back at full strength, and he is caught. Nothing was caught by a cone drawn at almost no strength. When a catch happened, the cone on the frames just before it was drawn solid (strength 1).

A yellow goal line, a question mark, or "zzz" is not a cone.

## Worst first

| Watcher | Where | Cone missing | Walk in front | Still |
| --- | --- | --- | --- | --- |
| Croc Boys (three, on stage) | Party, lights down, the whole time they play. `?beat=party:P6` and `?beat=party:P4` | The whole time they are up. In front of the singer: 0 cone frames in 3.0s (P6) and 0 frames in 2.5s (P4). Not a short gap. | P6 (the jump puts him in a full costume, which also means a cone would not count as seeing him): **not caught** in 2.4s. P4 (no costume): the band's own cone was still absent, and the **camera guest** caught him at 0.85s, because on the flyer sneak every other cone is drawn across the room. | [P6](audit-shots/cone-always/party-p6-band-no-cone.png), [P4](audit-shots/cone-always/party-p4-band-no-cone.png) |
| Bay robots, asleep | Night bay, the walk to the bin, until the loud post. `?beat=evening:142` | The whole visit. 6.0s watched, 0 frames with a robot cone. They are on screen, dim, with z's. | Not stood in their faces. **NOT ASSESSED** as a walk. There is no cone on them to be caught by until they wake. | [sleepwalker still also shows one](audit-shots/cone-always/sleepwalker-shut.png) |
| Sleepwalker, eyes shut | Same bin step | Eyes shut 3.2s of every 4.8s. Cone gone the whole shut. Over 6.0s: 88 shut frames with no cone. | **Not caught** in 2.0s standing in front of his face. Eyes open, in front: **caught at 0.85s**. | [shut](audit-shots/cone-always/sleepwalker-shut.png) |
| Lou at the vending machine | Night walk home through the main hall (step backhall) | Quiet 2.8s, then a warn 0.7s, then the cone sweeps 1.6s. Gone 3.5s of every 5.1s. Two loops (10.2s) standing beside him: cone on 63 frames, off 141, none at faint strength. | Quiet, in front of his face: **not caught** in 2.0s (0 cone frames). Mid-sweep, in the wedge: **caught at 0.85s**. | [quiet](audit-shots/cone-always/snacker-quiet.png) |
| Office robot in the doorway | Escape, "Robot! Duck!" `?beat=escape:duck` | The whole prompt, until Squatch hides. 1.0s in front of the door: 0 cone frames. | **Not caught** in 2.0s. | [door](audit-shots/cone-always/office-robot-door.png) |
| Two hall guests on pickup day | Pushing the crate through the hall. `?beat=pickup:push` | The whole push. 0.5s of drawing: 0 cone arcs. They wave at Mops. | They do not catch anyone. Squatch is not in this push (Mops is). Face-to-face as Squatch: **NOT ASSESSED**. | [guest](audit-shots/cone-always/pickup-guests.png) |
| Hallway robot that reads the crate label | Same push, in the hallway | The whole push. 0 cone arcs at the robot. | No catch path. It only reads the label. Face-to-face as Squatch: **NOT ASSESSED**. | [robot](audit-shots/cone-always/pickup-hallway-robot.png) |
| Pizza bot, eye just showing | Escape night, hallway on the way to the bay. `?beat=escape`, sneak step, hallway | Fully behind the boxes (3.4s) he is not on screen. At lean 0.45 his eye is on screen and the cone is still off (0 arcs). The cone turns on only once the lean passes 0.7. That visible gap is about 0.16s on the way out and 0.16s on the way back. | At lean 0.45, in front: **not caught** in 1.5s. Leaned out into the wedge: **caught at 0.55s**. | [eye out](audit-shots/cone-always/pizza-lean.png) |
| Alien worker on the ramp (Dot placed; Bob and Lou use the same fade) | Bay, climbing into the ship. The goodbye itself was not played. One worker was placed at fade 0.35, which that climb passes through. | Cone is omitted while the fade is 0.5 or less. From fade 0.5 down to almost gone is about 0.6s at their walk (150 pixels a second). At 0.35 he is still visible and the cone is off (0 arcs). | **Not caught** in 1.5s standing in front. | [ramp](audit-shots/cone-always/worker-ramp.png) |

## Cone comes back if you walk up

These watchers are on screen with no cone while Squatch is far. The cone is not faint: it is not drawn. Walk into the face and it draws at full strength, and he is caught. Caught times are the game clock.

| Watcher | Where | How long the cone was gone | Walk in front | Still |
| --- | --- | --- | --- | --- |
| Party guests (teal, stilt, robot, octopus, backpack, camera) | P2, standing in his doorway. `?beat=party:P2` | The whole 2.0s watched (0 of 40 frames each). | Teal: **caught at 0.85s**. Cone then at strength 1, length 210. | [doorway](audit-shots/cone-always/party-p2-guests-no-cone.png) |
| Bartender | P2, no costume. Same link. | 0 of 15 frames from the doorway (0.75s). | **Caught at 0.85s**. | [far, on P6](audit-shots/cone-always/party-p6-bartender-far.png) |
| Lunch watchers (teal, camera, backpack, stilt) | Lunch sneak, beat 25, his doorway. A bare `?beat=25` does nothing on localhost; the chapter's own beat jump was used (that is what `?beat=25` does on a preview host). | 1.5s, 0 of 30 frames each. | First watcher: **caught at 0.85s**. Cone at strength 1. | [doorway](audit-shots/cone-always/lunch-far.png) |
| Dot and Bob at work | Hallway, beat 29. `?beat=bay:hallway` | The farther one was not drawn (show 0). The nearer one was drawn at full strength. Mops's warm cone was at strength 0.31 and does not catch Squatch. | In front of the near cone: **caught at 0.60s**. | [near cone is on](audit-shots/cone-always/bay-atwork.png) |
| Slow-dancing couple | Night hall, step nighthall | 1.5s far away: 0 of 30 frames. | Standing near them draws the cone. Holding still inside the sweeping beam long enough to be caught: **NOT ASSESSED**. | [far](audit-shots/cone-always/dancers-far.png) |
| Night jogger | Hallway, step nightway | 1.5s far: 0 of 30 frames. | **Caught at 0.85s**. | [far](audit-shots/cone-always/jogger-far.png) |
| Vacuum | Hallway, step backway | 1.5s far: 0 of 30 frames. | Cone draws when he is near. Alarm at **1.10s** (it beeps and spins first). | [far](audit-shots/cone-always/vacuum-far.png) |
| Hallway robot, beat 37 | Evening hallway, the dodge. `?beat=evening:37` | Off screen for the 2.0s wait. Once his body is in the picture and Squatch is far, the cone is still not drawn: 16 frames (0.8s) in one pass. The still is him half through the door. | Face-to-face catch: **NOT ASSESSED**. | [door](audit-shots/cone-always/hallway-robot.png) |
| Any ordinary person while Squatch is hidden or rolled up | Measured on teal at P2, standing inside the wedge, then hidden in the same spot | Standing: cone on 8 of 8 frames. Hidden: cone on 0 of 20 frames (1.0s). It stays off the whole time he is hidden. | Stand back up in the wedge and the cone returns. The guest catch above is **0.85s**. | same doorway still |

Isfred, on the stage at P2, was the exception in that doorway test: his cone was drawn all 40 frames, because that look reaches the door. He was not checked from the far left of the hall.

## Passes

| Watcher | What was seen |
| --- | --- |
| Party guards | Alarm search, `?beat=party:P7`. Beam on 60 of 60 frames over 3.0s. None at faint strength. The still shows the beam. A fresh walk was not separated from the alarm, which is already running when that link opens. |

## NOT ASSESSED

- Evening family at the window (dad, mom, kid, and the other guest) during the storm.
- Closing time (P8b), where the game draws no cones on purpose while people leave.
- The peek from his door (P1), which draws only the one teaching cone.
- Bay robots, Isfred, and the three workers during the played talk and the goodbye. At the sneak link they are not drawn (robots `show` false, Isfred and the workers off the picture). The ramp row above is one worker placed at the fade the goodbye uses, not the goodbye played through.
- Office robot once he is inside, dusting. The doorway gap is assessed. The inside cone and whether it catches were not.
- Escape night robot on patrol, the day robots in the bay, and the guard who comes in after an alarm there.
- Pickup-day robots in the bay, and the two passengers who board.
- Hallway robot (beat 37) and the dancing couple: face-to-face catch, as noted in the table.
- Asleep bay robots: face-to-face walk.
- Isfred from a corner his stage cone does not reach.
- Day 1 at home (morning, song, homework). No catcher is in those beats, and they were not opened.
- Older lobby scenes in the old chapter files. They are not on the chapter that `?beat=` opens.
- Anything past Chapter 1.

## GUESSED

- The ramp's 0.6s is the fade band (half strength down to almost gone) at 150 pixels a second. The goodbye cutscene was not played.
- The pizza bot's visible gap (about 0.16s each way) is from the lean numbers. One frame, lean 0.45, was looked at: the eye is on screen and the cone is not.
- On P6 the costume blocks being seen even if a cone were there. The "not caught" on that link is not only the missing band cone.

## PASSED

- The rows above, on main `345df9c`, phone viewport 390 by 844, by reading the cones the game drew each frame and by standing Squatch in front for about 2 seconds of game time.

## FAILED

- The "Worst first" table. The "Cone comes back" table fails "never gone" and passes "walking in front gets you seen," except the two walks marked NOT ASSESSED.

Not yet played by a person
