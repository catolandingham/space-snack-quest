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
  if (!window.__pulse) window.__pulse = 0;
  window.__pulse = (window.__pulse + 1) % 16;
  if (a) {
    if (a.kind === "turn") {
      if (window.__pulse === 1 && a.ahead < 130) { if (a.lane < 0) left = true; else right = true; }
    } else if (a.kind === "high" || a.kind === "duct" || a.kind === "swing") duck = true;
    else if (a.kind === "drop" || a.kind === "block") {
      if (window.__pulse === 1) {
        if (s.lane < a.lane) right = true;
        else if (s.lane > a.lane) left = true;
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
check("the cards use the approved words", src.includes('"JUMP"') && src.includes('"DUCK"') && src.includes('"GIVE UP"') && src.includes('"PLAY AGAIN"') && src.includes('"NEXT"') && src.includes('"Made it out!"') && src.includes('"The octopus got your hat!"'));
check("the exit door is the only yellow", src.split('"#ffd43b"').length - 1 === 1 && !src.includes('"#ffcf33"') && src.includes('"#e7f2fb"') && src.includes('"#8fdcff"'));
check("bests are saved on the device", src.includes('"ssq_parkour_best_time"') && src.includes('"ssq_parkour_best_stars"'));

{
  const { FEEL_COURSE } = await import("../src/modules/spacesuit-feel.js");
  const { PIECES, STARS, CORNERS, PIPE_TOP } = FEEL_COURSE;
  const inside = STARS.filter((st) => PIECES.some((p) => {
    if (st.h > PIPE_TOP + 20) return false;
    if (p.kind === "low" || p.kind === "crate" || p.kind === "gap") return Math.abs(st.s - p.s) < 45;
    if (p.kind === "drop") return st.lane !== p.lane && st.s > p.s - 25 && st.s < p.s + 45;
    if (p.kind === "block") return st.lane >= p.lane && st.lane < p.lane + (p.span || 1) && Math.abs(st.s - p.s) < 40;
    return false;
  }));
  check("no star sits inside an obstacle or over a hole", inside.length === 0, inside);
  const crowded = PIECES.filter((p) => CORNERS.some((c) => p.s + 50 > c.s - 300 && p.s - 30 < c.s + 350));
  check("nothing sits within 300 before or 350 after a corner, so nothing pops round it", crowded.length === 0, crowded.map((p) => p.id));
  const { TURN_WINDOW, SPEED_FAST } = FEEL_COURSE;
  check("the corner swipe window is 1.6 to 1.8 seconds at full speed", TURN_WINDOW / SPEED_FAST >= 1.6 && TURN_WINDOW / SPEED_FAST <= 1.8, { seconds: TURN_WINDOW / SPEED_FAST });
  const dodges = PIECES.filter((p) => p.kind === "drop" || p.kind === "block").filter((p) => CORNERS.some((c) => p.s + (p.kind === "drop" ? 140 : 60) > c.s - TURN_WINDOW && p.s < c.s));
  check("no lane dodge is needed inside a corner's swipe window, so a dodge is never taken as a turn", dodges.length === 0, dodges.map((p) => p.id));
  check("two or three corners, the first a gentle left after a long straight", CORNERS.length >= 2 && CORNERS.length <= 3 && CORNERS[0].s > 2500 && CORNERS[0].dir === -1, CORNERS);
}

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
  return `window.__result = null; window.__rng = null;
    window.__boot = (window.__boot || 0) + 1;
    var bootId = window.__boot;
    window.__state = null; window.__washerGap = Infinity; window.__guestPx = 0;
    window.__game = startSpacesuitFeel(document.getElementById("game"), {
      speed: ${extra.speed || 1},
      ${extra.drive ? "drive: (" + extra.drive + ")," : ""}
      onTick: function (s) { s.boot = bootId; if (s.phase === "play" && s.hat > 0.02 && s.hat < 1) window.__hatPopped = true; if (s.octoClear === false && (s.phase === "play" || s.phase === "grab")) window.__octoTouched = true; if (s.washerOnDome === false) window.__washerOff = true; if (s.windowView === "hall") window.__hallSeen = Math.max(window.__hallSeen || 0, s.hallGuests); if (s.washer) { window.__washerGap = Math.min(window.__washerGap, s.washer.gap); if (s.washer.guestsOn) window.__guestPx = Math.max(window.__guestPx, s.washer.guestPx); } window.__state = s; },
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
  check("a careful run wins in about half a minute and is not caught", clean.phase === "win" && clean.seconds > 28 && clean.seconds < 52 && clean.hits.length === 0, clean);
  check("no page errors on a clean run", errors.length === 0, errors);
  const washerOffDesk = await page.evaluate(() => !!window.__washerOff);
  const hallSeen = await page.evaluate(() => window.__hallSeen || 0);
  check("the party shows through the window Bob washes: the locked hall picture with the approved guests dancing in it", hallSeen >= 4, { hallSeen });
  check("the window washer is Bob from the approved janitors, and the party inside uses the locked hall and the approved guests and lights", src.includes('drawAlienWorker(ctx, "bob"') && src.includes("HALL_PICTURE") && src.includes("createGuestArt()") && src.includes("drawPartyLights(ctx") && !src.includes("drawMopsOnPlank"));
  const fitDesk = await page.evaluate(() => ({ gap: window.__washerGap, guestPx: window.__guestPx }));
  check("on the computer no part of the washer's rig sits behind the walkway", fitDesk.gap > 4 && fitDesk.gap < 1e9, fitDesk);
  check("on the computer the washer's window and davit sit on the dome the whole time he is on screen", !washerOffDesk, { washerOffDesk });
  const lunges = await page.evaluate(() => window.__state.lunges || []);
  const gaps = lunges.slice(1).map((l, i) => l.at - lunges[i].at);
  const amps = lunges.map((l) => l.amp);
  check("the octopus lunges every 2.5 to 5 seconds, unevenly and with uneven strength",
    lunges.length >= 6 && gaps.every((g) => g >= 2.5 && g <= 5.05) && Math.max(...gaps) - Math.min(...gaps) > 0.8 && Math.max(...amps) - Math.min(...amps) > 0.15,
    { gaps: gaps.map((g) => +g.toFixed(2)), amps: amps.map((a) => +a.toFixed(2)) });
  await page.evaluate(() => { localStorage.removeItem("ssq_parkour_best_time"); localStorage.removeItem("ssq_parkour_best_stars"); });
  const won = await runDrive(page, CAREFUL, 36);
  const before = await page.evaluate(() => ({ stars: window.__state.stars, total: window.__state.starTotal }));
  check("the win collected some stars", won.phase === "win" && before.stars > 0, before);
  check("the star total counts big stars the same way, so the score cannot pass it", before.total >= before.stars && before.total === 68, before);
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

  const idle = await runDrive(page, "function () { return {}; }", 20);
  console.log("idle " + JSON.stringify(idle));
  check("doing nothing gets him caught within 12 seconds", idle.phase === "lose" && idle.seconds < 12, idle);

  const feel = await page.evaluate(() => new Promise((resolve) => {
    if (window.__game) window.__game.stop();
    const out = { jumpTicks: 0, laneTicks: 0, before: 0, after: 0, grabAt: 0, loseAt: 0 };
    let jumped = false;
    let moved = false;
    let prevHits = 0;
    let lastSpeed = 0;
    const g = startSpacesuitFeel(document.getElementById("game"), {
      speed: 2,
      drive: (s) => {
        const d = {};
        if (!jumped && s.x > 60) { jumped = true; d.jump = true; }
        if (!moved && s.x > 300) { moved = true; d.right = true; }
        return d;
      },
      onTick: (s) => {
        if (s.phase === "play") {
          if (s.jumping) out.jumpTicks += 1;
          if (s.laneX > 0.001 && s.laneX < 0.999) out.laneTicks += 1;
          if (s.hits.length > prevHits && !out.before) { out.before = lastSpeed; out.after = s.speed; }
          prevHits = s.hits.length;
          lastSpeed = s.speed;
        }
        if (s.phase === "grab" && !out.grabAt) out.grabAt = performance.now();
        if (s.phase === "lose" && !out.loseAt) { out.loseAt = performance.now(); g.stop(); resolve(out); }
      },
    });
    window.__game = g;
  }));
  console.log("feel " + JSON.stringify(feel));
  check("a jump is a quick arc of about 0.7 seconds", feel.jumpTicks >= 40 && feel.jumpTicks <= 44, feel);
  check("a lane change takes about 0.15 seconds", feel.laneTicks >= 7 && feel.laneTicks <= 10, feel);
  const drag = feel.after / Math.max(1, feel.before);
  check("a hit slows him by about a fifth for a moment", drag > 0.78 && drag < 0.86, { drag });
  check("the octopus grabs the hat for about a second before the lose card", (feel.loseAt - feel.grabAt) * 2 > 1000, feel);

  await page.evaluate((lim) => { window.__boostLimit = lim; }, (await import("../src/modules/spacesuit-feel.js")).FEEL_COURSE.CORNERS[1].s - (await import("../src/modules/spacesuit-feel.js")).FEEL_COURSE.TURN_WINDOW);
  const turns = await page.evaluate(() => {
    if (window.__game) window.__game.stop();
    const run = (from, drive, until) => new Promise((resolve) => {
      const out = { swingTicks: 0 };
      const g = startSpacesuitFeel(document.getElementById("game"), {
        speed: 2,
        from,
        drive: (s) => drive(s) || {},
        onTick: (s) => {
          if (s.swinging) out.swingTicks += 1;
          if (s.boosting) out.boosted = true;
          if (s.boosting && s.turned < 2 && s.x > window.__boostLimit) out.boostNearCorner = true;
          if (until(s) || s.phase !== "play") { g.stop(); resolve(Object.assign(out, { hits: s.hits, turned: s.turned, lane: s.lane, queued: s.turnQueued, phase: s.phase, glow: out.glow || "" })); }
          if (s.glow === "turn") out.glow = "turn";
        },
      });
    });
    const out1 = {};
    return (async () => {
      const missed = await run(2700, () => ({}), (s) => s.x > 3200);
      let sent = false;
      const made = await run(2700, (s) => {
        if (!sent && s.act && s.act.kind === "turn" && s.act.ahead < 110) { sent = true; return { left: true }; }
        return {};
      }, (s) => s.x > 3200);
      let farSent = false;
      const far = await run(2560, () => {
        if (!farSent) { farSent = true; return { left: true }; }
        return {};
      }, (s) => s.x > 2640);
      let earlySent = false;
      const early = await run(2560, (s) => {
        if (!earlySent && s.act && s.act.kind === "turn" && s.act.ahead < 325) { earlySent = true; out1.ahead = s.act.ahead; return { left: true }; }
        return {};
      }, (s) => s.x > 3200);
      early.ahead = out1.ahead;
      const boost = await run(4500, () => ({}), (s) => s.x > 5300);
      return { missed, made, far, boost, early };
    })();
  });
  console.log("turns " + JSON.stringify(turns));
  check("missing a corner counts as a hit, and he is turned anyway", turns.missed.hits.indexOf("turn1") >= 0 && turns.missed.turned === 1, turns.missed);
  check("a swipe toward a corner just ahead turns him with no hit and no lane change", turns.made.hits.length === 0 && turns.made.turned === 1 && turns.made.lane === 0, turns.made);
  check("the camera swings round a corner in about a third of a second, not a long curve", turns.made.swingTicks >= 15 && turns.made.swingTicks <= 25, turns.made);
  check("the first corner glows the way to swipe", turns.made.glow === "turn", turns.made);
  check("a swipe about 1.6 seconds before a corner still turns him cleanly", turns.early.ahead > 300 && turns.early.turned === 1 && turns.early.hits.length === 0 && turns.early.lane === 0, turns.early);
  check("a rocket boost runs out before the next corner, so the swipe window stays fair", turns.boost.boosted && !turns.boost.boostNearCorner, turns.boost);
  check("a side swipe far from a corner changes lane", turns.far.lane === -1 && turns.far.queued === -1 && turns.far.turned === 0, turns.far);

  const early = await page.evaluate(() => new Promise((resolve) => {
    let state = null;
    const cv = document.getElementById("game");
    const g = startSpacesuitFeel(cv, { speed: 1, from: 2560, onTick: (s) => { state = s; } });
    const r = cv.getBoundingClientRect();
    const at = (type, dx) => cv.dispatchEvent(new PointerEvent(type, { clientX: r.left + r.width / 2 + dx, clientY: r.top + r.height * 0.4, bubbles: true, cancelable: true, pointerId: 7 }));
    setTimeout(() => {
      at("pointerdown", 0);
      at("pointermove", -60);
      setTimeout(() => { const lane = state && state.lane; at("pointerup", -60); g.stop(); resolve({ lane }); }, 250);
    }, 200);
  }));
  check("a side swipe acts while the finger is still moving, not only when it lifts", early.lane === -1, early);

  const { FEEL_HERO: H } = await import("../src/modules/spacesuit-feel.js");
  const bars = { helmetTop: H.HERO_K * (-H.HEAD_Y + H.HELMET_R), slideHatTop: H.HERO_K * (-H.SLIDE_HEAD_Y + H.HAT_UP), underside: H.BEAM_BOTTOM };
  const brimAbove = H.HAT_UP - 0.98 * H.HAT_W * 0.95;
  check("his hat keeps the locked party size (26 across a head 13.8 round) and its brim sits on the helmet", Math.abs(H.HAT_W / H.HEAD_R - 26 / 13.8) < 0.08 && brimAbove <= H.HELMET_R && brimAbove > H.HELMET_R - 5, { ...H, brimAbove });
  check("a bar's underside cuts through a standing helmet and clears a sliding hat", bars.helmetTop > bars.underside + 2 && bars.slideHatTop < bars.underside, bars);

  await boot(page, { speed: 1 });
  await sleep(80);
  const giveAt = await page.evaluate(() => window.__state.targets);
  await page.mouse.click(giveAt.giveX, giveAt.giveY);
  await sleep(150);
  const gave = await page.evaluate(() => window.__result);
  check("GIVE UP during the run passes with no points", gave && gave.won === false && gave.passed === true && gave.points === 0, gave);

  await ctx.close();
}

if (!quick) {
  const phone = await open(375, 812);
  await phone.page.evaluate(() => {
    const Real = window.Audio;
    window.__audios = [];
    window.Audio = function (url) {
      const a = new Real(url);
      a.addEventListener("playing", () => { a.__played = true; });
      window.__audios.push(a);
      return a;
    };
  });
  await boot(phone.page, { speed: 1 });
  const musicBefore = await phone.page.evaluate(() => window.__audios.length);
  await sleep(420);
  const el = await phone.page.$("#game");
  await el.screenshot({ path: join(shots, "straight-start.png") });
  const seen = { chase: false, star: false, jump: false, duck: false, stand: false, hatch: false, under: false, dance: false };
  const shot = {};
  const end = Date.now() + 90000;
  let ducked = false;
  while (Date.now() < end) {
    const s = await phone.page.evaluate(() => window.__state);
    if (!s || s.phase === "win" || s.phase === "lose") break;
    if (!seen.chase && s.seconds > 1.05) {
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
    if (live.octoClear === false) seen.octoOnButton = true;
    const wantDuck = live.act && (live.act.kind === "high" || live.act.kind === "duct" || live.act.kind === "swing");
    if (wantDuck) await phone.page.keyboard.down("ArrowDown");
    else await phone.page.keyboard.up("ArrowDown");
    if (live.act && (live.act.kind === "drop" || live.act.kind === "block") && live.lane !== live.act.lane) {
      const fresh = await phone.page.evaluate((id) => {
        if (window.__block === id) return false;
        window.__block = id;
        return true;
      }, live.act.id + ":" + live.lane);
      if (fresh) await phone.page.keyboard.press(live.lane < live.act.lane ? "ArrowRight" : "ArrowLeft");
    }
    if (live.act && live.act.kind === "turn" && live.act.ahead < 130) {
      const fresh = await phone.page.evaluate((id) => {
        if (window.__turn === id) return false;
        window.__turn = id;
        return true;
      }, live.act.id);
      if (fresh) await phone.page.keyboard.press(live.act.lane < 0 ? "ArrowLeft" : "ArrowRight");
      if (fresh) seen.turn = true;
    }
    if (live.act && live.act.kind !== "turn" && live.act.kind !== "high" && live.act.kind !== "duct" && live.act.kind !== "swing" && live.act.kind !== "drop" && live.act.kind !== "block") {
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
    if (live.ducking && live.act && (live.act.kind === "high" || live.act.kind === "duct" || live.act.kind === "swing") && live.act.ahead < 50 && !seen.under) {
      await el.screenshot({ path: join(shots, "straight-under-beam.png") });
      seen.under = true;
    }
    if (!seen.jump && live.jumping && live.act && live.act.kind === "low") {
      await el.screenshot({ path: join(shots, "straight-near-pipe.png") });
      await el.screenshot({ path: join(shots, "fix-near-pipe.png") });
      seen.jump = true;
    }
    if (live.phase === "ending" && !seen.dance && live.ending > 0.25 && live.ending < 1.15) {
      await el.screenshot({ path: join(shots, "straight-dance.png") });
      seen.dance = true;
    }
    if (live.phase === "ending" && !seen.hatch && live.ending > 2.15 && live.ending < 3.05) {
      await el.screenshot({ path: join(shots, "straight-hatch.png") });
      seen.hatch = true;
    }
    const names = { crate: "straight-crate.png", gap: "straight-gap.png", duct: "straight-duct.png", swing: "straight-swing.png", drop: "straight-drop.png", block: "straight-block.png" };
    const fixes = { gap: "fix-gap.png", drop: "fix-drop.png" };
    if (live.act && names[live.act.kind] && !shot[live.act.kind] && live.act.ahead > 40 && live.act.ahead < 160) {
      shot[live.act.kind] = true;
      await el.screenshot({ path: join(shots, names[live.act.kind]) });
      if (fixes[live.act.kind]) await el.screenshot({ path: join(shots, fixes[live.act.kind]) });
    }
    if (!shot.big && live.x > 620 && live.x < 780) {
      shot.big = true;
      await el.screenshot({ path: join(shots, "straight-big.png") });
    }
    if (!shot.boost && live.x > 1980 && live.x < 2140) {
      shot.boost = true;
      await el.screenshot({ path: join(shots, "straight-boost.png") });
    }
    if (!shot.washer && live.x > 3840 && live.x < 4000) {
      shot.washer = true;
      await el.screenshot({ path: join(shots, "straight-washer.png") });
      await el.screenshot({ path: join(shots, "fix-washer.png") });
    }
    await sleep(30);
  }
  await phone.page.keyboard.up("ArrowDown");
  const after = await phone.page.evaluate(() => ({ phase: window.__state.phase, hits: window.__state.hits, stars: window.__state.stars }));
  check("a real phone run reaches the door", after.phase === "win", after);
  await el.screenshot({ path: join(shots, "feel-phone-win.png") });
  check("the phone shots caught the chase, the duck, the jump, and the dance", seen.chase && seen.star && seen.duck && seen.stand && seen.jump && seen.hatch && seen.dance && ducked, seen);
  check("the new obstacles were on screen", shot.crate && shot.gap && shot.duct && shot.swing && shot.drop && shot.block && shot.big && shot.boost && shot.washer, shot);
  seen.octoTouched = await phone.page.evaluate(() => !!window.__octoTouched);
  seen.washerOff = await phone.page.evaluate(() => !!window.__washerOff);
  await sleep(1300);
  const music = await phone.page.evaluate(() => window.__audios.map((a) => ({ src: a.src.split("/").pop(), played: !!a.__played, paused: a.paused, volume: a.volume })));
  check("Run Amok waits for the first key, plays during the run, and has faded out and stopped once the end card is up", musicBefore === 0 && music.length === 1 && music[0].src === "run-amok.mp3" && music[0].played && music[0].paused && music[0].volume === 0, { musicBefore, music });
  check("the run's music is picked in music-picks.js, Run Amok like the octopus chase, at the game's music level", /parkour: "runAmokLoop"/.test(readFileSync(join(root, "src/modules/music-picks.js"), "utf8")) && src.includes('spanFor("parkour")') && src.includes('MIX.music * matchFor("parkour")'));
  const fitPhone = await phone.page.evaluate(() => ({ gap: window.__washerGap, guestPx: window.__guestPx }));
  check("on a 375 px phone no part of the washer's rig sits behind the walkway, and the guests in the hall read 30 px tall or more", fitPhone.gap > 4 && fitPhone.guestPx >= 30, fitPhone);
  check("on the phone the washer's window and davit sit on the dome the whole time he is on screen", !seen.washerOff && shot.washer === true, { seen, washer: shot.washer });
  check("the octopus, tentacles included, never touches a button", !seen.octoOnButton && !seen.octoTouched && seen.turn, seen);
  await click(phone.page, "againX", "againY");
  await sleep(900);
  const replay = await phone.page.evaluate(() => { const a = window.__audios[0]; return { count: window.__audios.length, playing: !a.paused, volume: a.volume }; });
  check("PLAY AGAIN brings the same music back without another tap", replay.count === 1 && replay.playing && replay.volume > 0, replay);
  await click(phone.page, "giveX", "giveY");
  await sleep(1300);
  const gaveUp = await phone.page.evaluate(() => { const a = window.__audios[0]; return { paused: a.paused, volume: a.volume, result: window.__result }; });
  check("GIVE UP fades the music out and stops it", gaveUp.paused && gaveUp.volume === 0, gaveUp);
  check("no page errors on the phone", phone.errors.length === 0, phone.errors);
  await phone.ctx.close();

  const lost = await open(375, 812);
  await boot(lost.page, { drive: "function () { return {}; }", speed: 1 });
  let lunged = false;
  let hatted = false;
  const loseEnd = Date.now() + 20000;
  while (Date.now() < loseEnd) {
    const s = await lost.page.evaluate(() => window.__state);
    if (!s) break;
    const elLose = await lost.page.$("#game");
    if (!hatted && s.hat > 0.02 && s.hat < 1 && s.phase === "play") {
      await elLose.screenshot({ path: join(shots, "straight-hat.png") });
      hatted = true;
    }
    if (!lunged && s.hits && s.hits.length >= 1 && s.phase === "play") {
      await elLose.screenshot({ path: join(shots, "straight-lunge.png") });
      await elLose.screenshot({ path: join(shots, "fix-lunge.png") });
      lunged = true;
    }
    if (s.phase === "lose") break;
    await sleep(40);
  }
  const loseEl = await lost.page.$("#game");
  await loseEl.screenshot({ path: join(shots, "straight-caught.png") });
  const lostState = await lost.page.evaluate(() => window.__state.phase);
  hatted = hatted || (await lost.page.evaluate(() => !!window.__hatPopped));
  check("missing the obstacles gets him caught", lostState === "lose" && lunged && hatted, { lostState, lunged, hatted });
  const touched375 = await lost.page.evaluate(() => !!window.__octoTouched);
  const narrow = await open(360, 780);
  await runDrive(narrow.page, CAREFUL, 36);
  const fitNarrow = await narrow.page.evaluate(() => ({ gap: window.__washerGap, guestPx: window.__guestPx }));
  check("on a 360 px phone no part of the washer's rig sits behind the walkway, and the guests in the hall read 30 px tall or more", fitNarrow.gap > 4 && fitNarrow.guestPx >= 30, fitNarrow);
  const narrowEnd = await runDrive(narrow.page, "function () { return {}; }", 1);
  const touched360 = await narrow.page.evaluate(() => !!window.__octoTouched);
  check("on 375 and 360 px phones the octopus stays clear of the buttons through lunges, surges and the grab", !touched375 && !touched360 && narrowEnd.phase === "lose", { touched375, touched360, narrowEnd });
  await sleep(400);
  await click(lost.page, "giveX", "giveY");
  await sleep(150);
  const loseGive = await lost.page.evaluate(() => window.__result);
  check("GIVE UP on the lose card passes with no points", loseGive && loseGive.won === false && loseGive.passed === true && loseGive.points === 0, loseGive);
  await lost.ctx.close();
  await narrow.ctx.close();

  const desk = await open(1100, 800);
  await boot(desk.page, { speed: 1 });
  await sleep(1200);
  const deskEl = await desk.page.$("#game");
  await deskEl.screenshot({ path: join(shots, "feel-desktop-run.png") });
  check("no page errors on the desktop", desk.errors.length === 0, desk.errors);
  await desk.ctx.close();
}

await browser.close();
server.close();
if (fails.length) {
  console.error(fails.length + " failed");
  process.exit(1);
}
console.log("spacesuit feel ok");
