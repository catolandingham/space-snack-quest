/**
 * What the three Easter egg suites share (tests/egg-crate.mjs, egg-potato.mjs, egg-bucket.mjs). Not a suite itself (it is
 * in tests/data/, which run-all.mjs does not read).
 *   - snapshot(page): the game state as plain data (Sets and Maps turned into lists, functions left out).
 *   - changed(a, b): the paths that differ between two snapshots, two levels deep.
 *   - playOut(page, opts): ticks the game, tapping every bubble away, until the egg is over; returns what happened.
 */
export const snapshot = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op,
      seen = new WeakSet();
    const rep = (k, v) => {
      if (typeof v === "function") return undefined;
      if (v instanceof Set) return { __set: [...v].map(String).sort() };
      if (v instanceof Map) return { __map: [...v.entries()].map(([a, b]) => [String(a), b]) };
      if (v && typeof v === "object") {
        if (seen.has(v)) return "[seen]";
        seen.add(v);
      }
      return v;
    };
    return JSON.parse(JSON.stringify(n, rep));
  });

/** The paths (a key, or key.key) whose values differ between snapshots `a` and `b`. */
export function changed(a, b) {
  const out = [];
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (same(a[k], b[k])) continue;
    const x = a[k],
      y = b[k];
    if (x && y && typeof x === "object" && typeof y === "object" && !Array.isArray(x) && !Array.isArray(y)) {
      for (const j of new Set([...Object.keys(x), ...Object.keys(y)])) same(x[j], y[j]) || out.push(k + "." + j);
    } else out.push(k);
  }
  return out;
}

/**
 * Plays on until no egg is playing (or `max` ticks): every bubble (or egg thought) up is tapped away at once (recording it), the clock
 * runs 0.05 s a tick. `onTick(k)` runs in the page each tick before it (to watch the middle of the joke).
 * Returns { ticks, bubbles: [{ who, text, style }], done }.
 */
export async function playOut(page, { max = 1500, onTick } = {}) {
  const bubbles = [];
  let k = 0;
  for (; k < max; k++) {
    const s = await page.evaluate(() => {
      const n = window.__ss.op;
      // a bubble, or an egg's thought (the engine's wordless tap wait with the egg's thought cloud drawn: no bubble, no tag)
      if (n.cur && n.cur.k === "wait") {
        window.__ss.drawFrame();
        const th = window.SSQ.eggThought("potato");
        return { playing: window.SSQ.eggPlaying(), bub: { who: th ? "sq" : "", text: th ? th.text : "", style: th ? "thought" : "wait", thought: th, bubbleUp: false, sq: [n.sq.x, n.sq.y] } };
      }
      return { playing: window.SSQ.eggPlaying(), bub: n.cur && n.cur.k === "bub" ? { who: n.cur.b.who, text: n.cur.b.text, style: n.cur.b.style } : null };
    });
    if (!s.playing) break;
    onTick && (await onTick(k, s));
    if (s.bub) {
      bubbles.push(s.bub);
      await page.evaluate(() => {
        window.__ss.op.bt = 1;
        window.__ss.opTap();
      });
    }
    await page.evaluate(() => window.__ss.tick(0.05));
  }
  return { ticks: k, bubbles, done: k < max };
}

/** A double tap on a hidden secret (the rule in egg-run.js): two taps 0.1 s of game time apart. */
export async function doubleTap(page, x, y) {
  await page.evaluate(({ x, y }) => window.__ss.tapAt(x, y), { x, y });
  await page.evaluate(() => window.__ss.tick(0.1));
  await page.evaluate(({ x, y }) => window.__ss.tapAt(x, y), { x, y });
}
