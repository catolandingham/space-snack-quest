/**
 * The secret handshake at the goodbyes (src/modules/handshake-goodbye.js, handshake-play.js; Brian 2026-12-11): a double tap on
 * Mops while the goodbye's lines are up plays one handshake (cutaway "handshake"), then the goodbye goes on as before.
 *   Day 1: a single tap does not play it (the line goes on); a double tap plays it and marks it found on the device; after
 *          the goodbye it cannot be played; the lines and their order are the same with and without it; the pick is from the
 *          handshakes not found yet; ↺ during it leaves the goodbye working; a goodbye with no double tap is missed.
 *   Pickup day: the double tap plays it there too, before "Not a sound."
 *   node tests/handshake-goodbye.mjs   (HS_SHOTS=<folder> also saves phone pictures of the handshake mid-move)
 */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, toMorningSong, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 8971, name: "handshake-goodbye" });
const { goodbyeBubbles } = await import(pathToFileURL(join(root, "src", "modules", "goodbyes.js")).href);
const { pickHandshake } = await import(pathToFileURL(join(root, "src", "modules", "handshake-goodbye.js")).href);
const BYE1 = goodbyeBubbles("day1").map(([, t]) => t);
const BYEP = goodbyeBubbles("pickup").map(([, t]) => t);
const SHOTS = process.env.HS_SHOTS || "";
const PHONE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

// page helpers, put on the page once
const HELP = `(() => {
  const ss = window.__ss, n = ss.op;
  const text = () => (n.cur && n.cur.b ? n.cur.b.text : n.cur ? n.cur.k + ":" + (n.cur.id || "") : "");
  window.__hs = {
    text,
    // taps lines away (recording them) until the line up is \`stop\` or \`max\` turns pass
    nextUntil(stop, said, max = 4000) {
      for (let i = 0; i < max; i++) {
        const t = text();
        if (t === stop) return true;
        n.cur && n.cur.b && said && said[said.length - 1] !== t && said.push(t);
        if (n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
        ss.tick(0.05), ss.drawFrame();
      }
      return false;
    },
    // a tap on Mops, the way a real tap reaches the eggs (90-input-shell.js: SSQ.thingTap)
    tapMops() {
      const k = n.room === "closet" ? 3 : 1.3;
      return window.SSQ.thingTap(n.mo.x, n.mo.y - 40 * k);
    },
    // a double tap on Mops, then the frames until the handshake picture is up (or 40 frames)
    dbl() {
      this.tapMops();
      ss.tick(0.1), ss.drawFrame();
      this.tapMops();
      for (let i = 0; i < 40 && text() !== "cutaway:handshake"; i++) ss.tick(0.05), ss.drawFrame();
      return text();
    },
    shake: () => JSON.parse(JSON.stringify(n.ch1Shake || null)),
    found: () => localStorage.getItem("ssq-handshakes-found") || "",
  };
})()`;
// real time passes for the moves (the prototype's clock is the page's own); the picture is drawn each turn
async function playOut(page, shotsAt = [], name = "") {
  const t0 = Date.now();
  let shot = 0;
  for (let i = 0; i < 400; i++) {
    const up = await page.evaluate(() => {
      const ss = window.__ss, n = ss.op;
      ss.tick(0.05), ss.drawFrame();
      ss.drawFrame();
      return n.cur && n.cur.k === "cutaway" && n.cur.id === "handshake";
    });
    if (!up) return Date.now() - t0;
    if (SHOTS && shot < shotsAt.length && Date.now() - t0 > shotsAt[shot]) await page.screenshot({ path: join(SHOTS, `${name}-${++shot}.png`) });
    await sleep(40);
  }
  return -1;
}
const toDay1Goodbye = async (page, said) => {
  await toMorningSong(page);
  await page.evaluate(HELP);
  return page.evaluate((stop) => {
    const ss = window.__ss;
    const sing = (ss.spotsNow() || []).find((s) => s.id === "sing");
    sing && sing.f();
    window.__said = [];
    return window.__hs.nextUntil(stop, window.__said);
  }, BYE1[0]);
};
const waitArt = (page) => page.waitForFunction(() => window.__ss.op && performance.now() > 0 && window.__hsArt !== false, { timeout: 2000 }).catch(() => {});

