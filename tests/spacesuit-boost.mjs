/**
 * Spacesuit Parkour, the rocket boost (Brian, Dec 7 2026: make it clearly faster, with bigger streaks), on the
 * regular course and in FOREVER:
 * - picking one up really makes the walkway scroll faster on screen: a star comes down the same stretch of screen
 *   at least 1.6 times as fast as just before;
 * - it comes in quickly and eases out (no jump in speed from one frame to the next), and lasts a good while where
 *   there is room;
 * - it is over before every corner's swipe window and before every FOREVER pattern, so neither is met boosted;
 * - two obstacles met boosted are still as far apart in seconds as FOREVER's fair table asks.
 *   SSQ_PORT_OFFSET=7900 node tests/spacesuit-boost.mjs
 * The page's frames are stepped by the test (1/30 s each).
 */
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root } from "./game-page.mjs";

const port = 8991 + PORT_OFFSET;
const fails = [];
function check(name, ok, info) {
  console.log((ok ? "PASS " : "FAIL ") + name + (ok || info === undefined ? "" : " " + JSON.stringify(info)));
  if (!ok) fails.push(name);
}

const { FEEL_COURSE, FEEL_FOREVER } = await import("../src/modules/spacesuit-feel.js");
const feelSrc = readFileSync(new URL("./spacesuit-feel.mjs", import.meta.url), "utf8");
const at = feelSrc.indexOf("const CAREFUL = `");
const CAREFUL = feelSrc.slice(at + 17, feelSrc.indexOf("}`;", at) + 1);

