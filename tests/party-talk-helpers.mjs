/**
 * Shared steps for the party suites that used to walk to a spot and press DANCE, GRAB, the octopus's "?" and so on.
 * Since feat/party-talk-start every game starts by walking up to a person and pressing TALK (src/modules/
 * party-game-starts.js). Not a suite (tests/run-all.mjs skips it).
 *   const { talkTo, WORDS } = await import("./party-talk-helpers.mjs");
 *   await talkTo(page, "teal");        // stand beside her, wait for "TALK · dancer", press it
 */
import { join } from "node:path";
import { root } from "./game-page.mjs";

export const WORDS = Object.freeze({
  teal: "TALK · dancer",
  "octopus-guest": "TALK · octopus",
  bartender: "TALK · bartender",
  isfred: "TALK · Isfred",
  robot: "TALK · robot",
});

const hall = await import(join(root, "src", "modules", "party-hall.js"));

/** The guests stand still (nobody walks away from him) and the octopus waits at the snacks. */
export const holdStill = (page, octopusToo = true) =>
  page.evaluate(
    (a) => {
      const p = window.__ss.op.ch1PartyNow;
      Object.values(p.people).forEach((q) => ((q.task = q.task === "octopus" ? q.task : ""), (q.wait = 9999)));
      if (a.octopusToo && p.oct) {
        Object.assign(p.oct, { mode: "snacks" });
        Object.assign(p.people["octopus-guest"], { x: a.x, y: a.y, task: "octopus" });
      }
    },
    { octopusToo, x: hall.OCTOPUS_SNACKS.x, y: hall.OCTOPUS_SNACKS.y },
  );

/** Squatch's feet a step short of a person, on the room's side of them. */
export const standBeside = async (page, who) => {
  const at = await page.evaluate((w) => {
    const p = window.__ss.op.ch1PartyNow;
    return w === "bartender" ? { x: 780, y: 497 } : w === "isfred" ? { x: p.isfred.x - 70, y: p.isfred.y + 30 } : { x: p.people[w].x - 66, y: p.people[w].y + 6 };
  }, who);
  await page.evaluate((p) => ((window.__ss.op.sq.x = p.x), (window.__ss.op.sq.y = p.y)), at);
  return at;
};

/** Walks up to `who`, waits for their TALK button, presses it. Returns true when the button was there.
 * Holds him beside them and ticks the game itself: some suites stop the page's own clock first, so waiting
 * on the wall clock never updates the button. */
export async function talkTo(page, who, { hold = true, ms = 4000 } = {}) {
  hold && (await holdStill(page));
  const t0 = Date.now();
  let words = "";
  while (words !== WORDS[who]) {
    if (Date.now() - t0 > ms) return false;
    const at = await standBeside(page, who);
    words = await page.evaluate((p) => {
      const ss = window.__ss;
      ss.op.sq.x = p.x;
      ss.op.sq.y = p.y;
      ss.tick(1 / 30);
      ss.op.sq.x = p.x;
      ss.op.sq.y = p.y;
      const a = ss.op.act;
      return a ? a.verb + (a.cap ? " · " + a.cap : "") : "";
    }, at);
  }
  await page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
  return true;
}
