# The Reunion Dance: every word, picture and story choice for Brian to approve

Everything below is **PROPOSED** unless it says it comes from the repo or the brief. The words live in `WORDS` at the top of `reunion.html` (source: `src/words.js`), just under `TUNING`.

## Words on screen (PROPOSED)

Speech bubbles (one at a time, over whoever is speaking). Squatch never speaks to anyone but Mops and his family, and here he says one line.
- PROPOSED: Mom, before dance 1: "Copy me, sweetie!"
- PROPOSED: Dad, before dance 2: "My turn! Keep up, Harry!"
- PROPOSED: Mom, before dance 3: "Together now!"
- PROPOSED: Mops, before dance 4: "All of us! One more!"
- PROPOSED: Mom, in a dance when he hits a move: "Yes!" / "Look at him go!"
- PROPOSED: Dad, in a dance when he hits a move: "That's my boy!" / "Perfect!"
- PROPOSED: Mom or Dad, when he misses or plays the wrong move: "Whoops!" / "Almost!" / "Try again, sweetie!"
- PROPOSED: Mops, now and then, in his own voice: "Baaa!"
- PROPOSED: after dance 1 (Mom): "Again! Faster!"
- PROPOSED: after dance 2 (Dad): "Wait till you see this one."
- PROPOSED: after dance 3 (Mom): "Mops, you too!"
- PROPOSED: win card, Mom: "Our Harry."
- PROPOSED: win card, Squatch (to Mops, a bubble over Squatch): "Best night ever!"
- PROPOSED (the brief's own word, REPO: it is Mops's word): win card, Mops: "Weeee-eenn-nnttt!"
- PROPOSED: lose card, Mom: "Shake it off, sweetie."
- PROPOSED: lose card, Mops: "Again, kiddo?"

Name tags on the bubbles:
- (repo) "Mops", "Mom", "Dad", "Squatch"

Cards, strips and buttons:
- PROPOSED: "GO" (start card)
- PROPOSED: "DANCE 1 OF 4" ... "DANCE 4 OF 4", then the leader: "MOM", "DAD", "MOM + DAD", "EVERYONE" (top bar: "DANCE 3 OF 4 · MOM + DAD")
- PROPOSED: the strip's titles: "GET READY" (the count-in), "WATCH" (they dance a move), "YOUR TURN" (you copy it)
- PROPOSED: the four move buttons: "LEFT", "RIGHT", "UP", "SPIN"
- PROPOSED: "Dance 1 done!" ... "Dance 4 done!"
- PROPOSED: "NEXT DANCE"
- PROPOSED: win card title: "ALL TOGETHER!" (capitals, like the other pieces' end cards)
- PROPOSED: lose card title: "TANGLED UP!"
- PROPOSED: "Points: 1550" (the word "Points" and the number)
- PROPOSED: "PERFECT" (floats up over the dancer when a move lands right on the beat)
- PROPOSED: "CAKES" (the small stand sign in the back)
- (brief) "PLAY AGAIN"
- (brief) "BACK TO THE STORY"
- PROPOSED: "SKIP"

## PROPOSED STORY (nothing here is settled in the repo; Brian decides each)
- PROPOSED STORY: The reunion dance is a rhythm game: Mom and Dad dance a move, Squatch copies it on the beat. The repo's own dance is four presses of a DANCE button plus a Baaa song. This replaces those four presses; the repo's song, the "Ever since" card and THE END card come afterwards in the story (piece 9 is the closing).
- PROPOSED STORY: The four dances: 1 Mom leads (3 moves, with pictures to follow); 2 Dad leads (4 moves, called one at a time); 3 Mom and Dad together (faster, 8 half-beat slots); 4 everyone, with Mops (faster again, no pictures: you copy from memory).
- PROPOSED STORY: Mom and Dad call him "Harry" and "sweetie". The repo has Mom saying "Harry? ...HARRY!" and "Eat up, Harry!". "Kiddo" stays Mops's word.
- PROPOSED STORY: Squatch has no goat disguise at the reunion (the repo's Chapter 4 has it off at the family). `TUNING.disguiseOn` flips it.
- PROPOSED STORY: a flopped dance (joy bar empty, or under the pass line at the end) ends on a TANGLED UP! card; PLAY AGAIN restarts that same dance, not the whole evening (`retryFromFlopped`).
- PROPOSED STORY: the family's warm heart eyes: while Squatch copies, Mom, Dad and Mops look at him with a small warm heart-eye cone. On a miss it turns blue and they wince.

## PROPOSED ART (nothing here is in docs/approved-art or docs/locked-rooms)
- PROPOSED ART: the night dance floor at the Mars port: moons, dunes, a small CAKES stand in the back, lamp posts, string lights (pink, blue, green, white), a checker dance floor that pulses on the beat.
- PROPOSED ART: the four move buttons: blue LEFT arrow, pink RIGHT arrow, purple UP arrow, orange SPIN arrow (no yellow, because yellow only means "go here").
- PROPOSED ART: the joy bar (a heart and a bar with a pass tick) and the call strip with dots.
- PROPOSED ART: the dance poses (lean left, lean right, hop, spin) made by moving the approved Squatch, Mom and Dad drawings; no new character art.
- (approved) Squatch and Mops come from `drawSquatch` and `drawMops`; Mom and Dad are Squatch's drawing scaled up (Mom with two pink bows), as the repo draws them.

## Sound (PROPOSED, all made in code, starts after the first tap)
- PROPOSED: a groove (kick, hat, bass) that speeds up each dance; a tone for each move when it is danced; a chime for PERFECT, a softer one for GOOD, a clunk for a wrong move, a thud for a miss, a heart sound for stars, a Baaa, a win and a lose jingle. Original; nothing copied.
