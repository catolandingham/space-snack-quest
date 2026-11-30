/**
 * The Mop-Off, second try (round 10, Brian 2026-11-29: "I really hate the mop off. It's super odd to me. It reads like
 * carpet, and then somehow that erases over the things that are on the left-hand side"). He picked: simple and big,
 * swipe with the finger to clean. The feel (not the look) of a power-washing game: a thick ugly layer over something
 * bright, a clean path under the finger with a hard edge, stubborn spots that take a few passes, and a "done!" moment
 * when a part is fully clean. Behind `?mopoff=2` on localhost; the old Mop-Off (mopoff-game.js) stays the default until
 * Brian says yes (mopoff2.js says which one runs).
 *
 * The rules, as plain functions over a state object (S) and its pixel buffers. The field is 392 by 720 units, one unit a
 * pixel of the grime: the robots' half on the left, Mops's on the right, split by a painted line at x = 196. Every pixel
 * of the floor is under grime: mud (1 pass), dust in the corners (2 passes), or a green slime splat (3 passes). Mud comes
 * off at once. For the rest, one layer comes off when the brush first covers a pixel (or a new swipe starts on it), and
 * another each time the brush has travelled `rub` units further while still covering it: one straight swipe takes one
 * layer, and rubbing a spot back and forth takes the next ones (the spot visibly thins each time). The state S is small and plain (the escape keeps it
 * in ch1Escape, which the step restart copies); the pixel buffers live beside it (BUF, a WeakMap), since a typed array
 * does not copy. Every number here is a PLACEHOLDER for Brian.
 */
export const WASH = Object.freeze({
  W: 392,
  H: 720,
  line: 196,
  time: 30, // seconds on the clock (Brian 2026-11-29: "30 seconds")
  red: 5, // the clock is red, and ticks, in the last this many seconds
  brush: 30, // the clean path's radius: a fat finger, about 60 wide
  robotsDone: 6, // the robots' one pass takes this long
  robotR: 21, // what a robot wipes either side of its lane
  robotLanes: Object.freeze([33, 100, 168]),
  robotStart: -60,
  robotEnd: 700,
  cleanSnap: 0.006, // a tile with under this share of its pixels left is finished by itself (specks)
  spotSnap: 0.03, // so is a slime splat with under this share left
  dustR: 50, // the dust in each half's four corners
  rub: 70, // brush travel (units) that takes the next layer off a pixel it covers; a new swipe counts as this much
  slimePasses: 3,
  dustPasses: 2,
  bonus: 2, // points for each slime splat gone, and for each second left when he finishes early
  chantAt: 0.9, // the robots' "DONE." comes this long after they finish
  blinkAt: Object.freeze([0.3, 1.1]), // the leftovers on the robots' side blink red twice (each for 0.5 s)
  over: Object.freeze({ board: 1.6 }), // the end board comes up this long after the buzzer: a moment to see both halves first
  // snack messes in one half (grape soda puddles, and the ones marked `gum`: bubble gum blobs), from its own left edge (the other half has the same, shifted): each a few circles [dx, dy, r]
  splats: Object.freeze([
    Object.freeze({ x: 52, y: 92, c: Object.freeze([[0, 0, 17], [14, 7, 13], [-9, 10, 11]]) }),
    Object.freeze({ gum: true, x: 138, y: 170, c: Object.freeze([[0, 0, 18], [-12, -8, 12], [10, 12, 12]]) }),
    Object.freeze({ x: 62, y: 286, c: Object.freeze([[0, 0, 16], [13, -6, 12], [-4, 14, 11]]) }),
    Object.freeze({ x: 148, y: 398, c: Object.freeze([[0, 0, 17], [-13, 4, 13], [8, -12, 10]]) }),
    Object.freeze({ gum: true, x: 58, y: 506, c: Object.freeze([[0, 0, 18], [12, 9, 12], [-10, -9, 11]]) }),
    Object.freeze({ x: 136, y: 622, c: Object.freeze([[0, 0, 17], [-11, -7, 12], [9, 11, 12]]) }),
  ]),
});
const WGR = WASH,
  N = WGR.W * WGR.H,
  HALF = WGR.W - WGR.line;
