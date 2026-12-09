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

/** The one prompt of the plaque's look (Brian 2026-12-04, "LOOK · plaque" approved; 2026-12-05 "I'll go ahead and build the look ... tap as well"). */
export const PLAQUE_BUTTON = Object.freeze({ id: "button-plaque", who: "button", text: "LOOK · plaque", status: "approved", source: "Brian 2026-12-04 (card 8 answers, N3 in docs/BRIAN-ASKS-OPEN.md: prompt \"LOOK · plaque\", \"Yes\"); build asked 2026-12-05" });

/**
 * What Squatch says once the plaque's card closes (hall-plaque-look.js): three of the 17 lines removed by accident in
 * 29e72eb5 (the old hallway NOTICES board's framed hairball, PULL · plaque, and its second look). Brian 2026-12-08, Snack
 * Quest Chat, picking from docs/BRIAN-ASKS-OPEN.md N17: "1, 2, 13, 14, 16". The first look says 13, the second 14, the
 * third and every one after 16. Words and speaker as they were (git show 2dfe6ffc:src/game/11-ch1-hall.js).
 */
const PICKED = "Brian 2026-12-08, Snack Quest Chat: \"1, 2, 13, 14, 16\" (N17, the removed hall jokes), the original words from commit 2dfe6ffc";
export const PLAQUE_LINES = Object.freeze(
  [
    { id: "sq-plaque-clog", who: "sq", text: "The Great Wookie Clog. Never forget.", look: 1, source: PICKED + "; this is 13" },
    { id: "sq-plaque-hairball", who: "sq", text: "It's a framed hairball. The size of a beanbag.", look: 2, source: PICKED + "; this is 14" },
    { id: "sq-plaque-still", who: "sq", text: "Still a framed hairball.", look: 3, source: PICKED + "; this is 16, said on the third look and every one after" },
  ].map((l) => Object.freeze({ status: "approved", place: "Day 2 hallway at the lunch, after LOOK · plaque's card closes", ...l })),
);

/** The line for the `n`th look at the plaque (1 is the first): 13, then 14, then 16 from the third look on. */
export function plaqueLine(n) {
  return PLAQUE_LINES[Math.max(0, Math.min(PLAQUE_LINES.length, Math.floor(n) || 1) - 1)];
}
