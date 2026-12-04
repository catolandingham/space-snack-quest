# Rules Brian meant for everywhere, and where they are not built

Read from `origin/main` at `0ccecb3e` (Merge pull request #142, home looks). Look-only: the rules were read from `CLAUDE.md`, `docs/REVIEW-RULES.md` and `docs/DECISIONS.md`, then each place in Chapter 1 where Squatch walks free was checked in the code. Nothing was played and no tests were run, so every line below is read from code, not seen on screen. No game code changed.

Why this was done: on 2026-12-04 Brian watched the Day 2 loading bay and saw Squatch walk over the floor vent and nothing happened. The vent rule was built in the party hall and the night bay and never turned on in the Day 2 bay. He asked: "can / should we audit for similar ones?"

Not repeated here, already being fixed: Day 2 bay vent fur (`fix/scanner-alarm`); eyes in the Day 2 bay plant (`fix/plant-eyes`); eyes in the vent room grille picture (`fix/no-vent-eyes`); eyes at the lunch crates, the mailbox lead-away, the snack bar by the window, the night bay plant and inside the pickup vent (`fix/eyes-everywhere`); no capture in a whole costume at the party (PR 160); the 42-star split (PR 161); the tape recorder (PR 159).

Marks: FAILED means the rule is not built in a place it should be. NOT ASSESSED means only play would tell. GUESSED is a size or a reading I could not check.

## Failures

The one rule is the vent. Brian, 2026-11-23: "make sure we still have the rule about vents swirling and that if squatch gets too close at any time, it sucks in fur and sets off alarm." And 2026-11-25: the vent sucking in his costume. And the decision "Vents behave the same everywhere" (2026-11-26, from his video notes). Today the fur and costume rule runs only in the party (`party.js`, `party-free.js`) and on night one (`evening.js`, the night bay and the night hall). The swirl is drawn in more places than the rule is.

### 1. Party hall floor vent, Day 2 lunch sneak: no swirl, no pull

Squatch walks the whole hall floor here, including the vent's corner. The hall's picture shows the vent, and nothing draws its pull or reacts. The lunch view turns the vent off (`lunch-sneak.js`, `vent: false`). A player walking over it sees nothing happen, the same as the Day 2 bay.

Size: small (switch the view on, call the party's vent rule). GUESSED: whether Brian wants the hall vent on by day. His 2026-11-26 line says the floor-vent rule "applies at night unless the vent is off". Ask him.

### 2. Party hall floor vent, Day 2 cleaning-robot sneak (beat 36b): same

Same place and same `vent: false` (`loading-bay.js`, `drawHallSneak`). Same fix as number 1.

Size: small.

### 3. Pickup day loading bay floor vent: swirl, no fur, no costume tug

The swirl is drawn (`pickup.js`, `drawBayVentPull`) and Squatch walks the bay, in the goat costume for the last walk. Standing at the vent does nothing. No fur goes in and no costume piece is pulled off. Brian's words, 2026-11-25: "the vent sucking in his costume."

Size: medium (the bay's vent rule in `evening.js` is built for night one only; it needs to be shared, and a costume case added).

### 4. Escape night loading bay floor vent: swirl, no fur

The swirl is drawn (`escape.js`, `drawBayVentPull`) while Squatch sneaks across the bay (the step `sneak`). No fur or alarm. The night bay of night one has the rule; this is the same room a week later. GUESSED: the straight walk to the big wall vent does not pass the floor vent, so only a player who wanders there would see it.

Size: medium (same shared fix as number 3).

### 5. Party hall floor vent, escape night and pickup day: not drawn, no rule

Squatch walks the hall in the escape (the trip to the bar) and on pickup day. Those scenes draw the hall without the vent's pull and have no rule. Night one's hall has both.

Size: medium.

## Not assessed (only play would tell)

- Scripted walks round furniture. Brian, 2026-11-26: "Nobody walks through furniture: every walk goes round it, checked by a test over every scripted walk." The test (`tests/scripted-walks.mjs`) covers the home morning and the bedtime story only. The escape, pickup, lunch and loading bay scripted walks have their own tests in places (`escape-bar-walk`, `escape-vent-walk`, `room-physics`) but no one test lists every scripted walk. I did not play them.
- "Walk through any open doorway" (Brian, 2026-11-26, #47). Built in the lunch sneak, the evening (`doorSpot`) and the escape and pickup walks (`escape-doors.js`). Not checked: the party's walk back home (`go-home`), home alone, and the Day 2 bay's walk. No "GO" button text turned up for them, so this is likely fine.
- Who is solid to whom: Squatch walking over a sleeping or standing person in rooms other than home. Seen only in code for the home room and the bay.
- Every robot always shows its cone: the sleeping night bay robots show none until the form is posted, by Brian's decision 125 (2026-11-27). The night obstacles (jogger, vacuum, dancers) use the shared cone helpers; not seen drawn.

## What was checked and is built

| Rule | Where it should hold | Result | Where |
| --- | --- | --- | --- |
| One capture rule, no other capture path | every beat | APPLIED | every capture calls `catchSquatch` (`party-capture.js`, `evening.js`, `escape.js`, `loading-bay.js`, `lunch-sneak.js`, `pickup.js`), then the LOCKUP card |
| Every switch goes through `switchTo` and is announced | every beat | APPLIED | no module sets who is in control directly; `tests/ch1-switch.mjs` |
| Vent fur, party hall | the party | APPLIED | `party.js` (`tickVent`), `party-free.js` (costume tug) |
| Vent fur, night bay and night hall (night one) | evening | APPLIED | `evening.js` (the `fv` rule, `NIGHT_STEPS`) |
| Vent swirl drawn | party hall, bays | APPLIED, except failures 1, 2 and 5 | `vent-pull.js`, `party-draw.js` |
| A cone reacts only after holding him about half a second | bots and guards | APPLIED | shared `watchTick`; the pickup and escape bots use it (`pickup.js` `botSees`, `escape.js` `robotSees`) |
| A hidden ball is noticed only after 2 seconds in reach | escape, pickup, lunch, evening | APPLIED | `ball` radius and seconds in `botSees` and `robotSees` |
| Every watcher shows a cone | escape, pickup, lunch, evening, bay, hallway pen, office | APPLIED | cones are drawn per watcher in each module; exceptions are the decided ones (asleep, docked, whole disguise) |
| Every room has a night look | night one, escape night | APPLIED | `night-look.js`; `tests/night-look.mjs`, `tests/evening-physics.mjs` |
| Two kinds of light, named things soft white | every beat | APPLIED | `named-glow.js`; `tests/two-lights.mjs` |
| Prompts read "VERB · thing" | every beat | APPLIED | `tests/action-labels.mjs` |
| Bubbles over the speaker, one at a time | every beat | APPLIED | `bubble-place.js`; `tests/bubble-rule-all.mjs` |
| Yellow outline round what is drawn, behind people in front | every room | APPLIED | `drawn-bounds.js`; `tests/outline-covered.mjs` |
| One tap rule: a tap on the yellow thing acts | every Chapter 1 scene | APPLIED | `thing-tap.js` |
| Walk through any open doorway | lunch, evening, escape, pickup | APPLIED | `escape-doors.js`, `evening.js` `doorSpot`, `lunch-sneak.js` |
| Feet stay on the floor | every room | APPLIED | `room-floor.js`; `tests/walk-areas.mjs` |

Not yet played by a person.
