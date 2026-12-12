# Start here

For any model or person picking this project up. Read this page, then `CLAUDE.md`. Ten minutes.

## What Brian is building

A funny sneaking adventure in a browser for a 10-year-old, played mostly on a phone. Squatch hides who he is on a space station; Mops the goat is his friend. Brian designs and playtests. He does not code and does not read GitHub. He judges by playing and by watching video in chat.

The game's one link is squatch.onrender.com (it builds `main`). The old space-snack-quest.onrender.com site was deleted on 2026-11-23 on Brian's word ("We can drop first website and just go with Squatch"); do not send that address.

Right now one thing matters: **make Chapter 1 great**. Everything else waits.

## What the game should be

Everything Brian wants for Chapter 1 is already written down. It was checked on 2026-11-14 against every message he wrote. Use these four, in this order, and nothing else:

1. `docs/CH1-STORY-WALKTHROUGH.md`: the story in 61 small beats. What happens, the words, what the kid does. Day 1 is beats 1 to 21.
2. `docs/BRIAN-LENS.md`: how Brian judges a scene. One page.
3. `docs/locked-rooms/`: the room pictures. The game draws rooms from these.
4. `docs/grok-archive/squatchbot-brian-words.md`: Brian's own messages. Open it only when a beat is unclear. Search it; do not read it all.

One more, for how a room looks: the room sheets in `docs/CHAPTER-1-PROBLEMS.md` (the party hall has one). The walkthrough does not hold every decision about a room. Some live only in `docs/DECISIONS.md` and `docs/old/OPEN-ASKS.md`. On 2026-11-15 the party hall was built from the walkthrough alone and missed the stage, the snack bar, the vent and the guests' height. Before you change a room with no sheet, search `docs/DECISIONS.md` and `docs/old/OPEN-ASKS.md` for the room's name and its objects, and write a sheet first.

Open pull requests and branches: only the ones named in `docs/CHAPTER-1-PROBLEMS.md` matter. Everything else is leftovers from old attempts. Do not continue, merge or copy from them.

The game does not yet play the way the walkthrough says. Closing that gap, one beat at a time, is the job. The other files in `docs/` are old plans and logs. Do not read them unless a problem names one. Do not write new ones.

## What went wrong before

Several models each announced a plan, changed many things at once, said it worked, and the game got worse. The causes, so you do not repeat them:

1. "It passed" meant "it passed on my machine". GitHub runs the suites a change touches once a pull request is ready, and every suite once by hand before Brian says yes. Only a green check on GitHub counts. See `CONTRIBUTING.md`.
2. The tests checked code, not what a kid meets. Now a robot plays Chapter 1 by touch from start to score card (`tests/ch1-kid-play.mjs`).
3. Fixes were chosen by whatever was noticed last. Now there is one ranked list: `docs/CHAPTER-1-PROBLEMS.md`.
4. Big changes mixed fixes with new ideas, so nobody could tell what broke. Now: one problem, one pull request.
5. Brian was asked many questions at once with no background. Now: one question at a time, with the background he needs to answer it.
6. Moments Brian described as things the kid does by moving (sneak, steer away, step into the photo) were built as buttons that play the moment for him. Before building a beat, say back to Brian what the kid will do with his fingers, and get his yes.

## The loop

Do this, and only this, until the list is empty or Brian redirects you.

