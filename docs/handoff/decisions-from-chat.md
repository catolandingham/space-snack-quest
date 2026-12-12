<!-- section-index -->
**Section index.** Read this index, then only the section you need. Do not read this file whole.

| Lines | Heading |
| --- | --- |
| 8–30 | # Brian's decisions that live only in chat (or only partly in the repo) |
<!-- /section-index -->
# Brian's decisions that live only in chat (or only partly in the repo)

Collected Dec 11, 2026 for Claude. "In repo?" was checked against `docs/DECISIONS.md` and `docs/later/story/CH3-CH4-STORY-PASS.md` on `cursor/ch3-found-40b0`.

| Decision (Brian, in chat) | In repo? |
|---|---|
| Ownership: "You own the rebuild of Chapters 2, 3 and 4... make the decisions yourself, without asking me, by using what Chapter 1 taught us." Priority: rulebook + DECISIONS.md, then answers 134–144, then judgment. Claude reviews; Brian says yes in each PR. At each chapter's end, an end note (decisions, words and art list, play link). | Partly (story pass header, PR bodies). Not as one written rule. |
| Order: Chapter 2, Leg 2, Chapter 3, Leg 3, Chapter 4. Check each plan against the Chapter 1 mistakes; a separate 11-year-old and strict-reviewer pass for each step. | Partly (plan-check docs). |
| "Stop usage if/when we get to 85% usage for week." | No (chat only; a budget rule, not a game rule). |
| Leg 1 rip lines are approved. Squatch is plain afterward; Mops keeps the snipped beard. | Yes (DECISIONS.md "The rip (Brian, 2026-12-11)"; story pass "Already settled"). |
| Dish Rush art approved. | Yes (DECISIONS.md "Chapter 2's kitchen wash is Dish Rush"). |
| Zip's pretzel ship is the ride. | Yes (DECISIONS.md; story pass 145). |
| The crate goes on to Mars. | Yes (#232 end note; story pass 157). Not a separate DECISIONS.md heading. |
| The player writes the soup note as Mops. The pump bell replaces the song. | Yes (DECISIONS.md). |
| Jail bars: match the pieces. | **No: chat only.** |
| SKIP bottom-left in pieces, top-right in legs; yellow only for the go-here hint; sound off by default; buttons 44 px+, text 14 px+. | Mostly in the rulebook and BRIAN-LENS; the SKIP placement split is mainly in PR bodies. |
| Never push to main or feat/*, never merge, never touch PR #199; draft PRs titled "Do not merge until Brian says yes in this PR". | Followed in every PR. The #199 rule is chat only. |
| Never touch Chapter 1, the handshake, the title screen, or the Battle Ostriches hook. Side pieces must not become a second game. | Partly. |
| Words verbatim; PROPOSED / PROPOSED ART / PLACEHOLDER markings; docs/locked-rooms/ never changed; src/game/20-ch2.js deleted and src/game/ only shrinks. | Yes (tests and PR practice). |
| Per-PR checklist: npm run build, suites one at a time with their own SSQ_PORT_OFFSET, [skip ci], 20-minute cap, local results pasted, one full run before asking for yes, 390x844 robot playthrough plus stills, md-section stamp, "Not yet played by a person". | Practiced in PRs; the checklist itself is chat only. |
| Brian needs tap-to-play links (he can't download HTML), and he wants a message as soon as a build is playable. | Chat only. |
| Ship games classic rules: classic rules in all games, Big Tic-tac-toe, normal about 50/50 for a kid, hard near-unbeatable in Reversi, Morris and both Tic-tac-toes. | Only in `docs/handoff/ship-games-classic/*/NOTES.md` (pending), not in `ship/`. |
