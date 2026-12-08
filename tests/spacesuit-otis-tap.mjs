/**
 * Catching Otis by tapping him (Brian, Dec 8 2026: "you have to grab him by tapping him on screen but we need to show
 * his leash become visible or some similar cue"). JUMP no longer catches him; when he is within reach (OTIS_CHASE.catchAt)
 * his leash fades in, and a tap or click on him (or it) grabs him. Out of reach a tap does nothing; the JUMP and DUCK
 * buttons are only buttons.
 *   SSQ_PORT_OFFSET=7600 node tests/spacesuit-otis-tap.mjs
 * The page's frames are stepped by the test (1/30 s each), so every run plays the same way every time.
 */
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root } from "./game-page.mjs";
import { OTIS_BOT } from "./otis-bot.mjs";

const port = 9211 + PORT_OFFSET;
const TYPES = { html: "text/html", js: "text/javascript", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg" };
const fails = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail === undefined || ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(label);
};

const { FEEL_FOREVER: F } = await import("../src/modules/spacesuit-feel.js");
const { OTIS_CHASE } = await import("../src/modules/spacesuit-otis.js");
const feelSrc = readFileSync(join(root, "src/modules/spacesuit-feel.js"), "utf8");

// ---- Source guards (the pictures and the page tests below are the real checks).
{
  const calls = feelSrc.match(/catchOtis\(\);/g) || [];
  check("the only way into the catch is the tap (one caller, in the pointer press)", calls.length === 1 && /otisInReach\(\) && tapsOtis\(p\)\) \{\s*catchOtis\(\);/.test(feelSrc), calls.length);
  check("the leash is the navy of his collar, on a dark outline, and not yellow", /const LEASH = "#22346e"/.test(feelSrc));
  check("the leash adds no words", !/fillText\([^)]*[Ll]eash/.test(feelSrc));
}

const SEEDS = [777];
const gapsOf = (seed) => {
  const c = F.foreverCourse(seed);
  F.growForever(c, 60000);
  return c.pieces.filter((p) => p.kind === "gap");
};
const G3 = gapsOf(SEEDS[0])[2].s;

const server = http.createServer((req, res) => {
  const file = normalize(join(root, decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(port, "127.0.0.1", r));
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
const errors = [];

async function open(width, height, touch) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: !!touch, hasTouch: !!touch });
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
  return { ctx, page };
}

async function boot(page) {
  await page.evaluate((from, seed, drive) => {
    if (window.__game) window.__game.stop();
    localStorage.clear();
    window.__state = null;
    window.__game = startSpacesuitFeel(document.getElementById("game"), {
      forever: true, seed, from, look: true, drive: (0, eval)("(" + drive + ")"),
      onTick: (s) => { window.__state = s; },
      onEnd: (r) => { window.__result = r; },
    });
  }, G3 - 900, SEEDS[0], OTIS_BOT);
}

// Steps frames until cond holds (a function of the state), up to `max` seconds; returns the state or null.
const stepUntil = (page, cond, max) =>
  page.evaluate((cond, frames) => {
    const f = (0, eval)("(" + cond + ")");
    for (let i = 0; i < frames; i++) {
      window.__step(1);
      if (window.__state && f(window.__state)) return window.__state;
    }
    return null;
  }, String(cond), Math.round(max * 30));
const step = (page, n) => page.evaluate((n) => { window.__step(n); const s = window.__state; return { phase: s.phase, stage: s.otis.stage, reach: s.otis.reach, leash: s.otis.leash, lead: s.otis.lead, height: s.height, lane: s.lane, laneX: s.laneX, jumpQueued: s.jumpQueued, card: s.cardTitle, buttons: s.buttons }; }, n);
const now = (page) => step(page, 0);

// Press and release the pointer on the canvas at (x, y), the way a finger or a mouse does, without stepping a frame.
const press = (page, x, y, type = "mouse") =>
  page.evaluate((x, y, type) => {
    const c = document.getElementById("game");
    const r = c.getBoundingClientRect();
    const o = { clientX: r.left + x, clientY: r.top + y, pointerId: 7, pointerType: type, bubbles: true, cancelable: true };
    c.dispatchEvent(new PointerEvent("pointerdown", o));
    c.dispatchEvent(new PointerEvent("pointerup", o));
  }, x, y, type);
const where = (page) => page.evaluate(() => ({ box: window.__state.otis.tapBox, t: window.__state.targets }));

// Gets a run to the chase, then (when asked) to a moment Otis is in reach.
async function toChase(page) {
  await boot(page);
  return stepUntil(page, (s) => s.otis.stage === "chase" && s.phase === "play", 90);
}
const toReach = async (page) => {
  await toChase(page);
  return stepUntil(page, (s) => s.otis.reach && s.otis.lead <= 45, 60);
};
const toFar = (page) => stepUntil(page, (s) => s.otis.stage === "chase" && !s.otis.reach && s.otis.lead >= 110, 30);

check("the catch distance (65) is unchanged, so JUMP and tap use the same reach as before", OTIS_CHASE.catchAt === 65);

