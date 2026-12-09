/**
 * Beat 44b, the Mop-Off as a full-screen cutaway (round 9, fix 51, Brian 2026-11-28). The rules come from the "Power
 * wash" prototype he chose ("Power Wash works great": scratchpad mopoff-test/mopoff-tests.html, mode 1); the drawings
 * are the game's own.
 *   "I think we can do a total cutaway here versus trying to incorporate it into the scene ... Ideally, it can be like
 *   still look like a portion of the room, maybe just zoomed in. ... Make sure the timer is obvious though ... And then
 *   I like the idea that the robots all finish early and kind of stand around congratulating themselves, because it
 *   reads a little bit like tortoise versus hare."
 *   "I don't think you should force them from not cleaning the corners ... maybe they just go one time, and so there's
 *   like messiness still left. Just the difference between someone who really cares versus not."
 *   "It should be obvious that you get extra points for cleaning the extra hard parts"
 * The field is a zoomed part of the locked bay picture (drawn scaled; the file is never changed): the painted line in
 * the middle, ROBOT SIDE on the left, GOAT SIDE on the right. The floor is cells of dirt. His beard wipes them (sticky
 * ones take two passes); the robots make one fast pass in straight lanes, never back, leaving streaks, sticky spots
 * half done and the dirt round the boxes and the bucket they swerve past. Hard cells (sticky, and by the boxes and the
 * bucket) are darker and glossy and count double; finishing a hard spot pops "+2". Six regions of his side ring when
 * clean. A big countdown and a draining bar (red in the last 10 seconds, a tick each of the last 5). The robots finish
 * at about 15 seconds and celebrate (high fives, a spin, a tiny trophy, the "DONE." chant). It ends at 0 or at his
 * 100%: the buzzer, the result card, a robot drops the trophy, a tap goes back to the room.
 * The rules are plain functions over a state object (kept in the escape's ch1Escape field, so ↺ and the chapter reset
 * clear it); the escape's frame tick steps it with game time, and the full-screen view only draws it.
 * Every number here is a PLACEHOLDER for Brian; the drawings (robots' arms, the trophy, the hand) are pending his yes.
 */
import { escapeWords } from "./escape-lines.js";
import { insetsNow } from "./phone-layout.js";
import { drawMopBucketBack, drawMopBucketFront } from "./mop-bucket.js";

export const MOPOFF_GAME = Object.freeze({
  W: 800, // the field, in its own units (16:9)
  H: 450,
  cell: 10,
  line: 400, // the painted line: robots left, goat right
  time: 45, // seconds on the clock
  red: 10, // the clock turns red in the last this many seconds
  tick: 5, // and ticks each of the last this many
  robotsDone: 15, // the robots' one pass takes about this long
  robotSpeed: 132, // field units a second along a lane
  lanes: 40, // their lanes, this far apart
  robotR: 22, // what one robot wipes either side of its lane
  streak: 16, // every this-many-th column of cells their pass misses (the grey streaks)
  swerve: 42, // how far a robot swerves out round a box or the bucket
  mopsSpeed: 280,
  beard: Object.freeze({ dx: 20, dy: 8, r: 26, rate: 6 }), // his beard: in front of his feet; layers of dirt a second
  hardNear: 18, // cells this close to a box or the bucket are hard (dirt that builds up by things)
  hardWeight: 2,
  // the bay picture's part the field shows (picture pixels, 16:9)
  crop: Object.freeze({ x: 250, y: 370, w: 480, h: 270 }),
  // the robots' side's things; the goat side's are the same, mirrored, so it is a fair contest
  things: Object.freeze([Object.freeze({ kind: "boxes", x0: 70, y0: 60, x1: 150, y1: 150 }), Object.freeze({ kind: "bucket", x0: 258, y0: 282, x1: 338, y1: 352 })]),
  // the sticky spots on the robots' side (mirrored on his): middle and radius
  sticky: Object.freeze([Object.freeze({ x: 240, y: 110, r: 30 }), Object.freeze({ x: 110, y: 330, r: 34 }), Object.freeze({ x: 330, y: 200, r: 26 })]),
  regions: Object.freeze({ cols: 3, rows: 2 }), // his side's regions that ring when clean
  over: Object.freeze({ card: 0.5, drop: 0.9, tapAfter: 1.4 }), // after the buzzer: the card, the trophy drops, a tap may close
  chant: 3.2, // seconds between the robots' celebration lines
  chantIds: Object.freeze(["robot-done", "robot-slow", "robot-done", "robot-efficient", "robot-done", "robot-beard"]),
});
const G = MOPOFF_GAME,
  COLS = G.W / G.cell,
  ROWS = G.H / G.cell;
