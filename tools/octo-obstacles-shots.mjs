/**
 * Pictures of the chasing octopus meeting the obstacles (Brian, Dec 8 2026): hopping a pipe, flattening under a bar,
 * and a mistimed one. A careful bot runs the regular course in a stepped page; each moment of interest is saved.
 *   SSQ_PORT_OFFSET=4000 node tools/octo-obstacles-shots.mjs <outDir> [--size 375x812] [--miss 0.22] [--seed n]
 * Writes jump-N.png, squeeze-N.png, miss-N.png (and with --strip, 8-frame strips of each).
 */
import http from "node:http";
import { existsSync, readFileSync, statSync, mkdirSync, writeFileSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "../tests/chrome-path.mjs";
import { PORT_OFFSET, root } from "../tests/game-page.mjs";

const args = process.argv.slice(2);
const out = args[0] || "/tmp/octo-shots";
const arg = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const [W, H] = arg("--size", "375x812").split("x").map(Number);
const MISS = Number(arg("--miss", "0.22"));
mkdirSync(out, { recursive: true });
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
const port = 9811 + PORT_OFFSET;
await new Promise((r) => server.listen(port, "127.0.0.1", r));
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await page.evaluateOnNewDocument(() => {
  window.__rafQ = [];
  window.requestAnimationFrame = (f) => { window.__rafQ.push(f); return 1; };
  window.cancelAnimationFrame = () => {};
  window.__now = 1000;
  window.__step = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; const q = window.__rafQ; window.__rafQ = []; q.forEach((f) => f(window.__now)); } };
});
await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?test=1`);
await page.waitForFunction(() => window.startSpacesuitFeel);
const boot = () => page.evaluate((drive, miss) => {
  localStorage.clear();
  if (window.__game) window.__game.stop();
  window.__rafQ = [];
  window.__state = null;
  window.__game = startSpacesuitFeel(document.getElementById("game"), { look: true, octoMiss: miss, drive: (0, eval)("(" + drive + ")"), onTick: (s) => { window.__state = s; } });
}, CAREFUL, MISS);
// Pass 1: the whole run's octopus numbers, frame by frame (the page is stepped, so a second pass plays the same way).
await boot();
const log = await page.evaluate(() => {
  const o = [];
  for (let f = 0; f < 30 * 75; f++) {
    window.__step(1);
    const s = window.__state;
    if (!s) { o.push(null); continue; }
    o.push({ p: s.phase, lift: s.octoLift, wide: s.octoWide, side: s.octoSide, hit: s.octoHit });
    if (s.phase !== "play") break;
  }
  return o;
});
const peaks = (key, min) => {
  const r = [];
  for (let i = 1; i < log.length - 1; i++) {
    const v = (x) => (x ? x[key] : 0);
    if (v(log[i]) > min && v(log[i]) >= v(log[i - 1]) && v(log[i]) > v(log[i + 1])) r.push(i);
  }
  return r;
};
const jumps = peaks("lift", 20);
const squeezes = peaks("wide", 1.2);
const misses = [];
for (let i = 1; i < log.length; i++) if (log[i] && log[i].hit && !(log[i - 1] && log[i - 1].hit)) misses.push(i);
console.log(JSON.stringify({ frames: log.length, jumps, squeezes, misses }));
const want = [];
const pick = (name, list, offs, n) => list.slice(0, n).forEach((f, k) => offs.forEach((o, j) => want.push({ file: `${name}-${k + 1}-${j + 1}.png`, f: f + o })));
pick("jump", jumps, [-9, -5, 0, 5, 9, 14], 2);
pick("squeeze", squeezes, [-6, 0, 6], 2);
pick("miss", misses, [-4, -1, 2, 5, 9, 14], 2);
want.sort((a, b) => a.f - b.f);
await boot();
let cur = 0;
for (const w of want) {
  await page.evaluate((n) => window.__step(n), w.f - cur);
  cur = w.f;
  await page.screenshot({ path: join(out, w.file) });
}
await browser.close();
server.close();
