/**
 * Pictures of the Spacesuit Parkour opening as the feel page plays it: the real page in Chrome, its clock stepped by
 * hand (Playwright's fake clock), so each picture is exactly the frame the game draws at that moment.
 *   SSQ_PORT_OFFSET=2000 node tools/spacesuit-intro-shots.mjs <out dir> [--video] [--at 1.2,5.0] [--size 375x812]
 * --video writes intro-<size>.mp4 (30 frames a second, needs ffmpeg) from every frame; --at writes one PNG per time.
 * --into-run 5 keeps the video going 5 seconds into the run after the opening (pressing JUMP whenever Otis's room waits for it).
 */
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { root, PORT_OFFSET } from "../tests/game-page.mjs";
import { chromePath } from "../tests/chrome-path.mjs";

const args = process.argv.slice(2);
const out = args[0] || join(root, "tests", "out", "intro-shots");
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const [W, H] = (opt("--size") || "375x812").split("x").map(Number);
const times = (opt("--at") || "").split(",").filter(Boolean).map(Number);
const video = args.includes("--video");
const outfit = opt("--outfit");
const intoRun = Number(opt("--into-run") || 0);
mkdirSync(out, { recursive: true });

const TYPES = { html: "text/html", js: "application/javascript", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg", json: "application/json" };
const port = 8640 + PORT_OFFSET;
const server = http.createServer((req, res) => {
  const file = normalize(join(root, decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404), res.end();
  res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] || "application/octet-stream", "access-control-allow-origin": "*" });
  res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(port, "127.0.0.1", ok));
const browser = await chromium.launch({ executablePath: chromePath(), args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: W < H, hasTouch: W < H });
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?test=1`);
  await page.waitForFunction(() => window.startSpacesuitFeel);
  if (outfit) await page.evaluate((o) => localStorage.setItem("ssq-party-outfit", o), outfit);
  // Let the pictures load (real time), then start the opening on the stepped clock.
  await page.clock.runFor(50);
  await new Promise((r) => setTimeout(r, 1500));
  await page.evaluate(() => {
    window.__state = null;
    window.__game = window.startSpacesuitFeel(document.getElementById("game"), { intro: true, onTick: (s) => (window.__state = s) });
  });
  const FPS = 30;
  let now = 0;
  // The first frames only load the pictures: give them real time too.
  for (let i = 0; i < 3; i++) {
    await page.clock.runFor(16);
    await new Promise((r) => setTimeout(r, 400));
  }
  const step = async (to) => {
    while (now < to - 1e-6) {
      const dt = Math.min(1 / FPS, to - now);
      await page.clock.runFor(Math.round(dt * 1000));
      now += dt;
    }
  };
  const frames = join(out, "frames-" + W + "x" + H);
  if (video) {
    rmSync(frames, { recursive: true, force: true });
    mkdirSync(frames, { recursive: true });
  }
  const list = video ? [] : times.slice().sort((a, b) => a - b);
  if (video) {
    let n = 0;
    let ran = 0;
    for (;;) {
      await step(now + 1 / FPS);
      const st = await page.evaluate(() => (window.__state ? { phase: window.__state.phase, wait: !!(window.__state.otis && window.__state.otis.roomWait) } : { phase: "" }));
      await page.screenshot({ path: join(frames, String(n++).padStart(5, "0") + ".png") });
      if (intoRun && st.wait) await page.keyboard.press("ArrowUp");
      if (intoRun && st.phase !== "intro" && st.phase !== "room") ran += 1 / FPS;
      if (intoRun ? ran >= intoRun || n > FPS * 90 : st.phase !== "intro" || n > FPS * 40) break;
    }
    const mp4 = join(out, `intro-${W}x${H}.mp4`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(frames, "%05d.png"), "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", mp4]);
    console.log("video", mp4, n, "frames");
  } else {
    for (const t of list) {
      await step(t);
      const st = await page.evaluate(() => (window.__state ? window.__state.phase + ":" + window.__state.intro : ""));
      const name = join(out, `intro-${W}x${H}-${t.toFixed(2)}.png`);
      await page.screenshot({ path: name });
      console.log(name, st);
    }
  }
  const errs = await page.evaluate(() => (window.__game ? window.__game.frameErrors : []));
  if (errs.length) console.log("FRAME ERRORS", errs);
} finally {
  await browser.close();
  server.close();
}