const INK = "#1e2430";
const GOLD = "#ffcf33";
const TAU = Math.PI * 2;

/** Every thing on the floor (both sides): its box, its kind, and its side. */
export function contestThings() {
  return G.things.flatMap((b) => [
    { ...b, side: "robot" },
    { ...b, x0: G.W - b.x1, x1: G.W - b.x0, side: "goat" },
  ]);
}
const inThing = (x, y, pad = 0) => contestThings().find((b) => x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad);
const nearThing = (x, y, d) =>
  contestThings().some((b) => {
    const dx = Math.max(b.x0 - x, 0, x - b.x1),
      dy = Math.max(b.y0 - y, 0, y - b.y1);
    return Math.hypot(dx, dy) <= d;
  });
const mirrorStick = () => G.sticky.flatMap((s) => [s, { ...s, x: G.W - s.x }]);

/**
 * A fresh contest. d: dirt layers per cell (0 clean, 1 dirt, 2 sticky or by a thing); w: its weight (0 under a thing,
 * 2 hard, 1 plain); spot: which hard spot a cell belongs to (-1 none). Spots: each sticky patch, each thing's ring.
 */
export function newContest() {
  const n = COLS * ROWS,
    // (plain arrays: the step restart copies the escape's state, and typed arrays do not copy)
    d = new Array(n).fill(0),
    w = new Array(n).fill(0),
    spot = new Array(n).fill(-1),
    things = contestThings(),
    sticks = mirrorStick(),
    spots = [...sticks.map((s) => ({ x: s.x, y: s.y, side: s.x < G.line ? "robot" : "goat", done: false })), ...things.map((b) => ({ x: (b.x0 + b.x1) / 2, y: b.y0 - 18, side: b.side, done: false }))];
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      const k = j * COLS + i,
        x = i * G.cell + 5,
        y = j * G.cell + 5;
      if (inThing(x, y)) continue; // under a box or the bucket: not floor
      const si = sticks.findIndex((s) => Math.hypot(x - s.x, y - s.y) <= s.r),
        ti = things.findIndex((b) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1)) <= G.hardNear);
      const hard = si >= 0 || ti >= 0;
      d[k] = hard ? 2 : 1;
      w[k] = hard ? G.hardWeight : 1;
      spot[k] = si >= 0 ? si : ti >= 0 ? sticks.length + ti : -1;
    }
  const regions = [];
  const RW = (G.W - G.line) / G.regions.cols,
    RH = G.H / G.regions.rows;
  for (let r = 0; r < G.regions.rows; r++) for (let q = 0; q < G.regions.cols; q++) regions.push({ x0: G.line + q * RW, x1: G.line + (q + 1) * RW, y0: r * RH, y1: (r + 1) * RH, done: false });
  return {
    phase: "ready", // ready (waits for a tap), play, over
    t: 0,
    d,
    w,
    spot,
    rp: new Array(n).fill(0), // cells the robots' one pass has been over
    spots,
    regions,
    mops: { x: 620, y: 230, f: -1 },
    aim: null,
    moving: false,
    robots: robotPlans(),
    robotsDoneAt: null,
    sparks: [],
    rings: [],
    pops: [],
    bumpAt: -9,
    lastTick: 0,
    chantAt: 0,
    chant: -1,
    overAt: null,
    result: null,
  };
}
// The three robots' lanes: the robots' side in lanes, split between them; each goes down one lane, up the next.
function robotPlans() {
  const lanes = [];
  for (let x = G.lanes / 2; x < G.line; x += G.lanes) lanes.push(x);
  const per = Math.ceil(lanes.length / 3);
  return [0, 1, 2].map((i) => ({ lanes: lanes.slice(i * per, (i + 1) * per), lane: 0, y: 8, x: lanes[i * per], f: 1, done: false, swerving: false }));
}

