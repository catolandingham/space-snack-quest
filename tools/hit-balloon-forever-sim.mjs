/**
 * Headless simulation of Hit Balloon FOREVER with four movement-only bots.
 * It loads the real game script from hit-balloon.html into a fake page (no browser, no drawing), runs the game's own
 * update() step by step, and moves Squatch only through his walk target (the same thing a finger on the stage sets).
 *
 *   node tools/hit-balloon-forever-sim.mjs [runs=30] [seed=1] [key=value ...]
 *
 * key=value overrides FOREVER_TUNING numbers for tuning, e.g. `hitSpeed=210 centerPull=0.4`.
 * Bots: masher (random walking), medium (late, sometimes the wrong balloon), skilled (good reactions), perfect (full knowledge,
 * plans where to stand for the next balloons; the strongest movement this harness has, not a proof of the true optimum).
 */
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "..", "hit-balloon.html"), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const code = scripts.join("\n");

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeContext(seed) {
  const noop = () => {};
  const ctx = new Proxy({}, {
    get: (t, k) => (k === "measureText" ? () => ({ width: 10 }) : k in t ? t[k] : noop),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const canvas = {
    getContext: () => ctx, getBoundingClientRect: () => ({ width: 960, height: 640, left: 0, top: 0 }),
    style: {}, width: 960, height: 640, addEventListener: noop, removeEventListener: noop, setPointerCapture: noop,
  };
  class Img { constructor() { this.complete = false; this.naturalWidth = 0; } set src(v) {} }
  const store = new Map();
  const win = {
    location: { search: "?shot=1&cut=0" }, innerWidth: 960, innerHeight: 640, devicePixelRatio: 1, visualViewport: null,
    addEventListener: noop, removeEventListener: noop, __HB: null,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
  };
  const doc = { getElementById: () => canvas, createElement: () => canvas };
  const math = Object.create(Math);
  const rnd = mulberry32(seed);
  math.random = rnd;
  const sandbox = { window: win, document: doc, Image: Img, Math: math, console, requestAnimationFrame: () => 1, cancelAnimationFrame: noop, setTimeout, performance: { now: () => 0 } };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return { sandbox, canvas, win, rnd };
}

const R_MIN = 0, DT = 1 / 60;

function newGame(seed, overrides) {
  const c = makeContext(seed);
  const tuning = vm.runInContext("FOREVER_TUNING", c.sandbox);
  Object.assign(tuning, overrides);
  const game = vm.runInContext("startHitBalloon", c.sandbox)(c.canvas, { cutscene: false });
  const hb = c.win.__HB;
  hb.startForever();
  return { game, hb, rnd: c.rnd };
}

// ---- bots: each returns a function (hb, t) -> sets hb.players[0].walkTarget ----
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Seconds until balloon b next comes down to height y, and where it is then (no wobble: what the bot can know).
function arrival(hb, b, y, exact) {   // b needs x, y, vx, vy (and phase); exact = also follow the balloon's own sideways wander
  const g = hb.gravityNow(), k = hb.T.airDrag, drift = exact ? hb.driftNow() : 0, t00 = hb.S.time;
  let x = b.x, yy = b.y, vx = b.vx, vy = b.vy, t = 0;
  for (let i = 0; i < 1500; i++) {
    vy += g * (1 / 120); vx += Math.sin((t00 + t) * 1.7 + (b.phase || 0)) * drift / 120;
    const slow = Math.max(0, 1 - k / 120); vx *= slow; vy *= slow;
    x += vx / 120; yy += vy / 120; t += 1 / 120;
    if (x < 34) { x = 34; vx = Math.abs(vx) * 0.6; } if (x > 926) { x = 926; vx = -Math.abs(vx) * 0.6; }
    if (vy > 0 && yy >= y) return { t, x };
  }
  return { t, x };
}

const MASH = { range: Number(process.env.MR) || 500 };
function masher(rnd) {
  let next = 0, target = 480;
  return (hb, t) => {
    if (t >= next) { target = clamp(hb.players[0].x + (rnd() - 0.5) * MASH.range, 40, 920); next = t + 0.2 + rnd() * 0.7; }   // short random lurches
    hb.players[0].walkTarget = target;
  };
}

const MED = { look: 0.25, wrong: 0.15, late: 0.15 };
function medium(rnd) {
  let next = 0, target = 480;
  return (hb, t) => {
    if (t < next) { hb.players[0].walkTarget = target; return; }
    next = t + MED.look;                                          // how often he looks
    const bs = hb.F.balloons.slice().sort((a, b) => b.y - a.y);   // lowest first
    if (!bs.length) return;
    let pick = bs[0];
    if (bs.length > 1 && rnd() < MED.wrong) pick = bs[1 + Math.floor(rnd() * (bs.length - 1))];   // sometimes the wrong one
    if (pick.y < 300 && rnd() < MED.late) return;                      // late: waits until it is low (keeps walking to the old spot)
    target = arrival(hb, pick, hb.PAW_Y - 90).x + (rnd() - 0.5) * 140;   // a rough guess of where it will come down
    hb.players[0].walkTarget = target;
  };
}

function skilled(rnd) {
  let next = 0, target = 480;
  return (hb, t) => {
    if (t < next) { hb.players[0].walkTarget = target; return; }
    next = t + 0.12;
    const Y = hb.PAW_Y - 90;
    let best = null;
    hb.F.balloons.forEach((b) => { const a = arrival(hb, b, Y); if (!best || a.t < best.t) best = { ...a }; });
    if (best) target = best.x + (rnd() - 0.5) * 70;
    hb.players[0].walkTarget = target;
  };
}

// Full knowledge: it knows where every balloon is and, from the game's own rules, when each will come down into reach and where
// it will go after Squatch hits it (apart from the random wobble). It lists the next arrivals in time order and finds, by dynamic
// programming over standing spots, a walk that meets as many of them as possible in a row; then it takes the first step of that walk.
function perfect() {
  const STEP_X = 8, N = 121;
  return (hb) => {
    const p = hb.players[0], T = hb.T, FT = hb.FT, Y = hb.PAW_Y - 60, speed = T.walkSpeed, tol = 100;
    const ev = [];
    hb.F.balloons.forEach((b) => {
      let cur = { x: b.x, y: b.y, vx: b.vx, vy: b.vy, phase: b.phase }, t0 = 0;
      for (let k = 0; k < (Number(process.env.PK) || 4); k++) {                       // this balloon's next arrivals: now, then again after each hit
        const a = arrival(hb, cur, Y, true);
        ev.push({ t: t0 + a.t, x: a.x });
        t0 += a.t;
        cur = { x: a.x, y: Y, vx: (480 - a.x) * FT.centerPull, vy: -FT.hitSpeed, phase: b.phase };
        if (t0 > 12) break;
      }
    });
    ev.sort((a, b) => a.t - b.t);
    if (!ev.length) return;
    const feasibleFrom = (n) => {
      const ok = [];
      for (let i = n - 1; i >= 0; i--) {
        ok[i] = new Array(N).fill(false);
        for (let g = 0; g < N; g++) {
          const px = g * STEP_X;
          if (Math.abs(px - ev[i].x) > tol) continue;
          if (i === n - 1) { ok[i][g] = true; continue; }
          const reach = speed * Math.max(0, ev[i + 1].t - ev[i].t) / STEP_X;
          for (let h = Math.max(0, Math.floor(g - reach)); h <= Math.min(N - 1, Math.ceil(g + reach)); h++) if (ok[i + 1][h]) { ok[i][g] = true; break; }
        }
      }
      // can he get to a good first spot in time?
      let best = null;
      const reach0 = speed * ev[0].t;
      for (let g = 0; g < N; g++) if (ok[0][g] && Math.abs(g * STEP_X - p.x) <= reach0 && (best === null || Math.abs(g * STEP_X - ev[0].x) < Math.abs(best - ev[0].x))) best = g * STEP_X;
      return best;
    };
    let target = null;
    for (let n = Math.min(Number(process.env.PN) || 8, ev.length); n >= 1 && target === null; n--) target = feasibleFrom(n);
    if (target === null) target = ev[0].x;
    // among spots that work, head for the one nearest but arrive no earlier than needed: just go
    p.walkTarget = target;
  };
}

const BOTS = { masher: (r) => masher(r), medium: (r) => medium(r), skilled: (r) => skilled(r), perfect: () => perfect() };

export function runOnce(botName, seed, overrides, maxSeconds = 600) {
  const { hb, rnd, game } = newGame(seed, overrides);
  const bot = BOTS[botName](rnd);
  let t = 0;
  while (hb.S.screen === "play" && t < maxSeconds) {
    bot(hb, t);
    hb.update(DT);
    t += DT;
  }
  const count = hb.F.count || hb.F.balloons.length;
  const reason = hb.S.reason;
  game.stop();
  return { count, t, reason };
}

export function simulate(botName, runs, seed0, overrides) {
  const counts = [];
  for (let i = 0; i < runs; i++) counts.push(runOnce(botName, seed0 * 1000 + i, overrides).count);
  counts.sort((a, b) => a - b);
  const median = counts.length % 2 ? counts[(counts.length - 1) / 2] : (counts[counts.length / 2 - 1] + counts[counts.length / 2]) / 2;
  return { median, max: counts[counts.length - 1], min: counts[0], counts };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const nums = args.filter((a) => !a.includes("="));
  const runs = Number(nums[0] || 30), seed = Number(nums[1] || 1);
  const overrides = {};
  args.filter((a) => a.includes("=")).forEach((a) => { const [k, v] = a.split("="); overrides[k] = Number(v); });
  console.log(`runs per bot: ${runs}, seed ${seed}, overrides ${JSON.stringify(overrides)}`);
  console.log("bot      median  max  min");
  for (const name of Object.keys(BOTS)) {
    const r = simulate(name, runs, seed, overrides);
    console.log(`${name.padEnd(8)} ${String(r.median).padStart(6)} ${String(r.max).padStart(4)} ${String(r.min).padStart(4)}   ${r.counts.join(",")}`);
  }
}
