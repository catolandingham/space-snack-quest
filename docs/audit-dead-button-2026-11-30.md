# Action button sweep: Chapter 1, 2026-11-30 (report only)

Brian, 2026-11-30: "when they're dancing, the action button should be faded since pressing doesn't do anything. can we make that apply all the way throughout?"

This report only lists the moments. It changes no game code. Snack Quest Chat builds the rule.

- **main tested:** `75ac3ed8d3a72623f5e82a8bfa81a5ada77ff459` (Merge pull request #118 from catolandingham/art/egg-tally, 2026-11-30 8:18 AM PT)
- **Screen:** 390x844, phone portrait, touch, headless Chrome. Stills are 390x844 screenshots, cropped to the top 520 px (the picture plus the controls) and enlarged 2x. `02b` is a 3x capture.
- **How it was played:** Chapter 1 from start to end with the game's own kid-play robot (`tests/ch1-kid-play.mjs`, its four parts day1, day2, escape and pickup). It ran at 390x844 with a monitor added (scratch, not committed). The `?beat=` links were also opened: `party:P1` to `P9b`, plus `P8b` and `P8c`. Every frame the monitor read the button's words, whether it was faded (opacity 0.4), whether something was covering it, and the game's state. Whenever the button showed **ACTION** (blue, full strength, nothing named), or showed faded, the monitor pressed it once in each new situation. It took a screenshot first, then compared the game state before the press and 0.4 s after. Times are game seconds.

## How the button works today (code, main @ 75ac3ed)

- `src/game/60-frame-draw.js` (end of `y5`) sets the label:
  - **NEXT** while a spoken line waits.
  - **VERB · thing** when an action is in reach (green).
  - **"~"** (faded, opacity 0.4) only while `!n.ctrl && n.cur.k === "until"` (a wordless walk) or while a cutaway or line is marked `auto`.
  - Otherwise **""**, which `src/game/90-input-shell.js` draws as a blue **ACTION** at full strength.
- A press runs `nf()` (`src/game/00-core.js`). If a line, card, panel, wait or cutaway is up, the press dismisses it (a cutaway marked `auto` is skipped). If not, the press runs the action in reach, if there is one. If there is no line and no action, **a press does nothing**. The only other reader is the kitchen duck's hold (`actionHeld`, pose `ball`).
- So the label being blue **ACTION** with no line showing means the press is dead. That happens whenever:
  - **(a)** the player has control but nothing is in reach (free play), or
  - **(b)** the story has taken control without an `until` step. The party's close-ups, the dance, the conga, the morning song and the escape's ball wait all run in their modules' own `tick`, not through the queue.

## Dead moments (full-strength button, pressing did nothing)

Story moments (no control) come first, party dance first. Every press listed changed nothing in the game state (scene, room, line, queue, action, control, poses, module step). Moments in **bold** are the main ones.

| # | Scene | How to reach | Label | Lasts (measured) | Still |
|---|---|---|---|---|---|
| 1 | **Party dance (Squatch's full-screen dance)** | `?beat=party:P6`, walk into the spotlight circle, DANCE · circle | ACTION (blue, full) | 21.0 s and 10.5 s (two dances in kid play) | `01-party-dance-fullscreen.png` |
| 2 | **Party: in the conga line** (Squatch dancing in the line with the guests) | `?beat=party:P6`. About 12 s into a song the conga forms; walk into its tail (or JOIN · conga) | ACTION (blue, full) | Until he steers away or the conga ends (song time 12 to 46 s): 5.9, 6.8 and 3.9 s in kid play (the robot walked off); 26.8 s standing still (link run) | `02-party-conga.png`, `02b-party-conga-3x.png` |
| 3 | **Party: the snack close-up at the bar** | `?beat=party:P6`, walk to the bar, GRAB · snacks | ACTION (blue, full); the picture's own LEAVE · bar works | 10.0 s (1.4 + 8.6) | `03-party-snack-closeup.png` |
| 4 | Party: group photo count-down and flash | `?beat=party:P6`, JOIN · photo when the photographer calls | ACTION (blue, full) | 3.0 s (then the Polaroid fills the screen) | `04-party-photo-countdown.png` |
| 5 | Party: the octopus hug (he is held for the squeeze) | `?beat=party:P6`, let the octopus catch him | ACTION (blue, full) | 1.5 s, 1.1 s, 1.1 s (three hugs) | `05-party-octopus-hug.png` |
| 6 | Party: closing time, the cheer, the lights dim and the announcement | `?beat=party:P8b` | ACTION (blue, full) | 4.4 s | `06-party-closing-time.png` |
| 7 | **Morning: Mops's song after the sing-along** (Squatch back in bed; "SKIP · song" shows top right) | `?ch=1`, play to SING ALONG and press it | ACTION (blue, full) | 21.4 s in three parts (12.0, 2.1 and 7.3 s, between Squatch's sung line and one NEXT line) | `07-morning-song.png` |
| 8 | Day 2 lunch: the split close-up after the snack at the plate | `?beat=day2`, play the lunch sneak to the plate (lu-snack) | ACTION (blue, full) | 1.4 s | `08-lunch-snack-closeup.png` |
| 9 | Day 2 night: posting the form in the bay, Squatch hidden | `?beat=evening:143` (step `post`) | ACTION (blue, full) | 3.0 s | `09-night-post-hangar.png` |
| 10 | **Escape: rolled up at the vent while the robot docks** (before the switch to Mops) | `?beat=escape:ball`, roll to the vent | ACTION (blue, full) | 11.5 s | `10-escape-ball-at-vent.png` |
| 11 | Party cleanup: the Polaroid in the picture after PICK UP · photo (as Mops) | `?beat=party:P9`, mop to the photo, PICK UP · photo | ACTION (blue, full) | 0.5 s. The press coincided with the robot's tap on the Polaroid, so the state change seen there was the tap's. By code the press is dead | `11-party-cleanup-polaroid.png` |

**Free play with nothing in reach** (the general case, "all the way throughout"): whenever the player can walk and no action is in reach, the button is a full-strength blue ACTION and a press does nothing. Measured in the robot's play (it walks straight to each goal, so a kid's time would be longer):

