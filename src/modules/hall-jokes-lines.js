/**
 * Every word of the three old hall jokes Brian asked back on 2026-12-01 ("Let's try them all"), which a code cleanup
 * took out on 2026-11-29 (commit 29e72eb5, with the old Chapter 1 scoring). The words and the speakers are the
 * originals, copied from src/game/11-ch1-hall.js as it was before that commit (git show 29e72eb5^:src/game/11-ch1-hall.js).
 *   id      the line's name in the code and in tests/hall-jokes.mjs
 *   who     "sq" (Squatch) or "mops" (Mops): the speaker, as in the original
 *   text    the words, exactly as they were
 *   status  "approved" (Brian's yes, `source` says where)
 *   place   where it plays now (hall-jokes.js)
 * No new connecting line is in this file: anything between these needs Brian's yes first.
 */
const ASKED = "Brian 2026-12-01 (\"Let's try them all\"), the original words and speaker from commit 29e72eb5^";

export const HALL_JOKE_LINES = Object.freeze(
  [
    // 1. GANITOR, early on Day 1 (the morning)
    { id: "sq-whats-ganitor", who: "sq", text: "What's a GANITOR?", place: "the first morning, after the beard wash", source: ASKED + "; his ask \"We need what's a ganitor, early on.\"" },
    { id: "mops-goat-janitor", who: "mops", text: "Goat janitor. First and only. They had to invent a word.", place: "the first morning, after the beard wash", source: ASKED + "; his ask \"We need what's a ganitor, early on.\"" },
    // 2. Hypo-Alien-Genic, after the TV story
    { id: "sq-why-hair", who: "sq", text: "Why can YOUR hair be here?", place: "Day 1 evening, right after the TV story", source: ASKED + "; his note \"Hypo-Alien-Genic after the TV story\"" },
    { id: "mops-hypo", who: "mops", text: "Goat hair. Hypo-Alien-Genic.", place: "Day 1 evening, right after the TV story", source: ASKED + "; his note \"Hypo-Alien-Genic after the TV story\"" },
    // 3. The wanted poster and the plaque in the Day 2 hallway (optional taps)
    { id: "sq-poster-drawing", who: "sq", text: "That's not even a good drawing.", place: "Day 2 hallway, the wanted poster, first look", source: ASKED },
    { id: "sq-poster-reward", who: "sq", text: "REWARD: 1 free air filter. Rude.", place: "Day 2 hallway, the wanted poster, every look after the first", source: ASKED },
    { id: "sq-plaque-1", who: "sq", text: '"The Great Wookie Clog. Never forget."', place: "Day 2 hallway, the plaque, first look", source: ASKED + "; the plaque's own words, in quotation marks as before" },
    { id: "sq-plaque-2", who: "sq", text: "It's a framed hairball. The size of a beanbag.", place: "Day 2 hallway, the plaque, first look", source: ASKED },
    { id: "sq-plaque-again", who: "sq", text: "Still a framed hairball.", place: "Day 2 hallway, the plaque, every look after the first", source: ASKED },
  ].map((l) => Object.freeze({ status: "approved", ...l })),
);

/** The words of one line, by id. Throws on an unknown id, so a typo cannot show empty words. */
export function hallJoke(id) {
  const l = HALL_JOKE_LINES.find((x) => x.id === id);
  if (!l) throw new Error(`no hall joke line ${id}`);
  return l.text;
}
