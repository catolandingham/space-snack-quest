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
