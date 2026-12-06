/**
 * Spiral timing feel test.
 *   SSQ_PORT_OFFSET=7800 node tests/spacesuit-feel.mjs
 *   FEEL_QUICK=1 skips the phone screenshots.
 */
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root, sleep } from "./game-page.mjs";

const port = 8976 + PORT_OFFSET;
const shots = "/opt/cursor/artifacts";
mkdirSync(shots, { recursive: true });
const quick = process.env.FEEL_QUICK === "1";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
};

const fails = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail === undefined || ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(label);
};

function startServer() {
  const server = http.createServer((req, res) => {
    let pathname = "/";
    try { pathname = decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname); } catch { res.writeHead(400); res.end(); return; }
    const file = normalize(join(root, pathname));
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    const ext = file.slice(file.lastIndexOf("."));
    res.writeHead(200, { "content-type": TYPES[ext] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

const CAREFUL = `function (s) {
  if (s.phase !== "play") return {};
  var a = s.act;
  if (!a) return { jump: false, duck: false };
  if (a.kind === "high") return { jump: false, duck: a.ahead > -0.2 };
  var aim = s.speed * 0.21 + 0.02;
  var go = a.ahead < aim + 0.05 && a.ahead > aim - 0.1;
  return { jump: go, duck: false };
}`;

function masherSource(seed) {
  return `function (s) {
    if (s.phase !== "play") return {};
    if (!window.__rng) {
      var seed = ${seed >>> 0};
      window.__rng = function () {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    return { jump: window.__rng() < 0.04, duck: window.__rng() < 0.04 };
  }`;
}

const src = readFileSync(join(root, "src/modules/spacesuit-twist.js"), "utf8");
const pageSrc = readFileSync(join(root, "side-games/spacesuit-parkour-feel.html"), "utf8");
check("the feel page starts the spiral", pageSrc.includes("startSpacesuitTwist") && pageSrc.includes("still=1"));
check("the buttons use the approved words", src.includes('"JUMP"') && src.includes('"DUCK"') && src.includes('"GIVE UP"') && src.includes('"PLAY AGAIN"') && src.includes('"The octopus got your hat!"'));
check("the go-here yellow is not used on the rods", !src.includes('"#ffd43b"') && src.includes('"#8fdcff"') && src.includes('"#ffcf33"'));
check("a rod stays visible at least 1.2 seconds", src.includes("VISIBLE = 2.7") && src.includes("2.05"));

const server = await startServer();
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });

async function open(width, height, query) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width < 500, hasTouch: width < 500 });
  await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?test=1${query || ""}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.startSpacesuitTwist);
  return { ctx, page, errors };
}

function bootSource(extra) {
  return `window.__result = null; window.__rng = null;
    window.__boot = (window.__boot || 0) + 1;
    var bootId = window.__boot;
    window.__state = null;
    window.__game = startSpacesuitTwist(document.getElementById("game"), {
      speed: ${extra.speed || 1},
      ${extra.drive ? "drive: (" + extra.drive + ")," : ""}
      onTick: function (s) { s.boot = bootId; window.__state = s; },
      onEnd: function (r) { window.__result = r; }
    });
    window.__bootId = bootId;`;
}

async function boot(page, extra) {
  await page.evaluate((code) => { if (window.__game) window.__game.stop(); (0, eval)(code); }, bootSource(extra || {}));
  await page.waitForFunction(() => window.__state && window.__state.boot === window.__bootId && window.__state.phase, { timeout: 8000 });
}

async function click(page, keyX, keyY) {
  const pt = await page.evaluate((x, y) => ({ x: window.__state.targets[x], y: window.__state.targets[y] }), keyX, keyY);
  await page.mouse.click(pt.x, pt.y);
}

