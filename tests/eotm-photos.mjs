/**
 * The Employee of the Month photos in the hallway's gallery (Brian 2026-11-28: the photos he approved in the old
 * build, brought over in place of the code-drawn gags; photo 13 dropped; photo 10 is being redrawn, a file replace).
 *   - every photo the game uses has its cropped picture (tools/eotm-crop.mjs) beside the original screenshot,
 *     and none is photo 13
 *   - the crop is just the picture: no black frame, cream mat, gold bar or grey screen round its edges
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

g.check("17 photos: Brian's eighteen without photo 13 (\"the only one I don't like\")", EOTM_PHOTOS.length === 17 && !EOTM_PHOTOS.includes("13") && new Set(EOTM_PHOTOS).size === 17, EOTM_PHOTOS);
const missing = EOTM_PHOTOS.filter((n) => !existsSync(join(ORIG, `photo-${n}.png`)) || !existsSync(join(root, EOTM_DIR, `photo-${n}.png`)));
g.check("each photo has its original screenshot and its cropped picture for the game", missing.length === 0, missing);
// A photo cropped from a gallery screenshot is 520 x 440; a redrawn one dropped in as the picture alone (photo 10,
// Brian 2026-11-28) may be any size, so the crop checks below skip it.
const cropped = EOTM_PHOTOS.filter((n) => {
  const s = pngSize(join(root, EOTM_DIR, `photo-${n}.png`));
  return s.w === EOTM_SIZE.w && s.h === EOTM_SIZE.h;
});
g.check("the photos cut from the old gallery screen are 520 x 440 (all but a redrawn one dropped in whole)", cropped.length >= EOTM_PHOTOS.length - 1, cropped);

// the crop is exactly the picture inside the old frame's 16 px cream mat: in each original screenshot the ring just
// outside the crop box is all mat (so nothing of the picture is cut off and no mat is kept), and the crop's pixels are
// the original's from that box
const raw = (f, w) => execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1 << 26 });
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
g.check("LOOK · photos shows one of Brian's photos in the frame (the picture loaded and drawn, not a stand-in)", r.drew && r.drew.shown === true && EOTM_PHOTOS.includes(r.drew.id) && r.drew.photo === 1, r);
g.check("the visit's five photos are fetched when the gallery opens", r.loaded && new Set(r.loaded).size >= 5 && !r.loaded.includes("photo-13.png"), r.loaded);
g.check("no page errors", errors.length === 0, errors);
await g.finish("eotm-photos");