const KIND_MUD = 0,
  KIND_DUST = 1,
  KIND_SLIME = 2, // grape soda
  KIND_GUM = 3; // bubble gum
const BUF = new WeakMap();
let nextId = 1;

/** The tile (0 to 5 in the robots' half, 6 to 11 in Mops's) a pixel is in: two columns, three rows. */
export const washTileOf = (x, y) => (x >= WGR.line ? 6 : 0) + Math.min(2, Math.floor(y / (WGR.H / 3))) * 2 + Math.min(1, Math.floor(((x >= WGR.line ? x - WGR.line : x) * 2) / (WGR.line)));
/** A tile's box in field units. */
export function washTileBox(t) {
  const x0 = t >= 6 ? WGR.line : 0,
    c = t % 2,
    r = Math.floor((t % 6) / 2),
    w = WGR.line / 2,
    h = WGR.H / 3;
  return { x0: x0 + c * w, y0: r * h, x1: x0 + (c + 1) * w, y1: (r + 1) * h };
}
const corners = (half) => {
  const x0 = half ? WGR.line : 0;
  return [[x0, 0], [x0 + WGR.line, 0], [x0, WGR.H], [x0 + WGR.line, WGR.H]];
};
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The slime splats of both halves: [{ x, y, c, half }] in field units (robots' first, then Mops's). */
export function washSplats() {
  return [0, 1].flatMap((half) => WGR.splats.map((s) => ({ ...s, x: s.x + half * WGR.line, half })));
}

/**
 * A fresh round. `seed` changes the mud's blotches. Returns the plain state; the pixel buffers are made here too.
 */
export function newWash(seed = 1, intro = false) {
  const S = {
    wash: 1,
    id: nextId++,
    seed,
    phase: intro ? "intro" : "ready", // intro (the rules overview, nothing runs), ready (waits for the first swipe), play, over
    t: 0, // seconds of play
    clock: 0, // seconds since it opened (the robots' dance, sparkles)
    travel: 0, // how far the brush has moved in all (units)
    swipes: 0,
    robots: WGR.robotLanes.map((x) => ({ x, y: WGR.robotStart })),
    robotsDoneAt: null,
    tiles: Array.from({ length: 12 }, () => ({ done: false, flash: -1 })),
    spots: washSplats().map((s) => ({ x: s.x, y: s.y, half: s.half, done: false, left: 0, area: 0 })),
    pops: [],
    sparks: [],
    q: [], // events waiting for the step (sounds)
    lastSwish: null,
    lastTick: 0,
    starAt: null, // when all of Mops's half went clean
    overAt: null,
    result: null,
    mops: { f: -1 }, // which way Mops faces (towards the finger)
    brush: null, // where the finger is now (field units) or null
  };
  fill(S);
  return S;
}

