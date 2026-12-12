/**
 * Shared steps for the party suites that used to walk to a spot and press DANCE, GRAB, the octopus's "?" and so on.
 * Since feat/party-talk-start every game starts by walking up to a person and pressing TALK (src/modules/
 * party-game-starts.js). Not a suite (tests/run-all.mjs skips it).
 *   const { talkTo, WORDS } = await import("./party-talk-helpers.mjs");
 *   await talkTo(page, "teal");        // stand beside her, wait for "TALK · dancer", press it
 */
import { join } from "node:path";
import { sleep, root } from "./game-page.mjs";

export const WORDS = Object.freeze({
  teal: "TALK · dancer",
  "octopus-guest": "TALK · octopus",
  bartender: "TALK · bartender",
  isfred: "TALK · Isfred",
  robot: "TALK · robot",
  camera: "TALK · camera tourist",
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

const actNow = (page) => page.evaluate(() => (window.__ss.op.act ? window.__ss.op.act.verb + (window.__ss.op.act.cap ? " · " + window.__ss.op.act.cap : "") : ""));

/** Walks up to `who`, waits for their TALK button, presses it. Returns true when the button was there. */
export async function talkTo(page, who, { hold = true, ms = 4000 } = {}) {
  hold && (await holdStill(page));
  await standBeside(page, who);
  const t0 = Date.now();
  while ((await actNow(page)) !== WORDS[who]) {
    if (Date.now() - t0 > ms) return false;
    await sleep(80);
  }
  await page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
  return true;
}

/**
 * Spacesuit Parkour (src/modules/party-parkour.js) replaces the octopus's top-down chase. For suites that only need to
 * get past it: `quickParkour` (before the run starts) makes the next run skip its opening and run with nobody
 * steering, fast, so the octopus catches him in a few seconds; `giveUpParkour` waits for the lose card, taps GIVE UP and
 * waits until he is back at the party with control. tests/parkour-in-story.mjs plays it properly.
 */
export const quickParkour = (page) => page.evaluate(() => (window.__parkourTest = { intro: false, speed: 4, drive: () => ({}) }));
export const parkourUp = (page) => page.evaluate(() => !!document.getElementById("ssq-parkour") && !!window.__parkourRun);
export async function giveUpParkour(page, ms = 30000) {
  const t0 = Date.now();
  let s = null;
  while (Date.now() - t0 < ms) {
    s = await page.evaluate(() => (window.__parkourRun && window.__parkourRun.game ? window.__parkourRun.game.snapshot() : null));
    if (s && s.phase === "lose") break;
    await sleep(150);
  }
  if (!s || s.phase !== "lose") return false;
  await sleep(400);
  await page.touchscreen.tap(Math.round(s.targets.giveX), Math.round(s.targets.giveY));
  const t1 = Date.now();
  while (Date.now() - t1 < 3000) {
    if (await page.evaluate(() => !document.getElementById("ssq-parkour") && !!window.__ss.op.ctrl)) return true;
    await sleep(100);
  }
  return false;
}
