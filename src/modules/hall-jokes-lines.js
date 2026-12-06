/**
 * Every spoken word of the hall jokes that are in (Hypo-Alien-Genic; Brian 2026-11-30, "Let's try them all", r9-approvals-2026-11-28.md, and his 2026-12-04 answers: GANITOR off Day 1, the wanted poster out; the plaque has no spoken line), which a code cleanup
 * took out on 2026-11-29 (commit 29e72eb5, with the old Chapter 1 scoring). The words and the speakers are the
 * originals, copied from src/game/11-ch1-hall.js as it was before that commit (git show 29e72eb5^:src/game/11-ch1-hall.js).
 *   id      the line's name in the code and in tests/hall-jokes.mjs
 *   who     "sq" (Squatch) or "mops" (Mops): the speaker, as in the original
 *   text    the words, exactly as they were
 *   status  "approved" (Brian's yes, `source` says where)
 *   place   where it plays now (hall-jokes.js)
 * No new connecting line is in this file: anything between these needs Brian's yes first.
 */
const ASKED = "Brian 2026-11-30, r9-approvals-2026-11-28.md (\"Let's try them all\"), the original words and speaker from commit 29e72eb5^";

export const HALL_JOKE_LINES = Object.freeze(
  [
    // 2. Hypo-Alien-Genic, after the TV story
    { id: "sq-why-hair", who: "sq", text: "Why can YOUR hair be here?", place: "Day 1 evening, right after the TV story", source: ASKED + "; Hypo-Alien-Genic after the TV story, one of the three spots he agreed to" },
    { id: "mops-hypo", who: "mops", text: "Goat hair. Hypo-Alien-Genic.", place: "Day 1 evening, right after the TV story", source: ASKED + "; Hypo-Alien-Genic after the TV story, one of the three spots he agreed to" },
  ].map((l) => Object.freeze({ status: "approved", ...l })),
);

/** The words of one line, by id. Throws on an unknown id, so a typo cannot show empty words. */
export function hallJoke(id) {
  const l = HALL_JOKE_LINES.find((x) => x.id === id);
  if (!l) throw new Error(`no hall joke line ${id}`);
  return l.text;
}

/** The one prompt of the plaque's look (Brian 2026-12-04, "LOOK · plaque" approved; 2026-12-05 "I'll go ahead and build the look ... tap as well"). No spoken line goes with it. */
export const PLAQUE_BUTTON = Object.freeze({ id: "button-plaque", who: "button", text: "LOOK · plaque", status: "approved", source: "Brian 2026-12-04 (card 8 answers, N3 in docs/BRIAN-ASKS-OPEN.md: prompt \"LOOK · plaque\", \"Yes\"); build asked 2026-12-05" });