function fill(S) {
  const dirt = new Uint8Array(N),
    kind = new Uint8Array(N),
    shade = new Uint8Array(N),
    mark = new Float32Array(N).fill(-1e9),
    spotOf = new Uint8Array(N).fill(255),
    tileLeft = new Int32Array(12),
    tileArea = new Int32Array(12),
    half = [0, 0],
    total = [0, 0];
  const R = rng(S.seed * 7919 + 13),
    // mud: a low-frequency noise for light and dark patches, and darker blotches on top
    lat = Array.from({ length: 9 * 16 }, () => R()),
    n2 = (x, y, f) => {
      const gx = (x / WGR.W) * f,
        gy = (y / WGR.H) * f * (16 / 9),
        ix = Math.floor(gx),
        iy = Math.floor(gy),
        fx = gx - ix,
        fy = gy - iy,
        v = (i, j) => lat[(((j % 16) + 16) % 16) * 9 + (((i % 9) + 9) % 9)],
        sx = fx * fx * (3 - 2 * fx),
        sy = fy * fy * (3 - 2 * fy);
      return v(ix, iy) * (1 - sx) * (1 - sy) + v(ix + 1, iy) * sx * (1 - sy) + v(ix, iy + 1) * (1 - sx) * sy + v(ix + 1, iy + 1) * sx * sy;
    };
  const blots = Array.from({ length: 46 }, () => ({ x: R() * WGR.W, y: R() * WGR.H, r: 10 + R() * 24 }));
  const splats = washSplats();
  for (let j = 0; j < WGR.H; j++)
    for (let i = 0; i < WGR.W; i++) {
      const u = j * WGR.W + i,
        px = i + 0.5,
        py = j + 0.5,
        h = i >= WGR.line ? 1 : 0;
      let k = KIND_MUD,
        d = 1,
        sp = -1,
        hl = 0;
      for (let s = 0; s < splats.length && sp < 0; s++) {
        const S0 = splats[s];
        for (const [dx, dy, r] of S0.c) {
          const ex = px - (S0.x + dx),
            ey = py - (S0.y + dy);
          if (ex * ex + ey * ey <= r * r) {
            sp = s;
            // light spots: fizz bubbles on the soda, one shine on the gum
            for (const [bx, by, br] of S0.gum ? [[-5, -6, 4]] : [[-6, -6, 3.4], [7, 3, 3], [-2, 8, 2.4]]) hl = hl || (px - (S0.x + bx)) ** 2 + (py - (S0.y + by)) ** 2 <= br * br ? 1 : 0;
            break;
          }
        }
      }
      if (sp >= 0) ((k = splats[sp].gum ? KIND_GUM : KIND_SLIME), (d = WGR.slimePasses), (spotOf[u] = sp));
      else {
        for (const [cx, cy] of corners(h))
          if ((px - cx) * (px - cx) + (py - cy) * (py - cy) <= WGR.dustR * WGR.dustR) {
            k = KIND_DUST;
            d = WGR.dustPasses;
            break;
          }
      }
      // shade 0..255: lighter and darker patches, then the blotches (much darker)
      let sh = 95 + n2(px, py, 6) * 85 + n2(px + 17, py + 31, 14) * 55;
      for (const b of blots) {
        const ex = px - b.x,
          ey = py - b.y,
          e2 = ex * ex + ey * ey;
        if (e2 < b.r * b.r) {
          sh -= 70 * (1 - e2 / (b.r * b.r));
          break;
        }
      }
      sh = Math.max(0, Math.min(250, sh));
      dirt[u] = d;
      kind[u] = k;
      shade[u] = hl ? 255 : sh;
      const t = washTileOf(px, py);
      tileLeft[t]++;
      tileArea[t]++;
      half[h]++;
      total[h]++;
    }
  S.spots.forEach((s) => ((s.left = 0), (s.area = 0)));
  for (let u = 0; u < N; u++) spotOf[u] !== 255 && (S.spots[spotOf[u]].left++, S.spots[spotOf[u]].area++);
  BUF.set(S, { dirt, kind, shade, mark, spotOf, tileLeft, tileArea, half, total, box: { x0: 0, y0: 0, x1: WGR.W, y1: WGR.H } });
}

/** A fresh round in the same state object (PLAY AGAIN): new grime, the clock and the robots back at the start. */
export function washRestart(S) {
  const n = newWash(S.seed + 1);
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, n);
  BUF.set(S, BUF.get(n));
  return S;
}
/** The overview is done (the START button): the round waits for the first swipe. */
export function washBegin(S) {
  S.phase === "intro" && (S.phase = "ready");
}
/** The pixel buffers of a state (null if this state was copied and lost them: the view then starts over). */
export const washBuf = (S) => BUF.get(S) || null;
/** The dirty box since the picture last took it ({ x0, y0, x1, y1 } or null); the view clears it by taking it. */
export function washTakeBox(S) {
  const B = BUF.get(S);
  if (!B || B.box.x0 >= B.box.x1) return null;
  const b = B.box;
  B.box = { x0: WGR.W, y0: WGR.H, x1: 0, y1: 0 };
  return b;
}
const washGrow = (B, x0, y0, x1, y1) => {
  const b = B.box;
  b.x0 = Math.min(b.x0, x0);
  b.y0 = Math.min(b.y0, y0);
  b.x1 = Math.max(b.x1, x1);
  b.y1 = Math.max(b.y1, y1);
};

