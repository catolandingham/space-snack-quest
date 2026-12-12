/**
 * The hidden robot dance in Hit Balloon (Brian 2026-12-07: "During hit balloon, if the player clicks robots stomach
 * twice then game pauses and robot does robot dance while this song plays"; the song is "Binary Solo"). Judged by what
 * happens, at phone size, with real taps and keys:
 *   - one tap on the robot's stomach starts nothing, and is not a walk, an aim or a swing;
 *   - two taps there within 0.6 s start the dance: the song plays, the balloon, the score and the clock freeze;
 *   - the robot's own picture moves (step, lift, tilt, turn) while the song plays; nothing new is written on screen;
 *   - Space and Enter do not skip it; when it ends, play goes on from where it stopped, and it can happen again;
 *   - inside the party's frame (?beat=party:P6, TALK · robot) it works the same, and the party's sound waits for it.
 * The song is cut short for the test with window.hbDanceSeconds.
 * The dance is the approved picture cut into parts (head, body, two arms, two legs): different poses at different beats,
 * every part still joined to the body in every pose (no gap at a seam), his plain picture at rest and when it ends.
 *   SSQ_PORT_OFFSET=5200 node tests/hit-balloon-robot-dance.mjs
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
  console.error("puppeteer-core is not installed, so the robot dance test cannot start. From the repo root: npm install");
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

const SONG = join(root, "music", "binary-solo.mp3");
check("the song's file is in music/", existsSync(SONG));
const song = readFileSync(SONG);
const port = 8811 + PORT_OFFSET;
const server = createServer((req, res) => {
  const path = new URL(req.url || "/", "http://127.0.0.1").pathname;
  if (path === "/hit-balloon.html") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(readFileSync(join(root, "hit-balloon.html")));
    return;
  }
  if (path === "/music/binary-solo.mp3") {
    res.writeHead(200, { "content-type": "audio/mpeg", "content-length": song.length, "accept-ranges": "bytes" });
    res.end(song);
    return;
  }
  res.writeHead(404);
  res.end();
});
await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));

// Every page and frame: the words drawn on canvases (to show nothing new is written) and the sounds started.
const RECORD = () => {
  window.hbTexts = [];
  window.hbPlayed = [];
  const fill = CanvasRenderingContext2D.prototype.fillText,
    stroke = CanvasRenderingContext2D.prototype.strokeText,
    play = HTMLMediaElement.prototype.play;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...a) {
    window.hbTexts.push([performance.now(), String(t)]);
    return fill.call(this, t, ...a);
  };
  CanvasRenderingContext2D.prototype.strokeText = function (t, ...a) {
    window.hbTexts.push([performance.now(), String(t)]);
    return stroke.call(this, t, ...a);
  };
  HTMLMediaElement.prototype.play = function () {
    window.hbPlayed.push(this.currentSrc || this.src);
    return play.call(this);
  };
};
const textsBetween = (frame, a, b) => frame.evaluate((a, b) => [...new Set(window.hbTexts.filter(([t]) => t >= a && t <= b).map(([, s]) => s))], a, b);
const now = (frame) => frame.evaluate(() => performance.now());

// Two real taps (mouse clicks: pointer events) `gap` ms apart at a page point.
// `at` is a point, or a function that reads the point again before each tap: the robot walks during a rally, so the
// second tap of a double tap is aimed at where his stomach is then, not where it was 0.2 s earlier.
async function taps(page, at, n = 2, gap = 180) {
  for (let i = 0; i < n; i++) {
    if (i) await sleep(gap);
    const p = typeof at === "function" ? await at() : at;
    await page.mouse.click(p.x, p.y);
  }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const browser = await puppeteer.launch({ executablePath: chrome, headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
try {
  // ---------- the page on its own ----------
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
  await page.evaluateOnNewDocument(RECORD);
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(`http://127.0.0.1:${port}/hit-balloon.html?shot=1&cut=0`, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.__HB && window.hbDance);
  const st = () => page.evaluate(() => window.hbDance.state());
  await page.evaluate(() => (window.__HB.startMatch(), window.__HB.serve(1)));
  await sleep(500);
  const stomachNow = () => page.evaluate(() => window.hbDance.stomach());
  let stomach = await stomachNow();

  // one tap: nothing new, and not a walk, an aim or a swing
  const before1 = await page.evaluate(() => ({ lastHit: window.__HB.S.lastHit || null, walk: window.__HB.players[0].walkTarget, tilt: window.__HB.players[0].tilt }));
  await taps(page, (stomach = await stomachNow()), 1);
  await sleep(100);
  const one = await page.evaluate(() => ({ on: window.hbDance.on(), charging: window.__HB.players[0].charging, swing: window.__HB.players[0].swing, lastHit: window.__HB.S.lastHit || null, walk: window.__HB.players[0].walkTarget, tilt: window.__HB.players[0].tilt }));
  check("one tap on the robot's stomach does not start the dance", !one.on, one);
  check("that tap is not an aim, a swing or a walk", !one.charging && one.swing <= 0 && same(one.lastHit, before1.lastHit) && one.walk === before1.walk && one.tilt === before1.tilt, [before1, one]);
  await sleep(800);
  check("a second tap 0.9 s later does not start it either", (await taps(page, await stomachNow(), 1), await sleep(100), !(await page.evaluate(() => window.hbDance.on()))));
  await sleep(800);

  // a tap somewhere else is still the game's: an aim and a charge
  const away = await page.evaluate(() => window.__HB.pagePoint(300, 200));
  await page.mouse.move(away.x, away.y);
  await page.mouse.down();
  const aimed = await page.evaluate(() => window.__HB.players[0].charging);
  await page.mouse.up();
  check("a tap away from the robot still aims and charges a swing", aimed);
  await page.evaluate(() => window.__HB.serve(1));
  await sleep(500);

  // two taps: the dance
  await page.evaluate(() => (window.hbDanceSeconds = 3));
  const tStart = await now(page);
  await taps(page, stomachNow, 2, 200);
  const on = await page.evaluate(() => window.hbDance.on());
  check("two taps on the stomach within 0.6 s start the dance", on);
  const frozen = await st();
  await sleep(150);
  const played = await page.evaluate(() => window.hbPlayed.slice());
  check("the song plays: music/binary-solo.mp3", played.some((u) => u.endsWith("/music/binary-solo.mp3")), played);
  const poses = [];
  const robotPx = [];
  for (let i = 0; i < 10; i++) {
    poses.push(await page.evaluate(() => window.hbDance.pose()));
    robotPx.push(
      await page.evaluate(() => {
        const c = document.getElementById("hit-balloon"),
          r = c.getBoundingClientRect(),
          b = window.__HB.stomachBox(),
          p = window.__HB.pagePoint(b.x - 60, b.y - 140),
          q = window.__HB.pagePoint(b.x + b.w + 60, window.__HB.T.floorY);
        const k = c.width / r.width,
          d = c.getContext("2d").getImageData(Math.round((p.x - r.left) * k), Math.round((p.y - r.top) * k), Math.round((q.x - p.x) * k), Math.round((q.y - p.y) * k)).data;
        let h = 0;
        for (let j = 0; j < d.length; j += 16) h = (h * 31 + d[j] + d[j + 1] * 7 + d[j + 2] * 13) >>> 0;
        return h;
      }),
    );
    if (i === 3) {
      await page.keyboard.press("Space");
      await page.keyboard.press("Enter");
    }
    await sleep(150);
  }
  const mid = await st();
  const heard = await page.evaluate(() => window.hbDance.song());
  check("the song's clock runs during the dance", !!heard && !heard.paused && heard.at > 0.5, heard);
  check("Space and Enter do not skip the dance", await page.evaluate(() => window.hbDance.on()));
  const kinds = new Set(poses.map((p) => p && [Math.round(p.dx), Math.round(p.lift), p.aL.toFixed(1), p.aR.toFixed(1), p.hr.toFixed(2), p.face].join()));
  check("the robot's picture moves while the song plays (steps, arms, head)", kinds.size >= 3 && poses.some((p) => p && p.dx !== 0) && poses.some((p) => p && (p.aL !== 0 || p.aR !== 0 || p.hr !== 0)), [...kinds]);
  check("the robot drawn on the court changes as it dances", new Set(robotPx).size >= 3, robotPx);
  check("the balloon, the score and the clock stand still during the dance", same(frozen.ball, mid.ball) && same(frozen.score, mid.score) && frozen.time === mid.time && same(frozen.robot, mid.robot) && same(frozen.squatch, mid.squatch), [frozen, mid]);
  check("the poses keep the robot on its spot (a step of 26 px at most) and off the floor never below it", poses.every((p) => p && Math.abs(p.dx) <= 26 && p.lift >= 0 && Math.abs(p.rot) <= 0.15));
  // the end
  await page.waitForFunction(() => !window.hbDance.on(), { timeout: 8000 });
  const tEnd = await now(page);
  const after = await st();
  check("when the song is over, play goes on: same screen, same score, the clock from where it stopped", after.screen === frozen.screen && same(after.score, frozen.score) && after.time >= frozen.time && after.time - frozen.time < 0.2, [frozen, after]);
  check("the balloon carries on from where it stopped", Math.hypot(after.ball.x - frozen.ball.x, after.ball.y - frozen.ball.y) < 40, [frozen.ball, after.ball]);
  check("the robot is back in its own pose", (await page.evaluate(() => window.hbDance.pose())) === null);
  await sleep(400);
  const later = await st();
  check("and the game runs again", later.time > after.time && !same(later.ball, after.ball), [after, later]);
  const during = await textsBetween(page, tStart + 50, tEnd - 50);
  const usual = await textsBetween(page, tStart - 1500, tStart - 10);
  check("no new words on screen during the dance", during.every((t) => usual.includes(t)), { during, usual });
  const songAfter = await page.evaluate(() => window.hbDance.song());
  check("the song is stopped after the dance", !!songAfter && songAfter.paused, songAfter);
  // again, later in the same game
  await page.evaluate(() => (window.__HB.serve(1), (window.hbDanceSeconds = 1)));
  await sleep(300);
  await taps(page, stomachNow, 2, 150);
  check("it can happen again later in the same game", await page.evaluate(() => window.hbDance.on()));
  await page.waitForFunction(() => !window.hbDance.on(), { timeout: 6000 });
  // the stomach does not dance outside a rally (the end card)
  await page.evaluate(() => {
    window.__HB.S.score = [5, 2];
    window.__HB.S.screen = "end";
  });
  await taps(page, stomachNow, 2, 150);
  check("no dance on the end card", !(await page.evaluate(() => window.hbDance.on())));

  // ---------- the real dance: the picture in parts ----------
  await page.evaluate(() => window.__HB.pause());
  const BEAT = 60 / 140, FIRST = 0.2;
  const parts = await page.evaluate(
    ({ BEAT, FIRST }) => {
      const HB = window.__HB, img = HB.robotImage();
      const out = { poses: [], comps: [], rest: [], measured: { bpm: HB.ROBOT_DANCE.bpm, beatAt: HB.ROBOT_DANCE.beatAt } };
      const H = 311, W = 700, HH = 900;
      const cv = document.createElement("canvas");
      cv.width = W; cv.height = HH;
      const c = cv.getContext("2d", { willReadFrequently: true });
      const components = () => {
        const d = c.getImageData(0, 0, W, HH).data, seen = new Uint8Array(W * HH), comps = [];
        for (let i = 0; i < W * HH; i++) {
          if (seen[i] || d[i * 4 + 3] < 40) continue;
          const st = [i]; seen[i] = 1;
          let minY = HH, maxY = 0, n = 0;
          while (st.length) {
            const q = st.pop(), x = q % W, y = (q - x) / W;
            n++; if (y < minY) minY = y; if (y > maxY) maxY = y;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx, ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= W || ny >= HH) continue;
              const k = ny * W + nx;
              if (!seen[k] && d[k * 4 + 3] >= 40) { seen[k] = 1; st.push(k); }
            }
          }
          comps.push({ n, minY, maxY });
        }
        return comps;
      };
      for (let b = 0; b < 64; b++) {
        for (const f of [0.35, 0.9]) {                 // just after the snap, and held
          HB.S.dance = { t: FIRST + (b + f) * BEAT, dropCharge: false, len: 99 };
          const dp = HB.dancePose();
          c.clearRect(0, 0, W, HH);
          HB.drawRobotParts(c, img, 350, 760, H, dp, dp.face);
          out.poses.push([dp.aL, dp.aR, dp.lL, dp.lR, dp.hr, dp.ht, dp.hd, dp.face, dp.dx, dp.lift].map((v) => Math.round(v * 20) / 20).join());
          if (Math.abs(dp.face) < 0.5) continue;           // edge-on in a turn-round: a thin sliver, not a seam
          const cs = components();
          // the head floats above the body in the approved picture (a gap at the neck): it may be a piece of its own
          const bad = cs.length > 2 || (cs.length === 2 && !cs.some((q) => q.maxY < 760 - H + 95));
          out.comps.push({ b, f, n: cs.length, bad, t: HB.S.dance.t });
        }
      }
      for (const t of [0, 0.1, 27.7, 27.9, 28.1]) { HB.S.dance = { t, dropCharge: false, len: 99 }; out.rest.push([t, HB.dancePose().rest]); }
      // parts at rest reproduce the plain picture
      const rest = { dx: 0, lift: 0, rot: 0, lean: 0, hr: 0, hd: 0, ht: 0, hx: 0, aL: 0, aR: 0, lL: 0, lR: 0, face: 1, glow: 0, sq: 0, bob: 0 };
      c.clearRect(0, 0, W, HH);
      HB.drawRobotParts(c, img, 350, 760, H, rest, 1);
      const a = c.getImageData(0, 0, W, HH).data;
      c.clearRect(0, 0, W, HH);
      c.drawImage(img, 350 - (H * img.naturalWidth) / img.naturalHeight / 2, 760 - H, (H * img.naturalWidth) / img.naturalHeight, H);
      const b2 = c.getImageData(0, 0, W, HH).data;
      let diff = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i + 3] - b2[i + 3]) > 24 || Math.abs(a[i] - b2[i]) > 24) diff++;
      out.restDiff = diff;
      HB.S.dance = null;
      return out;
    },
    { BEAT, FIRST },
  );
  const distinct = new Set(parts.poses);
  check("the dance is built from parts that move: many different poses across the 64 beats", distinct.size >= 40, distinct.size);
  const poseAt = (b) => parts.poses[b * 2 + 1];
  check("arms alternate on the wave beats (right arm up, then the left)", poseAt(8).split(",")[1] > 2 && poseAt(8).split(",")[0] < 0.5 && poseAt(9).split(",")[0] > 2 && poseAt(9).split(",")[1] < 0.5, [poseAt(8), poseAt(9)]);
  check("a turn-round mirrors him (face -1) and turns him back", parts.poses.some((q) => q.split(",")[7] === "-1") && poseAt(56).split(",")[7] === "1", poseAt(56));
  const gaps = parts.comps.filter((q) => q.bad);
  check("no gap at any seam in any pose held or just snapped to (turn-rounds edge-on aside): every arm, leg and the body stay one piece (the head may float, as in the picture)", gaps.length === 0, gaps.slice(0, 5));
  check("his plain picture at rest: before the first beat and after the last bar", parts.rest.every(([t, r]) => (t < 0.2 || t > 27.6 ? r : true)) && parts.rest[0][1] && parts.rest[3][1] && parts.rest[4][1], parts.rest);
  check("the parts at rest draw the plain picture (fewer than 0.5% of its pixels differ)", parts.restDiff < 0.005 * 271 * 622 * 0.25, parts.restDiff);
  check("the tempo is the measured one: 140 bpm, first beat 0.20 s", parts.measured.bpm === 140 && Math.abs(parts.measured.beatAt - 0.2) < 0.005, parts.measured);
  check("no page errors on its own", errors.length === 0, errors);
  await page.close();
} catch (e) {
  check("the page on its own ran", false, String(e && e.stack ? e.stack : e));
}
await browser.close();
server.close();

// ---------- the party's frame (?beat=party:P6, TALK · robot) ----------
{
  const bal = await import(join(root, "src", "modules", "party-balloon.js"));
  // the module alone: the party's audio clock is paused while the page says it dances, and goes on after, or when the frame goes
  const mk = () => {
    const w = { fns: {}, addEventListener(t, f) { this.fns[t] = f; }, removeEventListener(t) { delete this.fns[t]; }, setTimeout() { return 1; }, clearTimeout() {} };
    const fr = { attrs: {}, listeners: {}, addEventListener(t, f) { this.listeners[t] = f; }, setAttribute(k, v) { this.attrs[k] = v; }, style: {}, removed: 0, remove() { this.removed++; }, contentWindow: {} };
    const d = { createElement: () => fr, body: { appendChild() {} } };
    const ctx = { state: "running", log: [], suspend() { this.state = "suspended"; this.log.push("suspend"); return Promise.resolve(); }, resume() { this.state = "running"; this.log.push("resume"); return Promise.resolve(); } };
    return { w, fr, d, ctx, engine: () => ({ audioCtx: () => ctx }) };
  };
  let m = mk();
  const got = [];
  bal.mountHitBalloon(m.d, m.w, (r) => got.push(r), 8, m.engine);
  const say = (d) => m.w.fns.message({ data: { ssqHitBalloon: d }, source: m.fr.contentWindow });
  say({ ready: true });
  say({ dance: true });
  check("the party: the dance pauses its sound and does not end the game", m.ctx.state === "suspended" && got.length === 0 && m.fr.removed === 0 && m.fr.attrs["data-dance"] === "1", [m.ctx.log, got]);
  say({ dance: false });
  check("the party: the dance over, its sound goes on", m.ctx.state === "running" && m.ctx.log.join() === "suspend,resume" && m.fr.attrs["data-dance"] === "", m.ctx.log);
  say({ dance: true });
  say({ won: false, score: [1, 5] });
  check("the party: the game ending during the dance takes the frame away and the sound goes on", m.ctx.state === "running" && got.join() === "loss" && m.fr.removed === 1, [m.ctx.log, got]);
  m = mk();
  m.ctx.state = "suspended";
  bal.mountHitBalloon(m.d, m.w, () => {}, 8, m.engine);
  m.w.fns.message({ data: { ssqHitBalloon: { dance: true } }, source: m.fr.contentWindow });
  m.w.fns.message({ data: { ssqHitBalloon: { dance: false } }, source: m.fr.contentWindow });
  check("the party: sound that was off stays off (nothing is started by the dance)", m.ctx.log.length === 0, m.ctx.log);

  const g = await startGame({ port: 9395, name: "hit-balloon-robot-dance" });
  const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
  const { page, errors } = await g.open("?beat=party:P6", PHONE, (p) => p.evaluateOnNewDocument(RECORD));
  await page.evaluate(() => (window.__ss.op.taught = new Set(["party-stare"])));
  await sleep(1400);
  // every guest still, so Squatch can stand beside the robot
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
  await fr.waitForFunction(() => window.hbDance, { timeout: 8000 });
  await fr.evaluate(() => ((window.hbDanceSeconds = 2.5), window.hbDance.serve(1)));
  await sleep(400);
  const frStomach = () => fr.evaluate(() => window.hbDance.stomach());
  await taps(page, await frStomach(), 1);
  await sleep(150);
  g.check("in the party's frame: one tap on the stomach starts nothing", !(await fr.evaluate(() => window.hbDance.on())));
  await sleep(800);
  const tStart = await now(fr);
  await taps(page, frStomach, 2, 200);
  g.check("in the party's frame: two taps start the dance", await fr.evaluate(() => window.hbDance.on()));
  const a = await fr.evaluate(() => window.hbDance.state());
  await sleep(120);
  g.check("in the party's frame: the party knows (its sound waits)", (await page.evaluate(() => document.getElementById("ssq-hit-balloon").getAttribute("data-dance"))) === "1");
  const ctxState = await page.evaluate(() => {
    const e = window.SSQ.engine(),
      c = e && e.audioCtx && e.audioCtx();
    return c ? c.state : "none";
  });
  g.check("in the party's frame: the party's sound is not running during the dance", ctxState !== "running", ctxState);
  g.check("in the party's frame: the song plays", (await fr.evaluate(() => window.hbPlayed.slice())).some((u) => u.endsWith("/music/binary-solo.mp3")));
  const p1 = await fr.evaluate(() => window.hbDance.pose());
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await sleep(1100);
  const p2 = await fr.evaluate(() => window.hbDance.pose());
  const b = await fr.evaluate(() => window.hbDance.state());
  g.check("in the party's frame: Space and Enter do not skip it", await fr.evaluate(() => window.hbDance.on()));
  g.check("in the party's frame: the robot moves while the balloon, score and clock stand still", !same(p1, p2) && same(a.ball, b.ball) && same(a.score, b.score) && a.time === b.time, [p1, p2, a, b]);
  await fr.waitForFunction(() => !window.hbDance.on(), { timeout: 8000 });
  const tEnd = await now(fr);
  const c = await fr.evaluate(() => window.hbDance.state());
  g.check("in the party's frame: after the song, play goes on from where it stopped", same(c.score, a.score) && c.time >= a.time && c.time - a.time < 0.2, [a, c]);
  await sleep(150);
  g.check("in the party's frame: the party's sound is let go again", (await page.evaluate(() => document.getElementById("ssq-hit-balloon").getAttribute("data-dance"))) === "");
  g.check("in the party's frame: the frame is still up (the dance did not end the game)", (await page.$("#ssq-hit-balloon")) !== null && !!(await page.evaluate(() => window.__ss.op.ch1PartyNow.balloon)));
  const during = await textsBetween(fr, tStart + 50, tEnd - 50);
  const usual = await textsBetween(fr, tStart - 1500, tStart - 10);
  g.check("in the party's frame: no new words on screen during the dance", during.every((t) => usual.includes(t)), { during, usual });
  // the frame goes during a dance: the song goes with it, and the party's sound comes back
  await fr.evaluate(() => (window.hbDanceSeconds = 20));
  await taps(page, frStomach, 2, 200);
  g.check("in the party's frame: a second dance starts", await fr.evaluate(() => window.hbDance.on()));
  await fr.evaluate(() => window.parent.postMessage({ ssqHitBalloon: { won: false, score: [0, 5] } }, "*"));
  await sleep(400);
  g.check("the game over during the dance: the frame (and its song) is gone, the party goes on", (await page.$("#ssq-hit-balloon")) === null && !(await page.evaluate(() => window.__ss.op.ch1PartyNow.balloon)));
  g.check("no page errors in the party", errors.length === 0, errors);
  await page.close();
  if (fails.length) {
    console.error("Failed:", fails.join(", "));
    await g.finish("hit-balloon-robot-dance").catch(() => {});
    process.exit(1);
  }
  await g.finish("hit-balloon-robot-dance");
}
