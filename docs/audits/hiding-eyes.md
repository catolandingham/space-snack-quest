# Where Squatch's eyes show when he is hidden

Played on main at `b754cfda70fcb3c2e58de650fb0c8206eec18528` (Merge pull request #144, TV volume), on a phone-sized screen, 390 by 844. Chapter 1 only, using `?ch=1` and the `?beat=` links, then normal play (walk, press the button, tap through lines). The old S scenes were not opened.

The rule this sweep used: his eyes should peek out whenever he hides in a plant, a crate, the mail room's mailbox slot, or behind a window. They should not show in a vent or a grille.

His eyes also blink. About every three seconds they close for a fraction of a second, then open in the same place. A blink still has the eye shapes, shut. That is not counted as a flicker below. A flicker means the eyes are gone, and the plant or the slot is empty, while he is still hidden.

A full-screen card ("You are Mops now", the cone lesson, the singer close-up) replaces the room. His eyes are not on screen then because the room is not on screen. When the room comes back, this note says whether the eyes came back with it.

Stills are cropped close and blown up. Phone size was 390 by 844.

## Failures

### 1. Day 2 loading bay plant: no eyes at all

The leaves stay empty from the moment he hides, through the robots rolling in, the talk, and the wait at the plant. They are still empty when the form picture closes and the room is back.

Link: `?beat=bay:sneak`, then HIDE · plant. Also checked from `?beat=bay:peek`, already in the plant, including the form close-up.

The eyes do not flicker on and off. They never appear. Speech bubbles pass by the plant. One bubble corner crosses the leaves. The eyes are not under it. The leaves are simply empty.

![Empty plant while the robots come in](hiding-eyes/bay-plant-empty.png)

![Still empty after the form](hiding-eyes/bay-plant-still-empty.png)

Note for the fixer: the eyes are drawn, and then the plant's own leaves are painted again on top of them, so the leaves cover the eyes. At the party the eyes are drawn after the leaves, which is why those show.

### 2. Lunch sneak, the stack of crates: no eyes

He hides in the crates on the way to the hallway. The front of the stack stays blank the whole time he is in it. No peeking eyes, and no ball showing in front of the crates.

How: `?beat=day2`, play through the morning to the lunch sneak, HIDE · plant (that one is fine, below), then on to HIDE · crate.

![Empty crates](hiding-eyes/lunch-crate-empty.png)

Note for the fixer: this hide draws him as a ball behind the stack, and does not draw eyes in the gap. The gap on the front of the crates stays empty.

### 3. Mailbox: eyes show, then vanish while he is still hidden

They show in the slot the whole time he is watching from the mailbox: the robots come back, they talk, the crate is opened and sent up. The eyes look left and right. A robot arm and a speech mark pass the mailbox. The eyes stay.

Then Mops leads the robots away. The slot goes empty. He is still hidden. The eyes do not come back in that moment.

Link: `?beat=pickup:sneak`. Walk around the mail-room wall to the mailbox (a straight walk up from the crate is blocked). HIDE · mailbox. Stay through the watch.

![Eyes in the slot](hiding-eyes/mailbox-eyes.png)

![Slot empty when Mops leads the robots away](hiding-eyes/mailbox-eyes-gone.png)

Note for the fixer: the eyes are only drawn during the watch itself. When the lead-away starts, that part ends and the eyes stop, while he is still hidden in the slot.

### 4. Eyes do show at a grille, in a round picture

They should not. The grille in the vent room itself stays empty (see the passes). Twice, a round picture pops up with his eyes behind two grey bars:

- Right after Mops turns the lamp on. The circle stays about two seconds, then it is gone. Link: `?beat=escape:lamp`, then LIGHT · lamp.
- Again after the note is signed. Same circle, about two seconds. Link: `?beat=escape:note`, write the note to the end.

![Eyes after the lamp](hiding-eyes/grille-eyes-lamp.png)

![Eyes after the note](hiding-eyes/grille-eyes-note.png)

Note for the fixer: this is a separate round picture drawn on top of the room, not eyes painted into the room's grille. The room's grille has none.

### 5. The big window: no peeking eyes

While the family looks at the big window, Squatch is a ball in the aisle behind the snack bar. The ball's own little eyes show, and they stay. His big peeking eyes never come up over the bar, and they never show at the window.

The "You are Mops now" card covers the picture for a moment. When the room comes back, the ball is there again.

Link: `?beat=evening:38`, HIDE · bar, then ROLL · ball, and stay through the window and the family at the bar.

![Ball behind the bar](hiding-eyes/window-ball.png)

Note for the fixer: this scene never asks for peeking eyes. It draws the ball on purpose. There is an old note in the scene about a PEEK · window that would raise his eyes over the counter. That button is not in the game.

## Passes

His eyes show the whole time he is hidden, except the short blink, and except when a full-screen card or close-up has replaced the room. When the room comes back, the eyes are there again.

| Place | How to open it | Eyes | Still |
| --- | --- | --- | --- |
| Party, middle plant, from the sneak through the welcome, the band, the dance, and into the flyer sneak | `?beat=party:P2`, HIDE · plant. Also opened already hidden with `?beat=party:P3`. The singer close-up replaces the room for a few seconds. When the hall returns, the eyes are back. | Yes. They blink. | ![Middle plant](hiding-eyes/party-middle.png) |
| Party, plant by the back wall | `?beat=party:P2`, walk to the back plant, HIDE · plant. Stayed while the guests looked. | Yes. They blink. | ![Back plant](hiding-eyes/party-back.png) |
| Party, flyer sneak, still in the middle plant | `?beat=party:P4`. He starts hidden. Stayed while the cones moved. | Yes. They blink. | ![Flyer sneak](hiding-eyes/party-flyer.png) |
| Party free play, middle plant | `?beat=party:P6`. In the full costume the plant does not offer a hide. Stand by the floor vent until it pulls one piece off, then HIDE · plant. | Yes. They blink. | ![Free play](hiding-eyes/party-free.png) |
| Party alarm, middle plant | `?beat=party:P7`, HIDE · plant. Stayed through the alarm. The eyes were still there after it calmed. | Yes. They blink. | ![Alarm](hiding-eyes/party-alarm.png) |
| What a blink looks like | Same plants as above. About every three seconds. | The eyes close, then open in the same place. The plant is not empty. | ![Blink](hiding-eyes/party-blink.png) |
| Peeking out his own door | `?beat=party:P1`, PEEK · door. This is his face in the doorway, not a plant. | His eyes show, including while the "Stay out of their sight!" lesson is up. The yellow ring crosses his forehead. His eyes stay. | ![Door](hiding-eyes/door-peek.png) |
| Day 2 lunch, the hall plant | `?beat=day2`, play to the lunch sneak, HIDE · plant. | Yes. They blink. Same look as the party plant. | ![Lunch plant](hiding-eyes/lunch-plant.png) |
| Night in the loading bay, the crate by the floor vent | `?beat=evening:143`. POST · mailbox, wait until the goal says hide, then HIDE · crate. Stayed through the pink sheet, a speech bubble, and the walk back. | Yes. They blink. The pink sheet covers the left eye for a moment as it flies to the vent, then both eyes are clear. | ![Night crate](hiding-eyes/night-crate.png) |
| Pickup day, inside his crate in the mail room | `?beat=pickup:knock`. He starts hidden in the crate while Mops knocks. | Yes, the whole time. They are small, in the dark gap under the lid. They do not flicker. | ![Mail-room crate](hiding-eyes/row-crate.png) |
| Cargo hold, inside the crate while the crew comes down | `?beat=pickup:hide`, HIDE · crate. Stayed while the crew walked up and through the "You are Mops now" card. | Yes. When the card goes away, the eyes are still in the crate. | ![Hold crate](hiding-eyes/hold-crate.png) |
| Under the desk | `?beat=escape:duck`, hide when the robot comes. He becomes a ball in the knee-hole. | No peeking eyes. The ball's own eyes show the whole time, and they do not flicker. The rule does not ask for peeking eyes under a desk. | ![Desk](hiding-eyes/desk-ball.png) |
| Under the bed after the party alarm | `?beat=party:P8a`. He is under the crate bed. | No eyes peek out from under it. The rule does not ask for eyes under the bed. | ![Under the bed](hiding-eyes/under-bed.png) |
| Vent-room grille, the room itself | `?beat=escape:wall`, and again at `?beat=escape:lamp` before the round picture, and `?beat=pickup:snip`. | No eyes in the grille. That is what the rule asks. | ![Empty grille](hiding-eyes/vent-grille-empty.png) |
| Night bay, rolled up beside the big vent | `?beat=escape:ball`, ROLL · ball. The grille is on the wall above him. | No eyes in the grille. The ball's own eyes show on the ball. | ![Ball by the vent](hiding-eyes/ball-by-grille.png) |
| Pickup day, standing near the big wall vent | `?beat=pickup:tovent`. He was on the floor by the vent. He did not go inside (see below). | No eyes in that grille. | ![Pickup grille](hiding-eyes/pickup-grille-empty.png) |

The pink sheet on the night crate, for the moment it covers one eye:

![Pink sheet over the left eye](hiding-eyes/night-crate-sheet.png)

## Could not reach

- **The loading-bay plant during an alarm at night.** On the night walk (`?beat=evening:142`) the plant is not a hide until an alarm is already going. This sweep did not start an alarm and still get him into the plant. The same plant, earlier in the day, is failure 1. The night crate next to the vent is in the pass table.
- **Walking into the big vent on pickup day.** `?beat=pickup:tovent` puts him on the floor near it. A straight walk did not take him inside. The grille, while he stood there, had no eyes. The escape night does go into that vent, and the room's grille has no eyes (pass table). The round picture that should not show eyes is failure 4.

## Handover

## PASSED

- Every Chapter 1 hide listed in the pass table, on main `b754cfda70fcb3c2e58de650fb0c8206eec18528`, phone size 390 by 844, sampled about every tenth of a second while he stayed hidden, including robots, cones, speech, and the outlines that came up.

## FAILED

- Day 2 loading bay plant: no eyes (failure 1).
- Lunch crates: no eyes (failure 2).
- Mailbox: eyes vanish when Mops leads the robots away (failure 3).
- A round picture of eyes at the grille, after the lamp and after the note (failure 4).
- Big window scene: no peeking eyes. He is a ball behind the snack bar (failure 5).

## NOT ASSESSED

- The night plant hide that only appears once an alarm has started.
- Going inside the big vent on pickup day. The grille next to him was checked. The walk in was not.
- Chapters 2, 3, and 4.
- A person has not played this.

## GUESSED

- A short close of the eyes, about every three seconds, opening again in the same place, is the blink and not a bug.
- A full-screen card or close-up is the room being replaced, not the eyes failing, when the eyes are back as soon as the room is back.

Not yet played by a person