// ---- Day 1: single tap, then the double tap plays it ----
{
  const { page, errors } = await g.open("?ch=1", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  const reached = await toDay1Goodbye(page);
  g.check("Day 1: the goodbye comes (\"Stay hidden...\" is up)", reached);
  await sleep(2500); // (the pictures load once Chapter 1 is at home)
  await waitArt(page);
  const pick = await page.evaluate(() => window.__hs.shake());
  g.check("Day 1: a handshake is picked when the goodbye starts, kept in ch1Shake", pick && pick.day1 && pick.day1.n >= 1 && pick.day1.n <= 12 && pick.day1.st === "open", pick);
  const single = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op;
    const took = window.__hs.tapMops();
    const at = [];
    for (let i = 0; i < 12; i++) (ss.tick(0.05), ss.drawFrame(), at.push(window.__hs.text()));
    return { took, at };
  });
  g.check("Day 1: a single tap on Mops does not play the handshake; the line goes on as a tap does", single.took && !single.at.some((t) => t.startsWith("cutaway")) && single.at[single.at.length - 1] === BYE1[1], single);
  const dbl = await page.evaluate(() => window.__hs.dbl());
  g.check("Day 1: a double tap on Mops during the goodbye puts the handshake picture up", dbl === "cutaway:handshake", dbl);
  const ms = await playOut(page, [700, 1500, 2300, 3100], "day1");
  await page.evaluate(() => { window.__ss.tick(0.05); window.__ss.drawFrame(); });
  const after = await page.evaluate(() => ({ text: window.__hs.text(), shake: window.__hs.shake(), found: window.__hs.found() }));
  g.check("Day 1: the handshake plays by itself, then the goodbye line that was up comes back", ms > 1500 && after.text === BYE1[1], { ms, after });
  g.check("Day 1: it is marked found on the device and played this morning", after.shake.day1.st === "played" && after.found.split(",").map(Number).includes(after.shake.day1.n), after);
  const rest = await page.evaluate(() => {
    const said = [];
    window.__hs.nextUntil("__never", said, 200);
    return said;
  });
  g.check("Day 1: the goodbye carries on as before (Mops's half was up, Squatch's answer, then nothing more of it)", rest[0] === BYE1[1] && !rest.slice(1).some((t) => BYE1.includes(t)), rest);
  const late = await page.evaluate(() => {
    const ss = window.__ss;
    for (let i = 0; i < 40; i++) ss.tick(0.05), ss.drawFrame();
    const a = window.__hs.tapMops();
    ss.tick(0.1);
    const b = window.__hs.tapMops();
    ss.tick(0.05), ss.drawFrame();
    return { a, b, text: window.__hs.text() };
  });
  g.check("Day 1: after the goodbye ends it cannot be played", !late.a && !late.b && late.text !== "cutaway:handshake", late);
  g.check("Day 1: no page errors", errors.length === 0, errors);
  await page.close();
}

