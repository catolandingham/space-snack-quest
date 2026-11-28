# Portrait phone layouts

A proposal only. No game code, no room picture, and no existing file was changed. The pictures are mocks at 375×812 (saved at 2×, so the files are 750×1624).

The gray bands marked **notch** and **home** are the phone's own bars, drawn on the mock so you can see them. The game does not draw them.

## The scene

Chapter 1, the home morning, beat 23. Squatch is in the closet room. The line on the picture is his real line, drawn by the game: "He forgot his lunch!" The button says NEXT, which is what it says while a line is up.

The yellow chip, "Squatch: take the lunch", is the next moment. The game hides the chip while a line is up (rule 10). Both are drawn here so you can see where each one sits. They do not appear together in play.

The chip waits 20 seconds while the outlined thing is showing. The capture moved that clock forward so the chip could be photographed. The words and the drawing are the game's.

## Why the picture is small

The room is a 960×640 picture, a 3:2 frame. On a 375-wide phone the whole room can be at most 250 px tall. Today it is 239 px tall (8 px of page padding, and the frame).

Measured on the real page at 375×812:

| Piece | Place |
| --- | --- |
| HUD bar | 359×126 at the top. It stays 126 px tall even when only "Chapter 1" and ↺ are in it. |
| Picture | 359×239, starting 134 px down. |
| Joystick | 128 px, just under the picture. |
| NEXT | 104 px, in that same row. |
| Sound | 44 px, at the right of that row. |
| Empty space | The page ends about 519 px down. About 290 px under the buttons is blank. |

The letters in the bubble are about 10 px tall upright. The HUD text is 14 px, which is the rule. Sideways, on an 812×375 phone, the same picture is 473×315, the joystick sits to its left, NEXT and the sound button sit to its right, and the HUD sits on the picture. The bubble's letters there are about 14 px.

The page sets `viewport-fit=cover` and does not inset for the notch or the home bar. On a 375×812 phone those insets are about 50 px at the top and 34 px at the bottom. Today's "Chapter 1" sits in that top band.

## The rule the layouts start from

From `CLAUDE.md`:

> HUD: page text in fixed zones (top left: chapter, ↺, stars; top center: goal chip; top right: faces, shown only where a switch to the other character is possible, Brian 19a), over the picture on a computer and in a bar above it on a phone. Do not draw status into the canvas. tests/hud-layout.mjs checks, at 375x812 and 1100x800 in eight states, that HUD boxes do not overlap each other or the sound button, stay in their zone, use text of 14 px or more, hide under cards and flashbacks, that ↺ and the faces are 44 px targets, and that no face shows where no switch is possible. It does not check text drawn in the canvas.

`docs/DECISIONS.md` K14: "On phones the HUD stays a bar above the picture."

The bar itself is in `src/game/80-hud.js`: "On a phone the zones sit in this bar directly above the picture, so nothing covers the picture." The bar's height is fixed at 126 px. Sideways, the same code puts the zones on the picture so the picture can use the height.

All three layouts keep K14. The HUD stays a bar above the picture on an upright phone. None of them paint the chapter or the chip onto the room.

This scene has no face buttons. A switch is not possible here, so the top right stays empty (Brian 19a). Stars are off. When stars and both faces are on, the measured chapter row is 139 px wide and the two faces are 44 px each, so that row still fits in 375 px with the chip on its own row underneath. That row was not photographed.

## Today

![Today](today.png)

What you see is the real page, with the chip laid on at the exact spot the game gave it (x 92, y 56, 14 px type).

No rule change. This is the baseline.

Risks, as it plays now:

- Bubble letters are about 10 px. The HUD rule of 14 px does not cover words drawn in the picture.
- "Chapter 1" and ↺ sit in the notch band.
- The buttons are up under the picture. The hand's natural rest, the bottom of the phone, is empty.
- The goal chip, the bubble, the bag and the crate are all on screen.
- Sideways already works, and this layout does not touch it.

## A. Thumbs at the bottom

![Thumbs at the bottom](thumbs.png)

The whole room stays. The picture grows to the full width, 375×250, which is as tall as a 3:2 picture can be without cutting the room. The HUD bar shrinks to the two rows it is actually using, and those rows start under the notch. The same joystick, NEXT button and sound button move to the bottom, above the home band. The sound button sits between them so the green button can take the right corner.

### What would change in the HUD rule

Keep the sentence "over the picture on a computer and in a bar above it on a phone." Add:

> On a phone held upright the bar is only as tall as the rows it is showing, and it starts below the notch. The joystick, the action button and the sound button sit at the bottom of the screen, above the home bar.

K14 stays: the bar is still above the picture, and it still covers none of the picture.

`tests/hud-layout.mjs` would change one check. It now says the picture starts within the bar's height plus 16 px of the page top. A notch gap makes the picture start lower than that. The check would become: the picture starts directly under the bar, and the bar starts below the notch.

### Risks

