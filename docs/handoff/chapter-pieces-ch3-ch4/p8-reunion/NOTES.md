# The Reunion Dance (Chapter 4, piece 8): notes

**File:** `reunion.html` (one self-contained page: plain JavaScript, one canvas, no libraries, no network).
It starts from `startPiece(canvas, { onEnd })` and calls `onEnd({ won, passed: true, points })`. Opened on its own, it plays.
`TUNING` is the first thing in the file; `WORDS` comes right after it.
**Edit:** change `src/tuning.js` (TUNING, the four dances) or `src/words.js`, then run `node build.mjs`. The build copies in the shared ship UI (`ship-ui.js`), the approved yellow band, and the approved Squatch and Mops (`art-port/characters.js`).

## How it plays (plain words)

Squatch is back with Mom and Dad on a night dance floor at the Mars port. Mops is there too. There are four dances.

- **Each dance** is a few rounds of call and answer. The strip says **WATCH**: the leader dances a move (LEFT, RIGHT, UP, or SPIN) and a tone plays. Then it says **YOUR TURN**: tap the same moves, in the same order, **on the beat**. The music keeps the beat so you can feel it.
- **The joy bar** at the top starts half full. A move right on the beat is PERFECT (big gain), close is GOOD, the wrong move or a missed move costs, and a stray tap during YOUR TURN costs a little. Tapping during WATCH is free, so you can dance along. Fill the bar past the pass line at the end of the dance and you get hearts (1, 2 or 3). Empty bar and the dance flops.
- **Four dances that get harder:** 1) Mom leads, 3 moves, with picture hints, 3 steps a round. 2) Dad leads, 4 moves, 4 steps, no picture guide while you copy (you see each move only while they dance it). 3) Mom and Dad together, 8 half-beat slots, 5 steps. 4) Everyone, with Mops, faster, 6 steps, and no pictures: you play from memory. Each is faster than the last (76, 88, 96, 104 beats a minute).
- **Mom, Dad and Mops** look at him with warm heart eyes while he copies (they turn blue and wince when he misses).
- **Win:** dance 4 done. A family card: "ALL TOGETHER!", hearts, points, Mom says "Our Harry.", Mops says "Weeee-eenn-nnttt!". **Lose:** TANGLED UP! The next press of PLAY AGAIN restarts the dance he flopped on.
- **Skill:** timing on the beat, remembering up to 6 moves, and reading the leaders. Reason to retry: hearts and points (perfects, a combo bonus every 4, hearts left).

## Checks (`node test/run.mjs`, results in `test/results.txt`)

134 checks, all passing, on phone upright 390x844, iPad 1024x768 and phone sideways 844x390: the timing rules with no screen (a tap on the beat is PERFECT, the wrong move and a missed move cost, a stray tap costs, tapping during WATCH is free, each dance is harder); one canvas; no sound before the first tap; the start waits for GO; no console errors; SKIP is at least 44 px in a bottom corner and works at every phase (start, count-in, watch, your turn, between dances, win and lose cards): onEnd once with `{ won:false, passed:true, points:0 }`; every card waits for a button (Space and Enter do nothing); every button at least 44 px; text at least 14 px; no yellow anywhere except a waiting green button's pulse ring (pixel scan at many moments); a real touch tap on the beat counts; a whole game on the real clock with a sharp pretend kid wins; PLAY AGAIN and BACK TO THE STORY report right; a flop is reachable; the felt consequences (wince, blue cone, bar drop) show.

