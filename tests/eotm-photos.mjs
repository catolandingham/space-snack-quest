/**
 * The Employee of the Month photos in the hallway's gallery (Brian 2026-11-28: "Keep: photo-01, 02, 03, 04, 05, 06, 07,
 * 08, 09, 14, 15, 16, 17, 18. Dropped (leave the files, don't use them): photo-10, 11, 12, 13 ... in that order, oldest
 * to newest. Don't change the art.")
 *   - the 14 in his order, none of 10 to 13; each visit shows the next five in that order, going round, starting where
 *     the player's last visit on this device stopped
 *   - every photo the game uses has its cropped picture (tools/eotm-crop.mjs) beside the original screenshot,
 *     and none is photo 13
 *   - the crop is just the picture: no black frame, cream mat, gold bar or grey screen round its edges
 *   (needs ffmpeg on the PATH, as tools/eotm-crop.mjs does)
 *   - the gallery's keys (Space, Enter and the right arrow go on, the left arrow back, Escape closes), its big button
 *     (NEXT on every photo), and ▶ and ✕ clear under the card (an outside play review, 2026-11-28)
 *   - in the game, LOOK · photos shows Brian's picture (not a drawing) in the frame, scaled to fit with its shape kept
 */
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const { EOTM_PHOTOS, EOTM_DIR, EOTM_SIZE, eotmFit } = await import(join(root, "src", "modules", "eotm-photos.js"));
const g = await startGame({ port: 9961, name: "eotm-photos" });
const ORIG = join(root, "docs", "approved-art", "employee-of-the-month");
const pngSize = (f) => {
  const b = readFileSync(f);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
};

g.check("Brian's 14 kept photos, in his order oldest to newest; none of the dropped 10, 11, 12, 13", EOTM_PHOTOS.join() === "01,02,03,04,05,06,07,08,09,14,15,16,17,18" && !["10", "11", "12", "13"].some((n) => EOTM_PHOTOS.includes(n)), EOTM_PHOTOS);
const missing = EOTM_PHOTOS.filter((n) => !existsSync(join(ORIG, `photo-${n}.png`)) || !existsSync(join(root, EOTM_DIR, `photo-${n}.png`)));
g.check("each photo has its original screenshot and its cropped picture for the game", missing.length === 0, missing);
// A photo cropped from a gallery screenshot is 520 x 440; a redrawn one dropped in as the picture alone (as photo 10's
// redraw could have been, Brian 2026-11-28) may be any size, so the crop checks below skip it.
const cropped = EOTM_PHOTOS.filter((n) => {
  const s = pngSize(join(root, EOTM_DIR, `photo-${n}.png`));
  return s.w === EOTM_SIZE.w && s.h === EOTM_SIZE.h;
});
g.check("the photos cut from the gallery screenshots are all 520 x 440", cropped.length === EOTM_PHOTOS.length, cropped);

// the crop is exactly the picture inside the old frame's 16 px cream mat: in each original screenshot the ring just
// outside the crop box is all mat (so nothing of the picture is cut off and no mat is kept), and the crop's pixels are
// the original's from that box
const raw = (f) => execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1 << 26 });
const BOX = { x: 380, y: 122 }; // (tools/eotm-crop.mjs CROP)
const cropBad = [];
for (const n of cropped) {
  const o = raw(join(ORIG, `photo-${n}.png`)),
    c = raw(join(root, EOTM_DIR, `photo-${n}.png`)),
    { w, h } = EOTM_SIZE,
    oAt = (x, y) => (y * 1280 + x) * 3,
    isMat = (x, y) => Math.abs(o[oAt(x, y)] - 247) < 8 && Math.abs(o[oAt(x, y) + 1] - 244) < 8 && Math.abs(o[oAt(x, y) + 2] - 232) < 10;
  const ring = [];
  for (let x = BOX.x - 1; x <= BOX.x + w; x++) ring.push([x, BOX.y - 1], [x, BOX.y + h]);
  for (let y = BOX.y; y < BOX.y + h; y++) ring.push([BOX.x - 1, y], [BOX.x + w, y]);
  const mat = ring.filter(([x, y]) => isMat(x, y)).length / ring.length;
  let same = 0;
  for (let i = 0; i < 400; i++) {
    const x = (i * 131) % w,
      y = (i * 71) % h,
      a = oAt(BOX.x + x, BOX.y + y),
      b = (y * w + x) * 3;
    same += Math.abs(o[a] - c[b]) + Math.abs(o[a + 1] - c[b + 1]) + Math.abs(o[a + 2] - c[b + 2]) < 6;
  }
  (mat < 0.97 || same < 396) && cropBad.push({ n, mat: +mat.toFixed(3), same });
}
g.check("each crop is the picture inside the old frame's cream mat, nothing of the frame, mat or screen kept", cropBad.length === 0, cropBad);

