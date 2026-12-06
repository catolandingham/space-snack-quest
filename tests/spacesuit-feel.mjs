/**
 * Temple Run feel test.
 *   SSQ_PORT_OFFSET=7200 node tests/spacesuit-feel.mjs
 *   FEEL_QUICK=1 skips the real-time screenshots.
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
  var duck = false, jump = false, left = false, right = false;
  var a = s.act;
  if (a) {
    if (a.kind === "high") duck = true;
    else if (a.kind === "block") {
      if (Math.abs(s.laneX - a.lane) < 0.7) {
        if (a.lane >= 0) left = true;
        else right = true;
      }
    } else jump = true;
  }
  return { jump: jump, duck: duck, left: left, right: right };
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
    return { jump: window.__rng() < 0.05, duck: window.__rng() < 0.05, left: window.__rng() < 0.01, right: window.__rng() < 0.01 };
  }`;
}

const src = readFileSync(join(root, "src/modules/spacesuit-feel.js"), "utf8");
const pageSrc = readFileSync(join(root, "side-games/spacesuit-parkour-feel.html"), "utf8");
const oldPage = readFileSync(join(root, "side-games/spacesuit-parkour.html"), "utf8");
check("the feel page is its own page", pageSrc.includes("startSpacesuitFeel") && pageSrc.includes("Spacesuit Parkour Feel"));
check("the older parkour page is unchanged in what it starts", oldPage.includes("startSpacesuitParkour") && !oldPage.includes("startSpacesuitFeel"));
check("the cards use the approved words", src.includes('"JUMP"') && src.includes('"DUCK"') && src.includes('"GIVE UP"') && src.includes('"PLAY AGAIN"') && src.includes('"NEXT"') && src.includes('"FOREVER"') && src.includes('"Made it out!"') && src.includes('"The octopus got your hat!"'));
check("the exit hatch is the only yellow", src.split('"#ffd43b"').length - 1 === 1 && !src.includes('"#ffcf33"') && src.includes('"#e7f2fb"') && src.includes('"#8fdcff"'));
check("bests are saved on the device", src.includes('"ssq_parkour_best_time"') && src.includes('"ssq_parkour_best_stars"') && src.includes('"ssq_parkour_forever_best_time"') && src.includes('"ssq_parkour_cleared"'));
check("the duct is one world height, not a screen-pixel lift", src.includes("DUCT_BOTTOM") && !src.includes("span * 0.9") && !src.includes("Math.max(78"));

const server = await startServer();
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });

async function open(width, height, extra) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width < 500, hasTouch: width < 500 });
  await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?test=1${extra || ""}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.startSpacesuitFeel);
  return { ctx, page, errors };
}

function bootSource(extra) {
  return `window.__result = null; window.__rng = null;
    window.__boot = (window.__boot || 0) + 1;
    var bootId = window.__boot;
    window.__state = null;
    window.__game = startSpacesuitFeel(document.getElementById("game"), {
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

async function runDrive(page, drive, speed) {
  await boot(page, { drive, speed });
  const bootId = await page.evaluate(() => window.__bootId);
  await page.waitForFunction((id) => window.__state && window.__state.boot === id && (window.__state.phase === "win" || window.__state.phase === "lose"), { timeout: 25000 }, bootId);
  return page.evaluate(() => ({ phase: window.__state.phase, seconds: window.__state.seconds, hits: window.__state.hits, stars: window.__state.stars }));
}

async function click(page, keyX, keyY) {
  const pt = await page.evaluate((x, y) => ({ x: window.__state.targets[x], y: window.__state.targets[y] }), keyX, keyY);
  await page.mouse.click(pt.x, pt.y);
}

{
  const { ctx, page, errors } = await open(1100, 800);
  const clean = await runDrive(page, CAREFUL, 36);
  check("a careful run wins in about half a minute and is not caught", clean.phase === "win" && clean.seconds > 28 && clean.seconds < 48 && clean.hits.length === 0, clean);
  check("no page errors on a clean run", errors.length === 0, errors);
  await page.evaluate(() => { localStorage.removeItem("ssq_parkour_best_time"); localStorage.removeItem("ssq_parkour_best_stars"); });
  const won = await runDrive(page, CAREFUL, 36);
  const before = await page.evaluate(() => ({ stars: window.__state.stars, total: window.__state.starTotal }));
  check("the win collected some stars", won.phase === "win" && before.stars > 0, before);
  await sleep(200);
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await sleep(120);
  const skipped = await page.evaluate(() => window.__result);
  check("Space and Enter leave the win card up", skipped == null, skipped);
  await click(page, "nextX", "nextY");
  await sleep(150);
  const result = await page.evaluate(() => window.__result);
  const saved = await page.evaluate(() => ({
    time: localStorage.getItem("ssq_parkour_best_time"),
    stars: localStorage.getItem("ssq_parkour_best_stars"),
  }));
  check("NEXT reports a win whose points are the stars", result && result.won === true && result.passed === true && result.points === before.stars, result);
  check("the device remembers the best time and the best star count", saved.time != null && Number(saved.stars) === before.stars, saved);

  let wins = 0;
  const carefulPhases = [];
  for (let i = 0; i < 15; i++) {
    const end = await runDrive(page, CAREFUL, 36);
    carefulPhases.push(end.phase);
    if (end.phase === "win") wins += 1;
  }
  console.log("careful " + JSON.stringify({ wins, carefulPhases }));
  check("a careful player wins most of 15 runs", wins >= 12, { wins });

  let masherWins = 0;
  const masherPhases = [];
  for (let i = 0; i < 15; i++) {
    const end = await runDrive(page, masherSource(3000 + i * 17), 36);
    masherPhases.push(end.phase);
    if (end.phase === "win") masherWins += 1;
  }
  console.log("masher " + JSON.stringify({ wins: masherWins, masherPhases }));
  check("a masher rarely wins", masherWins <= 3, { masherWins });

  await boot(page, { speed: 1 });
  await sleep(80);
  const giveAt = await page.evaluate(() => window.__state.targets);
  await page.mouse.click(giveAt.giveX, giveAt.giveY);
  await sleep(150);
  const gave = await page.evaluate(() => window.__result);
  check("GIVE UP during the run passes with no points", gave && gave.won === false && gave.passed === true && gave.points === 0, gave);

  const measured = await page.evaluate(() => [240, 420, 700, 1100].map((z) => window.__game.measure(z)));
  const sameHeight = measured.every((r) => Math.abs(r.ductWorld - measured[0].ductWorld) < 0.05);
  const underHelm = measured.every((r) => r.helmY + 6 < r.ductY && r.ductWorld < r.helmWorld * 0.7);
  check("the duct keeps one world height and sits under the helmet", sameHeight && underHelm, measured);

  const inside = await open(375, 812, "&ring=inside");
  await boot(inside.page, { speed: 1 });
  const insideM = await inside.page.evaluate(() => [280, 700].map((z) => window.__game.measure(z)));
  check("the inside ring uses the same duct height", insideM.every((r) => r.ring === "inside" && Math.abs(r.ductWorld - measured[0].ductWorld) < 0.05 && r.helmY < r.ductY), insideM);
  await inside.ctx.close();

  await boot(page, { drive: CAREFUL, speed: 30 });
  await page.waitForFunction(() => window.__state && window.__state.phase === "win", { timeout: 20000 });
  await sleep(120);
  const offer = await page.evaluate(() => window.__state.targets);
  check("the win card shows FOREVER above PLAY AGAIN", offer.foreverY > 30 && offer.foreverY + 20 < offer.againY, offer);
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await sleep(80);
  const heldCard = await page.evaluate(() => window.__result);
  check("Space and Enter leave the win card up", heldCard == null, heldCard);
  await click(page, "foreverX", "foreverY");
  await page.waitForFunction(() => window.__state && window.__state.forever && window.__state.phase === "play", { timeout: 8000 });
  const began = await page.evaluate(() => ({ bar: window.__state.bar, speed: window.__state.speed }));
  check("FOREVER has no exit bar and starts slow", began.bar === false && began.speed < 210, began);
  await page.waitForFunction(() => window.__state && (window.__state.seconds > 24 || window.__state.phase !== "play"), { timeout: 20000 });
  const lasted = await page.evaluate(() => ({ phase: window.__state.phase, seconds: window.__state.seconds, speed: window.__state.speed }));
  console.log("forever careful " + JSON.stringify(lasted));
  check("a careful FOREVER run keeps going while speed rises", lasted.phase === "play" && lasted.seconds > 22 && lasted.speed > began.speed + 50, lasted);
  const fair = await page.evaluate(() => { window.__game.place(5000, true); return window.__game.ahead(); });
  check("FOREVER obstacles stay visible long enough to react", fair.minGap >= fair.need && fair.minGap / fair.speed >= 1.2, fair);
  await page.evaluate(() => window.__game.place(0, false));
  await sleep(80);
  const giveF = await page.evaluate(() => window.__state.targets);
  await page.mouse.click(giveF.giveX, giveF.giveY);
  await sleep(150);
  const gaveF = await page.evaluate(() => window.__result);
  check("GIVE UP in FOREVER passes with no points", gaveF && gaveF.won === false && gaveF.passed === true && gaveF.points === 0, gaveF);

  const mashTimes = [];
  for (let i = 0; i < 6; i++) {
    const drive = `function (s) {
      if (s.phase !== "play") return {};
      if (s.forever) {
        if (!window.__rng) {
          var seed = ${(8000 + i * 19) >>> 0};
          window.__rng = function () {
            seed |= 0; seed = seed + 0x6D2B79F5 | 0;
            var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
          };
        }
        return { jump: window.__rng() < 0.05, duck: window.__rng() < 0.05, left: window.__rng() < 0.02, right: window.__rng() < 0.02 };
      }
      var duck = false, jump = false, left = false, right = false;
      var a = s.act;
      if (a) {
        if (a.kind === "high") duck = true;
        else if (a.kind === "block") {
          if (Math.abs(s.laneX - a.lane) < 0.7) { if (a.lane >= 0) left = true; else right = true; }
        } else jump = true;
      }
      return { jump: jump, duck: duck, left: left, right: right };
    }`;
    await boot(page, { drive, speed: 24 });
    await page.waitForFunction(() => window.__state && window.__state.phase === "win", { timeout: 20000 });
    await sleep(80);
    await click(page, "foreverX", "foreverY");
    await page.waitForFunction(() => window.__state && window.__state.phase === "forever", { timeout: 25000 });
    mashTimes.push(await page.evaluate(() => window.__state.seconds));
  }
  const mashAvg = mashTimes.reduce((a, b) => a + b, 0) / mashTimes.length;
  console.log("forever masher " + JSON.stringify({ mashTimes, mashAvg, careful: lasted.seconds }));
  check("a masher's FOREVER is shorter than a careful run", mashAvg + 6 < lasted.seconds, { mashAvg, mashTimes, careful: lasted.seconds });

  await ctx.close();
}

if (!quick) {
  const phone = await open(375, 812);
  await boot(phone.page, { speed: 1 });
  await sleep(420);
  const el = await phone.page.$("#game");
  await el.screenshot({ path: join(shots, "feel-phone-start.png") });
  const seen = { chase: false, star: false, jump: false, gap: false, duck: false, stand: false };
  const near = { low: false, high: false, gap: false, block: false, crate: false };
  const end = Date.now() + 90000;
  let ducked = false;
  while (Date.now() < end) {
    const s = await phone.page.evaluate(() => window.__state);
    if (!s || s.phase === "win" || s.phase === "lose") break;
    if (!seen.chase && s.seconds > 1.05 && s.chase < 120) {
      await el.screenshot({ path: join(shots, "feel-phone-chase.png") });
      seen.chase = true;
      await phone.page.keyboard.down("ArrowDown");
      await sleep(140);
      await el.screenshot({ path: join(shots, "feel-phone-duck.png") });
      const held = await phone.page.evaluate(() => window.__state.ducking);
      seen.duck = !!held;
      await phone.page.keyboard.up("ArrowDown");
      await sleep(60);
      await el.screenshot({ path: join(shots, "feel-phone-stand.png") });
      const up = await phone.page.evaluate(() => window.__state.ducking);
      seen.stand = up === false;
      ducked = true;
    }
    const live = await phone.page.evaluate(() => window.__state);
    if (!live || live.phase === "win" || live.phase === "lose") break;
    const wantDuck = live.act && live.act.kind === "high";
    if (wantDuck) await phone.page.keyboard.down("ArrowDown");
    else await phone.page.keyboard.up("ArrowDown");
    if (live.act && live.act.kind === "block" && Math.abs(live.laneX - live.act.lane) < 0.7) {
      const fresh = await phone.page.evaluate((id) => {
        if (window.__block === id) return false;
        window.__block = id;
        return true;
      }, live.act.id);
      if (fresh) await phone.page.keyboard.press(live.act.lane >= 0 ? "ArrowLeft" : "ArrowRight");
    }
    if (live.act && live.act.kind !== "high" && live.act.kind !== "block") {
      const fresh = await phone.page.evaluate((id) => {
        if (window.__kid === id) return false;
        window.__kid = id;
        return true;
      }, live.act.id);
      if (fresh) await phone.page.keyboard.press("Space");
    }
    if (!seen.star && live.stars >= 1) {
      await el.screenshot({ path: join(shots, "feel-phone-star.png") });
      seen.star = true;
    }
    if (!seen.jump && live.jumping && live.act && (live.act.kind === "low" || live.act.kind === "crate")) {
      await el.screenshot({ path: join(shots, "feel-phone-jump.png") });
      seen.jump = true;
    }
    if (!seen.gap && live.jumping && live.act && live.act.kind === "gap") {
      await el.screenshot({ path: join(shots, "feel-phone-gap.png") });
      seen.gap = true;
    }
    if (live.act && live.act.ahead > 45 && near[live.act.kind] === false) {
      near[live.act.kind] = true;
      await el.screenshot({ path: join(shots, "feel-phone-near-" + live.act.kind + ".png") });
    }
    await sleep(30);
  }
  await phone.page.keyboard.up("ArrowDown");
  const after = await phone.page.evaluate(() => ({ phase: window.__state.phase, hits: window.__state.hits, stars: window.__state.stars }));
  check("a real phone run reaches the door", after.phase === "win", after);
  await el.screenshot({ path: join(shots, "feel-phone-win.png") });
  check("the phone shots caught the chase, the tick, the duck, the jump, and the gap", seen.chase && seen.star && seen.duck && seen.stand && seen.jump && seen.gap && ducked, seen);
  check("each obstacle was shot while it was still ahead", near.low && near.high && near.gap && near.block && near.crate, near);
  check("no page errors on the phone", phone.errors.length === 0, phone.errors);
  await phone.ctx.close();

  const lost = await open(375, 812);
  await boot(lost.page, { drive: "function () { return {}; }", speed: 1 });
  let lunged = false;
  const loseEnd = Date.now() + 20000;
  while (Date.now() < loseEnd) {
    const s = await lost.page.evaluate(() => window.__state);
    if (!s) break;
    if (!lunged && s.hits && s.hits.length >= 1 && s.chase < 80 && s.phase === "play") {
      const elLose = await lost.page.$("#game");
      await elLose.screenshot({ path: join(shots, "feel-phone-lunge.png") });
      lunged = true;
    }
    if (s.phase === "lose") break;
    await sleep(40);
  }
  const loseEl = await lost.page.$("#game");
  await loseEl.screenshot({ path: join(shots, "feel-phone-lose.png") });
  const lostState = await lost.page.evaluate(() => window.__state.phase);
  check("missing the obstacles gets him caught", lostState === "lose" && lunged, { lostState, lunged });
  await sleep(400);
  await click(lost.page, "giveX", "giveY");
  await sleep(150);
  const loseGive = await lost.page.evaluate(() => window.__result);
  check("GIVE UP on the lose card passes with no points", loseGive && loseGive.won === false && loseGive.passed === true && loseGive.points === 0, loseGive);
  await lost.ctx.close();

  const desk = await open(1100, 800);
  await boot(desk.page, { speed: 1 });
  await sleep(1200);
  const deskEl = await desk.page.$("#game");
  await deskEl.screenshot({ path: join(shots, "feel-desktop-run.png") });
  check("no page errors on the desktop", desk.errors.length === 0, desk.errors);
  await desk.ctx.close();
}

if (!quick) {
  async function grab(page, name) {
    const el = await page.$("#game");
    await el.screenshot({ path: join(shots, name) });
  }
  const outside = await open(375, 812);
  await boot(outside.page, { speed: 1 });
  await sleep(500);
  await grab(outside.page, "feel-ring-outside.png");
  await outside.ctx.close();

  const inner = await open(375, 812, "&ring=inside");
  await boot(inner.page, { speed: 1 });
  await sleep(500);
  await grab(inner.page, "feel-ring-inside.png");
  await inner.ctx.close();

  const duct = await open(375, 812);
  await boot(duct.page, { speed: 1 });
  await sleep(250);
  for (const [name, at] of [["feel-duct-far.png", 1080], ["feel-duct-mid.png", 1420], ["feel-duct-near.png", 1640], ["feel-duct-at.png", 1740]]) {
    await duct.page.evaluate((n) => window.__game.place(n, true), at);
    await sleep(140);
    await grab(duct.page, name);
  }
  await duct.page.keyboard.down("ArrowDown");
  await sleep(160);
  await grab(duct.page, "feel-duct-duck.png");
  await duct.page.keyboard.up("ArrowDown");
  await duct.page.evaluate(() => window.__game.place(4000, true));
  await sleep(140);
  await grab(duct.page, "feel-phone-progress.png");
  await duct.ctx.close();

  const ending = await open(375, 812);
  await boot(ending.page, { speed: 1 });
  await sleep(200);
  await ending.page.evaluate(() => window.__game.place(8020, false));
  const marks = { dive: false, slam: false, bonk: false, vent: false };
  const until = Date.now() + 14000;
  while (Date.now() < until) {
    const s = await ending.page.evaluate(() => window.__state);
    if (!s) break;
    if (!marks.dive && s.phase === "ending" && s.ending > 0.4 && s.ending < 0.85) {
      await grab(ending.page, "feel-end-dive.png");
      marks.dive = true;
    }
    if (!marks.slam && s.phase === "ending" && s.ending > 1.42 && s.ending < 1.7) {
      await grab(ending.page, "feel-end-slam.png");
      marks.slam = true;
    }
    if (!marks.bonk && s.phase === "ending" && s.ending > 2.35 && s.ending < 2.9) {
      await grab(ending.page, "feel-end-bonk.png");
      marks.bonk = true;
    }
    if (!marks.vent && s.phase === "ending" && s.ending > 3.85 && s.ending < 4.35) {
      await grab(ending.page, "feel-end-vent.png");
      marks.vent = true;
    }
    if (s.phase === "win") break;
    await sleep(30);
  }
  check("the ending played the dive, the slam, the bonk, and the vent", marks.dive && marks.slam && marks.bonk && marks.vent, marks);
  await ending.ctx.close();

  const late = await open(375, 812);
  await boot(late.page, { drive: CAREFUL, speed: 16 });
  await late.page.waitForFunction(() => window.__state && window.__state.phase === "win", { timeout: 20000 });
  await sleep(200);
  await grab(late.page, "feel-forever-offer.png");
  await click(late.page, "foreverX", "foreverY");
  await sleep(280);
  await grab(late.page, "feel-forever-early.png");
  await late.page.waitForFunction(() => window.__state && window.__state.forever && window.__state.seconds > 30, { timeout: 20000 });
  await grab(late.page, "feel-forever-late.png");
  await late.ctx.close();

  const died = await open(375, 812);
  await boot(died.page, { speed: 10 });
  await sleep(150);
  await died.page.evaluate(() => window.__game.place(8020, false));
  await died.page.waitForFunction(() => window.__state && window.__state.phase === "win", { timeout: 15000 });
  await sleep(200);
  await click(died.page, "foreverX", "foreverY");
  await died.page.waitForFunction(() => window.__state && window.__state.phase === "forever", { timeout: 20000 });
  await sleep(250);
  await grab(died.page, "feel-forever-end.png");
  await died.ctx.close();
}

await browser.close();
server.close();
if (fails.length) {
  console.error(fails.length + " failed");
  process.exit(1);
}
console.log("spacesuit feel ok");
