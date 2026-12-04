/**
 * Stars for singing "Floating in space" at the right time (Brian, 2026-11-30, playtest: "we should get points for singing
 * floating in space at the right time"). The player taps SING ALONG once; the tap is on time when it comes from
 * SING.onTimeBefore before a lyric to SING.onTimeAfter after it (morning-dance.js onBeat). An on-time tap pays SING.stars
 * once (a "+1" flies to the star count, no words, then the ledger's "sing" entry holds them, and the end-of-chapter board's "Other" row
 * shows 1 / 1 (Brian 2026-12-01, the 42-star split; it was 10): Brian, 2026-11-30, "Can't there just be a row of other? And seems like it should be 10 stars maybe??"). An off-time tap pays
 * nothing, SKIP pays nothing, and neither SKIP, a second flight, nor a real ↺ then a second on-time tap pays twice; the chapter reset ends a flight.
 *   SSQ_PORT_OFFSET=5100 node tests/morning-sing-stars.mjs
 */
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startGame } from "./game-page.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mod = (f) => import(pathToFileURL(join(root, "src", "modules", f)).href);
const { SING, onBeat, offerAt } = await mod("morning-dance.js");
const { spanFor } = await mod("music-picks.js");
const SUNG = spanFor("morning").sung;
const g = await startGame({ port: 9742, name: "morning-sing-stars" });
const VIEW = { width: 390, height: 844, deviceScaleFactor: 1 };

g.check("the window: on time from 1.5 s before a lyric to 0.4 s after, off time outside it", onBeat(SUNG[0] - 1.4) === SUNG[0] && onBeat(SUNG[0] + 0.3) === SUNG[0] && onBeat(SUNG[0] - 1.9) === null && onBeat(SUNG[0] + 0.6) === null, SUNG);