const fit = eotmFit(1000, 500, 0, 0, 296, 250);
g.check("a redrawn photo of any shape is scaled to fit the frame, its shape kept, centred", Math.abs(fit.w / fit.h - 2) < 1e-9 && fit.w === 296 && fit.y > 0 && Math.abs(fit.y * 2 + fit.h - 250) < 1e-9, fit);

// ---------- in the game ----------
const { page, errors } = await g.open("?beat=evening:37", { width: 375, height: 812, isMobile: true, hasTouch: true });
await new Promise((r) => setTimeout(r, 900));
const r = await page.evaluate(async () => {
  try {
    localStorage.removeItem("ssq-eotm-start"); // a first visit on this device
  } catch (e) {}
  const ss = window.__ss,
    n = ss.op;
  const s = ss.spotsNow().find((q) => q && q.verb + " · " + q.cap === "LOOK · photos");
  if (!s) return { error: "no LOOK · photos" };
  s.x != null && ((n.sq.x = s.x), (n.sq.y = s.y));
  ss.tick(0.05);
  const o = ss.offerNow();
  o && o.f();
  const b = window.SSQ.beat("ch1-evening");
  for (let i = 0; i < 40 && !(b.debug().view && b.debug().view.drew && b.debug().view.drew.shown); i++) await new Promise((q) => setTimeout(q, 100));
  const drew = b.debug().view && b.debug().view.drew;
  const img = [...document.images].find((im) => /employee-of-the-month\/game\/photo-/.test(im.src));
  return { drew, loaded: performance.getEntriesByType("resource").filter((e) => /employee-of-the-month\/game\//.test(e.name)).map((e) => e.name.split("/").pop()), img: !!img };
});
g.check("LOOK · photos on a first visit opens on photo 01, the oldest (the picture loaded and drawn, not a stand-in)", r.drew && r.drew.shown === true && r.drew.id === "01" && r.drew.photo === 1, r);
g.check("the visit's five photos (01 to 05) are fetched when the gallery opens, none of the dropped ones", r.loaded && ["01", "02", "03", "04", "05"].every((n) => r.loaded.includes(`photo-${n}.png`)) && !r.loaded.some((f) => /photo-1[0-3]\.png/.test(f)), r.loaded);

// ---------- the gallery's keys, its big button, and where ▶ and ✕ sit (an outside play review, 2026-11-28) ----------
const keys = await page.evaluate(async () => {
  const b = window.SSQ.beat("ch1-evening"),
    n = window.__ss.op,
    nap = (ms) => new Promise((q) => setTimeout(q, ms)),
    press = async (code) => (document.body.dispatchEvent(new KeyboardEvent("keydown", { code, key: code === "Space" ? " " : code, bubbles: true, cancelable: true })), document.body.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true })), await nap(120)); // (from the page, as a real key press is)
  // the words the gallery's own canvas draws now
  const words = async () => {
    const out = [],
      CP = CanvasRenderingContext2D.prototype,
      keep = CP.fillText;
    CP.fillText = function (t) {
      this.canvas.getAttribute("aria-label") === "photo wall" && out.push(String(t));
      return keep.apply(this, arguments);
    };
    await nap(150);
    CP.fillText = keep;
    return [...new Set(out)];
  };
  const i = () => b.viewTargets().i,
    out = { layout: b.viewTargets(), first: await words() };
  await press("ArrowRight");
  out.right = i();
  await press("Space");
  out.space = i();
  await press("Enter");
  out.enter = i();
  out.fourth = await words();
  out.fourthId = b.debug().view.drew && b.debug().view.drew.id;
  // (Brian 2026-11-30: no LIFT · photo button; Space on the crooked photo goes on like on any photo, and the drawing stays hidden)
  out.liftedBefore = b.viewTargets().lifted;
  await press("Space");
  out.afterLift = i();
  out.liftedByKey = b.viewTargets().lifted;
  out.fourthUp = await words();
  out.thoughtUp = !!b.debug().view.drew.thought;
  out.thoughtAfter = false;
  await press("ArrowLeft");
  out.left = i();
  out.stepOpen = n.ch1Evening.step;
  await press("Escape");
  out.closed = { step: n.ch1Evening.step, open: !!document.querySelector('canvas[aria-label="photo wall"]'), robot: !!n.ch1Evening.robot };
  try {
    out.nextStart = localStorage.getItem("ssq-eotm-start");
  } catch (e) {}
  return out;
});
g.check("the gallery's keys: the right arrow, Space and Enter each go to the next photo (one press, one photo)", keys.right === 1 && keys.space === 2 && keys.enter === 3, keys);
g.check("the crooked photo #4 on a first visit is photo 04 (his order)", keys.fourthId === "04", keys.fourthId);
g.check("on the crooked photo #4, Space goes on like on any photo and does not lift it (the drawing is found only by a double tap on the frame)", !keys.liftedBefore && !keys.liftedByKey && keys.afterLift === 4 && !keys.thoughtUp, keys);
g.check("the left arrow goes back, and the game under the gallery does not act on the keys (it stays open)", keys.left === 3 && keys.stepOpen === "gallery", keys);
g.check("after the visit, the next visit on this device starts at the sixth photo (06), so every photo comes up in turn", keys.nextStart === "5", keys.nextStart);
g.check("Escape closes the gallery, as the X does (no robot)", keys.closed.step === "wall" && !keys.closed.open && !keys.closed.robot, keys.closed);
g.check("the big button under the photo reads NEXT on every photo, the crooked one too (never LIFT · photo)", keys.first.includes("NEXT") && keys.fourth.includes("NEXT") && !keys.fourth.includes("LIFT · photo") && keys.fourthUp.includes("NEXT"), keys);
const Lt = keys.layout,
  [bl, bx] = Lt.buttons,
  T = Lt.thoughtBox,
  apart = (a, c, m = 4) => a.right + m < c.left || c.right + m < a.left || a.bottom + m < c.top || c.bottom + m < a.top;
g.check("◀ and NEXT sit clear under the card, ✕ clear under them; there is no ▶ (NEXT goes on: an outside play check)", bl.top > Lt.cardBottom + 4 && Lt.bigButton.top > Lt.cardBottom + 4 && bx.top > Lt.bigButton.bottom + 4 && bl.right < Lt.bigButton.left && Lt.buttons.length === 2, Lt);
// (the cloud's bumps reach about 4 past its box: evening-pictures.js drawEveningThought)
const cloud = { top: T.top - 6, bottom: T.bottom + 6, left: T.left - 6, right: T.right + 6 };
g.check("his thought (\"I hid that there when I was five.\") sits clear of ◀, NEXT and ✕", [bl, bx, Lt.bigButton].every((q) => apart(cloud, q)), { cloud, buttons: Lt.buttons, big: Lt.bigButton });
g.check("his thought stays hidden with the drawing: it shows only after a double tap lifts the frame (tests/evening.mjs), never from the keys", !keys.thoughtUp && !keys.thoughtAfter, keys);
g.check("no page errors", errors.length === 0, errors);
await g.finish("eotm-photos");
