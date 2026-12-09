/**
 * The Chapter 1 star split, in one table (Brian, 2026-12-01: "Yeah, I'm good with the 42-star split you suggested.", and
 * "Remember that the janitor wants to be able to clean up the whole party afterward to maximize points."). Every place that
 * pays or shows a Chapter 1 star reads its number from here. Pure data: this file imports nothing, so any module may use it.
 *
 *   Party     10  snacks 2, dancing 3, group photo 2, cleaning up the whole party 3
 *   Sneaking  10  each of the 5 night walks 1, never caught 5
 *   Mop-Off    5  1 for each fifth of a perfect mop
 *   Secrets   18  2 for each of the 9 secrets
 *   Other      1  singing on time
 * The split Brian approved paid 16 for 8 secrets (42 in all). Ranger Pip (Brian 2026-12-08, the ninth secret) pays 2 like every
 * other secret, so the chapter is out of 44: a question for Brian (docs/DECISIONS.md, the Ranger Pip entry).
 */
export const STAR_SPLIT = Object.freeze({
  party: Object.freeze({ snacks: 2, dance: 3, photo: 2, clean: 3 }),
  sneaking: Object.freeze({ walks: 5, each: 1, never: 5 }),
  mopoff: Object.freeze({ fifths: 5 }),
  secrets: Object.freeze({ count: 9, each: 2 }),
  other: Object.freeze({ sing: 1 }),
});

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
/** What each row can pay, and the whole chapter. */
export const ROW_MAX = Object.freeze({
  party: sum(STAR_SPLIT.party),
  sneaking: STAR_SPLIT.sneaking.walks * STAR_SPLIT.sneaking.each + STAR_SPLIT.sneaking.never,
  mopoff: STAR_SPLIT.mopoff.fifths,
  secrets: STAR_SPLIT.secrets.count * STAR_SPLIT.secrets.each,
  other: sum(STAR_SPLIT.other),
});
export const CHAPTER_MAX = sum(ROW_MAX);

/**
 * Whole stars earned so far when a part that pays `stars` in all is `have` of `of` done. A part paid in small pieces (snacks,
 * the dance's points) earns a star only when its share is complete, and the last piece always completes the full amount.
 */
export function wholeStars(have, of, stars) {
  return Math.max(0, Math.min(stars, Math.floor((have * stars) / of + 1e-9)));
}
