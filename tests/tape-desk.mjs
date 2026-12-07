/**
 * The old toy tape recorder is a tap-only secret on Mops's desk in the vent room (Brian 2026-12-04, "Move to desk"; the
 * hint reads "Something on a desk remembers a song."). Checked on a phone-size page, with real taps (the game's own tap):
 *   - the recorder rests on the desk top of the locked picture (its feet on the desk's top bar), not on the TOYS box;
 *   - one tap on the drawn recorder does nothing; a double tap (egg-run.js eggDoubleTap, as the crooked photo) plays the song and counts the secret once; a second double tap stops it, and the count stays one;
 *   - no PLAY / STOP prompt, chip or big-button label names it, and no spot of the step is the recorder;
 *   - no yellow pixels in the picture round it, and no finger margin: a tap just outside its drawn box does nothing;
 *   - a tap on the TOYS box (its old place) plays nothing.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "tape-desk");
mkdirSync(SHOTS, { recursive: true });
const g = await startGame({ port: 9790, name: "tape-desk" });
const { page, errors } = await g.open("?beat=pickup", { width: 375, height: 812, isMobile: true, hasTouch: true });
await page.evaluate(() => window.__ss.lockedReady);

const r = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-pickup"),
    S = () => B.debug().state,
    tick = (s = 0.05) => ss.tick(s),
    V = B.place.PK_VENT;
  const out = {};
  ((n.q = []), (n.cur = null), B.jump("horns"));
  for (let i = 0; i < 6; i++) tick();
  ss.drawFrame();
  const rec = B.debug().drew.recorder,
    box = rec && rec.tapBox;
  out.box = box;
  out.place = { rec: V.recorder };
  out.spots = ss.spotsNow().map((q) => q.id + "|" + (q.verb || "") + "|" + (q.cap || ""));
  out.btn = [...document.querySelectorAll("button, [role=button]")].map((b) => (b.getAttribute("aria-label") || b.textContent || "").trim()).filter(Boolean);
  const found = () => window.SSQ.eggsFound().ids.filter((x) => x === "tape").length;
  const asked = () => window.SSQ.babyAsked().filter((q) => q.name === "singing").length;
  out.start = { found: found(), on: !!S().tapeOn };
  // just outside the drawn box (no finger margin): nothing
  for (const [x, y] of [[box.x0 - 3, (box.y0 + box.y1) / 2], [box.x1 + 3, (box.y0 + box.y1) / 2], [(box.x0 + box.x1) / 2, box.y0 - 3]]) {
    ss.tapAt(x, y, true);
    tick();
  }
  out.outside = { on: !!S().tapeOn, found: found() };
  // the old place: the TOYS box (its rim and body)
  const T = { x0: 200, y0: 380, x1: 320, y1: 466 };
  for (const [x, y] of [[(T.x0 + 40), T.y0 + 4], [(T.x0 + T.x1) / 2, (T.y0 + T.y1) / 2]]) {
    ss.tapAt(x, y, true);
    for (let i = 0; i < 4; i++) tick();
  }
  out.toybox = { on: !!S().tapeOn, found: found(), asked: asked() };
  n.sq.x = V.toysAt.x;
  n.sq.y = V.toysAt.y;
  tick();
  // a tap on the drawn recorder
  const cx = (box.x0 + box.x1) / 2,
    cy = (box.y0 + box.y1) / 2;
  const dbl = () => {
    ss.tapAt(cx, cy, true);
    tick();
    ss.tapAt(cx, cy, true);
    for (let i = 0; i < 3; i++) tick();
  };
  const wait = () => { for (let i = 0; i < 20; i++) tick(); }; // (0.67 s of game time: past the double-tap window)
  // one tap does nothing
  ss.tapAt(cx, cy, true);
  for (let i = 0; i < 3; i++) tick();
  out.single = { on: !!S().tapeOn, found: found(), asked: asked(), now: window.SSQ.babyNow() };
  wait();
  // two single taps further apart than the window are still not a double tap
  ss.tapAt(cx, cy, true);
  for (let i = 0; i < 3; i++) tick();
  out.slow = { on: !!S().tapeOn, found: found() };
  wait();
  // a double tap on the drawn recorder
  dbl();
  ss.drawFrame();
  out.on = { on: !!S().tapeOn, found: found(), asked: asked(), now: window.SSQ.babyNow(), spots: ss.spotsNow().map((q) => q.id + "|" + (q.verb || "") + "|" + (q.cap || "")), soft: !!B.debug().drew.softEyes, said: !!n.cur };
  out.btnOn = [...document.querySelectorAll("button, [role=button]")].map((b) => (b.getAttribute("aria-label") || b.textContent || "").trim()).filter(Boolean);
  // one tap while it plays does not stop it
  wait();
  ss.tapAt(cx, cy, true);
  for (let i = 0; i < 3; i++) tick();
  out.stillOn = { on: !!S().tapeOn, now: window.SSQ.babyNow() };
  wait();
  // a second double tap stops it; the count stays one
  dbl();
  out.off = { on: !!S().tapeOn, found: found(), now: window.SSQ.babyNow() };
  wait();
  dbl();
  out.again = { on: !!S().tapeOn, found: found() };
  wait();
  dbl();
  ss.drawFrame();
  return out;
});
const b = r.box;
g.check("the recorder is drawn on the desk top: its feet on the locked picture's desk bar (y 418 to 439), over the desk's width (x 559 to 921), far from the TOYS box", !!b && b.y1 >= 415 && b.y1 <= 422 && b.x0 >= 862 && b.x1 <= 921 && b.x0 > 320, r.box);
g.check("nothing tape-like is a spot or a button before the tap (no PLAY / STOP prompt)", !r.spots.some((s) => /tape|recorder|pk-tape/i.test(s)) && !r.btn.some((s) => /tape|recorder/i.test(s)), { spots: r.spots, btn: r.btn });
g.check("a tap just outside the drawn box (no finger margin) and the TOYS box do nothing", !r.outside.on && r.outside.found === 0 && !r.toybox.on && r.toybox.found === 0 && r.toybox.asked === 0, { outside: r.outside, toybox: r.toybox });
g.check("one tap on the drawn recorder does nothing: no song, no find, no baby voice asked (and two taps further apart than the window are not a double tap)", !r.single.on && r.single.found === 0 && r.single.asked === 0 && r.single.now === "" && !r.slow.on && r.slow.found === 0, { single: r.single, slow: r.slow });
g.check("a double tap on the drawn recorder plays the song and counts the secret once, with no prompt or button naming it", r.on.on && r.on.found === 1 && r.on.now === "singing" && r.on.soft && !r.on.said && !r.on.spots.some((s) => /tape|recorder/i.test(s)) && !r.btnOn.some((s) => /tape|recorder/i.test(s)), r.on);
g.check("a single tap while it plays does not stop it; a second double tap stops it, and double tapping again never counts a second find", r.stillOn.on && r.stillOn.now === "singing" && !r.off.on && r.off.now === "" && r.off.found === 1 && r.again.found === 1, { off: r.off, again: r.again });
// no yellow in the picture round the recorder, playing
const clip = { x: Math.round(b.x0 - 24), y: Math.round(b.y0 - 24), width: Math.round(b.x1 - b.x0 + 48), height: Math.round(b.y1 - b.y0 + 48) };
const yellow = await page.evaluate((c) => {
  const cv = document.querySelector("canvas"),
    k = cv.width / 960,
    x = cv.getContext("2d");
  const d = x.getImageData(Math.round(c.x * k), Math.round(c.y * k), Math.round(c.width * k), Math.round(c.height * k)).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) d[i] > 200 && d[i + 1] > 170 && d[i + 2] < 120 && n++;
  return n;
}, clip).catch(() => -1);
g.check("no yellow pixels round the recorder (a yellow line or glow would read as a goal)", yellow === 0, yellow);
await page.screenshot({ path: join(SHOTS, "recorder-on-desk.png"), type: "png" });
g.check("no page errors", errors.length === 0, errors);
await g.finish("tape-desk");
