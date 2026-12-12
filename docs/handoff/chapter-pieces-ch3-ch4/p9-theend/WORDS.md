# THE END: every word, picture and story choice for Brian to approve

Everything below is **PROPOSED** unless it says it comes from the repo or the brief. The words live in `WORDS` (and the credits in `CREDITS`) at the top of `theend.html` (source: `src/tuning.js` and `src/words.js`).

The five pictures have **no words at all**. Nobody speaks, there are no bubbles and no captions, so all the words are on the buttons, THE END and the credits.

## Words on screen

Buttons and cards:
- PROPOSED: "NEXT" (green; goes to the next picture, five little dots show where you are)
- PROPOSED: "CREDITS" (green; on the THE END screen)
- PROPOSED: "PAUSE" / "PLAY" (white, bottom right, during the credits)
- PROPOSED: "SKIP" (bottom left; ends the piece at any moment)
- (repo) "THE END": the core game's last card (`src/game/40-ch4.js`, card id `end`, text "THE END")
- PROPOSED: final card title: "THANKS FOR PLAYING!" (capitals like the other pieces' end cards)
- PROPOSED (the brief's own word, REPO: Mops's word): final card, Mops: "Weeee-eenn-nnttt!"
- (brief) "PLAY AGAIN", "BACK TO THE STORY"

Words drawn inside the pictures:
- (repo) "CAKES": the family's stand sign (the repo's Crater Row stand)
- (repo) "GOATS" / "EAT" / "FREE": the menu in crayon, as the repo's "Ever since" card says ("the menu says, in crayon: GOATS EAT FREE")
- PROPOSED: a blue box with a "G" on it (the Guardians' box, no other words)

## The credits (PROPOSED; the [BRACKETS] are blanks for Brian to fill in, edit `CREDITS` in `src/tuning.js`)
- PROPOSED: title "SPACE SNACK QUEST"
- PROPOSED: "A game by" [YOUR NAME]
- PROPOSED: "Story" [NAMES]; "Art" [NAMES]; "Building the game" [NAMES]
- PROPOSED: "Starring": Squatch (Harry) [WHO GAVE HIM HIS VOICE]; Mops [WHO GAVE HIM HIS VOICE]; Mom [NAME]; Dad [NAME]; Zip and his pretzel ship [NAME]; And the guests of Stormtop Station
- PROPOSED: "Special thanks" [NAMES]
- (repo, word for word from `src/modules/credits-lines.js`) "Music" and "Sounds" lines: Joe's main theme, Brian's Suno songs, Kevin MacLeod's tracks and the Creative Commons line, Mops's hum, Kenney's Impact Sounds, the goat bleat, the party crowd, the voice samples. Kept as written because the licences ask for that.
- PROPOSED: closing title "Thanks for playing!"

## PROPOSED STORY (nothing here is settled in the repo; Brian decides each)
- PROPOSED STORY: the five pictures, in order, each looping until you tap NEXT:
  1. Crater Row, morning: Squatch sings out loud (musical notes rise), the guests of Stormtop Station sway, Mom and Dad watch from behind the CAKES counter. (From the repo's "Ever since" card: "Squatch sings out loud".)
  2. Mops mops the stand, badly: suds, a puddle, a robot guest slips (bump), Dad facepalms. (From the repo: "Mops mops the Cakes stand (badly)".)
  3. The crayon menu: GOATS EAT FREE. Mops sits eating a cake while Squatch draws on the board. (From the repo: "the menu says, in crayon: GOATS EAT FREE".)
  4. Zip's pretzel ship lands. Pretzels hop out to the crowd, the family waves. Zip is never shown, only his ship. (New; follows from the Chapter 2 ride.)
  5. Night: the family sits together; a note leaves a blue "G" box and floats up to the Stormtop dome on Jupiter, and a shooting star crosses. (New. It leaves the repo's open question "...Then who were the Guardians?" open, and does not say who the Guardians were.)
- PROPOSED STORY: Squatch has no goat disguise (the repo's Chapter 4 has it off). `TUNING.disguiseOn` flips it.
- PROPOSED STORY: everyone who sees Squatch has warm heart eyes, never a cone.
- PROPOSED STORY: SKIP in the credits ends the piece as "not won" (`won:false`); only BACK TO THE STORY reports `won:true`.
- PROPOSED STORY: the guests of Stormtop Station (teal, camera, backpack, stilt, octopus, robot) come back for the closing, as a thank-you to everyone met on the way. Station staff and bots are not shown.

## PROPOSED ART (nothing here is in docs/approved-art or docs/locked-rooms, except where marked)
- (approved) the six guests are the approved PNGs from `docs/approved-art/guests`, unchanged.
- (approved, from the ship trip) Jupiter with its Stormtop dome, Zip's pretzel ship and pretzels.
- PROPOSED ART: Crater Row in the morning; the inside of the stand; the crayon menu board; the landing field; the night rooftop. Drawn in the same style and palette.
- PROPOSED ART: the blue "G" Guardian box; the music notes; the little shooting star; the suds and puddle.
- PROPOSED ART: the credits' night-sky background and the small cast portraits (the approved art, redrawn at credit size).

## Sound (PROPOSED, all made in code, starts after the first tap)
- PROPOSED: a gentle music-box tune under the pictures (original), a note when he sings, a slip and a thud for the robot, a Baaa, a scribble for the crayon, a pop for each pretzel, a horn for Zip's ship, a chime on THE END, a star twinkle, a heart sound, a win jingle on the final card. Nothing copied.
