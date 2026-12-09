/**
 * The Croc Boys never have sight cones (Brian 2026-11-29: "Leave the band without cones."; yes again 2026-12-04; 2026-12-08,
 * Snack Quest Chat: "No band cones ever."). src/modules/party.js cones(). Rule 8 says everyone who can see Squatch shows a cone
 * or an eye, so with no cone the band does not see him either.
 *   1. No band cone in any state: on the stage playing, with the music stopped (lights up), stepping down for the group
 *      photo, and during the alarm (where they used to come back).
 *   2. Standing right in front of them, where their cones used to point, with his fur showing, in free play and during the
 *      alarm: no band member sees him (never "seen by" a band member, never the alarm's witness).
 *   3. The code makes no band cone.
 *   node tests/band-no-cones.mjs
 */
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { startGame, sleep, root } from "./game-page.mjs";
import { CAST } from "../src/modules/party-hall.js";

const g = await startGame({ port: 9665, name: "band-no-cones" });
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

async function open(beat) {
  const o = await g.open("?beat=" + beat, PHONE);
  await sleep(1400);
  await o.page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const n = window.__ss.op;
    window.__band = () => {
      const p = n.ch1PartyNow;
      return { scene: p ? p.scene : "", alarm: p && p.alarm ? p.alarm.phase : "", witness: p && p.alarm && p.alarm.w ? p.alarm.w.id : "", seenBy: p ? p.seenBy || "" : "", band: p ? !!p.band : null, lights: p ? !!p.lights : null, shot: p && p.shot ? p.shot.phase : "", cones: window.SSQ.beat("ch1-party").cones().map((c) => c.id), bandCones: window.SSQ.beat("ch1-party").cones().filter((c) => /^band/.test(c.id)).length };
    };
  });
  return o;
}
const tick = (page, secs) => page.evaluate((s) => { for (let i = 0; i < s * 20; i++) window.__ss.tick(0.05); return window.__band(); }, secs);
// Squatch in front of the middle band member (where the cones pointed: down off the stage), fur showing (no costume).
const inFront = (page) =>
  page.evaluate((b) => {
    const n = window.__ss.op;
    n.walkTo = null;
    n.sq.x = b.x;
    n.sq.y = b.y + 70;
    n.sq.moving = false;
  }, CAST.band[1]);

// ---------- 3. the code ----------
{
  const src = readFileSync(join(root, "src", "modules", "party.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  g.check('3. party.js makes no band cone (no coneFrom("band" ...))', !/coneFrom\(\s*"band"/.test(src) && !/blinded/.test(src));
}

// ---------- 1 and 2: the party's free play ----------
{
  const { page, errors } = await open("party:P6");
  let s = await tick(page, 1);
  g.check("1. on the stage, playing: no band cone", s.scene === "P6" && s.band && s.bandCones === 0, s);
  // the music stopped and the lights up (where their cones used to come back)
  await page.evaluate(() => Object.assign(window.__ss.op.ch1PartyNow, { band: false, lights: true }));
  s = await tick(page, 0.2);
  g.check("1. the music stopped, the lights up: still no band cone", !s.band && s.lights && s.bandCones === 0, s);
  // stepping down for the group photo
  await page.evaluate(() => (window.__ss.op.ch1PartyNow.shot = { phase: "pose", got: false, t: 0 }));
  s = await page.evaluate(() => window.__band());
  g.check("1. the group photo: still no band cone", s.shot === "pose" && s.bandCones === 0, s);
  await page.evaluate(() => (window.__ss.op.ch1PartyNow.shot = null));
  // 2. in front of them, his costume off (fur showing), the music stopped
  await page.evaluate(() => {
    const p = window.__ss.op.ch1PartyNow;
    p.outfit = {};
  });
  await inFront(page);
  const seen = [];
  for (let i = 0; i < 40; i++) {
    const r = await tick(page, 0.1);
    seen.push(r.seenBy, r.witness);
    await inFront(page);
  }
  g.check("2. standing in front of the band with fur showing: no band member sees him", !seen.some((id) => /^band/.test(id)), [...new Set(seen)]);
  g.check("no errors (free play)", errors.length === 0, errors);
  await page.close();
}

// ---------- 1 and 2: the alarm ----------
{
  const { page, errors } = await open("party:P7");
  let s = await tick(page, 0.5);
  for (let i = 0; i < 100 && s.alarm !== "search"; i++) s = await tick(page, 0.1);
  g.check("1. during the alarm: no band cone (they used to come back here)", s.alarm === "search" && s.bandCones === 0, s);
  if (process.env.SSQ_SHOTS) {
    await page.evaluate(() => window.__ss.drawFrame());
    await page.screenshot({ path: join(process.env.SSQ_SHOTS, "band-alarm.png"), type: "png" });
  }
  await inFront(page);
  const seen = [];
  for (let i = 0; i < 20; i++) {
    const r = await tick(page, 0.1);
    seen.push(r.seenBy, r.witness, ...r.cones.filter((id) => /^band/.test(id)));
    await inFront(page);
  }
  g.check("2. in front of the band during the alarm: no band member sees him, and no band cone", !seen.some((id) => /^band/.test(id)), [...new Set(seen)]);
  g.check("no errors (alarm)", errors.length === 0, errors);
  await page.close();
}

await g.finish("band-no-cones");