/** A pixel's dirt layers left (0 clean). */
export function washDirtAt(S, x, y) {
  const B = BUF.get(S);
  return B && x >= 0 && y >= 0 && x < WGR.W && y < WGR.H ? B.dirt[Math.floor(y) * WGR.W + Math.floor(x)] : 0;
}
/** The share (0 to 100, whole numbers; 100 only when every pixel is clean) of a half that is clean. 0 robots, 1 Mops. */
export function washPct(S, h) {
  const B = BUF.get(S);
  if (!B) return 0;
  const left = B.half[h];
  return left <= 0 ? 100 : Math.floor((1 - left / B.total[h]) * 100);
}
/** The slime splats of Mops's half that are gone. */
export const washSpotsDone = (S) => S.spots.filter((s) => s.half === 1 && s.done).length;
/** The share (0 to 1) of a region of Mops's half (u across it, v down it, both 0 to 1) that is clean. */
export function washClean(S, u0, v0, u1, v1) {
  const B = BUF.get(S);
  if (!B) return 0;
  const x0 = Math.max(WGR.line, Math.floor(WGR.line + u0 * HALF)),
    x1 = Math.min(WGR.W, Math.ceil(WGR.line + u1 * HALF)),
    y0 = Math.max(0, Math.floor(v0 * WGR.H)),
    y1 = Math.min(WGR.H, Math.ceil(v1 * WGR.H));
  let n = 0,
    c = 0;
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) (n++, B.dirt[j * WGR.W + i] === 0 && c++);
  return n ? c / n : 1;
}

// One covered pixel (the brush has travelled `travel` in all): mud comes off at once; other grime loses a layer on first
// contact, and another each `rub` of travel while it is covered. `once`: the robots, one layer ever.
function washHit(S, B, u, travel, keep, once) {
  const d = B.dirt[u];
  if (!d) return false;
  if (d > 1 && (once ? B.mark[u] > -1e8 : travel - B.mark[u] < WGR.rub)) return false;
  B.mark[u] = travel;
  B.dirt[u] = d - 1;
  if (d - 1 > 0) return false;
  cleaned(S, B, u, keep);
  return true;
}
function cleaned(S, B, u, keep) {
  const x = u % WGR.W,
    y = (u / WGR.W) | 0,
    h = x >= WGR.line ? 1 : 0;
  B.half[h]--;
  B.tileLeft[washTileOf(x + 0.5, y + 0.5)]--;
  const sp = B.spotOf[u];
  sp !== 255 && S.spots[sp].left--;
  keep && keep.push(u);
}
function eachIn(x0, y0, x1, y1, r, fn) {
  const ax = Math.max(0, Math.floor(Math.min(x0, x1) - r)),
    bx = Math.min(WGR.W - 1, Math.ceil(Math.max(x0, x1) + r)),
    ay = Math.max(0, Math.floor(Math.min(y0, y1) - r)),
    by = Math.min(WGR.H - 1, Math.ceil(Math.max(y0, y1) + r)),
    dx = x1 - x0,
    dy = y1 - y0,
    l2 = dx * dx + dy * dy,
    r2 = r * r;
  for (let j = ay; j <= by; j++)
    for (let i = ax; i <= bx; i++) {
      const px = i + 0.5,
        py = j + 0.5;
      let t = l2 ? ((px - x0) * dx + (py - y0) * dy) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x0 + t * dx - px,
        ey = y0 + t * dy - py;
      ex * ex + ey * ey <= r2 && fn(j * WGR.W + i, i, j);
    }
  return [ax, ay, bx + 1, by + 1];
}

/**
 * Mops's beard moves from (x0, y0) to (x1, y1) (field units): the clean path under it, instantly. The first swipe
 * starts the clock. Nothing happens on the robots' half (a segment that is partly over it is cut at the painted line).
 * `fresh`: the finger has just come down (a new swipe: it counts as `rub` of travel, so it takes another layer). Returns how many pixels it cleaned.
 */