// ---- Day 1 without the double tap: same lines, same order; missed ----
let linesWithout = null;
{
  const { page, errors } = await g.open("?ch=1", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await toDay1Goodbye(page);
  const r = await page.evaluate(() => {
    const said = window.__said.slice();
    window.__hs.nextUntil("__never", said, 300);
    return { said, shake: window.__hs.shake(), found: window.__hs.found() };
  });
  linesWithout = r.said;
  g.check("Day 1 without the double tap: the goodbye's lines in order, and that morning's handshake is missed (not found)", r.said.join("|").includes(BYE1.join("|")) && r.shake.day1.st === "missed" && r.found === "", r);
  g.check("Day 1 without the double tap: no page errors", errors.length === 0, errors);
  await page.close();
}

// ---- the lines with it: the same, in the same order ----
{
  const { page } = await g.open("?ch=1", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await toDay1Goodbye(page);
  await sleep(4000);
  await page.evaluate(() => window.__hs.dbl());
  await playOut(page);
  const said = await page.evaluate(() => {
    const said = window.__said.slice();
    window.__hs.nextUntil("__never", said, 300);
    return said;
  });
  g.check("the goodbye's lines and their order are the same with the handshake and without it", JSON.stringify(said) === JSON.stringify(linesWithout), { said, linesWithout });
  await page.close();
}

// ---- the pick: only from the handshakes not found yet ----
g.check("the pick is from the not-yet-found set, never a missed one (all found: any not missed)", [...Array(200)].every(() => pickHandshake([1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12], []) === 7) && [...Array(200)].every(() => pickHandshake([1, 2, 3], [4]) > 4) && [...Array(200)].every(() => pickHandshake([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [5]) !== 5));
{
  const { page } = await g.open("?ch=1", PHONE, (p) => p.evaluateOnNewDocument(() => localStorage.setItem("ssq-handshakes-found", "1,2,3,4,5,6,8,9,10,11,12")));
  await page.evaluate(() => window.__ss.lockedReady);
  await toDay1Goodbye(page);
  const s = await page.evaluate(() => window.__hs.shake());
  g.check("in the game: with every handshake but 7 found on the device, the morning's pick is 7", s && s.day1 && s.day1.n === 7, s);
  await page.close();
}

// ---- ↺ during the handshake ----
{
  const { page, errors } = await g.open("?ch=1", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await toDay1Goodbye(page);
  await sleep(4000);
  const r = await page.evaluate((stop) => {
    const ss = window.__ss, n = ss.op;
    const pick = window.__hs.shake().day1.n;
    const up = window.__hs.dbl();
    ss.tick(0.3), ss.drawFrame();
    ss.sectionReset();
    for (let i = 0; i < 20; i++) ss.tick(0.05), ss.drawFrame();
    const back = window.__hs.nextUntil(stop, [], 200);
    const again = { pick: window.__hs.shake().day1.n, st: window.__hs.shake().day1.st };
    const up2 = window.__hs.dbl();
    return { pick, up, back, again, up2 };
  }, BYE1[0]);
  g.check("↺ during the handshake: the goodbye's lines come back, with the same handshake still open (not missed), and a double tap plays it", r.up === "cutaway:handshake" && r.back && r.again.pick === r.pick && r.again.st !== "missed" && r.up2 === "cutaway:handshake", r);
  await playOut(page);
  const r2 = await page.evaluate(() => {
    const said = [];
    window.__hs.nextUntil("__never", said, 600);
    return { said, step: window.__ss.op.ch1Morning && window.__ss.op.ch1Morning.step, st: window.__hs.shake().day1.st };
  });
  g.check("↺ during the handshake: after it plays, the goodbye finishes and Mops leaves", r2.said[0] === BYE1[0] && r2.said[1] === BYE1[1] && r2.step !== "goodbye" && r2.st === "played", r2);
  g.check("↺ during the handshake: no page errors", errors.length === 0, errors);
  await page.close();
}

// ---- a double tap before the pictures have loaded waits for them, and never moves the line on ----
{
  let release = null;
  const held = new Promise((r) => (release = r));
  const { page, errors } = await g.open("?ch=1", PHONE, async (p) => {
    await p.setRequestInterception(true);
    p.on("request", (req) => (req.url().includes("handshake-sprites.json") ? held.then(() => req.continue().catch(() => {})) : req.continue().catch(() => {})));
  });
  await page.evaluate(() => window.__ss.lockedReady);
  await toDay1Goodbye(page);
  const r = await page.evaluate(() => {
    const ss = window.__ss;
    window.__hs.tapMops();
    const seen = [window.__hs.text()];
    ss.tick(0.1), ss.drawFrame();
    seen.push(window.__hs.text());
    window.__hs.tapMops();
    for (let i = 0; i < 10; i++) ss.tick(0.05), ss.drawFrame(), seen.push(window.__hs.text());
    return seen;
  });
  g.check("art still loading: the first tap of the double tap does not move the line on, and the handshake waits (no picture yet)", r[0] === BYE1[0] && r[1] === BYE1[0] && !r.includes(BYE1[1]) && !r.includes("cutaway:handshake"), r);
  release();
  const waited = await page.evaluate(async () => {
    const ss = window.__ss;
    for (let i = 0; i < 60; i++) {
      ss.tick(0.02), ss.drawFrame();
      if (window.__hs.text() === "cutaway:handshake") return true;
      await new Promise((r) => setTimeout(r, 100));
    }
    return false;
  });
  g.check("art still loading: once the pictures arrive (within the wait), the handshake plays", waited);
  await playOut(page);
  const back = await page.evaluate(() => {
    for (let i = 0; i < 5 && !(window.__ss.op.cur && window.__ss.op.cur.b); i++) window.__ss.tick(0.05), window.__ss.drawFrame();
    return window.__hs.text();
  });
  g.check("art still loading: after it, Mops's half of the goodbye is back", back === BYE1[0], back);
  g.check("art still loading: no page errors", errors.length === 0, errors);
  await page.close();
}

// ---- pickup day ----
{
  const { page, errors } = await g.open("?beat=pickup", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(HELP);
  const r = await page.evaluate((stop) => {
    const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-pickup");
    for (let i = 0; i < 40; i++) ss.tick(0.1);
    (n.q = []), (n.cur = null);
    B.jump("getin");
    for (let i = 0; i < 10; i++) ss.tick(0.05), ss.drawFrame();
    const sp = (ss.spotsNow() || []).find((s) => s.id === "pk-get-in");
    sp && sp.f();
    return { spot: !!sp, reached: window.__hs.nextUntil(stop, []) };
  }, BYEP[0]);
  g.check("pickup day: the goodbye comes (\"Out of sight...\" is up)", r.spot && r.reached, r);
  await sleep(4000);
  const up = await page.evaluate(() => window.__hs.dbl());
  g.check("pickup day: a double tap on Mops plays the handshake", up === "cutaway:handshake", up);
  await playOut(page, [700, 1500, 2300, 3100], "pickup");
  const after = await page.evaluate(() => {
    const said = [];
    for (let i = 0; i < 5 && !(window.__ss.op.cur && window.__ss.op.cur.b); i++) window.__ss.tick(0.05), window.__ss.drawFrame();
    const t = window.__hs.text();
    window.__hs.nextUntil("__never", said, 60);
    return { t, said, shake: window.__hs.shake() };
  });
  g.check("pickup day: the goodbye comes back and goes on (Mops's half, Squatch's answer, then \"Not a sound.\" as before)", after.t === BYEP[0] && after.said[1] === BYEP[1] && after.shake.pickup.st === "played", after);
  g.check("pickup day: no page errors", errors.length === 0, errors);
  await page.close();
}

await g.finish("handshake-goodbye");
