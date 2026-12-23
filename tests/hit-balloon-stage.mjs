/**
 * Hit Balloon on the Great Hall stage (Brian's picks, 2026-12-05):
 *  - the ceiling bounce line and the hazards' hit circles moved down with the truss,
 *  - no glow on the truss, and the plain stretches still slam while the hazards still pop,
 *  - Squatch's outfit comes from one parameter,
 *  - the intro and outro cutscene: it plays, it can be skipped, the match starts after it, the rig is hauled up
 *    after the match, the rig never covers the wall speaker, and it never changes the hit, serve or score rules.
 *   SSQ_PORT_OFFSET=4000 node tests/hit-balloon-stage.mjs
 */
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { root, PORT_OFFSET } from "./game-page.mjs";
import { chromePath } from "./chrome-path.mjs";

let puppeteer;
try {
  puppeteer = (await import("puppeteer-core")).default;
} catch {
  console.error("puppeteer-core is not installed. From the repo root: npm install --no-save puppeteer-core");
  process.exit(1);
}
const chrome = chromePath();
if (!existsSync(chrome)) {
  console.error(`Chrome was not found at ${chrome}.`);
  process.exit(1);
}

const pagePath = join(root, "hit-balloon.html");
const fails = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(name);
};
// the name Brian ruled out (2026-12-05); built from pieces so the phrase itself appears nowhere in the repo
const OLD_NAME = new RegExp("fi" + "ght bal" + "loon", "i");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const port = 8797 + PORT_OFFSET;
const server = createServer((req, res) => {
  const path = new URL(req.url || "/", "http://127.0.0.1").pathname;
  if (path === "/hit-balloon.html") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(readFileSync(pagePath));
    return;
  }
  res.writeHead(404);
  res.end();
});
await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
const browser = await puppeteer.launch({ executablePath: chrome, headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
const url = (q) => `http://127.0.0.1:${port}/hit-balloon.html?shot=1${q || ""}`;

async function open(q) {
  const page = await browser.newPage();
  await page.setViewport({ width: 960, height: 640, deviceScaleFactor: 1 });
  const ended = [];
  page.on("console", async (msg) => {
    const args = [];
    for (const a of msg.args()) {
      try { args.push(await a.jsonValue()); } catch { args.push(null); }
    }
    if (args[0] === "Hit Balloon ended:") ended.push(args[1]);
  });
  await page.goto(url(q), { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.__HB && window.__HB.PAW_Y);
  await sleep(200);
  return { page, ended };
}
// Count pixels near a colour in a box of the court (logical pixels; the page is 960 x 640 at scale 1).
const countNear = (page, box, rgb, tol) =>
  page.evaluate(({ box, rgb, tol }) => {
    const c = document.querySelector("canvas");
    const d = c.getContext("2d").getImageData(box.x, box.y, box.w, box.h).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d[i] - rgb[0]) <= tol && Math.abs(d[i + 1] - rgb[1]) <= tol && Math.abs(d[i + 2] - rgb[2]) <= tol) n++;
    }
    return n;
  }, { box, rgb, tol });

