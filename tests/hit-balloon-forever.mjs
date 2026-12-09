/**
 * Hit Balloon FOREVER: Squatch alone keeps balloons up; a new one floats down every so often, faster and faster;
 * the run ends when any balloon touches the floor. Judged on what the player sees and gets, not on strings.
 *   SSQ_PORT_OFFSET=9000 node tests/hit-balloon-forever.mjs
 */
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { root, PORT_OFFSET } from "./game-page.mjs";
import { chromePath } from "./chrome-path.mjs";

let puppeteer;
try { puppeteer = (await import("puppeteer-core")).default; } catch {
  console.error("puppeteer-core is not installed, so the FOREVER test cannot start.");
  process.exit(1);
}
const chrome = chromePath();
if (!existsSync(chrome)) { console.error(`Chrome was not found at ${chrome}.`); process.exit(1); }

const pagePath = join(root, "hit-balloon.html");
const fails = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(name);
};

const port = 8798 + PORT_OFFSET;
const server = createServer((req, res) => {
  const path = new URL(req.url || "/", "http://127.0.0.1").pathname;
  if (path === "/hit-balloon.html") { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(readFileSync(pagePath)); return; }
  res.writeHead(404); res.end();
});
await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
const browser = await puppeteer.launch({ executablePath: chrome, headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  const page = await browser.newPage();
  const ended = [];
  page.on("console", async (msg) => {
    const args = [];
    for (const a of msg.args()) { try { args.push(await a.jsonValue()); } catch { args.push(null); } }
    if (args[0] === "Hit Balloon ended:") ended.push(args[1]);
  });
  // Record every word the page draws, so the test can say what a player would read on the card.
  await page.evaluateOnNewDocument(() => {
    window.__texts = [];
    const proto = CanvasRenderingContext2D.prototype;
    const ft = proto.fillText;
    const sld = proto.setLineDash; window.__dash = 0;
    proto.setLineDash = function (a) { if (a && a[0] === 22 && a[1] === 16) window.__dash++; return sld.call(this, a); };
    proto.fillText = function (t, ...r) { window.__texts.push(String(t)); return ft.call(this, t, ...r); };
  });
  await page.setViewport({ width: 1100, height: 800, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/hit-balloon.html?shot=1&cut=0`, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.__HB && window.__HB.F);
  const texts = async () => { await page.evaluate(() => { window.__texts.length = 0; }); await sleep(250); return page.evaluate(() => window.__texts.slice()); };
  const click = async (box) => {
    const at = await page.evaluate((b) => {
      const c = document.querySelector("canvas").getBoundingClientRect();
      const s = c.width / 960;
      return { x: c.left + (b.x + b.w / 2) * s, y: c.top + (b.y + b.h / 2) * s };
    }, box);
    await page.mouse.click(at.x, at.y);
  };

  // 1. Hidden before a win, shown after.
  await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.score = [1, 5]; hb.S.screen = "end"; hb.S.pointWinner = 1; });
  let t = await texts();
  check("a lost match shows PLAY AGAIN and no FOREVER", t.includes("PLAY AGAIN") && !t.includes("FOREVER"), t);
  check("FOREVER is locked before a win", await page.evaluate(() => !window.__HB.F.unlocked && localStorage.getItem(window.__HB.FOREVER_KEYS.unlocked) === null));
  await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.score = [4, 2]; hb.S.pointWinner = 0; hb.S.screen = "point"; hb.S.pause = 0; hb.S.score[0] = 5; });
  await sleep(300);
  t = await texts();
  check("the win card shows FOREVER next to Back to the party", t.includes("FOREVER") && t.includes("Back to the party"), t);
  await page.keyboard.press("Enter"); await page.keyboard.press("Space"); await sleep(200);
  check("Enter and Space on the unlocked win card do nothing", await page.evaluate(() => window.__HB.S.screen === "end" && !window.__HB.S.ended && !window.__HB.S.cut));
  check("the win is remembered on this device", await page.evaluate(() => localStorage.getItem(window.__HB.FOREVER_KEYS.unlocked) === "1"));

  // 2. FOREVER starts with one balloon, Squatch alone.
  await click(await page.evaluate(() => window.__HB.LOSS_AGAIN));
  await sleep(200);
  const start = await page.evaluate(() => ({ forever: window.__HB.S.forever, screen: window.__HB.S.screen, n: window.__HB.F.balloons.length, spawned: window.__HB.F.spawned }));
  check("FOREVER starts a run with 1 balloon", start.forever && start.screen === "play" && start.n === 1 && start.spawned === 1, start);
  t = await texts();
  check("no robot and no regular score on the court in FOREVER", !t.includes("Robot") && !t.includes("Squatch"), t);

  // From here the test steps the game itself (the page's own loop is stopped).
  await page.evaluate(() => window.__HB.pause());
  // keep the balloons up while time passes: pin them high and still
  const spawnTimes = await page.evaluate(() => {
    const hb = window.__HB, out = [];
    let prev = hb.F.balloons.length;
    for (let i = 0; i < 60 * 130 && hb.S.screen === "play"; i++) {
      hb.F.balloons.forEach((b) => { b.y = 260; b.vy = 0; b.vx = 0; b.armed = true; });
      hb.update(1 / 60);
      if (hb.F.balloons.length > prev) { out.push(+(i / 60).toFixed(1)); prev = hb.F.balloons.length; }
    }
    return out;
  });
  const gaps = spawnTimes.map((s, i) => s - (i ? spawnTimes[i - 1] : 0));
  check("the second balloon arrives about 10 seconds in", spawnTimes[0] >= 9 && spawnTimes[0] <= 11, spawnTimes);
  check("the third comes about 11 seconds after the second", Math.abs(gaps[1] - 11) < 1, gaps);
  check("each new balloon comes sooner than the last", gaps.length >= 6 && gaps.slice(3).every((g, i) => g <= gaps[i + 2] + 0.05) && gaps[gaps.length - 1] < gaps[2] / 2, gaps);
  check("the gap never shrinks to nothing", gaps.every((g) => g >= 1.9), gaps);

  // 3. Squatch hits by himself: fixed strength, once per descent, nudged to the middle with a wobble.
  const auto = await page.evaluate(() => {
    const hb = window.__HB, F = hb.F, T = hb.T;
    hb.startForever(); hb.pause();
    const p = hb.players[0]; p.x = 480;
    const b = F.balloons[0];
    b.x = 480; b.y = hb.PAW_Y - 100; b.vx = 0; b.vy = 60; b.armed = true;
    const out = {};
    hb.update(1 / 60);
    out.hits1 = F.hits; out.vyAfter = b.vy;
    // push it back down at once inside his reach: it has not turned, so no second hit
    for (let i = 0; i < 20; i++) { b.vy = Math.max(b.vy, 0.0); if (b.vy === 0) b.vy = -1; hb.update(1 / 60); }
    out.hitsWhileUp = F.hits;
    // let it rise and fall again on its own
    let i = 0; while (F.hits < 2 && i++ < 60 * 30 && hb.S.screen === "play") { p.x = b.x; hb.update(1 / 60); }
    out.hits2 = F.hits;
    return out;
  });
  check("Squatch hits a balloon by himself as it comes down in reach", auto.hits1 === 1 && auto.vyAfter < 0, auto);
  // The plain bump always peaks at or above the old dashed line (T.lineY), wherever in his reach it was hit.
  const sweep = await page.evaluate(() => {
    const hb = window.__HB, T = hb.T, out = [];
    for (let k = 0; k <= 12; k++) {
      hb.startForever(); hb.pause();
      const p = hb.players[0]; p.x = 480;
      const b = hb.F.balloons[0];
      const reach = hb.reachOf(0), y = hb.PAW_Y - reach + (reach * 2 * k) / 12 * 0.95;   // from the top of his reach down toward his feet
      if (Math.hypot(0, y - hb.PAW_Y) > reach || y + T.balloonRadius >= T.floorY - 4) continue;   // a balloon on the floor is already the end of the run
      b.x = 480; b.y = y; b.vx = 0; b.vy = 40; b.armed = true;
      hb.F.nextAt = 1e9;
      hb.update(1 / 120);
      if (b.vy >= 0) { out.push({ y, hit: false }); continue; }
      let top = b.y, guard = 0;
      while (b.vy < 0 && guard++ < 6000) { hb.update(1 / 120); top = Math.min(top, b.y); }
      out.push({ y: Math.round(y), peak: Math.round(top), hit: true });
    }
    return { out, line: T.lineY };
  });
  check("the plain bump peaks at or above the old dashed line wherever it is hit", sweep.out.length >= 8 && sweep.out.every((o) => o.hit && o.peak <= sweep.line), sweep);
  check("he cannot juggle it on his head: one hit per descent", auto.hitsWhileUp === 1 && auto.hits2 === 2, auto);
  const nudge = await page.evaluate(() => {
    const hb = window.__HB, F = hb.F;
    const trial = (x) => {
      hb.startForever(); hb.pause();
      hb.players[0].x = x;
      const b = F.balloons[0]; b.x = x; b.y = hb.PAW_Y - 60; b.vx = 0; b.vy = 80; b.armed = true;
      hb.update(1 / 120);
      return b.vx;
    };
    const left = [], right = [];
    for (let i = 0; i < 40; i++) { left.push(trial(100)); right.push(trial(860)); }
    const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
    const spread = (a) => Math.max(...a) - Math.min(...a);
    return { left: mean(left), right: mean(right), spreadL: spread(left), spreadR: spread(right) };
  });
  check("hits are nudged toward the middle of the court", nudge.left > 0 && nudge.right < 0, nudge);
  check("every hit has a small random sideways wobble", nudge.spreadL > 5 && nudge.spreadR > 5, nudge);

  // 4. The swing control works as in the regular match: held = the regular charge, aim and release hit, uncapped.
  const held = await page.evaluate(() => {
    const hb = window.__HB, T = hb.T, F = hb.F;
    const setup = () => { hb.startForever(); hb.pause(); F.nextAt = 1e9; const p = hb.players[0]; p.x = 480; p.tilt = 0; const b = F.balloons[0]; b.x = 480; b.y = hb.PAW_Y - 70; b.vx = 0; b.vy = 60; b.armed = true; return { p, b }; };
    let { p, b } = setup(); hb.update(1 / 120); const bumpVy = b.vy;
    ({ p, b } = setup());
    hb.startCharge(0);
    const charging = p.charging;
    for (let i = 0; i < 12; i++) hb.update(1 / 120);                           // still held while the balloon comes down in reach
    const noBump = b.vy > 0 && b.armed;
    p.charge = T.chargeTime; hb.releaseHit(0);
    const bigVy = b.vy, bigArmed = b.armed;
    ({ p, b } = setup());                                                    // release with nothing in reach: a miss
    b.x = 900; b.y = 100; b.vy = -5; hb.startCharge(0); hb.releaseHit(0);
    const miss = b.vy === -5 && b.armed;
    ({ p, b } = setup());                                                    // a held hit goes on the balloon at most once per fall
    hb.startCharge(0); p.charge = T.chargeTime * 0.5; hb.releaseHit(0); const firstVy = b.vy;
    hb.startCharge(0); p.charge = T.chargeTime; hb.releaseHit(0);
    const once = b.vy === firstVy;
    return { bumpVy, charging, noBump, bigVy, bigArmed, miss, once };
  });
  check("holding the swing control starts the regular charge", held.charging === true, held);
  check("while held, Squatch does not bump", held.noBump === true, held);
  check("a held hit sends the balloon much higher than the plain bump", held.bigVy < held.bumpVy * 1.5 && held.bigArmed === false, held);
  check("releasing with nothing in reach is a miss", held.miss === true, held);
  check("a held hit lands at most once per fall", held.once === true, held);
  // A full charge keeps a balloon up about twice as long as a plain bump; the regular match's power is unchanged.
  const hang = await page.evaluate(() => {
    const hb = window.__HB, T = hb.T;
    const y0 = hb.PAW_Y - 70, g = hb.gravityNow(), slow = 1 - T.airDrag / 120;
    const air = (vy) => { let y = y0, v = vy, t = 0; for (let i = 0; i < 120 * 120; i++) { v += g / 120; v *= slow; y += v / 120; t += 1 / 120; if (v > 0 && y >= y0) break; } return t; };
    hb.startForever(); hb.pause();
    const p = hb.players[0]; p.tilt = 0;
    const bump = air(-hb.foreverBumpSpeed(y0));
    const at = (f) => {                                                      // through the real release path, balloon straight above him
      hb.startForever(); hb.pause(); hb.F.nextAt = 1e9;
      const q = hb.players[0]; q.x = 480; q.tilt = 0;
      const b = hb.F.balloons[0]; b.x = 480; b.y = y0; b.vx = 0; b.vy = 40; b.armed = true;
      hb.startCharge(0); q.charge = f * T.chargeTime; hb.releaseHit(0);
      return air(b.vy);
    };
    const small = at(0.05), half = at(0.5), full = at(1);
    return { bump, small, half, full, regularFull: hb.hitPower(1, p), regularMax: T.maxPower, regularMin: T.minPower };
  });
  check("a full charge keeps a balloon up at least 1.8 times as long as a plain bump", hang.full >= 1.8 * hang.bump, hang);
  check("charges scale between the bump and the full charge, never below the bump", hang.small >= hang.bump - 0.05 && hang.half >= hang.small && hang.half <= hang.full && hang.full >= hang.half, hang);
  check("the regular match's hit power is unchanged", hang.regularMax === 800 && hang.regularMin === 150 && hang.regularFull > 0 && hang.regularFull <= 800, hang);
  // No cap on the charge in FOREVER: a longer hold always hits harder; a very long hold stays finite and the balloon returns.
  const uncapped = await page.evaluate(() => {
    const hb = window.__HB, T = hb.T, F = hb.F;
    const shoot = (hold) => {
      hb.startForever(); hb.pause(); F.nextAt = 1e9;
      const q = hb.players[0]; q.x = 480; q.tilt = 0;
      const b = F.balloons[0]; b.x = 480; b.y = hb.PAW_Y - 70; b.vx = 0; b.vy = 40; b.armed = true;
      hb.startCharge(0); q.charge = hold; hb.releaseHit(0);
      return { vy: b.vy, b };
    };
    const full = shoot(T.chargeTime).vy, two = shoot(2).vy, four = shoot(4).vy;
    // the aim arrow: length grows with the hold and passes the old truss stop
    const arrow = (hold) => {
      hb.startForever(); hb.pause(); F.nextAt = 1e9;
      const q = hb.players[0]; q.x = 480; q.tilt = 0;
      const b = F.balloons[0]; b.x = 480; b.y = hb.PAW_Y - 70; b.vx = 0; b.vy = 40; b.armed = true; hb.foreverFocus();
      const a = hb.aimLine(q, hold / T.chargeTime);
      return { y1: a.y1, inReach: a.inReach };
    };
    const a2 = arrow(2), a4 = arrow(4);
    const long = shoot(30), longVy = long.vy;
    let i = 0, minY = 1e9; const b = long.b;
    while (hb.S.screen === "play" && i++ < 30 * 1200) { hb.update(1 / 30); minY = Math.min(minY, b.y); }
    return { full, two, four, a2, a4, ceilingY: T.ceilingY, longVy, finite: Number.isFinite(longVy) && Number.isFinite(b.x + b.y), minY: Math.round(minY), ended: hb.S.screen === "fend" };
  });
  check("the power keeps rising past the old full charge: 2 s hits harder than a full charge, 4 s harder than 2 s", uncapped.two < uncapped.full && uncapped.four < uncapped.two, uncapped);
  check("the aim arrow grows with the hold and runs past the old ceiling stop", uncapped.a2.inReach && uncapped.a4.y1 < uncapped.a2.y1 && uncapped.a4.y1 < uncapped.ceilingY - 100, uncapped);
  check("a 30 second hold gives a finite speed and the balloon comes back down and ends the run", uncapped.finite && uncapped.ended && uncapped.minY < uncapped.ceilingY, uncapped);
  const reg2 = await page.evaluate(() => {
    const hb = window.__HB, T = hb.T; hb.startMatch();
    const p = hb.players[0];
    return { a: hb.hitPower(1, p), b: hb.hitPower(1.0, p), over: hb.hitPower(5, p), max: T.maxPower };
  });
  check("the regular match's charge is still capped at the full charge", reg2.over === reg2.a && reg2.a <= reg2.max, reg2);
  // Walk speed: 6% faster for each balloon after the first, up to 1.8 times; the regular match is unchanged.
  const walk = await page.evaluate(() => {
    const hb = window.__HB, F = hb.F, T = hb.T;
    hb.startForever(); hb.pause(); F.nextAt = 1e9;
    const mk = (n) => { while (F.balloons.length < n) F.balloons.push({ x: 480, y: 100, vx: 0, vy: 0, phase: 0, armed: false }); F.balloons.length = n; return hb.walkSpeedNow(); };
    const s1 = mk(1), s5 = mk(5), s20 = mk(20), s40 = mk(40);
    // the walk itself, from the real step: 1 s of walking right at balloon 1 and at balloon 5
    const dist = (n) => { mk(n); F.balloons.forEach((b) => { b.y = 100; b.vy = 0; b.armed = false; }); const q = hb.players[0]; q.x = 100; q.walkTarget = 900; hb.update(0.25); return q.x - 100; };
    const d1 = dist(1), d5 = dist(5);
    hb.startMatch();
    return { base: T.walkSpeed, s1, s5, s20, s40, d1, d5, reg: hb.walkSpeedNow() };
  });
  check("walk speed at balloon 5 is higher than at balloon 1, and the walk itself is faster", walk.s5 > walk.s1 && Math.abs(walk.s1 - walk.base) < 1e-6 && Math.abs(walk.s5 - walk.base * 1.24) < 1e-6 && walk.d5 > walk.d1, walk);
  check("walk speed is capped at 1.8 times at 20 balloons and beyond", Math.abs(walk.s20 - walk.base * 1.8) < 1e-6 && walk.s40 === walk.s20, walk);
  check("the regular match's walk speed is unchanged", walk.reg === walk.base && walk.base === 320, walk);

  // Space works as the regular keyboard swing
  const keySwing = await page.evaluate(() => {
    const hb = window.__HB; hb.startForever(); hb.pause();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    const c = hb.players[0].charging;
    window.dispatchEvent(new KeyboardEvent("keyup", { key: " " }));
    return c;
  });
  check("Space holds the swing in FOREVER, as in the regular match", keySwing === true, keySwing);

  // No ceiling in FOREVER; a balloon that leaves the top comes back down and is not shown while off screen.
  const sky = await page.evaluate(() => {
    const hb = window.__HB, F = hb.F, T = hb.T;
    hb.startForever(); hb.pause(); F.nextAt = 1e9;
    const b = F.balloons[0]; b.x = 480; b.y = 100; b.vx = 0; b.vy = -900; b.armed = false;
    hb.players[0].x = 100;
    let minY = 1e9, offScreen = false, onScreenWhileOff = false, backDown = false, i = 0;
    while (i++ < 120 * 60 && hb.S.screen === "play") {
      hb.update(1 / 120);
      minY = Math.min(minY, b.y);
      if (!hb.foreverOnScreen(b)) offScreen = true;
      if (offScreen && hb.foreverOnScreen(b) && b.vy > 0) { backDown = true; break; }
    }
    return { minY: Math.round(minY), ceilingY: T.ceilingY, offScreen, backDown };
  });
  check("there is no ceiling in FOREVER: a balloon can go above the old ceiling", sky.minY < sky.ceilingY - 20, sky);
  check("an off-screen balloon comes back down", sky.offScreen && sky.backDown, sky);
  const hidden = await page.evaluate(async () => {
    const hb = window.__HB, F = hb.F;
    hb.startForever(); hb.pause(); F.nextAt = 1e9;
    const b = F.balloons[0]; b.x = 480; b.y = hb.visibleTopY() - 400; b.vy = 0; b.vx = 0;
    window.__texts.length = 0;
    return hb.foreverOnScreen(b);
  });
  check("a balloon above the top of the screen counts as off screen (nothing is drawn for it)", hidden === false, hidden);
  // the regular match keeps its ceiling
  const regCeil = await page.evaluate(() => {
    const hb = window.__HB;
    hb.startMatch();
    const ball = hb.ball; ball.live = true; ball.x = 480; ball.y = hb.T.ceilingY + 30; ball.vx = 0; ball.vy = -900;
    let minY = 1e9;
    for (let i = 0; i < 240; i++) { hb.update(1 / 120); minY = Math.min(minY, ball.y); }
    return { forever: !!hb.S.forever, minY: Math.round(minY), ceilingY: hb.T.ceilingY };
  });
  check("the regular match still has its ceiling", !regCeil.forever && regCeil.minY >= regCeil.ceilingY - 2, regCeil);

  // 5. The run ends on the first floor touch, and the card shows the count and the best.
  const endState = await page.evaluate(() => {
    const hb = window.__HB, F = hb.F;
    localStorage.removeItem(hb.FOREVER_KEYS.best);
    hb.startForever(); hb.pause();
    F.best = 0;
    hb.players[0].x = 100;
    for (let k = 0; k < 3; k++) { F.balloons.forEach((b) => { b.y = 200; b.vy = 0; b.armed = true; }); F.nextAt = F.t; hb.update(1 / 60); }
    // three balloons in the air; now one drops far from him
    const n = F.balloons.length;
    F.balloons.forEach((b) => { b.y = 250; b.vy = 0; b.vx = 0; b.armed = true; });
    F.balloons[0].x = 800; F.balloons[0].y = hb.T.floorY - hb.T.balloonRadius - 1; F.balloons[0].vy = 200;
    hb.update(1 / 60);
    return { n, screen: hb.S.screen, count: F.count, best: F.best, stored: localStorage.getItem(hb.FOREVER_KEYS.best) };
  });
  check("the run ends the moment a balloon touches the floor", endState.screen === "fend", endState);
  check("the count is how many balloons were in play", endState.count === endState.n && endState.n >= 3, endState);
  check("the best is kept on this device", endState.best === endState.count && endState.stored === String(endState.count), endState);
  await page.evaluate(() => { window.__HB.pause = null; });
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.__HB && window.__HB.F);
  const kept = await page.evaluate(() => ({ best: window.__HB.F.best, unlocked: window.__HB.F.unlocked }));
  check("after a reload the best and the unlock are still there", kept.best === endState.count && kept.unlocked === true, kept);

  // A shorter run does not lower the best.
  await page.evaluate(() => { const hb = window.__HB; hb.startForever(); const b = hb.F.balloons[0]; b.x = 800; b.y = hb.T.floorY; b.vy = 100; });
  await sleep(400);
  const second = await page.evaluate(() => ({ screen: window.__HB.S.screen, count: window.__HB.F.count, best: window.__HB.F.best }));
  t = await texts();
  check("a worse run keeps the better best", second.screen === "fend" && second.count === 1 && second.best === kept.best, second);
  check("the end card shows numbers and PLAY AGAIN / Back to the party, nothing else", t.includes(String(second.count)) && t.includes(String(second.best)) && t.includes("PLAY AGAIN") && t.includes("Back to the party") && t.every((w) => ["PLAY AGAIN", "Back to the party", String(second.count), String(second.best)].includes(w)), t);

  // 6. Space and Enter never skip the end card.
  await page.keyboard.press("Space"); await page.keyboard.press("Enter"); await sleep(200);
  check("Space and Enter do not dismiss the end card", await page.evaluate(() => window.__HB.S.screen === "fend" && !window.__HB.S.ended && !window.__HB.S.cut));
  check("nothing advances by itself", await (async () => { await sleep(1500); return page.evaluate(() => window.__HB.S.screen === "fend") && ended.length === 0; })(), ended);

  // 7. PLAY AGAIN starts a new FOREVER run.
  await click(await page.evaluate(() => window.__HB.LOSS_AGAIN));
  await sleep(200);
  const again = await page.evaluate(() => ({ forever: window.__HB.S.forever, screen: window.__HB.S.screen, n: window.__HB.F.balloons.length }));
  check("PLAY AGAIN starts a new FOREVER run with 1 balloon", again.forever && again.screen === "play" && again.n === 1 && ended.length === 0, again);

  // 8. GIVE UP (Back to the party) returns exactly the same result as the regular match's.
  await page.evaluate(() => { const hb = window.__HB; const b = hb.F.balloons[0]; b.x = 800; b.y = hb.T.floorY; b.vy = 100; });
  await sleep(400);
  await page.evaluate(() => { document.querySelector("canvas"); });
  await click(await page.evaluate(() => window.__HB.LOSS_GIVEUP));
  for (let i = 0; i < 80 && !ended.length; i++) await sleep(100);
  const r = ended[0];
  check("GIVE UP returns exactly { won:false, passed:true, points:0 }", !!r && JSON.stringify(r) === JSON.stringify({ won: false, passed: true, points: 0 }), r);

  // 9. The regular match is as it was.
  await page.waitForFunction(() => window.__HB && window.__HB.S.screen === "title", { timeout: 5000 });
  const reg = await page.evaluate(() => {
    const hb = window.__HB;
    hb.pressButton();
    return { forever: !!hb.S.forever, T: { gravity: hb.T.gravity, drift: hb.T.drift, winScore: hb.T.winScore, minPower: hb.T.minPower, maxPower: hb.T.maxPower, chargeTime: hb.T.chargeTime, rallyMul: hb.S.rallyMul }, screen: hb.S.screen };
  });
  check("a regular match after FOREVER is the regular match", !reg.forever && reg.T.gravity === 140 && reg.T.drift === 40 && reg.T.winScore === 5 && reg.T.minPower === 150 && reg.T.maxPower === 800 && reg.T.chargeTime === 1.7 && reg.T.rallyMul === 1, reg);
  t = await texts();
  check("the regular court still shows Squatch and Robot", t.includes("Squatch") && t.includes("Robot"), t);
  // ?unlock=1 counts only together with shot=1
  const p2 = await browser.newPage();
  await p2.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
  await p2.goto(`http://127.0.0.1:${port}/hit-balloon.html?unlock=1`, { waitUntil: "networkidle0" });
  check("?unlock=1 alone does not unlock FOREVER", await p2.evaluate(() => localStorage.getItem("ssq.hitBalloon.forever.unlocked") === null));
  const p3 = await browser.newPage();
  await p3.goto(`http://127.0.0.1:${port}/hit-balloon.html?unlock=1&shot=1&cut=0`, { waitUntil: "networkidle0" });
  check("?unlock=1&shot=1 unlocks FOREVER", await p3.evaluate(() => window.__HB && window.__HB.F.unlocked === true));
  // the dashed height line is hidden in FOREVER and still drawn in the regular match (a fresh page whose own loop keeps drawing)
  const p4 = await browser.newPage();
  await p4.evaluateOnNewDocument(() => {
    window.__dash = 0;
    const proto = CanvasRenderingContext2D.prototype, sld = proto.setLineDash;
    proto.setLineDash = function (a) { if (a && a[0] === 22 && a[1] === 16) window.__dash++; return sld.call(this, a); };
  });
  await p4.goto(`http://127.0.0.1:${port}/hit-balloon.html?unlock=1&shot=1&cut=0`, { waitUntil: "networkidle0" });
  await p4.waitForFunction(() => window.__HB && window.__HB.F);
  await p4.evaluate(() => { window.__HB.startForever(); window.__dash = 0; });
  await sleep(400);
  const dashF = await p4.evaluate(() => window.__dash);
  await p4.evaluate(() => { window.__HB.startMatch(); window.__dash = 0; });
  await sleep(400);
  const dashR = await p4.evaluate(() => window.__dash);
  check("FOREVER draws no dashed height line", dashF === 0, { dashF, dashR });
  check("the regular match still draws the dashed height line", dashR > 0, { dashF, dashR });
  // 10. Sounds in FOREVER (main's HB_SFX): the boop when Squatch bumps a balloon, the buzz when one touches the floor and
  // the run ends. No swish (no swing button) and no chime (no points). The robot dance can never start: there is no robot,
  // so two taps where its stomach would be do nothing and cause no page error.
  const p5 = await browser.newPage();
  const p5errors = [];
  p5.on("pageerror", (e) => p5errors.push(String(e && e.message ? e.message : e)));
  await p5.setViewport({ width: 1100, height: 800, deviceScaleFactor: 1 });
  await p5.goto(`http://127.0.0.1:${port}/hit-balloon.html?unlock=1&shot=1&cut=0`, { waitUntil: "networkidle0" });
  await p5.waitForFunction(() => window.__HB && window.__HB.F && window.hbDance && Array.isArray(window.hbSfx));
  await p5.evaluate(() => { window.__HB.startForever(false); window.__HB.F.nextAt = 1e9; });
  await p5.keyboard.press("Shift");                         // the first key: sound may start (the page's own rule)
  await sleep(150);
  const sfxFrom = await p5.evaluate(() => window.hbSfx.length);
  const waitP5 = async (fn, arg, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await p5.evaluate(fn, arg)) return true; await sleep(60); } return false; };
  await p5.evaluate(() => { const hb = window.__HB, b = hb.F.balloons[0]; hb.players[0].x = 480; b.x = 480; b.y = hb.PAW_Y - 100; b.vx = 0; b.vy = 60; b.armed = true; });
  const booped = await waitP5((n) => window.hbSfx.slice(n).some((e) => e.name === "boop"), sfxFrom);
  check("FOREVER: Squatch's bump makes the boop", booped && (await p5.evaluate(() => window.__HB.F.hits)) >= 1, await p5.evaluate((n) => window.hbSfx.slice(n), sfxFrom));
  // two quick taps where the robot's stomach would be
  const tum = await p5.evaluate(() => window.hbDance.stomach());
  await p5.mouse.click(tum.x, tum.y); await sleep(180); await p5.mouse.click(tum.x, tum.y);
  await sleep(500);
  const afterTaps = await p5.evaluate(() => ({ dance: window.hbDance.on(), song: window.hbDance.song(), screen: window.__HB.S.screen, forever: window.__HB.S.forever }));
  check("FOREVER: two taps on the robot's stomach spot start no dance", !afterTaps.dance && afterTaps.song === null && afterTaps.forever, afterTaps);
  check("FOREVER: the stomach taps cause no page error", p5errors.length === 0, p5errors);
  // a balloon touches the floor, far from Squatch: the run ends with the buzz
  const floorFrom = await p5.evaluate(() => window.hbSfx.length);
  await p5.evaluate(() => { const hb = window.__HB; hb.players[0].x = 120; hb.players[0].walkTarget = null; hb.F.balloons.forEach((b) => { b.x = 820; b.y = hb.T.floorY - hb.T.balloonRadius - 4; b.vx = 0; b.vy = 200; b.armed = false; }); });
  const buzzed = await waitP5((n) => window.hbSfx.slice(n).some((e) => e.name === "buzz"), floorFrom);
  const fEnd = await p5.evaluate((n) => ({ screen: window.__HB.S.screen, list: window.hbSfx.slice(n).map((e) => e.name) }), floorFrom);
  check("FOREVER: the floor touch ends the run with the buzz", buzzed && fEnd.screen === "fend" && fEnd.list.join() === "buzz", fEnd);
  const allF = await p5.evaluate((n) => window.hbSfx.slice(n).map((e) => e.name), sfxFrom);
  check("FOREVER: no swish and no chime", !allF.includes("swish") && !allF.includes("chime"), allF);
  check("FOREVER: no page error anywhere in the run", p5errors.length === 0, p5errors);
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
if (fails.length) { console.log("Failed: " + fails.join(", ")); process.exit(1); }
console.log("hit-balloon FOREVER checks passed");
