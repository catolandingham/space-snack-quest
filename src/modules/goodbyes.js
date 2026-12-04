/**
 * The goodbye sayings: what Mops and Squatch say together each time Mops leaves for work (Brian, 2026-11-30, Snack Quest
 * Chat: "Maybe we need one, like, saying of, like, hidden hiding is living, or something that they say together when Mops
 * goes off to work ... Maybe we have a few different sayings like that come up." Then: "Yes, use them - and the
 * catch/squatch joke at some point (hey that doesn't rhyme!)"). Hiding is something they share every day, not a rule.
 * One pair a day, in order. Mops says the first half at the door, Squatch answers with the second. The words are Brian's
 * approved words, exactly; the three places that play them (morning.js, home-morning.js, pickup.js) read them from here.
 *   day      "day1" (the morning, after the sing-along), "day2" (the home morning), "pickup" (pickup day)
 *   mops     Mops's half
 *   sq       Squatch's half
 */
export const GOODBYES = Object.freeze(
  [
    { day: "day1", mops: "Stay hidden...", sq: "...stay well." },
    { day: "day2", mops: "Be a good sir...", sq: "...hide your fur!" },
    { day: "pickup", mops: "Out of sight...", sq: "...till you're home tonight." },
  ].map((g) => Object.freeze(g)),
);

/**
 * The catch/Squatch joke, on Day 2 only, before the real pair: Mops tries a different one, hears it does not rhyme, and
 * starts again. Brian's dictated words (2026-11-30): "Be smart, Squatch, don't let him catch. Wait, hey, that doesn't
 * rhyme." Both lines are Mops's (he corrects himself). NEEDS BRIAN'S YES on where it plays and who says the second line.
 */
export const GOODBYE_JOKE = Object.freeze({ day: "day2", mops: ["Be smart, Squatch, don't let him catch.", "Wait, hey, that doesn't rhyme."] });

/** One day's pair, by day id. Throws on an unknown id, so a typo cannot show empty words. */
export function goodbyeFor(day) {
  const g = GOODBYES.find((x) => x.day === day);
  if (!g) throw new Error(`no goodbye for ${day}`);
  return g;
}

/**
 * The bubbles of one day's goodbye, in order, as [who, text] ("mops" or "sq"): the joke first when the day has one,
 * then Mops's half, then Squatch's.
 */
export function goodbyeBubbles(day) {
  const g = goodbyeFor(day);
  return [...(GOODBYE_JOKE.day === day ? GOODBYE_JOKE.mops.map((t) => ["mops", t]) : []), ["mops", g.mops], ["sq", g.sq]];
}
