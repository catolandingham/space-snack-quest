/**
 * Spacesuit Parkour, in a real browser.
 *   node tests/spacesuit-parkour.mjs
 *
 * A clean run is about 50 seconds. A careful player wins. A masher does not.
 * Touch and keys are real events at phone size, not only the drive() sim.
 * Set PARKOUR_QUICK=1 to skip the real-time plays while tuning.
 */
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root, sleep } from "./game-page.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const port = 8988 + PORT_OFFSET;
// pictures go to SSQ_SHOTS, or tests/out (the Cursor machine used /opt/cursor/artifacts)
const shots = process.env.SSQ_SHOTS || join(root, "tests", "out", "spacesuit");
mkdirSync(shots, { recursive: true });
const quick = process.env.PARKOUR_QUICK === "1";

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

const CAREFUL = `function (s) {
  var late = window.__late || 0;
  var duck = s.slope < -0.12;
  var jump = false;
  if (!s.act) window.__actId = "";
  else {
    if (window.__actId !== s.act.id) { window.__actAt = s.playTime; window.__actId = s.act.id; }
    if (s.playTime - window.__actAt >= late) {
      if (s.act.kind === "high") duck = true;
      if (s.act.kind === "low") jump = true;
    }
  }
  if (s.slope > 0.2 && !(s.act && s.act.kind === "high")) duck = false;
  return { jump: jump, duck: duck };
}`;

const MASH_HOLD = `function () { return { jump: true, duck: true }; }`;

const MASH_EARLY = `function (s) {
  if (s.soon) {
    if (s.soon.kind === "high") return { jump: false, duck: true };
    return { jump: true, duck: false };
  }
  return { jump: false, duck: s.slope < -0.4 };
}`;

const IDLE = `function () { return { jump: false, duck: false }; }`;

const MEDIUM = `function (s) {
  var duck = s.slope < -0.05;
  var jump = false;
  if (!s.act) window.__actId = "";
  else {
    if (window.__actId !== s.act.id) { window.__actAt = s.playTime; window.__actId = s.act.id; }
    var n = 0;
    for (var i = 0; i < s.act.id.length; i++) n += s.act.id.charCodeAt(i);
    var late = 0.06 + (n % 3) * 0.03;
    if (s.playTime - window.__actAt >= late) {
      if (s.act.kind === "high") duck = true;
      if (s.act.kind === "low") jump = true;
    }
  }
  if (s.slope > 0.28 && !(s.act && s.act.kind === "high")) duck = false;
  return { jump: jump, duck: duck };
}`;

function masherSource(seed) {
  return `function () {
    if (!window.__rng) {
      var seed = ${seed >>> 0};
      window.__rng = function () {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    var jump = false, duck = false;
    if (window.__rng() < 0.07) jump = true;
    else if (window.__rng() < 0.08) duck = true;
    return { jump: jump, duck: duck };
  }`;
}

async function shot(page, name) {
  const file = join(shots, name + ".png");
  const el = await page.$("#game");
  await el.screenshot({ path: file });
  return file;
}

function bootSource(extra) {
  return `window.__result = null; window.__late = ${extra.late || 0}; window.__actAt = 0; window.__actId = "";
    window.__beats = [];
    window.__rng = null;
    window.__medAt = null;
    window.__game = startSpacesuitParkour(document.getElementById("game"), {
      speed: ${extra.speed || 1},
      skipOpen: ${extra.skipOpen ? "true" : "false"},
      ${extra.drive ? "drive: (" + extra.drive + ")," : ""}
      onEnd: function (r) { window.__result = r; },
      onTick: function (s) {
        window.__state = s;
        if (s.beat && window.__beats[window.__beats.length - 1] !== s.beat) window.__beats.push(s.beat);
      }
    });`;
}

async function boot(page, extra) {
  await page.evaluate((code) => {
    if (window.__game) window.__game.stop();
    (0, eval)(code);
  }, bootSource(extra));
  await page.waitForFunction(() => window.__state && window.__state.phase, { timeout: 8000 });
}

