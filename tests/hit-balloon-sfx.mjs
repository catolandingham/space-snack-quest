/**
 * Hit Balloon's sound effects (Brian 2026-12-08, "Sound effects (Recommended)": "a soft boop when the balloon is hit, a
 * swish on a swing, a little chime on a point, a low buzz on a miss"). Made in the page with Web Audio, no sound files.
 * Every effect that plays is listed in the page's window.hbSfx. Judged with real clicks and keys:
 *   - nothing sounds (and no audio clock is made) before the player's first tap or key, even while the robot plays;
 *   - a swing makes a swish (a miss too), a hit makes a boop (a little higher when held longer), a point makes the
 *     buzz (the miss) and then the chime (Squatch's goes up, the robot's is lower and goes down);
 *   - nothing sounds during the robot dance, or after the match is over;
 *   - the sounds, rendered offline, stay quiet and never clip, and use no sound files;
 *   - inside the party's frame (?beat=party:P6, TALK · robot) they work, at the lower party level, and the frame's
 *     audio clock is closed when the frame goes.
 *   SSQ_PORT_OFFSET=5300 node tests/hit-balloon-sfx.mjs
 */
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { root, PORT_OFFSET, startGame, sleep } from "./game-page.mjs";
import { chromePath } from "./chrome-path.mjs";

let puppeteer;
try {
  puppeteer = (await import("puppeteer-core")).default;
} catch {
  console.error("puppeteer-core is not installed, so the Hit Balloon sound test cannot start. From the repo root: npm install");
  process.exit(1);
}
const chrome = chromePath();
if (!existsSync(chrome)) {
  console.error(`Chrome was not found at ${chrome}.`);
  process.exit(1);
}

const fails = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(name);
};

const HTML = readFileSync(join(root, "hit-balloon.html"), "utf8");
check("the effects use no sound files (no new .mp3, .wav or .ogg named in the page besides the dance song)", (HTML.match(/['"][^'"]+\.(mp3|wav|ogg|m4a)['"]/g) || []).every((s) => s.includes("binary-solo.mp3")));

const SONG = readFileSync(join(root, "music", "binary-solo.mp3"));
const port = 8817 + PORT_OFFSET;
const server = createServer((req, res) => {
  const path = new URL(req.url || "/", "http://127.0.0.1").pathname;
  if (path === "/hit-balloon.html") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(readFileSync(join(root, "hit-balloon.html")));
    return;
  }
  if (path === "/music/binary-solo.mp3") {
    res.writeHead(200, { "content-type": "audio/mpeg", "content-length": SONG.length, "accept-ranges": "bytes" });
    res.end(SONG);
    return;
  }
  res.writeHead(404);
  res.end();
});
await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));

// Every page and frame: how many audio clocks were made, and the clocks themselves.
const RECORD = () => {
  window.hbClocks = [];
  const AC = window.AudioContext;
  window.AudioContext = function (...a) {
    const c = new AC(...a);
    window.hbClocks.push(c);
    return c;
  };
  window.AudioContext.prototype = AC.prototype;
};
const names = (frame, from = 0) => frame.evaluate((from) => window.hbSfx.slice(from).map((e) => e.name), from);
const count = (frame) => frame.evaluate(() => window.hbSfx.length);
async function taps(page, at, n = 2, gap = 180) {
  for (let i = 0; i < n; i++) {
    if (i) await sleep(gap);
    await page.mouse.click(at.x, at.y);
  }
}
async function waitFor(frame, fn, arg, ms = 9000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await frame.evaluate(fn, arg)) return true;
    await sleep(80);
  }
  return false;
}

// The robot is allowed to miss its own serve (its play has some error built in), so a single serve is not sure to
// give a hit. Serve up to `tries` times and report whether any serve gave a boop.
async function robotServeBoop(frame, serve, tries = 4) {
  for (let i = 0; i < tries; i++) {
    const n = await frame.evaluate(() => window.hbSfx.length);
    await frame.evaluate(serve);
    if (await waitFor(frame, (n) => window.hbSfx.slice(n).some((e) => e.name === "boop"), n, 6000)) return true;
  }
  return false;
}

