/**
 * Spacesuit Parkour, two things Brian asked for that no other suite proves on their own:
 * - at the end of the regular course the octopus pulls the vent's grate off, sets it on the deck, then squeezes
 *   in through the hole (in that order, and it is gone before the win card);
 * - a swipe that starts on JUMP or DUCK is that button, never a lane change (a swipe in the open still is one).
 *   SSQ_PORT_OFFSET=7800 node tests/spacesuit-ending-swipes.mjs
 * The page's frames are stepped by the test (1/30 s each).
 */
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root } from "./game-page.mjs";

const port = 8981 + PORT_OFFSET;
const fails = [];
function check(name, ok, info) {
  console.log((ok ? "PASS " : "FAIL ") + name + (ok || info === undefined ? "" : " " + JSON.stringify(info)));
  if (!ok) fails.push(name);
}

const { FEEL_COURSE } = await import("../src/modules/spacesuit-feel.js");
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

// Ducks under bars and ducts, jumps everything low, takes corners and dodges blocks.
const DRIVE = `function (s) {
  if (s.phase !== "play") return {};
  var a = s.act, duck = false, jump = false, left = false, right = false;
  window.__pulse = ((window.__pulse || 0) + 1) % 16;
  if (a) {
    if (a.kind === "turn") { if (window.__pulse === 1 && a.ahead < 130) { if (a.lane < 0) left = true; else right = true; } }
    else if (a.kind === "high" || a.kind === "duct" || a.kind === "swing") duck = true;
    else if (a.kind === "drop" || a.kind === "block") { if (window.__pulse === 1) { if (s.lane < a.lane) right = true; else if (s.lane > a.lane) left = true; } }
    else jump = !(s.perch > 0) || window.__pulse % 4 < 2;
  }
  return { jump: jump, duck: duck, left: left, right: right };
}`;

async function open(width, height) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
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
  return { ctx, page, errors };
}

{
  // The end of the regular course.
  const { ctx, page, errors } = await open(375, 812);
  await page.evaluate((from, drive) => {
    localStorage.clear();
    window.__log = [];
    window.startSpacesuitFeel(document.getElementById("game"), {
      seed: 1, from, drive: (0, eval)("(" + drive + ")"),
      onTick: (s) => { window.__state = s; if (s.grate) window.__log.push({ phase: s.phase, t: s.ending, out: s.grate.out, fold: s.grate.fold, squeeze: s.squeeze }); },
    });
  }, FEEL_COURSE.LENGTH - 1500, DRIVE);
  const end = await page.evaluate(() => {
    for (let i = 0; i < 30 * 90; i++) {
      window.__step(1);
      const s = window.__state;
      if (s && s.phase === "win" && window.__log.length) { window.__step(30); return window.__state.phase; }
      if (s && s.phase === "lose") return "lose";
    }
    return "timeout";
  });
  const log = await page.evaluate(() => window.__log);
  const first = (f) => log.findIndex(f);
  const pulled = first((e) => e.out > 0);
  const off = first((e) => e.out >= 12);
  const folded = first((e) => e.fold >= 1);
  const inStart = first((e) => e.squeeze > 0);
  const gone = first((e) => e.squeeze >= 1);
  const winAt = first((e) => e.phase === "win");
  check("the regular run reaches the door and its end", end === "win", end);
  check("the octopus pulls the grate off the vent, lays it flat on the deck, then squeezes in through the hole, in that order",
    pulled >= 0 && off > pulled && folded > off && inStart > folded && gone > inStart, { pulled, off, folded, inStart, gone });
  check("the octopus is all the way in before the win card shows", gone >= 0 && winAt >= gone, { gone, winAt });
  check("no page errors at the end", errors.length === 0, errors);
  await ctx.close();
}

{
  // Swipes on a phone, in plain open walkway early in a FOREVER run.
  const { ctx, page, errors } = await open(375, 812);
  await page.evaluate(() => {
    localStorage.clear();
    window.startSpacesuitFeel(document.getElementById("game"), { forever: true, seed: 2026, from: 30, onTick: (s) => { window.__state = s; } });
  });
  await page.evaluate(() => { for (let i = 0; i < 300 && !(window.__state && window.__state.phase === "play"); i++) window.__step(1); window.__step(4); });
  const swipe = async (x0, y0, dx, dy) => {
    const before = await page.evaluate(() => ({ lane: window.__state.lane, act: window.__state.act }));
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.evaluate(() => window.__step(1));
    let held = false;
    for (let k = 1; k <= 4; k++) {
      await page.mouse.move(x0 + (dx * k) / 4, y0 + (dy * k) / 4);
      held = (await page.evaluate(() => { window.__step(1); return window.__state.ducking; })) || held;
    }
    await page.mouse.up();
    const after = await page.evaluate(() => {
      let up = 0;
      let duck = false;
      for (let i = 0; i < 12; i++) { window.__step(1); up = Math.max(up, window.__state.height); duck = duck || window.__state.ducking; }
      return { lane: window.__state.lane, up, duck, phase: window.__state.phase };
    });
    await page.evaluate(() => window.__step(30));
    return { before: before.lane, ...after, duck: after.duck || held };
  };
  const t = await page.evaluate(() => window.__state.targets);
  const fromJump = await swipe(t.jumpX, t.jumpY, -170, -40);
  check("a swipe that starts on JUMP is a jump, not a lane change", fromJump.lane === fromJump.before && fromJump.up > 5, fromJump);
  const fromDuck = await swipe(t.duckX, t.duckY, 170, -20);
  check("a swipe that starts on DUCK is a duck, not a lane change", fromDuck.lane === fromDuck.before && fromDuck.duck, fromDuck);
  const open1 = await swipe(187, 470, fromDuck.lane > 0 ? -150 : 150, 0);
  check("the same swipe in the open does change lane (so the two above could fail)", open1.lane !== open1.before && open1.phase === "play", open1);
  check("no page errors while swiping", errors.length === 0, errors);
  await ctx.close();
}

await browser.close();
server.close();
console.log(fails.length ? `${fails.length} FAILED` : "ALL PASSED");
process.exit(fails.length ? 1 : 0);