/** The share (0 to 100, whole numbers) of a side that is clean, hard cells counting double. */
export function contestPct(S, side) {
  let tot = 0,
    cl = 0;
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      if ((i * G.cell < G.line) !== (side === "robot")) continue;
      const k = j * COLS + i;
      tot += S.w[k];
      S.d[k] <= 0 && (cl += S.w[k]);
    }
  return tot ? Math.floor((cl / tot) * 100) : 0;
}
/** The share (0 to 1) of a side's hard cells that are clean (pickup day's tape compares them: fix 53). */
export function contestHard(S, side) {
  let tot = 0,
    cl = 0;
  for (let k = 0; k < S.d.length; k++) {
    const i = k % COLS;
    if (S.w[k] < G.hardWeight || (i * G.cell < G.line) !== (side === "robot")) continue;
    tot++;
    S.d[k] <= 0 && cl++;
  }
  return tot ? cl / tot : 0;
}
// Wipes cells within r of (x, y) by `amt` layers. `pass`: a robot's one pass (it misses its streak columns, and a
// layer at most: a sticky cell stays half done). Returns the cells it finished.
function wipe(S, x, y, r, amt, pass) {
  const out = [];
  const i0 = Math.max(0, Math.floor((x - r) / G.cell)),
    i1 = Math.min(COLS - 1, Math.floor((x + r) / G.cell)),
    j0 = Math.max(0, Math.floor((y - r) / G.cell)),
    j1 = Math.min(ROWS - 1, Math.floor((y + r) / G.cell));
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const cx = i * G.cell + 5,
        cy = j * G.cell + 5,
        k = j * COLS + i;
      if (Math.hypot(cx - x, cy - y) > r || S.d[k] <= 0) continue;
      if (pass) {
        if (i % G.streak === 0 || cx >= G.line) continue;
        // one pass takes one layer, once (lanes overlap a little: a cell is passed over once)
        if (S.rp[k]) continue;
        S.rp[k] = 1;
        S.d[k] = Math.max(0, S.d[k] - 1);
      } else {
        if (cx < G.line) continue;
        // (1 less five fifths is not quite 0 in floating point)
        S.d[k] = S.d[k] - amt < 0.02 ? 0 : S.d[k] - amt;
      }
      S.d[k] <= 0 && out.push({ k, x: cx, y: cy });
    }
  return out;
}

/** Starts the clock (the first tap). */
export function contestStart(S) {
  S.phase === "ready" && (S.phase = "play");
}
/** Where the finger is, in field units (null: let go; he keeps walking to the last spot). */
export function contestAim(S, x, y) {
  S.aim = { x, y };
}

/**
 * One step of `dt` seconds. Returns what happened, for the sounds: "ring" (a region of his side clean), "plus2" (a hard
 * spot of his finished), "tick" (a second of the last five), "robots-done", "bump" (he pushed on the line), "buzzer".
 */
