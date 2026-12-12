<!-- section-index -->
**Section index.** Read this index, then only the section you need. Do not read this file whole.

| Lines | Heading |
| --- | --- |
| 16–19 | # Space Snack Quest (Squatch): handoff for Claude |
| 20–25 | ## 1. What the game is |
| 26–55 | ## 2. House rules (all still in force) |
| 56–75 | ## 3. What's done (all DRAFT, all waiting on Brian's yes) |
| 76–105 | ## 4. Decisions made without Brian |
| 106–115 | ## 5. What's left, in order |
| 116–123 | ## 6. Open questions waiting on Brian |
| 124–133 | ## 7. Known problems |
| 134–154 | ## 8. Things Claude can't see, and where they are going |
<!-- /section-index -->
# Space Snack Quest (Squatch): handoff for Claude

Written Dec 11, 2026, 4:30 PM PT by Grok Bot, for Brian Howe to give to Claude (the reviewer). Read-only snapshot: nothing was built, tested, pushed or deployed while writing this.

## 1. What the game is

Space Snack Quest ("Squatch") is Brian's private browser game for his son Elliott (11). Repo: https://github.com/catolandingham/space-snack-quest (private, owner catolandingham). Squatch, a young Sasquatch raised by Mops (a goat), plays through Chapter 1 (finished and approved), then rides a little ship between chapters ("legs" with optional cabin mini-games), then Chapters 2, 3 and 4, ending on Mars where Squatch finds his family (they call him Harry).

Current job: rebuild Chapters 2, 3 and 4 out of small playable "pieces" (`startPiece`) and the ship trip (`startLeg`), using what Chapter 1 taught. Brian gave the builder ownership on Dec 11: "You own the rebuild of Chapters 2, 3 and 4... make the decisions yourself, without asking me, by using what Chapter 1 taught us." Claude reviews; Brian says yes in each PR.

## 2. House rules (all still in force)

