/**
 * Stars for singing "Floating in space" at the right time (Brian, 2026-11-30, playtest: "we should get points for singing
 * floating in space at the right time"). The player taps SING ALONG once; the tap is on time when it comes from
 * SING.onTimeBefore before a lyric to SING.onTimeAfter after it (morning-dance.js onBeat). An on-time tap pays SING.stars
 * once (a "+N" flies to the star count, no words, then the ledger's "sing" entry holds them). An off-time tap pays nothing, SKIP pays nothing, and neither SKIP nor a second flight pays twice.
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

async function open() {
  const { page, errors } = await g.open("?ch=1", VIEW);
  const tick = (sec, step = 0.05) => page.evaluate((sec, step) => { for (let t = 0; t < sec - 1e-9; t += step) window.__ss.tick(step); }, sec, step);
  const st = () => page.evaluate(() => ({ song: window.SSQ.homeMusic.songTime(), stars: window.__ss.op.stars || 0, ctrl: !!window.__ss.op.ctrl, d: window.SSQ.beat("ch1-morning").debug(), led: window.__ss.boardLedger ? window.__ss.boardLedger() : null }));
  // to the offer of SING ALONG
  await page.evaluate(() => {
    const ss = window.__ss, n = ss.op;
    for (let i = 0; i < 4000 && !(n.ctrl && n.ch1Chip); i++) {
      if (n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
  });
  const until = async (song) => { let s = await st(); for (let i = 0; i < 2000 && s.song < song; i++) { await tick(0.02, 0.02); s = await st(); } return s; };
  const sing = () => page.evaluate(() => (window.__ss.spotsNow() || []).find((x) => x && x.id === "sing").f());
  const settle = async (sec) => page.evaluate((sec) => { const ss = window.__ss, n = ss.op; for (let t = 0; t < sec; t += 0.05) { if (n.cur && ["card", "bub", "wait"].includes(n.cur.k)) ((n.bt = 1), ss.opTap()); ss.tick(0.05); } return n.stars || 0; }, sec);
  return { page, errors, tick, st, until, sing, settle };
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
  const led = await r.page.evaluate(() => window.__ss.boardLedger ? window.__ss.boardLedger() : null);
  g.check("the chapter's ledger holds the stars under \"sing\" (the scoreboard's rows are not changed until Brian says yes)", !led || led.sing === SING.stars, led);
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
await g.finish("morning-sing-stars");
