/**
 * The ending's score cards, kept in the game itself so the ending is never lost (2026-12-23).
 *
 * The ending is a page (pieces/theend.html, opened by ch4-end.js). When that page could not open (no network, a missing file, a
 * page that never answers: the host gives up after 8 seconds, piece-host.js) the game went straight to the title, and the player
 * never saw the Chapter 4 score card, THE END or the final score. Now the story shows whatever the page did not show: the
 * Chapter 4 score card and the final score with its rating as page text on the chapter board (chapter-tally.js), with THE END
 * between them as the story's own card. The game is already loaded, so these cannot fail to open.
 *
 * The numbers are the ones the page is handed (ch4-game.js openEnd: rows, stars, rating, best). The words are the ending page's
 * own, no new ones (tests/ending-never-lost.mjs holds them equal to the page's). The four pictures, the credits and the
 * postcard are in the page only.
 */
export const END_WORDS = Object.freeze({
  tallyTitle: "CHAPTER 4 \u00b7 MARS",
  end: "THE END",
  finalTitle: "FINAL SCORE",
  rating: Object.freeze(["Sneaky enough!", "Very sneaky!", "Ghost-level sneaky!"]),
  best: "Best on this device: \u2605 ",
});

/** The two panels' names in the story's queue. */
export const END_TALLY = "end-tally";
export const END_FINAL = "end-final";

let cards = null;

/** The ending's numbers, set when the ending opens: { rows, stars, rating, best }. */
export function setEndCards(data) {
  cards = data || null;
}

/**
 * What the story still has to show once the ending page has closed. `res.seen` is the page's list of the steps it showed
 * ("tally", "end", "final" among them); a page that never opened hands back no list. Pure.
 */
export function missedEndCards(res) {
  const seen = res && Array.isArray(res.seen) ? res.seen : [];
  const out = [];
  if (!seen.includes("tally")) out.push({ k: "panel", id: END_TALLY });
  if (!seen.includes("end")) out.push({ k: "card", id: "end", text: END_WORDS.end });
  if (!seen.includes("final")) out.push({ k: "panel", id: END_FINAL });
  return out;
}

/** The final score card from the numbers: its title, the Total, how many of the three stars are earned, the rating, the best. Pure. */
export function finalScoreCard(data) {
  const stars = Math.max(1, Math.min(3, (data && data.rating) || 1));
  return { title: END_WORDS.finalTitle, score: "\u2605 " + data.stars, stars, rating: END_WORDS.rating[stars - 1], best: END_WORDS.best + data.best };
}

/** Each frame one of the two panels is up (ch4-pictures.js drawPicture): puts it on the chapter board. True for one of ours. */
export function drawEndCard(id) {
  if (id !== END_TALLY && id !== END_FINAL) return false;
  const api = typeof window !== "undefined" ? window.SSQ : null;
  if (!cards || !api) return true;
  if (id === END_TALLY) api.showChapterTally && api.showChapterTally(END_WORDS.tallyTitle, cards.rows);
  else api.showFinalScore && api.showFinalScore(finalScoreCard(cards));
  return true;
}
