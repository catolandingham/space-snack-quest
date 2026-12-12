# Zip's Riddles (Chapter 3, piece 5): notes

**File:** `zipriddles.html` (one self-contained page: plain JavaScript, one canvas, no libraries, no network, about 115 KB).
It starts from `startPiece(canvas, { onEnd })` and calls `onEnd({ won, passed: true, points })` exactly once (from SKIP or
BACK TO THE STORY). Opened on its own, it plays. `TUNING` is the first thing in the file, then `RIDDLES` (the one list
Brian edits), then `WORDS`. Every word, picture and story choice is in `WORDS.md`.

## What the repo says (read only, origin main bf392fe; nothing in it was changed)

- Zip is a raccoon with a pretzel stand on Phobos, drawn as `c2` in `30-ch3.js` (grey, red Z patch, striped tail, mask).
- At the stand Squatch hides in a barrel; Zip's sight calls security (DECISIONS R93; `pf("zip")` then `sSec("zip")`).
- Zip's price for the ride is a job: "Sure, if you help me first. My star map's locked in the old temple." (`30-ch3.js` s6).
- `docs/BRIAN-ASKS-OPEN.md` O21 asks if a riddle can repeat. Squatch talks to no stranger ("I'll do the talking": Mops).
- The brief adds the rest: riddles, 60+ of them, the echo riddle, and "Whoa! A Squatch! ...Pretzel?".

## How it plays (plain words)

