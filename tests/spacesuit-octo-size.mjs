/**
 * Spacesuit Parkour: the octopus never shrinks (Brian, Dec 7 2026: "It's an octopus: it squeezes through anything at
 * full size"). Every frame it is drawn, the page reports the smallest scale it was really drawn at (read off the
 * canvas while drawing it), as a share of its normal chase size, less only how far off it is: running off to the far
 * hatch it gets smaller on screen exactly as much as the hatch does, and no more. Squash and stretch keep their area.
 * This suite fails if that ever dips below 1, at any frame, on both courses:
 * - the whole regular course to the win, including the walk to the hatch, the grate and the squeeze through the vent
 *   (on a phone held upright and sideways);
 * - a regular run where he is hit again and again, with its lunges and the grab;
 * - FOREVER: a long run, its grab, and Otis's escape, after which the octopus comes back from behind.
 *   SSQ_PORT_OFFSET=8100 node tests/spacesuit-octo-size.mjs
 * The page's frames are stepped by the test (1/30 s each).
 */
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root } from "./game-page.mjs";

const port = 8993 + PORT_OFFSET;
const fails = [];
function check(name, ok, info) {
  console.log((ok ? "PASS " : "FAIL ") + name + (ok || info === undefined ? "" : " " + JSON.stringify(info)));
  if (!ok) fails.push(name);
}

const { FEEL_COURSE, FEEL_FOREVER } = await import("../src/modules/spacesuit-feel.js");
const between = (src, start, end) => {
  const at = src.indexOf(start);
  return src.slice(at + start.length, src.indexOf(end, at) + 1);
};
const CAREFUL = between(readFileSync(new URL("./spacesuit-feel.mjs", import.meta.url), "utf8"), "const CAREFUL = `", "}`;");
const { OTIS_CHASE } = await import("../src/modules/spacesuit-otis.js");
const OTIS = between(readFileSync(new URL("./spacesuit-otis.mjs", import.meta.url), "utf8"), "const DRIVE = `", "}`").replace("OTIS_CATCH", String(OTIS_CHASE.catchAt));

