/**
 * The LOCKUP card's picture rotates (Brian 2026-11-28, DECISIONS round 9 group C): holding pen "Nice try, fuzzy.",
 * mugshot "Smile for the camera!", lost-and-found "Lost and found. Again.", in that order, then again; the same card
 * keeps its picture every frame. In the game: three catches in a row show the three, in order.
 *   node tests/lockup-pictures.mjs
 */
import { join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { startGame } from "./game-page.mjs";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const L = await import(pathToFileURL(join(root, "src", "modules", "lockup-pictures.js")).href);
const g = await startGame({ port: 9927, name: "lockup-pictures" });
g.check("the three sayings, approved, in order", L.LOCKUP_SAYINGS.map((s) => s.text).join("|") === "Nice try, fuzzy.|Smile for the camera!|Lost and found. Again." && L.LOCKUP_SAYINGS.every((s) => s.status === "approved"));
L.resetLockupPictures();
const a = {}, b = {}, c = {}, d = {};
const order = [a, b, c, d].map((k) => L.lockupPictureFor(k).picture);
g.check("each new card the next picture, then again", order.join(",") === "pen,mugshot,lost,pen", order);
g.check("the same card keeps its picture", L.lockupPictureFor(b).picture === "mugshot");
// Brian 2026-11-29: "make the sayings white" and the holding pen "he's in front of the bars and he looks so tiny":
// every saying is white; in the pen Squatch is drawn at the other pictures' size and the bars are drawn after him.
{
  const log = [];
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : typeof k === "string" && /^(save|restore|beginPath|moveTo|lineTo|arc|closePath|fill|stroke|fillRect|roundRect|strokeText)$/.test(k) ? (...a) => log.push([k, ...a]) : k === "fillText" ? (t, x, y) => log.push(["fillText", t, o.fillStyle]) : undefined), set: (o, k, v) => ((o[k] = v), true) });
  const run = (card) => {
    log.length = 0;
    const sqs = [];
    L.drawLockupPicture(ctx, card, (x, y, k) => (sqs.push({ k, at: log.length }), log.push(["sq"])));
    return { sqs, log: log.slice() };
  };
  L.resetLockupPictures();
  const pen = run({}), mug = run({}), lost = run({});
  const sayings = [pen, mug, lost].map((r) => r.log.find((x) => x[0] === "fillText"));
  g.check("every saying is white, never yellow", sayings.every((x) => x && /^#fff(fff)?$/i.test(x[2])), sayings);
  g.check("the pen's Squatch is as big as in the other pictures", pen.sqs.length === 1 && pen.sqs[0].k >= 2.2 - 1e-9 && mug.sqs[0].k <= 2.4 && pen.sqs[0].k >= lost.sqs[0].k, { pen: pen.sqs, mug: mug.sqs, lost: lost.sqs });
  const barsAfter = pen.log.slice(pen.sqs[0].at + 1).filter((x) => x[0] === "roundRect" && x[2] === 190 && x[3] === 16).length;
  g.check("the pen's seven bars are drawn over him (he is behind them)", barsAfter === 7, barsAfter);
}
const PHONE = { width: 812, height: 375, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const { page } = await g.open("?beat=evening:37", PHONE);
await new Promise((r) => setTimeout(r, 900));
const seen = await page.evaluate(() => {
  const ss = window.__ss, n = ss.op, b = window.SSQ.beat("ch1-evening"), out = [];
  const words = [], CP = CanvasRenderingContext2D.prototype, keep = CP.fillText;
  CP.fillText = function (t) { words.push(String(t)); return keep.apply(this, arguments); };
  for (let k = 0; k < 3; k++) {
    n.q = []; n.cur = null; ss.ch1JumpBeat(37); ss.tick(0.05);
    const look = ss.spotsNow().find((q) => q && q.verb === "LOOK");
    look && ((n.sq.x = look.x), (n.sq.y = look.y), ss.tick(0.05), ss.offerNow().f());
    for (let i = 0; i < 6; i++) b.viewAct();
    n.sq.x = 300; n.sq.y = 400;
    for (let i = 0; i < 400 && !(n.cur && n.cur.k === "card" && n.cur.id === "jail"); i++) ss.tick(0.05);
    words.length = 0;
    ss.drawFrame();
    out.push(words.filter((w) => /fuzzy|camera|Lost and found/.test(w)).join("|"));
  }
  CP.fillText = keep;
  return out;
});
g.check("three catches in a row: the pen, the mugshot, the lost-and-found, each with its saying", seen.join(" / ") === "Nice try, fuzzy. / Smile for the camera! / Lost and found. Again.", seen);
await g.finish("lockup-pictures");
