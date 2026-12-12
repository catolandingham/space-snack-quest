# THE END (Chapter 4, piece 9): notes

**File:** `theend.html` (one self-contained page: plain JavaScript, one canvas, no libraries, no network; the six approved guest pictures are packed inside).
It starts from `startPiece(canvas, { onEnd })` and calls `onEnd({ won, passed: true, points })`. Opened on its own, it plays.
`TUNING` is the first thing in the file, then `CREDITS` (the list Brian fills in), then `WORDS`.
**Edit:** change `src/tuning.js` (TUNING and the CREDITS list) or `src/words.js`, then run `node build.mjs`. The build copies in the shared ship UI, the approved yellow band, the approved Squatch and Mops, and the ship trip's Jupiter, dome, pretzel and Zip's ship.

## How it plays (plain words)

It is not a game: it is the end of the story. There is no win or lose and nothing to fail.

1. **Five pictures, wordless.** Each loops until you tap **NEXT** (five dots show where you are). Things in each picture answer a tap (nothing is needed to go on):
   1. *Crater Row, morning.* Squatch sings; musical notes rise; the guests sway; Mom and Dad watch from the CAKES counter. Tap Squatch to sing louder; tap a guest and they hop and a heart pops.
   2. *Mops mops the stand, badly.* Suds, a puddle; a robot guest slips and Dad facepalms. Tap Mops for a head-butt (Baaa).
   3. *The crayon menu.* GOATS EAT FREE. Mops eats a cake while Squatch draws. Tap the board to add crayon stars.
   4. *Zip's pretzel ship lands.* Pretzels hop out to the crowd; the family waves. Zip is never shown. Tap the ship to drop more pretzels (and honk).
   5. *Night.* The family sits together; a note leaves a blue "G" box and floats up to the Jupiter dome; a shooting star crosses. Tap the sky for another star.
2. **THE END** over the last picture. It waits for a tap on **CREDITS**.
3. **The credits** roll up by themselves (a drag with a finger or mouse scrolls them; PAUSE holds them; SKIP is always there). They include the cast with small drawn portraits (Squatch, Mops, Mom, Dad, Zip's ship, and the six guests). Everything in [BRACKETS] is a blank Brian fills in (`CREDITS` in `src/tuning.js`).
4. **THANKS FOR PLAYING!** card with PLAY AGAIN (back to picture 1) and BACK TO THE STORY (reports `{ won:true, passed:true, points:0 }`). It waits for a tap.

## Checks (`node test/run.mjs`, results in `test/results.txt`)

209 checks, all passing, on phone upright 390x844, iPad 1024x768 and phone sideways 844x390: no console errors; one canvas; no sound before the first tap; nothing moves on by itself (picture 1 and the THE END screen still there 20 s later; each picture loops without moving on); Space and Enter do nothing anywhere; SKIP is 44 px or more in a bottom corner, on the pictures, THE END, and the credits (bottom left; PAUSE is bottom right and they do not overlap), and at every stage calls `onEnd` once with `{ won:false, passed:true, points:0 }`; tapping a hot spot in every picture reacts; the credits roll, pause, play, drag, finish, and the card arrives and waits; PLAY AGAIN returns to picture 1; BACK TO THE STORY reports right; every button at least 44 px; every text at least 14 px; no stray yellow (see below); Squatch and Mops are drawn only through `drawSquatch` and `drawMops`; no network calls in the code. **No win rate, because it is not a game.**

**Pictures:** `shots/contact-sheet-phone.png`, `contact-sheet-ipad.png`, `contact-sheet-sideways.png`, and every state in `shots/`. Re-make with `node test/shots.mjs`.

## Rules from the brief, and how they're met
- Upright phone first; iPad, sideways (NEXT sits in a right-hand panel) and mouse work.
- **Yellow:** only the waiting green button's pulse ring. **One caveat to decide:** the approved guest pictures have mustard yellow on them (the stilt guest's shirt, the robot's screen dots, the octopus's little crown) and they appear in picture 1, 2, 4 and the credits. The pixel scan skips the guest pictures and tests for yellow everywhere else. I did not recolour approved art. Jupiter's stripes are orange, not yellow.
- Nothing moves on by itself: no picture, THE END or card advances without a tap. The credits do roll by themselves, as credits do, but never end the piece: the card waits.
- SKIP is in the bottom-left corner, 44 px, at all times until the final card, which has PLAY AGAIN and BACK TO THE STORY instead. The brief gives no other end-card exception for THE END.
- No speech, no bubbles: the whole piece is wordless pictures. Squatch talks to no one.
- Everyone who can see Squatch shows a warm heart eye (above them): Mom, Dad, the guests, Mops. Nobody is hostile, so being seen is a heart.
- Squatch and Mops are drawn only by `drawSquatch` and `drawMops`. No Squatch eyes in vents.
- All sound is Web Audio made in code, starting with the first tap (NEXT). Original tune.
- Nothing from Chapter 1, the handshake or the title screen is touched. The repo was only read (origin main bf392fe).