const TYPES = { html: "text/html", js: "text/javascript", mjs: "text/javascript", css: "text/css", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg", json: "application/json", svg: "image/svg+xml" };
const server = http.createServer((req, res) => {
  const file = normalize(join(root, decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(port, "127.0.0.1", r));
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });

async function open(width, height) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewport({ width, height, deviceScaleFactor: 2, isMobile: width < 600, hasTouch: width < 600 });
  await page.evaluateOnNewDocument(() => {
    window.__rafQ = [];
    window.requestAnimationFrame = (f) => { window.__rafQ.push(f); return 1; };
    window.cancelAnimationFrame = () => {};
    window.__now = 1000;
    window.__step = (n) => {
      for (let i = 0; i < n; i++) {
        window.__now += 1000 / 30;
        const q = window.__rafQ;
        window.__rafQ = [];
        q.forEach((f) => f(window.__now));
      }
    };
  });
  await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?test=1`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.startSpacesuitFeel);
  return { ctx, page, errors };
}

// Runs one game to its end (or `seconds`), logging the octopus's drawn size every frame. `stopAt` (seconds of play)
// stops the driving, so he runs into things until the octopus grabs him.
async function run(page, opts, drive, seconds, stopAt) {
  return page.evaluate((opts, drive, frames, stopAt) => {
    localStorage.clear();
    if (window.__g) window.__g.stop();
    window.__pulse = 0;
    window.__mode = opts.mode;
    const steer = drive ? (0, eval)("(" + drive + ")") : () => ({});
    let state = null;
    let ended = false;
    window.__g = window.startSpacesuitFeel(document.getElementById("game"), Object.assign({}, opts, {
      look: true,
      drive: (s) => (stopAt != null && s.seconds >= stopAt ? {} : steer(s) || {}),
      onTick: (s) => { state = s; },
      onEnd: () => { ended = true; },
    }));
    const out = { min: Infinity, minAt: null, drawn: 0, phases: {}, squeezeFrames: 0, walkFrames: 0, grab: 0, stages: [] };
    for (let i = 0; i < frames && !ended; i++) {
      window.__step(1);
      const s = state;
      if (!s) continue;
      if (s.otis && out.stages[out.stages.length - 1] !== s.otis.stage) out.stages.push(s.otis.stage);
      if (s.octoSize != null) {
        out.drawn += 1;
        out.phases[s.phase] = (out.phases[s.phase] || 0) + 1;
        if (s.squeeze > 0) out.squeezeFrames += 1;
        if (s.phase === "ending" && s.ending > 3.2 && s.ending < 4) out.walkFrames += 1;
        if (s.phase === "grab") out.grab += 1;
        if (s.octoSize < out.min) { out.min = s.octoSize; out.minAt = { phase: s.phase, x: Math.round(s.x), ending: s.ending, squeeze: s.squeeze, otis: s.otis && s.otis.stage }; }
      }
      if (s.phase === "win" || s.phase === "lose" || s.phase === "forever") break;
    }
    out.end = state && state.phase;
    out.knocks = state ? state.knocks : 0;
    return out;
  }, opts, drive, Math.round(seconds * 30), stopAt == null ? null : stopAt);
}

const LIMIT = 0.999;
const say = (r) => ({ min: +r.min.toFixed(4), minAt: r.minAt, drawn: r.drawn, knocks: r.knocks, phases: r.phases, end: r.end });

{
  const { ctx, page, errors } = await open(375, 812);
  const whole = await run(page, { from: 30, octoMiss: 0.5 }, CAREFUL, 300);
  check("regular course, whole run to the win: the octopus is drawn in the chase (tripping over pieces, squashing as it lands) and at the end", whole.end === "win" && whole.knocks > 3 && whole.drawn > 2000 && whole.squeezeFrames > 20 && whole.walkFrames > 10, say(whole));
  check(`regular course, whole run: it is never drawn smaller than its chase size, at any frame (smallest ${whole.min.toFixed(3)})`, whole.min >= LIMIT, say(whole));

  const hit = await run(page, { from: 30 }, CAREFUL, 200, 12);
  check("regular course, hit again and again: the octopus grabs him", hit.end === "lose" && hit.grab > 10, say(hit));
  check(`regular course, hit and grabbed: never smaller than its chase size (smallest ${hit.min.toFixed(3)})`, hit.min >= LIMIT, say(hit));

  const fc = FEEL_FOREVER.foreverCourse(2026);
  FEEL_FOREVER.growForever(fc, 30000);
  const forever = await run(page, { forever: true, seed: 2026, from: 30 }, CAREFUL, 200, 55);
  check("FOREVER, a long run then the grab: the octopus chases the whole way", forever.end === "forever" && forever.drawn > 1200 && forever.grab > 10, say(forever));
  check(`FOREVER, long run and grab: never smaller than its chase size (smallest ${forever.min.toFixed(3)})`, forever.min >= LIMIT, say(forever));

  const oc = FEEL_FOREVER.foreverCourse(777);
  FEEL_FOREVER.growForever(oc, 60000);
  const g3 = oc.pieces.filter((p) => p.kind === "gap")[2];
  const escape = await run(page, { forever: true, seed: 777, from: g3.s - 900, mode: "escape" }, OTIS, 150);
  check("FOREVER, Otis escapes: the octopus comes back and chases again", escape.stages.includes("gone") && (escape.phases.play || 0) > 60, { stages: escape.stages, ...say(escape) });
  check(`FOREVER, after Otis's escape: never smaller than its chase size (smallest ${escape.min.toFixed(3)})`, escape.min >= LIMIT, say(escape));
  check("no page errors (phone, upright)", errors.length === 0, errors);
  await ctx.close();
}

{
  const { ctx, page, errors } = await open(844, 390);
  const end = await run(page, { from: FEEL_COURSE.HATCH_S - 500 }, CAREFUL, 90);
  check("regular course end, phone sideways: it walks to the hatch and squeezes in", end.end === "win" && end.squeezeFrames > 20, say(end));
  check(`regular course end, phone sideways: never smaller than its chase size (smallest ${end.min.toFixed(3)})`, end.min >= LIMIT, say(end));
  check("no page errors (phone, sideways)", errors.length === 0, errors);
  await ctx.close();
}

await browser.close();
server.close();
console.log(fails.length ? `${fails.length} FAILED` : "ALL PASSED");
process.exit(fails.length ? 1 : 0);
