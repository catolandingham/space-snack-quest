# SEARCHLIGHT SNEAK: notes (piece 7 of Space Snack Quest, Chapter 4, the Mars port)

## Files
- `searchlight.html`: the piece. One self-contained file (about 117 KB), plain JS, one canvas. Open it on its own to play.
  It exposes `startPiece(canvas, { onEnd })`. `onEnd({ won, passed: true, points })` is called exactly once (SKIP gives points 0).
  Set `window.SSQ_EMBEDDED = true` before loading it to stop the standalone start.
- `src/`: the parts that `build.py` glues together (`python3 build.py` rebuilds the html):
  - `tuning.js`: the `TUNING` object (first thing in the html) and the `LOT` layout of the three stretches.
  - `scenery.js`: cans, towers, light patches, the gate bot, crates and drums, the dock ground.
  - `main.js`: the game, plus all on-screen words in `WORDS`.
  - Copied in unchanged from the ship trip (read only): the approved yellow (`goBox/goBand`), ship-ui (`ssBubble`, `ssDrawBtn`, `ssDrawSkip`), and the approved art (`drawSquatch`, `drawMops`, the repo's can, bot and crate).
- `WORDS.md`: every word, PROPOSED art, PROPOSED story.
- `test/`: Playwright tests and the pretend-player sim. `shots/`: screenshots and contact sheets (phone, iPad, phone sideways).

## How it plays
- Squatch crosses the Mars dock to the gate in three stretches:
  1. Off the ship. Two searchlights, one on each side, going opposite ways. Four cans.
  2. Two lanes of light sweeping across, plus a light that loops round the top. Six cans.
  3. The gate. One light across the middle, and the gate bot on guard. Five cans, crates and a drum.
- Moving: tap or drag where to go and he walks round things. Arrow keys or WASD also work.
- Hiding: tap a can and he walks over and hops in. Or press the big **HIDE** button (or Space/H): he goes to the nearest can. **COME OUT** climbs him out. A hidden Squatch is not drawn at all, can't be seen by lights or the bot, and the can shows a green ring.
- The lit patch on the ground is exactly where a light sees him. When it touches him a "?" appears and a bar fills; half a second in the light is a catch. The tower's lens also turns orange, then red.
- Gate bot (stretch 3): it stands by the gate and sweeps a visible cone (white, orange, red). Cans, crates and the top wall block it; the cone you see is exactly where it sees. Hide in a can and press **SING** (♪) and it walks over to listen for about 4 seconds, blind (slit eye), then walks back. Singing has a 5-second cooldown and only works from inside a can.
- A catch shows the catcher's bubble and TRY AGAIN, then he goes back to the start of that stretch. Three catches end the run (the Port bot says "SECURITY!"). A stretch clock (28 / 32 / 36 s, turning red for the last 8) runs: running out is a catch.
- Points: 300 a stretch, 10 per second under 52 s, +250 for never being caught. Stars: 1 for making it, 2 for at most one catch, 3 for no catches under 52 s. Best score saved on the device.
- Nothing moves on by itself. Every card waits for a tap; Space/Enter never skip. SKIP sits in the bottom-left corner (64x44) the whole time until the final card. Sound is made in code and only starts after the first tap.

## Tuning (top of the html)
- Squatch: `walkSpeed`, `hopInSec`, `hopOutSec`, `hopReach`.
- Lights: `spotSec` (0.55), `forgetSec`, `lightPad` (a fair edge).
- Bot: `botConeLen` 300, `botConeHalf` 0.5, `botSpotSec`, `botTurnRate`, `botSpeed`, `singSec`, `singCooldownSec`, `botListenSec`.
- Run: `stretchSec` [28,32,36], `warnSec`, `parSec` 52, points, `catchesAllowed` 3.
- Each stretch in `LOT`: light routes (points, speed, waiting time, start offset), cans, crates, bot rounds.

## Tests (`node test/test.mjs`): 211 passed, 0 failed (log in `test/test-log.txt`)
- Phone 390x844, iPad 1024x768, phone sideways, desktop mouse:
  - no console errors; buttons at least 44 px; smallest text 14.0 px
  - no yellow except the go-here patch and the soft pulse ring on a green button after 3 s (counted by pixel colour on every screen)
  - cards wait for a tap; Space and Enter do nothing; no sound before the first tap
  - a hidden Squatch is never drawn (no peeking) and never seen, even 3+ seconds under a light
  - a win and a loss can both be played to their end cards; PLAY AGAIN and BACK TO THE STORY work; onEnd is called once
- SKIP at many moments on phone and iPad: onEnd once with `{won:false, passed:true, points:0}`.
- Rules: the drawn bot cone agrees with what it sees on 99.9% of 16,000 points; nothing behind cover is seen; the edge of a lit patch is fair; SING runs watch → go to can → listen (blind) → return → watch; the cooldown refuses a second song; SING does nothing when not hidden.

## Win rate (`node test/sim.mjs 300`): **60.3% (target about 6 in 10)**
- 300 pretend kids of mixed skill play the real page. Each has reaction time, a misjudged edge, a short look-ahead, blunders, impatience, and learns a bit after each catch.
- Results: won 60.3%; 2.0 catches on average (per stretch 0.67 / 0.56 / 0.80); winners finish in about 40 s; stars among winners 1★ 91, 2★ 69, 3★ 21. Caught by light 368, bot 237, bump 3, time 0.
- A kid who just walks straight at the gate doesn't pass stretch 3 (checked by `test/straight.mjs`).

## Known limits and choices to check
- It's a model of kids, not real kids. Stretch 3 is the hardest (0.8 catches a try). The stretch clock never triggered for the pretend kids; a slow real kid might feel it. If it's annoying, raise `stretchSec` or set it huge.
- On a phone held sideways the dock is small (about half size) because it's tall; the card buttons sit in the side margin.
- Catching reasons are visible (lens turns red, bot cone red). The bot's first line is the repo's; the third light line was chosen to read well aloud.
- All drawing of Squatch is in `drawSquatch` and of Mops in `drawMops`. No eyes in vents or in cans. Chapter 1, the handshake, the title screen and the repo were not touched.

## Differences from the core game
Labels: **PIECE CHANGES** (the piece should be changed to match), **CORE UPDATE** (the core game should be updated to match the piece), **BRIAN'S CALL** (with my recommendation). Repo = /workspace/ship-trip/repo at bf392fe.

1. **Light patches are cool white, not yellow.** Repo `src/game/40-ch4.js` line 807 (`rgba(255,240,150,.45)` in P6) and line 918 (`rgba(255,240,150,.5)`) draw the lit patches yellow. → **CORE UPDATE**: change both to the piece's white/orange/red, because yellow in the game means "go here" (the rule the piece must follow). Name: those two fill colours.
2. **The "→ CRATER ROW" sign arrow is yellow in the repo** (40-ch4.js line 793, `#ffcf33`). The piece's GATE sign uses a white arrow. → **CORE UPDATE**: make that arrow white (line 793).
3. **Lit patches have towers, a beam and a lens; the repo's two lights are bare sine-wandering ovals.** → **BRIAN'S CALL**, recommend **CORE UPDATE**: a tower tells a kid where the light comes from and why it moves. Copy `drawTower` and `drawBeam` from `src/scenery.js` into P6 (40-ch4.js, near line 807).
4. **Layout:** the piece is a tall dock in three stretches; the repo is one wide room. → **BRIAN'S CALL**, recommend keep as is: the piece is a stand-alone, phone-shaped mini-game; the core room stays as it is. No change needed, but the exit should be the same gate/ramp look.
5. **Catching: three tries, back to the start of the stretch, then "SECURITY!" and a lose card.** The repo's one capture rule (25-capture.js `sSec`, D1) is: security comes, he has time to hide, "They lost you.", otherwise a lock-up. → **BRIAN'S CALL**, same conflict as Pump Bell (p4). Recommend keeping the piece's version inside the pieces (kids need a clear lose/retry) and leaving D1 in the story.
6. **Sight cones are always visible** (bot) and the lit patch is always visible. The repo's DECISIONS rule is "cones by nearness" (a cone shows only when you're close). → **BRIAN'S CALL**, same as p4; recommend keep always visible in the pieces (a kid can't see a cone that isn't drawn) and update the DECISIONS text to say "pieces show cones all the time".
7. **Lure:** the repo's sing spot is the middle can only (the bot walks toward a song for ~4 s). The piece lets him sing from any can on stretch 3 with a 5 s cooldown, and the bot is blind while listening. → **CORE UPDATE (optional)**: let the repo's lure work from any can; **BRIAN'S CALL**, recommend yes.
8. **Can size:** the repo's cans are drawn larger (the 84-tall scale). The piece draws them at 0.72 so six fit on a phone. → **PIECE CHANGES NOT NEEDED**; no core change. Same art, smaller.
9. **Mops waits at the gate on the win bubble;** the repo has him at the stand (M2, 40-ch4.js line 1114). → **BRIAN'S CALL**, recommend keep (the piece ends at the gate); if the story wants him at the stand, change `mopsWinPos()` in `src/main.js`.
10. **Stretch clock** (about 30 s a stretch, running out = a catch). Not in the repo. → **BRIAN'S CALL**; recommend keep (it keeps a kid moving) but the core game should not adopt it. It's the one rule not in p1–p4; if you want strict consistency with them, set `stretchSec` to 99 and remove the clock bar.
11. **"Port bot" name tag** (grey, PROPOSED). The repo's speaker id is `pbot`. → **BRIAN'S CALL**, recommend keep "Port bot"; no core change.
12. **Lines:** two are the repo's own (`light4` "WOOKIE?! IN THE LIGHT!", `gate4` "Say CHEESE! Proof of a Wookiee!"). The rest are new, in Mops/bot voice and under the same wording rules as the other pieces. → none.
13. **The LOST+FOUND sock** (a repo prop on this dock) isn't in the piece. → **BRIAN'S CALL**, recommend leave out of the piece (nothing to do with sneaking).
14. **HUD consistency with p1–p4:** three eyes for chances (changed from hearts after seeing the Dec 10 audit note in p2: hearts mean Mops's love), green pills, white secondary buttons, SKIP bottom-left, same end card and same bubbles. → **PIECE already matches.** One difference: the clock counts **down** per stretch (0:28), while Dodge Rusty counts up. **BRIAN'S CALL**; recommend keep; counting up per stretch is a one-line change in `drawHud` if you want identical.