{
  const { ctx, page } = await open(1100, 800, false);

  const chase = await toChase(page);
  check("the run gets to the chase", !!chase);
  const first = await now(page);
  check("the leash is hidden at the start of the chase (out of reach)", first.reach === false && first.leash === 0, first);

  const far = await toFar(page);
  check("he runs far ahead (out of reach)", !!far, far && far.otis);
  const before = await now(page);
  const w = await where(page);
  await press(page, w.box.x, w.box.y);
  const after = await step(page, 2);
  check("out of reach, a tap on Otis does nothing: no catch", after.stage === "chase" && after.phase === "play", after);
  check("out of reach, the tap is not a jump, a swipe or a lane change either", !after.jumpQueued && after.lane === before.lane && Math.abs(after.laneX - before.laneX) < 0.2 && after.height === before.height, { before, after });
  check("out of reach, the leash stays hidden", after.reach === false && after.leash === 0, after);

  const first1 = await stepUntil(page, (s) => s.otis.reach, 60);
  const t0 = await now(page);
  check("the leash is only just starting to show the moment he first comes into reach", !!first1 && t0.reach && t0.leash < 0.4, t0);
  const near = await toReach(page);
  check("he comes into reach (a treat pulls him in)", !!near, near && near.otis);
  const t1 = await step(page, 7);
  check("then the leash fades in until it is fully showing", t1.reach && t1.leash > 0.95, t1);

  // JUMP near Otis only jumps.
  await page.keyboard.press("Space");
  const j = await step(page, 2);
  check("JUMP (Space) while he is in reach just jumps: he is not caught", j.stage === "chase" && j.phase === "play" && j.reach && j.height > 0, j);
  // The buttons are only buttons.
  const T = (await where(page)).t;
  await press(page, T.jumpX, T.jumpY);
  await press(page, T.duckX, T.duckY);
  const b = await step(page, 2);
  check("a tap on the JUMP or DUCK button while he is in reach never catches him", b.stage === "chase" && b.phase === "play" && b.reach, b);

  // A tap on Otis in reach (a real mouse click) catches him.
  const w2 = await where(page);
  const pre = await now(page);
  await page.mouse.click(w2.box.x, w2.box.y);
  const c = await step(page, 2);
  check("a click on Otis while the leash shows catches him (the existing catch plays)", c.stage === "catch" && c.phase === "catch", c);
  check("the catching tap is not also a jump, a swipe or a lane change", !c.jumpQueued && c.lane === pre.lane, { pre, c });
  const card = await stepUntil(page, (s) => s.phase === "otis" && s.buttons.length === 2, 8);
  check("the catch ends on the same two buttons as before: Head home and Keep running", !!card && JSON.stringify(card.buttons) === JSON.stringify(["Head home", "Keep running"]), card && card.buttons);
  await ctx.close();
}

{
  // The leash fades out again when he drifts out of reach.
  const { ctx, page } = await open(1100, 800, false);
  await toReach(page);
  await step(page, 8);
  const out = await stepUntil(page, (s) => !s.otis.reach && s.otis.stage === "chase", 6);
  check("he drifts out of reach", !!out, out && out.otis);
  const fading = await step(page, 3);
  const gone = await step(page, 10);
  check("the leash fades out after him (still partly there a moment after, gone shortly)", fading.leash > 0 && fading.leash < 1 && gone.leash === 0, { fading, gone });
  await ctx.close();
}

{
  // The target is forgiving: the edge of it works, well outside it does not.
  const { ctx, page } = await open(1100, 800, false);
  await toReach(page);
  await step(page, 2);
  const w = await where(page);
  check("the target is wider than a finger (at least 44 px each side of him)", w.box.hw >= 44, w.box);
  await press(page, w.box.x + w.box.hw * 0.92, w.box.y - 20);
  const edge = await step(page, 2);
  check("a tap near the edge of his target still catches him", edge.stage === "catch", edge);
  await ctx.close();
}
{
  const { ctx, page } = await open(1100, 800, false);
  await toReach(page);
  await step(page, 2);
  const w = await where(page);
  const x = w.box.x + w.box.hw + 150;
  await press(page, x < 1000 ? x : w.box.x - w.box.hw - 150, w.box.y - 60);
  const miss = await step(page, 2);
  check("in reach, a tap well away from him and his leash does not catch him", miss.stage === "chase" && miss.phase === "play", miss);
  await ctx.close();
}

{
  // The same on a phone, with a finger.
  const { ctx, page } = await open(375, 812, true);
  await toReach(page);
  await step(page, 8);
  const w = await where(page);
  await page.touchscreen.tap(Math.round(w.box.x), Math.round(w.box.y));
  const c = await step(page, 3);
  check("on a phone, a finger tap on Otis while the leash shows catches him", c.stage === "catch" && c.phase === "catch", c);
  await ctx.close();
}
{
  const { ctx, page } = await open(375, 812, true);
  await toChase(page);
  await toFar(page);
  const w = await where(page);
  await page.touchscreen.tap(Math.round(Math.min(Math.max(w.box.x, 5), 370)), Math.round(w.box.y));
  const c = await step(page, 3);
  check("on a phone, a finger tap on Otis out of reach does nothing", c.stage === "chase" && c.phase === "play", c);
  await ctx.close();
}

check("no page errors", errors.length === 0, errors);
await browser.close();
server.close();
console.log(fails.length ? `\n${fails.length} FAILED` : "\nALL PASSED");
process.exit(fails.length ? 1 : 0);