async function tapCard(page) {
  const pt = await page.evaluate(() => {
    const s = window.__state;
    const c = document.getElementById("game").getBoundingClientRect();
    return { x: c.left + s.targets.cardX, y: c.top + s.targets.cardY };
  });
  await page.touchscreen.tap(pt.x, pt.y);
}

async function tapLogical(page, x, y) {
  const pt = await page.evaluate((lx, ly) => {
    const c = document.getElementById("game").getBoundingClientRect();
    return { x: c.left + lx, y: c.top + ly };
  }, x, y);
  await page.touchscreen.tap(pt.x, pt.y);
}

const src = readFileSync(join(root, "src/modules/spacesuit-parkour.js"), "utf8");
const art = readFileSync(join(root, "src/modules/spacesuit-parkour-art.js"), "utf8");
const main = readFileSync(join(root, "src/modules/main.js"), "utf8");
const party = readFileSync(join(root, "src/modules/party.js"), "utf8");
check("card words and the two approved lines are the ones on screen", src.includes('"OCTOPUS CHASE"') && src.includes('"Run for the door. JUMP over stuff."') && src.includes('"Made it out!"') && src.includes('"The octopus got your hat!"') && src.includes('"I gotta juke this fool"') && src.includes('"That was such a fun game. I\'m thirsty!"') && src.includes('"JUMP"') && src.includes('"DUCK"'));
check("the story is not wired to this game", !main.includes("spacesuit-parkour") && !party.includes("startSpacesuitParkour"));
check("new-space art is marked placeholder and names the rooms to match", art.includes('pass: "placeholder"') && art.includes("vent-room-empty-v1.png") && art.includes("hallway-room-empty-v7.png") && art.includes("delivery-room-empty-night-v3.png") && art.includes("PAINTED_CABINET = false"));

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
  await page.setViewport({ width: viewport.width, height: viewport.height, deviceScaleFactor: 1, isMobile: !!viewport.touch, hasTouch: !!viewport.touch });
  await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour.html?test=1`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.startSpacesuitParkour, { timeout: 8000 });
  await page.waitForFunction(() => document.getElementById("game").getBoundingClientRect().width > 200, { timeout: 8000 });
  return { ctx, page, errors, missed };
}

async function runDrive(page, drive, speed, skipOpen) {
  await boot(page, { drive, speed, skipOpen, late: 0 });
  await sleep(200);
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.__result || (window.__state && (window.__state.phase === "goodbye" || window.__state.phase === "lose" || window.__state.phase === "win")), { timeout: 20000 });
  return page.evaluate(() => ({ state: window.__state, result: window.__result, beats: window.__beats }));
}

{
  const { ctx, page, errors, missed } = await open({ width: 1100, height: 800 });
  await boot(page, { speed: 16, skipOpen: false });
  await sleep(250);
  check("the title card says OCTOPUS CHASE", await page.evaluate(() => window.__state.card === "OCTOPUS CHASE" && window.__state.phase === "title"));
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.__state.line === "I gotta juke this fool", { timeout: 8000 });
  check("the juke line shows by itself", true);
  await page.waitForFunction(() => window.__beats.indexOf("chamber") >= 0 && window.__beats.indexOf("seal") >= 0 && window.__beats.indexOf("vent") >= 0 && window.__beats.indexOf("hatch") >= 0 && window.__beats.indexOf("float") >= 0, { timeout: 8000 });
  check("the airlock plays the chamber, the red door, the venting, the hatch, and the float, without a tap", true);
  await page.waitForFunction(() => window.__state.phase === "play", { timeout: 8000 });
  check("the opening ends on the run", await page.evaluate(() => window.__state.phase === "play"));
  check("no page errors in the opening", errors.length === 0, errors);
  await boot(page, { speed: 8, skipOpen: false });
  await sleep(400);
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.__state.beat === "chamber", { timeout: 8000 });
  await page.mouse.click(500, 400);
  await page.waitForFunction(() => window.__state.phase === "play", { timeout: 4000 });
  check("a tap during the airlock skips to the run", true);
  check("pictures loaded", missed.filter((u) => !u.includes("favicon")).length === 0, missed);
  await ctx.close();
}

{
  const { ctx, page, errors } = await open({ width: 1100, height: 800 });
  await boot(page, { speed: 1, skipOpen: true });
  await sleep(400);
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.__state.phase === "play" && window.__state.hero, { timeout: 4000 });
  await sleep(120);
  const yellow = await page.evaluate(() => {
    const c = document.getElementById("game");
    const g = c.getContext("2d");
    const s = window.__state;
    const dpr = s.dpr || 1;
    const px = (x, y) => {
      const d = g.getImageData(Math.max(0, Math.min(c.width - 1, (x * dpr) | 0)), Math.max(0, Math.min(c.height - 1, (y * dpr) | 0)), 1, 1).data;
      return { r: d[0], g: d[1], b: d[2] };
    };
    const hx = s.hero.x;
    return { boot: px(hx, s.hero.y - 8), body: px(hx, s.hero.y - s.hero.scale * 12), jump: px(s.targets.jumpX, s.targets.jumpY), hero: s.hero };
  });
  const isYellow = (p) => p.r > 220 && p.g > 180 && p.b < 90;
  check("the suit covers the yellow boots and the shirt, and JUMP is not yellow", !isYellow(yellow.boot) && !isYellow(yellow.body) && !isYellow(yellow.jump), yellow);
  const controls = await page.evaluate(() => {
    const st = window.__state;
    const s = st.targets;
    const c = document.getElementById("game");
    const g = c.getContext("2d");
    const dpr = st.dpr || 1;
    const px = (x, y) => {
      const d = g.getImageData(Math.max(0, Math.min(c.width - 1, (x * dpr) | 0)), Math.max(0, Math.min(c.height - 1, (y * dpr) | 0)), 1, 1).data;
      return { r: d[0], g: d[1], b: d[2] };
    };
    const face = px(st.face.x, st.face.y);
    return { slideX: s.slideX, jumpX: s.jumpX, slideY: s.slideY, jumpY: s.jumpY, jumpW: s.jumpW, slideW: s.slideW, joyR: s.joyR, jump: px(s.jumpX, s.jumpY + Math.min(30, s.jumpW * 0.28)), face };
  });
  const isGreen = (p) => p.g > 140 && p.g > p.r + 40 && p.b < p.g;
  const faceReads = (p) => (p.r > 70 && p.r > p.b && p.g > 40) || (p.r < 50 && p.g < 50 && p.b < 50);
  check("DUCK is on the left and JUMP on the right", controls.slideX < 180 && controls.jumpX > 800 && Math.abs(controls.slideY - controls.jumpY) < 8 && controls.jumpW === 104 && controls.slideW === 104 && controls.joyR === 0, controls);
  check("JUMP is the green action button", isGreen(controls.jump), controls);
  check("his face shows through the helmet", faceReads(controls.face), controls.face);
  await sleep(500);
  const chase = await page.evaluate(() => ({ gap: window.__state.gap, octoX: window.__state.octoX, heroX: window.__state.hero && window.__state.hero.x, x: window.__state.x }));
  check("he runs on his own and the octopus stays behind him on screen", chase.x > 40 && chase.gap > 60 && chase.gap < 220 && chase.octoX > 8 && chase.octoX < chase.heroX - 20, chase);
  await page.evaluate(() => window.__game.stop());

  const clean = await runDrive(page, CAREFUL, 20, true);
  const t = clean.state.seconds;
  check("a clean run is about 50 seconds", clean.state.phase === "goodbye" && t > 45 && t < 55, { phase: clean.state.phase, seconds: t, hits: clean.state.hits });
  check("a clean run hits nothing", clean.state.hits.length === 0, clean.state.hits);
  check("no page errors on a clean run", errors.length === 0, errors);

  await page.evaluate(() => window.__game.stop());
  const late = await (async () => {
    await page.evaluate(() => {
      window.__late = 0.1;
    });
    await boot(page, { drive: CAREFUL, speed: 20, skipOpen: true, late: 0.1 });
    await sleep(150);
    await page.keyboard.press("Space");
    await page.waitForFunction(() => window.__state && (window.__state.phase === "goodbye" || window.__state.phase === "lose"), { timeout: 20000 });
    return page.evaluate(() => ({ phase: window.__state.phase, hits: window.__state.hits, seconds: window.__state.seconds }));
  })();
  check("a careful player who is a tenth of a second late still wins", late.phase === "goodbye", late);

  await page.evaluate(() => window.__game.stop());
  await boot(page, { drive: MASH_HOLD, speed: 20, skipOpen: true });
  await sleep(150);
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.__state && window.__state.phase === "lose", { timeout: 20000 });
  check("holding JUMP and DUCK loses", await page.evaluate(() => window.__state.phase === "lose" && window.__state.card === "The octopus got your hat!"));

  await page.evaluate(() => window.__game.stop());
  await boot(page, { drive: MASH_EARLY, speed: 20, skipOpen: true });
  await sleep(150);
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.__state && (window.__state.phase === "lose" || window.__state.phase === "goodbye"), { timeout: 20000 });
  const early = await page.evaluate(() => window.__state.phase);
  check("pressing as soon as a thing appears loses", early === "lose", { phase: early });

  await page.evaluate(() => window.__game.stop());
  await boot(page, { drive: IDLE, speed: 20, skipOpen: true });
  await sleep(150);
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.__state && window.__state.phase === "lose", { timeout: 20000 });
  check("standing still loses to the grab, and it does not hang", true);

  await page.touchscreen.tap(0, 0).catch(() => {});
  const lossCard = await page.evaluate(() => window.__state.phase === "lose");
  if (lossCard) {
    await sleep(80);
    await tapCard(page);
    await sleep(200);
    const back = await page.evaluate(() => ({ phase: window.__state.phase, result: window.__result }));
    check("NEXT on a loss returns to the start card and reports the loss", back.phase === "title" && back.result && back.result.won === false && back.result.passed === false && back.result.points === 0, back);
  }

  await page.evaluate(() => window.__game.stop());
  await boot(page, { drive: CAREFUL, speed: 24, skipOpen: true });
  await sleep(100);
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.__state && window.__state.phase === "goodbye", { timeout: 20000 });
  check("the goodbye line is the approved one", await page.evaluate(() => window.__state.line === "That was such a fun game. I'm thirsty!" && window.__state.phase === "goodbye"));
  await sleep(80);
  await tapCard(page);
  await page.waitForFunction(() => window.__state && window.__state.phase === "win", { timeout: 4000 });
  check("NEXT after the goodbye shows Made it out and the time", await page.evaluate(() => window.__state.card === "Made it out!" && /^\d+:\d\d$/.test(window.__state.sub)));
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await sleep(150);
  check("Space and Enter do not skip the win card", await page.evaluate(() => window.__state.phase === "win" && !window.__result));
  await sleep(80);
  await tapCard(page);
  await sleep(200);
  const won = await page.evaluate(() => window.__result);
  check("NEXT on the win card reports the win, a pass, and the points", !!won && won.won === true && won.passed === true && won.points === 100 && won.seconds > 45 && won.seconds < 55, won);

  async function tally(label, driveFor) {
    let wins = 0;
    let bumps = 0;
    let firstBumps = 0;
    const phases = [];
    for (let i = 0; i < 15; i++) {
      await page.evaluate(() => { if (window.__game) window.__game.stop(); });
      const spec = driveFor(i);
      await boot(page, { drive: spec.drive, speed: 40, skipOpen: true, late: spec.late || 0 });
      await sleep(80);
      await page.keyboard.press("Space");
      let phase = "hang";
      try {
        await page.waitForFunction(() => window.__state && (window.__state.phase === "goodbye" || window.__state.phase === "lose" || window.__state.phase === "win"), { timeout: 15000 });
        phase = await page.evaluate(() => window.__state.phase);
      } catch {
        phase = "hang";
      }
      const endState = phase === "hang" ? { hits: [], n: 0 } : await page.evaluate(() => ({ hits: window.__state.hits, n: window.__state.hits.length }));
      phases.push(phase);
      if (endState.hits[0] === "box1") firstBumps += 1;
      if (phase === "goodbye" || phase === "win") {
        wins += 1;
        bumps += endState.n;
      }
    }
    const out = { wins, bumps, firstBumps, hangs: phases.filter((p) => p === "hang").length, phases };
    console.log(label + " " + JSON.stringify(out));
    return out;
  }

  const carefulRuns = await tally("careful", (i) => ({ drive: CAREFUL, late: (i % 5) * 0.03 }));
  const mediumRuns = await tally("medium", () => ({ drive: MEDIUM, late: 0 }));
  const masherRuns = await tally("masher", (i) => ({ drive: masherSource(1000 + i * 17), late: 0 }));
  check("a careful player wins most of 15 runs", carefulRuns.wins >= 12 && carefulRuns.hangs === 0, carefulRuns);
  check("a masher rarely wins, and never gets stuck", masherRuns.wins <= 3 && masherRuns.hangs === 0, masherRuns);
  check("a medium player wins most runs and does not always bump the first box", mediumRuns.hangs === 0 && mediumRuns.wins >= 12 && mediumRuns.firstBumps < 8 && mediumRuns.wins >= masherRuns.wins, mediumRuns);
  await ctx.close();
}

if (!quick) {
  const phone = { width: 375, height: 812, touch: true };
  {
    const { ctx, page, errors } = await open(phone);
    await boot(page, { speed: 1, skipOpen: false });
    await page.waitForFunction(() => window.__state.artReady, { timeout: 8000 });
    await sleep(400);
    await shot(page, "parkour-phone-title");
    await tapCard(page);
    await page.waitForFunction(() => window.__state.beat === "hug", { timeout: 4000 });
    await sleep(400);
    await shot(page, "parkour-phone-hug");
    await page.waitForFunction(() => window.__state.line === "I gotta juke this fool", { timeout: 5000 });
    await shot(page, "parkour-phone-line");
    await page.waitForFunction(() => window.__state.beat === "chamber", { timeout: 12000 });
    await sleep(200);
    await shot(page, "parkour-phone-airlock-chamber");
    await page.waitForFunction(() => window.__state.beat === "seal", { timeout: 8000 });
    await sleep(500);
    await shot(page, "parkour-phone-airlock");
    await page.waitForFunction(() => window.__state.beat === "vent", { timeout: 8000 });
    await sleep(400);
    await shot(page, "parkour-phone-airlock-vent");
    await page.waitForFunction(() => window.__state.beat === "hatch", { timeout: 8000 });
    await sleep(450);
    await shot(page, "parkour-phone-airlock-hatch");
    await page.waitForFunction(() => window.__state.beat === "float", { timeout: 8000 });
    await sleep(700);
    await shot(page, "parkour-phone-airlock-out");
    const sizes = await page.evaluate(() => {
      const c = document.getElementById("game").getBoundingClientRect();
      const s = window.__state.targets;
      return { jump: s.jumpW, slide: s.slideW, card: s.cardH, canvas: { w: c.width, h: c.height }, view: { w: window.innerWidth, h: window.innerHeight } };
    });
    check("the picture fills the phone", Math.abs(sizes.canvas.w - 375) < 8 && Math.abs(sizes.canvas.h - 812) < 12, sizes);
    check("phone buttons are at least 44 pixels", sizes.card >= 44, sizes);
    await page.waitForFunction(() => window.__state.phase === "play", { timeout: 32000 });
    await sleep(700);
    await shot(page, "parkour-phone-chase");
    await shot(page, "parkour-phone-play");
    const playSizes = await page.evaluate(() => {
      const s = window.__state.targets;
      return { jump: s.jumpW, slide: s.slideW, slideX: s.slideX, jumpX: s.jumpX, slideY: s.slideY, jumpY: s.jumpY, joyR: s.joyR };
    });
    check("JUMP and DUCK are the phone size, one on each side", playSizes.jump === 96 && playSizes.slide === 96 && playSizes.slideX < 120 && playSizes.jumpX > 250 && Math.abs(playSizes.slideY - playSizes.jumpY) < 6 && playSizes.joyR === 0, playSizes);

    const end = Date.now() + 110000;
    let jumped = false;
    let slid = false;
    let shotDip = false;
    let held = false;
    while (Date.now() < end) {
      const s = await page.evaluate(() => window.__state);
      if (s.phase === "goodbye" || s.phase === "lose" || s.phase === "win") break;
      const hold = s.slope < -0.12 || (s.act && s.act.kind === "high");
      const release = s.slope > 0.2 && !(s.act && s.act.kind === "high");
      if (hold && !held) {
        const pt = await page.evaluate(() => {
          const t = window.__state.targets;
          const c = document.getElementById("game").getBoundingClientRect();
          return { x: c.left + t.slideX, y: c.top + t.slideY };
        });
        await page.touchscreen.touchStart(pt.x, pt.y);
        held = true;
        slid = true;
      } else if (release && held) {
        await page.touchscreen.touchEnd();
        held = false;
      }
      if (s.phase === "play" && s.act && s.act.kind === "low") {
        const again = await page.evaluate((id) => {
          if (window.__did === id) return false;
          window.__did = id;
          return true;
        }, s.act.id);
        if (again) {
          await tapLogical(page, s.targets.jumpX, s.targets.jumpY);
          jumped = true;
        }
      }
      if (!shotDip && s.launching) {
        await shot(page, "parkour-phone-dip");
        shotDip = true;
      }
      await sleep(40);
    }
    if (held) await page.touchscreen.touchEnd().catch(() => {});
    const after = await page.evaluate(() => ({ phase: window.__state.phase, line: window.__state.line, hits: window.__state.hits, seconds: window.__state.seconds }));
    check("a real touch run on the phone reaches the goodbye", after.phase === "goodbye", after);
    check("the touch run used JUMP and DUCK", jumped && slid, { jumped, slid });
    if (after.phase === "goodbye") {
    await shot(page, "parkour-phone-goodbye");
    await sleep(400);
    await tapCard(page);
    await page.waitForFunction(() => window.__state.phase === "win", { timeout: 4000 });
    await shot(page, "parkour-phone-win");
    await sleep(400);
    await tapCard(page);
    await sleep(300);
    const result = await page.evaluate(() => window.__result);
    check("the phone win reports a pass and points", !!result && result.won === true && result.passed === true && result.points >= 10, result);
    }
    check("no page errors on the phone play", errors.length === 0, errors);
    await ctx.close();
  }

  {
    const { ctx, page } = await open(phone);
    await boot(page, { speed: 1, skipOpen: true });
    await sleep(400);
    await page.keyboard.press("Space");
    await page.waitForFunction(() => window.__state.phase === "play", { timeout: 4000 });
    await page.keyboard.down("ArrowRight");
    const end = Date.now() + 100000;
    while (Date.now() < end) {
      const s = await page.evaluate(() => window.__state);
      if (s.phase === "goodbye" || s.phase === "lose") break;
      const wantDuck = s.slope < -0.12 || (s.act && s.act.kind === "high");
      if (wantDuck) await page.keyboard.down("ArrowDown");
      else await page.keyboard.up("ArrowDown");
      if (s.act && s.act.kind === "low") {
        const fresh = await page.evaluate((id) => {
          if (window.__kdid === id) return false;
          window.__kdid = id;
          return true;
        }, s.act.id);
        if (fresh) await page.keyboard.press("Space");
      }
      await sleep(25);
    }
    await page.keyboard.up("ArrowDown");
    await page.keyboard.up("ArrowRight");
    const after = await page.evaluate(() => ({ phase: window.__state.phase, hits: window.__state.hits, seconds: window.__state.seconds }));
    check("a real keyboard run reaches the goodbye", after.phase === "goodbye", after);
    await ctx.close();
  }

  {
    const { ctx, page } = await open(phone);
    await boot(page, { speed: 1, skipOpen: true });
    await sleep(500);
    await tapCard(page);
    await page.waitForFunction(() => window.__state.phase === "play", { timeout: 4000 });
    const before = await page.evaluate(() => window.__state.x);
    await sleep(400);
    const moved = await page.evaluate((x0) => window.__state.x - x0, before);
    check("he runs forward on his own, with no stick", moved > 40, { moved });
    const jumpAt = await page.evaluate(() => {
      const s = window.__state;
      const c = document.getElementById("game").getBoundingClientRect();
      return { x: c.left + s.targets.jumpX, y: c.top + s.targets.jumpY };
    });
    await page.touchscreen.tap(jumpAt.x, jumpAt.y);
    await sleep(40);
    const jumping = await page.evaluate(() => window.__state.jumping || window.__state.y > 20);
    check("tapping JUMP with a real touch jumps", jumping);
    await page.waitForFunction(() => window.__state && !window.__state.jumping && window.__state.y < 1, { timeout: 3000 });
    const slideAt = await page.evaluate(() => {
      const s = window.__state;
      const c = document.getElementById("game").getBoundingClientRect();
      return { x: c.left + s.targets.slideX, y: c.top + s.targets.slideY };
    });
    await page.touchscreen.touchStart(slideAt.x, slideAt.y);
    await sleep(80);
    check("holding DUCK with a real touch ducks", await page.evaluate(() => window.__state.ducking));
    await page.touchscreen.touchEnd();
    await ctx.close();
  }

  {
    const { ctx, page } = await open(phone);
    await boot(page, { speed: 1, skipOpen: true });
    await sleep(400);
    await tapCard(page);
    await page.waitForFunction(() => window.__state.phase === "play", { timeout: 4000 });
    const end = Date.now() + 55000;
    while (Date.now() < end) {
      const s = await page.evaluate(() => window.__state);
      if (s.phase === "lose" || s.phase === "goodbye" || s.phase === "win") break;
      if (s.soon) {
        const pt = s.soon.kind === "high" ? { x: s.targets.slideX, y: s.targets.slideY } : { x: s.targets.jumpX, y: s.targets.jumpY };
        await tapLogical(page, pt.x, pt.y);
      }
      await sleep(50);
    }
    const mash = await page.evaluate(() => window.__state.phase);
    check("mashing the real buttons loses", mash === "lose", { phase: mash });
    if (mash === "lose") {
      await shot(page, "parkour-phone-lose");
      await sleep(400);
      await tapCard(page);
      await sleep(300);
      const back = await page.evaluate(() => ({ phase: window.__state.phase, result: window.__result }));
      check("the phone loss goes back to the start card", back.phase === "title" && back.result && back.result.won === false && back.result.passed === false && back.result.points === 0, back);
    }
    await ctx.close();
  }

  {
    const { ctx, page, errors } = await open({ width: 1280, height: 800 });
    await boot(page, { speed: 1, skipOpen: true });
    await sleep(700);
    const box = await page.evaluate(() => {
      const c = document.getElementById("game").getBoundingClientRect();
      return { w: c.width, h: c.height };
    });
    check("the picture fills the desktop window", Math.abs(box.w - 1280) < 8 && Math.abs(box.h - 800) < 12, box);
    await page.keyboard.press("Space");
    await page.waitForFunction(() => window.__state.phase === "play", { timeout: 4000 });
    await sleep(500);
    await shot(page, "parkour-desktop-catwalk");
    await page.keyboard.down("ArrowRight");
    const end = Date.now() + 100000;
    while (Date.now() < end) {
      const s = await page.evaluate(() => window.__state);
      if (s.phase === "goodbye" || s.phase === "lose") break;
      const wantDuck = s.slope < -0.12 || (s.act && s.act.kind === "high");
      if (wantDuck) await page.keyboard.down("ArrowDown");
      else await page.keyboard.up("ArrowDown");
      if (s.act && s.act.kind === "low") {
        const fresh = await page.evaluate((id) => {
          if (window.__ddid === id) return false;
          window.__ddid = id;
          return true;
        }, s.act.id);
        if (fresh) await page.keyboard.press("Space");
      }
      await sleep(25);
    }
    await page.keyboard.up("ArrowDown");
    await page.keyboard.up("ArrowRight");
    const after = await page.evaluate(() => ({ phase: window.__state.phase, hits: window.__state.hits, seconds: window.__state.seconds }));
    check("a desktop keyboard run reaches the goodbye", after.phase === "goodbye", after);
    await shot(page, "parkour-desktop-goodbye");
    check("no page errors on the desktop play", errors.length === 0, errors);
    await ctx.close();
  }
}

await browser.close();
await new Promise((resolve) => server.close(resolve));
if (fails.length) {
  console.error(fails.length + " failed");
  process.exit(1);
}
console.log("spacesuit parkour ok");