const TYPES = { html: "text/html", js: "text/javascript", mjs: "text/javascript", css: "text/css", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg", json: "application/json", svg: "image/svg+xml" };
const server = http.createServer((req, res) => {
  const file = normalize(join(root, decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(port, "127.0.0.1", r));
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });

const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.setViewport({ width: 375, height: 812, deviceScaleFactor: 1 });
await page.evaluateOnNewDocument(() => {
  window.__rafQ = [];
  window.requestAnimationFrame = (f) => { window.__rafQ.push(f); return 1; };
  window.cancelAnimationFrame = () => {};
  window.__now = 1000;
  window.__step = (n) => {
    for (let i = 0; i < n; i++) {
      window.__now += 1000 / 30;
      const q = window.__rafQ;
      window.__rafQ = [];
      q.forEach((f) => f(window.__now));
    }
  };
});
await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?test=1`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.startSpacesuitFeel);

// One boost: the careful driver, steered into the boost's lane before it. Logs every frame from 1.5 s before it to
// 6 s after.
async function ride(opts, boost, corners, groups) {
  return page.evaluate((opts, boost, careful, corners, groups) => {
    localStorage.clear();
    if (window.__g) window.__g.stop();
    const steer = (0, eval)("(" + careful + ")");
    window.__pulse = 0;
    let state = null;
    window.__g = window.startSpacesuitFeel(document.getElementById("game"), Object.assign({}, opts, {
      look: true,
      drive: (s) => {
        const d = steer(s) || {};
        if (s.x < boost.s && s.x > boost.s - 520 && !d.left && !d.right && window.__pulse === 2) {
          if (s.lane < boost.lane) d.right = true;
          else if (s.lane > boost.lane) d.left = true;
        }
        return d;
      },
      onTick: (s) => { state = s; },
    }));
    const log = [];
    for (let i = 0; i < 30 * 40; i++) {
      window.__step(1);
      const s = state;
      if (!s || s.phase !== "play") { if (s && s.phase !== "play" && s.x > boost.s - 400) break; continue; }
      if (s.x < boost.s - 2.5 * 200) continue;
      const corner = corners.find((c) => c.s > s.x - 1);
      const group = groups.find((g) => g > s.x - 1);
      log.push({ x: s.x, boost: s.boost, act: s.act && s.act.kind, toCorner: corner ? corner.s - s.x : null, win: corner ? corner.win : 0, toGroup: group != null ? group - s.x : null, ahead: s.aheadYs, hits: s.hits.length });
      if (log.length > 30 * 7.5) break;
    }
    return log;
  }, opts, boost, CAREFUL, corners, groups);
}

// How fast things come down the screen in these frames, made the same at every height: a thing's drop in px per
// frame over its height under the horizon squared (on this walkway that is the run speed times a constant), the
// middle value of all the stars and of all the pieces seen (they float at different heights, so are kept apart).
const HORIZON = 812 * 0.3;
function screenSpeed(log, frames) {
  const by = { s: [], p: [] };
  for (const i of frames) {
    if (i < 1) continue;
    const before = new Map((log[i - 1].ahead || []).map((q) => [q.s, q.y]));
    for (const q of log[i].ahead || []) {
      const y0 = before.get(q.s);
      if (y0 == null || q.y < 812 * 0.4 || q.y > 812 * 0.75) continue;
      by[q.s.slice(-1)].push((q.y - y0) / Math.pow(q.y - HORIZON, 2));
    }
  }
  const mid = (a) => (a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : null);
  return { s: mid(by.s), p: mid(by.p), n: by.s.length + by.p.length };
}

function judge(name, log, opts) {
  const on = log.findIndex((e) => e.boost > 0);
  check(`${name}: he picks the boost up`, on >= 0, { frames: log.length });
  if (on < 0) return;
  const peakAt = log.reduce((b, e, i) => (e.boost > log[b].boost ? i : b), on);
  let off = log.findIndex((e, i) => i > on && e.boost === 0);
  if (off < 0) off = log.length;
  const secs = (off - on) / 30;
  const speed = (i) => (log[Math.min(log.length - 1, i + 3)].x - log[Math.max(0, i - 3)].x) / ((Math.min(log.length - 1, i + 3) - Math.max(0, i - 3)) / 30);
  const before = speed(Math.max(3, on - 8));
  const peak = Math.max(...log.slice(on, off).map((e, k) => speed(on + k)));
  check(`${name}: the boost really speeds him up, to about 1.8 times (${(peak / before).toFixed(2)}x)`, peak / before >= 1.7, { before, peak });
  check(`${name}: it comes in quickly (full in under 0.4 s)`, log.slice(on, on + 12).some((e) => e.boost >= 0.99), log.slice(on, on + 12).map((e) => e.boost));
  let jump = 0;
  for (let i = on; i < Math.min(log.length - 1, off + 1); i++) jump = Math.max(jump, Math.abs(log[i + 1].boost - log[i].boost));
  check(`${name}: it eases in and out, never a jump in speed between two frames`, jump < 0.25, { jump });
  if (opts.long) check(`${name}: where there is room it lasts a good while (${secs.toFixed(1)} s)`, secs >= opts.long && secs <= 4.6, { secs });
  const hitsIn = log[Math.min(log.length - 1, off + 20)].hits - log[on].hits;
  check(`${name}: still fair: a careful player clears everything met while boosted`, hitsIn === 0, { hitsIn });
  const atCorner = log.filter((e) => e.boost > 0 && e.toCorner != null && e.toCorner < e.win + 30);
  check(`${name}: it is over before the corner's swipe window`, atCorner.length === 0, atCorner.slice(0, 3).map((e) => e.toCorner));
  const atGroup = log.filter((e) => e.boost > 0 && e.toGroup != null && e.toGroup < 200);
  check(`${name}: it is over before a FOREVER pattern starts`, atGroup.length === 0, atGroup.slice(0, 3).map((e) => e.toGroup));
  // On screen, in straight running (no corner swing): frames before the pickup against frames at full boost.
  const plain = (e) => e.toCorner == null || e.toCorner > e.win + 40;
  const idx = (f) => log.map((e, i) => (f(e, i) && plain(e) && (!log[i - 1] || plain(log[i - 1])) ? i : -1)).filter((i) => i >= 0);
  const pre = screenSpeed(log, idx((e, i) => i < on && e.boost === 0));
  const full = screenSpeed(log, idx((e) => e.boost >= 0.98));
  const ratio = Math.max(pre.s && full.s ? full.s / pre.s : 0, pre.p && full.p ? full.p / pre.p : 0);
  check(`${name}: on screen the walkway really scrolls faster: stars and obstacles come down the screen ${ratio.toFixed(2)} times as fast`, ratio >= 1.6, { pre, full });
  const met = [];
  for (const q of opts.pieces) {
    if (!MOVES.has(q.kind)) continue;
    const i = log.findIndex((e) => e.x >= q.s);
    if (i > 0) met.push({ q, i, boost: Math.max(log[i - 1].boost, log[i].boost) });
  }
  const close = [];
  for (let k = 1; k < met.length; k++) {
    const a = met[k - 1];
    const b = met[k];
    if (a.boost <= 0 && b.boost <= 0) continue;
    const need = FEEL_FOREVER.foreverFairSeconds(a.q.kind, b.q.kind, opts.forever ? FEEL_FOREVER.foreverSecondsAt(a.q.s) : 0);
    if ((b.i - a.i) / 30 < need) close.push({ a: a.q.id, b: b.q.id, secs: (b.i - a.i) / 30, need });
  }
  check(`${name}: two obstacles met boosted are never closer in time than the fair table asks`, close.length === 0, close);
}
const MOVES = new Set(["low", "crate", "gap", "high", "duct", "swing", "drop", "block"]);

const boosts = FEEL_COURSE.PIECES.filter((p) => p.kind === "boost");
check("the regular course still has its three boosts", boosts.length === 3, boosts.map((b) => b.id));
for (const [i, b] of boosts.entries()) {
  const log = await ride({ from: b.s - 700 }, b, FEEL_COURSE.CORNERS, []);
  judge(`regular ${b.id}`, log, { long: i === 1 ? 3.5 : 1.4, pieces: FEEL_COURSE.PIECES });
}

// 24 and 49 had boosts with two obstacles after them that came too close together at boost speed.
for (const seed of [777, 2026, 24, 49]) {
  const fc = FEEL_FOREVER.foreverCourse(seed);
  FEEL_FOREVER.growForever(fc, 40000);
  const fb = fc.pieces.filter((p) => p.kind === "boost");
  check(`FOREVER seed ${seed} has rocket boosts too`, fb.length >= 1, fb.length);
  const groups = fc.pieces.filter((p) => p.group && p.id.endsWith("-0")).map((p) => p.s);
  for (const b of fb.slice(0, 2)) {
    const log = await ride({ forever: true, seed, from: b.s - 700 }, b, fc.corners, groups);
    judge(`FOREVER seed ${seed} ${b.id}`, log, { long: 1.2, pieces: fc.pieces, forever: true });
  }
}

check("no page errors", errors.length === 0, errors);
await ctx.close();
await browser.close();
server.close();
console.log(fails.length ? `${fails.length} FAILED` : "ALL PASSED");
process.exit(fails.length ? 1 : 0);
