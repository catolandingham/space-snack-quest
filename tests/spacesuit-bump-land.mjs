/**
 * Spacesuit Parkour: what happens when Squatch runs into something, and when a jump comes down on top of it
 * (Brian, Dec 7 2026), on the regular course and in FOREVER.
 * - Head-on: knocked back a little (he goes backwards, never into the thing), a stumble while his speed comes back,
 *   then he gets past it (a hop over a pipe or a crate, a duck under a bar, a step round a block). One hit, counted once.
 * - Hit in the air: he falls from where he was, with gravity, not in one frame.
 * - A jump that comes down on a pipe or a crate (too short, or late) lands him on top: no hit, he runs along it, then
 *   falls off its far edge with gravity to the floor.
 *   SSQ_PORT_OFFSET=7900 node tests/spacesuit-bump-land.mjs
 * The page's frames are stepped by the test (1/30 s each).
 */
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root } from "./game-page.mjs";

const port = 8983 + PORT_OFFSET;
const fails = [];
function check(name, ok, info) {
  console.log((ok ? "PASS " : "FAIL ") + name + (ok || info === undefined ? "" : " " + JSON.stringify(info)));
  if (!ok) fails.push(name);
}

const { FEEL_COURSE, FEEL_FOREVER } = await import("../src/modules/spacesuit-feel.js");
const TOP = FEEL_COURSE.PIPE_TOP + 1;
const TYPES = { html: "text/html", js: "text/javascript", css: "text/css", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg", json: "application/json", svg: "image/svg+xml" };
const server = http.createServer((req, res) => {
  const file = normalize(join(root, decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(port, "127.0.0.1", r));
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });

// The pieces to try: the first of each kind with open walkway before it (and no corner), a block covering lane 0.
function pick(pieces, corners, kind, from) {
  return pieces.find((p) => {
    if (p.kind !== kind || p.hop || p.group || p.s < from) return false;
    if (kind === "block" && !(p.lane <= 0 && 0 < p.lane + (p.span || 1))) return false;
    const near = pieces.filter((q) => q !== p && q.kind !== "boost" && q.s > p.s - 260 && q.s < p.s + 130);
    return near.length === 0 && !corners.some((c) => c.s > p.s - 420 && c.s < p.s + 260);
  });
}
const CASES = [];
for (const kind of ["low", "crate", "high", "duct", "block"]) {
  const p = pick(FEEL_COURSE.PIECES, FEEL_COURSE.CORNERS, kind, 400);
  if (p) CASES.push({ mode: "regular", seed: 1, kind, id: p.id, s: p.s, lane: p.lane, span: p.span || 1 });
  for (let seed = 2026; seed < 2060; seed++) {
    const fc = FEEL_FOREVER.foreverCourse(seed);
    FEEL_FOREVER.growForever(fc, 20000);
    const q = pick(fc.pieces, fc.corners, kind, 400);
    if (q) {
      CASES.push({ mode: "forever", seed, kind, id: q.id, s: q.s, lane: q.lane, span: q.span || 1 });
      break;
    }
  }
}

const DRIVE = `function (s) {
  if (s.phase !== "play") return {};
  var plan = window.__plan;
  var ahead = plan.s - s.x;
  var inBump = plan.jumpAt === "bump" && s.bump >= 0 && s.bump < 0.1;
  return { jump: (inBump || (typeof plan.jumpAt === "number" && ahead <= plan.jumpAt)) && !window.__jumped && (window.__jumped = true), duck: plan.duckAt != null && ahead <= plan.duckAt };
}`;

async function open() {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewport({ width: 375, height: 812, deviceScaleFactor: 1 });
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

// Runs one piece from 200 before it until 120 past it; returns every frame's numbers.
async function run(page, c, jumpAt, duckAt) {
  return page.evaluate((c, jumpAt, duckAt, drive) => {
    const seed = c.seed;
    if (window.__game) window.__game.stop();
    localStorage.clear();
    window.__plan = { s: c.s, jumpAt, duckAt };
    window.__jumped = false;
    window.__state = null;
    window.__game = window.startSpacesuitFeel(document.getElementById("game"), {
      forever: c.mode === "forever", seed, from: c.s - 200, drive: (0, eval)("(" + drive + ")"),
      onTick: (s) => { window.__state = s; },
    });
    const out = [];
    for (let i = 0; i < 30 * 6; i++) {
      window.__step(1);
      const s = window.__state;
      if (!s || s.phase !== "play") { if (s && out.length) break; continue; }
      out.push({ x: s.x, ahead: c.s - s.x, h: s.height, hits: s.hits.slice(), bump: s.bump, onTop: s.onTop, falling: s.falling, lane: s.lane, laneX: s.laneX, duck: s.ducking, speed: s.speed });
      if (s.x > c.s + 120) break;
    }
    return out;
  }, c, jumpAt, duckAt == null ? null : duckAt, DRIVE);
}

const OVER_BACK = { low: -12, crate: -38 };
const { ctx, page, errors } = await open();
check("there is a clean piece of each kind to run into, on both courses", CASES.filter((c) => c.mode === "regular").length === 5 && CASES.filter((c) => c.mode === "forever").length === 5, CASES.map((c) => c.mode + ":" + c.kind));

for (const c of CASES) {
  const name = `${c.mode} ${c.kind} (${c.id})`;
  // Head-on: no input at all.
  const f = await run(page, c, null);
  const hitAt = f.findIndex((e) => e.hits.length > 0);
  const hit = hitAt >= 0 ? f[hitAt] : null;
  c.speed = f[0].speed;
  check(`${name}: running into it head-on is one hit, on it`, hit && hit.hits.length === 1 && hit.hits[0] === c.id && f[f.length - 1].hits.length === 1, hit && { hits: f[f.length - 1].hits });
  if (!hit) continue;
  const after = f.slice(hitAt);
  const minX = Math.min(...after.slice(0, 12).map((e) => e.x));
  check(`${name}: he is knocked back (goes backwards 6 or more) and stays clear of it`, hit.x - minX >= 6 && after.slice(0, 6).every((e) => e.ahead >= hit.ahead - 0.01), { back: +(hit.x - minX).toFixed(1) });
  const half = after.slice(0, 15);
  const went = half[half.length - 1].x - hit.x;
  const normal = hit.speed * (half.length / 30);
  check(`${name}: he loses his momentum (in the half second after the hit he covers under half his normal distance)`, went < normal * 0.5, { went: Math.round(went), normal: Math.round(normal) });
  const later = after.slice(24, 30);
  const sp = later.length > 1 ? ((later[later.length - 1].x - later[0].x) / (later.length - 1)) * 30 : 0;
  check(`${name}: about a second after the hit he is running at speed again`, later.length > 1 && sp > later[0].speed * 0.75, { sp: Math.round(sp), speed: later[0] && Math.round(later[0].speed) });
  check(`${name}: and he gets past it`, f[f.length - 1].x > c.s + 100, { end: Math.round(f[f.length - 1].x - c.s) });
  if (c.kind === "low" || c.kind === "crate") {
    const clip = after.filter((e) => e.ahead <= 12 && e.ahead >= OVER_BACK[c.kind] && e.h < TOP - 5);
    check(`${name}: he hops over it (or onto it), never through it`, after.some((e) => e.h > 20 || e.onTop === c.id) && clip.length === 0, { clip: clip.length });
  } else if (c.kind === "block") {
    const open = after[after.length - 1].lane;
    check(`${name}: he steps round the block into an open lane`, open < c.lane || open >= c.lane + c.span, { lane: open });
  } else check(`${name}: he ducks under it`, after.some((e) => e.duck && Math.abs(e.ahead) < 16), {});
}

// Hit in the air: jumping into a bar he can only duck under.
{
  const c = CASES.find((k) => k.mode === "regular" && k.kind === "high");
  const f = await run(page, c, 36);
  const hitAt = f.findIndex((e) => e.hits.length > 0);
  const fall = hitAt >= 0 ? f.slice(hitAt, hitAt + 20).map((e) => +e.h.toFixed(1)) : [];
  const firstH = fall[0] || 0;
  const zeroAt = fall.findIndex((h) => h <= 0);
  check("hit in the air, he falls from where he was with gravity (several frames, faster and faster), no drop in one frame", firstH > 10 && zeroAt >= 3 && fall.slice(0, zeroAt).every((h, i) => i === 0 || h <= fall[i - 1]), { fall: fall.slice(0, 10) });
}

// JUMP pressed while he is knocked back off a block is not lost: it fires as the knock-back ends.
{
  const c = CASES.find((k) => k.mode === "regular" && k.kind === "block");
  const f = await run(page, c, "bump");
  const hitAt = f.findIndex((e) => e.hits.length > 0);
  const upAt = f.findIndex((e, i) => i > hitAt && e.h > 0);
  const waited = hitAt >= 0 && upAt > 0 ? (upAt - hitAt) / 30 : -1;
  check("a JUMP pressed during the knock-back waits for it to end (0.2 s), then he jumps", waited >= 0.2 && waited <= 0.4, { waited });
}

// Coming down on top: a jump too short for it, and a late one.
for (const c of CASES.filter((k) => k.kind === "low" || k.kind === "crate")) {
  const name = `${c.mode} ${c.kind} (${c.id})`;
  // His feet come down through its top about 0.64 s into a jump: aim to land a little way onto it.
  const at = (c.kind === "crate" ? -6 : 9) + 0.64 * c.speed;
  const f = await run(page, c, at);
  const top = f.filter((e) => e.onTop === c.id);
  const hits = f[f.length - 1].hits;
  check(`${name}: a jump that comes down on it lands him on top, with no hit`, hits.length === 0 && top.length >= 3 && top.every((e) => Math.abs(e.h - TOP) < 0.01), { hits, onTop: top.length });
  check(`${name}: on top he keeps running along it at speed`, top.length >= 2 && top[top.length - 1].x > top[0].x, {});
  const leave = f.findIndex((e, i) => i > 0 && f[i - 1].onTop === c.id && e.onTop !== c.id);
  const drop = leave >= 0 ? f.slice(leave - 1, leave + 20).map((e) => +e.h.toFixed(1)) : [];
  const ground = drop.findIndex((h) => h <= 0);
  check(`${name}: off the far edge he falls to the floor with gravity (over several frames), not in one frame`, leave >= 0 && f[leave].ahead < OVER_BACK[c.kind] + 1 && ground >= 4 && drop.slice(0, ground).every((h, i) => i === 0 || h <= drop[i - 1]) && drop[ground - 1] - drop[ground] > drop[1] - drop[2], { edge: leave >= 0 && Math.round(f[leave].ahead), drop: drop.slice(0, 8) });
  const clip = f.filter((e) => e.ahead <= 12 && e.ahead >= OVER_BACK[c.kind] && e.h < TOP - 5 && e.h > 0);
  check(`${name}: he never sinks into it`, clip.length === 0, clip.slice(0, 3));
  if (c.kind === "low") {
    // Late: the first frame his feet are up he is right at it, the next he is over its front edge at 11-16 high.
    const late = await run(page, c, 17 + (c.speed / 30) * 2);
    const up = late.find((e) => e.h > 0);
    check(`${name}: a late jump with his feet near its top as he reaches it goes over, no hit`, late[late.length - 1].hits.length === 0 && late.some((e) => e.h > 30), { hits: late[late.length - 1].hits, firstUp: up && { ahead: Math.round(up.ahead), h: +up.h.toFixed(1) } });
    // Over it high, then DUCK to drop fast for what comes next: he comes down just behind it, on the floor.
    const slam = await run(page, c, 0.36 * c.speed, 10);
    const down = slam.find((e) => e.ahead < 0 && e.h <= 0);
    check(`${name}: jumping over it and ducking straight after, he comes down just behind it with no hit`, slam[slam.length - 1].hits.length === 0 && down && down.ahead > -30 && slam.every((e) => e.onTop !== c.id), { hits: slam[slam.length - 1].hits, landedAt: down && Math.round(down.ahead) });
  }
}

check("no page errors", errors.length === 0, errors);
await ctx.close();
await browser.close();
server.close();
console.log(fails.length ? `${fails.length} FAILED` : "ALL PASSED");
process.exit(fails.length ? 1 : 0);