async function open(real = false) {
  const { page, errors } = await g.open("?ch=1", real ? { ...VIEW, isMobile: true, hasTouch: true } : VIEW);
  real && (await page.evaluate(() => (window.requestAnimationFrame = () => 0))); // (the test's ticks are the only clock)
  const tick = (sec, step = 0.05) => page.evaluate((sec, step) => { for (let t = 0; t < sec - 1e-9; t += step) window.__ss.tick(step); }, sec, step);
  const st = () => page.evaluate(() => ({ song: window.SSQ.homeMusic.songTime(), stars: window.__ss.op.stars || 0, ctrl: !!window.__ss.op.ctrl, d: window.SSQ.beat("ch1-morning").debug(), led: window.__ss.boardLedger ? window.__ss.boardLedger() : null }));
  // to the offer of SING ALONG
  const toOffer = () => page.evaluate(() => {
    const ss = window.__ss, n = ss.op;
    for (let i = 0; i < 4000 && !(n.ctrl && n.ch1Chip); i++) {
      if (n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
  });
  await toOffer();
  const until = async (song) => { let s = await st(); for (let i = 0; i < 2000 && s.song < song; i++) { await tick(0.02, 0.02); s = await st(); } return s; };
  const sing = () => page.evaluate(() => (window.__ss.spotsNow() || []).find((x) => x && x.id === "sing").f());
  const settle = async (sec) => page.evaluate((sec) => { const ss = window.__ss, n = ss.op; for (let t = 0; t < sec; t += 0.05) { if (n.cur && ["card", "bub", "wait"].includes(n.cur.k)) ((n.bt = 1), ss.opTap()); ss.tick(0.05); } return n.stars || 0; }, sec);
  // A finger tap on the big button (it reads SING ALONG here): real input, not the spot's own function.
  const tapButton = async () => {
    const at = await page.evaluate(() => { const b = document.querySelector('[role="button"]'), r = b.getBoundingClientRect(); return { text: b.textContent.trim(), x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.touchscreen.touchStart(at.x, at.y);
    await new Promise((ok) => setTimeout(ok, 40));
    await page.touchscreen.touchEnd();
    return at.text;
  };
  const showBoard = () => page.evaluate(() => {
    const n = window.__ss.op;
    n.scene = "Q9"; n.room = "office"; n.ch1Office = true; n.ch1Pickup = null; n.ctrl = false; n.q = []; n.cur = { k: "panel", id: "tally" };
    window.__ss.drawFrame(); window.SSQ.syncEggTally();
    return document.getElementById("ss-scoreboard").innerText.replace(/\s+/g, " ");
  });
  return { page, errors, tick, st, until, sing, settle, toOffer, tapButton, showBoard };
}

// A: on time (0.4 s before the first lyric): +SING.stars once, the "+N" flying first.
{
  const r = await open();
  const s0 = await r.st();
  g.check("SING ALONG is offered with the stars at 0", s0.song >= offerAt() - 0.1 && s0.stars === 0, s0);
  await r.until(SUNG[0] - 0.4);
  await r.sing();
  const flew = await r.page.evaluate(() => { const ss = window.__ss, n = ss.op; let saw = false; for (let i = 0; i < 40; i++) { ss.tick(0.05); const m = n.ch1Morning; m && m.starFly && (saw = true); } return saw; });
  const stars = await r.settle(6);
  g.check("the on-time tap shows a flying +N (starFly) and then pays the stars once", flew && stars === SING.stars, { flew, stars });
  // a second flight (a ↺ back to the song, or any repeat) does not pay again: the ledger holds the entry
  const again = await r.page.evaluate(() => { const ss = window.__ss, n = ss.op; n.ch1Morning = { ...n.ch1Morning, starFly: { at: window.SSQ.engine().time() - 5 } }; for (let i = 0; i < 20; i++) ss.tick(0.05); return n.stars; });
  g.check("a second flight pays nothing more", again === SING.stars, again);
  const lines = await r.page.evaluate(() => window.SSQ.boardLines());
  g.check("the real board model lists the sing-along's stars under Other (1 / 1)", lines.includes("Other 1 / 1"), lines);
  g.check("no page errors (on time)", r.errors.length === 0, r.errors);
}
// B: off time, early (just after the offer: 1.9 s before the first lyric) and late (1 s after it): no stars.
for (const [name, at] of [["early", SUNG[0] - 1.9], ["late", SUNG[0] + 0.6]]) {
  const r = await open();
  await r.until(at);
  await r.sing();
  const stars = await r.settle(14);
  g.check(`an off-time tap (${name}) still sings on the next lyric but pays no stars`, stars === 0, stars);
}
// C: SKIP without singing pays nothing; SKIP after an on-time tap pays once.
{
  const r = await open();
  await r.until(SUNG[0] - 1.8);
  await r.tick(3.2);
  const pressed = await r.page.evaluate(() => window.SSQ.skip.press());
  const stars = await r.settle(8);
  g.check("SKIP · song without singing pays nothing", pressed && stars === 0, { pressed, stars });
}
{
  const r = await open();
  await r.until(SUNG[0] - 0.3);
  await r.sing();
  await r.tick(0.6);
  await r.page.evaluate(() => window.SSQ.skip.press());
  const stars = await r.settle(8);
  g.check("SKIP right after an on-time tap pays once, not twice", stars === SING.stars, stars);
}
// D: end to end with real input: a finger tap on the button on time, then the end-of-chapter board shows Other 1 / 1.
// Then a real ↺ (the section restart), the morning played again, a second on-time tap: still 1, not 2.
{
  const r = await open(true);
  await r.until(SUNG[0] - 0.4);
  const label = await r.tapButton();
  // tick until the stars have landed, still inside the sing step (the sung bubbles and the cutaway)
  let paid = null;
  for (let i = 0; i < 120 && !paid; i++) {
    paid = await r.page.evaluate(() => {
      const ss = window.__ss, n = ss.op;
      if (n.cur && n.cur.k === "bub") ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
      return (n.stars || 0) >= 1 ? { stars: n.stars, step: window.SSQ.beat("ch1-morning").debug().step } : null;
    });
  }
  const board = await r.showBoard();
  g.check("a finger tap on the SING ALONG button, on time, pays 1 and the board lists Other at 1 / 1", /SING ALONG/.test(label) && paid && paid.stars === SING.stars && /Other 1 \/ 1/.test(board), { label, paid, board });
  // a real ↺ now, with the stars already paid and the beat still in its sing step: it goes back to the offer of SING ALONG
  await r.page.evaluate(() => { const n = window.__ss.op; n.cur = null; n.q = []; n.scene = "Q1"; n.room = "closet"; n.ch1Office = false; });
  await r.page.evaluate(() => window.SSQ.engine().restartPart());
  await r.tick(0.1);
  await r.page.evaluate(() => window.SSQ.syncEggTally()); // (the board is shut: the big button is back)
  const back = await r.page.evaluate(() => ({ step: window.SSQ.beat("ch1-morning").debug().step, chip: window.__ss.op.ch1Chip, stars: window.__ss.op.stars || 0 }));
  await r.toOffer();
  const now = (await r.st()).song,
    next = SUNG.find((t) => t - 0.4 > now + 0.1);
  await r.until(next - 0.4);
  const label2 = await r.tapButton();
  await r.tick(0.1);
  const stars2 = await r.settle(6);
  const lines = await r.page.evaluate(() => window.SSQ.boardLines());
  g.check("after a real ↺ (back at the offer, stars already paid) and a second on-time tap the stars are still 1, not 2, and the board says Other 1 / 1", back.step === "song" && /SING ALONG/.test(label2) && stars2 === SING.stars && lines.includes("Other 1 / 1"), { back, label2, stars2, lines });
  g.check("no page errors (end to end)", r.errors.length === 0, r.errors);
}
// E: the chapter reset ends a flight: no stars land afterwards and the board's Other is back to 0 / 1.
{
  const r = await open();
  await r.until(SUNG[0] - 0.4);
  await r.sing();
  await r.tick(0.9);
  const flying = await r.page.evaluate(() => !!(window.__ss.op.ch1Morning && window.__ss.op.ch1Morning.starFly));
  await r.page.evaluate(() => window.SSQ.engine().resetChapter());
  const gone = await r.page.evaluate(() => !(window.__ss.op.ch1Morning && window.__ss.op.ch1Morning.starFly));
  await r.tick(3);
  const stars = await r.page.evaluate(() => window.__ss.op.stars || 0);
  const lines = await r.page.evaluate(() => window.SSQ.boardLines());
  g.check("the chapter reset ends the flight (it was flying), pays nothing after, and Other is 0 / 1", flying && gone && stars === 0 && lines.includes("Other 0 / 1"), { flying, gone, stars, lines });
}
await g.finish("morning-sing-stars");