export function contestStep(S, dt) {
  const ev = [];
  if (S.phase !== "play") return ev;
  S.t += dt;
  // Mops walks to the finger; the line is a wall, and the boxes and his bucket are solid
  const m = S.mops;
  S.moving = false;
  if (S.aim) {
    const dx = S.aim.x - m.x,
      dy = S.aim.y - m.y,
      dd = Math.hypot(dx, dy),
      sp = G.mopsSpeed * dt;
    if (dd > 2) {
      const nx = m.x + (dx / dd) * Math.min(sp, dd),
        ny = m.y + (dy / dd) * Math.min(sp, dd);
      Math.abs(dx) > 1 && (m.f = dx < 0 ? -1 : 1);
      m.x = nx;
      m.y = ny;
      S.moving = true;
    }
  }
  const wall = G.line + 26;
  if (m.x < wall) {
    m.x = wall;
    S.t - S.bumpAt > 0.5 && ((S.bumpAt = S.t), ev.push("bump"));
  }
  m.x = Math.min(G.W - 20, m.x);
  m.y = Math.max(24, Math.min(G.H - 10, m.y));
  const b = inThing(m.x, m.y, 12);
  if (b) {
    // pushed out to the nearest side of the thing
    const opts = [
      [b.x0 - 12 - m.x, 0],
      [b.x1 + 12 - m.x, 0],
      [0, b.y0 - 12 - m.y],
      [0, b.y1 + 12 - m.y],
    ].sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
    m.x += opts[0][0];
    m.y += opts[0][1];
  }
  {
    // (his beard scrubs where it is, moving or not, as in the prototype)
    const bd = beardOf(m);
    for (const c of wipe(S, bd.x, bd.y, G.beard.r, dt * G.beard.rate, null)) ((c.k * 7) % 9 === 0) && S.sparks.push({ x: c.x, y: c.y, t: 0 });
  }
  // the robots: one pass down and up their lanes, fast, never back
  if (S.robotsDoneAt == null) {
    for (const r of S.robots) {
      if (r.done) continue;
      const dir = r.lane % 2 === 0 ? 1 : -1;
      r.y += dir * G.robotSpeed * dt;
      const lx = r.lanes[r.lane],
        th = inThing(lx, r.y, G.swerve);
      // round a box or the bucket: swerve out to its far side and back (the dirt beside it stays)
      r.swerving = !!th;
      r.x = th ? (lx < (th.x0 + th.x1) / 2 ? th.x0 - G.swerve : th.x1 + G.swerve) : lx;
      r.x = Math.max(16, Math.min(G.line - 16, r.x));
      r.f = 0;
      wipe(S, r.x, r.y, G.robotR, 1, true);
      if ((dir > 0 && r.y >= G.H - 8) || (dir < 0 && r.y <= 8)) {
        r.y = Math.max(8, Math.min(G.H - 8, r.y));
        r.lane++;
        if (r.lane >= r.lanes.length) r.done = true;
      }
    }
    if (S.robots.every((r) => r.done)) ((S.robotsDoneAt = S.t), (S.chantAt = S.t), ev.push("robots-done"));
  } else celebrate(S, dt);
  // a hard spot of his finished: "+2"
  S.spots.forEach((p, si) => {
    if (p.done || p.side !== "goat") return;
    for (let k = 0; k < S.d.length; k++) if (S.spot[k] === si && S.d[k] > 0) return;
    p.done = true;
    S.pops.push({ x: p.x, y: p.y, t: 0 });
    ev.push("plus2");
  });
  // a region of his side clean: it rings
  for (const g of S.regions) {
    if (g.done) continue;
    let dirty = false;
    // (the cells whose middles are in the region)
    for (let j = Math.ceil((g.y0 - 5) / G.cell); j * G.cell + 5 < g.y1 && !dirty; j++)
      for (let i = Math.ceil((g.x0 - 5) / G.cell); i * G.cell + 5 < g.x1; i++) if (S.d[j * COLS + i] > 0) ((dirty = true), (i = COLS));
    if (!dirty) ((g.done = true), S.rings.push({ x: (g.x0 + g.x1) / 2, y: (g.y0 + g.y1) / 2, t: 0 }), ev.push("ring"));
  }
  for (const list of [S.sparks, S.rings, S.pops]) list.forEach((p) => (p.t += dt));
  S.sparks = S.sparks.filter((p) => p.t < 0.7);
  S.rings = S.rings.filter((p) => p.t < 1);
  S.pops = S.pops.filter((p) => p.t < 1.2);
  // the last seconds tick
  const left = G.time - S.t;
  if (left <= G.tick && left > 0 && Math.ceil(left) !== S.lastTick) ((S.lastTick = Math.ceil(left)), ev.push("tick"));
  const mops = contestPct(S, "goat");
  if (S.t >= G.time || mops >= 100) {
    S.phase = "over";
    S.overAt = 0;
    const robots = contestPct(S, "robot");
    S.result = { mops, robots, win: mops > robots, at: +S.t.toFixed(2), hard: { mops: +contestHard(S, "goat").toFixed(2), robots: +contestHard(S, "robot").toFixed(2) } };
    ev.push("buzzer");
  }
  return ev;
}
/** After the buzzer: the card's own clock (the trophy drops on it). Returns true once a tap may close it. */
export function contestOverStep(S, dt) {
  S.phase === "over" && (S.overAt += dt);
  return S.phase === "over" && S.overAt >= G.over.tapAfter;
}
// The robots, done, celebrate where they stand: they gather by the middle of their side; the chant goes round.
function celebrate(S, dt) {
  S.robots.forEach((r, i) => {
    const to = { x: 150 + i * 70, y: 250 + (i === 1 ? -26 : 0) };
    r.x += (to.x - r.x) * Math.min(1, dt * 3);
    r.y += (to.y - r.y) * Math.min(1, dt * 3);
  });
  if (S.t - S.chantAt >= (S.chant < 0 ? 0 : G.chant)) ((S.chantAt = S.t), (S.chant = (S.chant + 1) % G.chantIds.length));
}
/** The robots' line now (one bubble at a time), or "". */
export function contestChant(S) {
  return S.robotsDoneAt != null && S.chant >= 0 && S.t - S.chantAt < G.chant * 0.75 ? escapeWords(G.chantIds[S.chant]) : "";
}
/** Where his beard is on the floor (field units). */
export const beardOf = (m) => ({ x: m.x + m.f * G.beard.dx, y: m.y + G.beard.dy });

