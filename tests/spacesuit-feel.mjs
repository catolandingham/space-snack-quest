/**
 * Checkpoint for the Temple Run view. It only checks that the page loads,
 * runs, changes lanes, and can be looked at.
 *   SSQ_PORT_OFFSET=6400 node tests/spacesuit-feel.mjs
 */
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root, sleep } from "./game-page.mjs";

const port = 8976 + PORT_OFFSET;
const shots = "/opt/cursor/artifacts";
mkdirSync(shots, { recursive: true });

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

const src = readFileSync(join(root, "src/modules/spacesuit-feel.js"), "utf8");
const pageSrc = readFileSync(join(root, "side-games/spacesuit-parkour-feel.html"), "utf8");
const oldPage = readFileSync(join(root, "side-games/spacesuit-parkour.html"), "utf8");
check("the feel page is its own page", pageSrc.includes("startSpacesuitFeel") && pageSrc.includes("Spacesuit Parkour Feel"));
check("the older parkour page is unchanged in what it starts", oldPage.includes("startSpacesuitParkour") && !oldPage.includes("startSpacesuitFeel"));
check("the buttons stay JUMP and DUCK", src.includes('"JUMP"') && src.includes('"DUCK"') && src.includes('"GIVE UP"'));
check("this checkpoint adds no yellow", !src.includes('"#ffd43b"') && !src.includes('"#ffcf33"') && src.includes('"#e7f2fb"') && src.includes('"#8fdcff"'));

const server = await startServer();
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });

async function open(width, height) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width < 500, hasTouch: width < 500 });
  await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?test=1`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.startSpacesuitFeel);
  return { ctx, page, errors };
}

async function boot(page) {
  await page.evaluate(() => {
    if (window.__game) window.__game.stop();
    window.__game = startSpacesuitFeel(document.getElementById("game"), {
      onTick: function (s) { window.__state = s; },
    });
  });
  await page.waitForFunction(() => window.__state && window.__state.phase === "play", { timeout: 8000 });
}

{
  const { ctx, page, errors } = await open(375, 812);
  await boot(page);
  await sleep(200);
  const el = await page.$("#game");
  await el.screenshot({ path: join(shots, "feel-phone-start.png") });
  const midEnd = Date.now() + 4000;
  let shotMid = false;
  let shotStar = false;
  while (Date.now() < midEnd && (!shotMid || !shotStar)) {
    const s = await page.evaluate(() => window.__state);
    if (!shotMid && s && s.x > 80) {
      await el.screenshot({ path: join(shots, "feel-phone-mid.png") });
      shotMid = true;
    }
    if (!shotStar && s && s.flying > 0) {
      await el.screenshot({ path: join(shots, "feel-phone-star.png") });
      shotStar = true;
    }
    await sleep(40);
  }
  check("the phone run shows the chase and a star flying to the counter", shotMid && shotStar, { shotMid, shotStar });
  await page.keyboard.press("ArrowRight");
  await sleep(250);
  const moved = await page.evaluate(() => window.__state.lane);
  check("an arrow moves him to another lane", moved === 1, moved);
  check("no page errors on the phone", errors.length === 0, errors);
  await ctx.close();

  const desk = await open(1100, 800);
  await boot(desk.page);
  await sleep(500);
  const deskEl = await desk.page.$("#game");
  await deskEl.screenshot({ path: join(shots, "feel-desktop-run.png") });
  const deskState = await desk.page.evaluate(() => window.__state);
  check("the desktop run is moving", deskState && deskState.x > 40, deskState);
  check("no page errors on the desktop", desk.errors.length === 0, desk.errors);
  await desk.ctx.close();
}

await browser.close();
server.close();
if (fails.length) {
  console.error(fails.length + " failed");
  process.exit(1);
}
console.log("spacesuit feel checkpoint ok");