| Part | Played | Blue ACTION, free play | Blue ACTION, story (rows above) | Hidden behind a full screen | Faded |
|---|---|---|---|---|---|
| day1 (morning, party, bedtime) | 452 s | 168 s | 41 s | 41 s | 153 s |
| day2 (morning, lunch, bay, evening, night) | 409 s | 110 s | 8 s | 7 s | 210 s |
| escape | 250 s | 96 s | 13 s | 47 s | 60 s |
| pickup | 215 s | 60 s | 2 s | 0 s | 106 s |

The biggest free-play stretches:
- party P6 free play: 73 s, plus 16 s in the conga
- party P7 alarm run: 28 s in the hall, 10 s at home
- party P4: 16 s
- party P9 cleanup as Mops: 16 s
- the escape office computer step: 24 s
- the escape hangar sneak: 15 s
- pickup's spill step as Mops: 24 s
- the night post step in the bay: 58 s

Example still: `12-free-play-example.png` (party P6).

### About "when they're dancing"

- The guests' pair dance when the band starts (P3, "watching them dance") is **already faded** (6.3 s, an `until` step).
- The count-in line before it is also faded, but it is live (see below).
- At 390x844 the full-screen dance (row 1) **covers the button completely**: the full-screen canvas sits over the controls, so the button cannot be seen or pressed there. The game still sets it to a full-strength ACTION underneath.
- The dancing moment where the full-strength button is **visible** is the **conga line** (row 2), and party free play on the dance floor.

## Faded but live (a press on the faded button does something)

1. **Auto lines** (lines that move on by themselves). Measured at the band's count-in "Stormtop-vania 1-2-3-4-5!" (`?beat=party:P3`):
   - Untouched, the line stayed 2.03 s.
   - With the faded button pressed at 0.5 s, it ended at 0.68 s.
   - Cause: `nf()` skips only an `auto` *cutaway*; an `auto` *line* (`k: "bub"`) is dismissed like any line.
   - By code, the same applies to the other auto lines in `src/modules/auto-line.js`: the morning's sung lines, the beard's "Hey, stop that!", "FUR. STOP." and "HAIR. PROCEED." Only the count-in was pressed.
   - Still: `20-faded-but-live-count-in.png`.
2. **One-frame lag (edge case).** The button's look updates one render after the game's state. A press in the frame where a wordless walk (faded) hands over to a card or cutaway lands on the new card. The tap is kept and applied at 0.3 s, so the card is skipped.
   - Seen once: escape, the wall cutaway giving way to the letter cutaway.
   - Rare. Listed for completeness.

The faded button during wordless walks (`until`) and wordless cutaways did nothing on every press (about 40 presses across the run).

## Scenes not reached, or not counted

- **Full-screen views cover the button at 390x844**, so they are not counted as dead moments: the dress-up, the dance, the Polaroid, the FUR alarm close-up, the "There's more to find at the party!" card, the escape's Mop-Off and its close-ups. The button cannot be seen there. Brian may still want it faded under them if another screen size shows it (not checked).
- **`?beat=<number>` links** (preview hosts only) are ignored on localhost, so they were not used. The named links were used instead.
- **Party P2**: normal play went from P1 to P3. Reached only by link (free play only, nothing new).
- **Party endings P8b** (closing time) and **P8c** (home early): normal play took the alarm ending (P8a). Both were reached by link. P8c showed only free play.
- **Individual bay, evening, escape and pickup step links** were not opened one by one. Normal play went through every step in order, and the robot reached the end of each part (day1 to Day 2's morning, day2 to the escape, the escape to pickup day, pickup to the tally card).
- **Chapter 1 branches the robot did not take:** being caught in the party (day1 was caught 0 times), the other LOCKUP cards (day2 was caught twice), the lunch alarm, and choices at optional spots it skips.

## Handover

### PASSED
- Chapter 1 was played start to end at 390x844 by the kid-play robot in four parts. Each reached its end (day1 452 s, day2 409 s, escape 250 s, pickup 215 s; caught 0, 2, 0 and 0 times). The `party:P1` to `P9b`, `P8b` and `P8c` links were opened.
- Every full-strength ACTION and every faded button was pressed once in each new situation. The stills were looked at.
- The dead-press rule was confirmed in code (`nf`, `Bs`, `de` in `src/game/00-core.js`; the label in `src/game/60-frame-draw.js`).
- The auto-line faded-but-live case was confirmed by an A/B timing (2.03 s vs 0.68 s).
- Conga: a press while in the line left it joined, with no action, no line, and the idle clock still counting.

### FAILED
- (seen in passing, not part of this sweep) Run at 390x844, `ch1-kid-play`'s own "button-size" check failed in all four parts: the button measured 104x104 in the first second, then 97x97.

### NOT ASSESSED
- Other screen sizes and landscape (the full-screen views may not cover the button everywhere).
- Every auto line except the count-in (the others are by code only).
- Sound: a press runs `VV()`, which only starts the sound engine on a first tap. No sound was checked.
- Branches the robot did not take (see above).
- A real phone (headless Chrome only).
- No full `npm test` (nothing was changed).

### GUESSED
- That "when they're dancing" means the conga line or the full-screen dance. P3's pair dance is already faded.
- Durations are from one robot's play. A kid who stands still makes rows 2 and 3, and free play, last longer.

Not yet played by a person