## Differences from the core game
Brian's rule: we must not build two different games. These are the places this piece is not the same as the core game (the repo at origin main bf392fe), and who should change.

1. **THE END card.** The core game ends with a "THE END" card (`src/game/40-ch4.js`, card id `end`, line ~701), after a tally and a final panel. This piece makes THE END a picture, then credits, then a card. **Core game should be updated** (40-ch4.js, the `ever` card at line ~697 and the `end` card at line ~701): use these five pictures in place of the "Ever since" text card, keep THE END, then roll the credits. Brian's call, recommendation: use this piece, and keep the core game's tally just before it.
2. **The credits.** The core game's credits are on the title screen (`src/modules/credits.js`, lines in `credits-lines.js`). This piece reuses the lines word for word (Music and Sounds) and adds a cast list and blanks. **Core game should be updated**: add the cast list and the "A game by" blanks to `credits-lines.js` so there is one list, not two. Brian's call; recommendation: one shared list.
3. **A note from the Guardians' box floats to Jupiter** (picture 5). New story; the core game leaves "...Then who were the Guardians?" open and has Squatch not know Mops is the Guardian. This piece does not say. **Piece should change** if Brian wants the question fully open (swap the note for the "G" box alone). Brian's call, recommendation: keep it (it shows they are still there, without a reveal).
4. **No disguise**, as the core game's Chapter 4 has it with the family (`TUNING.disguiseOn: false`). The brief says disguise from Chapter 2 on. *Piece matches the core.* Brian's call.
5. **Cones.** The core game turns cones off on Mars (`docs/DECISIONS.md` C14) and the Nov 16 decision makes cones fill yellow. This piece shows warm heart eyes and never yellow, since the brief says yellow only means "go here". **Core game should be updated**: C14 and the cone code in 40-ch4.js (function `Ao`), to match.
6. **Zip.** Zip is never shown, only his pretzel-orange ship (the repo's gold box ship is not used). *Piece matches the ship trip.* If the core game shows Zip in the ending, **core game should be updated** to leave him off. Brian's call.
7. **The guests.** The approved guest pictures are used unchanged; they appear in the credits as a cast row. Same look as the core game. No difference.
8. **Buttons, SKIP, end cards, pulse ring:** the shared ship UI, same as pieces 1 to 4 and the core game. The final card is in capitals ("THANKS FOR PLAYING!") like the other pieces' end cards.
9. **New places.** Crater Row in the morning, the inside of the stand, the crayon menu, the landing field and the night roof are PROPOSED ART, drawn in the core palette; not in `docs/locked-rooms`. **Core game should be updated** only if Brian likes them. Brian's call, recommendation: keep.
10. **Sound.** An original music-box tune. The core game plays Joe's theme at heart moments (DECISIONS, Nov 16). **Core game should be updated**: play Joe's theme under the credits, and drop the music box. Brian's call.
11. **Points.** None (0), because the core game keeps its own star count.

## Weak spots
- It has not been looked at by Brian or played by a real kid on a real phone.
- The new rooms are simple pictures; picture 4 (Zip's landing) and picture 2 (the slip) are the busiest on a small screen.
- The credits' pace (42 px a second) is a guess; `TUNING.creditsSpeed` changes it.
- The approved guests' mustard yellow is the one caveat to the yellow rule (above).

## For the game's builder
- `drawSquatch(ctx, x, y, size, mood)` and `drawMops(ctx, x, y, size, mood)` can be swapped for the game's own. `window.__te` holds test hooks only.
