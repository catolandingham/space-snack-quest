/**
 * Brian 2026-11-28: "it's also not clear why the fur alarm goes off when he is in the cones too long." At the party
 * in costume with fur showing, a guest's stare builds in steps a kid can see (party-stare.js): first a dashed cone and
 * a small "?", then (step 2) the guest leans in and squints and a small tuft of fur pokes out of his paw, then the
 * FUR alarm. Checks, in the real game at phone size:
 *   - in costume in a cone, step 2 shows (the tuft is drawn) before the alarm;
 *   - the first time, the zoom-in card "They're suspicious! Get out of their sight!" shows, once;
 *   - leaving the cone at step 2 brings no alarm, and the tuft tucks back in (no longer drawn);
 *   - back in the cone, it builds again to the alarm, with no second card.
 *   node tests/party-stare.mjs
 */
import { startGame, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9941, name: "party-stare" });
const PHONE = { width: 375, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const CARD = "They're suspicious! Get out of their sight!";
// In front of the bartender (she does not move): her cone holds him (tests/party-free.mjs uses the same spot).
const IN = [770, 455];

const { page, errors } = await g.open("?beat=party:P6", PHONE);
await sleep(1400);
// Records every drawn frame: the stare, the alarm, the card, and whether the stare's fur tuft was drawn on him last
// frame (party-draw.js, read through the party's now()). `till` ends the recording early.
const record = (ms, till = "") =>
  page.evaluate(
    async ([ms, till]) => {
      const frames = [],
        t0 = performance.now();
      while (performance.now() - t0 < ms) {
        await new Promise((r) => requestAnimationFrame(r));
        const n = window.__ss.op,
          P = n.ch1PartyNow,
          c = n.cur;
        frames.push({ k: P.stare2 ? P.stare2.k : 0, alarm: !!P.alarm, card: c && c.k === "card" ? c.text : "", tuft: window.SSQ.beat("ch1-party").now().stareTuft || 0, seenBy: P.seenBy });
        if (till === "card" && frames.at(-1).card) break;
        if (till === "alarm" && frames.at(-1).alarm) break;
        if (till === "two" && frames.at(-1).k >= 1) break;
      }
      return frames;
    },
    [ms, till],
  );
const place = (x, y) => page.evaluate((p) => ((window.__ss.op.sq.x = p[0]), (window.__ss.op.sq.y = p[1])), [x, y]);

await page.evaluate(() => (window.__ss.op.ch1PartyNow.lostPieces = ["head"]));
await place(...IN);
let f = await record(4000, "card");
const firstTuft = f.findIndex((q) => q.tuft > 0);
g.check("in costume with fur showing, in a cone: step 2 comes (the stare builds)", f.some((q) => q.k > 0), f.slice(-3));
g.check("and the fur tuft is drawn on him before any alarm", firstTuft >= 0 && !f.slice(0, firstTuft + 1).some((q) => q.alarm), { firstTuft, n: f.length });
g.check(`the first time, the zoom-in card shows: "${CARD}"`, f.at(-1).card === CARD, f.at(-1));
await page.evaluate(() => window.__ss.opTap());
await sleep(300);

// Back in the cone after the card: step 2 again, then out of the cone before the alarm.
await place(...IN);
f = await record(3000, "two");
g.check("after the card, staying in the cone brings step 2 again (no alarm yet)", f.at(-1).k >= 1 && !f.at(-1).alarm, f.at(-1));
await place(820, 560);
f = await record(1500);
g.check("out of her cone at step 2, nobody is looking at him", f.at(-1).seenBy === "", f.at(-1));
g.check("leaving the cone at step 2: no alarm", !f.some((q) => q.alarm), f.filter((q) => q.alarm).length);
g.check("and the tuft tucks back in (no longer drawn)", f.at(-1).k === 0 && f.slice(-10).every((q) => q.tuft === 0), f.slice(-3));

// In again and he stays: it builds to the FUR alarm, and the card never shows a second time.
await place(...IN);
f = await record(4000, "alarm");
g.check("in the cone again and staying: the alarm comes", f.at(-1).alarm, f.at(-1));
g.check("and the tuft showed first, again", f.some((q) => q.tuft > 0 && !q.alarm));
g.check("the card shows only once", !f.some((q) => q.card === CARD));
g.check("no page errors", errors.length === 0, errors);
await page.close();
await g.finish("party-stare");
