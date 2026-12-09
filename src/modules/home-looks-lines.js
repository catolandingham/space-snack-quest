/**
 * Every word the home looks show (home-looks.js): what Squatch says when the kid taps, or walks up to and LOOKs at, a
 * thing in his room. Brian, 2026-11-30 (Snack Quest Chat): "if I click on [the snack's name] poster, it should explain briefly
 * what it is, yeah? And maybe a funny line if I click on anything else in room or an explanation." He approved the
 * lines below the same day ("Yes, build all"); the FRAGILE label's line is his own wording. The home-looks code reads its
 * words only from here (the bucket's line and LOOK · bucket were dropped, Brian 2026-11-30: "let's drop the bucket line
 * then - too confusing"; the bucket's 2026-12-08 line is the bucket secret's, egg-lines.js bucketAfter); docs/CH1-LINES-FOR-BRIAN.md ("Home looks") is the same list for Brian.
 *   id      the line's name in the code and in the tests
 *   who     "button" (the big action button) or "sq" (Squatch says it)
 *   text    the words, exactly as shown
 *   status  "approved" (Brian's yes, `source` says where) or "needs-yes" (new; not final until he says yes)
 *   source  where the words or the yes came from
 */
import { SNACK } from "./snack-name.js";
import { morningWords } from "./home-morning-lines.js";

const LOOK_YES = "Brian 2026-11-30, Snack Quest Chat: \"Yes, build all\"";
const LOOK_ASKED = "Brian 2026-11-30, Snack Quest Chat: \"Yes to both\" (the five LOOK button names and the merge, PR #142)";

export const HOME_LOOK_LINES = Object.freeze([
  { id: "button-chart", who: "button", text: morningWords("button-chart"), status: "approved", source: "Brian 2026-11-28, Snack Quest Chat: \"good with making star cakes tappable\" (home-morning-lines.js button-chart)" },
  { id: "sq-chart-1", who: "sq", text: `My ${SNACK.name} chart. Every kind I've tried.`, status: "approved", source: LOOK_YES },
  { id: "sq-chart-2", who: "sq", text: "None are like the one from my crate.", status: "approved", source: LOOK_YES },
  { id: "button-poster", who: "button", text: "LOOK · poster", status: "approved", source: LOOK_ASKED },
  { id: "sq-poster", who: "sq", text: "Mops made a sign. Like I could forget.", status: "approved", source: LOOK_YES },
  { id: "button-tv", who: "button", text: "LOOK · TV", status: "approved", source: LOOK_ASKED },
  { id: "sq-tv", who: "sq", text: "Mops says too much TV makes your fur flat.", status: "approved", source: LOOK_YES },
  { id: "button-speaker", who: "button", text: "LOOK · speaker", status: "approved", source: LOOK_ASKED },
  { id: "sq-speaker", who: "sq", text: "It talks all day. Never says hi to me.", status: "approved", source: LOOK_YES },
  { id: "button-desk", who: "button", text: "LOOK · desk", status: "approved", source: LOOK_ASKED },
  { id: "sq-desk", who: "sq", text: "Homework. Later. Much later.", status: "approved", source: LOOK_YES },
  { id: "button-label", who: "button", text: "LOOK · label", status: "approved", source: LOOK_ASKED },
  // The snack tin on the desk (the blue tin in the locked picture, beside the homework). One of the 17 lines removed by
  // accident in 29e72eb5 (the old home room's OPEN · tin); Brian 2026-12-08 picked it back ("1, 2, 13, 14, 16"; this is 1).
  // A look only: nothing is taken, the snack rule ("grab one snack") is untouched. The snack's name is SNACK.name.
  { id: "button-tin", who: "button", text: "LOOK · tin", status: "approved", source: "Brian 2026-12-08, PR #213: \"Yes, LOOK · tin\" (the existing LOOK · <thing> pattern on the tin; the old button was OPEN · tin)" },
  { id: "sq-tin", who: "sq", text: `Mops's emergency ${SNACK.name}!`, status: "approved", source: "Brian 2026-12-08, Snack Quest Chat: \"1, 2, 13, 14, 16\" (N17, the removed hall jokes; this is 1), the original words from commit 2dfe6ffc" },
  { id: "sq-label", who: "sq", text: "Fragile. I ain't fragile!", status: "approved", source: "Brian 2026-11-30, Snack Quest Chat: his own wording (\"Yes, build all\")" },
]);

/** The words of one home-look line, by id. Throws on an unknown id, so a typo cannot show empty words. */
export function homeLookLine(id) {
  const l = HOME_LOOK_LINES.find((x) => x.id === id);
  if (!l) throw new Error(`no home-look line ${id}`);
  return l.text;
}
