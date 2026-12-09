/**
 * The chasing octopus meets the obstacles on screen (Brian, Dec 8 2026: "the octopus still doesn't get bothered by the
 * obstacles at all. It just runs right through them all. I'd like to see it have to jump up and over and down stuff, and
 * if it misses sometimes, it should run into it"):
 *   - over a low pipe or a crate it rises in a real arc and comes back down, with a squash on landing;
 *   - under a bar, a duct or a swing it flattens, at its full size (wider as it gets shorter, never smaller);
 *   - round a side block in its lane it slides over;
 *   - about one in five or four, with a seeded roll, it mistimes it and runs into it: a bump, the thing wobbles, it
 *     falls back (a little more room for Squatch), and it never drops out of the chase or loses him the run;
 *   - over a gap it floats as before.
 *   SSQ_PORT_OFFSET=7800 node tests/spacesuit-octo-obstacles.mjs
 * The page's frames are stepped by the test (1/30 s each), so every run plays the same way every time.
 */
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root } from "./game-page.mjs";

const port = 9283 + PORT_OFFSET;
const TYPES = { html: "text/html", js: "text/javascript", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg" };
const fails = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail === undefined || ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(label);
};

const { FEEL_COURSE: K, FEEL_FOREVER: F } = await import("../src/modules/spacesuit-feel.js");
const feelSrc = readFileSync(join(root, "src/modules/spacesuit-feel.js"), "utf8");
const between = (src, start, end) => {
  const at = src.indexOf(start);
  return src.slice(at + start.length, src.indexOf(end, at) + 1);
};
const CAREFUL = between(readFileSync(new URL("./spacesuit-feel.mjs", import.meta.url), "utf8"), "const CAREFUL = `", "}`;");

