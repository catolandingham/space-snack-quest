# Night obstacles on main, read only

Checked commit: `345df9ccee84192e52a7ecb9b475ea12c0b51f48` (Merge pull request #115, party flyer).

No game code was changed. Play was the real game at 390×844, clock stepped by the game's own tick, pictures taken from the game canvas. Not played by a person.

`?beat=evening:42` opens at home, in bed, step `out`, goal "Squatch: sneak out the door". The slow-dancing couple is the next room, the main hall.

`?beat=evening:144` opens in the loading bay, step `back`, goal "Squatch: sneak home". The tiny vacuum is the next room, the hallway. The thing in the main hall after that is not a poker game.

The escape-week hallway obstacle was not checked.

## Worst first

1. **The night jogger blocks almost the whole hallway.** A straight walk at the height of the doors, and at three other heights, gets caught. Only the front edge of the floor stayed clear, and only at the start of his lap. The bay door itself sits in his cone for part of the lap. From the hall door his cone is not drawn.

2. **There is no card night on this walk.** The main hall on the way home has an orange worker at a vending machine (the midnight snacker). No cards, no table, no poker game.

3. **The tiny vacuum does not keep a beat.** It drives in a straight line, bumps the corner of its box, then picks a new straight line. A kid can see the line he is on. He cannot count a repeating rhythm.

4. **The slow-dancing couple is the clearest of the four.** Two people hugging, a steady sweep, and a way around. From the home door their cones are almost invisible.

The drawn cone matches where the game catches, for all four, within 4 pixels. Details under the table.

## The four

| | What a kid sees, no words | Cone vs the hallway robot and the party guard | Rhythm (measured) | A way through? | What looks wrong |
| --- | --- | --- | --- | --- | --- |
| 1. Slow-dancing couple, main hall, walk out | Two people holding each other, blue shirt and pink shirt, in the middle of the floor. On a phone they are small, and they still read as a pair. | Same opening as a guest cone (half 0.42) but shorter (length 130, not 210). Dashed grey, and it fills yellow while it is on you. Not the robot's bold cone. Not the guard's flashlight. Catch at 0.85 s (a person, not a robot). | Steady. The beams turn at 0.50 radians a second, exactly, for 13 s of samples. One full turn is 12.6 s. The second beam follows 1.6 s behind. | Yes, the whole turn. The hallway door was inside a cone in 0 of 22 samples. A walk from the home door to that door was not caught (2.7 s, feet ended on the door). The home-door spot was inside a cone in 3 of 22 samples, so standing in that doorway while a beam swings down can catch you. A path that stays safe for the whole turn exists. | Cones are almost invisible from the home door (drawn strength 0 and 0.08). A gold "?" sits over the one who has started to see you. Yellow dashes are on the hallway door, not on the couple. Feet at y 400. The floor line is y 300. They are not floating. |
| 2. Night jogger, hallway, walk to the bay | A small runner with speed lines. At night, on a phone, from the hall door, he is easy to miss, and his cone is not drawn at all (strength 0). | Same size as the hallway robot and the party guard: half 0.42, length 210. Dashed grey, yellow fill while it is on you. Not bold. Not a flashlight. Catch at the person's 0.85 s, card would say a tourist. | Steady. He flips at the ends of a fixed lane (x 400 to 660). Measured flips at 4.0 s and 8.25 s. One way is about 4.1 s. A full lap is 8.3 s. Not random. | Not always. Walks at y 300, 340, 400 and 480 were all caught (in 3.6 s, 3.1 s, 2.7 s and 3.7 s). Only y 540, the front edge, reached the right side without a catch (3.8 s), and that was at the start of his lap while he was running toward the bay. The bay door itself was inside his cone in 1 of 14 spots on the lap (about 0.6 s, maybe up to 1.2 s, of the 8.3 s lap). The hall door was not. There is no route that stays safe for the whole lap. | Feet at y 400. Hallway floor line is y 256. A run hop lifts him about 5 pixels. He is not on the wall. Yellow dashes are on the bay door, not on him. |
| 3. Tiny vacuum, hallway, walk home | A low white robot with a wheel, a blue lamp, and speed lines. It reads as a floor vacuum. His cone is hidden until you are close. | Wider and a bit shorter than the others: half 0.55, length 180 (robot and guard are 0.42 and 210). Same dashed-then-yellow drawing. The catch is different: he beeps once, spins for 1.1 s, then the alarm. Measured alarm at 1.1 s, one beep. A spot 70 pixels past the tip: no beep, no alarm. | Not a beat. In 12 s he drove straight for about 5 s, sat on the corner of his box bumping for about 1.5 s (stuck at x 666, y 509), then drove straight back for 4.5 s. Same every play. A kid can dodge the line he sees. He cannot time a lap. | Yes in this sample. 24 of 24 moments had a path. Neither door was inside the cone. A walk along y 340 from the bay end toward the hall was not caught (3.9 s). He stopped just short of the door trigger, so the door animation itself was not watched to the end. | Feet stay between y 435 and 509. Floor line is y 256. Not floating. When the cone is on you it is a solid yellow wedge. Yellow dashes for "go here" are on the hall door, not on the vacuum. |
| 4. Walk home through the main hall | Not a poker game. An orange worker in a grey suit stands at a vending machine on the back wall. He reads as someone getting a snack. | Same guest size: half 0.42, length 210. Dashed, then yellow. Catch at 0.85 s. The card names a worker. The beam is off for most of his cycle. | Steady. Quiet 2.8 s, a short warning 0.7 s, sweep 1.6 s, then repeat (5.1 s). A 6 s sample matched those lengths within the 0.25 s sample step. | Yes. 18 of 18 moments had a path. Neither door was inside the cone. The straight walk toward home was not caught. He is caught if he stands in the wedge: floor spot (500, 330) alarmed at 0.85 s. A spot on the open floor toward home (480, 540) was not seen for 1.3 s. | The middle of the beam points up the back wall. The low edge still reaches the floor (51 floor cells were inside it at one moment of the sweep). Feet at y 352. Floor line is y 300. He stands on the floor beside the machine. Yellow dashes are on the home door. |

## Does the cone match the catch?

The game draws a wedge. It catches when any part of Squatch's body is inside that wedge, then waits (0.85 s for a person, 1.1 s of spinning for the vacuum).

The drawn length matched the wedge the code asked for: couple 130 of 130, jogger 210 of 210, vacuum 178 of 180, snacker 210 of 210.

Standing along the middle of the beam, the distance where the catch turns off and the distance where the body leaves the drawn wedge were the same, to the 4 pixel step, for the couple, the jogger, and the vacuum (gap 0). The snacker differed by one step (4 pixels).

So a foot can sit past the tip and he is still caught, because his body reaches back into the wedge. A spot 70 pixels past the tip was not caught (couple, vacuum, and the snacker's open floor).

| Where he stood | Caught? |
| --- | --- |
| Couple, on the floor in the beam (feet y 421) | Yes. Alarm at 0.85 s. Witness dancer-a. |
| Couple, 70 pixels past the tip (feet y 540) | No. Seen on 0 of 26 frames. |
| Jogger, body in the 210 wedge | Yes. The body and the catch flip at the same distance (244 to 248 pixels from his eyes; the wedge ends at 210). |
| Jogger, walks at y 300, 340, 400, 480 | Yes. Caught in 2.7 to 3.7 s. |
| Jogger, walks at y 540 | No catch in 3.8 s. He reached the right side, not the bay door. |
| Vacuum, in the beam | Yes. One beep, spin 1.1 s, alarm at 1.1 s. |
| Vacuum, 70 pixels past the tip | No. Seen 0, beeped 0. |
| Snacker, floor cell (500, 330) during the sweep | Yes. Alarm at 0.85 s. |
| Snacker, open floor (480, 540) | No. Seen 0 for 1.3 s. |

## The two cones these were compared with

Hallway robot, in the daytime hallway (beat 37, the roll-up): wedge half 0.42, length 210, marked bold. That is the same size as the jogger and the snacker. The bold drawing is darker dashes and a pale fill, which the night cones do not use. His catch time in the code is 0.5 s. The cone was not on screen in the still, because Squatch was far and the game drew it at strength 0. The pixels of that bold cone were not sampled.

Party guard, the security officer who comes when the alarm rings: wedge half 0.42, length 210, but it is his flashlight. The beam starts at the light in his hand, not at his eyes, and it is a soft light, not a dashed wedge. Seen on screen during the alarm (the bell phase), in the main hall.

## Clips

Each clip is the real game at 390×844, one frame per 0.1 s of the game clock, 10 frames a second. A short walk that stays out of the cone, then he stands in it until the shout.

| Clip | Length | What it shows |
| --- | --- | --- |
| `clips/dancers-pass-and-catch.mp4` | 3.7 s | He starts by the plant, clear of the couple. At 3.2 s he is put in the beam. At 3.7 s they shout FUR! |
| `clips/jogger-pass-and-catch.mp4` | 2.8 s | He walks the front edge (y 540). At 2.3 s he is put in front of the runner. At 2.8 s the runner's ! comes up. |
| `clips/vacuum-pass-and-catch.mp4` | 3.0 s | He walks the back of the hallway. At 2.3 s he stands in the vacuum's beam. At 3.0 s the ! comes up. |
| `clips/snacker-pass-and-catch.mp4` | 2.0 s | He leaves the hallway door. At 1.5 s he stands in the sweep. At 2.0 s the worker shouts FUR! and runs for the alarm. |

## Handover

### PASSED

- Commit `345df9c` on main. Viewport 390×844. Game clock, not a hand-drawn film.
- Couple, jogger, vacuum, and the snacker who is actually on the walk home: glance, cone size, catch on the floor and past the tip, rhythm, and whether a path stays open.
- Party guard's flashlight, on screen, same alarm the hall uses.
- Hallway robot's cone numbers (half, length, bold), from the frame the game built.

### FAILED

- None of these checks was a pass/fail test of a change. The problems are in the table. The jogger is the one that will catch a kid who walks the obvious line.

### NOT ASSESSED

- The pixels of the hallway robot's bold cone. It was faded (strength 0) because Squatch was far. His 0.5 s catch time was read from the code, not re-timed by standing in the cone.
- The door-crossing animation after the feet reach the trigger. The couple's walk ended on the hallway door and was not caught. The jogger's safe walk ended on the front edge, not in the bay door. The vacuum and the snacker stopped just short of the trigger.
- The escape-week hallway obstacle. Skipped, as asked.
- The live site. These beats open on localhost only.
- The sound of the vacuum's beep. The game counted one beep. It was not listened to.

### GUESSED

- How long the bay door stays inside the jogger's cone: one spot on a 40 pixel grid, so about 0.6 s and not more than about 1.2 s of the 8.3 s lap.

Not yet played by a person