const browser = await puppeteer.launch({ executablePath: chrome, headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
  await page.evaluateOnNewDocument(RECORD);
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(`http://127.0.0.1:${port}/hit-balloon.html?shot=1&cut=0`, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.__HB && window.hbDance && Array.isArray(window.hbSfx));

  // ---------- the sounds themselves, rendered offline ----------
  const levels = await page.evaluate(async () => {
    const out = {};
    const render = async (fn) => {
      const c = new OfflineAudioContext(1, 44100 * 1.2, 44100),
        g = c.createGain();
      g.gain.value = HB_SFX_LEVEL.alone;
      g.connect(c.destination);
      fn({ c, o: g });
      const d = (await c.startRendering()).getChannelData(0);
      let peak = 0,
        sum = 0,
        nan = 0,
        first = 0;
      for (let i = 0; i < d.length; i++) {
        if (!Number.isFinite(d[i])) nan++;
        peak = Math.max(peak, Math.abs(d[i]));
        sum += d[i] * d[i];
      }
      first = Math.abs(d[0]);
      // where it ends: the last sample above -60 dB
      let last = d.length - 1;
      while (last > 0 && Math.abs(d[last]) < 0.001) last--;
      return { peak: +peak.toFixed(4), rms: +Math.sqrt(sum / d.length).toFixed(4), nan, first, seconds: +(last / 44100).toFixed(2) };
    };
    out.boopSoft = await render((A) => HB_SFX.boop(A, 0.01, 0));
    out.boopHard = await render((A) => HB_SFX.boop(A, 0.01, 1));
    out.swish = await render((A) => HB_SFX.swish(A, 0.01));
    out.chimeSquatch = await render((A) => HB_SFX.chime(A, 0.01, 0));
    out.chimeRobot = await render((A) => HB_SFX.chime(A, 0.01, 1));
    out.buzz = await render((A) => HB_SFX.buzz(A, 0.01));
    out.all = await render((A) => ["boop", "swish", "chime", "buzz"].forEach((n) => HB_SFX[n](A, 0.01, 1)));
    out.level = HB_SFX_LEVEL;
    return out;
  });
  console.log("levels (peak, rms, seconds; at the page level " + levels.level.alone + "):", JSON.stringify(levels));
  const each = ["boopSoft", "boopHard", "swish", "chimeSquatch", "chimeRobot", "buzz"];
  check("every sound renders, with no bad samples and silent at its first sample", each.every((k) => levels[k].nan === 0 && levels[k].peak > 0.005 && levels[k].first < 0.001), levels);
  check("every sound stays quiet: its peak is under 0.25 (about -12 dB) at the page level", each.every((k) => levels[k].peak < 0.25), levels);
  check("all four at once still never clip (peak under 0.5)", levels.all.peak < 0.5, levels.all);
  check("every sound is short (the boop and swish under 0.3 s, the chime and buzz under 0.8 s)", ["boopSoft", "boopHard", "swish"].every((k) => levels[k].seconds < 0.3) && ["chimeSquatch", "chimeRobot", "buzz"].every((k) => levels[k].seconds < 0.8), levels);
  check("the party level is lower than the page's own", levels.level.party < levels.level.alone && levels.level.party > 0, levels.level);

  // ---------- nothing before the first input ----------
  await page.evaluate(() => (window.__HB.startMatch(), window.__HB.serve(1)));
  const robotHit = await waitFor(page, () => !!window.__HB.S.lastHit && window.__HB.S.lastHit.i === 1);
  await page.evaluate(() => {
    window.__HB.S.reason = "floor";
    window.__HB.scorePoint(1);
  });
  await sleep(300);
  const quiet = await page.evaluate(() => ({ sfx: window.hbSfx.length, clocks: window.hbClocks.length }));
  check("before the first tap or key: the robot hits and a point is scored, and nothing sounds (no audio clock is made)", robotHit && quiet.sfx === 0 && quiet.clocks === 0, { robotHit, quiet });

  // ---------- a swing (the first tap): a swish ----------
  await page.evaluate(() => window.__HB.serve(1));
  await sleep(200);
  const away = await page.evaluate(() => window.__HB.pagePoint(300, 200));
  await page.mouse.move(away.x, away.y);
  await page.mouse.down();
  await sleep(120);
  await page.mouse.up();
  await sleep(150);
  const first = await page.evaluate(() => ({ list: window.hbSfx.map((e) => e.name), clocks: window.hbClocks.length, state: window.hbClocks[0] && window.hbClocks[0].state, level: window.hbSfx[0] && window.hbSfx[0].level }));
  check("the first tap makes the audio clock, and it runs", first.clocks === 1 && first.state === "running", first);
  check("a swing that misses (not his turn) makes a swish, and only a swish", first.list.join() === "swish", first);
  check("on its own page the effects play at the page level (0.5)", first.level === 0.5, first);

  // ---------- a hit: a boop (and the swing's swish) ----------
  async function serveHit(holdMs) {
    await page.evaluate(() => window.__HB.serve(0));
    await sleep(150);
    const n = await count(page);
    const aim = await page.evaluate(() => {
      const p = window.__HB.players[0];
      return window.__HB.pagePoint(p.x + 60, 150);
    });
    await page.mouse.move(aim.x, aim.y);
    await page.mouse.down();
    await sleep(holdMs);
    await page.mouse.up();
    await sleep(120);
    return page.evaluate((n) => ({ list: window.hbSfx.slice(n).map((e) => e.name), boop: window.hbSfx.slice(n).find((e) => e.name === "boop"), hit: window.__HB.S.lastHit }), n);
  }
  const soft = await serveHit(120);
  check("a hit makes a boop, with the swing's swish", soft.list.includes("boop") && soft.list.includes("swish") && soft.hit && soft.hit.i === 0, soft);
  const hard = await serveHit(900);
  check("a harder hit's boop is pitched higher (it carries how long the swing was held)", hard.boop && soft.boop && hard.boop.arg > soft.boop.arg, [soft.boop, hard.boop]);

  // ---------- the robot's hit: a boop ----------
  let n = await count(page);
  const robotBoop = await robotServeBoop(page, () => window.__HB.serve(1));
  check("the robot's hit makes a boop too", robotBoop, await names(page, n));

  // ---------- a point: the buzz, then the chime ----------
  // The robot serves and Squatch does nothing: the point ends (the balloon on the floor, or a serve short of the line).
  await page.evaluate(() => (window.__HB.S.score = [0, 0]));
  n = await count(page);
  await page.evaluate(() => window.__HB.serve(1));
  const fell = await waitFor(page, (n) => window.hbSfx.slice(n).some((e) => e.name === "buzz"), n, 15000);
  await sleep(100);
  const realPoint = await page.evaluate((n) => ({ list: window.hbSfx.slice(n).map((e) => e.name + (e.name === "chime" ? ":" + e.arg : "")), winner: window.__HB.S.pointWinner, reason: window.__HB.S.reason }), n);
  check("a point in play: the low buzz (the miss), then the winner's chime", fell && realPoint.list.slice(-2).join() === "buzz,chime:" + realPoint.winner, realPoint);
  n = await count(page);
  await page.evaluate(() => {
    window.__HB.serve(0);
    window.__HB.S.reason = "floor";
    window.__HB.scorePoint(1);
  });
  await sleep(60);
  check("the robot's point: the buzz, then the robot's chime", (await page.evaluate((n) => window.hbSfx.slice(n).map((e) => e.name + (e.name === "chime" ? ":" + e.arg : "")).join(), n)) === "buzz,chime:1");
  n = await count(page);
  await page.evaluate(() => {
    window.__HB.serve(1);
    window.__HB.S.reason = "floor";
    window.__HB.scorePoint(0);
  });
  await sleep(60);
  check("Squatch's point: the buzz, then his own chime (a different, higher one)", (await page.evaluate((n) => window.hbSfx.slice(n).map((e) => e.name + (e.name === "chime" ? ":" + e.arg : "")).join(), n)) === "buzz,chime:0");

  // ---------- the robot dance: nothing sounds ----------
  // (the robot may be walking: the stomach is found again just before each pair of taps, up to three tries)
  for (let i = 0; i < 3 && !(await page.evaluate(() => window.hbDance.on())); i++) {
    await page.evaluate(() => ((window.__HB.S.score = [0, 0]), window.__HB.serve(1), (window.hbDanceSeconds = 2.5)));
    await sleep(700);
    await taps(page, await page.evaluate(() => window.hbDance.stomach()), 2, 150);
  }
  check("two taps on the robot's stomach start the dance", await page.evaluate(() => window.hbDance.on()));
  n = await count(page);
  await page.keyboard.down("Space");
  await sleep(200);
  await page.keyboard.up("Space");
  await page.mouse.move(away.x, away.y);
  await page.mouse.down();
  await sleep(150);
  await page.mouse.up();
  await page.evaluate(() => {
    window.__HB.S.reason = "floor";
    window.__HB.scorePoint(0);
    window.__HB.releaseHit(1);
  });
  await sleep(400);
  check("during the robot dance nothing sounds (Space, a tap, even a point or a swing called straight)", (await count(page)) === n, await names(page, n));
  await page.waitForFunction(() => !window.hbDance.on(), { timeout: 8000 });
  await page.evaluate(() => (window.__HB.S.score = [0, 0], window.__HB.serve(0)));
  await sleep(100);
  n = await count(page);
  await page.keyboard.down("Space");
  await sleep(150);
  await page.keyboard.up("Space");
  await sleep(100);
  check("after the dance, a swing (Space) sounds again", (await names(page, n)).includes("swish"), await names(page, n));

  // ---------- the match over: nothing sounds ----------
  // (the page on its own starts a new game once one is over; the old one is held here to call it after its end)
  await page.evaluate(() => {
    window.hbOld = window.__HB;
    window.__HB.S.score = [1, 5];
    window.__HB.S.screen = "end";
    window.__HB.passGame();
  });
  n = await count(page);
  await page.evaluate(() => {
    const o = window.hbOld;
    o.S.reason = "floor";
    o.scorePoint(0);
    o.players[0].charging = true;
    o.releaseHit(0);
  });
  await sleep(200);
  check("after the match is over nothing sounds", (await count(page)) === n, await names(page, n));
  check("no page errors on its own", errors.length === 0, errors);
  await page.close();
} catch (e) {
  check("the page on its own ran", false, String(e && e.stack ? e.stack : e));
}
await browser.close();
server.close();

// ---------- the party's frame (?beat=party:P6, TALK · robot) ----------
{
  const g = await startGame({ port: 9398, name: "hit-balloon-sfx" });
  const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
  const { page, errors } = await g.open("?beat=party:P6", PHONE, (p) => p.evaluateOnNewDocument(RECORD));
  await page.evaluate(() => (window.__ss.op.taught = new Set(["party-stare"])));
  await sleep(1400);
  const hall = await import(join(root, "src", "modules", "party-hall.js"));
  await page.evaluate((a) => {
    const p = window.__ss.op.ch1PartyNow;
    Object.values(p.people).forEach((q) => ((q.task = ""), (q.wait = 9999)));
    Object.assign(p.oct, { mode: "snacks" });
    Object.assign(p.people["octopus-guest"], { x: a[0], y: a[1], task: "octopus" });
  }, [hall.OCTOPUS_SNACKS.x, hall.OCTOPUS_SNACKS.y]);
  const at = await page.evaluate(() => {
    const p = window.__ss.op.ch1PartyNow.people.robot;
    return { x: p.x - 66, y: p.y + 6 };
  });
  await page.evaluate((a) => ((window.__ss.op.sq.x = a.x), (window.__ss.op.sq.y = a.y)), at);
  const act = async () => page.evaluate(() => (window.__ss.op.act ? window.__ss.op.act.verb + (window.__ss.op.act.cap ? " · " + window.__ss.op.act.cap : "") : ""));
  for (let i = 0; i < 30 && (await act()) !== "TALK · robot"; i++) await sleep(100);
  g.check("the party: TALK · robot is up", (await act()) === "TALK · robot", await act());
  await page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
  for (let i = 0; i < 30 && !(await page.evaluate(() => window.__ss.op.cur && window.__ss.op.cur.k === "bub")); i++) await sleep(100);
  await page.evaluate(() => window.__ss.opTap());
  await page.waitForSelector("#ssq-hit-balloon", { timeout: 5000 });
  let fr = null;
  for (let i = 0; i < 80 && !fr; i++) {
    fr = page.frames().find((f) => f.url().includes("hit-balloon.html")) || null;
    fr || (await sleep(100));
  }
  await fr.waitForFunction(() => window.hbDance && Array.isArray(window.hbSfx), { timeout: 8000 });
  // the robot serves and hits before any tap in the frame: nothing
  await fr.evaluate(() => window.hbDance.serve(1));
  await sleep(2500);
  const before = await fr.evaluate(() => ({ sfx: window.hbSfx.length, clocks: window.hbClocks.length, robotCharge: window.hbDance.state().robot }));
  g.check("in the party's frame: before a tap in the frame nothing sounds", before.sfx === 0 && before.clocks === 0, before);
  // a tap (a swing) in the frame, with the game's sound button off (its start): nothing
  const aim = await fr.evaluate(() => {
    const c = document.getElementById("hit-balloon").getBoundingClientRect();
    return { x: c.left + c.width * 0.3, y: c.top + c.height * 0.2 };
  });
  async function swing() {
    await fr.evaluate(() => window.hbDance.serve(1));
    await sleep(100);
    await page.mouse.move(aim.x, aim.y);
    await page.mouse.down();
    await sleep(120);
    await page.mouse.up();
    await sleep(200);
  }
  g.check("the party starts with the game's sound off", (await page.evaluate(() => window.__ss.soundState())) === "muted");
  await swing();
  const muted = await fr.evaluate(() => ({ sfx: window.hbSfx.length, clocks: window.hbClocks.length }));
  g.check("in the party's frame: with the game's sound off, a swing makes no sound", muted.sfx === 0, muted);
  await page.evaluate(() => window.__ss.soundToggle());
  g.check("the game's sound button on", (await page.evaluate(() => window.__ss.soundState())) !== "muted");
  await swing();
  const one = await fr.evaluate(() => ({ list: window.hbSfx.map((e) => e.name), level: window.hbSfx[0] && window.hbSfx[0].level, state: window.hbClocks[0] && window.hbClocks[0].state }));
  g.check("in the party's frame: a swing makes a swish", one.list.includes("swish") && one.state === "running", one);
  g.check("in the party's frame: the effects play at the party level (0.3, under the band)", Math.abs(one.level - 0.3) < 0.001, one);
  // the robot's serve: a boop; Squatch lets it fall: the buzz and the robot's chime
  let n = await count(fr);
  const boop = await robotServeBoop(fr, () => window.hbDance.serve(1));
  g.check("in the party's frame: the robot's hit makes a boop", boop, await names(fr, n));
  n = await count(fr);
  const score0 = await fr.evaluate(() => window.hbDance.state().score);
  const fell = await waitFor(fr, (n) => window.hbSfx.slice(n).some((e) => e.name === "buzz"), n, 15000);
  await sleep(100);
  const score1 = await fr.evaluate(() => window.hbDance.state().score);
  const winner = score1[1] > score0[1] ? 1 : 0;
  g.check("in the party's frame: the point ends: the buzz, then the winner's chime", fell && (await fr.evaluate((n) => window.hbSfx.slice(n).map((e) => e.name + (e.name === "chime" ? ":" + e.arg : "")).slice(-2).join(), n)) === "buzz,chime:" + winner, [score0, score1, await names(fr, n)]);
  // the robot dance in the frame: nothing
  await fr.evaluate(() => ((window.hbDanceSeconds = 2), window.hbDance.serve(1)));
  await sleep(300);
  const stomach = await fr.evaluate(() => window.hbDance.stomach());
  await taps(page, stomach, 2, 200);
  g.check("in the party's frame: the dance starts", await fr.evaluate(() => window.hbDance.on()));
  n = await count(fr);
  await page.mouse.click(aim.x, aim.y);
  await sleep(1000);
  g.check("in the party's frame: nothing sounds during the dance", (await count(fr)) === n, await names(fr, n));
  await fr.waitForFunction(() => !window.hbDance.on(), { timeout: 8000 });
  // the frame goes: its audio clock is closed with it
  await page.evaluate(() => {
    const w = document.getElementById("ssq-hit-balloon").contentWindow;
    window.__hbFrameClock = w.hbClocks[0];
  });
  await fr.evaluate(() => window.parent.postMessage({ ssqHitBalloon: { won: false, score: [0, 5] } }, "*"));
  await sleep(500);
  const gone = await page.evaluate(() => ({ frame: !!document.getElementById("ssq-hit-balloon"), clock: window.__hbFrameClock ? window.__hbFrameClock.state : "none" }));
  g.check("the frame gone: its audio clock is closed, so nothing can sound after", !gone.frame && gone.clock === "closed", gone);
  g.check("no page errors in the party", errors.length === 0, errors);
  await page.close();
  if (fails.length) {
    console.error("Failed:", fails.join(", "));
    await g.browser.close().catch(() => {});
    process.exit(1);
  }
  await g.finish("hit-balloon-sfx");
}