export function washSwipe(S, x0, y0, x1, y1, fresh) {
  const B = BUF.get(S);
  if (!B || S.phase === "over" || S.phase === "intro") return 0;
  S.mops.f = x1 < 300 ? -1 : 1; // (he turns to watch the finger)
  S.brush = { x: x1, y: y1 };
  S.travel += fresh ? WGR.rub : Math.hypot(x1 - x0, y1 - y0);
  if (x0 < WGR.line && x1 < WGR.line) return 0;
  if (x0 < WGR.line) {
    const t = (WGR.line - x0) / (x1 - x0);
    ((y0 += t * (y1 - y0)), (x0 = WGR.line));
  } else if (x1 < WGR.line) {
    const t = (WGR.line - x1) / (x0 - x1);
    ((y1 += t * (y0 - y1)), (x1 = WGR.line));
  }
  if (S.phase === "ready") S.phase = "play";
  const cleanedNow = [],
    tr = S.travel;
  const [ax, ay, bx, by] = eachIn(x0, y0, x1, y1, WGR.brush, (u, i) => i >= WGR.line && washHit(S, B, u, tr, cleanedNow, false));
  washGrow(B, ax, ay, bx, by);
  // a few sparkles along the edge of the clean path, and a swish every so often
  if (cleanedNow.length) {
    const u = cleanedNow[(cleanedNow.length * 0.37) | 0],
      sx = u % WGR.W,
      sy = (u / WGR.W) | 0;
    S.sparks.length < 40 && (S.sparks.push({ x: sx, y: sy, t: 0 }), cleanedNow.length > 400 && S.sparks.push({ x: x1 + (sx - x1) * 0.5, y: y1 + (sy - y1) * 0.5, t: 0 }));
    if (S.lastSwish == null || Math.hypot(x1 - S.lastSwish.x, y1 - S.lastSwish.y) > 46) ((S.lastSwish = { x: x1, y: y1 }), S.q.push("swish"));
  }
  S.swipes += fresh ? 1 : 0;
  washSettle(S, B);
  return cleanedNow.length;
}
/** The finger is up. */
export function washLift(S) {
  S.brush = null;
  S.lastSwish = null;
}

// Tiles and splats that are nearly done finish themselves (specks), then ring: "ding", "+2", and the star.
function washSettle(S, B) {
  S.spots.forEach((s, si) => {
    if (s.done || s.left > s.area * WGR.spotSnap) return;
    const rest = [];
    for (let u = 0; u < N; u++) B.spotOf[u] === si && B.dirt[u] > 0 && ((B.dirt[u] = 0), cleaned(S, B, u, rest));
    s.done = true;
    washGrow(B, Math.max(0, s.x - 40), Math.max(0, s.y - 40), Math.min(WGR.W, s.x + 40), Math.min(WGR.H, s.y + 40));
    if (s.half === 1) (S.pops.push({ x: s.x, y: s.y, t: 0 }), S.q.push("plus2"));
  });
  for (let t = 6; t < 12; t++) {
    const T = S.tiles[t];
    if (T.done || B.tileLeft[t] > B.tileArea[t] * WGR.cleanSnap) continue;
    const b = washTileBox(t);
    for (let j = b.y0; j < b.y1; j++)
      for (let i = b.x0; i < b.x1; i++) {
        const u = j * WGR.W + i;
        B.dirt[u] > 0 && ((B.dirt[u] = 0), cleaned(S, B, u, null));
      }
    washGrow(B, b.x0, b.y0, b.x1, b.y1);
    // a splat inside it that was snapped away counts
    S.spots.forEach((s, si) => s.half === 1 && !s.done && s.left <= 0 && ((s.done = true), S.pops.push({ x: s.x, y: s.y, t: 0 }), S.q.push("plus2")));
    T.done = true;
    T.flash = 0;
    S.q.push("ding");
  }
  if (S.starAt == null && B.half[1] <= 0) ((S.starAt = S.t), S.q.push("star"));
}

/**
 * One step of `dt` seconds. Returns the events for the sounds: "swish", "ding", "plus2", "star", "tick", "robots-done",
 * "buzzer". It ends at 0 or the moment Mops's half is clean.
 */
