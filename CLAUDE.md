# Space Snack Quest: rules for every agent

A Sierra-style browser adventure for a 10-year-old (keyboard, mouse, touch).
Owner: Brian, designer and playtester, not a programmer. Clarity beats cleverness.

New here? Read docs/START-HERE.md first: what matters now (Chapter 1), the ranked problem list, and the loop to follow.
What to build: `docs/BRIAN-ASKS-OPEN.md`, everything Brian asked for that is not in the game yet, in his own words. Read "Build next" before choosing work. Brian's messages are the spec; the other docs are summaries that lag (2026-11-23: his newest music and morning asks sat unbuilt while work followed older lists). When something on it is built, remove its line in the same change.
Before sending Brian any picture, check everything visible in it against the approved look (locked rooms, approved characters), not only what you changed.

## Code
- Source is src/. index.html is build output: never edit it by hand. Build: npm run build.
- Tests: npm test (all). One suite: node tests/<name>.mjs. Chrome is found on a Mac; else set CHROME. Two worktrees running tests at once share ports (a suite's page can load the other worktree's game): give each its own `SSQ_PORT_OFFSET` (for example 2000), and never `pkill` test processes by a pattern that matches another worktree's run (2026-11-26: one builder's `pkill -f "tests/run-all.mjs"` stopped another's run).
- Debug: index.html?ch=2&phase=wash1&debug=1 opens a checkpoint with the state strip. ?scene=P3 opens a scene. On localhost, ?beat=day2 opens Day 2. The live site ignores it.
- Find code by quoted anchors, not line numbers. Rename only with npm run rename.
- New code goes in `src/modules/` as real modules (ES modules, bundled by esbuild into their own script that runs before the older program). New code meets the older program only through `window.SSQ` (`src/modules/bridge.js`): a rebuilt beat registers there by id; when a beat first needs engine functions (walking, catching, drawing), a hand-over for exactly those is added to the bridge. The older program guards every use (`window.SSQ && ...`) so the game still runs if the module script fails. Do not add new pieces to `src/game/`. When a beat is rebuilt as a module, delete its old code in `src/game/` in the same change. `src/game/` may only shrink: `tests/game-no-growth.mjs` fails if it has more lines, or a new file, than where the branch left main (Brian 2026-11-25; on 2026-11-24 the party branch had put the hall's sizing, the walk ring's bookkeeping and the singing rule in `src/game/`). `tests/module-build.mjs` checks each part sits in its own script; to prove a step changed nothing a player sees, compare builds with `node tools/compare-builds.mjs <git ref>`.
- A test that must see a short event (a hat pop, a flash) records it inside the page's `onTick`, not by polling `window.__state` from the test: polling every 30 ms missed a 0.3 second hat pop (2026-12-06, `tests/spacesuit-feel.mjs`).
- Code that reads pixels back from a canvas (`getImageData`) must still work when the pictures come from another site: raw.githack.com, the link Brian plays on, forwards every picture to raw.githubusercontent.com, and the browser then refuses the read. Ask for such pictures with `crossOrigin` on the web, catch the refusal, and never let one frame that throws stop the drawing (2026-12-07: Spacesuit Parkour's opening measured the octopus that way and his iPhone went blank at the hug; `tests/spacesuit-feel-webkit.mjs` now checks it in WebKit).
- Give a module's top-level functions names no other module uses at the top level. esbuild renames the second one (`frame` becomes `frame2`), and tests find some loops by name: `tests/party-dance.mjs` runs the dance view's frame loop by its name `frame` (2026-11-26: the bedtime story's own `frame` helper broke that suite).
- When you change how long a piece of state lasts, check everything else that reads it, not only the rule you are fixing (2026-12-07, spacesuit parkour: pipes stayed "not cleared" longer so he could land on them, and the next-thing-to-act-on hint kept pointing at a pipe already jumped).
- A character's size in a room comes from the room table (`room-scale.js` ROOM_SCALE, `room-sizes.js` adultPxFor), never from a design still or a close-up, and a cutscene's camera never shows a room closer than the game does (2026-12-07: the Spacesuit Parkour opening copied the stills' close-up scale 3.15, the hall is 1.3, and cropped the hall, so the party was about 5 times too big on a phone, after Brian had had it fixed "many times"). `tests/spacesuit-intro.mjs` shows the check: count the drawn pixels against the party's own drawing at the table's size.
- A character never shrinks to get through an opening: it is never scaled below its room size. It squeezes by pouring through, pressed only where it is inside the opening (`pourHeight` in `src/modules/spacesuit-intro.js`), arms first (Brian 2026-12-07: the opening's octopus was scaled to half size to fit the surprise door and squashed to a fifth under the airlock door). Test it against the party's own drawing in the same pose, in real pixels.
- A beat's state lives in its own `ch1*` game-state field, because ↺ (the step restart) and the chapter reset (`ch1ResetState`, which must clear that field) only know those fields. Anything a module keeps elsewhere (a timer, an open full-screen view) must end itself once the game state no longer has what started it (2026-11-26, the lunch sneak: an alarm close-up outlived a ↺, and a "ducked" pose outlived the counter).
- Modules that import each other in a ring (cutaway.js, home-morning-art.js, home-alone.js) must not read each other's constants while loading: a constant two of them need goes in its own small file (the Guardian Box's place: `src/modules/guardian-box.js`). The morning song is shared: `homeMusic.start(who)` and `stop(who)` name the beat, because the morning's own tick stops the song every frame when the morning is not running (2026-11-26, the home morning).

## Brian's design rules (full text: docs/REVIEW-RULES.md)
1. Every beat has a cause, a need it answers, and an effect. Armature: "Home is where love doesn't have to hide."
2. A 10-year-old must get it. Short lines. A cutscene beats a clever clue.
3. One new idea per beat. One bubble at a time. Nothing auto-advances, except (Brian, 2026-11-24, "30a") a cutaway picture with no words and nothing to tap: it plays by itself for 2 to 4 seconds, ending on a clear last frame, then the game goes on. One with a line or something to tap still waits for NEXT.
4. Nothing is named before it is shown; what a line mentions is visible and glows soft white while the line is on screen (named-glow.js). Yellow means only "go here and act" (Brian, 2026-11-28).
5. Draw it, don't describe it. No narration in parentheses.
6. Script lines are word for word from the spine. New or changed lines need Brian's yes.
   A line approved in Brian's own words is never rewritten in a batch review. Any proposed line change is shown to him old words next to new words, one by one (2026-11-30: 'You know I don't have opposable thumbs.' became 'I can't hold the cards.' in an 'All as suggested' batch).
7. Squatch talks to no stranger until Chapter 4.4. Singing only at lure spots and scripted bond moments.
8. Everyone who can see Squatch reacts every time, and shows a cone or an eye.
9. Every sighting has a felt consequence. Audits judge meaning; a string match is never a pass.
10. Bubbles sit over the speaker; overheard lines get an ear icon. No chip while a bubble is up.
11. The player always knows the goal, the next small step, and why something just happened.
12. Every side quest is funny or moves the story.
13. Never show an outcome without the event that caused it.
14. Locked room pictures. The rule in docs/locked-rooms/README.md, word for word: "Do not redraw a room freehand, and do not change these files, without Brian's yes and a new locked version." Mops's beard is his mop; no separate mop prop. Do not replace or restyle a locked picture. Any visual change needs Brian's approval first.
15. No Squatch eyes in vents or grilles anywhere (Brian, 2026-11-28 and 2026-11-30). No picture, inset or cutaway of his eyes at a vent, grille or grate; he waits out of sight. One exception (Brian, 2026-12-08, Snack Quest Chat): on pickup day, while Mops hides the Guardian board, Squatch's eyes show at the vent room's grate (the escape night's old grate eyes, commit 1bef4f2f; `pickup-guardian-board-art.js` gbGrateEyes, steps `grate` and `headbutt` only). Nowhere else.
16. Squatch and Mops are never hand-drawn or generated. Every picture of either one is built from the game's approved art: the game's own drawing code and poses (`drawSquatch`, `drawMopsOn`, the approved sheets in `docs/approved-art/`), as the game draws them, or a still rendered from the game itself. Do not draw a new pose, a new face or a new prop for them, and do not use an image generator. If a beat needs a pose the game does not have, list it for Brian and wait for his yes. Brian, 2026-11-28 (small win 7, logged in `docs/BRIAN-ASKS-OPEN.md` as "never hand-draw or generate Squatch or Mops"); his answer on 2026-12-04, "Yes", to all seven small wins, this one included (`docs/DECISIONS.md`). His own 2026-11-28 message is not quoted in the repo's docs: if you find it, put it here word for word. Why: without the rule in this file, builders kept drawing things (2026-12-08: Ranger Pip's draft drew a new red toy box).

## Conventions
- Capture: one rule everywhere. Seen, alarm, security comes, time to hide, "They lost you" if hidden;
  caught shows the lockup card ("LOCKUP", "{who} saw him.", the picture), then the section restarts.
  Do not add a new capture path. (Star rules: see docs/STORY-DECISIONS.md D1.)
- Prompts: every action reads "VERB · thing" (for example "HIDE · crate", "BUY · soup 30"), and the thing
  is visible where the prompt sits. The chip names who acts: "Mops: walk to the diner door."
- A ring and its trigger come from the same spot entry. Never hand-type a ring box.
- Every yellow outline of a thing in a picture or one the game draws is the rubber band (`bandPoints` and `bandOutline` in `src/modules/outline.js`): the convex hull of its drawn pixels, padded 4 px, at most 12 straight dashed sides with slightly rounded corners, never a line that follows a figure's every bump (Brian 2026-12-05, picked "Band" from stills). A flat rect (doorway, wall) or a person or box the game draws keeps a rounded box (`plainOutline`). It goes round what is really drawn that frame, padded a little: a locked picture's thing boxed from its pixels, a thing the game draws from its own drawing (`src/modules/drawn-bounds.js`). Never a hand-typed box round a drawn thing, and only the real pixels of someone standing in front of the thing (feet below its floor line) cover its line, never a box round him (Brian 2026-11-28, fixes 66 to 68: the line round Mops cut across his face, the poster's line half vanished as he walked up, the bucket's line sat off the bucket).
- Every switch between Squatch and Mops goes through switchTo(who, why) and is announced.
- HUD: page text in fixed zones (top left: chapter, ↺, the sound button, stars; top center: goal chip; top right: faces, shown only
  where a switch to the other character is possible, Brian 19a),
  over the picture on a computer and in a bar above it on a phone. Do not draw status into the canvas.
  tests/hud-layout.mjs checks, at 375x812 and 1100x800 in eight states, that HUD boxes do not overlap each
  other (the sound button included, a 44 px target beside ↺, no longer under the picture), stay in their zone, use text of 14 px or more, hide under cards and
  flashbacks, that ↺ and the faces are 44 px targets, and that no face shows where no switch is possible.
  It does not check text drawn in the canvas.
- Menu and result screens (the title, the Continue screen, the end-of-chapter scoreboard) hide the joystick and the big ACTION/NEXT button (Brian, 2026-11-29; the one exception to 2026-11-23 "always show controls"). A screen calls `menuScreen(name, on)` from `src/modules/menu-screen.js`; do not hide them any other way.
- Easter eggs (optional taps, `src/modules/egg-*.js`) have no yellow anywhere and no finger margin round their thing: a pale-yellow stroke on the crate's POOP scratch read as a yellow arrow on every home goal (tests/every-goal-has-target.mjs), and a 12 px margin round the bucket stole the morning's walk up to Mops (tests/morning-order.mjs), 2026-11-28.
- His eyes peek out of hiding places (plants, crates, the mailbox slot); keep them (Brian, 2026-11-30). Draw them after the thing they peek out of is painted, and check with real pixels (`tests/plant-eyes-show.mjs`): a test that only sees the drawing called passed while a cutout covered them.
- A new key idea is taught once with a zoom-in card (spotlight on the thing, one line): teach(id, at).
- A cutscene or opening that can be skipped uses the game's SKIP button and its rule (`src/modules/skip.js`: up 3 s in, white, top right), never a tap-anywhere skip of its own (Brian 2026-12-07, the parkour opening).
  Scenes built as pages (`pieces/*.html`, opened by `src/modules/piece-host.js`) are covered by this rule: each draws the shared white "SKIP · scene" button, top right, 3 s in, and never a SKIP of its own. `tests/scene-skip.mjs` checks all eight pages (2026-12-23: they each drew their own SKIP at the bottom left from the first moment). The four older mini-games (Rope Rescue, the pump bell, Dish Rush, Dodge Rusty) keep theirs.
- A test reads a run's results right after that run: a check added between a run and the reads that judge it changes what they read (2026-12-07: new slide checks left the lunge check judging a 1-second run). A sim bot treats a pattern's pieces (one `group`) as one obstacle (2026-12-07: a per-piece bot halved the careful sim's survival).

## How work gets done
- Every task states how to verify it. Done = the verify command passes, npm test passes,
  and a separate reviewer agent read the diff against this file. Authors never grade their own work.
- Add a test with each fix. Break the fix once and watch the new test fail before trusting it (2026-12-07: a "no leftover jump" test pressed Space while the card was up, which the game ignores, so it could never fail). Tests guard regressions. Brian's recordings judge how it plays.
  Do not drive a browser by hand to playtest.
- When an agent makes a mistake, write the fix into this file or docs/REVIEW-RULES.md in the same PR.
- Prefer small files and data tables over numbers typed in many places.
- Every PR updates README.md and docs/MASTER-BACKLOG.md and says "Docs match main: yes."
- Report to Brian in plain English in chat: what the player will notice, one screenshot, the verify output.
- No merge or deploy without Brian's yes, written in the PR.
- Reports and PR bodies use `docs/HANDOVER-TEMPLATE.md`. Anything not checked is NOT ASSESSED, never passed. End with "Not yet played by a person" unless `QA-LOG.md` covers that commit.
- Big docs have a section index. Read the index and one section (`node scripts/md-section.mjs extract <file> "<heading>"`). To add a section, insert it after the `<!-- /section-index -->` line (a heading's first match is in the index table itself), then `node scripts/md-section.mjs stamp <file>` (2026-11-26: a new DECISIONS section went into the index and the stamp erased it). Do not read `docs/DECISIONS.md`, `docs/CH1-LINES-FOR-BRIAN.md`, `docs/MASTER-BACKLOG.md`, `docs/STATE.md`, or `docs/CH1-STORY-WALKTHROUGH.md` whole unless asked.
- `docs/TUNING-PINS.json` is the approved numbers. Changing one needs Brian's written yes in the PR, called out in the PR body.