**Win rate** (`node test/sim.mjs`, the game's own rules with pretend players, first tries all the way through; `test/sim-results.txt`): typical kid **about 58%** (target about 6 in 10; the weakest spot is dance 4, where 24% of typical kids flop), sharp kid 99.6%, rough kid 0% on a first try (19.8% finish even with 10 replays), a button masher and a kid who does nothing both 0%. With PLAY AGAIN a typical kid finishes 100% of the time, after 0.7 replays on average. The pass line (75) and the penalties (12) are `TUNING.passMeter`, `lossMiss`, `lossWrong`. A real playtest should set them.

**Pictures:** `shots/contact-sheet-phone.png`, `contact-sheet-ipad.png`, `contact-sheet-sideways.png`, and every state in `shots/`. Re-make with `node test/shots.mjs`.

## Phones are slow: the timing allowances
- A move counts within 170 ms of the beat (`goodWindowMs`), 70 ms is PERFECT (`perfectWindowMs`).
- Every tap has 35 ms taken off (`inputLatencyMs`). If it feels early or late on Brian's phone, that is the number to change.
- The beat's ticks, music and tones are booked ahead on the sound clock, so they stay in time even if a frame is late.

## Rules from the brief, and how they're met
- Upright phone first (390x844); iPad, sideways (the strip sits in a right-hand panel) and mouse work. Desktop: the arrow keys or W A S D work as the move buttons (down or S is SPIN); Space and Enter never skip a card.
- Yellow only for "go here" and the waiting green button's pulse ring. Here nothing needs a "go here" hint, so there is no yellow at all except the ring. The move buttons are blue, pink, purple and orange.
- Nothing moves on by itself: GO, NEXT DANCE and the end cards wait for a tap. (Mom and Dad's short lines come and go during a dance.)
- SKIP is in the bottom-left corner, 44 px, and works at any moment until the end card, which has PLAY AGAIN and BACK TO THE STORY instead.
- One bubble at a time, over the one speaking. Squatch talks only to Mops and his family; on the win card he says "Best night ever!".
- Everyone who can see Squatch shows a visible eye: warm heart-eye cones from Mom, Dad and Mops; being seen is felt (the cones turn blue and wince on a miss, the bar drops).
- Squatch and Mops are drawn only by `drawSquatch` and `drawMops`. Mom and Dad are Squatch's drawing scaled up, as the repo does. No Squatch eyes in vents.
- All sound is Web Audio made in code, starting with the first tap (GO). Original tunes.
- Nothing from Chapter 1, the handshake or the title screen is touched. The repo was only read (origin main bf392fe).

## Differences from the core game
Brian's rule: we must not build two different games. These are the places this piece is not the same as the core game (the repo at origin main bf392fe), and who should change.

1. **The dance itself.** The core game's reunion dance (`src/game/40-ch4.js`, spot `dance`, line ~246, function `D6`) is four presses of a DANCE button plus the Baaa song. This piece is a rhythm game. *Piece should change?* No. **Core game should be updated** (the dance room in 40-ch4.js, the `D6` function): call this piece for the dancing and keep the song and "Ever since" card after it. If Brian prefers the four-press dance, drop this piece. **Brian's call; my recommendation: use this piece.**
2. **No disguise.** The brief says Squatch wears the disguise from Chapter 2 on; the core game's Chapter 4 has it off with the family. Piece draws him plain (`TUNING.disguiseOn: false`), same as the core game. *Piece matches the core. Brian's call if he wants the jacket* (flip `disguiseOn`). Pieces 1 to 4 (Chapter 2) correctly keep the disguise.
3. **Cones.** The core game turns all cones off on Mars (`DECISIONS.md` C14), while the Nov 16 decision (also in DECISIONS.md, line ~2519) makes cones yellow when he is inside. The brief says the only yellow is "go here". This piece shows warm heart-eye cones (C14's idea for Mops, extended to Mom and Dad). **Core game should be updated** (`docs/DECISIONS.md` C14 and the cone code in 40-ch4.js, the function `Ao`): say that the Mars family may keep a warm heart-eye cone, never yellow. Same call as piece 4's R1 note.
4. **Mom and Dad's words.** "Sweetie" is new; the core game's Mom says "Harry". **Piece should change if Brian dislikes it**; otherwise no change in the core is needed. Brian's call, recommendation: keep "sweetie" (it is Mom's voice; "kiddo" stays Mops's).
5. **Mom and Dad's looks.** Same as the core (`So` in 40-ch4.js, line ~745: Squatch's drawing at 1.15x and 1.25x), plus Mom's two pink bows. **Core game should be updated** only if the bows are liked: add the bows in `So`. Brian's call, recommendation: keep the bows, they tell Mom from Dad at small size.
6. **Buttons, speech bubbles, SKIP, end cards, pulse ring:** same shared ship UI as the core game (`ship-ui.js`) and the same end-card shape as pieces 1 to 4 (green PLAY AGAIN, white BACK TO THE STORY). No difference. The end-card titles are in capitals like the other pieces ("ALL TOGETHER!", "TANGLED UP!").
7. **The night port.** A proposed new place (dance floor, string lights, small CAKES stand), drawn in the core palette. It is not in `docs/locked-rooms` and not in the core game. **Core game should be updated** only if Brian likes it: add as a new room in 40-ch4.js after the reunion. Brian's call, recommendation: keep it for the dance and let the core game use the same stand and lights.
8. **Sound.** Original music made in code. The core game has its own songs (Joe's theme, the Suno songs). **Brian's call**: swap in the core game's music later; the groove's speed is `TUNING.dances[n].bpm`.
9. **Points.** This piece has its own points (a number). The core game keeps a 42-star economy; points only matter as a number to report. No change needed.
10. **Colours of the four move buttons** (blue, pink, purple, orange) are new, none of them yellow; the core palette's blues and pinks are used. No change needed.

## Weak spots
- It has not been played by a real 11-year-old on a real phone with real speakers. The 58% win rate is from a pretend player. Timing on Bluetooth speakers can be off; `inputLatencyMs` is the knob.
- Dance 4 is hard (24% of typical kids flop there) and from memory; if that is too sharp, lower `passMeter` or add a hint.
- The spin pose looks thin for a moment on small screens.
- Sideways phone is small; upright is the way to play.
- The night port art is new and unapproved.

## For the game's builder
- `drawSquatch(ctx, x, y, size, mood)` and `drawMops(ctx, x, y, size, mood)` can be swapped for the game's own. `window.SSQ_SEED` (a number) makes a run repeatable; `window.__rd` holds test hooks only.
