/**
 * The flat feel test. A clean run is about 30 seconds.
 *   SSQ_PORT_OFFSET=5600 node tests/spacesuit-feel.mjs
 *   FEEL_QUICK=1 skips the real-time phone play.
 */
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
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
  if (s.phase === "ready") return { go: true };
  var late = window.__late || 0;
  var duck = s.slope < -0.1;
  var jump = false;
  if (!s.act) window.__actId = "";
  else {
    if (window.__actId !== s.act.id) { window.__actAt = s.playTime; window.__actId = s.act.id; }
    if (s.playTime - window.__actAt >= late) {
      if (s.act.kind === "high") duck = true;
      else jump = true;
    }
  }
  if (s.slope > 0.14 && !(s.act && s.act.kind === "high")) duck = false;
  return { jump: jump, duck: duck };
}`;

function masherSource(seed) {
  return `function (s) {
    if (s.phase === "ready") return { go: true };
    if (!window.__rng) {
      var seed = ${seed >>> 0};
      window.__rng = function () {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    return { jump: window.__rng() < 0.08, duck: window.__rng() < 0.08 };
  }`;
}

const src = readFileSync(join(root, "src/modules/spacesuit-feel.js"), "utf8");
const pageSrc = readFileSync(join(root, "side-games/spacesuit-parkour-feel.html"), "utf8");
const oldPage = readFileSync(join(root, "side-games/spacesuit-parkour.html"), "utf8");
check("the feel page is its own page", pageSrc.includes("startSpacesuitFeel") && pageSrc.includes("Spacesuit Parkour Feel"));
check("the older parkour page is unchanged in what it starts", oldPage.includes("startSpacesuitParkour") && !oldPage.includes("startSpacesuitFeel"));
check("the buttons are JUMP and DUCK, and the cards use the approved words plus PLAY AGAIN", src.includes('"JUMP"') && src.includes('"DUCK"') && src.includes('"Made it out!"') && src.includes('"The octopus got your hat!"') && src.includes('"NEXT"') && src.includes('"PLAY AGAIN"'));
check("the exit door is the only yellow", src.includes('"#ffd43b"') && !src.includes('"#ffcf33"') && src.includes('"#e7f2fb"'));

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

function bootSource(extra) {
  return `window.__result = null; window.__late = ${extra.late || 0}; window.__rng = null; window.__actId = "";
    window.__game = startSpacesuitFeel(document.getElementById("game"), {
      speed: ${extra.speed || 1},
      ${extra.drive ? "drive: (" + extra.drive + ")," : ""}
      onTick: function (s) { window.__state = s; },
      onEnd: function (r) { window.__result = r; }
    });`;
}

async function boot(page, extra) {
  await page.evaluate((code) => { if (window.__game) window.__game.stop(); (0, eval)(code); }, bootSource(extra));
  await page.waitForFunction(() => window.__state && window.__state.phase, { timeout: 8000 });
}

async function runDrive(page, drive, speed, late) {
  await boot(page, { drive, speed, late });
  await sleep(150);
  await page.waitForFunction(() => window.__result || (window.__state && (window.__state.phase === "win" || window.__state.phase === "lose")), { timeout: 20000 });
  return page.evaluate(() => ({ phase: window.__state.phase, seconds: window.__state.seconds, hits: window.__state.hits }));
}

async function tally(page, label, make) {
  let wins = 0;
  const phases = [];
  for (let i = 0; i < 15; i++) {
    const spec = make(i);
    const end = await runDrive(page, spec.drive, 40, spec.late || 0);
    phases.push(end.phase + ":" + (end.hits || []).length);
    if (end.phase === "win") wins += 1;
  }
  const out = { wins, phases };
  console.log(label + " " + JSON.stringify(out));
  return out;
}

{
  const { ctx, page, errors } = await open(1100, 800);
  const clean = await runDrive(page, CAREFUL, 40, 0);
  check("a clean run is about 30 seconds and hits nothing", clean.phase === "win" && clean.seconds > 22 && clean.seconds < 40 && clean.hits.length === 0, clean);
  check("no page errors on a clean run", errors.length === 0, errors);
  const careful = await tally(page, "careful", (i) => ({ drive: CAREFUL, late: (i % 4) * 0.04 }));
  const masher = await tally(page, "masher", (i) => ({ drive: masherSource(2000 + i * 13) }));
  check("a careful player wins most of 15 runs", careful.wins >= 12, careful);
  check("a masher rarely wins", masher.wins <= 3, masher);
  await ctx.close();
}

if (!quick) {
  const { ctx, page, errors } = await open(375, 812);
  await boot(page, { speed: 1 });
  await sleep(300);
  const el = await page.$("#game");
  await el.screenshot({ path: join(shots, "feel-phone-start.png") });
  await page.keyboard.press("Space");
  let shotJump = false;
  let shotDuck = false;
  let shotVault = false;
  let shotChase = false;
  const end = Date.now() + 50000;
  while (Date.now() < end) {
    const s = await page.evaluate(() => window.__state);
    if (!s || s.phase === "win" || s.phase === "lose") break;
    const wantDuck = s.slope < -0.1 || (s.act && s.act.kind === "high");
    if (wantDuck) await page.keyboard.down("ArrowDown");
    else await page.keyboard.up("ArrowDown");
    if (s.act && s.act.kind !== "high") {
      const fresh = await page.evaluate((id) => {
        if (window.__kid === id) return false;
        window.__kid = id;
        return true;
      }, s.act.id);
      if (fresh) await page.keyboard.press("Space");
    }
    if (!shotChase && s.x > 40 && s.x < 500) {
      await el.screenshot({ path: join(shots, "feel-phone-chase.png") });
      shotChase = true;
    }
    if (!shotJump && s.jumping) {
      await el.screenshot({ path: join(shots, "feel-phone-jump.png") });
      shotJump = true;
    }
    if (!shotDuck && s.ducking && s.act && s.act.kind === "high") {
      await el.screenshot({ path: join(shots, "feel-phone-duck.png") });
      shotDuck = true;
    }
    if (!shotVault && s.jumping && s.act && s.act.kind === "vault") {
      await el.screenshot({ path: join(shots, "feel-phone-vault.png") });
      shotVault = true;
    }
    await sleep(30);
  }
  await page.keyboard.up("ArrowDown");
  const after = await page.evaluate(() => ({ phase: window.__state.phase, seconds: window.__state.seconds, hits: window.__state.hits }));
  check("a real phone key run reaches the door", after.phase === "win", after);
  await el.screenshot({ path: join(shots, "feel-phone-win.png") });
  check("no page errors on the phone", errors.length === 0, errors);
  await ctx.close();

  const desk = await open(1100, 800);
  await boot(desk.page, { speed: 1 });
  await sleep(200);
  await desk.page.keyboard.press("Space");
  await sleep(400);
  const deskEl = await desk.page.$("#game");
  await deskEl.screenshot({ path: join(shots, "feel-desktop-run.png") });
  await desk.page.keyboard.press("Space");
  await sleep(200);
  await deskEl.screenshot({ path: join(shots, "feel-desktop-jump.png") });
  await desk.ctx.close();
}

await browser.close();
server.close();
if (fails.length) {
  console.error(fails.length + " failed");
  process.exit(1);
}
console.log("spacesuit feel ok");