// ---------- drawing ----------
/** Where the field sits on a w by h screen, under the scores and the clock: { x, y, k } (k: screen px per field unit). */
export function contestLayout(w, h) {
  // narrow (a phone held upright): the scores in one row, the clock under them; the whole block in the middle
  const narrow = w < 600,
    top = narrow ? 176 : Math.max(96, Math.min(150, h * 0.16)),
    pad = narrow ? 6 : 12,
    k = Math.min((w - pad * 2) / G.W, (h - top - pad) / G.H),
    fw = G.W * k,
    oy = narrow ? Math.max(0, (h - top - G.H * k) / 2 - 20) : 0;
  return { x: (w - fw) / 2, y: oy + top + (narrow ? 0 : Math.max(0, (h - top - pad - G.H * k) / 2)), k, top, oy, narrow };
}
/** Screen point to field units. */
export function contestToField(w, h, x, y) {
  const L = contestLayout(w, h);
  return { x: (x - L.x) / L.k, y: (y - L.y) / L.k };
}

/**
 * Draws the whole cutaway. `art`: { bay (the locked bay picture), mops(ctx, x, y, k, o), robot(ctx, x, y, k), mopsK,
 * robotK }. `t` is the view's clock (for twinkles). Returns what it drew (tests).
 */
export function drawContest(ctx, S, w, h, t, art) {
  const L = contestLayout(w, h),
    out = {};
  ctx.save();
  ctx.fillStyle = "#1d2233";
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(L.x, L.y);
  ctx.scale(L.k, L.k);
  ctx.beginPath();
  ctx.roundRect(0, 0, G.W, G.H, 14);
  ctx.clip();
  // a part of the bay, zoomed in (the locked picture, scaled)
  const C = G.crop;
  art.bay && art.bay.complete && art.bay.naturalWidth ? ctx.drawImage(art.bay, C.x, C.y, C.w, C.h, 0, 0, G.W, G.H) : ((ctx.fillStyle = "#c9c4b6"), ctx.fillRect(0, 0, G.W, G.H));
  out.bay = !!(art.bay && art.bay.naturalWidth);
  drawDirt(ctx, S, t);
  // the painted line (it flashes white when he pushes on it) and the two sides' words
  const flash = Math.max(0, 1 - (S.t - S.bumpAt) / 0.35);
  ctx.fillStyle = flash > 0 ? "#ffffff" : GOLD;
  ctx.fillRect(G.line - 4 - flash * 3, 0, 8 + flash * 6, G.H);
  floorWord(ctx, escapeWords("floor-robot"), G.line / 2, G.H - 14);
  floorWord(ctx, escapeWords("floor-goat"), (G.line + G.W) / 2, G.H - 14);
  // who and what, back to front
  const list = [];
  for (const b of contestThings()) list.push({ y: b.y1, f: () => drawThing(ctx, b) });
  S.robots.forEach((r, i) => list.push({ y: r.y, f: () => drawContestRobot(ctx, S, r, i, art, t) }));
  list.push({ y: S.mops.y, f: () => art.mops && art.mops(ctx, S.mops.x, S.mops.y, art.mopsK || 1, { f: S.mops.f, walk: S.moving ? t * 8 : 0, headDown: true, sweep: S.moving ? Math.sin(t * 6) * 4 : 0 }) });
  list.sort((a, b) => a.y - b.y).forEach((o) => o.f());
  // sparkles, rings and the +2s
  for (const p of S.sparks) twinkle(ctx, p.x, p.y - p.t * 18, 7 * (1 - p.t / 0.7) + 2, 1 - p.t / 0.7);
  for (const g of S.regions) if (g.done) for (let q = 0; q < 3; q++) twinkle(ctx, g.x0 + 24 + ((q * 53 + 17) % (g.x1 - g.x0 - 48)), g.y0 + 30 + ((q * 71) % (g.y1 - g.y0 - 60)), 5 + 2 * Math.sin(t * 4 + q), 0.85);
  for (const p of S.rings) {
    ctx.strokeStyle = `rgba(255,207,51,${1 - p.t})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20 + p.t * 100, 0, TAU);
    ctx.stroke();
  }
  for (const p of S.pops) bigWord(ctx, "+2", p.x, p.y - p.t * 40, 34, Math.min(1, 2.2 - p.t * 1.8));
  out.pops = S.pops.length;
  // the robots' chant, over the one who says it
  const say = contestChant(S);
  if (say) {
    const r = S.robots[S.chant % 3];
    chantBubble(ctx, say, r.x, r.y - 96 * ((art.robotK || 1) / 1.5));
  }
  out.chant = say;
  ctx.restore();
  // the frame round the field
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(L.x, L.y, G.W * L.k, G.H * L.k, 14);
  ctx.stroke();
  out.scores = drawScores(ctx, S, w, L);
  out.clock = drawClock(ctx, S, w, L);
  if (S.phase === "ready") out.ready = drawReady(ctx, S, L, t);
  if (S.phase === "over") out.card = drawResult(ctx, S, w, h);
  ctx.restore();
  out.phase = S.phase;
  return out;
}
function drawDirt(ctx, S, t) {
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      const k = j * COLS + i,
        v = S.d[k];
      if (v <= 0) continue;
      const x = i * G.cell,
        y = j * G.cell;
      if (S.w[k] >= G.hardWeight) {
        // hard: dark and glossy (more still to do while it is above one layer)
        ctx.fillStyle = v > 1 ? "rgba(84,60,38,.92)" : "rgba(118,88,58,.78)";
        dirtBlob(ctx, x, y);
        if ((i * 3 + j * 5) % 7 === 0) ((ctx.fillStyle = `rgba(255,255,255,${0.45 + 0.25 * Math.sin(t * 3 + i)})`), ctx.fillRect(x + 2, y + 2, 3, 2));
      } else {
        ctx.fillStyle = (i * 7 + j * 3) % 5 ? `rgba(150,128,96,${0.45 + 0.3 * v})` : `rgba(136,114,84,${0.5 + 0.3 * v})`;
        dirtBlob(ctx, x, y);
      }
    }
}
// One cell of dirt, a little round and bigger than its cell, so the dirt reads as smudges, not squares.
function dirtBlob(ctx, x, y) {
  ctx.beginPath();
  ctx.arc(x + G.cell / 2, y + G.cell / 2, G.cell * 0.72, 0, TAU);
  ctx.fill();
}
function floorWord(ctx, s, x, y) {
  ctx.save();
  ctx.font = "900 30px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,207,51,.9)";
  ctx.strokeStyle = "rgba(30,36,48,.6)";
  ctx.lineWidth = 4;
  ctx.strokeText(s, x, y);
  ctx.fillText(s, x, y);
  ctx.restore();
}
function drawThing(ctx, b) {
  if (b.kind === "bucket") {
    const cx = (b.x0 + b.x1) / 2,
      k = (b.x1 - b.x0) / 176;
    drawMopBucketBack(ctx, cx, b.y1, k);
    drawMopBucketFront(ctx, cx, b.y1, k, { water: true });
    return;
  }
  // a stack of three boxes
  const bw = (b.x1 - b.x0) / 2,
    bh = (b.y1 - b.y0) / 2;
  const box = (x, y) => {
    ctx.fillStyle = "#d9a35b";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeRect(x, y, bw, bh);
    ctx.beginPath();
    ctx.moveTo(x, y + bh / 2);
    ctx.lineTo(x + bw, y + bh / 2);
    ctx.stroke();
  };
  box(b.x0, b.y1 - bh);
  box(b.x0 + bw, b.y1 - bh);
  box(b.x0 + bw / 2, b.y0);
}
// A robot: rolling its lane, or celebrating (a high five's bounce, one spins, the first holds the tiny trophy up).
function drawContestRobot(ctx, S, r, i, art, t) {
  const k = art.robotK || 1,
    done = S.robotsDoneAt != null,
    u = done ? S.t - S.robotsDoneAt : 0,
    over = S.phase === "over";
  ctx.save();
  let x = r.x,
    y = r.y;
  if (done && !over) {
    // a high five: the outer two bounce in towards the middle one every two seconds
    const hf = Math.max(0, Math.sin(((u % 2) / 2) * Math.PI * 2));
    i !== 1 && (x += (i === 0 ? 1 : -1) * hf * 14);
    y -= Math.abs(Math.sin(u * 5 + i)) * 6;
  }
  ctx.translate(x, y);
  // one spins (squashes side to side) for a moment every three seconds
  i === 2 && done && !over && u % 3 < 0.7 && ctx.scale(Math.cos((u % 3) * 9), 1);
  art.robot && art.robot(ctx, 0, 0, k);
  if (done) {
    // arms up: thick arms in the robot's own style, white with the ink round them, a round white hand (the art audit,
    // 2026-11-28: they were bare thin dark lines)
    const up = over ? 0.2 : 0.5 + 0.5 * Math.abs(Math.sin(u * 4 + i));
    ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      const hx = s * (20 + 6 * up) * k,
        hy = (-34 - 22 * up) * k;
      for (const [w, c] of [[7 * k, INK], [4 * k, "#ffffff"]]) {
        ctx.beginPath();
        ctx.moveTo(s * 13 * k, -34 * k);
        ctx.lineTo(hx, hy);
        ctx.lineWidth = w;
        ctx.strokeStyle = c;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(hx, hy, 3.6 * k, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 1.6 * k;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }
  ctx.restore();
  // the tiny trophy: up over the first robot, and dropped on the floor at the result card
  if (done && i === 0) {
    const drop = over ? Math.min(1, Math.max(0, (S.overAt - G.over.card) / (G.over.drop - G.over.card))) : 0;
    const ty = r.y - 64 * k + drop * 60 * k,
      tx = r.x + drop * 22;
    trophy(ctx, tx, ty, 0.9 * k, drop * 1.6);
  }
}
function trophy(ctx, x, y, k, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(k, k);
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-10, -16);
  ctx.lineTo(10, -16);
  ctx.quadraticCurveTo(10, 0, 0, 2);
  ctx.quadraticCurveTo(-10, 0, -10, -16);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-2, 2, 4, 6);
  ctx.strokeRect(-2, 2, 4, 6);
  ctx.fillRect(-7, 8, 14, 4);
  ctx.strokeRect(-7, 8, 14, 4);
  ctx.restore();
}
function twinkle(ctx, x, y, s, a) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, a);
  ctx.translate(x, y);
  ctx.beginPath();
  for (let q = 0; q < 8; q++) {
    const r = q % 2 ? s * 0.35 : s;
    ctx.lineTo(Math.cos((q * TAU) / 8 - TAU / 4) * r, Math.sin((q * TAU) / 8 - TAU / 4) * r);
  }
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "rgba(52,120,246,.8)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}
function bigWord(ctx, s, x, y, px, a) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.font = `900 ${px}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(3, px / 7);
  ctx.strokeStyle = INK;
  ctx.fillStyle = GOLD;
  ctx.strokeText(s, x, y);
  ctx.fillText(s, x, y);
  ctx.restore();
}
function chantBubble(ctx, s, x, y) {
  ctx.save();
  ctx.font = "900 22px system-ui, -apple-system, sans-serif";
  const tw = ctx.measureText(s).width + 26,
    bx = Math.max(6, Math.min(G.W - tw - 6, x - tw / 2)),
    by = Math.max(6, y - 40);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw, 38, 12);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 8, by + 38);
  ctx.lineTo(x, by + 52);
  ctx.lineTo(x + 8, by + 38);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s, bx + tw / 2, by + 20);
  ctx.restore();
}
// The two big scores, either side of the clock: ROBOTS on the left over their side, MOPS on the right over his.
function drawScores(ctx, S, w, L) {
  const robots = contestPct(S, "robot"),
    mops = contestPct(S, "goat"),
    left = 66 + insetsNow().left, // after the view's own ↺, which moves past a notch on the left (fullscreen.js restartAt)
    right = 12 + insetsNow().right,
    bw = L.narrow ? (w - left - right - 10) / 2 : Math.min(200, (w - 24) * 0.27),
    bh = L.narrow ? 64 : Math.min(72, L.top - 22),
    y = L.oy + 10;
  const box = (x, who, p, col) => {
    ctx.fillStyle = "rgba(255,255,255,.96)";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillRect(x + 8, y + bh - 14, ((bw - 16) * p) / 100, 7);
    ctx.fillStyle = INK;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.font = `900 ${Math.round(Math.max(14, bh * 0.24))}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(who, x + 10, y + bh * 0.34);
    ctx.textAlign = "right";
    ctx.font = `900 ${Math.round(bh * 0.46)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(p + "%", x + bw - 10, y + bh * 0.68);
  };
  // (the left one starts after the view's own ↺ in the top-left corner: fullscreen.js RESTART)
  box(left, escapeWords("score-robots"), robots, "#8a93a8");
  box(w - right - bw, escapeWords("score-mops"), mops, "#2b7cd3");
  return { robots, mops };
}
// The clock: a big countdown in the top middle and a bar under it that drains; red in the last ten seconds.
function drawClock(ctx, S, w, L) {
  const left = Math.max(0, G.time - S.t),
    red = left <= G.red,
    n = Math.ceil(left),
    px = Math.round(L.narrow ? 56 : Math.min(64, L.top * 0.5)),
    y0 = L.oy + (L.narrow ? 82 : 10),
    cx = w / 2,
    bw = Math.min(220, w * (L.narrow ? 0.6 : 0.3)),
    pulse = red && S.phase === "play" ? 1 + 0.12 * Math.max(0, Math.cos((left % 1) * Math.PI)) : 1;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${Math.round(px * pulse)}px system-ui, -apple-system, sans-serif`;
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.fillStyle = red ? "#ff4a3d" : "#ffffff";
  ctx.strokeText(String(n), cx, y0 + px * 0.55);
  ctx.fillText(String(n), cx, y0 + px * 0.55);
  const by = y0 + 4 + px * 1.05;
  ctx.fillStyle = "rgba(255,255,255,.2)";
  ctx.fillRect(cx - bw / 2, by, bw, 12);
  ctx.fillStyle = red ? "#ff4a3d" : "#2bbf86";
  ctx.fillRect(cx - bw / 2, by, bw * (left / G.time), 12);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - bw / 2, by, bw, 12);
  ctx.restore();
  return { n, red, k: +(left / G.time).toFixed(3) };
}
// Before the first tap: the field dimmed, Mops lit, a hand tapping on him (no words).
function drawReady(ctx, S, L, t) {
  const mx = L.x + S.mops.x * L.k,
    my = L.y + (S.mops.y - 30) * L.k,
    p = 0.5 + 0.5 * Math.sin(t * 5);
  ctx.save();
  ctx.fillStyle = "rgba(20,24,34,.45)";
  ctx.fillRect(L.x, L.y, G.W * L.k, G.H * L.k);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(mx, my, (44 + p * 10) * L.k + 10, 0, TAU);
  ctx.stroke();
  hand(ctx, mx + 30 * L.k + 14, my + 26 * L.k + 10 - p * 8, Math.max(0.7, L.k * 1.4));
  ctx.restore();
  return true;
}
function hand(ctx, x, y, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-6, -30, 12, 34, 6); // the finger
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-14, 0, 32, 28, 10); // the hand
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
// The result card: MOPS WINS! or ROBOTS WIN, the two scores under it.
function drawResult(ctx, S, w, h) {
  const k = Math.min(1, S.overAt / G.over.card);
  if (k <= 0) return null;
  const R = S.result,
    words = escapeWords(R.win ? "result-mops" : "result-robots"),
    cw = Math.min(460, w - 40),
    ch = 170,
    x = (w - cw) / 2,
    y = h * 0.42 - ch / 2;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = "rgba(20,24,34,.5)";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(x, y, cw, ch, 20);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = R.win ? "#2b7cd3" : "#59657d";
  ctx.font = `900 ${Math.round(Math.min(52, cw / 8))}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(words, w / 2, y + 62);
  ctx.fillStyle = INK;
  ctx.font = "900 24px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${escapeWords("score-mops")} ${R.mops}%   ${escapeWords("score-robots")} ${R.robots}%`, w / 2, y + 122);
  ctx.restore();
  return { words, mops: R.mops, robots: R.robots };
}
