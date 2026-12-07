/**
 * The Spacesuit Parkour feel page in WebKit, the engine of every iPhone browser (Safari, Brave), at iPhone size with
 * fresh storage (Brian, Dec 7 2026: on his iPhone the round 6 page went to a blank navy screen mid-opening).
 *   SSQ_PORT_OFFSET=7200 node tests/spacesuit-feel-webkit.mjs
 * Needs WebKit for Playwright once: npx playwright install webkit. Without it the suite says so and checks nothing.
 */
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { PORT_OFFSET, root, sleep } from "./game-page.mjs";

let webkit, devices;
try {
  ({ webkit, devices } = await import("playwright"));
} catch {
  console.log("NOT ASSESSED: playwright is not installed (npm install)");
  process.exit(0);
}

const port = 8977 + PORT_OFFSET;
const elsewherePort = 8997 + PORT_OFFSET;
const TYPES = { html: "text/html", js: "application/javascript", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg", json: "application/json" };
// The second server is "another site" (a different port), where the first forwards pictures when the page asks.
// A picture asked for cross-origin carries no cookie, so the forwarded address says when that site refuses it.
const serve = (forward) => (req, res) => {
  const refused = !forward && (req.url || "").startsWith("/refused/");
  const path = refused ? req.url.slice("/refused".length) : req.url || "/";
  const file = normalize(join(root, decodeURIComponent(new URL(path, "http://127.0.0.1").pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  if (forward && /\.(png|jpg|webp)$/.test(file) && /elsewhere=[12]/.test(req.headers.cookie || "")) {
    res.writeHead(301, { location: `http://127.0.0.1:${elsewherePort}${/elsewhere=2/.test(req.headers.cookie) ? "/refused" : ""}${req.url}` });
    res.end();
    return;
  }
  const allow = refused ? {} : { "access-control-allow-origin": "*" };
  res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] || "application/octet-stream", ...allow });
  res.end(readFileSync(file));
};
const server = http.createServer(serve(true));
const elsewhere = http.createServer(serve(false));
await new Promise((ok) => server.listen(port, "127.0.0.1", ok));
await new Promise((ok) => elsewhere.listen(elsewherePort, "127.0.0.1", ok));

let browser;
try {
  browser = await webkit.launch();
} catch (e) {
  console.log("NOT ASSESSED: WebKit for Playwright is not installed (npx playwright install webkit)");
  server.close();
  elsewhere.close();
  process.exit(0);
}

let failed = 0;
function check(name, ok, detail) {
  console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(detail)));
  if (!ok) failed += 1;
}

// Counts canvases made, and logs any frame that throws, before the page's own code runs.
const WATCH = () => {
  window.__canvases = 0;
  window.__pictures = {};
  const set = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src").set;
  Object.defineProperty(HTMLImageElement.prototype, "src", {
    configurable: true,
    get() { return this.getAttribute("src") || ""; },
    set(v) {
      this.addEventListener("load", () => { if (this.naturalWidth) window.__pictures[String(v).split("/").pop()] = true; });
      set.call(this, v);
    },
  });
  const make = document.createElement.bind(document);
  document.createElement = (tag, o) => {
    if (String(tag).toLowerCase() === "canvas") window.__canvases += 1;
    return make(tag, o);
  };
};

const SHOW = () => {
  const c = document.getElementById("game");
  const colours = new Set();
  try {
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    for (let i = 0; i < d.length; i += 4 * 97) colours.add((d[i] >> 3) + "," + (d[i + 1] >> 3) + "," + (d[i + 2] >> 3));
  } catch (e) {
    colours.add("the browser would not let the picture be read: " + e.message);
  }
  const s = window.__game && window.__game.snapshot();
  return { colours: colours.size, phase: s && s.phase, intro: s && s.intro, errors: window.__game ? (window.__game.frameErrors || []).slice() : null, canvases: window.__canvases };
};