{
  check("it has an arc for a low pipe, a crate, a bar, a duct, a swing and a block, and none for a gap, a drop or a boost", /const OCTO_ARC = Object\.freeze\(\{ low: \d+, crate: \d+, high: \d+, duct: \d+, swing: \d+, block: \d+ \}\)/.test(feelSrc));
  const m = feelSrc.match(/const OCTO_MISS = ([\d.]+);/);
  check("the miss rate is between one in five and one in four", m && Number(m[1]) >= 0.2 && Number(m[1]) <= 0.25, m && m[1]);
  check("no yellow and no words were added for it", !/OCTO_[A-Z]+[^\n]*#(?:ff|f[0-9a-d])[0-9a-f]{2}[0-4]/i.test(feelSrc));
}

const server = http.createServer((req, res) => {
  const file = normalize(join(root, decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(port, "127.0.0.1", r));
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
const errors = [];

async function open(width, height) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width < 500, hasTouch: width < 500 });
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
  return { ctx, page };
}

// Plays a run, stepping frames, and returns what the octopus did frame by frame.
function play(page, opts, seconds, stayInLane = false) {
  return page.evaluate((opts, drive, frames, stay) => {
    if (window.__game) window.__game.stop();
    localStorage.clear();
    window.__rafQ = [];
    let state = null;
    window.__game = window.startSpacesuitFeel(document.getElementById("game"), Object.assign({}, opts, {
      look: true,
      drive: (() => {
        const d = (0, eval)("(" + drive + ")");
        return stay ? (snap) => Object.assign({}, d(snap), { left: false, right: false }) : d;
      })(),
      onTick: (s) => { state = s; },
    }));
    const f = [];
    for (let i = 0; i < frames; i++) {
      window.__step(1);
      const s = state;
      if (!s) continue;
      f.push({ p: s.phase, x: s.x, lift: s.octoLift, wide: s.octoWide, side: s.octoSide, land: s.octoLand, hit: s.octoHit, size: s.octoSize, knocks: s.knocks, chase: s.chase, hits: s.hits.length, octopus: s.octopus, mv: s.octoMove });
      if (s.phase !== "play") break;
    }
    return f;
  }, opts, CAREFUL, Math.round(seconds * 30), stayInLane);
}

// Episodes: runs of frames where pick(frame) > min, each with its peak and where in the run the peak was.
function episodes(frames, pick, min) {
  const eps = [];
  let cur = null;
  frames.forEach((fr, i) => {
    const v = pick(fr);
    if (v > min) {
      if (!cur) eps.push((cur = { from: i, vals: [] }));
      cur.vals.push(v);
    } else cur = null;
  });
  return eps.map((e) => {
    const peak = Math.max(...e.vals);
    const at = e.vals.indexOf(peak);
    const up = e.vals.slice(0, at + 1).every((v, i, a) => i === 0 || v >= a[i - 1] - 1e-6);
    const down = e.vals.slice(at).every((v, i, a) => i === 0 || v <= a[i - 1] + 1e-6);
    return { from: e.from, len: e.vals.length, peak, at, arc: up && down && at > 0 && at < e.vals.length - 1 };
  });
}

const regular = K.PIECES.filter((p) => p.kind === "low" || p.kind === "crate");
const ducks = K.PIECES.filter((p) => p.kind === "high" || p.kind === "duct" || p.kind === "swing");

{
  const { ctx, page } = await open(375, 812);
  // Never missing: it clears everything.
  const clear = await play(page, { from: 30, octoMiss: 0 }, 300);
  check("with no misses a careful run reaches the win", clear[clear.length - 1].p === "win" || clear[clear.length - 1].p === "ending", clear[clear.length - 1]);
  const hops = episodes(clear, (f) => f.lift, 2);
  check(`over every low pipe and crate it rises in a real arc and comes back down (${hops.length} hops for ${regular.length} of them)`, hops.length >= regular.length - 1 && hops.every((h) => h.arc), hops.filter((h) => !h.arc).slice(0, 3));
  check("each hop clears the thing: at least 40 px up at its top", hops.every((h) => h.peak >= 40), hops.map((h) => Math.round(h.peak)));
  const lands = hops.filter((h) => clear.slice(h.from + h.len - 2, h.from + h.len + 14).some((f) => f.land > 0.3));
  check("each hop ends in a squash on landing", lands.length >= hops.length - 1, { hops: hops.length, lands: lands.length });
  const flats = episodes(clear, (f) => f.wide, 1.05);
  check(`under every bar, duct and swing it flattens (${flats.length} for ${ducks.length} of them)`, flats.length >= ducks.length - 1 && flats.every((e) => e.peak >= 1.25), flats.map((e) => +e.peak.toFixed(2)));
  const play2 = clear.filter((f) => f.size != null);
  const smallest = Math.min(...play2.map((f) => f.size));
  check(`flattened or hopping, it is never drawn smaller than its chase size (smallest ${smallest.toFixed(3)})`, smallest >= 0.999, smallest);
  check("a hop never happens while it is flat, and it is not hopping and squashed at the same time", clear.every((f) => !(f.lift > 4 && f.wide > 1.05)), clear.find((f) => f.lift > 4 && f.wide > 1.05));
  check("with no misses the octopus is never knocked back, and he is never hit", clear.every((f) => f.knocks === 0 && f.hits === 0), clear.find((f) => f.knocks > 0));

  // Always missing: it runs into every one of them.
  const miss = await play(page, { from: 30, octoMiss: 1 }, 300);
  const end = miss[miss.length - 1];
  check("with every one a miss, a careful run still reaches the win (a miss never loses him the run)", end.p === "win" || end.p === "ending", end);
  const bumps = [];
  miss.forEach((f, i) => { if (f.hit && !(i && miss[i - 1].hit)) bumps.push(i); });
  check(`a miss is a clear bump (it throws its arms up, ${bumps.length} times)`, bumps.length >= 8, bumps.length);
  const knockAt = [];
  miss.forEach((f, i) => { if (i && f.knocks > miss[i - 1].knocks) knockAt.push(i); });
  const back = knockAt.filter((i) => miss[Math.min(miss.length - 1, i + 3)].chase - miss[i - 1].chase >= 20);
  check("at a miss it falls back (the gap to Squatch grows), giving him a little more room", knockAt.length >= 8 && back.length >= knockAt.length - 3, { knocks: knockAt.length, back: back.length, sample: knockAt.slice(0, 3).map((i) => [miss[i - 1].chase, miss[i].chase, miss[i + 3] && miss[i + 3].chase]) });
  check("a miss does not hit him, and it is never gone from the chase", miss.every((f) => f.hits === 0 && f.octopus), miss.find((f) => f.hits > 0 || !f.octopus));
  const sm = miss.filter((f) => f.size != null).map((f) => f.size);
  check("hitting things, it is never drawn smaller either", Math.min(...sm) >= 0.999, Math.min(...sm));
  const noHop = episodes(miss, (f) => f.lift, 2).filter((h) => h.peak > 30);
  check("a mistimed hop is early and small, never a full clear", noHop.length === 0, noHop.slice(0, 3));
  await ctx.close();
}

{
  // The same seeded course always misses in the same places, and about one in five or four are misses.
  const { ctx, page } = await open(375, 812);
  const SEEDS = [777, 2026, 5];
  let knocks = 0;
  let passed = 0;
  const first = [];
  for (const seed of SEEDS) {
    const f = await play(page, { forever: true, seed }, 100);
    const last = f[f.length - 1];
    const c = F.foreverCourse(seed);
    F.growForever(c, last.x + 4000);
    const groups = new Set(c.pieces.filter((p) => ["low", "crate", "high", "duct", "swing"].includes(p.kind) && p.s < last.x - 120).map((p) => p.group || p.id));
    knocks += last.knocks;
    passed += groups.size;
    first.push(last.knocks);
    check(`FOREVER seed ${seed}: the careful run is not lost to the octopus's misses (it is still running at ${Math.round(f.length / 30)} s)`, last.p === "play" || (last.p === "ending" && false), last.p);
  }
  const rate = knocks / passed;
  check(`about one in five or four obstacles is a miss (${knocks} of ${passed}, ${rate.toFixed(2)})`, rate > 0.13 && rate < 0.34, { knocks, passed });
  const again = [];
  for (const seed of SEEDS) again.push((await play(page, { forever: true, seed }, 100)).slice(-1)[0].knocks);
  check("the same seeds miss in the same places again", JSON.stringify(again) === JSON.stringify(first), { first, again });
  await ctx.close();
}

{
  // The side block (the regular course has one, two lanes wide). Beside it, in the lane Squatch dodges to, the octopus
  // squeezes past (tucked a little away from it); if his line goes through it (he did not dodge) it slides over. On a
  // phone it fills the gap between the buttons, so there it leans instead of sliding; this checks a wide screen.
  const { ctx, page } = await open(1100, 800);
  const f = await play(page, { from: 9000, octoMiss: 0 }, 60);
  const mv = f.filter((x) => Math.abs(x.side) > 8);
  const last = f[f.length - 1];
  check("beside the side block the octopus squeezes past, tucked at least 8 px away, with no knock, and back again", mv.length > 5 && last.knocks === 0 && f.some((x, i) => i > f.indexOf(mv[mv.length - 1]) && x.side === 0), { moved: mv.length, knocks: last.knocks, max: Math.max(...f.map((x) => Math.abs(x.side))), hits: last.hits });
  const stay = await play(page, { from: 9000, octoMiss: 0 }, 60, true);
  check("when his line goes through the block it slides over (a little, then back)", stay.some((x) => Math.abs(x.mv && x.mv.side) > 0.1) && stay[stay.length - 1].knocks === 0);
  // It runs the line Squatch ran, so a mistime at the block is only a knock if its lane is the block's: it is not, so a
  // mistimed octopus simply does not do the squeeze, and the run goes on.
  const miss = await play(page, { from: 9000, octoMiss: 1 }, 60);
  check("when it mistimes the block it does not squeeze past, and the run goes on", miss.every((x) => Math.abs(x.side) < 1) && !miss.some((x) => x.p === "lose" && x.x < 10500), miss.find((x) => Math.abs(x.side) >= 1));
  await ctx.close();
}

{
  // Over a gap it floats, as it does now: nothing hops or flattens for a gap with nothing near it.
  const { ctx, page } = await open(375, 812);
  let tested = null;
  for (const seed of [777, 2026, 5, 31337, 99, 4242]) {
    const c = F.foreverCourse(seed);
    F.growForever(c, 60000);
    const gap = c.pieces.filter((p) => p.kind === "gap").find((g) => c.pieces.every((p) => p === g || Math.abs(p.s - g.s) > 260));
    if (!gap) continue;
    const f = await play(page, { forever: true, seed, from: gap.s - 500, octoMiss: 1 }, 6);
    const win = f.filter((x) => x.x - gap.s > -90 && x.x - gap.s < 30);
    tested = { seed, frames: win.length, lift: Math.max(...win.map((x) => x.lift)), wide: Math.max(...win.map((x) => x.wide)), knocks: f[f.length - 1].knocks };
    break;
  }
  check("over a gap it keeps floating: no hop, no flattening, no bump", !!tested && tested.frames > 5 && tested.lift === 0 && tested.wide === 1 && tested.knocks === 0, tested);
  await ctx.close();
}

check("no page errors", errors.length === 0, errors);
await browser.close();
server.close();
console.log(fails.length ? `\n${fails.length} FAILED` : "\nALL PASSED");
process.exit(fails.length ? 1 : 0);