1. `git fetch`, then look at `gh pr list`. If someone else has pushed work on the same thing, stop and tell Brian.
2. Take the top item under "Build next" in `docs/BRIAN-ASKS-OPEN.md` (Brian's own asks that are not in the game yet, newest first; since 2026-11-23 this comes before the older problem list). Then the top unfixed problem in `docs/CHAPTER-1-PROBLEMS.md`. If it says "Needs Brian", ask him that one question first, with a picture if it is about looks.
3. Branch from `main`. Change the fewest lines that fix the cause written there. Edit `src/`, never `index.html`.
   If the fix changes a rule every chapter uses (walking, catching, cones, the big button, the goal bar) and its code sits in one chapter's file, first move only that code to a shared file (`00-core.js` for rules, `60-frame-draw.js` for drawing) in its own pull request that changes nothing in play. Then make the fix in a second pull request. Never mix a move and a fix.
4. Take the problem off the `KNOWN` list in `tests/ch1-kid-play.mjs`, or add the test the list names.
5. Run `npm run build`, then `node tests/ch1-kid-play.mjs`. It must reach the score card and pass.
6. Mark the problem fixed in `docs/CHAPTER-1-PROBLEMS.md`. Update `README.md` and `docs/MASTER-BACKLOG.md`.
7. Picture check. Take a full-size still of every screen you changed (for the party hall: `node tools/hall-still.mjs`; copy it for other rooms). Check it against `docs/BRIAN-LENS.md` and the room sheet, line by line. Put the pass or fail table in the pull request (the template asks for it). Fix any fail you caused. List the others; do not hide them. Brian should never be the first to spot a problem a sheet already names.
8. Open a pull request. While it is a draft, put `[skip ci]` in the commit message. GitHub skips the checks on a draft, and also when the latest commit contains `[skip ci]`. When you mark it ready, that latest commit must not contain those words, or the checks still will not start. GitHub then runs the suites this change touches. Before you ask Brian, run every suite once by hand (Actions, check, Run workflow). A red check means not done. See `CONTRIBUTING.md`.
9. Show Brian in chat: what a kid will notice, in two sentences, plus a picture or `npm run kid-video`. Ask for his yes.
10. Merge only on his yes, written into the pull request. Then go to step 1.

## Do not

- Do not start a second problem while one is open.
- Do not rebuild or tidy code that the problem does not need.
- Do not add or change words on screen, or any locked room picture, without Brian's yes.
- Do not add a feature. Ideas go in `docs/MASTER-BACKLOG.md` under "Still open".
- Do not say something works unless you ran it in this session and saw it.
- Do not read the whole code base. It is 18,000 lines. Use the map below and search for the function name.

## Map

| You need | Look in |
| --- | --- |
| Chapter 1 as played today (scenes Q1 to Q9, QA party, QB lunch, QP keypad) | `src/game/12-ch1-redesign.js`, `14-ch1-day1.js`, `14-ch1-day2.js` |
| The white "VERB · thing" label over a spot (`drawCap`) | `src/game/60-frame-draw.js` |
| Chapter 1 scene 1 (start, song, Mops walking out, peek) | `src/game/15-ch1-scene1.js` |
| Older Chapter 1 scenes (O and S names); a few pieces are still used, but scene 1 itself is in `15-ch1-scene1.js` | `src/game/10-ch1.js`, `11-ch1-hall.js` |
| Walking, tapping, solid furniture | `src/game/00-core.js` (`walkTap`, `oh`) |
| Getting caught and where a part starts over | `src/game/25-capture.js` (`CH1_CHECKPOINTS`), `20-ch2.js` (`reSec`) |
| Goal bar, stars, faces | `src/game/80-hud.js` |
| Big button, stick, test hooks (`window.__ss`) | `src/game/90-input-shell.js` |
| Drawing the picture | `src/game/60-frame-draw.js` |
| Sight cones (used by every chapter, but filed in Chapter 2's file) | `src/game/20-ch2.js` (`seenCone`) |
| Every decision Brian has made | `docs/DECISIONS.md` (this wins when docs disagree) |

Files `10` to `14` are Chapter 1, `20` Chapter 2, `30` Chapter 3, `40` Chapter 4; the rest are shared by all chapters. About 200 shared pieces are misfiled in chapter files, most in `20-ch2.js`. Move them only as step 3 says, never all at once.

Open any scene in a browser with `index.html?scene=Q4&debug=1`. Chapter 1 from the top is `?ch=1`.

## Talking to Brian

Plain words, short. No code terms. One numbered question at a time, at the end, with the background he needs. Show, do not describe: a picture or a video beats a paragraph. If you do not know something, look it up before answering.

## Cost

Reading costs money. Stay inside the files the problem names. On your own machine run the one test you touched, and paste that result in the pull request. GitHub runs the suites that change touches once the pull request is ready. Run every suite once by hand before asking Brian. A draft skips the checks. See `CONTRIBUTING.md`.