export function washStep(S, dt) {
  const B = BUF.get(S),
    ev = S.q.splice(0);
  if (!B) return ev;
  S.clock += dt;
  for (const p of S.pops) p.t += dt;
  for (const p of S.sparks) p.t += dt;
  S.pops = S.pops.filter((p) => p.t < 1.3);
  S.sparks = S.sparks.filter((p) => p.t < 0.6);
  S.tiles.forEach((t) => t.flash >= 0 && ((t.flash += dt), t.flash > 0.5 && (t.flash = -1)));
  if (S.phase === "over") {
    S.overAt += dt;
    return ev;
  }
  if (S.phase !== "play") return ev;
  S.t += dt;
  if (S.robotsDoneAt == null) {
    // the robots: one pass down their lanes, fast, never back
    const sp = (WGR.robotEnd - WGR.robotStart) / WGR.robotsDone;
    S.robots.forEach((r, i) => {
      const y0 = r.y;
      r.y = Math.min(WGR.robotEnd, r.y + sp * dt);
      const [ax, ay, bx, by] = eachIn(r.x, y0, r.x, r.y, WGR.robotR, (u, px, py) => {
        // (they skip their outer corners: not worth their time)
        if (Math.hypot(px - 0, py - 0) < WGR.dustR + 6 || Math.hypot(px - 0, py - WGR.H) < WGR.dustR + 6) return;
        if (px >= WGR.line) return;
        // (the two corners by the painted line are near their lanes: one pass does those; the outer two stay dusty)
        B.kind[u] === KIND_DUST && B.dirt[u] === WGR.dustPasses && (Math.hypot(px - WGR.line, py) < WGR.dustR || Math.hypot(px - WGR.line, py - WGR.H) < WGR.dustR) && (B.dirt[u] = 1);
        washHit(S, B, u, 0, null, true);
      });
      washGrow(B, ax, ay, bx, by);
    });
    if (S.robots.every((r) => r.y >= WGR.robotEnd)) ((S.robotsDoneAt = S.t), ev.push("robots-done"));
  }
  const left = WGR.time - S.t;
  if (left <= WGR.red && left > 0 && Math.ceil(left) !== S.lastTick) ((S.lastTick = Math.ceil(left)), ev.push("tick"));
  if (S.t >= WGR.time || B.half[1] <= 0) {
    washFinish(S, B);
    ev.push("buzzer");
  }
  return ev;
}

/** The player's best, read and written through `store` (washStore): { score, pct }. */
let washStoreRef = null;
/** Sets where the best is kept: { read() -> string | null, write(string) } (try/catch inside); mopoff2.js sets it. */
export function washStore(s) {
  washStoreRef = s;
}
export function washBestRead() {
  try {
    const raw = washStoreRef && washStoreRef.read();
    const v = raw ? JSON.parse(raw) : null;
    return v && Number.isFinite(v.score) ? { score: v.score | 0, pct: Math.max(0, Math.min(100, v.pct | 0)) } : { score: 0, pct: 0 };
  } catch {
    return { score: 0, pct: 0 };
  }
}
function bestWrite(b) {
  try {
    washStoreRef && washStoreRef.write(JSON.stringify(b));
  } catch {
    /* a blocked store still lets him play */
  }
}
/** The score of a round: the percent clean, plus 2 for each slime splat gone, plus 2 for each second left if he finished early. */
export function washScore(pct, spots, secondsLeft, finished) {
  return pct + WGR.bonus * spots + (finished ? WGR.bonus * Math.max(0, Math.floor(secondsLeft)) : 0);
}
function washFinish(S, B) {
  S.phase = "over";
  S.overAt = 0;
  S.brush = null;
  const mops = washPct(S, 1),
    robots = washPct(S, 0),
    finished = mops >= 100,
    spots = washSpotsDone(S),
    left = Math.max(0, WGR.time - S.t),
    score = washScore(mops, spots, left, finished),
    prev = washBestRead(),
    newBest = prev.score > 0 && score > prev.score;
  S.result = { mops, robots, finished, win: mops > robots, at: +S.t.toFixed(2), secs: Math.max(1, Math.round(S.t)), spots, score, best: Math.max(prev.score, score), newBest, robotsSecs: WGR.robotsDone, wash: 1 };
  bestWrite({ score: S.result.best, pct: Math.max(prev.pct, mops) });
}
/** The best percent of Mops's half cleaned (0 to 100): the Chapter 1 scoreboard's "Mop-Off" row reads it (PR #118). */
export const washBestPercent = () => washBestRead().pct;
/** Forgets the best (a fresh "Start over" may call it). */
export function washClearBest() {
  try {
    washStoreRef && washStoreRef.write("");
  } catch {
    /* ignore */
  }
}