Repo:
- Never push to `main` or `feat/*`. Never merge. Never touch PR #199.
- Work on side branches with DRAFT PRs titled starting "Do not merge until Brian says yes in this PR".
- Never touch Chapter 1, the handshake, the title screen, or the Battle Ostriches hook.
- Side-built pieces must not become a second game. `src/game/20-ch2.js` is deleted; `src/game/` may only shrink (checked by `tests/game-no-growth.mjs`; main is 15645 lines, #234 is 15635).
- `docs/locked-rooms/` is never changed.

Look and feel:
- Squatch and Mops are drawn only by the game code (no copies in pieces).
- SKIP sits bottom-left in pieces and top-right in legs.
- Yellow is only for the go-here hint.
- Sound off by default. Buttons at least 44 px, text at least 14 px.

Words:
- Words come word for word from Brian's approved lines. New lines are marked PROPOSED, new art PROPOSED ART, guessed numbers PLACEHOLDER.

Every PR:
- `npm run build`, never hand-edit `index.html`.
- Run named test suites one at a time, each with its own `SSQ_PORT_OFFSET`. 20-minute cap per run.
- Commit with `[skip ci]`; paste local results in the PR; one full run before asking for yes.
- A 390x844 robot playthrough and stills of each new screen.
- Stamp docs with `node scripts/md-section.mjs stamp <file>`.
- PR body ends "Not yet played by a person".

How to decide without Brian: first the rulebook (`docs/later/ch1-rulebook-for-later-chapters.md`, `docs/BRIAN-LENS.md`) and `docs/DECISIONS.md`, then Brian's answers 134–144, then judgment. Chapter 3/4 decisions: `docs/later/story/CH3-CH4-STORY-PASS.md` (items 145–175). Before each chapter, check the plan against the Chapter 1 mistakes (`docs/later/CH2-PLAN-CHECK.md`, `LEG2-PLAN-CHECK.md`, `CH3-PLAN-CHECK.md`). A separate pass plays each step as an 11-year-old and as a strict rulebook reviewer. At the end of each chapter, the last PR carries an end note: the decisions made without Brian (one line each with the reason), the words and art list, and the play link.

Order: Chapter 2, then Leg 2, Chapter 3, Leg 3, Chapter 4.

## 3. What's done (all DRAFT, all waiting on Brian's yes)

The rebuild PRs are a stack. Each is based on the one before: #225 -> #223, #228 -> #225, ... #234 -> #233. Review bottom-up.

| PR | Branch | What it does |
|---|---|---|
| [#223](https://github.com/catolandingham/space-snack-quest/pull/223) | `cursor/ship-trip-f027` (base main) | The ship trip between chapters: walkable cabin, talk to Mops, window, shelf of 12 mini-games (`ship/*.html`). Leg 1 hold: the UPS crew rips off Squatch's goat disguise, so he is plain from Chapter 2 on. Mops keeps his short beard. |
| [#224](https://github.com/catolandingham/space-snack-quest/pull/224) | `cursor/ch2-cone-look-2bdd` (base main) | Chapter 2 sight cones now look like Chapter 1's: dashed pale outside, solid yellow when Squatch steps in. (Separate agent, bc-8f6ab393….) |
| [#225](https://github.com/catolandingham/space-snack-quest/pull/225) | `cursor/ch2-shared-host-40b0` | Step 1: shared piece host. `?piece=cast-check` shows the game's own plain Squatch and short-beard Mops. Chapter 1 unchanged. |
| [#227](https://github.com/catolandingham/space-snack-quest/pull/227) | `cursor/cut-actions-minutes-9c88` (base main) | CI minutes cut: drafts don't run checks; ready PRs run only the touched tests; 20-minute cap per job; Chapter 1 robot play split into 4 jobs. Not part of the stack. |
| [#228](https://github.com/catolandingham/space-snack-quest/pull/228) | `cursor/ch2-lot-40b0` | Step 2: Chapter 2 opens at the gas stop; Dodge Rusty sneak across the lot to the MARS crate. Trooper and chili lines removed. |
| [#229](https://github.com/catolandingham/space-snack-quest/pull/229) | `cursor/ch2-diner-40b0` | Step 3: diner and kitchen; Dish Rush (Squatch washes, Mops cooks); orders board cleaned up (no orange NEXT, no second COOK button). |
| [#230](https://github.com/catolandingham/space-snack-quest/pull/230) | `cursor/ch2-search-40b0` | Step 4: Mops writes the soup note (word tiles); the pump bell replaces the song lure. |
| [#231](https://github.com/catolandingham/space-snack-quest/pull/231) | `cursor/ch2-ride-40b0` | Step 5: they board Zip's orange pretzel ship (`pieces/zip-ride.html`); board reads PHOBOS / MARS. |
| [#232](https://github.com/catolandingham/space-snack-quest/pull/232) | `cursor/ch2-retire-40b0` | Step 6: old Chapter 2 code removed; kitchen "back" dead-end fix; `tests/ch2-playthrough.mjs` passes at 390x844 (61 steps). **Chapter 2 end note** in the body and in `docs/later/CH2-END-NOTE.md`. |
| [#233](https://github.com/catolandingham/space-snack-quest/pull/233) | `cursor/leg2-hold-40b0` | Leg 2: Zip's warm wooden hold, orange ship leaving the lot, plain Squatch. Open `index.html?ship=2`. Only `tests/leg2-hold.mjs` and a few checks were run, not the full suite. |
| [#234](https://github.com/catolandingham/space-snack-quest/pull/234) | `cursor/ch3-found-40b0` | Chapter 3 opening: Zip opens the hold, "Whoa! A Squatch! ...Pretzel?" (`pieces/ch3-found.html`, `?ch=3`). The old barrel hide is removed. Full suite here: 271/288 passed, 17 failed; that run came **before** the kitchen fix (see section 7). |

Older open drafts not part of this rebuild: #222 `feat/phone-layout-a1`, #221 `feat/ball-guards-skip`, #215 `feat/silent-stretch-music`, #169 `audit/process-review`.

## 4. Decisions made without Brian

From the Chapter 2 end note ([#232](https://github.com/catolandingham/space-snack-quest/pull/232), `docs/later/CH2-END-NOTE.md`):
- Zip's pretzel ship is the ride off the gas stop; Leg 2 is Zip's hold.
- The crate goes on to Mars without them. They watch it leave.
- Chapter 2 still opens with "They put us off here. This is the gas stop." The trooper and chili lines are gone (not shown on screen).
- The first sneak line doesn't name the crate, because it isn't on screen yet.
- Mops writes the soup note. Squatch is still not told Mops wrote it.
- The pump bell replaces the song lure.
- Dish Rush: Squatch washes, Mops cooks.
- Orders board: dark ink, dark marker instead of orange NEXT, no second COOK button, hand off the tickets.
- Squatch is plain in Chapter 2, even if the ride is skipped.
- Blorp's diner lines are still the old ones. "Sass-something" isn't placed yet; the recommendation is her first diner line.
- Gas stop, diner and kitchen still run from `src/game/25-capture.js`, because other chapters still use cones, security and section restart.
- Soup 30 and tank 30 are unchanged (approved prices).
- PROPOSED words: "Past Rusty. Stay hidden, kiddo." / "To Mars. It goes on without us." / "It goes on without us." / "A pretzel ship. That's our ride." / "Sass-something." / chip "Squatch: cross the lot to the crate."
- PROPOSED ART: Zip's pretzel ship (orange hull, pretzel, blue window, brown ramp, PHOBOS/MARS board); the crate labeled MARS.

From [#233](https://github.com/catolandingham/space-snack-quest/pull/233) (Leg 2):
- "I win this one, kiddo." replaces "The goat stays champion!" on Leg 2 only.
- Orange hull, pretzel and warm hold are PROPOSED ART.
- The card doesn't name Zip, since he isn't in the cabin.

From [#234](https://github.com/catolandingham/space-snack-quest/pull/234) (Chapter 3 opening, story-pass item 146):
- PROPOSED: "Whoa! A Squatch! ...Pretzel?" / "Folks here jump at a Squatch. Keep your head down." / "I'll sing to the rovers." / "You sing, I turn."
- PROPOSED ART: Zip the raccoon, the open hold, and the pretzel in his hand.
- The barrel hide is removed.

The whole Chapter 3/4 plan (items 145–175: riddles before the temple, Zip never calls security, no repeated riddles, rope-rescue retry, crate picked up at the Mars dock, MISSING poster, Reunion Dance, wordless THE END, and more) is in `docs/later/story/CH3-CH4-STORY-PASS.md` on the stack branches. Brian can say no in the PRs.

## 5. What's left, in order

1. **Rest of Chapter 3.** Zip's riddles (items 147, 149), the temple job, rovers and gate bots, Mops's sad walk and float-off, the rope rescue (items 153, 154), and the frightened local (item 155). Ends with the **Chapter 3 end note**.
2. **Leg 3.** Ride to Mars; disguise joke becomes "Will they know it's me?" / "Everyone knows that face now." (item 156).
3. **Chapter 4.** Items 157–173: the Mars dock crate and Searchlight Sneak, the MISSING poster, the family (Harry), the pink slip, the apology, the Reunion Dance, THE END pictures. Ends with the Chapter 4 end note.

Playable first drafts of the Chapter 3/4 pieces already exist outside the repo: `zipriddles`, `roperescue`, `searchlight`, `reunion` and `theend` (section 8). The repo has only the Chapter 2 pieces (`pieces/dishrush.html`, `dodgerusty.html`, `soupnote.html`, `pumpbell.html`), plus `zip-ride.html`, `ch3-found.html` and `cast-check.html`.

Work is **paused**. Brian's weekly usage passed his 85% stop point (85.5% on Dec 11, 7:03 AM PT). The limit resets Sun Dec 13, 7:37 AM PT. Work resumes only when Brian says go.

## 6. Open questions waiting on Brian

- His yes, or changes, on each draft PR: #223, #224, #225, #227–#234.
- His yes on the PROPOSED words and art above, and on the house rules for the game words.
- Hosting for the tap-to-play test pages, since the Netlify credits ran out. Choices: Render, upgrade Netlify, or wait.
- Where "Sass-something" goes (recommended: Blorp's first diner line).
- Whether to add an on-screen sound switch in the ship games. Sound is off by default and there is no switch yet (marked PROPOSED in the game notes).

## 7. Known problems

- **Netlify is out of credits.** Neither preview site can update. https://squatch-ch2-previews.netlify.app/ still serves (`/pr225/?piece=cast-check`, `/pr228/` to `/pr232/` with `?ch=2`), but `/pr232/` is an older commit (ca0ab63) from before the kitchen fix. https://squatch-pieces-c42t2zm.netlify.app/ (`/leg1/`, `/leg2/`, `/leg3/`) has the classic-rules ship games.
- **No previews of #233 or #234.** To try them you have to build or publish the branch.
- **A staged fix to hide the Netlify badge** (it covers NEXT, BACK and bottom-right buttons inside frames) was never deployed.
- **The #234 full-suite run listed 17 failing suites.** It was taken before the kitchen "back" fix. `ch2-next-step` passed after the fix on #232 (port offset 3600), but the full suite has **not** been re-run on the top of the stack. The other failures (for example `ch1-playthrough`, `kitchen`, `phone-tap`, `capture-rule`, `spacesuit-parkour`) are not yet triaged: some may be old Chapter 2 expectations, some real breaks. Do one full run, one suite at a time, before asking Brian for a yes.
- **#233 skipped the full `npm test`.**
- **No on-screen sound switch** in the ship games.
- **The classic-rules versions of the ship games are not in any branch** (section 8). The `ship/*.html` on #223 through #234 are the older versions.

## 8. Things Claude can't see, and where they are going

Each item below is **#235**:

- **Classic-rules pass of the ship games** -> `docs/handoff/ship-games-classic/`. Made on Dec 11 and deployed only to squatch-pieces-c42t2zm.netlify.app.
  - Classic rules in Reversi, Nine Men's Morris, Yacht, Hide the Snacks, Crazy Eights and Code Breaker, plus a new Big Tic-tac-toe (nine boards).
  - Normal level is about 50/50 for a typical kid; hard is near-unbeatable in Reversi, Morris and both Tic-tac-toes.
  - Each game folder has its HTML, `WORDS.md`, `NOTES.md` (rule choices, sim win rates), `test/` and a `.before-classic` backup. `classic-pass/` has the sim baselines and final runs. `leg1` to `leg3` are the leg pages.
  - I checked the git blob hashes: none of these files match `ship/*.html` on #223 or #234 (for example, tictactoe is 107 KB on the box and 89 KB in the repo, with no Big Tic-tac-toe). They need to be carried into `ship/` on a branch, under the house rules, if Brian wants them.
- **Chapter 3/4 piece drafts** -> `docs/handoff/chapter-pieces-ch3-ch4/` (`p5-zipriddles`, `p6-roperescue`, `p7-searchlight`, `p8-reunion`, `p9-theend`, `shared/piece-common.js`, and Brian's Dec 10 brief). These are self-contained canvas pages with `NOTES.md`, `WORDS.md` and tests. They are the starting point for the rest of Chapter 3 and Chapter 4.
- **Brian's decisions given only in chat** -> `docs/handoff/decisions-from-chat.md`.
- **Preview tools** -> `docs/handoff/preview-tools/` (`publish.sh` stages a PR branch as a tap-to-play folder; `check.mjs` screenshots it). There are no secrets in them; the Netlify deploy command is fetched fresh each time.
- **A few small stills** -> `docs/handoff/stills/`.

What stays truly invisible to Claude:
- **The cloud agents' chat reasoning** (rebuild bc-394a8bc8-5731-567d-a3e0-1723498a40b0, ship trip bc-f6fba347-bbe9-5985-86ad-5a0917b5f027, CI bc-f85f9d9d-8cab-5cf1-82dd-253897f69c88). Only their results are in the PRs. Their artifact links in PR bodies (cursor.com/agents/…/artifacts) need Brian's Cursor login.
- **Brian's conversation with Grok Bot**, beyond the decisions copied into `decisions-from-chat.md`.
- **Recorded voice feedback** (`/workspace/game-feedback`, mostly earlier rounds) and the full-size screenshot folders. Not copied, because of their size. Brian can ask for any of them.

Not yet played by a person.