async function open(slowPictures, picturesElsewhere, query) {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  await ctx.addInitScript(WATCH);
  if (slowPictures) await ctx.route(/\.(png|jpg|webp)$/, async (r) => { await sleep(3500); r.continue(); });
  // As raw.githack.com does: every picture is forwarded to another site (raw.githubusercontent.com), which allows it.
  // "refused": that other site does not allow it, so a picture asked for cross-origin is refused.
  if (picturesElsewhere) await ctx.addCookies([{ name: "elsewhere", value: picturesElsewhere === "refused" ? "2" : "1", url: `http://127.0.0.1:${port}/` }]);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html${query || ""}`, { waitUntil: "commit" });
  return { ctx, page, errors };
}

try {
  // As Brian opens it: a new browser, nothing saved, the pictures arriving at once.
  {
    const { ctx, page, errors } = await open(false);
    await page.waitForFunction(() => window.__game, null, { timeout: 15000 });
    await sleep(600);
    const first = await page.evaluate(SHOW);
    check("in WebKit at iPhone size the page draws its first frame of the opening", first.colours > 20 && first.phase === "intro", first);
    await page.waitForFunction(() => window.__game.snapshot().phase === "play", null, { timeout: 40000 });
    await sleep(800);
    const run = await page.evaluate(SHOW);
    check("in WebKit the opening plays through every beat into the run, still drawing", run.phase === "play" && run.colours > 20, run);
    check("in WebKit no frame throws and the page reports no error", run.errors.length === 0 && errors.length === 0, { frame: run.errors, page: errors });
    await ctx.close();
  }
  // On a slow phone connection the guest pictures come late: the opening must not make a canvas each frame meanwhile
  // (iPhone Safari caps the memory all canvases share).
  {
    const { ctx, page, errors } = await open(true);
    await page.waitForFunction(() => window.__game, null, { timeout: 15000 });
    await sleep(3000);
    const waiting = await page.evaluate(SHOW);
    await page.waitForFunction(() => window.__game.snapshot().phase === "play", null, { timeout: 45000 });
    await sleep(800);
    const after = await page.evaluate(SHOW);
    check("while the pictures load the opening keeps drawing and makes only a few canvases", waiting.colours > 3 && waiting.canvases <= 4 && after.canvases <= 4, { waiting, after });
    check("with slow pictures it still reaches the run with no error", after.phase === "play" && after.errors.length === 0 && errors.length === 0, { after, page: errors });
    await ctx.close();
  }
  // Opened through raw.githack.com, as Brian does (Dec 7 2026: the opening read back the octopus's pixels, the browser
  // refused because the picture came from another site, and that one refusal stopped the page drawing).
  {
    const { ctx, page, errors } = await open(false, true);
    await page.waitForFunction(() => window.__game, null, { timeout: 15000 });
    await page.waitForFunction(() => window.__game.snapshot().phase === "play", null, { timeout: 45000 }).catch(() => {});
    await sleep(800);
    const after = await page.evaluate(SHOW);
    check("with the pictures served from another site (as githack does) the opening plays into the run with no error", after.phase === "play" && after.colours > 20 && after.errors.length === 0 && errors.length === 0, { after, page: errors });
    await ctx.close();
  }
  // A host that forwards the pictures to a site that does not allow it: each picture is loaded again the plain way.
  {
    const { ctx, page } = await open(false, "refused");
    await page.waitForFunction(() => window.__game, null, { timeout: 15000 });
    await page.waitForFunction(() => window.__game.snapshot().phase === "play", null, { timeout: 45000 }).catch(() => {});
    await sleep(800);
    const after = await page.evaluate(() => ({ phase: window.__game.snapshot().phase, errors: window.__game.frameErrors.slice(), pictures: Object.keys(window.__pictures).sort() }));
    const want = ["octopus.png", "hall-room-empty-v3.png"];
    check("when the other site refuses cross-origin pictures, they load the plain way and the page still plays into the run", after.phase === "play" && after.errors.length === 0 && want.every((w) => after.pictures.includes(w)), after);
    await ctx.close();
  }
  // One frame that throws: logged, and the next frames still draw.
  {
    const { ctx, page, errors } = await open(false);
    await page.waitForFunction(() => window.__game && window.__game.snapshot().phase === "intro", null, { timeout: 15000 });
    await page.evaluate(() => {
      const fill = CanvasRenderingContext2D.prototype.fillRect;
      let once = true;
      CanvasRenderingContext2D.prototype.fillRect = function (...a) {
        if (once && this.canvas.id === "game") { once = false; throw new Error("one bad frame"); }
        return fill.apply(this, a);
      };
    });
    await page.waitForFunction(() => window.__game.snapshot().phase === "play", null, { timeout: 40000 });
    await sleep(800);
    const after = await page.evaluate(SHOW);
    check("a frame that throws is logged once and the page keeps drawing into the run", after.errors.length === 1 && after.errors[0] === "one bad frame" && after.phase === "play" && after.colours > 20, { after, page: errors });
    await ctx.close();
  }
  // Otis's room and chase (the FOREVER Easter egg) in WebKit: they draw, throw nothing and make no canvas each frame.
  {
    const { FEEL_FOREVER } = await import("../src/modules/spacesuit-feel.js");
    const course = FEEL_FOREVER.foreverCourse(777);
    FEEL_FOREVER.growForever(course, 60000);
    const gap3 = course.pieces.filter((p) => p.kind === "gap")[2];
    const { ctx, page, errors } = await open(false, false, "?test=1");
    await page.waitForFunction(() => window.startSpacesuitFeel, null, { timeout: 15000 });
    await page.evaluate((from) => {
      window.__game = startSpacesuitFeel(document.getElementById("game"), {
        forever: true, seed: 777, from,
        drive: (s) => {
          const a = s.act;
          // In the room, JUMP each time it waits (onto the octopus, onto Otis, out).
          if (s.phase === "room") { window.__rp = ((window.__rp || 0) + 1) % 6; return { jump: s.otis.roomWait && window.__rp < 3 }; }
          if (s.phase !== "play" || !a) return {};
          if (a.kind === "high" || a.kind === "duct" || a.kind === "swing") return { duck: true };
          if (a.kind === "gap" && !s.otis.stage) return {};
          if (a.kind === "low" || a.kind === "crate" || a.kind === "gap") return { jump: true };
          return {};
        },
      });
    }, gap3.s - 900);
    await page.waitForFunction(() => window.__game.snapshot().phase === "room", null, { timeout: 30000 });
    await sleep(1500);
    const room = await page.evaluate(SHOW);
    await page.waitForFunction(() => window.__game.snapshot().otis.stage === "chase", null, { timeout: 15000 });
    await sleep(3000);
    const chase = await page.evaluate(SHOW);
    check("in WebKit Otis's room and the chase after it draw, with no error and no new canvas each frame", room.phase === "room" && room.colours > 20 && chase.phase === "play" && chase.colours > 20 && chase.errors.length === 0 && errors.length === 0 && chase.canvases <= 4, { room, chase, page: errors });
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
  elsewhere.close();
}

if (failed) {
  console.log(failed + " failed");
  process.exit(1);
}
console.log("spacesuit feel webkit ok");
