# Process review: is the build still clean, and has anything been dropped?

Look-only audit, 2026-12-04, asked by Brian: "let's have fable do a review of overall architecture and process to make sure you're still building a clean process. Could it also make sure we haven't dropped anything?" Read against main 329196b9, the 23 open pull requests, the 24 worktrees on the Mac mini, and the private notes folder. No game code was changed. Nothing was played.

## The summary in ten lines

1. The code is in decent shape. New work goes in small separate files as agreed, and the old program has shrunk from about 18,800 lines to 15,700.
2. The shrinking has stalled. Only 2 lines left the old program since Nov 30, and the two old Chapter 1 files you asked to delete are still there.
3. The same rule is written out in several places. The "who finds him as a ball" rule lives in five files, so your new "only guards find a ball" rule would need five edits.
4. The live game's own safety check on GitHub is red. One test (footsteps) fails about half the time there, and nobody is treating it as a problem.
5. Work is piling up. 23 pull requests are open, none has merged since Dec 1, and five you already said yes to are still waiting.
6. Your Dec 4 answers are not in the agreed tracking files. About 25 decisions live only in a private handoff note, which the handoff itself says is not a tracker.
7. The asks list on main stopped on Nov 23. The up-to-date list sits in an unmerged pull request (#164), and its first "build next" item is the cones mistake you already dropped.
8. Sixteen things you asked for or decided have no home at all: not built, no branch, not on any list. The top five are in Part 3.
9. Two pull requests hold the opposite of what you last said (#165 hall jokes, #164 cones rule). They need fixing before anyone builds from them.
10. Three changes would fix most of this: merge the list first, merge approved work before starting more, and write every answer into the list the same day.

---

## Part 1. Architecture: is the code still clean?

### 1.1 New code is going to the right place, and the guard test works

- `src/modules/` holds 212 files and 56,199 lines. `src/game/` (the old program) holds 16 files and 15,737 lines.
- The old program on main: 18,785 lines on Nov 23, 15,924 on Nov 29, 15,739 on Nov 30, 15,737 on Dec 1. `tests/game-no-growth.mjs` stops it growing.
- Only one module imports the bridge, and modules do not reach into the old program's globals (38 uses of `window.SSQ`, none of old globals).
- Verdict: the boundary is holding. Keep it.

### 1.2 The old program has stopped shrinking

- Evidence: 2 lines removed in the four days since Nov 30. `10-ch1.js` (1,503 lines) and `11-ch1-hall.js` (1,715 lines) went from 3,363 lines on Nov 22 to 3,218 now. The asks list (#164, item 29) carries your ask to delete them, and you agreed on Dec 4 (handoff, answers 27 to 29).
- Why it matters: the rule says "may only shrink", and the test only checks "did not grow". Nothing makes it shrink.
- Small fix: one pull request that tags the last commit holding the two files (`old-chapter-1`, as answered to you in chat), deletes whatever of them no scene reaches, and lowers a line ceiling written into `tests/game-no-growth.mjs` so the number can only go down.

### 1.3 The bridge has become the biggest shared file, and every beat edits it

- Evidence: `src/modules/bridge.js` was 32 lines on Nov 22, 158 on Nov 23, 686 on Nov 29, 801 now. It has 61 imports and about 134 members. The old program hands over a 71-line block of engine functions (`src/game/15-ch1-scene1.js:92`) and calls `SSQ` 385 times across 61 different names.
- Why it matters: almost every open pull request touches it, which is one reason the handoff warns to "expect index conflicts". CLAUDE.md says a hand-over is added "for exactly those" functions a beat needs. In practice the bridge also re-exports drawing helpers, sounds, labels and sizes.
- Small fix: do not rewrite it. Split it by topic into three or four files that `bridge.js` joins (`bridge-draw.js`, `bridge-sound.js`, `bridge-eggs.js`), in one pull request that changes nothing in play (`node tools/compare-builds.mjs main` proves it). Then two builders rarely edit the same file.

### 1.4 Rules are copied instead of shared

**The ball rule (R43) is written five times.**
- `src/modules/lunch-sneak.js:238-264` (`ballWatch`)
- `src/modules/evening.js:1469-1470` and `:1757-1771`
- `src/modules/escape.js:738-744`
- `src/modules/pickup.js:732-740`
- `src/modules/loading-bay.js:1088-1096` (here the 70 and the 2 are typed as bare numbers, not read from the shared setting)
- The numbers live in one place (`engine().ball`, set in `src/game/15-ch1-scene1.js:184`), but four files carry their own fallback `{ radius: 70, seconds: 2 }`, and the logic of who counts as noticing is separate in each.
- Why it matters now: on Dec 4 you settled that a ball fools everyone except guards. That change must be made five times, and the audit in #163 exists because this kind of copy already went wrong for vents.
- Small fix: one file, `src/modules/ball-rule.js`, with one function (who is near, whose cone is on him, for how long, guards only). The five beats call it. Build the guards-only change there, once, with one test.

**The vent rule has two copies on main.**
- The party uses `party-vent.js`. Night one has its own copy inside `src/modules/evening.js:1738-1752` and draws its own tufts at `:2504` and `:2632`.
- #167 already moves night one onto the shared file. Keep that. The tuft size you asked for ("Tuft needs to be bigger") should be changed only in `party-vent.js`.

**"Does the cone see him" has four versions.**
- `party-watch.js:172` `coneEdge`, `:187` `coneSees`, `:191` `coneSeesPoint`; `bay-watch.js:67` `coneOnBody`; `loading-bay.js:1030` `outlineSees`.
- How long a look must hold before it counts is also set twice: `SEEN_TOO_LONG_SECONDS = 0.8` (`party-watch.js:33`) and `BAY_HOLD = 0.5` (`loading-bay.js:105`).
- REVIEW-RULES already records three mistakes from this ("Sight uses the same test as the drawing"). Your Dec 4 cone rule (a cone shows only when he is close enough to be caught and not in disguise) will need the same change in each.
- Small fix: one `sees(cone, squatch, room)` in `party-watch.js` that takes the room's size, and one hold time. Do it as a no-change move first, then build the cone rule on top.

**The big scene files keep growing.** `evening.js` 3,267 lines, `escape.js` 2,475, `pickup.js` 2,455, `loading-bay.js` 2,027. CLAUDE.md says "Prefer small files". These four are where the copies above live. No rewrite is needed. Each time a shared rule is pulled out, these shrink.

### 1.5 Test-suite health

- **Size and time.** 230 test files, about 225 suites. The full run takes about 75 minutes on GitHub (#155: build check 15:26, summary 16:47) and about 70 on the Mac. GitHub's limit was already raised from 30 to 90 minutes (`.github/workflows/pr.yml:17`). At the current rate of about 10 new suites a day it will pass 90 minutes within two weeks.
  - Small fix: let `tests/run-all.mjs` run two or three suites at a time, each with its own port offset. The ports are already per suite (165 different ports, 9000 to 9999). That would bring the run to about 30 minutes.
- **Main's own check is red.** The live site builds main. The last three finished checks on main failed: at 329196b9 (`footsteps.mjs`), at d9aac71c (`section-index.mjs`), at b754cfda (a music suite). Of the last 30 checks on main, 9 passed, 10 failed and 11 were cancelled. START-HERE says "Only a green check on GitHub counts."
- **One flaky suite is failing pull requests at random.** `tests/footsteps.mjs` failed on GitHub on #155, #158, #160 and #167 with the same message (a guard's footstep counted while "movedNow" lists both guards), and passed on #156, #157, #165 and #166, which branch from the same main. #167's body says "All 227 suites passed" from the Mac run while its GitHub check is red. So the local run and the GitHub run disagree, and the local one is being believed.
  - Small fix: fix `footsteps.mjs` first, before anything else merges (it reads who moved one frame late; REVIEW-RULES already has that lesson twice). Until it is fixed, a red check must be named in the pull request with the failing suite, never passed over.
- **Ports.** Sound today: one offset per run, 1000 apart, own log file (BRIEF rule 6). CLAUDE.md still gives the old advice ("for example 2000") and does not say "at least 1000 apart" or "own log file". Copy BRIEF rule 6 into CLAUDE.md so it outlives this handoff.
- **Tests that read the code instead of the game (rule 9: "a string match is never a pass").** These pass or fail on how the code is typed, not on what a kid sees:
  - `tests/party-bar-goal.mjs:27-29` (three checks, all pattern matches on source text)
  - `tests/cone-nearness.mjs:35-37`
  - `tests/squatch-look.mjs:19-35`
  - `tests/people-scale.mjs:121-127` (looks for `"const CH1_GUEST = 1.8"` being absent)
  - `tests/thought-cards.mjs:35`
  - About 15 suites never open the game at all. Some of those are fine (they run real rule code, or check docs). The five above are not.
  - Small fix: no sweep. When a builder next touches one of these scenes, replace the pattern check with one that reads the drawn picture or the game state, in that same pull request. Add one line to REVIEW-RULES naming these five so reviewers reject new ones.
- **Every full run rewrites a tracked picture** (`docs/audit-shots/night-obstacles/snacker-cone.png`; handoff, "Mistakes made today"). Small fix: have that suite write its still outside the repo, as REVIEW-RULES already says stills must.

### 1.6 Docs sprawl and drift

- **START-HERE.md contradicts CLAUDE.md in four places.**
  - Its map sends a new helper to `src/game/12-ch1-redesign.js`, `14-ch1-day1.js` and `10-ch1.js` for "Chapter 1 as played today". Chapter 1 as played is in `src/modules/`.
  - Step 3 of its loop says to move shared code into `00-core.js` and `60-frame-draw.js`. CLAUDE.md says "Do not add new pieces to `src/game/`."
  - It says "Do not start a second problem while one is open." 23 are open.
  - Its Cost section says to let GitHub run the full suite and run only two tests locally. BRIEF rule 6 has every builder run the full suite locally.
  - Small fix: one docs pull request that rewrites the map and the loop to match CLAUDE.md and the lane in 2.2 below. Twenty lines.
- **Two of the five agreed tracking places are no longer used.** `docs/CHAPTER-1-PROBLEMS.md` was last changed on Nov 26 and still ranks problems in the old Chapter 1 (problem 1 is "A catch at the party leaves the game stuck in the bedroom"). The `KNOWN` list in `tests/ch1-kid-play.mjs:31` is empty (`{}`). START-HERE's loop still tells builders to use both.
  - Small fix: either retire the problems file (one line at its top pointing to the asks list) or bring it up to date in #164. Do not leave it half alive.
- **`docs/` has 40 entries**, including nine "LINES-FOR-BRIAN" files, `STATE.md`, `PROMISED-NOT-DELIVERED.md`, `ASSESSMENT-2026-11-22.md` and an `old/` folder. START-HERE says "Do not write new ones", and that has mostly held since Nov 26. Keep holding it. Move the dated one-offs into `docs/old/` when convenient.
- **REVIEW-RULES.md is 340 lines of "mistakes caught".** It is useful, and it is now too long for a reviewer to hold in mind. Small fix: a 20-line checklist at the top that groups the lessons (measure what is drawn; run the check against the old code to see it fail; shipped numbers only; one number in one place), with the dated stories left below as the record.

---

## Part 2. Process: is the way work flows still clean?

### 2.1 What the numbers say

- **Open pull requests: 23, every one a draft.** 16 were opened on Dec 4 or 5. The oldest is #122 (Nov 30).
- **Nothing has merged since Dec 1** (#154). Merges per day on main: Nov 30: 21, Dec 1: 1, Dec 2 to 4: 0.
- **Approved but not merged.** The handoff records your "Yes" to merging #149, #153, #157, #158 and #162, and later #161. Their state on GitHub tonight:
  - #149: conflicts with main, no check has run. The fixed branch is on the Mac, 16 commits ahead, not pushed.
  - #153: conflicts with main.
  - #158: check red (`footsteps.mjs`).
  - #157, #162, #161: green and mergeable.
- **Stacked branches: two.** #167 sits on #148, and #148 still needs the bigger tuft. #161 sits on #153, which conflicts. Each stack means a yes on the top one cannot be used until the bottom one lands.
- **Report-only pull requests: 7 open** (#132, #145, #146, #147, #152, #163, and #164 as docs). Four of them show a red check, which means nothing for a report but looks like a failure in the list.
- **Branches on GitHub not merged: 60.** About 28 are from before Nov 21 (old Cursor attempts). START-HERE says to ignore them. They still make every branch listing hard to read.
- **Worktrees on the Mac: 24.** Three belong to branches that merged long ago (`ssq-r7-pickup`, `ssq-r9-d`, `ssq-volume`), one is the dropped `ssq-cones`, one is a stale detached copy (`ssq-art`), one is a leftover preview. `ssq-lines` and `ssq-scanner` have uncommitted files. The main folder is 15 commits behind GitHub's main.
- **Review and full run.** Every code pull request opened Dec 4 names a separate reviewer and uses the handover template ("Docs match main: yes", "Not yet played by a person"). That part of the process is working. The gap is the one in 1.5: six of the code pull requests give a full-run count in the body, the rest say it passed without the count, and four show a red GitHub check that the body does not mention.
- **Builder pacing.** The handoff records the cause and the fix: "9 at once hit the 5-hour usage limit", now 3 or 4 at once. The limit is right. The trouble is that pacing counts builders, not unmerged work. Four builders a session, with no merges, still adds four open pull requests a session.
- **A third builder appeared.** #168 (Octopus Chase) was built by a Cursor agent on top of a Squatchbot commit. It adds a `side-games/` folder and a 954-line module, has no separate review named, and its pictures are links to an outside site. The rule since Nov 29 is that Grok reviews, tests and records, and building stays in Snack Quest Chat, with open Grok builds excepted. The side games were handed out on purpose, so this may be fine, but nobody has written down who owns #168, who reviews it, or how it joins the game.
- **The review page.** The handoff's build list still says to add clip cards to the "Squatch Fixes to Watch" page and to mark notes handled there (steps 1 and 11). That page lives in another claude.ai account, so clips now go to you in chat. Those two steps cannot be done as written, and the 13 notes on the page are all still marked not handled. Your notes themselves are safe: they are copied word for word into the handoff.

### 2.2 Is tracking staying in the agreed files?

No, not yet. This is the main process finding.

- **The asks list on main is 11 days old.** `docs/BRIAN-ASKS-OPEN.md` on main was last checked on Nov 23. The current list is #164, unmerged. A helper who follows CLAUDE.md ("Read 'Build next' before choosing work") on main reads a list that has none of your Nov 28 to Dec 4 asks.
- **#164's first "build next" item is wrong.** R1 still reads "Cones never fade to nothing while the watcher is on screen", the reading you dropped on Dec 4 ("I thought all cones just came up when someone was close enough to squatch to trigger it and he's not in a disguise. So, yes, drop that"). Anyone who merges #164 as it stands and follows it rebuilds the dropped work.
- **Your Dec 4 answers are in no tracking file.** I searched the asks list, the backlog, DECISIONS and the problems list on main and on every unmerged branch for "keep partying", "percent of fur", "Guards can spot a ball", "space ranger", "IN LOVING MEMORY", "leave a gift for Squatch", "PUT · rocket", "off the seam", "old-chapter-1" and "second recording". No hits anywhere. They exist only in `pickup-2026-12-04/HANDOFF-2026-12-04.md`, which says of itself: "This handoff is a session note, not a tracker."
- **DECISIONS.md on main has no entry dated after Nov 30.**
- **The private folder has become a second tracker.** It holds a running approvals log (`r9-approvals-2026-11-28.md`, 204 lines, entries through Dec 4), an audit folder, a morning note, a handoff, a Grok threads list and a prompts folder. Each was made for a good reason. Together they are the "new ways of tracking" you asked to avoid, and the Nov 30 audit already found that asks logged only there were the ones that went unbuilt.

### 2.3 Stop, keep, change

**Stop (5)**
1. Stop starting new builds while approved pull requests are unmerged. Merge first.
2. Stop keeping your answers only in a handoff or the private log. An answer is not recorded until it is in `docs/BRIAN-ASKS-OPEN.md` or `docs/DECISIONS.md` with your words.
3. Stop stacking a new branch on an unmerged one (#167 on #148, #161 on #153). Wait for the base, or build on main.
4. Stop opening a pull request for each look-only report. The rule (an `audit/<name>` branch with `docs/audits/<name>.md`) does not need one, and seven of the 23 open are reports.
5. Stop accepting "all suites passed" from the Mac when GitHub's check on the same commit is red.

**Keep (5)**
1. A separate reviewer on every pull request, and the handover template with "NOT ASSESSED".
2. Builders never push; the main session pushes after review. Never working around a refused push.
3. Three or four builders at once, each with its own worktree, port offset and log.
4. Only words from a source you wrote go in quote marks, and a one-letter answer approves only the option as it was written.
5. Clips and one question at a time, in chat, with a picture.

**Change (5)**
1. **List first.** Fix R1 in #164, add the Dec 4 answers from the handoff (Part 3 below is the checklist), and merge #164 before any other work. From then on the list on main is the only build list.
2. **One merge lane, run daily.** Order: fix `footsteps.mjs`; then #157, #162 (green now); then #149 (push the local branch), #153, #158, #161; then the rest as you approve them. Each one: update with main, full run, check GitHub is green, merge, check the live game.
3. **A ceiling on open work.** No more than about eight open code pull requests. When the count is at the ceiling, builders fix and merge, they do not start.
4. **Same-day recording.** At the end of each session the main session moves every answer you gave into the asks list or DECISIONS, and the handoff only points to them. The handoff carries state (what is half done, which worktree), never decisions.
5. **Tidy on merge.** When a pull request merges or is dropped, its worktree and branch go the same day. Today that means: remove `ssq-r7-pickup`, `ssq-r9-d`, `ssq-volume`, `ssq-art`, `ssq-cones` and the preview; close `art/night-snacker`; bring the main folder up to date.

---

## Part 3. Has anything been dropped?

How I checked. I listed every ask, answer and approved item in: `RANKED-LIST.md`, `approved-not-built.md`, `line-changes.md`, `morning-2026-12-01.md`, the story proposal's answers, the handoff's answers and build list, and both asks lists (main and #164). For each I looked for a home: code on main, an open pull request or branch, or a row in `docs/BRIAN-ASKS-OPEN.md` (main or #164) or `docs/MASTER-BACKLOG.md`.

The good news first. Every row of the Nov 30 ranked list (D1 to X3, O1 to O10) and all 35 rows of approved-not-built have a home, either an open pull request or a row in #164. Nothing from before Dec 1 has vanished, with the four exceptions in 3.2.

The quotes below are your words as written in the handoff's quoted text or the asks files.

### 3.1 No home at all: decided on Dec 4, recorded only in the handoff

Not built, no branch, no pull request, no row on either asks list or the backlog.

1. **The ball fools everyone except guards, and a card teaches it.** "This is when we teach him that hiding in a ball doesn't work with guards - shoud just be a popup that says this appears to work with other characters but won't work with guards - improve langauge - maybe show a visual and indicatee he'll need to hide in objects or run if a guard comes?" The line "Guards can spot a ball up close.": "Good, but let's maybe do a visual?" (Handoff, "The ball and guards, settled".) The code today lets anyone find a ball up close, in five files (1.4).
2. **The dance circle goes away after one dance.** "After you dance once, the circle should go away. but you can go back and keep goin gif you want. Agreed?" You then answered "Yes" to building it. (Handoff, card 11 and answer 8; build list item 8.)
3. **Snacks really leave the counter, and no Day 2 snack.** "What if we just dropped getting snack on day 2 enitrely? I think it reads dumb. Also, food should actually disappear from counter on day 1 and be gone on day 2 if player took it all". (Handoff, last round, item 22.) Row 22 in #164 still holds the older ask it replaces.
4. **The shirt is drawn in close-ups when he is not wearing it.** "It's just that shirt shouldn't show up in bar close up when he's stealing food or other scenes if he isn't wearing it." (Handoff, last round, items 8 and 16.) A bug with no row.
5. **The disguise meter counts fur covered.** "What if it's percent of fur? make sense?", then "1A". (Handoff, final question 1.) Row 16 in #164 still asks the older question.
6. **Pickup-day robots show cones from far away.** "On pickup day, why do all of the robots have cones? If they're not close to squatch they shouldn't, right?" (Handoff, card 13.) No row, and #164's R1 says the opposite.
7. **After the bar, a short chip.** The chip "Squatch: keep partying!" was approved ("2A"). "I don't think picture is needed except when you're back in room if you get caught. LIkely just a \"keep partying\" prompt or similar? or maybe nothing..." (Handoff, last round, item 9.) Row 9 in #164 still asks the question.
8. **The toy is a space ranger, and it is to be built.** "Okay, let's move forward with build if we can - cutaway like others once triggered." and "It shoudl be a space ranger". (Handoff, last round, item 26.) Row 26 in #164 still says "astronaut" and "held".
9. **GANITOR as a talk between the robots and Mops, later.** "I don't like ganitor reveal on day 1 - let's keep the current flow. Instead, why don't we move it to a conversation between robots and ganitor but that can be lower priority fo rnow unless you push bck. Drop the wnated poster idea" (Handoff, card 8.) The handoff says it goes to the backlog's "Still open". It is not there.
10. **Which recording the tape plays.** "Good, did we use the second recording?" and "mark it as something for other claud to check, don't worry about it". (Handoff, card 10 and answer 4.) Marked nowhere but the handoff.
11. **Hit Balloon.** You described the game in card 11 and asked for a Grok prompt. The prompt is in the private folder. There is no branch, no pull request and no row. (Octopus Chase has #168.) The older row in the asks list's "Needs your eyes" says the opposite ("if it's all wonky and confusing, forget it."), so a reader of the list would think the balloon is dead.
12. **Seven more Dec 4 answers whose question has a row but whose answer does not.** A builder reading #164 would ask you again or pick the wrong option: re-dress at home ("only what he didn't lose", row 8); conga ("drop for now", row 10); Mops's knowing line at the fur ("A", row 12); SKIP on every watch-only stretch over 8 seconds ("A", row 17); the flyer sneak cones ("Agree", row 20); delete old Chapter 1 with a saved tag ("agreed with all but should we save old chapter 1 code somwhere just in case?", rows 27 to 29); Ganitor D ("I think we can just drop it", row 31). Also unrecorded: the swirl on the hall floor vents ("A", show a still first), and the "Yes" to all seven small wins.

### 3.2 No home at all: from before Dec 4

13. **Four lines on screen that you never approved, and the question about them.** The Dec 1 morning note asked you: keep "The royal flush" (the cards secret's name) and the three LOCKUP sayings "Nice try, fuzzy." / "Smile for the camera!" / "Lost and found. Again."? No answer is recorded, and the question is on no list. They are live in the game, marked approved. (`morning-2026-12-01.md`, question 2; `line-changes.md` 1.4 and 1.5.)
14. **The other hall jokes that were removed by accident.** Your ask in #164 row 24: "We need what's a ganitor, early on. And we need hypo alien geni back!! The wanted poster is fun, where can we add that" and "Let's try them all". The Dec 1 note's question 3 ("which others come back, and where?") covered the rest of the 17 removed lines, such as "Goats peak early." and "My baby bed! A mop bucket. Still smells like lemons." That question is on no list, and those lines are on no branch.
15. **About 200 Chapter 1 lines still marked "pending".** The Nov 30 audit (X4) proposed one yes-or-no sitting after the story was decided. The story is decided. The item is on no list.
16. **The Mop-Off robots still skip their corners.** Your words in the asks record of the Snack Quest Chat (row 152, Nov 28): "during the game itself, I don't think you should force them from not cleaning the corners ... artificially having them not clean the corners doesn't totally make sense". The audit listed it as a thing to check on replay. It is not in #153 and on no list.

### 3.3 The home holds the wrong thing

- **#165, hall jokes.** The pull request is still titled "GANITOR, Hypo-Alien-Genic and the wanted poster are back" and has no comment. Your Dec 4 words take GANITOR off Day 1, drop the poster, and add the memorial plaque ("Yes, build it"; not a secret: "i don't think this counts as a secret, right? it's just more like looking around in the main room"; label "LOOK · plaque" approved). None of that is in the pull request or on a list.
- **#164, the cones rule.** R1 states the dropped reading (2.2). The decision itself ("So, yes, drop that") is not in DECISIONS.
- **#164, row 25 (verse 3).** It says nothing is built and the verse text is missing. The handoff found the verse was already turned into four secrets on Nov 28, three of them built. The row needs correcting.
- **#164, the evening window question.** You settled it: "If he rolls up int a ball, wecan keep him that way". The question is still on the list and the decision is not logged.
- **#148, #155, #166.** Each has one more change from your notes ("Tuft needs to be bigger"; "Yeah, I don't think th ecounter closeup is needed."; "Move eyes off the seam so it can be seen more easily."). The pull requests exist, so these are not lost, but the notes are only in the handoff and on the review page in the other account. Put each note in its pull request as a comment.

### 3.4 Only home is a branch that looks abandoned

| Branch | What it holds | State | What to do |
| --- | --- | --- | --- |
| `fix/cones-always` (Mac only, never pushed) | "Cones always on" | Dropped on purpose, Dec 4 | Remove the worktree and branch. Nothing to save. |
| `fix/vent-beard-scene` | The scissors close-up, the hoof stroke, pickups in hand | 214 commits behind main, no pull request, its own note says do not merge | Safe: row 13 in #164 says rebuild on main and copy from it. Keep the branch until that is built. |
| `art/handshake-eggs` | Handshake sketches | 472 behind, no pull request | Safe: row 15 in #164 names it as the sketch. Keep until the motion sheet is drawn. |
| `art/phone-layout` | Phone layout mock-ups | 472 behind, no pull request | Safe: row 18 in #164. Keep until built. |
| `art/ch2-rooms` | Chapter 2 room drafts with your three rounds of notes | 472 behind, no pull request | Listed in #164 section 4 only. That is its one home until #164 merges. |
| `art/morning-sing` | A 4-line fix that holds the sing-along close-up's last second | 240 behind, no pull request | Mentioned in row 19 of #164 without the branch name. Add the name, or it will be rebuilt from scratch. |
| `fix/party-snack-grab` (#122) | Snacks only at the snack end of the bar; the group photo waits for the close-up | Open since Nov 30, conflicts with main, no check has run. You said yes to it as small win 7 | At risk. Rebuild on main or update it this week. |
| `art/night-snacker` | The older night snacker | 276 behind, replaced by card night | The audit said close it on Nov 30. Still there. Close it. |
| `fix/bucket-home` (#149) | The bucket fix, approved to merge | The good version is on the Mac only, 16 commits not pushed | Push it. If the Mac's folder were lost, the approved work would go with it. |
| `fix/rollup-button`, `fix/office-robot-cone` | Older tries | Pull requests #116 and #120 closed, replaced by #124 and #127 | Delete the branches. |

### 3.5 The count

- 16 items with no home (3.1 and 3.2), of which item 12 bundles nine smaller unrecorded answers.
- 5 homes that hold the wrong or outdated thing (3.3).
- 3 branches at real risk (#122's work, the unpushed #149, `art/morning-sing`), and 4 to delete.

The five that matter most:
1. The ball and guards rule with its teaching card (a rule change in five files, approved line and all).
2. The play-as-Mops ending of Day 1, which you called "asap". It does have a row (23 in #164), but only there, the approved words ("Mops: leave a gift for Squatch", "PUT · rocket", "STAMP · note", "Great, yes") are only in the handoff, and no branch exists. It is one unmerged doc away from being dropped.
3. The dress-up group: the shirt bug, the fur-percent meter, and the new pieces. You wrote "have asked a few times here."
4. #165 holding the opposite of your decision, with the memorial plaque recorded nowhere else.
5. The cones rule: R1 wrong in #164, the decision unlogged, and the pickup-day robots unchecked.

---

## NOT ASSESSED

- Whether each "built" row in the Nov 30 audit is still right. I relied on that audit and on #164's recheck.
- The content of each open pull request's diff. I read their bodies, checks and file lists, not their code.
- Chapters 2 to 4.
- The review page itself (it is in another account). Its notes were read from the handoff's copy.
- Why `footsteps.mjs` fails on GitHub. I read the failure message, not the cause.

## GUESSED

- "About 75 minutes" for the GitHub run is from one pull request's log times.
- That #168 has no separate review: its body names none. One may have happened in a Cursor thread I cannot see.

Not yet played by a person