1. **Four cards, each waits for a tap.** Zip: "Whoa! A Squatch! ...Pretzel?" (he sees Squatch, a "!" pops, and a pale blue
   eye-cone shows he's looking at him). Mops: "He's with me. We need a ride to Mars." Zip: "Mars? Maybe! Beat my riddles
   first." Zip: "Wrong answers get LOUD. That rover hates LOUD."
2. **A riddle.** Zip asks it in his speech bubble. Squatch can't talk to strangers, so **Mops answers** for him. Three
   buttons: pick the right one for **1 pretzel**. Or tap **TYPE IT · 2×** and build the answer from letter tiles (the
   answer's letters plus three decoys; a real keyboard works too) and tap **SAY IT** for **2 pretzels**.
   There is a 20-second bar for each riddle; it only runs while a riddle is open and ticks in the last 5 seconds.
3. **Wrong answer or the bar runs out = a strike.** Zip gets LOUD, the sleepy rover on the pad creeps closer, its red sight
   cone swings toward Squatch, and one of the three lights at the top goes red. After a wrong answer Zip gives the right one
   ("It was a goat!"). **The third strike: the rover sees him.** Red flash, shake, alarm, "!", then the lose card (after a tap).
   **Three right answers in a row cool one strike** so a good streak earns a life back.
4. **Ten pretzels wins.** The win card has Zip's own repo line.
5. **Each game is 16 riddles from a bank of 81** (26 easy, 37 medium, 18 hard; 4 easy first, then 7 medium, then 5 hard). Nothing
   repeats inside a game, and PLAY AGAIN starts a different set (and goes straight to a riddle, skipping the intro).
6. **The echo riddle** ("I speak without a mouth and hear without ears...") is in the bank once. When it comes up, Zip
   teases himself first: "Ugh, the echo riddle? So obvious! Come on, Zip. ...Fine. Here it is." Then the answer gets its own
   happy / wrong / out-of-time lines.
7. Points: 100 per pretzel plus up to 60 for speed, 100 per strike left, 200 for a win; 50 per pretzel on a loss.

## Win rate (`node test/sim.mjs 6000`, results in `test/sim-results.txt`)

The game's own rules with pretend players, first tries, 6000 games each:
| Pretend kid | Wins | Notes |
|---|---|---|
| **typical** (knows ~86% easy, 60% medium, 34% hard; sometimes types) | **63.8%** (target about 6 in 10) | ~9.4 riddles, ~86 s, 0.4 clock run-outs |
| careful (95 / 80 / 55%) | 96.2% | |
| rushed (80 / 50 / 26%, guesses fast) | 26.3% | |
| slow (same odds, uses the clock) | 29.0% | 1.6 clock run-outs a game |

The riddle bank never ran out in any game. The pretend kid is a rule of thumb, not a real 11-year-old.

## Checks (`node test/run.mjs`, results in `test/results.txt`)

**248 checks, 0 failed**, at phone upright 390x844, iPad 1024x768, phone sideways 844x390, plus a mouse run and a turn of the
phone in the middle of a game: no console errors; SKIP at many moments (cards, asking, typing, reply, rover close, end scene)
calls `onEnd` once with `{ won:false, passed:true, points:0 }`; cards wait for a tap and Space and Enter do nothing on the
end card; every button at least 44x44; every word at least 14 px; a pixel scan finds yellow only on a waiting green
button's pulse ring (never anywhere else); typing, picking and the keyboard; Mops-answers; the rover stages; win, lose by
rover and lose by clock reachable; PLAY AGAIN restarts and gets different riddles; BACK TO THE STORY reports the result;
the bank has 60+ riddles, one right answer each, the echo riddle once, typing accepts "a/an/the", plurals, and the alternates.

## Pictures

`shots/contact-sheet-phone.png`, `-ipad.png`, `-sideways.png` (and every state in `shots/`). Re-make with `node test/shots.mjs`.

## Rules from the brief, and how they're met

1. One file, `startPiece(canvas,{onEnd})`, TUNING at the top. 2. Everything marked PROPOSED in `WORDS.md`.
3. SKIP: bottom-left corner, 64x44, white. The end card has PLAY AGAIN and BACK TO THE STORY instead.
4. Cards wait for a tap; Space/Enter never skip an end card. 5. Squatch says nothing to Zip; Mops answers.
6. **Anyone who can see Squatch shows it:** the rover has a red sight cone that swings to him as the strikes build, and Zip
   has his own pale blue eye-cone (friendly). Being seen has a felt cost (a strike, red flash, shake, alarm, the lose card).
   No Squatch eyes anywhere; the only parts of him drawn are in `drawSquatch`.
7. **Yellow only on the pulse ring** of a green button that waited 3 seconds (tested by pixel scan). The repo's gold cone,
   gold lights and gold ship/sign are red/white and pretzel orange here.
8. Buttons at least 44 px, text at least 14 px. 9. Sound is Web Audio, made in code, and starts after the first tap.
   Also `startPiece(canvas,{onEnd, sound:false})` keeps it silent (see Differences).
10. `drawSquatch` and `drawMops` are each defined exactly once (the build stops if not): the approved Chapter 2 look.
11. Nothing from Chapter 1, the handshake or the title screen is touched. The repo was only read.

## Differences from the core game (so we don't build two games)

Key: **PIECE CHANGES** = I should change the piece; **CORE SHOULD CHANGE** = update the repo to match; **BRIAN'S CALL**.

1. **Zip sees Squatch and is friendly; no security call.** The repo (DECISIONS R93; `30-ch3.js` `c2`/`pf("zip")` then
   `sSec("zip")`, also `20-ch2.js` `pf` around line 1676) has Squatch hide in the barrel and Zip's sight summons security.
   The brief's "Whoa! A Squatch! ...Pretzel?" says otherwise. **BRIAN'S CALL.** Recommendation: the core adopts the friendly
   first look at the stand (Zip gasps, offers a pretzel) and keeps security for rovers and the other guards.
2. **Riddles come before the temple deal.** The repo goes straight from the ask to Zip's temple job (`30-ch3.js` s6), and
   older `docs/STORY-DECISIONS.md` says the right riddle answer turns on the temple laser. This piece ends on the repo's exact
   line ("Sure, if you help me first. My star map's locked in the old temple."), so it hands off cleanly. **BRIAN'S CALL**
   on where the riddle sits (recommend: before the temple job, as built).
3. **Rover cone and lights are red/white here; the repo draws gold** (`30-ch3.js` `h2`, lines ~718, 730, 734:
   `rgba(255,207,51,.26)` and gold lights). **CORE SHOULD CHANGE** to red/white, because yellow is only "go here".
4. **Zip's ship and the stand sign are pretzel orange here; the repo fills them gold `#ffcf33`** (`30-ch3.js` `m6`, ~lines 795
   and 845). **CORE SHOULD CHANGE** for the same reason (this matches p1–p4 and the ship trip).
5. **Stand art:** two repo barrels plus a small cream "ZIP'S PRETZELS" board, no "Mars deliveries daily!" line (it'd sit under
   Zip's bubble). PROPOSED ART; the repo's wider gold board would be the nearest match if Brian wants it. **BRIAN'S CALL.**
6. **Zip's moods** (surprised, laughing, smug, talking mouth) are new drawings on the repo's Zip. PROPOSED ART.
   **CORE SHOULD CHANGE** (adopt them) if Zip talks in the core game, so he looks the same in both.
7. **Strike three = the rover sees him, straight to the lose card.** In the core, rovers call security who walk in and give
   Squatch time to hide. Kept simple in a small game. **BRIAN'S CALL** (recommend leaving it; it's a stage, not a scene).
8. **Sound.** The brief says sound starts after the first tap; the repo's sound stays off until the speaker button. This
   piece takes `sound:false`. p1–p4 don't have that option yet. **CORE SHOULD CHANGE**: the game wiring that opens a piece
   should pass the speaker setting; **p1–p4 should get the same option** (small change each).
9. **Mops answers for Squatch** (the repo's "I'll do the talking"). Matches the core. No change.
10. **Riddles never repeat in a game or in the very next one.** The repo's O21 is open. PROPOSED STORY. **BRIAN'S CALL**
    (recommend as built: it's fairer for a kid who plays twice).
11. **SKIP is bottom-left** (same as p3 and p4). **Note:** p1 (Dish Rush) has SKIP bottom-right. **PIECE** is fine; p1 should
    move to bottom-left so all five match (not done; I don't touch the other pieces).
12. **Cards wait for a tap here.** p1's bubbles during play fade on a timer, as the ship-trip games do. This piece never
    times out a card. No change needed; just keep it that way for the story cards.
13. **Zip is on the Phobos pad palette** (sky `#151a2c`, ground `#8a8378`, from m6), with 14 fixed stars where the repo
    has 34 dots. Matches the core; star count is PROPOSED ART.

## Open for Brian

- Every word, picture and story choice in `WORDS.md`, especially the 81 riddles (edit them in `RIDDLES`).
- The tuning: 10 pretzels to win, 3 strikes, 3 right in a row cools one, 20 s a riddle, 16 riddles a game, the typing bonus (2×).
- Decide differences 1, 2, 5, 7 and 10 above.

## Weak spots (honest)

- Not yet played by a real kid, on a real phone, with real sound. The win rate is a pretend player.
- The 81 riddles are original but never playtested: some may be too easy or too hard for an 11-year-old, or have an answer a
  kid types that I didn't list. The "also accepts" list is the thing to grow after a few games.
- Typing is letter tiles (and a real keyboard), not a free text box, to keep it phone-friendly; long answers are wordy.
- The four opening cards leave the lower panel almost empty (only NEXT).
- The sideways phone end card is tight (the title sits close to Zip's name tag). Upright phone is the way to play.
- The echo riddle shows up in only about 1 game in 5 (16 of 81 drawn).
- Rushed and slow pretend kids win only about 1 in 4. A real kid who reads fast and thinks slowly may find 20 seconds short;
  `riddleSeconds` is the one number to raise.
- Ten pretzels is about 9 riddles and 90 seconds for the typical kid. It may feel long on repeat.

## For the game's builder

- `drawSquatch(ctx,x,y,size,mood)` and `drawMops(ctx,x,y,size,mood)` can be swapped for the game's own. `window.SSQ_SEED`
  makes a run repeatable, `window.SSQ_DECK` forces a deck; `window.__zr` holds test hooks only.
- Built from `src/` with `node build.mjs`. Shared blocks (SHIP UI, approved art, helpers, barrel, rover, pretzel, Zip's ship)
  are copied in from the ship-trip files at build time.