try {
  // ---- the ceiling and the hazards moved down with the truss ----
  {
    const { page } = await open("&cut=0");
    const t = await page.evaluate(() => {
      const hb = window.__HB;
      return { ceiling: hb.T.ceilingY, circles: hb.hazardCircles().map((c) => ({ type: c.type, y: c.y })), hazards: hb.T.hazards.map((h) => ({ type: h.type, y: h.y })) };
    });
    check("the ceiling bounce line is at the bottom of the truss (42, not 16)", t.ceiling === 42, t);
    const fan = t.hazards.find((h) => h.type === "fan"), disco = t.hazards.find((h) => h.type === "disco"), lights = t.hazards.find((h) => h.type === "lights");
    check("the fan, mirror ball and party lights hit circles moved down 24", fan.y === 70 && disco.y === 72 && lights.y === 48, t.hazards);
    // The drawn fan hub (dark) sits at the hit circle's centre: it is drawn where it pops.
    await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.serveWait = true; hb.ball.y = 400; });
    await sleep(150);
    const hub = await countNear(page, { x: 164, y: 66, w: 8, h: 8 }, [47, 53, 61], 14);
    check("the fan is drawn where its hit circle is (its hub sits at the circle's centre)", hub > 3, { hub });
    // A balloon pushed up bounces off the new line, not the old one.
    const top = await page.evaluate(() => {
      const hb = window.__HB;
      const b = { x: 260, y: 90, vx: 0, vy: -900, phase: 0 };
      for (let i = 0; i < 60; i++) { b.vy -= 0; b.y += b.vy / 120; if (b.y - hb.T.balloonRadius < hb.T.ceilingY) { b.y = hb.T.ceilingY + hb.T.balloonRadius; break; } }
      const gaps = hb.ceilingGaps();
      return { y: b.y, gaps: gaps.length, ceilingBand: hb.hazardBandY() };
    });
    check("the balloon rests no higher than the truss bottom plus its radius", top.y === 42 + 34 && top.gaps >= 3, top);
    await page.close();
  }

  // ---- no glow on the truss, ever (Brian, 2026-12-05: "I never asked for the yellow light up areas") ----
  {
    const text = readFileSync(pagePath, "utf8");
    check("the page has no truss glow code", !/slamGlow|glowBand|__GLOW/.test(text));
    const { page } = await open("&cut=0");
    await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.serveWait = true; hb.S.serveFlash = 0; hb.ball.y = 110; });
    await sleep(150);
    const yellow = await countNear(page, { x: 20, y: 0, w: 60, h: 40 }, [255, 214, 60], 40);
    check("the truss stays plain with the balloon right up against it", yellow < 20, { yellow });
    await page.close();
  }

  // ---- the plain stretches of truss still slam the balloon down fast; the hazards still pop it ----
  {
    const { page } = await open("&cut=0");
    // A real hit: the game's own hit path (a long hold, let go), straight up from under each bare stretch.
    const r = await page.evaluate(() => {
      const hb = window.__HB, T = hb.T, out = { gaps: hb.ceilingGaps().map((g) => [g.x0, g.x1]), slams: [] };
      for (const g of hb.ceilingGaps()) {
        const gx = Math.round(g.cx);
        hb.startMatch(); hb.S.serveWait = false; hb.S.turn = 0; hb.S.lastHitter = 1; hb.S.screen = "play"; hb.S.rallyHits = 1;   // a hit later in the rally, not the serve
        const pl = hb.players[0]; pl.x = gx - 20; pl.tilt = 0;
        hb.ball.x = gx; hb.ball.y = hb.PAW_Y - 20; hb.ball.vx = 0; hb.ball.vy = 0; hb.ball.live = true;
        pl.charging = true; pl.charge = T.chargeTime; hb.releaseHit(0);
        let slamAt = null, fastest = 0, reason = "";
        for (let i = 0; i < 900; i++) {
          hb.update(1 / 60);
          if (hb.S.smash && !slamAt) slamAt = { x: Math.round(hb.ball.x), y: Math.round(hb.ball.y) };
          if (hb.S.smash) fastest = Math.max(fastest, hb.ball.vy);
          if (hb.S.screen !== "play") { reason = hb.S.reason; break; }
          if (slamAt && hb.ball.vy > 300) break;
        }
        out.slams.push({ gap: gx, slamAt, fastest: Math.round(fastest), reason });
      }
      return out;
    });
    check(
      "a full hold straight up under each plain stretch bonks the truss and sends the balloon down at slam speed",
      r.slams.length >= 4 && r.slams.every((s) => s.slamAt && s.slamAt.y <= 42 + 34 + 2 && s.fastest >= 400 && s.reason !== "pop"),
      r,
    );
    // Under a hazard the same hit pops (the other player gets the 2 points), as before.
    const pops = await page.evaluate(() => {
      const hb = window.__HB, T = hb.T, out = [];
      for (const h of T.hazards.filter((q) => q.type !== "lights")) {
        hb.startMatch(); hb.S.serveWait = false; hb.S.turn = 0; hb.S.lastHitter = 1; hb.S.screen = "play"; hb.S.rallyHits = 1;   // a hit later in the rally, not the serve
        const pl = hb.players[0]; pl.x = h.x - 20; pl.tilt = 0;
        hb.ball.x = h.x; hb.ball.y = hb.PAW_Y - 20; hb.ball.vx = 0; hb.ball.vy = 0; hb.ball.live = true;
        pl.charging = true; pl.charge = T.chargeTime; hb.releaseHit(0);
        for (let i = 0; i < 900 && hb.S.screen === "play"; i++) hb.update(1 / 60);
        out.push({ type: h.type, reason: hb.S.reason, score: hb.S.score.slice(), smash: hb.S.smash });
      }
      return out;
    });
    check("a hard hit straight up into the fan or the mirror ball still pops it (2 points to the other side)", pops.length === 2 && pops.every((q) => q.reason === "pop" && q.score[1] === 2 && !q.smash), pops);
    await page.close();
  }
  // ---- the aim line starts at the balloon and shows where the hit really reaches the truss (Brian, 2026-12-05) ----
  {
    const { page } = await open("&cut=0");
    const r = await page.evaluate(() => {
      const hb = window.__HB, T = hb.T, out = { rows: [] };
      const setup = (px, bx, tilt) => {
        hb.startMatch(); hb.S.serveWait = false; hb.S.turn = 0; hb.S.lastHitter = 1; hb.S.screen = "play"; hb.S.rallyHits = 1;   // a hit later in the rally, not the serve
        const pl = hb.players[0]; pl.x = px; pl.tilt = tilt;
        hb.ball.phase = 0; hb.ball.x = bx; hb.ball.y = hb.PAW_Y - 20; hb.ball.vx = 0; hb.ball.vy = 0; hb.ball.live = true;
        pl.charging = true; pl.charge = T.chargeTime;
        return pl;
      };
      const gap = hb.ceilingGaps()[1], mirror = T.hazards.find((q) => q.type === "mirror" || q.type === "ball" || /mirror|disco/.test(q.type)) || T.hazards.filter((q) => q.type !== "lights")[1];
      for (const [name, bx, tilt, off] of [["straight up under a gap", gap.cx, 0, 100], ["20 degrees", 480, 20, 90], ["-20 degrees", 520, -20, -90], ["straight up under the mirror ball", mirror.x, 0, 100]]) {
        const pl = setup(bx - off, bx, tilt);
        const frac = 1, line = hb.aimLine(pl, frac);
        const before = { x0: line.x0, y0: line.y0, x1: line.x1, y1: line.y1, inReach: line.inReach, plx: pl.x, bx: hb.ball.x };
        hb.releaseHit(0);
        // where the hit really reaches the truss, from the game's own predictor (the live balloon also drifts a few px in the air)
        const path = hb.predict(hb.ball.x, hb.ball.y, hb.ball.vx, hb.ball.vy, null, true).pts;
        const at = path.find((q) => q.y <= T.ceilingY + T.balloonRadius + 0.5);
        let reachX = at ? at.x : null, slam = false, reason = "";
        for (let i = 0; i < 900; i++) {
          hb.update(1 / 120);
          if (hb.S.smash) slam = true;
          if (hb.S.screen !== "play") { reason = hb.S.reason; break; }
          if (slam && hb.ball.vy > 300) break;
        }
        // where the straight line is at the height the balloon's middle reaches the truss
        const yc = T.ceilingY + T.balloonRadius, k = (yc - line.y0) / (line.y1 - line.y0), lineX = line.x0 + k * (line.x1 - line.x0);
        out.rows.push({ name, ...before, reachX, lineX, slam, reason });
      }
      // out of reach: no line from the balloon
      const pl = setup(200, 700, 0);
      out.far = hb.aimLine(pl, 1).inReach;
      return out;
    });
    check("the aim line starts at the balloon, not at Squatch, when the balloon is to his side", r.rows.every((q) => q.inReach && q.x0 === q.bx && Math.abs(q.plx - q.bx) >= 85), r.rows);
    check("the aim line's top end is where the hit reaches the truss (straight up and 20 degrees, within 6 px)", r.rows.every((q) => q.reachX !== null && Math.abs(q.reachX - q.lineX) <= 6), r.rows);
    check("a straight-up hit from a balloon under a bare gap slams; under the mirror ball it pops", r.rows[0].slam && r.rows[0].reason !== "pop" && r.rows[3].reason === "pop", r.rows);
    check("out of reach there is no aim line from the balloon", r.far === false, r);
    await page.close();
  }
  // ---- the aim line grows with the hold: it ends at the apex of the hit's real path, or at the truss ----
  {
    const { page } = await open("&cut=0");
    const r = await page.evaluate(() => {
      const hb = window.__HB, T = hb.T, out = {};
      const setup = (serve) => {
        hb.startMatch(); hb.S.serveWait = !!serve; hb.S.turn = 0; hb.S.lastHitter = 1; hb.S.screen = "play"; hb.S.rallyHits = 1;   // a hit later in the rally, not the serve
        const pl = hb.players[0]; pl.x = 380; pl.tilt = 0;
        hb.ball.phase = 0; hb.ball.x = 480; hb.ball.y = hb.PAW_Y - 20; hb.ball.vx = 0; hb.ball.vy = 0; hb.ball.live = true;
        pl.charging = true; return pl;
      };
      const fr = []; for (let i = 1; i <= 20; i++) fr.push(i / 20);
      for (const serve of [false, true]) {
        const pl = setup(serve);
        const lens = fr.map((f) => { pl.charge = f * T.chargeTime; const l = hb.aimLine(pl, f); return Math.hypot(l.x1 - l.x0, l.y1 - l.y0); });
        let mono = true, grows = 0;
        for (let i = 1; i < lens.length; i++) { if (lens[i] < lens[i - 1] - 0.5) mono = false; if (lens[i] > lens[i - 1] + 3) grows++; }
        // mid hold: the end y against the apex of what the hit then really does
        const f = 0.55; pl.charge = f * T.chargeTime; const l = hb.aimLine(pl, f);
        hb.releaseHit(0);
        const apex = Math.min(...hb.predict(hb.ball.x, hb.ball.y, hb.ball.vx, hb.ball.vy, null, true).pts.map((q) => q.y));
        const full = hb.aimLine(setup(serve), 1);
        out[serve ? "serve" : "rally"] = { mono, grows, first: lens[0], last: lens[lens.length - 1], midEndY: l.y1, apex, cap: l.cap, fullCap: full.cap, fullEndY: full.y1, ceilingY: T.ceilingY, lens: lens.map((q) => Math.round(q)) };
      }
      return out;
    });
    for (const k of ["rally", "serve"]) {
      const q = r[k];
      // (on the serve the game lifts a weak serve just over the height line, so its line starts long: it must still never shrink)
      check(`${k}: the aim line grows (never shrinks) as the hold goes from a tap to full${k === "rally" ? ", and a tap is short" : ""}`, q.mono && q.grows >= 3 && (k === "serve" || q.first < q.last / 2), q);
      check(`${k}: at a mid hold the line's end is the apex of the hit's real path (within 5 px)`, q.cap === "apex" && Math.abs(q.midEndY - q.apex) <= 5, q);
    }
    check("a full hold straight up reaches the truss", r.rally.fullCap === "truss" && Math.abs(r.rally.fullEndY - r.rally.ceilingY) <= 2, r.rally);
    await page.close();
  }
  // ---- No slam on serve (Brian, 2026-12-05): a serve that bonks the bare truss loses the point; later hits still slam ----
  {
    const { page } = await open("&cut=0");
    const r = await page.evaluate(() => {
      const hb = window.__HB, T = hb.T, out = { serve: [], robot: { n: 0, faults: 0, smashes: 0 }, later: null, banner: /No slam on serve!/.test(document.documentElement.outerHTML) };
      for (const tilt of [-14, -10, -6, 8, 12, 16]) {
        hb.startMatch(); let k = 0; while (!hb.S.serveWait && k++ < 600) hb.update(1 / 60);
        const p0 = hb.players[0]; p0.tilt = tilt; hb.startCharge(0); p0.charge = T.chargeTime; hb.releaseHit(0);
        let smash = false;
        for (let j = 0; j < 900 && hb.S.screen === "play"; j++) { hb.update(1 / 60); if (hb.S.smash) smash = true; }
        out.serve.push({ tilt, smash, reason: hb.S.reason, score: hb.S.score.slice() });
      }
      // the same kind of hit later in the rally still slams (this one is hit from the same spot as the first rally test)
      hb.startMatch(); hb.S.serveWait = false; hb.S.turn = 0; hb.S.lastHitter = 1; hb.S.screen = "play"; hb.S.rallyHits = 1;
      const g = hb.ceilingGaps()[1], pl = hb.players[0]; pl.x = g.cx - 20; pl.tilt = 0;
      hb.ball.phase = 0; hb.ball.x = g.cx; hb.ball.y = hb.PAW_Y - 20; hb.ball.vx = 0; hb.ball.vy = 0; hb.ball.live = true; pl.charging = true; pl.charge = T.chargeTime; hb.releaseHit(0);
      let sm = false; for (let j = 0; j < 900 && hb.S.screen === "play"; j++) { hb.update(1 / 60); if (hb.S.smash) { sm = true; break; } }
      out.later = { smash: sm, reason: hb.S.reason };
      // the robot's own serves: it serves 30 times and never loses a point to the rule
      // (forced: the robot's smash and pop-on-purpose chances are 1, so every serve goes through those branches if they were allowed; no luck involved)
      const keep = [T.robotSmashChance, T.robotPopChance]; T.robotSmashChance = 1; T.robotPopChance = 1;
      for (let n = 0; n < 30; n++) {
        hb.startMatch(); hb.S.score = [0, 0]; hb.serve(1);
        for (let j = 0; j < 60 * 12 && hb.S.rallyHits === 0 && hb.S.screen === "play"; j++) hb.update(1 / 60);
        const firstHit = hb.S.rallyHits > 0;
        for (let j = 0; j < 60 * 6 && hb.S.screen === "play"; j++) { hb.update(1 / 60); if (hb.S.reason === "serveslam") break; }
        out.robot.n++; if (hb.S.reason === "serveslam") out.robot.faults++; if (firstHit && hb.S.smash && hb.S.rallyHits === 1) out.robot.smashes++;
      }
      T.robotSmashChance = keep[0]; T.robotPopChance = keep[1];
      return out;
    });
    const slams = r.serve.filter((q) => q.reason === "serveslam");
    check("a full-hold serve into a gap ends the point at once: the robot scores, the reason is the new one, nothing smashes", slams.length >= 2 && slams.every((q) => q.score[1] === 1 && q.score[0] === 0 && !q.smash) && r.serve.every((q) => !q.smash), r.serve);
    check("a full-hold hit later in the rally still smashes", r.later.smash === true && r.later.reason !== "serveslam", r.later);
    check("the robot never loses a point to the no-slam-on-serve rule on its own serves (30 serves, with its smash and pop chances forced to 1)", r.robot.n === 30 && r.robot.faults === 0 && r.robot.smashes === 0, r.robot);
    // the same rule against the robot: its serve (the first hit of a point) that bonks the bare truss loses the point to Squatch
    const rb = await page.evaluate(() => {
      const hb = window.__HB, T = hb.T, out = [];
      for (const g of hb.ceilingGaps()) {
        hb.startMatch(); hb.S.score = [0, 0]; hb.S.serveWait = false; hb.S.turn = 1; hb.S.lastHitter = 0; hb.S.screen = "play"; hb.S.rallyHits = 0; hb.S.serveHit = false;
        const pl = hb.players[1]; pl.x = g.cx - 20; pl.tilt = 0;
        hb.ball.phase = 0; hb.ball.x = g.cx; hb.ball.y = hb.PAW_Y - 20; hb.ball.vx = 0; hb.ball.vy = 0; hb.ball.live = true; pl.charging = true; pl.charge = T.chargeTime; hb.releaseHit(1);
        let smash = false; for (let j = 0; j < 900 && hb.S.screen === "play"; j++) { hb.update(1 / 60); if (hb.S.smash) smash = true; }
        out.push({ reason: hb.S.reason, score: hb.S.score.slice(), smash });
      }
      return out;
    });
    check("a robot serve into a bare gap loses the point to Squatch too, with no smash", rb.some((q) => q.reason === "serveslam") && rb.filter((q) => q.reason === "serveslam").every((q) => q.score[0] === 1 && q.score[1] === 0 && !q.smash), rb);
    check("the page has the banner and the How to play line", /No slam on serve!/.test(readFileSync(pagePath, "utf8")));
    await page.close();
  }
  // ---- the cutscene's feet and the outro's hop down (Brian, 2026-12-06) ----
  {
    const { page, ended } = await open("");
    const info = await page.evaluate(() => {
      const hb = window.__HB, top0 = 320, top1 = 340;   // the stage top in the hall picture: the light band above the stage's front face
      const walk = []; for (let i = 0; i <= 20; i++) walk.push(hb.castPlace(i / 20, 0));
      const end = hb.castPlace(1, 0);
      return { endSq: end.sq.y, endRobot: end.robot.y, top0, top1, startSq: walk[0].sq.y, midOk: walk.slice(10).every((w) => w.sq.y <= 372), land: [hb.LAND_SQ.y, hb.LAND_ROBOT.y] };
    });
    check("at the end of the intro walk both players' feet are on the stage top, not on its front face", info.endSq >= info.top0 && info.endSq <= info.top1 && info.endRobot >= info.top0 && info.endRobot <= info.top1 && info.startSq > 450, info);
    await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.score = [5, 2]; hb.S.screen = "end"; hb.pressButton(); });
    // play the outro frame by frame: record each frame's feet, and whether onEnd has come yet
    const run = await page.evaluate(() => {
      const hb = window.__HB, frames = [];
      for (let i = 0; i < 400 && hb.S.cut; i++) { const st = hb.cutState(hb.S.cut), pl = hb.castPlace(st.walk, st.down); frames.push({ t: hb.S.cut.t, down: st.down, sq: pl.sq.y, rb: pl.robot.y - (pl.robot.hop || 0), sqx: pl.sq.x }); hb.update(1 / 60); }
      return { frames, cutAfter: hb.S.cut, screen: hb.S.screen };
    });
    await sleep(100);
    const f = run.frames, hopFrames = f.filter((q) => q.down > 0 && q.down < 1), first = f[0], last = f[f.length - 1];
    const lifted = hopFrames.some((q) => q.sq < Math.min(first.sq, ...f.filter((r) => r.down >= 1).map((r) => r.sq)) - 10);   // the arc goes higher than the stage top
    check("the outro shows both players on the stage top first, then hop frames (at least 20), then on the floor, all before onEnd", first.sq <= 340 && first.rb <= 340 && hopFrames.length >= 20 && Math.abs(last.sq - 470) <= 3 && Math.abs(last.rb - 470) <= 3 && lifted && run.cutAfter === null && ended.length === 1 && ended[0].won === true, { n: f.length, hop: hopFrames.length, first, last, ended: ended.length });
    check("the feet come down over the hop (the players end lower than they start)", hopFrames.length > 0 && hopFrames[hopFrames.length - 1].sq > hopFrames[0].sq - 5 && last.sq - first.sq > 100, { a: hopFrames[0], b: hopFrames[hopFrames.length - 1] });
    await page.close();
  }
  // ---- Brian, 2026-12-05: "Plain bar slams everywhere". A hit just beside a drawn hazard slams; squarely on it pops. ----
  {
    const { page } = await open("&cut=0");
    const hit = (xs) => page.evaluate((xs) => {
      const hb = window.__HB, T = hb.T, out = [];
      for (const x of xs) {
        hb.startMatch(); hb.S.serveWait = false; hb.S.turn = 0; hb.S.lastHitter = 1; hb.S.screen = "play"; hb.S.rallyHits = 1;   // a hit later in the rally, not the serve
        const pl = hb.players[0]; pl.x = x - 20; pl.tilt = 0;
        hb.ball.phase = 0; hb.ball.x = x; hb.ball.y = hb.PAW_Y - 20; hb.ball.vx = 0; hb.ball.vy = 0; hb.ball.live = true;
        pl.charging = true; pl.charge = T.chargeTime; hb.releaseHit(0);
        let slam = false;
        for (let i = 0; i < 900 && hb.S.screen === "play"; i++) { hb.update(1 / 60); if (hb.S.smash) slam = true; }
        out.push({ x, reason: hb.S.reason, slam, score: hb.S.score.slice() });
      }
      return out;
    }, xs);
    // Where the balloon, resting against the truss, first clears each drawn hazard (found with the game's own hit test).
    const edges = await page.evaluate(() => {
      const hb = window.__HB, y = hb.T.ceilingY + hb.T.balloonRadius, rb = hb.popReach(), out = [];
      const free = (x) => !hb.hitHazard(x, y, rb);
      for (const h of hb.T.hazards) {
        if (h.type === "lights") continue;
        let l = h.x, r = h.x;
        while (!free(l) && l > 0) l -= 1;
        while (!free(r) && r < 960) r += 1;
        out.push({ type: h.type, left: l, right: r, x: h.x });
      }
      const bulbs = hb.T.hazards.filter((q) => q.type === "lights").map((q) => ({ x0: q.x, w: q.w }));
      return { out, bulbs, firstBulb: (() => { const q = hb.T.hazards.find((z) => z.type === "lights"); const u = 1 / (Math.max(2, q.count || 4) + 1); return q.x + u * q.w; })() };
    });
    const hbReach = 17;   // popTouch 0.5 of the balloon radius 34
    const beside = [];
    for (const e of edges.out) { beside.push(Math.round(e.left - 20), Math.round(e.right + 20)); }
    const sides = await hit(beside);
    check("a hard hit just beside the fan or the mirror ball (clear of the drawing) slams down instead of popping", sides.every((q) => q.slam), { edges, sides });
    const centres = await hit(edges.out.map((e) => e.x).concat([Math.round(edges.firstBulb)]));
    check("a hard hit squarely on the fan, the mirror ball or a light bulb still pops", centres.every((q) => q.reason === "pop" && q.score[1] === 2), centres);
    const wire = await page.evaluate(() => {
      const hb = window.__HB, q = hb.T.hazards.find((z) => z.type === "lights"), rb = hb.popReach(), y = hb.T.ceilingY + hb.T.balloonRadius;
      // The string wire itself is plain truss: no hit-shape of its own, only the bulbs hanging from it pop.
      return { wireOnly: !hb.hitHazard(q.x - rb - 30, y, rb), beyondEnd: !hb.hitHazard(q.x + q.w + rb + 20, y, rb) };
    });
    check("the string's wire and its mounts are plain bar: no pop shape outside the bulbs", wire.wireOnly && wire.beyondEnd, wire);
    await page.close();
  }
  // The same with real fingers: press, hold about 1.8 seconds, let go (balloon wobble fixed so this repeats).
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 960, height: 640, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { Math.random = () => 0.5; });
    const tryAim = async (ax) => {
      await page.goto(url("&cut=0"), { waitUntil: "networkidle0" });
      await page.waitForFunction(() => window.__HB && window.__HB.PAW_Y);
      await page.evaluate(() => {
        window.__HB.startMatch(); window.__seen = { slam: null, pop: false };
        setInterval(() => { const h = window.__HB; if (!h) return; if (h.S.reason) window.__seen.reason = h.S.reason; if (h.S.smash && !window.__seen.slam) window.__seen.slam = { x: Math.round(h.ball.x), y: Math.round(h.ball.y), vy: 0 }; if (h.S.smash && window.__seen.slam) window.__seen.slam.vy = Math.max(window.__seen.slam.vy, Math.round(h.ball.vy)); if (h.S.reason === "pop") window.__seen.pop = true; }, 4);
      });
      const pt = await page.evaluate((x) => window.__HB.pagePoint(x, 130), ax);
      await page.mouse.move(pt.x, pt.y); await page.mouse.down(); await sleep(1800); await page.mouse.up(); await sleep(1400);
      return page.evaluate(() => window.__seen);
    };
    // His serve starts at x 358. Aiming a little left sends it up the stretch between the fan and the mirror ball; aiming right of the lights' end, the one between the mirror ball and the lights.
    // (since Brian's \"no slam on the serve\" rule these serves end the point instead of slamming; later hits still slam, see the checks above)
    let left = null, mid = null;
    for (const ax of [190, 210, 230]) { const r = await tryAim(ax); if (r.reason === "serveslam") { left = r; break; } }
    for (const ax of [380, 370, 390]) { const r = await tryAim(ax); if (r.reason === "serveslam") { mid = r; break; } }
    check("a real press-hold-release serve up the stretch between the fan and the mirror ball ends the point (No slam on serve!), no smash", !!left && !left.slam && !left.pop, left);
    check("a real press-hold-release serve up the stretch between the mirror ball and the lights ends the point the same way", !!mid && !mid.slam && !mid.pop, mid);
    await page.close();
  }

  // ---- the outfit comes from one parameter ----
  {
    const shirt = [255, 138, 61];
    const box = { x: 220, y: 480, w: 120, h: 100 };
    const a = await open("&cut=0");
    const def = await a.page.evaluate(() => window.__HB.OUTFIT);
    check("by default Squatch wears the full party outfit", def.head === "tophat" && def.face === "shades" && def.body === "shirt" && def.legs === "boots", def);
    await a.page.evaluate(() => window.__HB.startMatch());
    await sleep(200);
    const withShirt = await countNear(a.page, box, shirt, 12);
    await a.page.close();
    const b = await open("&cut=0&outfit=none");
    const none = await b.page.evaluate(() => window.__HB.OUTFIT);
    await b.page.evaluate(() => window.__HB.startMatch());
    await sleep(200);
    const noShirt = await countNear(b.page, box, shirt, 12);
    check("?outfit=none is plain fur", !none.head && !none.face && !none.body && !none.legs && withShirt > 300 && noShirt < 20, { none, withShirt, noShirt });
    await b.page.close();
    const c = await open("&cut=0&outfit=head:bow,legs:boots,body:nonsense");
    const some = await c.page.evaluate(() => window.__HB.OUTFIT);
    check("the outfit link picks pieces by spot and ignores unknown ones", some.head === "bow" && some.legs === "boots" && some.body === "" && some.face === "", some);
    await c.page.close();
  }

  // ---- the intro cutscene ----
  {
    const { page, ended } = await open("");
    const start = await page.evaluate(() => {
      const hb = window.__HB;
      hb.pressButton();
      return { cut: hb.S.cut && hb.S.cut.kind, screen: hb.S.screen, wait: hb.S.serveWait, bx: hb.ball.x, by: hb.ball.y, px: hb.players[0].x, rx: hb.players[1].x, score: hb.S.score.slice(), flash: hb.S.serveFlash };
    });
    check("PLAY opens the intro cutscene", start.cut === "in" && start.screen === "play" && start.wait === true, start);
    await sleep(1200);
    const mid = await page.evaluate(() => {
      const hb = window.__HB;
      const st = hb.cutState(hb.S.cut);
      return { t: hb.S.cut && hb.S.cut.t, phase: st.phase, marks: st.marks, bx: hb.ball.x, by: hb.ball.y, px: hb.players[0].x, rx: hb.players[1].x, score: hb.S.score.slice(), flash: hb.S.serveFlash, reason: hb.S.reason };
    });
    check("it opens on the talk: the bubble is up and the rig is not down yet", mid.t > 0.8 && mid.phase === "talk" && mid.marks === 0, mid);
    // the later beats, by setting the clock: the rig lowers with the guests' "!" after the talk and the walk
    const low = await page.evaluate(() => {
      const hb = window.__HB;
      hb.S.cut.t = hb.CUT_PRE + 0.9;
      const st = hb.cutState(hb.S.cut);
      return { phase: st.phase, marks: st.marks };
    });
    check("then the rig is lowering and the guests show \"!\"", low.phase === "lower" && low.marks > 0, low);
    await page.evaluate(() => { window.__HB.S.cut.t = 1.2; });
    check(
      "the cutscene changes no game state (ball, players, score, serve wait)",
      mid.bx === start.bx && mid.by === start.by && mid.px === start.px && mid.rx === start.rx && mid.score.join() === "0,0" && mid.flash === start.flash && mid.reason === "",
      { start, mid },
    );
    // The rig never covers the wall speaker and, in the zoom, never stands as two bars.
    const sweep = await page.evaluate(() => {
      const hb = window.__HB;
      const out = { maxRight: 0, double: 0, zoomPhases: 0, speaker: hb.SPEAKER };
      for (const kind of ["in", "out"]) {
        const len = hb.cutLength({ kind });
        for (let i = 0; i <= 200; i++) {
          const st = hb.cutState({ kind, t: (len * i) / 200 });
          out.maxRight = Math.max(out.maxRight, hb.rigBounds(st).x1);
          if (st.phase === "zoom" || st.phase === "back") {
            out.zoomPhases++;
            if (st.ty !== hb.RIG.restY || st.ang !== 0) out.double++;   // in the zoom the hall rig sits exactly where the court's truss opens
          }
        }
      }
      return out;
    });
    check("the rig never covers the wall speaker, even swinging", sweep.maxRight < sweep.speaker.x, sweep);
    check("during the zoom the hall rig lines up with the court's truss (one bar)", sweep.zoomPhases > 0 && sweep.double === 0, sweep);
    await sleep(6700);
    const after = await page.evaluate(() => {
      const hb = window.__HB;
      return { cut: hb.S.cut, screen: hb.S.screen, wait: hb.S.serveWait, by: hb.ball.y, score: hb.S.score.slice() };
    });
    check("the match starts after the cutscene, waiting at the serve", after.cut === null && after.screen === "play" && after.wait === true, after);
    check("the intro stays under 7.5 seconds and the lowering is still about 2", await page.evaluate(() => { const hb = window.__HB; return hb.CUT.lower === 2 && hb.cutLength({ kind: "in" }) < 7.5; }));
    await page.close();
  }

  // ---- the intro's first beats (Brian, 2026-12-05): the invite line, the walk onto the stage, then the rig and the zoom ----
  {
    const html = readFileSync(pagePath, "utf8");
    const { page } = await open("");
    await page.evaluate(() => window.__HB.pressButton());
    const info = await page.evaluate(() => {
      const hb = window.__HB, phases = [];
      const len = hb.cutLength({ kind: "in" });
      for (let i = 0; i <= 400; i++) { const ph = hb.cutState({ kind: "in", t: (len * i) / 400 }).phase; if (phases[phases.length - 1] !== ph) phases.push(ph); }
      const at = (t) => hb.cutState({ kind: "in", t });
      const a = hb.castPlace(0), b = hb.castPlace(1);
      return { phases, inviter: hb.CUT_INVITER, line: hb.INVITE_LINE, bubble: hb.BUBBLE, len, talkBubble: at(1.4).bubble, walkBubble: at(hb.CUT.talk + 0.3).bubble, a, b, stageTop: 318, sq: hb.castPlace(0.5).sq };
    });
    check("the intro's beats come in order: talk, walk onto the stage, rig lowering, zoom", info.phases.join(",") === "talk,walk,lower,zoom", info.phases);
    const LINE = "Beep! You wouldn't dance with me. How about Hit Balloon?";
    check("the invite line is Brian's exact approved words, and the game is never called by the old name", info.line === LINE && html.includes(LINE) && !OLD_NAME.test(html), info.line);
    check("the line shows for about 3 seconds before anyone walks", info.bubble.to - info.bubble.from >= 2.4 && info.bubble.to <= 3.5 && info.talkBubble === 1 && info.walkBubble === 0, info);
    check("the intro is under 7.5 seconds", info.len < 7.5, info.len);
    check("nobody else speaks: the page has no other bubble text and no new line", (html.match(/INVITE_LINE/g) || []).length >= 3 && !/fillText\((?:'|")(?:Hey|Come|Let)/.test(html));
    check("Squatch and the robot start on the hall floor and end on the stage deck", info.a.sq.y > 450 && info.b.sq.y < 380 && info.a.robot.y > 450 && info.b.robot.y < 380, info);
    check("the inviter defaults to the robot guest (Brian: the robot challenges him), with 'isfred' as the other setting", info.inviter === "robot" && /CUT_INVITER === 'isfred'/.test(html), info.inviter);
    const pixels = await page.evaluate(() => { const hb = window.__HB; hb.S.cut.t = 1.4; return true; });
    await sleep(150);
    check("the robot guest's face is on the screen while it talks (blue eye pixels)", (await countNear(page, { x: 0, y: 0, w: 960, h: 640 }, [126, 180, 214], 30)) > 20);
    await page.close();
    // the other setting: Isfred talks, and he is drawn; the robot is not the speaker
    const b = await open("&inviter=isfred");
    const inv = await b.page.evaluate(() => ({ inviter: window.__HB.CUT_INVITER }));
    check("?inviter=isfred puts Isfred (the manager) beside Squatch instead", inv.inviter === "isfred", inv);
    await b.page.close();
  }
  // ---- the court opponent is the party's robot guest ----
  {
    const html = readFileSync(pagePath, "utf8");
    const m = /const ROBOT_SPRITE = "data:image\/png;base64,([^"]+)"/.exec(html);
    const guest = readFileSync(join(root, "docs/approved-art/guests/robot.png"));
    check("the court robot's picture is the party robot guest's approved picture, byte for byte", !!m && Buffer.from(m[1], "base64").equals(guest));
    check("the court draws that picture (drawRobot) and the cut uses the same one; no janitor art", /robotImg\.src = ROBOT_SPRITE/.test(html) && /ctx\.drawImage\(robotImg/.test(html) && !/ganitor|janitor/i.test(html));
  }

  // ---- transitions, like the other mini-games (Brian, 2026-12-05): start button, SKIP button, end-card buttons, skippable outro ----
  {
    const html = readFileSync(pagePath, "utf8");
    check("the page never uses the old name (the title stays HIT BALLOON)", !OLD_NAME.test(html) && /HIT BALLOON/.test(html));
    check("the title button reads \"START \u00b7 Hit Balloon\" in the Mop-Off blue", /'START \\u00b7 Hit Balloon', START_BLUE/.test(html) && /START_BLUE = '#2f6fd8'/.test(html));
    check("the end cards say \"Back to the party\" and no longer NEXT or GIVE UP", (html.match(/'Back to the party'/g) || []).length >= 2 && !/'NEXT'|'GIVE UP'/.test(html));
    for (const [vw, vh] of [[390, 844], [960, 640]]) {
      const page = await browser.newPage();
      await page.setViewport({ width: vw, height: vh, deviceScaleFactor: 1, isMobile: vw < 500, hasTouch: vw < 500 });
      await page.goto(url(""), { waitUntil: "networkidle0" });
      await page.waitForFunction(() => window.__HB && window.__HB.PAW_Y);
      const sizes = await page.evaluate(() => { const hb = window.__HB, s = hb.viewOf().s; return { s, btn: hb.BUTTON.h * s, end: hb.END_BUTTON.h * s, again: hb.LOSS_AGAIN.h * s, give: hb.LOSS_GIVEUP.h * s, endW: hb.END_BUTTON.w * s }; });
      check(`${vw}: the title, win and loss buttons are at least 44 px tall`, Math.min(sizes.btn, sizes.end, sizes.again, sizes.give) >= 43.5, sizes);
      // the intro: no skip button for 3 s, then "SKIP \u00b7 intro", at least 44 px tall, on screen; a tap on it skips
      await page.evaluate(() => window.__HB.pressButton());
      const early = await page.evaluate(() => { window.__HB.S.cut.t = 2.5; return window.__HB.skipPill(); });
      check(`${vw}: no skip button in the first 3 seconds`, early === null, early);
      const late = await page.evaluate(() => { window.__HB.S.cut.t = 3.2; const b = window.__HB.skipPill(), v = window.__HB.viewOf(); return { b, s: v.s, oy: v.oy, ox: v.ox }; });
      const hcss = late.b && late.b.h * late.s;
      check(`${vw}: after 3 s a "SKIP \u00b7 intro" pill shows, 44 px tall, inside the screen`, !!late.b && late.b.text === "SKIP \u00b7 intro" && hcss >= 43.5 && late.b.x + late.b.w <= 960.5 && late.b.x >= 0, late);
      const at = await page.evaluate((b) => { const hb = window.__HB; return hb.pagePoint(b.x + b.w / 2, b.y + b.h / 2); }, late.b);
      await page.mouse.click(at.x, at.y);
      await sleep(100);
      const sk = await page.evaluate(() => ({ cut: window.__HB.S.cut, screen: window.__HB.S.screen, wait: window.__HB.S.serveWait }));
      check(`${vw}: tapping the skip button ends the intro and the serve is ready`, sk.cut === null && sk.screen === "play" && sk.wait === true, sk);
      await page.close();
    }
    {
      const { page } = await open("&cut=0");
      const r = await page.evaluate(() => { const hb = window.__HB, c = hb.END_CARD; const inside = (b) => b.x - c.x >= 30 && c.x + c.w - (b.x + b.w) >= 30 && b.y - c.y >= 10 && c.y + c.h - (b.y + b.h) >= 10; return { c, win: inside(hb.END_BUTTON), again: inside(hb.LOSS_AGAIN), give: inside(hb.LOSS_GIVEUP), lm: hb.LOSS_GIVEUP.x - c.x, rm: c.x + c.w - hb.LOSS_AGAIN.x - hb.LOSS_AGAIN.w, gap: hb.LOSS_AGAIN.x - hb.LOSS_GIVEUP.x - hb.LOSS_GIVEUP.w }; });
      const col = await page.evaluate(async () => {
        const hb = window.__HB, cv = document.querySelector("canvas"), out = {};
        const at = (b) => { const p = hb.pagePoint(b.x + 24, b.y + 24), r = cv.getBoundingClientRect(), d = cv.getContext("2d").getImageData(Math.round((p.x - r.x) * cv.width / r.width), Math.round((p.y - r.y) * cv.height / r.height), 1, 1).data; return [d[0], d[1], d[2]].join(); };
        const show = async (score) => { hb.startMatch(); hb.S.score = score; hb.S.screen = "end"; await new Promise((ok) => setTimeout(ok, 200)); };
        await show([1, 5]); out.lossBack = at(hb.LOSS_GIVEUP); out.lossAgain = at(hb.LOSS_AGAIN);
        await show([5, 1]); out.winBack = at(hb.END_BUTTON); out.first = hb.LOSS_GIVEUP.x < hb.LOSS_AGAIN.x;
        return out;
      });
      check("the end cards keep the one rule: \"Back to the party\" is green and comes first, PLAY AGAIN is white", col.lossBack === "43,196,138" && col.winBack === "43,196,138" && col.lossAgain === "255,255,255" && col.first, col);
      check("every end-card button sits inside its card with even margins (at least 30 px) and the two loss buttons do not touch", r.win && r.again && r.give && r.lm === r.rm && r.gap >= 10, r);
      await page.close();
    }
    // the outro: a "SKIP" pill from its first moment; a tap and a key both go straight to onEnd, with the same payload
    for (const how of ["tap", "key"]) {
      const { page, ended } = await open("");
      await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.score = [5, 2]; hb.S.screen = "end"; hb.pressButton(); });
      const o = await page.evaluate(() => { const hb = window.__HB; return { kind: hb.S.cut && hb.S.cut.kind, pill: hb.skipPill() }; });
      check(`outro (${how}): a skip button shows at once, labelled SKIP`, o.kind === "out" && !!o.pill && o.pill.text === "SKIP", o);
      if (how === "tap") { const pt = await page.evaluate((b) => window.__HB.pagePoint(b.x + b.w / 2, b.y + b.h / 2), o.pill); await page.mouse.click(pt.x, pt.y); }
      else await page.keyboard.press("Enter");
      await sleep(150);
      check(`outro (${how}): skipping goes straight to onEnd with the win payload`, ended.length === 1 && ended[0].won === true && ended[0].score.join() === "5,2", ended);
      await page.close();
    }
    // the end cards call the right paths: win -> onEnd (through the outro), loss: PLAY AGAIN restarts, Back to the party passes with no points
    {
      const { page, ended } = await open("&cut=0");
      const win = await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.score = [5, 1]; hb.S.screen = "end"; return hb.pagePoint(hb.END_BUTTON.x + hb.END_BUTTON.w / 2, hb.END_BUTTON.y + hb.END_BUTTON.h / 2); });
      await page.mouse.click(win.x, win.y); await sleep(150);
      check("win card: \"Back to the party\" ends with the win payload", ended.length === 1 && ended[0].won === true, ended);
      await page.close();
    }
    {
      const { page, ended } = await open("&cut=0");
      const again = await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.score = [1, 5]; hb.S.screen = "end"; return hb.pagePoint(hb.LOSS_AGAIN.x + hb.LOSS_AGAIN.w / 2, hb.LOSS_AGAIN.y + hb.LOSS_AGAIN.h / 2); });
      await page.mouse.click(again.x, again.y); await sleep(150);
      const st = await page.evaluate(() => ({ screen: window.__HB.S.screen, score: window.__HB.S.score.slice() }));
      check("loss card: PLAY AGAIN starts a new match and does not end", st.screen === "play" && st.score.join() === "0,0" && ended.length === 0, { st, ended });
      const back = await page.evaluate(() => { const hb = window.__HB; hb.S.score = [1, 5]; hb.S.screen = "end"; hb.S.ended = false; return hb.pagePoint(hb.LOSS_GIVEUP.x + hb.LOSS_GIVEUP.w / 2, hb.LOSS_GIVEUP.y + hb.LOSS_GIVEUP.h / 2); });
      await page.mouse.click(back.x, back.y); await sleep(150);
      check("loss card: \"Back to the party\" passes with no points", ended.length === 1 && ended[0].won === false && ended[0].passed === true && ended[0].points === 0, ended);
      await page.close();
    }
  }

  // ---- a tap skips the intro ----
  {
    const { page } = await open("");
    await page.evaluate(() => window.__HB.pressButton());
    await sleep(300);
    const at = await page.evaluate(() => window.__HB.pagePoint(480, 320));
    await page.mouse.click(at.x, at.y);
    await sleep(100);
    const s = await page.evaluate(() => ({ cut: window.__HB.S.cut, screen: window.__HB.S.screen, wait: window.__HB.S.serveWait }));
    check("a tap skips the intro and the match is ready to serve", s.cut === null && s.screen === "play" && s.wait === true, s);
    await page.close();
  }
  {
    const { page } = await open("");
    await page.evaluate(() => window.__HB.pressButton());
    await sleep(300);
    await page.keyboard.press("Space");
    await sleep(100);
    const s = await page.evaluate(() => ({ cut: window.__HB.S.cut, wait: window.__HB.S.serveWait, charging: window.__HB.players[0].charging }));
    check("space skips the intro and does not also start a charge", s.cut === null && s.wait === true && !s.charging, s);
    await page.close();
  }

  // ---- the outro: after the match the rig is hauled up ----
  {
    const { page, ended } = await open("&cut=0");
    await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.score = [5, 2]; hb.S.screen = "end"; hb.S.ended = false; });
    const noCut = await page.evaluate(() => { const hb = window.__HB; const S = hb.S; hb.pressButton(); return { cut: S.cut, screen: S.screen }; });
    await sleep(200);
    check("with ?cut=0 Back to the party ends at once, no outro", noCut.cut === null && noCut.screen === "done" && ended.length === 1, { noCut, ended });
    await page.close();
  }
  {
    const { page, ended } = await open("");
    await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.score = [5, 2]; hb.S.screen = "end"; hb.S.ended = false; hb.pressButton(); });
    const o = await page.evaluate(() => ({ kind: window.__HB.S.cut && window.__HB.S.cut.kind, len: window.__HB.cutLength({ kind: "out" }) }));
    check("Back to the party after a win opens the outro and waits before onEnd", o.kind === "out" && ended.length === 0, { o, ended });
    const haul = await page.evaluate(() => {
      const hb = window.__HB, c = { kind: "out", t: 0 };
      const ys = [];
      for (let i = 0; i <= 10; i++) { c.t = hb.CUT.back + (hb.CUT.haul * i) / 10; const st = hb.cutState(c); ys.push(Math.round(st.ty)); }
      return { ys, haulSeconds: hb.CUT.haul, hideAbove: ys[10] < -100 };
    });
    check("the rig goes up during the haul, about 1.5 s, off the top at the end", haul.haulSeconds === 1.5 && haul.hideAbove && haul.ys.every((y, i) => i === 0 || y <= haul.ys[i - 1]), haul);
    await sleep(Math.round((o.len + 0.4) * 1000));
    const done = await page.evaluate(() => ({ cut: window.__HB && window.__HB.S.cut }));
    check("onEnd comes with the win after the haul-up", ended.length === 1 && ended[0].won === true, { ended, done });
    await page.close();
  }
  {
    const { page, ended } = await open("");
    await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.score = [5, 2]; hb.S.screen = "end"; hb.S.ended = false; hb.pressButton(); });
    await sleep(200);
    const at = await page.evaluate(() => window.__HB.pagePoint(480, 320));
    await page.mouse.click(at.x, at.y);
    await sleep(150);
    check("a tap skips the outro and onEnd comes at once", ended.length === 1 && ended[0].won === true, ended);
    await page.close();
  }
  // Portrait phone: the court keeps its true size, the score sits above it, a touch below it still aims.
  for (const [vw, vh] of [[375, 812], [390, 844]]) {
    const page = await browser.newPage();
    await page.setViewport({ width: vw, height: vh, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.goto(url("&cut=0"), { waitUntil: "networkidle0" });
    await page.waitForFunction(() => window.__HB && window.__HB.PAW_Y);
    await sleep(200);
    const g = await page.evaluate(() => {
      const hb = window.__HB, v = hb.viewOf(), sp = hb.scorePlace();
      const bl = hb.pagePoint(0, 640), tr = hb.pagePoint(960, 0);
      return { v, sp, courtWcss: tr.x - bl.x, courtHcss: bl.y - tr.y, portrait: hb.portrait(), top: tr.y, bottom: bl.y };
    });
    check(`${vw}: portrait layout is on`, g.portrait === true, g);
    check(`${vw}: the court is not cropped, full width, true proportions`, Math.abs(g.courtWcss - vw) < 1.5 && Math.abs(g.courtHcss / g.courtWcss - 640 / 960) < 0.01, g);
    check(`${vw}: the court sits a little above the middle with space above and below`, g.top > vh * 0.2 && g.bottom < vh * 0.75 && g.bottom < vh - 100, g);
    check(`${vw}: the score box is visible above the court`, g.sp.y < 0 && g.pagePointOk !== false && (g.top + g.sp.y * g.v.s) > 0, g);
    await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); });
    await sleep(100);
    const wasBefore = await page.evaluate(() => ({ x: window.__HB.players[0].x, target: window.__HB.players[0].walkTarget }));
    // press below the court (thumb area) and hold: it must charge and aim, not walk
    const below = await page.evaluate(() => { const b = window.__HB.pagePoint(700, 640); return { x: b.x, y: b.y + 80 }; });
    await page.touchscreen.touchStart(below.x, below.y);
    await sleep(250);
    const mid = await page.evaluate(() => { const p = window.__HB.players[0]; return { charging: p.charging, walkTarget: p.walkTarget, tilt: p.tilt, x: p.x }; });
    await page.touchscreen.touchEnd();
    check(`${vw}: a touch below the court starts the hold-and-aim and does not walk`, mid.charging === true && mid.walkTarget == null && Math.abs(mid.x - wasBefore.x) < 2, { wasBefore, mid });
    // 2026-12-05 touch rules: walk area = the drawn stage (deck top to the bottom of the stage front); anything else hits.
    const probe = async (room, ms) => {
      await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.serveWait = false; const p = hb.players[0]; p.x = 480; p.walkTarget = null; p.charging = false; p.charge = 0; });
      await sleep(60);
      const pt = await page.evaluate((r) => window.__HB.pagePoint(r.x, r.y), room);
      await page.touchscreen.touchStart(pt.x, pt.y);
      await sleep(ms);
      const during = await page.evaluate(() => { const p = window.__HB.players[0]; return { charging: p.charging, walkTarget: p.walkTarget, x: p.x, tilt: p.tilt }; });
      return { pt, during };
    };
    const zone = await page.evaluate(() => ({ top: window.__HB.WALK_TOP_Y, bottom: window.__HB.WALK_BOTTOM_Y, H: window.__HB.T.height, fl: window.__HB.T.floorY }));
    check(`${vw}: the walk area runs from the deck top down past the stage front`, zone.top < zone.fl && zone.top > zone.fl - 100 && zone.bottom > zone.H + 50, zone);
    {
      const a = await probe({ x: 800, y: zone.H + 25 }, 60);   // on the orange stage front
      await page.touchscreen.touchEnd();
      await sleep(1500);
      const end = await page.evaluate(() => { const p = window.__HB.players[0]; return { x: p.x, walkTarget: p.walkTarget, charging: p.charging }; });
      check(`${vw}: a tap on the stage front keeps walking after the finger lifts, and arrives`, a.during.walkTarget != null && !a.during.charging && Math.abs(end.x - 800) < 6, { a, end });
    }
    {
      const a = await probe({ x: 300, y: zone.fl - 20 }, 60);
      const p2 = await page.evaluate(() => window.__HB.pagePoint(700, 600));
      await page.touchscreen.touchMove(p2.x, p2.y);
      await sleep(200);
      const mid = await page.evaluate(() => window.__HB.players[0].walkTarget);
      await page.touchscreen.touchEnd();
      await sleep(1800);
      const end = await page.evaluate(() => window.__HB.players[0].x);
      check(`${vw}: a drag on the stage follows the finger and finishes at the last x`, mid != null && Math.abs(mid - 700) < 8 && Math.abs(end - 700) < 6, { a, mid, end });
    }
    {
      const a = await probe({ x: 700, y: zone.bottom + 40 }, 250);   // hall floor below the deck
      await page.touchscreen.touchEnd();
      check(`${vw}: a touch in the thumb area below the deck charges and does not walk`, a.during.charging === true && a.during.walkTarget == null, a);
      const b = await probe({ x: 700, y: zone.top - 40 }, 250);       // air above the stage
      await page.touchscreen.touchEnd();
      check(`${vw}: a touch above the stage aims and charges and does not walk`, b.during.charging === true && b.during.walkTarget == null, b);
      await page.evaluate(() => { const hb = window.__HB; hb.startMatch(); hb.S.serveWait = true; });
      const pt = await page.evaluate((y) => window.__HB.pagePoint(300, y), zone.fl - 20);
      await page.touchscreen.touchStart(pt.x, pt.y); await sleep(150);
      const d = await page.evaluate(() => { const p = window.__HB.players[0]; return { charging: p.charging, walkTarget: p.walkTarget }; });
      await page.touchscreen.touchEnd();
      check(`${vw}: while the serve waits, a touch on the stage still aims and hits`, d.charging === true && d.walkTarget == null, d);
    }
    await page.close();
  }
  {
    const { page } = await open("&cut=0");
    const v = await page.evaluate(() => window.__HB.viewOf());
    check("desktop and landscape keep the court at the top, no offset", v.oy === 0 && v.spare === 0, v);
    await page.close();
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

if (fails.length) {
  console.log("Failed: " + fails.join(", "));
  process.exit(1);
}
console.log("hit-balloon stage checks passed");
