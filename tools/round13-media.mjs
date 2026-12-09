/**
 * Pictures and clips for Round 13 (Brian, Dec 8 2026): Otis out of reach and in reach (his leash), a tap that catches him,
 * and the octopus clearing a few obstacles and missing one. Every frame is a screenshot of the real game: the page's
 * frames are stepped 1/30 s each, a ring on the page marks where the finger taps, and ffmpeg joins the frames.
 *   SSQ_PORT_OFFSET=4000 node tools/round13-media.mjs <outDir>
 * Writes round13-otis-out-of-reach.png, round13-otis-in-reach.png, round13-otis-tap-catch.mp4,
 * round13-octo-obstacles.mp4 (and the frames' folder, removed after).
 */
import http from "node:http";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync, mkdirSync, rmSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "../tests/chrome-path.mjs";
import { PORT_OFFSET, root } from "../tests/game-page.mjs";
import { OTIS_BOT } from "../tests/otis-bot.mjs";

const out = process.argv[2] || "/tmp/round13-media";
mkdirSync(out, { recursive: true });
const { FEEL_FOREVER: F } = await import("../src/modules/spacesuit-feel.js");
const c777 = F.foreverCourse(777);
F.growForever(c777, 60000);
const G3 = c777.pieces.filter((p) => p.kind === "gap")[2].s;
const src = readFileSync(join(root, "tests/spacesuit-feel.mjs"), "utf8");
const at = src.indexOf("const CAREFUL = `");
const CAREFUL = src.slice(at + 17, src.indexOf("}`;", at) + 1);
const TYPES = { html: "text/html", js: "text/javascript", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg" };
const server = http.createServer((req, res) => {
  const file = normalize(join(root, decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] || "application/octet-stream" });
  res.end(readFileSync(file));
});
const port = 9821 + PORT_OFFSET;
await new Promise((r) => server.listen(port, "127.0.0.1", r));
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
const W = 376, H = 812;
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.evaluateOnNewDocument(() => {
  window.__rafQ = [];
  window.requestAnimationFrame = (f) => { window.__rafQ.push(f); return 1; };
  window.cancelAnimationFrame = () => {};
  window.__now = 1000;
  window.__step = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; const q = window.__rafQ; window.__rafQ = []; q.forEach((f) => f(window.__now)); } };
});
await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?test=1`);
await page.waitForFunction(() => window.startSpacesuitFeel);

const boot = (opts, drive) => page.evaluate((opts, drive) => {
  localStorage.clear();
  if (window.__game) window.__game.stop();
  window.__rafQ = [];
  window.__state = null;
  window.__game = startSpacesuitFeel(document.getElementById("game"), Object.assign({ look: true, drive: (0, eval)("(" + drive + ")"), onTick: (s) => { window.__state = s; } }, opts));
}, opts, drive);
const stepUntil = (cond, max) => page.evaluate((cond, frames) => {
  const f = (0, eval)("(" + cond + ")");
  for (let i = 0; i < frames; i++) { window.__step(1); if (window.__state && f(window.__state)) return true; }
  return false;
}, String(cond), Math.round(max * 30));

let n = 0;
const frames = join(out, "frames");
const clip = async (name, count, tapAt) => {
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  n = 0;
  return { shot: async () => { await page.screenshot({ path: join(frames, String(n++).padStart(5, "0") + ".png") }); }, done: () => {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", join(frames, "%05d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", join(out, name)]);
    rmSync(frames, { recursive: true, force: true });
  } };
};
const ring = (x, y) => page.evaluate((x, y) => {
  let d = document.getElementById("__tap");
  if (!d) { d = document.createElement("div"); d.id = "__tap"; d.style.cssText = "position:fixed;width:46px;height:46px;margin:-23px 0 0 -23px;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 2px #000;pointer-events:none;z-index:99999"; document.body.appendChild(d); }
  d.style.display = x == null ? "none" : "block";
  if (x != null) { const r = document.getElementById("game").getBoundingClientRect(); d.style.left = r.left + x + "px"; d.style.top = r.top + y + "px"; }
}, x, y);

// ---- Otis: out of reach, in reach, the tap.
await boot({ forever: true, seed: 777, from: G3 - 900 }, OTIS_BOT);
await stepUntil((s) => s.otis.stage === "chase" && !s.otis.reach && s.otis.lead >= 150 && s.otis.leash === 0, 40);
await page.screenshot({ path: join(out, "round13-otis-out-of-reach.png") });
await stepUntil((s) => s.otis.reach && s.otis.lead <= 45, 90);
await stepUntil((s) => s.otis.leash > 0.95, 2);
await page.screenshot({ path: join(out, "round13-otis-in-reach.png") });

// The clip: a second pass counts the frames to his first in-reach moment, a third films from just before it.
await boot({ forever: true, seed: 777, from: G3 - 900 }, OTIS_BOT);
// step to ~1.2 s before the first in-reach moment (a pass that never films, then film)
let pre = 0;
for (;;) {
  const hit = await page.evaluate(() => { window.__step(1); const s = window.__state; return !!(s && s.otis.reach && s.otis.lead <= 45); });
  pre++;
  if (hit || pre > 4000) break;
}
await boot({ forever: true, seed: 777, from: G3 - 900 }, OTIS_BOT);
await page.evaluate((n) => window.__step(n), Math.max(0, pre - 40));
const cl = await clip("round13-otis-tap-catch.mp4");
let tapped = false;
for (let i = 0; i < 260; i++) {
  await page.evaluate(() => window.__step(1));
  const s = await page.evaluate(() => window.__state);
  if (!tapped && s.otis.reach && s.otis.leash > 0.95) {
    for (let k = 0; k < 14; k++) { await cl.shot(); await page.evaluate(() => window.__step(1)); }
    const b = (await page.evaluate(() => window.__state)).otis.tapBox;
    await ring(b.x, b.y);
    for (let k = 0; k < 8; k++) { await cl.shot(); await page.evaluate(() => window.__step(1)); }
    await page.evaluate((x, y) => {
      const c = document.getElementById("game"), r = c.getBoundingClientRect();
      const o = { clientX: r.left + x, clientY: r.top + y, pointerId: 7, pointerType: "touch", bubbles: true, cancelable: true };
      c.dispatchEvent(new PointerEvent("pointerdown", o));
      c.dispatchEvent(new PointerEvent("pointerup", o));
    }, b.x, b.y);
    tapped = true;
    for (let k = 0; k < 6; k++) { await cl.shot(); await page.evaluate(() => window.__step(1)); }
    await ring(null);
    for (let k = 0; k < 75; k++) { await cl.shot(); await page.evaluate(() => window.__step(1)); }
    break;
  }
  if (i % 1 === 0 && !tapped && i > 0) await cl.shot();
}
cl.done();
console.log("otis clip tapped:", tapped);

// ---- The octopus clearing a few obstacles and missing one (a seeded run on the regular course).
const MISS = 0.22;
await boot({ octoMiss: MISS }, CAREFUL);
await page.evaluate(() => {
  window.__log = [];
  for (let f = 0; f < 30 * 75; f++) {
    window.__step(1);
    const s = window.__state;
    window.__log.push(s ? { p: s.phase, lift: s.octoLift, wide: s.octoWide, hit: s.octoHit } : null);
    if (s && s.phase !== "play") break;
  }
});
const lg = await page.evaluate(() => window.__log);
const peaks = (key, min) => { const r = []; for (let i = 1; i < lg.length - 1; i++) { const v = (x) => (x ? x[key] : 0); if (v(lg[i]) > min && v(lg[i]) >= v(lg[i - 1]) && v(lg[i]) > v(lg[i + 1])) r.push(i); } return r; };
const jumps = peaks("lift", 20), sq = peaks("wide", 1.2), misses = [];
for (let i = 1; i < lg.length; i++) if (lg[i] && lg[i].hit && !(lg[i - 1] && lg[i - 1].hit)) misses.push(i);
console.log(JSON.stringify({ jumps, sq, misses }));
// A window of about 14 s that holds a hop, a squeeze and a miss, as early as one does.
let start = 0;
for (let s0 = 0; s0 < lg.length - 420; s0 += 15) {
  const inw = (a) => a.some((f) => f >= s0 + 20 && f < s0 + 400);
  if (inw(jumps) && inw(sq) && inw(misses)) { start = s0; break; }
}
await boot({ octoMiss: MISS }, CAREFUL);
await page.evaluate((n) => window.__step(n), start);
const co = await clip("round13-octo-obstacles.mp4");
for (let i = 0; i < 420; i++) { await co.shot(); await page.evaluate(() => window.__step(1)); }
co.done();
console.log("octo clip window starts at frame", start);
await browser.close();
server.close();
