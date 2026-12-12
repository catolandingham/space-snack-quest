# Chapter 2 end note

Decisions made without waiting for Brian. One line each, with the reason. His settled answers and the rulebook win. New words are marked PROPOSED.

Publish branch `cursor/ch2-retire-40b0`. Open `index.html`. The pieces live in `pieces/` and the rides in `ship/`, so publish the whole branch.

## Decisions

- Zip's pretzel ship is the ride off the gas stop. Reason: that is the settled Chapter 2 answer, and it matches the later decision that Leg 2 is Zip's hold.
- The crate goes on to Mars without them. Reason: settled. They watch it leave. They do not ride in it.
- Chapter 2 still opens with "They put us off here. This is the gas stop." Reason: that line was already in the game. The trooper line and the chili line are gone, because this opening does not show troopers or chili.
- The first sneak line does not name the crate. Reason: the crate is not on screen yet. A line must not name what the player cannot see.
- Mops writes the soup note, in the soup-note piece. Reason: settled. Squatch still must not be told that Mops wrote it.
- The pump bell replaces the song lure. Reason: settled. The bell stays in the picture.
- Dish Rush is Squatch washing and Mops cooking. Reason: settled. The chef hat, the oven and the pink sponge were already approved.
- The orders board uses dark ink for ORDERS, a dark marker instead of an orange NEXT, no second COOK button, and the hand stays off the tickets. Reason: those were the kitchen-board fixes in the brief. Orange and a second button looked like things to tap.
- Squatch is plain in Chapter 2. Reason: the Leg 1 crew rips off the goat disguise, and a skip or opening Chapter 2 without the ride does the same.
- Blorp's diner lines are still the old ones ("Don't rush me.", "*sniff* ...It's SPOTLESS!", "EEK! A Squatch near my soup!"). Reason: the settled line is "Sass-something", and it was not tied to one beat. Recommended: her first spoken line in the diner becomes "Sass-something", and the others stay until Brian picks.
- The gas stop, the diner and the kitchen still run, now from `src/game/25-capture.js`, and `src/game/20-ch2.js` is gone. Reason: Chapters 1, 3 and 4 still use the cones, the security call and the section restart that lived in that file, and the walk between the new pieces is not a module yet. Throwing that world away would remove the diner and the kitchen.
- Leg 2's cabin pictures still show the older gas-stop interior. Reason: the ride step boards Zip's ship and hands off. Rebuilding the cabin is the Leg 2 step.
- Soup is still 30 and the tank is still 30. Reason: the approved prices. Only the file that holds the sentence moved. Called out because the pin's file path changed. The numbers did not.

## Words

Kept, already in the game:

- "They put us off here. This is the gas stop."
- "Next stop: Phobos!"
- "The board says Phobos. Then Mars."
- "THE GUARDIANS FOUND ME IN SPACE!"
- "...Eat up, kiddo."

PROPOSED, new:

- "Past Rusty. Stay hidden, kiddo." Old first sneak line named the crate before it was on screen.
- "To Mars. It goes on without us." Said at the crate, which is labeled MARS.
- "It goes on without us." Said again on the lot after the sneak.
- "A pretzel ship. That's our ride." Said while the ship and its pretzel are on screen. The earlier wording "Zip's pretzel ship. That's our ride." named Zip, and Zip is not on screen yet.
- "Sass-something." Settled for Blorp. Not placed on a beat yet. Recommended for her first diner line.
- Goal chip while crossing the lot: "Squatch: cross the lot to the crate."

The soup-note piece, the pump-bell piece and Dish Rush keep the lines already in those side pieces ("Soup for the kiddo. And a note.", "I ring. You sneak, kiddo.", "Hurry, kiddo!", and the rest of each piece's own word list). Those piece lines were not rewritten here.

## Art

PROPOSED ART:

- Zip's pretzel ship on the boarding screen: orange hull, a pretzel, a blue window, a brown ramp, and a board that reads PHOBOS and MARS. Squatch and Mops on it are the game's own drawings.
- The crate in the sneak is labeled MARS.

Not new art: the orders board colors (dark ORDERS, dark marker, no orange NEXT). The locked room pictures were not changed. No new pose of Squatch or Mops was drawn.

Not yet played by a person.
