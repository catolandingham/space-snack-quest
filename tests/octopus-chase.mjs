/**
 * Octopus Chase v2, in a real browser.
 *   node tests/octopus-chase.mjs
 *
 * START, a jump that clears a blocker, a sticky spill that slows him, the octopus
 * catching him if he stands still, a clean run to the door, NEXT calling onEnd,
 * touch at phone size, and each costume.
 */
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root, sleep } from "./game-page.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const port = 8944 + PORT_OFFSET;
const shots = "/opt/cursor/artifacts";
mkdirSync(shots, { recursive: true });

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".css": "text/css",
  ".json": "application/json",
};

const fails = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail === undefined || ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(label);
};

function startServer() {
  const server = http.createServer((req, res) => {
    let pathname = "/";
    try {
      pathname = decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname);
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }
    const file = normalize(join(root, pathname));
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404);
      res.end();
      return;
    }
    const ext = file.slice(file.lastIndexOf("."));
    res.writeHead(200, { "content-type": TYPES[ext] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

// A careful run: hop blockers straight, step off guests and middle spills, jump a tentacle.
const DRIVE_CLEAN = `function (s) {
  var x = 0, jump = false;
  var blocker = false;
  for (var k = 0; k < s.blocks.length; k++) {
    var by = s.blocks[k];
    if (by > s.y - 10 && by < s.y + 46) blocker = true;
  }
  if (blocker) return { x: 0, y: 1, jump: true };
  if (s.reach) {
    jump = true;
    if (!s.jumpReady) x = s.x < 480 ? 1 : -1;
    return { x: x, y: 1, jump: jump };
  }
  var spillX = 0;
  for (var i = 0; i < s.spills.length; i++) {
    var sp = s.spills[i], dy = sp.y - s.y;
    if (dy < -40 || dy > 220) continue;
    if (Math.abs(s.x - sp.x) < sp.r - 16) spillX = s.x < sp.x ? -1 : 1;
  }
  var threat = null, best = 999;
  for (var g = 0; g < s.guests.length; g++) {
    var p = s.guests[g], dy2 = p.y - s.y;
    if (dy2 < -20 || dy2 > 120) continue;
    var ahead = Math.max(0, dy2) / 110;
    var future = p.x + p.vx * ahead - s.x;
    var ad = Math.abs(future);
    if (ad > 52) continue;
    var score = ad + Math.max(0, dy2) * 0.05;
    if (score < best) { best = score; threat = future; }
  }
  if (threat != null) {
    var away = threat >= 0 ? -1 : 1;
    if (Math.abs(threat) < 28) return { x: away, y: 0.3, jump: false };
    x = away * (Math.abs(threat) < 44 ? 0.85 : 0.4);
  } else if (spillX) x = spillX;
  else if (s.doorY - s.y < 240) x = s.x < 450 ? 0.65 : s.x > 510 ? -0.65 : 0;
  else if (s.x < 400) x = 0.4;
  else if (s.x > 560) x = -0.4;
  return { x: x, y: 1, jump: false };
}`;

async function shot(page, name) {
  const file = join(shots, name + ".png");
  const el = await page.$("#game");
  await el.screenshot({ path: file });
  return file;
}

async function clickCard(page) {
  const pt = await page.evaluate(() => {
    const s = window.__state;
    const c = document.getElementById("game").getBoundingClientRect();
    return { x: c.left + s.targets.cardX, y: c.top + s.targets.cardY };
  });
  await page.mouse.click(pt.x, pt.y);
}

async function boot(page, source) {
  await page.evaluate((code) => {
    window.__state = null;
    (0, eval)(code);
  }, source);
  await page.waitForFunction(() => window.__state && window.__state.phase, { timeout: 8000 });
}

const server = await startServer();
const puppeteer = (await import("puppeteer-core")).default;
const chrome = chromePath();
if (!existsSync(chrome)) {
  console.error("Chrome was not found at " + chrome);
  process.exit(1);
}
const browser = await puppeteer.launch({ executablePath: chrome, headless: "new", args: ["--no-sandbox", "--disable-gpu"] });

async function open(viewport) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  const missed = [];
  page.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
  page.on("response", (res) => {
    if (res.status() >= 400) missed.push(res.status() + " " + res.url());
  });
  await page.setViewport({ width: viewport.width, height: viewport.height, deviceScaleFactor: viewport.dpr || 1, isMobile: !!viewport.touch, hasTouch: !!viewport.touch });
  await page.goto(`http://127.0.0.1:${port}/side-games/octopus-chase.html?test=1`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.startOctopusChase, { timeout: 8000 });
  return { ctx, page, errors, missed };
}

// Words the cards must keep, from the module itself.
const src = readFileSync(join(root, "src/modules/octopus-chase.js"), "utf8");
check("the card words are the current ones", src.includes('"OCTOPUS CHASE"') && src.includes('"Run for the door. JUMP over stuff."') && src.includes('"Made it out!"') && src.includes('"The octopus got your hat!"') && src.includes('"START"') && src.includes('"NEXT"'));
check("the robot guest is not given another name", !/pizza bot/i.test(src) && src.includes('"robot"'));
check("spills slow him by the tuning number, and gum is not in this game", src.includes("spillSlow: 0.5") && !/gum/i.test(src));
check("a bump does not flash or wobble him", !src.includes("Math.floor(clock * 12)") && !/rotate\(wob\)/.test(src));

{
  const { ctx, page, errors, missed } = await open({ width: 1100, height: 800 });
  await boot(page, `window.__game = startOctopusChase(document.getElementById("game"), {
    outfit: { jacket: true, horns: true, beard: true },
    onEnd: function (r) { window.__result = r; },
    onTick: function (s) { window.__state = s; }
  });`);
  await sleep(650);
  check("the title card says OCTOPUS CHASE", await page.evaluate(() => window.__state.card === "OCTOPUS CHASE" && window.__state.phase === "title"));
  await shot(page, "octopus-title");
  await clickCard(page);
  await page.waitForFunction(() => window.__state.phase === "play", { timeout: 4000 });
  await page.waitForFunction(() => window.__state.artReady, { timeout: 8000 });
  await sleep(250);
  const play = await page.evaluate(() => window.__state);
  check("START begins the chase", play.phase === "play");
  check("grown-ups are taller than Squatch", play.artReady && Object.values(play.guestH).every((h) => h > play.squatchH + 2), { squatch: play.squatchH, guests: play.guestH });
  const colors = await page.evaluate(() => {
    const c = document.getElementById("game");
    const g = c.getContext("2d");
    const px = (lx, ly) => {
      const x = Math.floor((lx / 960) * c.width);
      const y = Math.floor((ly / 640) * c.height);
      const d = g.getImageData(x, y, 1, 1).data;
      return { r: d[0], g: d[1], b: d[2] };
    };
    return { door: px(614, 26), jump: px(845, 490) };
  });
  const yellow = (p) => p.r > 200 && p.g > 160 && p.b < 120;
  check("the door icon is yellow and the jump button is not", yellow(colors.door) && !yellow(colors.jump), colors);
  await shot(page, "octopus-play");
  check("no page errors on start", errors.length === 0, errors);
  check("art files loaded", missed.filter((u) => !u.includes("favicon")).length === 0, missed);
  await ctx.close();
}

{
  const { ctx, page, errors } = await open({ width: 1100, height: 800 });
  await boot(page, `window.__jump = { landed: false };
    var was = false;
    window.__game = startOctopusChase(document.getElementById("game"), {
      onTick: function (s) {
        window.__state = s;
        if (s.jumping && !was) window.__jump.from = s.y;
        if (was && !s.jumping && !window.__jump.landed) {
          window.__jump.landed = true;
          window.__jump.landY = s.y;
          window.__jump.tripped = s.stunned;
          var first = Math.min.apply(null, s.blocks);
          window.__jump.first = first;
          window.__jump.cleared = s.y > first + 64 && !s.stunned;
        }
        was = s.jumping;
      },
      drive: function (s) {
        var first = Math.min.apply(null, s.blocks);
        if (s.y > first + 80) return { x: 0, y: 0, jump: false };
        var blocker = false;
        for (var k = 0; k < s.blocks.length; k++) {
          var by = s.blocks[k];
          if (by > s.y - 10 && by < s.y + 46) blocker = true;
        }
        if (blocker) return { x: 0, y: 1, jump: true };
        var x = 0, threat = null, best = 999;
        for (var g = 0; g < s.guests.length; g++) {
          var p = s.guests[g], dy2 = p.y - s.y;
          if (dy2 < -20 || dy2 > 120) continue;
          var future = p.x + p.vx * Math.max(0, dy2) / 110 - s.x;
          var ad = Math.abs(future);
          if (ad > 52) continue;
          var score = ad + Math.max(0, dy2) * 0.05;
          if (score < best) { best = score; threat = future; }
        }
        if (threat != null) {
          var away = threat >= 0 ? -1 : 1;
          if (Math.abs(threat) < 28) return { x: away, y: 0.3, jump: false };
          x = away * (Math.abs(threat) < 44 ? 0.85 : 0.4);
        }
        return { x: x, y: 1, jump: false };
      }
    });`);
  await sleep(600);
  await clickCard(page);
  const jumped = await page.waitForFunction(() => window.__jump && window.__jump.landed, { timeout: 8000 }).then(() => true).catch(() => false);
  const info = await page.evaluate(() => window.__jump);
  check("a jump clears the first blocker row", jumped && info && info.cleared, info);
  check("no page errors on the jump", errors.length === 0, errors);
  await ctx.close();
}

{
  const { ctx, page } = await open({ width: 1100, height: 800 });
  await boot(page, `window.__game = startOctopusChase(document.getElementById("game"), {
    onTick: function (s) { window.__state = s; }
  });`);
  await page.waitForFunction(() => window.__state.spills && window.__state.spills.length, { timeout: 4000 });
  const spill = await page.evaluate(() => window.__state.spills.find((s) => Math.abs(s.x - 480) < 30));
  await page.evaluate(() => window.__game.stop());

  async function sample(place, jump) {
    await boot(page, `window.__game = startOctopusChase(document.getElementById("game"), {
      place: ${JSON.stringify(place)},
      onTick: function (s) { window.__state = s; },
      drive: function () { return { x: 0, y: 1, jump: ${jump ? "true" : "false"} }; }
    });`);
    await sleep(600);
    await clickCard(page);
    await page.waitForFunction(() => window.__state.phase === "play", { timeout: 4000 });
    const a = await page.evaluate(() => ({ y: window.__state.y, t: window.__state.playTime }));
    await sleep(240);
    const b = await page.evaluate(() => ({ y: window.__state.y, t: window.__state.playTime, slow: window.__state.slow }));
    await page.evaluate(() => window.__game.stop());
    return { dy: b.y - a.y, dt: b.t - a.t, slow: b.slow, speed: (b.y - a.y) / Math.max(0.05, b.t - a.t) };
  }
  const openRun = await sample({ x: 480, y: 22 });
  const slowRun = await sample({ x: spill.x, y: spill.y });
  const mashRun = await sample({ x: 480, y: 22 }, true);
  check("open floor is about his normal run", openRun.speed > 120 && openRun.speed < 180, openRun);
  check("a sticky spill slows him", slowRun.slow === 0.5 && slowRun.speed < openRun.speed * 0.7, { open: openRun, spill: slowRun });
  check("mashing jump is no faster than running", mashRun.speed <= openRun.speed * 1.05, { open: openRun, mash: mashRun });
  await boot(page, `window.__game = startOctopusChase(document.getElementById("game"), {
    place: ${JSON.stringify({ x: spill.x, y: spill.y })},
    outfit: { jacket: true, horns: true, beard: true },
    onTick: function (s) { window.__state = s; }
  });`);
  await sleep(600);
  await clickCard(page);
  await page.waitForFunction(() => window.__state.phase === "play" && window.__state.artReady, { timeout: 8000 });
  await sleep(200);
  await shot(page, "octopus-spill");
  await ctx.close();
}

{
  const { ctx, page } = await open({ width: 1100, height: 800 });
  await boot(page, `window.__game = startOctopusChase(document.getElementById("game"), {
    onTick: function (s) { window.__state = s; }
  });`);
  const doorY = await page.evaluate(() => window.__state.doorY);
  await page.evaluate(() => window.__game.stop());
  await boot(page, `window.__far = null; window.__near = null;
    window.__game = startOctopusChase(document.getElementById("game"), {
      place: { x: 480, y: 80 },
      onTick: function (s) { window.__far = s.doorScale; window.__state = s; }
    });`);
  await sleep(200);
  const far = await page.evaluate(() => window.__far);
  await page.evaluate(() => window.__game.stop());
  await boot(page, `window.__game = startOctopusChase(document.getElementById("game"), {
    place: { x: 480, y: ${doorY - 70} },
    outfit: { head: "tophat" },
    onTick: function (s) { window.__state = s; }
  });`);
  await sleep(600);
  await clickCard(page);
  await page.waitForFunction(() => window.__state.phase === "play" && window.__state.artReady, { timeout: 8000 });
  await sleep(200);
  const near = await page.evaluate(() => window.__state.doorScale);
  check("the door grows as he gets closer", near > far + 0.4, { far: far, near: near });
  await shot(page, "octopus-door");
  await ctx.close();
}

{
  const { ctx, page, errors } = await open({ width: 1100, height: 800 });
  await boot(page, `window.__result = null;
    window.__game = startOctopusChase(document.getElementById("game"), {
      outfit: { jacket: true, horns: true, beard: true },
      onEnd: function (r) { window.__result = r; },
      onTick: function (s) { window.__state = s; }
    });`);
  await sleep(600);
  await clickCard(page);
  const lost = await page.waitForFunction(() => window.__state.phase === "lose", { timeout: 12000 }).then(() => true).catch(() => false);
  const mid = await page.evaluate(() => ({ phase: window.__state.phase, pieceOff: window.__state.pieceOff, headpiece: window.__state.headpiece, card: window.__state.card }));
  check("standing still, the octopus catches him", lost && mid.card === "The octopus got your hat!", mid);
  check("the grab takes the headpiece he has on", mid.pieceOff === true && mid.headpiece === "horns", mid);
  await shot(page, "octopus-lose");
  await sleep(650);
  await clickCard(page);
  await page.waitForFunction(() => window.__result, { timeout: 4000 });
  const result = await page.evaluate(() => window.__result);
  check("NEXT calls onEnd with a loss", result && result.won === false && typeof result.seconds === "number", result);
  check("no page errors on the loss", errors.length === 0, errors);
  await ctx.close();
}

{
  const { ctx, page } = await open({ width: 1100, height: 800 });
  await boot(page, `window.__result = null;
    window.__phases = [];
    window.__game = startOctopusChase(document.getElementById("game"), {
      onEnd: function (r) { window.__result = r; },
      onTick: function (s) {
        window.__state = s;
        var p = window.__phases;
        if (p[p.length - 1] !== s.phase) p.push(s.phase);
      },
      drive: ${DRIVE_CLEAN}
    });`);
  await sleep(600);
  await clickCard(page);
  const won = await page.waitForFunction(() => window.__state.phase === "win" || window.__state.phase === "lose", { timeout: 90000 }).then(() => true).catch(() => false);
  const end = await page.evaluate(() => ({ phase: window.__state.phase, y: window.__state.y, door: window.__state.doorY, t: window.__state.playTime, card: window.__state.card, phases: window.__phases }));
  check("a clean run reaches the door", won && end.phase === "win" && end.card === "Made it out!", end);
  check("that run takes about a minute", end.phase === "win" && end.t >= 45 && end.t <= 60, end);
  check("he goes into the door before the win card", end.phases && end.phases.indexOf("door") >= 0 && end.phases.indexOf("door") < end.phases.indexOf("win"), end.phases);
  if (end.phase === "win") {
    await sleep(700);
    await page.keyboard.press("Space");
    await page.keyboard.press("Enter");
    await sleep(250);
    const skipped = await page.evaluate(() => window.__result);
    check("Space and Enter do not skip the end card", skipped == null);
    await shot(page, "octopus-win");
    await clickCard(page);
    await page.waitForFunction(() => window.__result, { timeout: 4000 });
    const result = await page.evaluate(() => window.__result);
    check("NEXT on the win card calls onEnd", result && result.won === true && typeof result.seconds === "number", result);
  }
  await ctx.close();
}

{
  const looks = [
    ["plain", {}],
    ["disguise", { jacket: true, horns: true, beard: true }],
    ["glasses", { face: "shades" }],
    ["hat", { head: "tophat" }],
    ["clothes", { head: "tophat", face: "shades", body: "shirt", legs: "boots" }],
  ];
  const { ctx, page, errors } = await open({ width: 1100, height: 800 });
  for (const [name, outfit] of looks) {
    await boot(page, `window.__game = startOctopusChase(document.getElementById("game"), {
      outfit: ${JSON.stringify(outfit)},
      onTick: function (s) { window.__state = s; }
    });`);
    await sleep(600);
    await clickCard(page);
    await page.waitForFunction(() => window.__state.phase === "play", { timeout: 4000 });
    await sleep(200);
    await shot(page, "octopus-outfit-" + name);
  }
  // No hat: the lose still happens, and nothing is pulled off his head.
  await boot(page, `window.__game = startOctopusChase(document.getElementById("game"), {
    outfit: { face: "shades" },
    onTick: function (s) { window.__state = s; }
  });`);
  await sleep(600);
  await clickCard(page);
  await page.waitForFunction(() => window.__state.phase === "lose", { timeout: 12000 });
  const bare = await page.evaluate(() => ({ pieceOff: window.__state.pieceOff, headpiece: window.__state.headpiece, card: window.__state.card }));
  check("with no hat, he is still caught and the lose card stays the same", bare.pieceOff === false && bare.headpiece === "" && bare.card === "The octopus got your hat!", bare);
  check("each outfit draws without a page error", errors.length === 0, errors);
  await ctx.close();
}

async function touchPass(viewport, label) {
  const { ctx, page, errors } = await open(viewport);
  await boot(page, `window.__jumped = false;
    window.__game = startOctopusChase(document.getElementById("game"), {
    outfit: { head: "tophat", face: "shades" },
    onTick: function (s) { window.__state = s; if (s.jumping) window.__jumped = true; }
  });`);
  await sleep(700);
  const targets = await page.evaluate(() => window.__state.targets);
  check(label + " tap targets are at least 44px", targets.jump >= 44 && targets.knob >= 44 && targets.cardW >= 44 && targets.cardH >= 44, targets);
  const box = await (await page.$("#game")).boundingBox();
  await page.touchscreen.tap(box.x + targets.cardX, box.y + targets.cardY);
  const started = await page.waitForFunction(() => window.__state.phase === "play", { timeout: 4000 }).then(() => true).catch(() => false);
  check(label + " START works with touch", started);
  const y0 = await page.evaluate(() => window.__state.y);
  // A short push up. A long one runs him into the first row of guests.
  await page.touchscreen.touchStart(box.x + targets.joyX, box.y + targets.joyY);
  await sleep(60);
  await page.touchscreen.touchMove(box.x + targets.joyX, box.y + targets.joyY - 90);
  await sleep(140);
  const y1 = await page.evaluate(() => window.__state.y);
  await page.touchscreen.touchEnd();
  check(label + " the joystick moves him", y1 > y0 + 8, { y0: y0, y1: y1 });
  await sleep(80);
  await page.touchscreen.tap(box.x + targets.jumpX, box.y + targets.jumpY);
  const jumping = await page.waitForFunction(() => window.__jumped, { timeout: 2000 }).then(() => true).catch(() => false);
  check(label + " JUMP works with touch", jumping);
  check(label + " no page errors", errors.length === 0, errors);
  await ctx.close();
}

await touchPass({ width: 390, height: 844, touch: true, dpr: 2 }, "portrait 390x844");
await touchPass({ width: 844, height: 390, touch: true, dpr: 2 }, "landscape 844x390");

{
  const { ctx, page } = await open({ width: 960, height: 640 });
  await boot(page, `window.__game = startOctopusChase(document.getElementById("game"), {
    place: { x: 480, y: 5600 },
    onTick: function (s) { window.__state = s; }
  });`);
  await sleep(700);
  await clickCard(page);
  await page.waitForFunction(() => window.__state.phase === "play", { timeout: 4000 });
  await sleep(900);
  const door = await page.evaluate(() => {
    const c = document.getElementById("game");
    const g = c.getContext("2d");
    const sx = c.width / 960, sy = c.height / 640;
    let minY = 9999, maxY = -1;
    const x = Math.floor(480 * sx);
    for (let ly = 0; ly < 640; ly += 2) {
      const d = g.getImageData(x, Math.floor(ly * sy), 1, 1).data;
      if (d[0] > 200 && d[1] > 160 && d[2] < 130) {
        if (ly < minY) minY = ly;
        if (ly > maxY) maxY = ly;
      }
    }
    return { minY, span: maxY - minY };
  });
  check("close up, the whole door sits below the bar", door.minY >= 64 && door.span > 120, door);
  await ctx.close();
}

{
  const { ctx, page } = await open({ width: 844, height: 390, touch: true });
  const fit = await page.evaluate(() => {
    const bar = document.getElementById("looks").getBoundingClientRect();
    const stage = document.getElementById("stage").getBoundingClientRect();
    const canvas = document.getElementById("game").getBoundingClientRect();
    const buttons = [...document.querySelectorAll("#looks button")];
    const covered = buttons.some((b) => {
      const r = b.getBoundingClientRect();
      return r.bottom > canvas.top + 2 && r.top < canvas.bottom;
    });
    return { covered, canvasTop: canvas.top, barBottom: bar.bottom, canvasBottom: canvas.bottom, stageBottom: stage.bottom, names: buttons.map((b) => b.textContent) };
  });
  check("the landscape test page fits the canvas under every costume button", !fit.covered && fit.canvasTop >= fit.barBottom - 2 && fit.canvasBottom <= fit.stageBottom + 2 && fit.names.includes("Party clothes"), fit);
  await ctx.close();
}

await browser.close();
server.close();
if (fails.length) {
  console.error("Failed:", fails.join(", "));
  process.exit(1);
}
console.log("octopus-chase checks passed");
