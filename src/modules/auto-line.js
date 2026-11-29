/**
 * A spoken line that moves on by itself (Brian, 2026-11-29, "A"): after about 2 seconds, no NEXT. REVIEW-RULES rule 14's
 * exceptions: the morning's sung lines, the beard's "Hey, stop that!", the band's count-in, the scanner's "FUR. STOP." and
 * "HAIR. PROCEED.". A line is marked with `autoLine(step)`; the older program dims the big button for a step with `auto`
 * ("~", 60-frame-draw.js), and `tickAutoLines` (every frame, from the bridge's frame hook) ends the line when its seconds
 * are up. A tap on the picture still moves it on sooner.
 */
export const AUTO_LINE = Object.freeze({ seconds: 2 });

/** The queue step `item` (a spoken line) marked to move on after `secs` seconds. */
export const autoLine = (item, secs = AUTO_LINE.seconds) => ({ ...item, auto: secs });

/** Ends the line up now when it is marked and its time has passed (`e` is the bridge's engine). */
export function tickAutoLines(e) {
  const c = e && e.get("cur");
  c && c.k === "bub" && c.auto && e.get("bt") >= c.auto && e.set("cur", null);
}