- Bubble letters stay about 11 px. Moving the buttons does not make the words bigger.
- The buttons do not cover the character, the bubble, the crate or the bag. They sit in the empty area.
- The chip stays on its own row, under the chapter, so a long goal still has the width of the phone. With both faces showing, that row is the one already used today.
- The notch and the home bar are cleared. This was laid out with a 50 px top inset and a 34 px bottom inset, which is the usual inset for this phone size, not a measurement from a real phone.
- Sideways is a different branch in the code (the phone is wider than it is tall). This layout would not run there. Sideways would keep the controls beside the picture.
- Effort: the control row in `src/game/90-input-shell.js` anchors to the bottom, and the bar in `src/game/80-hud.js` sizes to its rows and clears the notch. No camera. One test update.

## B. Turn your phone

![Turn your phone](turn.png)

The page is today's page. A card sits in the blank area under the buttons:

> Turn your phone sideways.
> The picture gets bigger.
> Not now

One tap on "Not now" puts it away. It does not cover the picture or the buttons. Sideways, the card would not show, because the picture is already the big one.

### What would change in the HUD rule

Nothing in the HUD rule. The words are new, so this rule applies (`CLAUDE.md` rule 6):

> Script lines are word for word from the spine. New or changed lines need Brian's yes.

These three lines are a suggestion. They wait for his yes. If he wants the card, one sentence would be added under the HUD rule:

> On a tall phone, one note may suggest turning the phone sideways. It sits in the empty space under the controls, never on the picture, and it waits for a tap.

### Risks

- The upright picture stays 239 px, and the bubble stays about 10 px. The card tells him the bigger picture is sideways. It does not make the upright picture bigger.
- A second card while a line is up has to stay out of the picture. This mock puts it under the buttons. If a beat has no empty space, the card waits.
- "Not now" must not look like the story's NEXT. Here it is a white pill, and NEXT stays the green button.
- The notch still covers the chapter pill, because the page under the card is today's page.
- Sideways already places the controls beside the picture. The card must not appear there.
- Effort: one card in the page shell, upright only, remembered for the visit once he taps it away. A test that its box is under the picture and the buttons, and that a sideways page has no card.

## C. Follow Squatch

![Follow Squatch](follow.png)

The picture is a window of the same room, not a new drawing. The window is the full height of the room and about 400 of its 960 px of width, scaled up to fill the phone. It is aimed so this bubble stays on screen. The line is about 26 px tall. The HUD bar is the short one from layout A, under the notch. The joystick and NEXT sit on the bottom of the picture.

### What would change in the HUD rule

Same added sentence as layout A for the bar, the notch and the home bar. And one more:

> On a phone held upright the picture may be a window of the same room, large enough that the line is at least 14 px. The joystick and the action button may cover the bottom edge of that window. They must not cover the character or a speech bubble.

K14 still holds for the chapter, the chip and the faces: they stay in the bar, off the picture.

### Risks

- The lunch bag is on the right of the room (about x 800 to 890). This window ends near x 490, so the bag is off the screen. The chip says "Squatch: take the lunch." Rule 4 says: "Nothing is named before it is shown; what a line mentions is visible and glows when it matters." On this beat the named thing is not in the window. A wider window that kept the bag would bring the picture back down toward today's size, because the bag and Squatch are on opposite sides.
- The joystick covers the crate. NEXT sits on empty floor. A button on the crate hides the thing he sleeps in.
- The left edge of the closet is cut, so part of the calendar is off the screen. The button at this spot, once the line is done, is LOOK · calendar.
- Anyone standing off to the right (a cone, an eye) would be off the screen too. Rule 8: "Everyone who can see Squatch reacts every time, and shows a cone or an eye."
- Longer lines wrap to about 470 px wide in the room. A window near 400 px wide can clip them. This short line fits.
- The chip is clear of the bubble. A bubble near the top of a room is why the HUD stays in a bar. Putting the chip on the picture would have covered this line.
- The notch and the home bar are cleared. The buttons end just above the home band.
- Sideways would stay on today's sideways layout. A follow window there would throw away a layout that already fits.
- Effort: a camera, plus the bar work from layout A, plus tests that the bubble stays whole and that the glowing thing stays on screen when it fits beside him. On this beat it does not fit. Every locked room is composed for the full frame, so this needs a yes before any build.

## Recommendation

Build **A, thumbs at the bottom.**

The upright picture cannot get taller than 250 px while the whole room stays visible. Layout A uses that full 250, pulls the chapter pill out of the notch, and puts the buttons where the hand already is. It keeps every locked room whole, it keeps the bag he is being sent to, and it keeps K14.

Add **B** only if the three suggested lines get a yes. The card is cheap, and sideways is already the big picture. The card does not fix an upright phone.

Do not build **C** from this sheet. It is the one that makes the line easy to read, and it is also the one that hides the lunch bag, cuts the calendar, and parks the joystick on the crate. A follow window that refuses to hide the glowing thing would, on this beat, give up and show the whole room, which is layout A.

## What was not checked

- A real phone. The 50 px and 34 px insets are the usual ones for a 375×812 phone. The page was measured in headless Chrome at that size, which is the size `tests/hud-layout.mjs` uses.
- Safari's address bar. The mock is the page filling 375×812, with no browser chrome.
- The live site. The captures are from this branch's `index.html`, the build of `main` at the time the branch was cut.
- A scene with both faces, or with stars on. The fit is arithmetic from the measured chapter row and the 44 px face targets.
- Play. Not yet played by a person.
