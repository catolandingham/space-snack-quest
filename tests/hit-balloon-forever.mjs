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
  check("the second balloon arrives about 20 seconds in", spawnTimes[0] >= 19 && spawnTimes[0] <= 21, spawnTimes);
  check("each new balloon comes sooner than the last", gaps.length >= 6 && gaps.slice(1).every((g, i) => g <= gaps[i] + 0.05) && gaps[gaps.length - 1] < gaps[0] / 2, gaps);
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
    out.speed = hb.FT.hitSpeed;
    return out;
  });
  check("Squatch hits a balloon by himself as it comes down in reach", auto.hits1 === 1 && auto.vyAfter < 0, auto);
  check("the hit is the same upward strength every time", Math.abs(auto.vyAfter + auto.speed) < 3, auto);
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

  // 4. No swing button: Space and aiming touches do nothing but walk him.
  const noSwing = await page.evaluate(() => {
    const hb = window.__HB;
    hb.startForever(); hb.pause();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    const charging = hb.players[0].charging;
    window.dispatchEvent(new KeyboardEvent("keyup", { key: " " }));
    return { charging, kspace: hb.keys.space };
  });
  check("Space does not start a swing in FOREVER", noSwing.charging === false, noSwing);
  await page.evaluate(() => { window.__HB.startForever(); });
  const pt = await page.evaluate(() => { const r = document.querySelector("canvas").getBoundingClientRect(); const hb = window.__HB; const p = hb.pagePoint(820, 140); return p; });
  await page.mouse.move(pt.x, pt.y); await page.mouse.down();
  const touch = await page.evaluate(() => ({ charging: window.__HB.players[0].charging, target: window.__HB.players[0].walkTarget }));
  await page.mouse.up();
  check("a touch up in the air walks him; it does not charge a swing", touch.charging === false && Math.abs(touch.target - 820) < 6, touch);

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
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
if (fails.length) { console.log("Failed: " + fails.join(", ")); process.exit(1); }
console.log("hit-balloon FOREVER checks passed");
