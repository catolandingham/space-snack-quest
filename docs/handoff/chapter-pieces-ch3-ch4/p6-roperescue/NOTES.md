# Rope Rescue (Chapter 3, piece 6): notes

**File:** `roperescue.html` (one self-contained page: plain JavaScript, one canvas, no libraries, no network, about 112 KB).
It starts from `startPiece(canvas, { onEnd })` and calls `onEnd({ won, passed: true, points })`. Opened on its own, it plays.
`TUNING` is the first thing in the file; `WORDS` comes right after it. Rebuild with `node build.mjs` (it copies the approved
rubber-band, the ship buttons, the approved Squatch/Mops art and the Mars planet from the ship-trip files into one page).

## How it plays (plain words)

On Phobos, Mops has floated up off the pad in the low gravity, and is drifting toward space. A gantry (two posts and a rail)
holds three hanging ropes. Squatch has to get up to Mops and catch him before the SPACE gauge fills.

- **Bounding up.** Touch where you want to go. Squatch bounds off the ground (the "go here" rubber-band loop shows where
  the first rope is) and grabs a rope when his hands touch it.
- **Swinging.** On a rope he is a pendulum: put your finger to one side of his hands and you push the swing that way.
  Put it above his hands to climb (the swing speeds up as the rope gets shorter), below to let rope out.
- **LET GO · rope.** The green button lets go. A dotted path shows where he will fly. In the air you can steer a little.
  If he touches another rope he grabs it, so you can hop from rope to rope. Catching Mops in mid-air gets a LEAP CATCH bonus.
- **Mops.** He drifts in a weaving path and rises faster as time goes on. He has a soft cone of sight. When he sees Squatch
  he gets hearts and paddles toward him a little (that is the felt result of being seen, and it helps you).
- **Win / lose.** Touch Mops and both float down, Squatch says "I'll always come get you." and Mops says "...I know, kiddo."
  Then the card: "Got him!", points, PLAY AGAIN, BACK TO THE STORY. If the gauge fills, Mops floats off: "Mops floated off!"
  with the same two buttons. Cards wait for a tap. Sound starts after the first tap.
- **Keyboard, for testing:** arrow keys steer, Space lets go.

## Checks (`node test/run.mjs`, results in `test/results.txt`)

**141 passed, 0 failed**, at phone upright 390x844, iPad 1024x768 and phone sideways 844x390: no console errors; SKIP sits
bottom-left and at many moments (start, standing, bounding, on a rope, flying, just as Mops is caught, win scene, cards) calls `onEnd`
once with `{ won:false, passed:true, points:0 }`; start and end cards wait (Space and Enter do nothing on an end card);
PLAY AGAIN restarts; every button at least 44x44; every word at least 14 px (the smallest is exactly 14); a pixel scan finds no
yellow except the go-here rubber-band loop and a waiting green button's pulse ring; no sound before the first tap.
Direct physics checks: one full swing takes 2π√(length/gravity); a rope keeps its length when nobody climbs; letting go keeps his speed;
gravity while floating matches TUNING; climbing shortens the rope and speeds the swing; the rail and side posts stop him; Mops's path
is the same for the same seed; he escapes if nobody catches him; he sees Squatch in his cone and paddles over. A finger-only bot
using real mouse and touch events won 7 of 8 seeded tries.

## Win rate (`node test/sim.mjs 3000`, results in `test/sim-results.txt`)

Pretend players with a delay, wobble, hesitation and sloppy release, first tries only, 3000 runs each:
**typical 62.9%** (the aim was about 6 in 10), careful 74.7%, rushed 41.5%. Average typical win takes about 13.5 s.

## Shots (`shots/`, `node test/shots.mjs`)

15 states at each size, plus `contact-sheet-phone.png`, `contact-sheet-ipad.png`, `contact-sheet-sideways.png`. I looked at all
three and fixed what I found (overlapping win-card words on the short sideways card, Squatch swinging outside the field, shots that
were all win cards).

## Rules from the brief: how each is met

SKIP bottom-left (44 px, white, same as pieces 1 to 4). End card with PLAY AGAIN and BACK TO THE STORY. Mops is the only one who can see
Squatch and shows a cone and hearts; Squatch talks only to Mops; no Squatch eyes in vents. Yellow only for go-here and the 3-second
pulse. Buttons 44 px or more, text 14 px or more. Web Audio after the first tap. All Squatch and Mops drawing goes through
`drawSquatch` and `drawMops`. Chapter 1, the handshake and the title screen are untouched, and the repo copy is unchanged.

## For the game's builder

Everything rule-related is in `rrMakeCore` (the physics and the win/lose), separate from drawing. Tuning values worth knowing:
`mops.rise` and `mops.easeSeconds` (how fast he leaves), `mops.catchRadius`, `push`, `climbSpeed`, `gravity`, `previewSeconds`.
Test hooks live on `window.__rr` (manual clock, leap, letGo, autoplay) and are harmless in the game.