{
  const { ctx, page, errors } = await open(375, 812);
  await boot(page, { drive: CAREFUL, speed: 20 });
  await page.waitForFunction(() => window.__state && window.__state.seconds > 8, { timeout: 15000 });
  const early = await page.evaluate(() => ({ phase: window.__state.phase, speed: window.__state.speed, warn: window.__state.warn, hits: window.__state.hits }));
  check("a careful player is still up after 8 seconds", early.phase === "play" && early.hits === 0, early);
  check("every rod gives at least 1.2 seconds of warning", early.warn >= 1.2, early);
  await page.waitForFunction(() => window.__state && (window.__state.seconds > 28 || window.__state.phase !== "play"), { timeout: 20000 });
  const later = await page.evaluate(() => ({ phase: window.__state.phase, seconds: window.__state.seconds, speed: window.__state.speed, warn: window.__state.warn, hits: window.__state.hits, stars: window.__state.stars }));
  console.log("careful " + JSON.stringify(later));
  check("a careful player lasts while the rods speed up", later.phase === "play" && later.seconds > 26 && later.speed > early.speed + 0.4 && later.warn >= 1.2 && later.hits === 0 && later.stars > 0, later);
  check("no page errors on a careful run", errors.length === 0, errors);

  const times = [];
  for (let i = 0; i < 8; i++) {
    await boot(page, { drive: masherSource(4100 + i * 13), speed: 16 });
    await page.waitForFunction(() => window.__state && window.__state.phase === "lose", { timeout: 20000 });
    times.push(await page.evaluate(() => window.__state.seconds));
  }
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  console.log("masher " + JSON.stringify({ times, avg, careful: later.seconds }));
  check("a masher is caught much sooner", avg + 8 < later.seconds, { avg, times });

  await boot(page, { speed: 1 });
  await sleep(80);
  await page.keyboard.down("ArrowDown");
  await sleep(80);
  const held = await page.evaluate(() => window.__state.ducking);
  await page.keyboard.up("ArrowDown");
  await sleep(60);
  const up = await page.evaluate(() => window.__state.ducking);
  check("holding DUCK ducks, and letting go stands", held === true && up === false, { held, up });

  const giveAt = await page.evaluate(() => window.__state.targets);
  await page.mouse.click(giveAt.giveX, giveAt.giveY);
  await sleep(120);
  const gave = await page.evaluate(() => window.__result);
  check("GIVE UP passes with no points", gave && gave.won === false && gave.passed === true && gave.points === 0, gave);

  await boot(page, { drive: "function () { return {}; }", speed: 12 });
  await page.waitForFunction(() => window.__state && window.__state.phase === "lose", { timeout: 20000 });
  await sleep(80);
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await sleep(80);
  const skipped = await page.evaluate(() => window.__result);
  check("Space and Enter leave the end card up", skipped == null, skipped);
  await click(page, "againX", "againY");
  await sleep(200);
  const again = await page.evaluate(() => window.__state.phase);
  check("PLAY AGAIN starts another run", again === "play", again);

  await ctx.close();
}

if (!quick) {
  const phone = await open(375, 812);
  await boot(phone.page, { speed: 1 });
  await sleep(500);
  const el = await phone.page.$("#game");
  await el.screenshot({ path: join(shots, "feel-twist-play.png") });
  await phone.page.keyboard.down("ArrowDown");
  await sleep(120);
  await el.screenshot({ path: join(shots, "feel-twist-duck.png") });
  await phone.page.keyboard.up("ArrowDown");
  await phone.page.keyboard.press("Space");
  await sleep(80);
  await el.screenshot({ path: join(shots, "feel-twist-jump.png") });
  const end = Date.now() + 20000;
  let lost = false;
  while (Date.now() < end) {
    const s = await phone.page.evaluate(() => window.__state);
    if (s && s.phase === "lose") { lost = true; break; }
    await sleep(40);
  }
  await el.screenshot({ path: join(shots, "feel-twist-end.png") });
  check("standing still gets him caught", lost);
  const still = await open(375, 812, "&still=1");
  await still.page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?still=1`, { waitUntil: "networkidle0" });
  await sleep(300);
  await (await still.page.$("#game")).screenshot({ path: join(shots, "feel-twist-still.png") });
  await still.ctx.close();
  await phone.ctx.close();
}

await browser.close();
server.close();
if (fails.length) {
  console.error(fails.length + " failed");
  process.exit(1);
}
console.log("spacesuit feel ok");
