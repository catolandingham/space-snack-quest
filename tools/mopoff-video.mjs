/**
 * A clip and stills of the swipe-to-clean Mop-Off (src/modules/mopoff2.js, behind ?mopoff=2) at 390 x 844, for Brian's
 * judging. Every frame is a screenshot of the real game: the page's requestAnimationFrame is held, the game's own
 * clock is stepped 1/15 s a frame (the escape's frame, the view's drawing), a finger (the real mouse) acts for that
 * frame, and the page is photographed; ffmpeg joins the frames. Nothing is generated. The clip is silent (the game's
 * sounds are synthesised live, and a frame-by-frame run has no live clock to record them against).
 * It plays like a kid: the rules overview shows, then it swipes across Mops's half row by row, rubs the six slime splats back and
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

// ---------- the kid's path: strokes of waypoints (field units) at a speed, with a pause between ----------
const strokes = [];
const SPEED = +process.env.MOPOFF_SPEED || 520; // field units a second (600 is about a 10-year-old's finger)
const add = (pts, pause = 0.15) => strokes.push({ pts, speed: SPEED, pause });
const R = await import("../src/modules/mopoff2-rules.js"),
  G = R.WASH;
{
  // row by row across his half, then a scrub on each sticky spot, the corners, and he runs out of time still sweeping
  const row = 2 * G.brush - 4,
    pts = [];
  for (let r = 0; r < Math.ceil(G.H / row); r++) {
    const y = Math.min(G.H - 4, G.brush - 2 + r * row);
    pts.push(r % 2 ? [G.W - 4, y] : [G.line + 4, y], r % 2 ? [G.line + 4, y] : [G.W - 4, y]);
  }
  add(pts);
  for (const sp of R.washSplats().filter((x) => x.half === 1)) {
    const w = [[sp.x - 32, sp.y]];
    for (let c = 0; c < Math.ceil((2 * G.rub) / 64) + 1; c++) w.push([sp.x + 32, sp.y + 14], [sp.x - 32, sp.y - 14]);
    add(w);
  }
  for (const [x, y] of [[G.line + 4, 6], [G.W - 4, 6], [G.line + 4, G.H - 6], [G.W - 4, G.H - 6]]) {
    const dx = x < 300 ? 1 : -1,
      dy = y < 300 ? 1 : -1;
    for (let rep = 0; rep < G.dustPasses; rep++) {
      const q = [];
      for (let yy = 0; yy <= 60; yy += row) q.push([x, y + dy * yy], [x + dx * 70, y + dy * yy]);
      add(q);
    }
  }
  add(pts);
}

// frame plan: [finger event or null] per frame
const plan = [];
const HINT = 20; // frames of the empty board after START before the first touch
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