## Differences from the core game

The rule: do not build two different games. Each difference below says what should happen.

1. **No yellow goal chip.** Core: a yellow `#ffcf33` chip, "Squatch: grab the rope from the cart" / "Squatch: throw the rope to Mops"
   (`src/game/80-hud.js`, `CH3_CHIPS` in `src/game/30-ch3.js`, keys `p4b` and `p4b:rope`). Pieces 1 to 4 and this one show no chip; this one
   shows a plain white hint pill, "Touch where you want to go". **Piece should not change.** The game's own chip will sit on top when plugged in;
   the builder should add a chip entry for this piece's goal ("Squatch: catch Mops") in `CH3_CHIPS`.
2. **Verb button wording.** Core uses "GRAB · rope" / "THROW · rope" tap spots in the world. This piece uses a green "LET GO · rope"
   button in the same VERB · thing style, and steering by finger. **Piece should not change** (the style matches); the core game
   should add "LET GO · rope" only if this piece replaces the single-throw rescue.
3. **Mops's cone colour.** Core cones turn yellow when Squatch is in sight (DECISIONS, 2026-11-22 cone rule). The brief says yellow is only
   for "go here" and the pulse ring, so this piece's cone is soft white, with hearts when he sees Squatch (the core's #48 hearts decision).
   **Core game should be updated** (cone fill, wherever the cone is drawn in `src/game/`), to a non-yellow colour, so cones look the same
   in every piece. Brian's call on which colour; recommendation: the soft white used here.
4. **Zip's ship colour.** Core draws it gold `#ffcf33`. Here it is orange, because gold means "go here" only. **Core game should be updated**
   (ship colour where Zip's ship is drawn in `src/game/`) to the same orange, or this piece reverts if Brian prefers gold.
5. **A rescue you can lose.** Core: a single throw that cannot be lost. Here Mops can float off. **Brian's call.** Recommendation: keep the lose
   (it is what makes the game a game) and keep the card friendly ("Weeee-eenn-nnttt...?"), with PLAY AGAIN right there.
6. **A different rescue.** Core: one rope on the cart, thrown to Mops. Here: a gantry with three ropes, swing and climb.
   **Brian's call.** Recommendation: keep this; it is the piece's whole reason to exist. If he wants the single throw, the cart rope is
   still drawn and could be the last step.
7. **Mops's start and eyes.** Core: floats in from the left edge, eyes closed. Here: rises from mid-pad, eyes open (so he can see
   Squatch). **Brian's call.** Recommendation: eyes open here; a floating Mops that can see you is what makes the cone make sense.
8. **Scene.** The core pad has the EDGE post and Zip's stand. Here: gantry (PROPOSED ART), landing ring, cart, Mars, Zip's ship. **Piece should
   change** if Brian prefers the core pad exactly; the gantry would then be added to the core scene instead.
9. **Rewards.** Core: 250 stars and a tally card (no capture). Here: points (300 for a win, plus 8 per second left, plus 150 for a leap catch).
   **Core game should be updated** only if the builder wants this piece to report points through `onEnd`'s `points`, which it does.
10. **Zip and the rovers.** Core: Zip yells "Rovers, cargo hold!" after the rescue. Not used here. **Core game keeps it**; the piece ends
    at the hug. Nothing to change.
11. **Movement.** Core uses tap-to-walk; this piece uses finger steering because it is a swinging game. **Brian's call**, recommendation: leave as is,
    the controls are explained by the coach ring and the hint.
12. **Same as the core:** the approved Squatch and Mops art, the cart, rope colours, Mars, green pill buttons, GO to start, white SKIP bottom-left,
    cards wait for a tap, sound only after the first tap, and the four repo lines.

Consistent with pieces 1 to 4: same shared ship UI, the same approved art, the same card layout, the same SKIP and GO, no chips,
and the same checks (SKIP at many moments, yellow scan, 44 px and 14 px, three sizes).

## Open for Brian

Every PROPOSED word, picture and story choice is in `WORDS.md`. The ones that decide how the game feels: lose or no lose (5), three ropes
or one (6), Mops's open eyes (7), cone colour (3), Zip's ship colour (4).

## Weak spots (honest list)

- **Nobody has played it.** Not a real person, not on a real phone, not with sound. The "typical" player is a model.
- **Skilled players may find it easy.** A finger-only bot won 7 of 8; careful players win about 3 in 4.
- **Sideways phone is small.** The 400x600 field is fitted to the screen's height, so the ropes and Squatch are small there.
- **Controls need discovery.** The coach ring and hint help, but steering by finger relative to the hands is new to a first-timer.
- **The dotted path makes aiming easier**, and **Mops's paddle toward Squatch** makes catching easier. Both can be turned down in TUNING if it proves too easy.
- **Rope re-grab:** if you drop straight down beside a rope, he can grab it again; a short cool-off (0.45 s) stops flicker but not every case.
