# Brian's asks in the Grok Bot thread, checked against main (report only)

**Do not merge until Brian says yes in this PR.** No game code was changed.

- **Main checked:** `b754cfda70fcb3c2e58de650fb0c8206eec18528` (Merge PR #144, 2026-11-30 9:56 PM PT). The live site squatch.onrender.com serves this build: its `index.html` is byte-identical to main's (md5 `7f5e120f4c32b693ef24655860472bd0`, last-modified 2026-11-30 9:56 PM PT).
- **Checked on:** 2026-11-30, about 10:20 to 11:00 PM PT, by Grok Bot.
- **Phone size:** 390x844 (headless Chrome, 2x pixels).
- **How the moments were opened:** squatch.onrender.com turns off the `?beat=` jump links (90-input-shell.js:103-106, `LIVE_HOSTS`). So the live build's own `index.html` was served from the box (127.0.0.1:4180, this checkout, the same bytes) and opened with the game's debug hooks (`window.__ss`, `SSQ.beat(...)`), the way the tests do. One shot is from the real live host (`10-live-host-ch1.png`, `?ch=1`).

## Where the asks come from (read this first)

I could not open the chat thread itself from this job, so I could not read Brian's messages from 2026-11-27 or early 2026-11-28 word for word. The asks below come from what was written down in this thread at the time:
- QA-LOG.md entries on the box (2026-11-28 to 2026-11-30)
- the job briefs I wrote for builders (`beard-job.txt`, `beard-job-add.txt`, `duck-job.txt`, `potato-v5-job.txt`, `egg-clips*.txt`)
- my saved notes
- the PR bodies and comments for my branches

Where a quote is Brian's own words, it is in quote marks with its source. Where I only have my own summary of what he asked, it says **(summary, not his words)**. I found no record of a Space Snack Quest ask in this thread dated 2026-11-27; that day's asks I can see in the repo were made in Snack Quest Chat. Asks made in Snack Quest Chat are left out, as are Battle Ostriches asks (those went to the Ostrich bot). Questions that were not build asks are also left out: the TV sound question, Chapter 1's required items, and the floating yellow square.

**Counts:**

| Status | Count |
|---|---|
| NOT BUILT | 2 |
| PARTLY BUILT | 4 |
| BUILT | 15 |
| CHANGED LATER | 9 |
| KEEP rules checked | 3 (no break found in what I checked; one thing for Brian to look at) |

---

## NOT BUILT

### 1. The cut is a close-up the player does with scissors, and the snip is seen. Size: **large**
- **Brian, 2026-11-29 (about 4:21 PM PT).** This is my brief's wording **(summary, not his words)**: "The cut is now a CLOSE-UP the player does. Cut to a full-screen close-up of Mops's beard. The player taps or drags scissors across the beard to cut it. Brian approved scissors here ... The player is controlling Mops ... After the cut, come back to the room with Mops's chin clearly short."
- **Earlier the same day (brief, item 4):** "Show the snip facing us, so the player clearly sees Mops cut his beard off."
- **On main, the scene is unchanged:** there is no close-up and no scissors. Mops turns his back (`e.face("mops", 1)`), a quiet `sfx("grab")` plays, and he turns back with the beard. See pickup.js:894-918 (comment: "his pick 'A1': no close-up").
- **Seen:** `02-vent-take-it.png` / `02b-take-it-zoom.png` show the beard already off with the cut never seen. The short chin afterwards is there (see BUILT).
- **Where the work went:** the built version is on the unmerged `fix/vent-beard-scene` (`118e400`, file `src/modules/vent-beard.js`). Its handoff note says "Snack Quest Chat is taking the vent room over in PR #123". PR #123 merged without the scissors close-up.

### 2. Mops strokes his beard with what clearly reads as his own hoof, not a dark smudge. Size: **small**
- **Brian, 2026-11-29 (summary, not his words):** "Brian said yes to these exact changes": the dark ellipse that slides over his face "looks like a confusing dark smudge over his face. Make it clearly read as his own hoof or arm stroking his beard, using the game's existing Mops drawing code. Keep it off his eyes and face."
- **On main:** it is still a charcoal ellipse (`#3a3f4b`, about 4x3.4 units) sliding over his chin and face, at pickup.js:2014-2021.
- **Seen:** `01-vent-stroke.png` / `01b-vent-stroke-zoom.png`. A dark blob sits on his mouth and chin, beside the tear.

## PARTLY BUILT

### 3. The toy tape recorder moves to Mops's desk and becomes a secret: no step button, tap it on the desk. Size: **small**
- **Brian, 2026-11-29, 4:21 PM PT (summary, not his words):** "Move the toy tape recorder from the TOYS box to Mops's desk in the vent room. It becomes an Easter egg: it's no longer offered as a step button, and you have to tap it on the desk to hear the baby singing ... It counts as found the first time it's played."
- **Built:**
  - It is a secret: `bridge.markEggFound("tape")` at pickup.js:960.
  - It is on the board as "ON REPEAT" / "Baby's song" (egg-lines.js:57, 74, 97). Seen in `05-scoreboard-secrets.png`.
- **Missing:**
  - It still sits on the TOYS box's rim, not the desk: `PK_VENT.recorder` at pickup-place.js:245-246 says "on the TOYS box's rim, left end". Seen in `03-vent-horns-recorder.png` / `03b-recorder-zoom.png`.
  - It is still offered on the big button as "PLAY · tape recorder" and "STOP · tape recorder" (pickup.js:1531-1532).
  - The approved riddle says "Something on a desk remembers a song." (egg-lines.js:57), so the hint now points to the wrong place.
- **Possibly changed later:** in Snack Quest Chat on 2026-11-29 Brian picked the button words "PLAY · tape recorder" ("Let's go with B", DECISIONS.md:886-896 and pickup-lines.js:131). That may mean he wants to keep the button. **Brian to confirm:** desk or TOYS box, and button or tap-only.

### 4. "Take it. You need it more." comes right after the visible cut, as the last line of the giving moment. Size: **small** (once item 1 is built)
- **Brian, 2026-11-29 (summary, not his words):** "'Take it. You need it more.' must come right after the visible cut, as the dramatic last line of the giving moment."
- **Built:** the line comes right after the snip and before the hug (pickup.js:913-918), word for word (pickup-lines.js:140).
- **Missing:** the cut it follows is not visible (item 1). Seen in `02-vent-take-it.png`.

### 5. Picking things up is clear: Squatch walks to the piece, you see him take it, and it shows as held or added. Size: **medium**
- **Brian, 2026-11-29, 4:21 PM PT (summary, not his words):** "today it jumps from the toy bucket to the other bucket and never shows Squatch picking things up. Make each pickup clear: Squatch walks to where the piece is, you see him take it, and the piece then shows as held or added."
- **Built:** the boomerangs and the jacket are buttons at the TOYS box and the caddy, and tap-to-walk gets him there (pickup.js:1533-1534). The boomerangs vanish from the box once taken (pickup.js:1826).
- **Missing:** nothing shows him taking a piece or holding it. `pickHorns` and `pickJacket` (pickup.js:937-948) only play a grab sound and set a flag.
- **Code only:** I did not watch a pickup frame by frame.

### 6. The morning sing-along. Size: **small**
- **Brian, 2026-11-29**, as quoted in tests/morning-sing.mjs:2-5 and cutaway.js:748:
  - "can we wait to give the option to sing until 'I'm floating in space' lyric is about to come up so that squatch says it when the song plays it?"
  - "it feels so abrupt when mops immediately has to go to work, maybe they can sing a bit more together"
  - "Maybe there's even a brief cutaway after we hit sing together of them close together singing and swaying or dancing or something?"
- **Built:**
  - SING ALONG comes about 2 s before the first lyric (morning-dance.js:41, 59-62).
  - Squatch walks over and both bop (morning.js:130-161).
  - The 4 s close-up with no words, the two swaying, and music notes (cutaway.js:747-796).
  - The first bleat at 40.9 (music-picks.js:95).
- **Missing:**
  - (a) The paw-and-hoof hold. The game has no drawing of a lifted Mops hoof or a reaching Squatch arm, so under the drawing rule it is a twirl on their own spots. **Brian to decide** whether he wants that pose made.
  - (b) My small fix that holds the close-up's last second still and upright (`e076d09` on `art/morning-sing`) never merged. Main ends the close-up "upright" within 0.01 (tests/morning-sing.mjs:168), which on 2026-11-29 was seen to flake.
- **Code only:** I could not open the close-up in the headless run.

---

## BUILT

Each item gives Brian's words and date, where it is on main, and whether I saw it or read it in code only.

1. **The beard piece always looks like Mops's real fluffy beard: held out, in the dress-up, and worn.**
   - Brian, 2026-11-29 (summary): "It must ALWAYS look like Mops's real fluffy beard."
   - Main: pickup-art.js:728-730 (`drawMopsBeardShape`).
   - Seen: the dress-up shelf (`04-dress-up.png`) and held out (`02b`).
2. **The costume goes on in a clear, fixed order.**
   - Brian, 2026-11-29 (summary): "Make the costume pieces go on Squatch one at a time in a clear, fixed order."
   - Main: the button follows beard, then boomerangs, then jacket (pickup-art.js:710-714, pickup.js:980, 1513-1515).
   - Seen: `04-dress-up.png` (PUT ON · beard first).
   - Note: a player who taps the shelf pieces can still put them on in any order (pickup.js:2132-2145).
3. **Mops's bubbles never cover his face in the vent room.**
   - Brian, 2026-11-29 (summary).
   - Main: bubble-place.js:74 (a bubble never sits below the speaker's head).
   - Seen in one frame (`02b`). Not checked in every beard beat.
4. **Mops's chin is clearly short after the cut, not hidden by the desk.**
   - Brian, 2026-11-29 (summary). Also Snack Quest Chat "Re mops, A", DECISIONS.md:856-859.
   - Main: pickup.js:1748-1751, 1914-1915.
   - Seen: `02b`.
5. **Lou eats while quiet, and the octopus hug in the office feeds is replaced by a robot.**
   - Brian, 2026-11-29: "I think it's okay to add if you're confident - and yes let's get rid of octopus hug, maybe replace it with a robot??"
   - Main: snacker.js:315-316 (eating), camera-feeds.js:318-325 (the patrol robot).
   - Code only.
6. **No vending machine anywhere.**
   - Brian, 2026-11-29, about the machine on the walk home: "Maybe move it to counter of bar?"
   - Main: camera-feeds.js:318-319, snacker.js:24. `rg -i vending src` finds only comments.
   - Code only.
7. **His cone stays on while he snacks.**
   - Brian, 2026-11-29: "His cone should stay on when he's snacking, right? ... His cone isn't everywhere."
   - Main: snacker.js:294 ("All three cones, always on"). This is now a rule for every watcher: party-watch.js:95-96 and DECISIONS.md:284 ("Every watcher always has a cone, short when busy").
   - Code only.
8. **Card night at the counter with the security guard.**
   - Brian, 2026-11-29: "Maybe we need more of the janitors and they're all snacking? Or playing poker!! With a security guard!!"; "At the counter, I think that is ideal."; "Okay, just use the one that comes into the room and talks with mops earlier."
   - Main: snacker.js:1-12, 80-84 (Lou, Bob and the party guard; cards and chips on the counter).
   - Seen: `06-card-night-room.png` (small at phone size).
9. **A quick cutaway and a tap on a hand that shows a royal flush, with commentary.**
   - Brian, 2026-11-29 (summary of t217u-t219u).
   - Main: card-night-cutaway.js (board Q♥ J♥ 10♥ 4♣ 9♦; A♥ K♥ flip), evening.js:1667 (`markEggFound("cards")`).
   - Seen: `07-card-night-royal-flush.png` (Lou and the guard across the felt, A♥ K♥ face up, guard: "A royal flush, right after four aces?").
10. **The card-night close-up, approved 2026-11-30.**
    - From my notes **(summary)**: first person from Bob's seat, only his card edges at the bottom, Lou and the guard shove all in; Bob shoves on a tap and A♥ K♥ flip; with no tap it closes after about 4 s.
    - Main: card-night-cutaway.js. The test's auto time is 0.85 + 0.8 + 4 s (tests/night-obstacles.mjs:278).
    - Seen: `07`.
11. **Card night counts as a secret: "The royal flush", hint "ALL IN", "Know when to hold 'em."**
    - Brian, 2026-11-29/30: "Keep the lines as is, don't remove four aces" (DECISIONS.md:122).
    - Main: egg-lines.js:31-33, 59, 99; 25 stars each (scoreboard.js:23).
    - Seen: `05-scoreboard-secrets.png` (ALL IN / "Know when to hold 'em.").
12. **Chapter 1 secrets tally and hints (pick A), and the end-of-chapter scoreboard with no joystick or big button and one NEXT on the board.**
    - Brian, 2026-11-29, 4:33 PM PT: "hide the joystick and the big ACTION/NEXT button on the end-of-chapter scoreboard. Put one NEXT on the board itself." (DECISIONS.md, the menu-screen entry in the scoreboard section).
    - Brian on the hints: "Yes to mops in for scratched in and yes to office for unstuck" (PR #118 comment).
    - Main: egg-found.js, egg-hint-cards.js, scoreboard.js, menu-screen.js:23.
    - Seen: `05-scoreboard-secrets.png` (no joystick or button, one NEXT, picture hint "SCRATCHED IN").
13. **Brian's own potato picture, flattened, for the "Hello, me" zoom and the bar icon.**
    - Brian, 2026-11-29 (summary): "Brian approved using his own reference potato image, flattened, in place of the code-drawn potato, for BOTH the ... zoom and the bar icon."
    - Main: egg-potato-art.js:16-35 (`drawPotato` draws `docs/approved-art/potato/brian-reference.png` for both; sha256 `664a30b1…` matches).
    - Code only.
14. **Employee of the Month: keep 01-09 and 14-18, drop 10-13.**
    - Brian, 2026-11-28: "Keep: photo-01, 02, 03, 04, 05, 06, 07, 08, 09, 14, 15, 16, 17, 18. Dropped (leave the files, don't use them): photo-10, 11, 12, 13" (eotm-photos.js:10-15).
    - Main: `EOTM_PHOTOS` at eotm-photos.js:15. All 14 files are byte-identical to the final `art/employee-of-the-month`.
    - Code only.
15. **The action button is faded whenever a press does nothing.**
    - Brian, 2026-11-30: "when they're dancing, the action button should be faded since pressing doesn't do anything. can we make that apply all the way throughout?"
    - Main: 60-frame-draw.js:197-201 and 90-input-shell.js:580-581 (PR #141). My re-sweep on e7a2932 found no dead full-strength button.
    - Not seen this run.

Related: **the TV sound.** Brian asked a question, not for a build ("Can you look at the code and see if you can understand what the issue might be?", 2026-11-30). A fix was built anyway in PR #144 after his "Merge away" in Snack Quest Chat:
- the master level is 1.0 through a limiter (sound-out.js:9-16)
- `audioSession` is set before the context is made (00-core.js:145-147)

It is on main. Nobody has heard it on the TV yet.

## CHANGED LATER

1. **Crate egg: "POOP" scratched small on the crate bed** (Brian approved the idea word for word on 2026-11-28).
   - Changed by DECISIONS.md:780-782 (2026-11-30): "it's way too big versus what I had approved in grok"; "should be smaller and less conspicuously placed. and shouldn't be there" on morning one.
   - Main: egg-crate-art.js:4-16 (small, lower left), egg-crate.js:6, 29 (not on morning one). Squatch's line is unchanged: "I don't know... maybe the Guardians did it!"
2. **Bucket egg lines** (2026-11-28: Mops's "Why are you wiggling?" then "No. No no no. OUT! Not in my bucket! Not AGAIN!").
   - Changed 2026-11-29 to "I go poop in the bucket" and "Oh no, not again." I did not find this in DECISIONS.md. It is in egg-lines.js:24-27 ("Brian 2026-11-29, replacing ...") and PR #119's body ("Brian's own lines, 2026-11-29").
   - Built as the flashback (egg-bucket.js, egg-bucket-art.js).
3. **Potato egg** (2026-11-28: a tap on the potato, the thought "Hello, me."; then the bartender brings out the last potato).
   - Changed 2026-11-29: "You only get to potato if you stole all the food during the party, that's what makes it a secret." and "let's have squatch grab it and it'll count as 'rescued potato' in secrets". The thought is "Hello, me!" ("Exclamation point not question mark").
   - Sources: egg-potato.js:4, 125, 211 and egg-lines.js:8, 18, 93. DECISIONS.md:802 names "Rescued potato".
   - Code only.
4. **The midnight snacker alone at the counter** (2026-11-29).
   - Changed the same day into card night: DECISIONS.md:763 "The midnight snacker stands at the bar counter; no vending machine", then "Card night at the bar counter".
5. **The royal flush earns no points** (2026-11-29).
   - Changed to 25 stars like every secret: DECISIONS.md:802 "8 with cards, 25 each".
6. **Bob's thought bubbles say the first two lines** (2026-11-29).
   - Changed: the guard says them (egg-lines.js:31-32; DECISIONS.md:122 "The guard's two lines, Lou's line ... stay exactly as written").
   - Seen in `07`.
7. **Bob sits on a stool; over-the-shoulder close-up with a tap that lifts his hand** (2026-11-29, rounds 2-3).
   - Changed: Bob stands east of the counter (snacker.js:4-7, "Brian t261u / t264u"), and the close-up is first person from Bob's seat (2026-11-30, from my notes).
   - Also, secrets need a double tap: DECISIONS.md:791 "Hidden secrets need a double tap (Brian, 2026-11-29)".
8. **Office robot duck about 2x bigger, under the "Robot duck?" words** (2026-11-29, `duck-job.txt`, PR #120).
   - Changed by DECISIONS.md:518: "Thought bubble needs to more clearly come from squatch, so maybe zoom in versus cutaway ... let's do it a second after ganitor says robot duck, and then swatch can duck."
   - Built: office-robot-art.js:177-179 (PR #127).
9. **The beard snip with no scissors** (2026-11-29 morning brief: "Don't add scissors or new props").
   - Changed at about 4:21 PM the same day: scissors approved for a player-controlled close-up. That close-up is NOT BUILT (item 1 above).

## KEEP rules checked

1. **"never hand-draw, generate or redraw Mops or Squatch. Use only the poses and faces the game's own code already has. If a moment needs a pose the game doesn't have ... stop and tell me which one instead of inventing it."** (Brian, in this thread; I don't have the exact date on record.)
   - Main has no Mops redraw module (`src/modules/mops-art.js` does not exist).
   - My `art/mops-redraw` and `art/mops-redraw-test` work was never pushed.
   - The Employee of the Month photos are Brian's approved exception (eotm-photos.js:13-14).
   - The sing-along's missing paw-and-hoof hold is the kind of stop the rule asks for (PARTLY BUILT 6).
   - Not a full check of every drawing in src/.
2. **No yellow on secrets (eggs) or the card-night cutaway** (2026-11-30; yellow means "go here and act").
   - A colour scan of card-night-cutaway.js and every `egg-*.js` found no yellow outline, glow or chip.
   - The scoreboard test counts yellow text (tests/egg-tally.mjs).
   - **For Brian to look at:**
     - The bath flashback's rubber duck is filled yellow (`#ffe45c`, egg-bucket-art.js:49). That is the duck's own colour, not a marker.
     - The card-night close-up has a soft warm-white lamp light over the felt (card-night-cutaway.js:676-681; not yellow).
   - Seen: `07` has no yellow.
3. **No new text, glows or props without Brian's yes.** NOT ASSESSED in full (see below).

---

## Branches and PRs from this thread that never merged into main

| Branch | PR | Commits not on main | Should it still merge? |
|---|---|---|---|
| `fix/vent-beard-scene` | none | 3 (`118e400`, `73d536a`, `3630466` handoff) | **No, not as is.** It is built on an old base and its own handoff says "Do not merge this branch." It holds the only built scissors close-up, the hoof stroke, the tape on the desk and the visible pickups (NOT BUILT 1-2, PARTLY BUILT 3-5). Use it as a reference if Brian wants those rebuilt on main. |
| `art/morning-sing` | none | 2 (`e076d09` fix, `24fcbf3` merge) | **No, as a branch.** The sing-along itself is on main. The one useful change is `e076d09` (cutaway.js, 3 lines: hold the last second still, sway exactly 0); it could be carried over if Brian wants it. |
| `audit/dead-button` | #139 (closed) | 1 (report only) | No. Report only; closed at Brian's word on 2026-11-30. |
| `fix/office-robot-cone` | #120 (closed) | 3 | No. Replaced by PR #127 (merged). |
| `art/night-snacker` | none | 3 | No. Replaced by card night (#135) and the hallway pen (#128), both merged. |
| `art/employee-of-the-month` | none | 12 | No. The 14 kept photos on main are byte-identical to this branch's. |
| `art/handshake-eggs` | none | 2 | No. Art sketches for review only; it carries hand-drawn characters, which the drawing rule forbids in the game. |
| `art/mops-redraw`, `art/mops-redraw-test` | none, never pushed | local only | No. Breaks the drawing rule. |

These merged, so nothing is lost: `art/easter-eggs`, `art/snacker-bar`, `art/egg-tally` (#118), and `fix/poop-scratch-egg` (#119 closed, but its commits are in main through #118).

Not confirmed as from this thread: these are open or unmerged branches written by cloud agents, and I can't tell which chat started them. Snack Quest Chat's audit should check them:
- `fix/party-snack-grab` (#122, draft, **open**: "Limit the party snack grab to the pile, and hold the group photo until the close-up ends")
- `audit/sound-music` (#132, open)
- `audit/cone-always` (#131, open)
- `audit/outlines-buttons` (#121, closed)
- `audit/night-obstacles` (#126, closed)
- `fix/rollup-button` (#116, closed, folded into #124)
- `art/phone-layout`
- `art/ch2-rooms`

## Stills (docs/audit-asks-grok-bot/)

All are 390x844 at 2x, from main b754cfd:

| File | What it shows |
|---|---|
| `01-vent-stroke.png`, `01b-vent-stroke-zoom.png` | The dark "hoof" blob on Mops's face |
| `02-vent-take-it.png`, `02b-take-it-zoom.png` | "Take it. You need it more.", the beard held out, his short chin, the bubble off his face |
| `03-vent-horns-recorder.png`, `03b-recorder-zoom.png` | The tape recorder on the TOYS box rim, not the desk |
| `04-dress-up.png` | PUT ON · beard first; the beard piece in Mops's beard shape |
| `05-scoreboard-secrets.png` | The board, Secrets opened, no joystick or button, one NEXT |
| `06-card-night-room.png` | The three players at the counter |
| `07-card-night-royal-flush.png` | The close-up after Bob's reveal |
| `08-home-crate-day2.png` | Home room, Day 2 |
| `10-live-host-ch1.png` | The real squatch.onrender.com, `?ch=1` |

## What I saw and what I only read in code

| Seen in the live build | Read in code only |
|---|---|
| NOT BUILT 1 and 2 | PARTLY BUILT 5 and 6 |
| PARTLY BUILT 3 and 4 | BUILT 5, 6, 7, 13, 14 and 15 |
| BUILT 1, 2, 3, 4, 8, 9, 10, 11 and 12 | CHANGED LATER 1-5 and 8 (the crate shot is too small to judge the scratch) |
| CHANGED LATER 6 and 7 | |

## NOT ASSESSED

- Brian's messages in this thread from 2026-11-27 and early 2026-11-28. I could not open the thread, so any ask from then that was not written down elsewhere may be missing from this list.
- A full check that nothing in src/ adds text, glows or props without Brian's yes.
- A full check that no Mops or Squatch drawing anywhere breaks the drawing rule.
- The sing-along close-up, the pickups, the potato zoom, the bucket flashback and the office robot duck, all on screen.
- Sound on a TV, an iPad or a real phone. Any other screen size.
- No test suite was run. This is a read of the code and still pictures only.

Not yet played by a person.
