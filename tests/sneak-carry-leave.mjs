/**
 * The lunch hand-over's Sneaky Snitch must go silent within 1 s however that beat ends
 * (a jump, a catch, a section restart, a skip ahead). It must not keep looping at full volume.
 *   SSQ_PORT_OFFSET=3500 node tests/sneak-carry-leave.mjs
 */
import { startGame, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9324, name: "sneak-carry-leave" });
const { page, errors } = await g.open("?ch=1", { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
await page.click("#ss-sound");
await sleep(300);

const carry = () => page.evaluate(() => window.SSQ.beat("ch1-lunch").debug().carry);
async function toGive() {
  await page.evaluate(() => {
    window.__ss.ch1JumpBeat(26);
    for (let i = 0; i < 8; i++) window.__ss.tick(0.05);
  });
  let c = null;
  for (let i = 0; i < 40 && !(c && c.playing && c.gain > 0.5); i++) {
    await sleep(80);
    await page.evaluate(() => window.__ss.tick(0.05));
    c = await carry();
  }
  return c;
}
async function tick(sec) {
  await page.evaluate((sec) => {
    for (let t = 0; t < sec - 1e-9; t += 0.05) window.__ss.tick(0.05);
  }, sec);
}

let on = await toGive();
g.check("the hand-over starts with Sneaky Snitch playing", !!on && on.playing && /sneaky-snitch/.test(on.file) && on.gain > 0.5, on);

// A jump to another part (the evening). The lunch beat is no longer on.
await page.evaluate(() => window.__ss.ch1JumpBeat(37));
await tick(1);
let afterJump = await carry();
g.check("a jump away: Sneaky Snitch is silent within 1 s", !!afterJump && afterJump.playing === false && afterJump.gain === 0, afterJump);

on = await toGive();
g.check("back at the hand-over, Sneaky Snitch plays again", !!on && on.playing && on.gain > 0.5, on);

// A catch: the LOCKUP card is queued at once, while the step is still the hand-over.
await page.evaluate(() => window.__ss.capture("party"));
await tick(1);
let afterCatch = await carry();
g.check("a catch: Sneaky Snitch is silent within 1 s (it does not loop under the LOCKUP card)", !!afterCatch && afterCatch.playing === false && afterCatch.gain === 0, afterCatch);

on = await toGive();
g.check("the hand-over plays again after the catch", !!on && on.playing && on.gain > 0.5, on);

// A section restart from a no-control step of the hand-over that sends him back to the hall walk
// (lunch restart of "walkin"), so the hand-over is over.
await page.evaluate(() => {
  const n = window.__ss.op;
  n.ch1Lunch.step = "walkin";
  n.ctrl = false;
  n.cur = null;
  n.q = [];
  window.__ss.sectionReset();
});
await tick(1);
let afterRestart = await carry();
g.check("a section restart that leaves the hand-over: Sneaky Snitch is silent within 1 s", !!afterRestart && afterRestart.playing === false && afterRestart.gain === 0, afterRestart);

on = await toGive();
g.check("the hand-over plays again after the restart", !!on && on.playing && on.gain > 0.5, on);

// No SKIP button on this hand-over. Skipping ahead ends the beat the way the story leaves it:
// the lunch step is done and the next part (the bay) is on.
await page.evaluate(() => {
  const n = window.__ss.op;
  n.ch1Lunch.step = "done";
  n.cur = null;
  n.q = [];
  window.__ss.ch1JumpBeat(28);
});
await tick(1);
let afterSkip = await carry();
g.check("a skip ahead to the bay: Sneaky Snitch is silent within 1 s", !!afterSkip && afterSkip.playing === false && afterSkip.gain === 0, afterSkip);

g.check("no page errors", errors.length === 0, errors);
await g.finish("sneak-carry-leave");
