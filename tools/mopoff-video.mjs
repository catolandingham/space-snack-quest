/**
 * A clip and stills of the swipe-to-clean Mop-Off (src/modules/mopoff2.js, behind ?mopoff=2) at 390 x 844, for Brian's
 * judging. Every frame is a screenshot of the real game: the page's requestAnimationFrame is held, the game's own
 * clock is stepped 1/15 s a frame (the escape's frame, the view's drawing), a finger (the real mouse) acts for that
 * frame, and the page is photographed; ffmpeg joins the frames. Nothing is generated. The clip is silent (the game's
 * sounds are synthesised live, and a frame-by-frame run has no live clock to record them against).
 * It plays like a kid: the hint hand shows, then swipes across Mops's half row by row, rubs the six slime splats back and
 * forth, goes over the corners twice, misses the bottom-right corner, and runs out of time there.
 *   npm run build && SSQ_PORT_OFFSET=8100 node tools/mopoff-video.mjs <out folder>
 * Writes <out>/mopoff-v2.mp4 and the stills intro.png (the rules overview), start.png, middle.png, end-board.png, tile.png (the clean half, for a Continue tile).
 */
import { mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { startGame } from "../tests/game-page.mjs";

const OUT = process.argv[2] || "tests/out/mopoff-v2";
rmSync(join(OUT, "fr"), { recursive: true, force: true });
mkdirSync(join(OUT, "fr"), { recursive: true });
const FPS = 15,
  VW = 390,
  VH = 844;
const g = await startGame({ port: 9971, name: "mopoff-video" });
const { page, errors } = await g.open("?ch=1&mopoff=2", { width: VW, height: VH, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape");
  n.q = [];
  n.cur = null;
  n.ch1Day2 = true;
  B.jump("mopoff");
  ss.tick(1 / 30);
});
// hold the page's frames: callbacks queue, and a step runs them with a clock that moves 1/15 s
await page.evaluate((fps) => {
  const q = [];
  let ts = performance.now();
  window.requestAnimationFrame = (cb) => (q.push(cb), q.length);
  performance.now = () => ts;
  window.__step = () => {
    ts += 1000 / fps;
    const cbs = q.splice(0);
    cbs.forEach((cb) => cb(ts));
  };
}, FPS);
await page.evaluate(() => window.__step());
const step = () => page.evaluate(() => window.__step());

// the field to the screen (the layout the page itself reports)
const LAY = await page.evaluate(() => window.__mopoff2Drew.layout);
const scr = (x, y) => [LAY.x + x * LAY.k, LAY.y + y * LAY.k];

// ---------- the kid's path: strokes of waypoints (field units) at a speed, with pauses between ----------
const strokes = [];
const add = (pts, speed = 380, pause = 0.25) => strokes.push({ pts, speed, pause });
// 1. row by row across his half, top to bottom, in one long swipe (a short last row stops before the bottom-right corner)
{
  const pts = [];
  for (let r = 0; r < 12; r++) {
    const y = 30 + r * 56;
    pts.push(r % 2 ? [384, y] : [206, y], r % 2 ? [206, y] : [384, y]);
  }
  add(pts, 205, 0.5);
  add([[206, 696], [320, 696]], 205, 0.6);
}
// 2. rub each slime splat on his half back and forth
const SPL = [[52, 92], [138, 170], [62, 286], [148, 398], [58, 506], [136, 622]];
SPL.forEach(([x, y], i) => {
  const cx = 196 + x,
    w = [];
  for (let c = 0; c < 3; c++) w.push([cx - 26, y - 6 + (c % 2) * 6], [cx + 26, y + 4 - (c % 2) * 6]);
  add([[cx - 40, y - 14], ...w], 235, i === 5 ? 0.6 : 0.5);
});
// 3. the corners again (dust takes two passes): top-left, top-right and bottom-left of his half; not the bottom-right
add([[206, 22], [240, 22], [206, 40], [250, 52], [206, 60]], 300, 0.3);
add([[384, 22], [350, 22], [384, 40], [340, 54], [384, 62]], 300, 0.3);
add([[206, 698], [250, 698], [206, 680], [240, 668]], 300, 1.5);
// 4. at the end he goes for the bottom-right corner, too late
add([[340, 700], [384, 700], [340, 684]], 170, 0);

// frame plan: [finger event or null] per frame
const plan = [];
const HINT = 20; // frames of the hint hand before the first touch
for (let i = 0; i < HINT; i++) plan.push(null);
for (const s of strokes) {
  const pts = s.pts,
    per = s.speed / FPS;
  plan.push({ k: "down", p: pts[0] });
  let cur = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const to = pts[i],
      d = Math.hypot(to[0] - cur[0], to[1] - cur[1]),
      n = Math.max(1, Math.ceil(d / per));
    for (let q = 1; q <= n; q++) plan.push({ k: "move", p: [cur[0] + ((to[0] - cur[0]) * q) / n, cur[1] + ((to[1] - cur[1]) * q) / n] });
    cur = to;
  }
  plan.push({ k: "up", p: cur });
  for (let i = 0; i < Math.round(s.pause * FPS); i++) plan.push(null);
}

// ---------- play, photographing every frame ----------
let n = 0,
  mid = false,
  endAt = -1,
  hintStill = false;
const shot = async (name) => page.screenshot({ path: join(OUT, name), type: "png" });
const frame = async () => {
  await page.screenshot({ path: join(OUT, "fr", String(n++).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 85 });
};
const state = () =>
  page.evaluate(() => {
    const S = window.SSQ.beat("ch1-escape").debug().state;
    return S && S.game ? { phase: S.game.phase, t: S.game.t, over: S.game.overAt, res: S.game.result } : null;
  });
await frame();
// the rules overview first (about 3 s), then a tap on START
for (let i = 0; i < 45; i++) {
  await step();
  await frame();
  i === 30 && (await shot("intro.png"));
}
const sb = await page.evaluate(() => {
  const r = document.querySelector("#mopoff2-start").getBoundingClientRect();
  return [r.x + r.width / 2, r.y + r.height / 2];
});
await page.mouse.click(...sb);
await step();
await frame();
for (let i = 0; i < plan.length + 400; i++) {
  const a = plan[i];
  if (a) {
    const [x, y] = scr(...a.p);
    a.k === "down" ? (await page.mouse.move(x, y), await page.mouse.down()) : a.k === "move" ? await page.mouse.move(x, y) : await page.mouse.up();
  }
  await step();
  await frame();
  const s = await state();
  if (i === 12 && !hintStill) ((hintStill = true), await shot("start.png"));
  if (s && s.phase === "play" && s.t >= 13 && !mid) ((mid = true), await shot("middle.png"));
  if (s && s.phase === "over" && endAt < 0) endAt = i;
  if (endAt >= 0 && i === endAt + 50) {
    await shot("end-board.png");
    break;
  }
  if (!s) break;
}
await page.evaluate(() => window.__step());
const res = await state();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(OUT, "middle.png"), "-vf", "crop=iw:ih-248:0:248", join(OUT, "tile.png")]); // (the floor alone, no clock or scores: the picture for a Continue tile)
console.log("result", JSON.stringify(res && res.res), "frames", n, "errors", errors);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(OUT, "fr", "%05d.jpg"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-vf", "scale=780:1688", join(OUT, "mopoff-v2.mp4")]);
console.log("clip", join(OUT, "mopoff-v2.mp4"), (n / FPS).toFixed(1) + "s");
await g.finish("mopoff-video");
