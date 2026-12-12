/**
 * The Chapter 1 star split, in one table (Brian, 2026-12-01: "Yeah, I'm good with the 42-star split you suggested.", and
 * "Remember that the janitor wants to be able to clean up the whole party afterward to maximize points."). Every place that
 * pays or shows a Chapter 1 star reads its number from here. Pure data: this file imports nothing, so any module may use it.
 *
 *   Party      8  snacks 2, dancing 3, cleaning up the whole party 3 (the group photo pays no stars: Brian 2026-12-08, below)
 *   Sneaking  10  each of the 5 night walks 1, never caught 5
 *   Mop-Off    5  1 for each fifth of a perfect mop
 *   Secrets   18  2 for each of the 9 secrets
 *   Other      1  singing on time
 *   Chapter   42
 * Ranger Pip (Brian 2026-12-08) is the ninth secret and pays 2 like every other. To keep the chapter at 42 (Brian 2026-12-08 on PR #210:
 * "Need to keep to 42, since hitchbhikers - think about wher else to cut?", then he picked "Group photo's 2"), the group photo's 2
 * stars are cut. (Corrected 2026-12-11: the photo was not playing at all from 2026-12-06, when the party games began to start
 * from TALK buttons, until TALK · camera tourist brought it back; it still pays no stars.)
 */
export const STAR_SPLIT = Object.freeze({
  party: Object.freeze({ snacks: 2, dance: 3, clean: 3 }),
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
