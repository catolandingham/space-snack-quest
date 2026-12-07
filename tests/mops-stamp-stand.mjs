/**
 * Mops does not stand over the STAMP · note ring (Brian, 2026-12-06, "I agree with 3 - optional": at the STAMP step, Mops's front
 * hooves half covered the dashed box round the note on the rocket's tag). Checked from real drawn pixels: at the STAMP step the frame
 * is drawn with Mops and again with him out of the room (everything else the same, no yellow line), and the pixels that differ are
 * his. None of them may fall inside the ring's box (GIFT_PLACES / NOTE_TRACE, padded a few px). He must still face the rocket (left,
 * his stand is to the rocket's right), be close enough to reach it, and stand inside the room.
 * With SSQ_STILL=<path prefix> it also saves the STAMP step's picture at phone and desktop size (<prefix>-phone.png, -desktop.png).
 *   SSQ_PORT_OFFSET=3000 node tests/mops-stamp-stand.mjs
 */
import { startGame } from "./game-page.mjs";

const PAD = 4;
const g = await startGame({ port: 9803, name: "mops-stamp-stand" });

async function atStamp(viewport) {
  const { page, errors } = await g.open("?ch=1", viewport);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await page.evaluate(async () => {
    const ss = window.__ss, n = ss.op, S = window.SSQ;
    n.q = [];
    n.ch1Morning = null;
    S.engine().tvStory();
    const button = () => { const o = ss.offerNow(); return o ? o.verb + " · " + o.cap : ""; };
    let card = null;
    for (let i = 0; i < 9000 && !card; i++) {
      const c = n.cur;
      if (c && c.k === "card" && c.id === "switch") { card = c; break; }
      if (c && ["card", "cutaway", "bub", "panel", "fb", "wait"].includes(c.k)) {
        if (c.k === "cutaway" && c.auto) { for (let k = 0; k < 120 && n.cur === c; k++) ss.tick(0.05); continue; }
        (n.bt = 1), ss.opTap();
        continue;
      }
      ss.tick(0.05);
    }
    (n.bt = 1), ss.opTap();
    for (let k = 0; k < 20; k++) ss.tick(0.05);
    const beat = S.beat("ch1-mops-gift"), places = beat.debug().places;
    for (let k = 0; k < 600 && button() !== "PUT · rocket"; k++) {
      const m = n.mo, dx = places.reach.x + 90 - m.x, dy = places.reach.y + 30 - m.y, d = Math.hypot(dx, dy) || 1;
      if (d < 4) break;
      m.x += (dx / d) * Math.min(4, d);
      m.y += (dy / d) * Math.min(4, d);
      ss.tick(0.02);
    }
    ss.actionDown();
    ss.actionUp();
    for (let k = 0; k < 400 && !(n.ctrl && beat.debug().state.step === "stamp"); k++) { ss.tick(0.05); k % 6 === 0 && ss.drawFrame(); }
    for (let j = 0; j < 4; j++) ss.tick(0.05);
    ss.drawFrame();
  });
  return { page, errors };
}

const { page, errors } = await atStamp({ width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const r = await page.evaluate(() => {
  const ss = window.__ss, n = ss.op, S = window.SSQ, beat = S.beat("ch1-mops-gift"), d = beat.debug();
  const o = ss.offerNow();
  const cv = document.querySelector("canvas"), c = cv.getContext("2d", { willReadFrequently: true }), W = cv.width, H = cv.height;
  const out = { step: d.state.step, button: o ? o.verb + " · " + o.cap : "", mo: { x: Math.round(n.mo.x), y: Math.round(n.mo.y), f: n.mo.f }, places: d.places, noteAt: d.noteAt, W, H };
  // the frame with Mops, and the same frame with him out of the room, no yellow line either way
  n.ctrl = false;
  ss.drawFrame();
  const A = c.getImageData(0, 0, W, H).data;
  const keep = { x: n.mo.x, pose: n.moPose };
  n.mo.x = -900;
  n.moPose = "hidden";
  ss.drawFrame();
  const B = c.getImageData(0, 0, W, H).data;
  n.mo.x = keep.x;
  n.moPose = keep.pose;
  n.ctrl = true;
  const sx = W / 960, sy = H / 640;
  let mine = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  const pix = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (y * W + x) * 4;
    if (Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) > 30) { mine++; pix.push([x / sx, y / sy]); }
  }
  for (const [x, y] of pix) { x < x0 && (x0 = x); x > x1 && (x1 = x); y < y0 && (y0 = y); y > y1 && (y1 = y); }
  out.mine = mine;
  out.hisBox = { x0: Math.round(x0), x1: Math.round(x1), y0: Math.round(y0), y1: Math.round(y1) };
  out.noteTrace = d.noteTrace;
  out.pix = pix;
  return out;
});
const T = r.noteTrace;
const inRing = r.pix.filter(([x, y]) => x >= T.x0 - PAD && x <= T.x1 + PAD && y >= T.y0 - PAD && y <= T.y1 + PAD).length;
const room = { x0: 0, x1: 960, y0: 0, y1: 640 };
g.check('the STAMP step is up and the button reads exactly "STAMP · note"', r.step === "stamp" && r.button === "STAMP · note", { step: r.step, button: r.button });
g.check("Mops is drawn (real pixels differ with him in and out of the room)", r.mine > 500, { mine: r.mine });
g.check(`none of Mops's drawn pixels fall inside the ring's box padded ${PAD} px (${inRing} do)`, inRing === 0, { ring: T, padded: PAD, his: r.hisBox, mo: r.mo });
g.check("he still faces the rocket (left) and stands to its right, close enough to reach it with a hoof", r.mo.f === -1 && r.mo.x > r.places.rocket.x && r.mo.x - r.places.rocket.x < 150, { mo: r.mo, rocket: r.places.rocket });
g.check("he stands inside the room, all his drawn pixels on the picture", r.hisBox.x0 >= room.x0 && r.hisBox.x1 <= room.x1 && r.hisBox.y1 <= room.y1, r.hisBox);
g.check("the stamp reaches the note from there (the STAMP spot's reach circle holds him)", Math.hypot(r.mo.x - r.places.rocket.x, r.mo.y - r.places.rocket.y) < 160, r.mo);
g.check("no page errors", errors.length === 0, errors);

if (process.env.SSQ_STILL) {
  await page.screenshot({ path: process.env.SSQ_STILL + "-phone.png" });
  const d = await atStamp({ width: 1100, height: 800, deviceScaleFactor: 1 });
  await d.page.screenshot({ path: process.env.SSQ_STILL + "-desktop.png" });
}
await g.finish("mops-stamp-stand");
