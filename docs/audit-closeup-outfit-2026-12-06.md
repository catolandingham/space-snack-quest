# Which close-ups draw clothes Squatch is not wearing (report only)

Brian, 2026-12-04: "It's just that shirt shouldn't show up in bar close up when he's stealing food or other scenes if he isn't wearing it."
The rule checked: every picture of Squatch, close-up or not, draws only what he has on at that moment.

- **Checked:** main `97c66c5` (Merge PR #186, 2026-12-06 3:45 PM PT), fresh clone, served locally by the repo's own test server (`tests/game-page.mjs`) with `SSQ_PORT_OFFSET=3900`, headless Chrome at 390x844 phone size.
- **No game code changed.** This branch adds only this report and its stills (`docs/audit-closeup-outfit/`). `docs/audit-shots` untouched. Snack Quest Chat's `fix/closeup-outfit` not touched.
- **Outfits used** (each moment played with each, set as `p.outfit` the way the repo's own tests do):
  - **no shirt**: top hat, shades, tutu on his body, boots (every spot covered, so nobody sees fur and the party plays normally);
  - **shirt**: top hat, shades, party shirt, boots;
  - **bare body**: top hat and boots only (fur shows, so guests stare and pull the alarm; reachable only for moments that open quickly);
  - **mustache**: bow, mustache, tutu, scarf (only for the catch moment, to check the face spot).
- **Why outfits were set, not dressed:** on main the dress-up still will not fill the meter without the shirt (`src/modules/dress-up.js` `meter()`: without the shirt it stops at three quarters, and GO needs it full). So in normal play he can only be without the shirt by losing it at the party. The "shirt no longer required" decision is not built on main yet.

## FAIL (6)

### 1. The bar snack-grab close-up: always the orange spotted shirt sleeve
- **Link:** `?beat=party:P6`, stand at the snack bar, GRAB · snacks, tap a snack.
- **Wore:** no shirt (tutu) / bare body / shirt.
- **Drew:** the orange spotted long sleeve with the fur cuff in all three.
- **Still:** `audit-closeup-outfit/fail-1-snack-closeup.png` (left to right: tutu, bare, shirt).
- **Code:** `src/modules/party-snacks-paw.js` `drawSnackPaw()`, called from `party-view.js` line 377. It never looks at the outfit.
- Snack Quest Chat is already fixing this one on `fix/closeup-outfit`.

### 2. The catch moment (the guard's hand on his shoulder, his startled face): his face pieces vanish
- **Link:** `?beat=party:P7`, run home through his door, stay in the guard's beam until caught.
- **Wore:** shades (no shirt and shirt runs) / mustache (mustache run).
- **Drew:** a frame before the moment, shades and mustache are on him. During the moment the wide-eyed head is drawn again over his face, and the shades or mustache are gone. The hat and the bow (head spot) stay.
- **Stills:** `fail-2-catch-before.png`, then `fail-2-catch-moment.png` (tutu, shirt, mustache).
- **Code:** `src/modules/catch-moment.js` `drawCatchMoment()`, lines 103-111. It clips to the head circle and calls `E.drawSquatch(..., { eyes: "wide" })` without the outfit, so the face spot is painted over.

### 3. The LOCKUP card: always plain fur
- **Link:** the same catch, then the LOCKUP card ("A guard saw him." / "Nice try, fuzzy.").
- **Wore:** tutu + shades + top hat + boots / shirt outfit / mustache outfit.
- **Drew:** Squatch behind bars in plain fur, the same in all three.
- **Still:** `fail-3-lockup-cards.png`.
- **Code:** `src/modules/lockup-pictures.js` `drawLockupPicture()`, given its Squatch drawer by `src/game/60-frame-draw.js` line 1459, which draws `Re(...)` with no outfit.
- This is a FAIL only for catches at the party, while he is dressed. Other chapters have no costume.

### 4. Truth or fib, the two picture buttons: plain fur
- **Link:** `?beat=party:P9`, then the cleanup finished (`finishCleanup()`), Mops goes home, and the talk runs until the TELL / FIB buttons.
- **Wore:** in the room at that same moment he still has the full outfit on (`fail-4-truth-room-same-moment.png`: tutu, shirt, bare body).
- **Drew:** both button pictures are plain fur Squatch, so they leave off everything he wears.
- **Still:** `fail-4-truth-or-fib.png` (tutu run, shirt run).
- **Code:** `src/modules/party.js` `askTruth()`, line 991: `art.squatch` is `e.drawSquatch` with no outfit. It is used by `src/modules/party-truth.js` `drawTellPicture()` (line 34) and `drawFibPicture()` (line 48).

### 5. The "There's more to find at the party!" card: the dance tile is plain fur
- **Link:** `?beat=party:P7`, run home, HIDE · bed, Mops sends the guard off, and the card opens (dance and octopus marked found).
- **Wore:** tutu / shirt / bare body (he is under the bed in costume).
- **Drew:** the dance tile shows Squatch in plain fur in the spotlight every time.
- **Still:** `fail-5-party-card-dance-tile.png`.
- **Code:** `src/modules/party-after-alarm.js` line 55 (`art.squatch` with no outfit), used by `src/modules/party-card.js` `PICTURES.dance` (line 73). The octopus tile's hint has a small plain Squatch too, at `HINTS.octopus` line 122. That one is read in code only, because in my run the octopus was found.
- These tiles are small icons. Brian may decide icons don't count; they are listed because the rule says every picture.

### 6. The little Polaroid (by his bed, in Mops's hoof, on the hall floor): always an orange shirt
- **Link:** the same P9 route as item 4, with the group photo joined (`shot.got`). After TELL, the Polaroid stands by his bed.
- **Wore:** tutu / bare body / shirt.
- **Drew:** the same tiny picture every time: a brown figure with an orange shirt block and no hat.
- **Still:** `fail-6-little-polaroid.png` (tutu, bare, shirt).
- **Code:** `src/modules/party-cleanup-art.js` `drawLittlePolaroid()`, lines 169-198. The comment says "one tall furry one in a shirt", and the shirt is fixed at `#ff8a3d`. It is called from `party-cleanup-draw.js` line 28 (on the hall floor), line 140 (Mops holding it up) and line 142 (by the bed). I saw the bed one in the game. The floor and held-up ones are the same function, read in code.

## PASS (draws exactly what he wears)

1. **The dance (full screen).** `?beat=party:P6`, DANCE in the spotlight. Tutu, shirt and bare body each drawn exactly, with his own paws and no sleeves when there is no shirt. The bare-body run had the outfit switched in after the dance opened, because bare fur gets him seen on the way. Still: `pass-dance.png`.
2. **The group photo Polaroid (full screen).** `?beat=party:P6`, first song ends, JOIN · photo, the click. All three drawn exactly. Still: `pass-group-photo.png`.
3. **The cleanup's Polaroid close-up (Mops picks it up).** `?beat=party:P9` with the photo joined, close-up opened by state. All three drawn exactly. Still: `pass-cleanup-polaroid.png`. Two notes that are not drawing FAILs:
   - The first tap step outlines his body, and Mops says "That's MY shirt." even when he has no shirt on (tutu or bare). After TELL, Mops says "Nice shirt." whatever he wore (`party-talk.js` line 260; both lines are needs-yes).
   - The Polaroid is drawn from what he wears at cleanup time (`wornNow`), not what he wore when the photo was taken, so a piece lost after the click would vanish from the photo.
4. **The conga line (group shot in the hall).** Second song, JOIN · conga. Tutu and shirt drawn exactly. Still: `pass-conga.png`.
5. **The octopus hug (in the hall).** Hug started by state. Tutu and shirt drawn exactly under the arms. Still: `pass-octopus-hug.png`.
6. **The costume going away (heap on the floor).** `?ch=1` with the party record set, the TV story played to its Now card, then the costume-away. The heap shows the tutu or the shirt, whichever was chosen. Still: `pass-costume-away-heap.png`.
7. **The fur alarm close-up (a guest's hand pulls FUR).** Seen once in the bare-body run: a guest's teal arm, no Squatch in it. The still was overwritten by a later run, and two later tries did not set the alarm off again.
8. **The Croc Boy singer cutaway** (`?beat=party:P3`), **the TV story** (`?ch=1`, Wookiee pictures) and **the Mop-Off** (`?beat=escape:mopoff`, the player is Mops): no Squatch in any of them. Still: `pass-no-squatch-croc-tv-mopoff.png`.
9. **The escape's food close-up** (`?beat=escape:food`). Only his bare furry paw shows at the edge. That is right: by then the costumes are gone ("No more costumes. Ever."). Still: `pass-escape-food-paw.png`.

**Count: 9 PASS, 6 FAIL.**

## NOT REACHED

- **Card night cutaway** (`?beat=evening:142`, the poker game). My run jumped to the walk back (`backway`) but never got through the door into the hall, where the cutaway starts; guards saw him in the hallway. Read in code only: `card-night-cutaway.js` is first-person from Bob's seat and draws Lou and the guard, no Squatch (its header says "no Bob body or arms"). Day 2 is after the costume is put away anyway.
- **The dress-up screen itself.** Not played; it draws the outfit being chosen (`dress-up.js` line 190, `drawOutfit`).
- **Mops lifting the hat off his head in the talk at home** (`party-talk.js` line 210) and **the hallway stare / vent tug**. In the room, read in code only: `party-view.js` lines 392-395 draw what he wears, minus the lifted hat.
- **The fur alarm close-up still** (see PASS 7).

## NOT ASSESSED

- Pieces lost in play (a cup knocks a piece off, the octopus's second hug, the alarm). Only whole outfits were tested; `lostPieces` was always empty.
- Chapter 1 pictures before the dress-up (morning, homework, beard pictures). He wears nothing then.
- The Hit Balloon side page (`hit-balloon.html`). It is its own page with its own `?outfit=` link, not Chapter 1.
- Other screen sizes, a real phone, sound.
- The live site (squatch.onrender.com). Beat links are off there, so everything was checked on a local copy of main `97c66c5`.

## How it was run

Scripts are on the box, outside the repo: `/workspace/closeup-outfit-work/s1.mjs` to `s7.mjs`. Several moments were reached by setting state the way the repo's tests do, not by a finger:
- the outfit itself;
- the photo joined;
- the cleanup finished;
- the cleanup Polaroid close-up opened;
- the octopus hug started.

Each is named above.

Not yet played by a person.
