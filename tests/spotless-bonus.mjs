/**
 * Fix 26 (round 9; Brian 2026-11-28: "he should have the option of cleaning the whole hall in order to get points ...
 * If you clean all of it, you get points."). After the party, as Mops in the hall: the fur trail is the only needed
 * part; after it his doorway is the goal and the rest of the mess stays. Cleaning everything pays a one-time bonus
 * (party-cleanup.js CLEAN.bonus: 3 of the 42 stars, Brian 2026-12-01): "+N" flies from the Spotless! badge to the star count and is added as it
 * lands, once. Leaving early pays nothing.
 *   node tests/spotless-bonus.mjs
 */
import { startGame } from "./game-page.mjs";
import { CLEAN } from "../src/modules/party-cleanup.js";

const g = await startGame({ port: 9979, name: "spotless-bonus" });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

// In P9 with the fur trail followed (the needed part done: the find is his), Mops standing in the hall.
async function openFound() {
  const { page } = await g.open("?beat=party:P9", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    for (let i = 0; i < 400 && !(n.ctrl && !n.cur && n.ch1PartyNow && n.ch1PartyNow.clean); i++) (n.cur && (n.bt = 1) && ss.opTap(), ss.tick(0.05));
    const c = n.ch1PartyNow.clean;
    c.trail.forEach((t, i) => (t.state = i ? "gone" : "vent"));
    c.ti = c.trail.length - 1;
    c.found = true;
    c.wrung = 1;
    n.mo.x = 480;
    n.mo.y = 450;
    ss.tick(0.05);
  });
  return page;
}

// 1. Everything clean: the bonus flies, lands once, and is added once.
{
  const page = await openFound();
  const r = await page.evaluate((CLEAN) => {
    const ss = window.__ss,
      n = ss.op,
      party = window.SSQ.beat("ch1-party");
    const before = n.stars || 0;
    party.cleanAll();
    ss.tick(0.05);
    const c = n.ch1PartyNow.clean;
    const out = { before, spotless: c.spotlessAt != null, flying: c.bonusAt != null };
    ss.drawFrame();
    out.drawnAt = c.bonusDrawn;
    out.midway = n.stars || 0;
    for (let i = 0; i < (CLEAN.fly + 0.5) * 20; i++) ss.tick(0.05);
    out.landed = n.stars || 0;
    // more time, a re-check of the clean hall: no second bonus
    for (let i = 0; i < 60; i++) ss.tick(0.05);
    c.spotlessAt = null;
    for (let i = 0; i < 60; i++) ss.tick(0.05);
    out.later = n.stars || 0;
    return out;
  }, CLEAN);
  g.check("the whole hall clean: Spotless! and the bonus starts its flight", r.spotless && r.flying && !!r.drawnAt, r);
  g.check("the stars are added as the flight lands, not before", r.midway === r.before && r.landed === r.before + CLEAN.bonus && CLEAN.bonus === 3, r);
  g.check("the bonus pays once", r.later === r.landed, r);
}
// 2. Leaving early (the find is his, the mess is not all clean): his doorway takes him home; no bonus.
{
  const page = await openFound();
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      c = n.ch1PartyNow.clean,
      before = n.stars || 0,
      dirty = c.dirt.some(Boolean);
    // through his doorway (the goal now; party.js finishCleanup puts him there and takes him home)
    window.SSQ.beat("ch1-party").finishCleanup();
    for (let i = 0; i < 100; i++) (n.cur && (n.bt = 1) && ss.opTap(), ss.tick(0.05));
    return { before, dirty, after: n.stars || 0, paid: c.bonusPaid || 0, done: !!c.done };
  });
  g.check("the needed part done, the rest still dirty: the mess stays", r.dirty, r);
  g.check("leaving early pays nothing", r.done && r.after === r.before && !r.paid, r);
}
await g.finish("spotless-bonus");
