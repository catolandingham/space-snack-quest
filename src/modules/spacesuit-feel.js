/**
 * Feel test. Temple Run camera: behind Squatch, down the catwalk on the
 * outside rim of the station. A short fixed course, the same every run.
 */
import { drawPiece, drawPartyLights } from "./party-art.js";
import { CAST, DANCE_SPOT } from "./party-hall.js";
import { createGuestArt } from "./guests.js";
import { adultPxFor } from "./room-sizes.js";
import { MUSIC_FILES, SPAN_FADE, spanFor, matchFor } from "./music-picks.js";
import { MIX } from "./sound-mix.js";
import { drawAlienWorker, ALIEN_WORKERS } from "./alien-workers.js";
import { drawSquatchHead, SQUATCH_LOOK } from "./squatch-art.js";
import { paintSpacesuitIntro, introBeatAt, introStartOf, INTRO_LEN, INTRO_HALL_PICTURE } from "./spacesuit-intro.js";
import { readPartyOutfit, wholeOutfit } from "./party-outfit-save.js";
import { SKIP, SKIP_BUTTON_CSS } from "./skip.js";
import { OTIS_WORDS, OTIS_GAP, OTIS_ROOM, OTIS_CHASE, OTIS_SCORE, GALLOP_HZ, otisBonus, drawOtisBack, drawOtisFace, drawTreat, drawPaw, paintOtisRoom } from "./spacesuit-otis.js";
const WORDS = Object.freeze({
  win: "Made it out!",
  lose: "The octopus got your hat!",
  // The win card's buttons (Brian, Dec 7 2026, approved words): RUN AGAIN, FOREVER, BACK TO PARTY.
  next: "BACK TO PARTY",
  again: "RUN AGAIN",
  giveUp: "GIVE UP",
  jump: "JUMP",
  duck: "DUCK",
  forever: "FOREVER",
  // The FOREVER end card's own title (Brian, Dec 6 2026, approved new words).
  foreverOver: "What a run!",
  // The label on the FOREVER card's best-run line (Brian, Dec 6 2026, approved new words).
  highScore: "High score",
  // The words on the game's own cutscene skip button (src/game/90-input-shell.js).
  skip: "SKIP \u25B8\u25B8",
  // Otis (Brian, Dec 7 2026, approved new words).
  otisLine: OTIS_WORDS.line,
  headHome: OTIS_WORDS.home,
  keepRunning: OTIS_WORDS.keep,
});

const BEST_TIME = "ssq_parkour_best_time";
const BEST_STARS = "ssq_parkour_best_stars";
const CLEARED = "ssq_parkour_cleared";
const FOREVER_TIME = "ssq_parkour_forever_best_time";
const FOREVER_STARS = "ssq_parkour_forever_best_stars";

const PLAYER_Z = 100;
const SPEED_SLOW = 170;
const SPEED_FAST = 196;
const SLOW_UNTIL = 2200;
const HALF = 50;
const LANE = 28;
const JUMP_T = 0.7;
const JUMP_H = 48;
const WASHER_S = 4100;
const WASHER_OUT = 110;
const WASHER_OUT_PHONE = 100;
const WASHER_PHONE = 0.75;
const SEE = 920;
const ENDING_LEN = 7;
// A miss knocks the octopus KNOCK further back, and it makes that up at KNOCK_PULL a second (about three seconds to
// most of it).
const KNOCK = 70;
const KNOCK_MAX = 110;
const KNOCK_PULL = 0.75;
const RECOIL_LEN = 0.55;
// The octopus meets each obstacle where it is drawn, right behind him, below his feet (octoZ below). It hops a low pipe
// or a crate in a real arc (HOP_H tall, as many steps long as the arc's width) with a squash on landing, flattens under
// a bar, duct or swing at its full size (wider as it is shorter), and slides round a side block in its lane. About one
// in five or four it mistimes it and runs into it: the knock-back and recoil above, and the thing wobbles.
const OCTO_MISS = 0.22;
const OCTO_HOP_H = 64;
const OCTO_ARC = Object.freeze({ low: 34, crate: 40, high: 40, duct: 40, swing: 40, block: 40 });
const OCTO_LAND = 40;
// After the bonk the octopus squeezes back in through a vent in the hatch wall (Brian, Dec 5). First it sidles up to
// the vent, takes hold of the grate with both tentacles, pulls it off and sets it down on the deck below the hole
// (Brian, Dec 7). Seconds after the dance.
const SIDLE_AT = 2.45;
const GRIP_AT = 2.6;
const PULL_AT = 2.85;
const FOLD_AT = 3.15;
const LET_GO_AT = 3.45;
const SQUEEZE_AT = 3.6;
const SQUEEZE_LEN = 1.2;
// How it pours itself in (Brian, Dec 7 2026: it never shrinks; it squeezes through anything at full size): over the
// first `neck` of the squeeze the side nearest the hole narrows to the hole's height (and stretches long, so it keeps
// its size); its arms are in by `armsFor`, then the rest of it runs in after them, drawn in `columns` upright strips.
const POUR = Object.freeze({ neck: 0.25, armsFor: 0.18, columns: 32 });
const VENT = Object.freeze({ x: -48, y: 6, w: 20, h: 16 });
const DANCE = 2;
const GRAB_LEN = 1.2;
const PAIR = 8;
const DANGER = "#DC2626";
const HOLE = "#0B132B";
const GRATE = "#1E293B";
const RAIL = "#475569";
const PIPE_TOP = 15;
// Squatch is HERO_K world units per drawing unit; his helmet is HELMET_R round its middle, his hat's top HAT_UP
// above it. Standing, the helmet's top is at 30.3 world; sliding, the hat's top is at 25.0. The bars' underside
// at 26.5 cuts through a standing helmet and clears a slide.
// His head and hat keep the locked party proportions: the hat is 26 across a head 13.8 round (BODY_SPOTS.head).
const HERO_K = 0.41;
const HEAD_Y = -59;
const SLIDE_HEAD_Y = -30;
const HELMET_R = 15;
const HEAD_R = 11;
const HAT_W = Math.round((26 / 13.8) * HEAD_R);
const HAT_UP = 31;
const BEAM_BOTTOM = 26.5;
const BEAM_TOP = 37;
const SLIDE = 0.15;
// The last 1.7 seconds before a corner, at the speed every corner is taken.
const TURN_WINDOW = Math.round(1.7 * SPEED_FAST);
const BOOST_CLEAR = TURN_WINDOW + 60;
// A rocket boost (Brian, Dec 7 2026: make it clearly faster): up to `mult` times his speed, in over `rampIn` seconds
// and out over `easeOut`, for at most `most` seconds. It is back to his own speed BOOST_CLEAR before the next corner
// and `clearGroup` steps before a FOREVER pattern, so neither is ever met boosted.
// The boost's rushing streaks fan out from down the walkway over the floor and out past both lower screen edges
// (radians, 0 is right, down is positive), never straight down over Squatch.
const RUSH_ANGLES = Object.freeze([0.04, 0.14, 0.24, 0.34, 0.44, 0.54, 0.64, 0.74, 0.84, 0.94, 1.04, 1.13, 3.102, 3.002, 2.902, 2.802, 2.702, 2.602, 2.502, 2.402, 2.302, 2.202, 2.102, 2.012]);
const BOOST = Object.freeze({ mult: 1.8, rampIn: 0.25, easeOut: 0.6, most: 4.5, clearGroup: 220 });
const LEAN_OPEN = 0.1;
const LEAN_LOCK = 0.24;
const CUE_LEN = 0.45;
const RING = 0.45;
const SWING = 0.34;
const NEAR = 16;
const GRAB_TAKE = 0.45;
const LAND = 0.14;
// Running into something head-on: he is knocked back for `back` seconds (starting at `speed` backward, slowing to a
// stop), then stumbles and gets his speed back by `len`; then he gets past it the way it asks (a hop over a pipe or a
// crate, a duck under a bar, a step round a block).
const BUMP = Object.freeze({ back: 0.2, len: 0.7, speed: 160 });
// Coming down on a pipe or a crate with his feet no more than TOP_TOL below its top, he lands on it and runs along
// it; lower than that he hits its side. Off its far edge he falls with the jump's own gravity.
const TOP_TOL = 5;
const FALL_G = (8 * JUMP_H) / (JUMP_T * JUMP_T);
const INK = "#1e2430";
const LEASH = "#22346e";
const LEASH_CLIP = "#b8c0c8";
const SUIT = "#f4f6f8";
const SUIT_SHADE = "#d5e2ee";
const PACK = "#e4edf3";
const SEAM = "#7f93a6";
const GLOVE = "#c5d0da";
const BOOT_SOLE = "#9aa7b4";
const SQUATCH_FUR = SQUATCH_LOOK.fur;
const SQUATCH_EAR = SQUATCH_LOOK.ear;
const PINK = "#ee8aa0";

// The course is built from COURSE_PLAN below: each piece and corner at the first spot that leaves room for its stars.
function addSegment(segs, c) {
  const p = segs[segs.length - 1];
  const len = c.s - p.from;
  const g = { from: c.s, ox: p.ox + Math.sin(p.a) * len, oz: p.oz + Math.cos(p.a) * len, a: p.a + c.dir * Math.PI / 2, dir: c.dir };
  g.hx = Math.round(Math.sin(g.a));
  g.hz = Math.round(Math.cos(g.a));
  g.rx = g.hz;
  g.rz = -g.hx;
  segs.push(g);
}

function buildSegments(corners) {
  const segs = [{ from: 0, ox: 0, oz: 0, a: 0, hx: 0, hz: 1, rx: 1, rz: 0 }];
  for (const c of corners) addSegment(segs, c);
  return segs;
}


function segIndexIn(corners, s) {
  let i = 0;
  while (i < corners.length && s >= corners[i].s) i++;
  return i;
}

function openLaneOf(p, from) {
  if (p.kind === "drop") return p.lane;
  const span = p.span || 1;
  const open = [-1, 0, 1].filter((n) => n < p.lane || n >= p.lane + span);
  let best = open[0];
  for (const n of open) if (Math.abs(n - from) < Math.abs(best - from)) best = n;
  return best;
}

// What each obstacle draws, as boxes in track units round its spot: [x0, x1, y0, y1, z0, z1], z along the track.
function pieceBoxes(p) {
  if (p.kind === "low") return [[-53, 53, 0, PIPE_TOP + 1, 0, 0]];
  if (p.kind === "crate") return [[-41, 41, 0, PIPE_TOP + 1, 0, 26]];
  if (p.kind === "block") return [[p.lane * LANE - LANE * 0.46 - 2, (p.lane + (p.span || 1) - 1) * LANE + LANE * 0.46 + 2, 0, 99, 0, 0]];
  if (p.kind === "high") return [[-58, 58, BEAM_BOTTOM - 1, BEAM_TOP + 1, 0, 0], [-57, -49, 0, BEAM_TOP, 0, 0], [49, 57, 0, BEAM_TOP, 0, 0]];
  if (p.kind === "duct") return [[-59, 59, BEAM_BOTTOM - 1, BEAM_TOP, 0, 0], [-57, -49, 0, BEAM_TOP - 2, 0, 0], [49, 57, 0, BEAM_TOP - 2, 0, 0]];
  if (p.kind === "swing") return [[-57, 52, BEAM_BOTTOM - 1, BEAM_TOP + 1, 0, 24], [-57, -49, 0, BEAM_TOP + 14, -4, 4]];
  if (p.kind === "gap") return [[-HALF - 2, HALF + 2, -13, 1, -15, 37]];
  if (p.kind === "drop") return p.lane > 0 ? [[-HALF - 2, 6, -13, 1, -21, 43]] : [[-6, HALF + 2, -13, 1, -21, 43]];
  return [];
}

// The boost arrow is drawn at a size of its own (paintBoost: never under 16 px), so its box is worked out on screen,
// round the arrow's centre (cx, cy) at scale s, its outline included (the sharp tip's outline reaches about 4 px past it).
function boostScreenBox(cx, cy, s) {
  const k = Math.max(16, s * 22);
  return [cx - k * 0.38 - 2, cy - k * 0.7 - 4, cx + k * 0.38 + 2, cy + k * 0.85 + 2];
}

// A star's radius on screen at scale s (screen px per track unit); far stars shrink with the track.
function starRadius(s, big) {
  return big ? Math.max(8, s * 16) + Math.max(2, 7 * Math.min(1, s)) : Math.max(4, s * 9);
}

// The screens the clear gap is measured on: two phones, a tablet, two computers.
const CLEAR_VIEWS = [[360, 780], [375, 812], [768, 1024], [1100, 800], [1440, 900]];
const STAR_GAP_PX = 3;
const CLEAR_Z = 5;
const clearMemo = new Map();

function viewCam(w, h) {
  const sNear = Math.min(w * 0.96, h * 0.6) / (HALF * 2);
  return { w, horizon: h * 0.3, focal: PLAYER_Z * sNear, camH: (h * 0.78 - h * 0.3) / sNear };
}

function straightBox(c, pts) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y, z] of pts) {
    const s = c.focal / Math.max(NEAR, z);
    const px = c.w * 0.5 + x * s;
    const py = c.horizon + (c.camH - y) * s;
    x0 = Math.min(x0, px);
    x1 = Math.max(x1, px);
    y0 = Math.min(y0, py);
    y1 = Math.max(y1, py);
  }
  return [x0, y0, x1, y1];
}

// The stretch of track (star's spot minus the piece's spot) where a star in this lane at this height would touch
// the piece's picture, at some distance on some screen, with STAR_GAP_PX to spare. null when it never does.
export function starBlockedSpan(p, lane, h, big) {
  const key = [p.kind, p.lane, p.span || 1, lane, h, big ? 1 : 0].join(":");
  if (clearMemo.has(key)) return clearMemo.get(key);
  const zs = [];
  for (let z = 55; z <= PLAYER_Z + SEE; z += CLEAR_Z) zs.push(z);
  const boxes = pieceBoxes(p);
  const views = CLEAR_VIEWS.map(([w, hh]) => {
    const c = viewCam(w, hh);
    const piece = p.kind === "boost"
      ? zs.map((z) => { const s = c.focal / Math.max(NEAR, z); return [boostScreenBox(c.w * 0.5 + p.lane * LANE * s, c.horizon + (c.camH - 16) * s, s)]; })
      : zs.map((z) => boxes.map((b) => straightBox(c, [[b[0], b[2], z + b[4]], [b[1], b[3], z + b[4]], [b[0], b[2], z + b[5]], [b[1], b[3], z + b[5]]])));
    const star = zs.map((z) => {
      const s = c.focal / Math.max(NEAR, z);
      const r = starRadius(s, big) + STAR_GAP_PX;
      const x = c.w * 0.5 + lane * LANE * s;
      const y = c.horizon + (c.camH - h) * s;
      return [x - r, y - r, x + r, y + r];
    });
    return { piece, star };
  });
  let lo = Infinity;
  let hi = -Infinity;
  for (let d = -900; d <= 900; d += CLEAR_Z * 2) {
    const k = d / CLEAR_Z;
    let touch = false;
    for (const v of views) {
      for (let i = 0; i < zs.length && !touch; i++) {
        const j = i + k;
        if (j < 0 || j >= zs.length || zs[j] < 70) continue;
        const a = v.star[j];
        for (const b of v.piece[i]) if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) touch = true;
      }
      if (touch) break;
    }
    if (touch) {
      lo = Math.min(lo, d - CLEAR_Z * 2);
      hi = Math.max(hi, d + CLEAR_Z * 2);
    }
  }
  const span = lo <= hi ? [lo, hi] : null;
  clearMemo.set(key, span);
  return span;
}

function starClear(pieces, s, lane, h, big) {
  for (const p of pieces) {
    if (Math.abs(s - p.s) > 920) continue;
    const span = starBlockedSpan(p, lane, h, big);
    if (span && s - p.s >= span[0] && s - p.s <= span[1]) return false;
  }
  return true;
}

const STAR_STEP = 140;
const STAR_LEAD = 520;
const STAR_H = 16;

function isDodge(p) {
  return p.kind === "drop" || p.kind === "block";
}

// A big star floats at jump height (Brian, Dec 7 2026: you have to jump to get one). Stars are caught within 22 of
// his height, so it is out of reach running, ducking or standing on a hop row (STEP_TOP), and caught only mid-jump.
const BIG_H = 42;
const BIG_EVERY = 6000;
const JUMP_KINDS = new Set(["low", "crate", "gap"]);
const DUCK_KINDS = new Set(["high", "duct", "swing"]);
// Where the jump for a big star is fair, at v steps a second: no bar, duct or arm over it or just before or after it,
// no other jump or lane change crowding its take-off or landing, no FOREVER pattern under way, and not in a corner's
// swipe window or swing.
function bigStarFits(pieces, corners, st, v) {
  if (!starClear(pieces, st.s, st.lane, BIG_H, true)) return false;
  for (const p of pieces) {
    if (p.kind === "boost") continue;
    const d = p.s - st.s;
    // (he takes off about 0.35 s before the star and lands 0.35 s after it; the gaps are FOREVER_FAIR's, with some to spare)
    if (DUCK_KINDS.has(p.kind) && d > -v * 0.45 && d < v * 0.95) return false;
    if (JUMP_KINDS.has(p.kind) && ((d < -v * 0.12 && d > -v * 0.9) || (d > v * 0.12 && d < v * 0.6))) return false;
    if (isDodge(p) && d > -v * 0.4 && d < v * 0.65) return false;
    if (p.group && Math.abs(d) < v * 1.1) return false;
  }
  return !corners.some((c) => st.s > c.s - 1.7 * v - 60 && st.s < c.s + 200);
}
function makeBig(st) {
  st.n = 5;
  st.h = BIG_H;
}

// Stars between from and to, on a grid STAR_STEP apart: a line in the lane he will be in (from STAR_LEAD before a
// dodge, its open lane), only where a star keeps clear of every piece. A line never changes lane round a corner
// (the course keeps dodges away from corners), and no star sits on a corner's square or in the camera's swing.
function layStars(pieces, corners, from, to) {
  const out = [];
  const dodges = pieces.filter(isDodge).sort((a, b) => a.s - b.s);
  for (let s = Math.ceil(from / STAR_STEP) * STAR_STEP; s <= to; s += STAR_STEP) {
    let lane = 0;
    let switching = false;
    for (const d of dodges) {
      const at = d.s - STAR_LEAD;
      if (Math.abs(s - at) < 90) switching = true;
      if (s >= at) lane = openLaneOf(d, lane);
    }
    if (switching || corners.some((c) => s > c.s - 40 && s < c.s + 150)) continue;
    if (starClear(pieces, s, lane, STAR_H, false)) out.push({ s, lane, h: STAR_H });
  }
  return out;
}

function lastS(course) {
  const p = course.pieces[course.pieces.length - 1];
  const c = course.corners[course.corners.length - 1];
  return Math.max(p ? p.s : 0, c ? c.s : 0);
}

function starsIn(course, piece, corner, from, to) {
  const pieces = piece ? course.pieces.concat([piece]) : course.pieces;
  const corners = corner ? course.corners.concat([corner]) : course.corners;
  return layStars(pieces, corners, from + 1, to - 1).length;
}

// The first `need` stars after corner c, with piece p added, are all in the lane the turn kept him in.
function cornerLineKept(course, p, c, need) {
  const before = layStars(course.pieces, course.corners, c.s - 700, c.s - 1).slice(-1)[0];
  const after = layStars(course.pieces.concat([p]), course.corners, c.s + 1, c.s + 900).slice(0, need);
  return after.length === need && after.every((st) => !before || st.lane === before.lane);
}

// The first spot after the last thing where the stretch before a piece holds o.need stars (o.cornerNeed right after a corner), at least o.gap(s) of run
// after the last piece and 380 after a corner. A dodge right after a corner also leaves o.need stars in the lane
// the turn kept him in before its stars lead off to the open lane; with o.cornerLine (FOREVER, where obstacles come
// close) so does anything placed soon after a corner.
function placePiece(course, item, o) {
  const prevP = course.pieces[course.pieces.length - 1];
  const prevC = course.corners[course.corners.length - 1];
  const from = lastS(course);
  const afterCorner = prevC && prevC.s === from;
  let s = Math.max(o.first || 0, afterCorner ? from + (o.clearAfter ? o.clearAfter(from) : 380) : prevP ? from + o.gap(from) : 0);
  for (let n = 0; n < 600; n++, s += 10) {
    const p = Object.assign({}, item, { s });
    if (starsIn(course, p, null, from, s) < (afterCorner ? o.cornerNeed : o.need)) continue;
    if (isDodge(p) && afterCorner && starsIn(course, p, null, from, s - STAR_LEAD - 90) < o.cornerNeed) continue;
    if (o.cornerLine && prevC && !afterCorner && s - prevC.s < 900 + STAR_LEAD + 90 && !cornerLineKept(course, p, prevC, o.cornerNeed)) continue;
    course.pieces.push(p);
    return p;
  }
  throw new Error("no room for " + item.id);
}

// A corner: nothing within 300 before it, a dodge done before its swipe window opens (with o.windowAll, every dodge,
// not only the last piece), and o.cornerNeed stars before it.
function placeCorner(course, item, o) {
  const prevP = course.pieces[course.pieces.length - 1];
  const from = lastS(course);
  const tail = !prevP ? 0 : prevP.kind === "drop" ? 140 : prevP.kind === "block" ? 60 : 50;
  for (let s = Math.max(from + 350, item.min || 0), n = 0; n < 600; n++, s += 10) {
    const win = o.win(s);
    if (prevP && (prevP.s + tail > s - o.clearBefore(win) || (isDodge(prevP) && prevP.s + tail > s - win))) continue;
    if (o.windowAll && course.pieces.slice(-12).some((q) => isDodge(q) && q.s + (q.kind === "drop" ? 140 : 60) > s - win)) continue;
    const c = { id: item.id, s, dir: item.dir, win };
    if (starsIn(course, null, c, from, s) < o.cornerNeed) continue;
    course.corners.push(c);
    addSegment(course.segs, c);
    return c;
  }
  throw new Error("no room for " + item.id);
}

const COURSE_PLAN = [
  { id: "low0", kind: "low", lane: 0 },
  { id: "high1", kind: "high", lane: 0 },
  { id: "drop2", kind: "drop", lane: 1 },
  { id: "turn1", dir: -1, min: 2560 },
  { id: "duct3", kind: "duct", lane: 0 },
  { id: "crate4", kind: "crate", lane: 0 },
  { id: "swing5", kind: "swing", lane: 0 },
  { id: "turn2", dir: 1 },
  { id: "low6", kind: "low", lane: 0 },
  { id: "high7", kind: "high", lane: 0 },
  { id: "turn3", dir: -1 },
  { id: "gap8", kind: "gap", lane: 0 },
  { id: "block9", kind: "block", lane: 0, span: 2 },
  // Elliott, Dec 7 2026: about 15 to 20 seconds more course, the same feel, ending on a low pipe the hatch shows over.
  { id: "high10", kind: "high", lane: 0 },
  { id: "turn4", dir: 1 },
  { id: "low11", kind: "low", lane: 0 },
];
// Rocket boosts, each halfway along the stretch after a piece; lane null puts it in the stars' lane.
const BOOST_PLAN = [
  { id: "boostA", after: "high1", lane: -1 },
  { id: "boostB", after: "duct3", lane: null },
  { id: "boostC", after: "low6", lane: -1 },
];

function laneOfStarsAt(pieces, s) {
  let lane = 0;
  for (const d of pieces.filter(isDodge).sort((a, b) => a.s - b.s)) if (s >= d.s - STAR_LEAD) lane = openLaneOf(d, lane);
  return lane;
}

// 0 to 1, eased at both ends; clamped outside.
function smooth01(k) {
  const v = Math.max(0, Math.min(1, k));
  return v * v * (3 - 2 * v);
}

// The lane the stars right after corner c sit in. The blue bend is drawn in it, so the lane the line points to is
// where the stars are (Elliott, Dec 7 2026).
function cornerCueLane(pieces, c) {
  return laneOfStarsAt(pieces.filter((p) => p.s < c.s + 1 + STAR_LEAD), c.s + 1);
}

function buildCourse(plan = COURSE_PLAN, boosts = BOOST_PLAN) {
  const course = { pieces: [], corners: [], segs: buildSegments([]) };
  const o = { need: 2, cornerNeed: 3, gap: () => Math.round(SPEED_FAST * 1.6), win: () => TURN_WINDOW, clearBefore: () => 300 };
  for (const item of plan) {
    if (item.dir) placeCorner(course, item, o);
    else placePiece(course, item, o);
  }
  const things = course.pieces.map((p) => p.s).concat(course.corners.map((c) => c.s)).sort((a, b) => a - b);
  const length = lastS(course) + 520;
  for (const b of boosts) {
    const after = course.pieces.find((p) => p.id === b.after);
    const next = things.find((s) => s > after.s);
    const s = Math.round((after.s + next) / 2);
    course.pieces.push({ id: b.id, kind: "boost", s, lane: b.lane == null ? laneOfStarsAt(course.pieces, s) : b.lane });
  }
  course.pieces.sort((a, b) => a.s - b.s);
  const stars = layStars(course.pieces, course.corners, 100, length - 120);
  // Two big stars: the first one after the first jump, and the last one before the hatch.
  const firstJump = course.pieces.find((p) => p.kind === "low");
  const fits = (st) => bigStarFits(course.pieces, course.corners, st, SPEED_FAST * 1.2);
  const first = stars.find((st) => st.s > firstJump.s && fits(st));
  const last = stars.slice().reverse().find((st) => st !== first && fits(st));
  for (const pick of [first, last]) if (pick) makeBig(pick);
  return { pieces: course.pieces, corners: course.corners, segs: course.segs, stars, length };
}

// FOREVER gets harder with no top (Brian, Dec 6 2026: "speed it up over time to make it harder, so that there's a
// limit to a high score eventually"). The first stretch is the course's own gentle start, about 27 seconds; from
// FOREVER_RAMP on the speed climbs FOREVER_GROW per step of run, so it grows by about that fraction every second,
// and the run between obstacles shrinks in seconds, until some pairs come too close for anyone to clear.
const FOREVER_RAMP = 5000;
const FOREVER_GROW = 0.0085;
function foreverSpeed(s) {
  if (s < SLOW_UNTIL) return SPEED_SLOW;
  if (s < FOREVER_RAMP) return SPEED_SLOW + (SPEED_FAST - SPEED_SLOW) * Math.min(1, (s - SLOW_UNTIL) / 480);
  return SPEED_FAST + (s - FOREVER_RAMP) * FOREVER_GROW;
}
// About how many seconds into a FOREVER run he reaches s, running clean.
function foreverSecondsAt(s) {
  const slow = Math.min(s, SLOW_UNTIL) / SPEED_SLOW;
  if (s <= SLOW_UNTIL) return slow;
  const ramp = (Math.min(s, SLOW_UNTIL + 480) - SLOW_UNTIL) / ((SPEED_SLOW + SPEED_FAST) / 2);
  const flat = Math.max(0, Math.min(s, FOREVER_RAMP) - SLOW_UNTIL - 480) / SPEED_FAST;
  const climb = s > FOREVER_RAMP ? Math.log(foreverSpeed(s) / SPEED_FAST) / FOREVER_GROW : 0;
  return slow + ramp + flat + climb;
}
// Seconds of run between obstacles at t seconds in: 2 through the gentle start, then shrinking to the least a
// player needs (FOREVER_FAIR) by about a minute.
function foreverGapSeconds(t) {
  if (t < 27) return 2;
  return Math.max(0.1, 2 * Math.exp(-(t - 27) / 20));
}

// The least run, in seconds, a player needs between two obstacles: a second jump waits for the first to land, a
// duck after a jump needs the quick fall, a lane change needs the slide. Kept for 100 seconds, then let go bit by
// bit until four minutes in, when pairs come that nobody can clear.
const FOREVER_HOW = { low: "jump", crate: "jump", gap: "jump", high: "duck", duct: "duck", swing: "duck", drop: "lane", block: "lane" };
const FOREVER_FAIR = {
  jump: { jump: 0.8, duck: 0.5, lane: 0.55 },
  duck: { jump: 0.4, duck: 0.15, lane: 0.35 },
  lane: { jump: 0.35, duck: 0.3, lane: 0.4 },
};
function foreverFairSeconds(prevKind, kind, t) {
  const need = prevKind ? FOREVER_FAIR[FOREVER_HOW[prevKind]][FOREVER_HOW[kind]] : 0;
  return need * Math.max(0.25, Math.min(1, 1 - (t - 100) / 140 * 0.75));
}

const GAP_MOST = 8;
const FOREVER_KINDS = ["low", "high", "crate", "duct", "drop", "swing", "low", "block", "high", "gap"];

function foreverCourse(seed) {
  return { pieces: [], corners: [], segs: buildSegments([]), stars: [], length: Infinity, seed, made: 0, sinceCorner: 0, sinceGap: 0, starTo: 100, seen: {}, bigNext: 3000, boostNext: FOREVER_BOOST.first, boosts: 0, boostReach: 0 };
}

// Three runs of the course's own pieces that FOREVER mixes in once the gentle start is over (Brian, Dec 7 2026),
// each from the second it unlocks at. Their spacing is in seconds of run, so each is as clearable at any speed as
// at the speed it first comes:
//   rapid: a low pipe, a bar, a low pipe, a bar, as close as a jump and a duck can follow each other, with a little
//     to spare;
//   slide: one long run of ducts he slides the whole way under (once he is down, he stays down to its end);
//   hop: rows of crates he jumps up onto, one row after another; a jump from one row lands on the next.
const FOREVER_PATTERNS = [
  { id: "rapid", from: 30 },
  { id: "slide", from: 42 },
  { id: "hop", from: 54 },
];
const RAPID_GAP = { jump: 0.62, duck: 0.52 };
const SLIDE_SECONDS = 1.3;
const HOP_ROWS = 3;
const HOP_ROW_SECONDS = 0.5;
const HOP_GAP_SECONDS = 0.3;
const ROW_STEP = 26;
const STEP_TOP = PIPE_TOP + 4;

function foreverPatternFor(course, t) {
  const open = FOREVER_PATTERNS.filter((q) => t >= q.from);
  const fresh = open.find((q) => !course.seen[q.id]);
  if (fresh) return fresh.id;
  if (!open.length || foreverRand(course) > Math.min(0.3, 0.12 + (t - 30) / 200)) return null;
  return open[Math.floor(foreverRand(course) * open.length)].id;
}

// The pattern's first piece goes where a piece would; the rest follow at the pattern's own spacing.
function placeForeverPattern(course, id, k, o) {
  const v = (s) => foreverSpeed(s);
  const tag = "f" + k;
  const add = (kind, s, extra) => {
    const p = Object.assign({ id: tag + "-" + course.pieces.filter((q) => q.group === tag).length, kind, lane: 0, s: Math.round(s), group: tag }, extra);
    course.pieces.push(p);
    return p;
  };
  if (id === "rapid") {
    o.kind = "low";
    const first = placePiece(course, { id: tag + "-0", kind: "low", lane: 0, group: tag }, o);
    let s = first.s;
    for (const kind of ["high", "low", "high"]) {
      s += v(s) * (kind === "high" ? RAPID_GAP.jump : RAPID_GAP.duck);
      add(kind, s);
    }
  } else if (id === "slide") {
    o.kind = "duct";
    const first = placePiece(course, { id: tag + "-0", kind: "duct", lane: 0, group: tag, slide: true }, o);
    const n = Math.max(4, Math.round((SLIDE_SECONDS * v(first.s)) / ROW_STEP));
    for (let i = 1; i < n; i++) add("duct", first.s + i * ROW_STEP, { slide: true });
  } else {
    o.kind = "crate";
    const first = placePiece(course, { id: tag + "-0", kind: "crate", lane: 0, group: tag, hop: true }, o);
    let s = first.s;
    const per = Math.max(2, Math.round((HOP_ROW_SECONDS * v(s)) / ROW_STEP));
    for (let row = 0; row < HOP_ROWS; row++) {
      if (row) s += (per - 1) * ROW_STEP + HOP_GAP_SECONDS * v(s);
      for (let i = row ? 0 : 1; i < per; i++) add("crate", s + i * ROW_STEP, { hop: true, row });
    }
  }
  course.seen[id] = true;
}

// Now and then a rocket boost in FOREVER too, halfway along a plain stretch (at least `room` seconds) between two
// single obstacles with no corner in it, in the stars' lane there. It goes in before the newest piece, so the
// course's last piece (what the next gap is worked out from) stays an obstacle. Obstacles placed where a boost can
// still be running are spaced for boost speed, so two met boosted are as fair as two met at normal speed.
const FOREVER_BOOST = Object.freeze({ first: 3200, every: 24, room: 1.3, least: 1.5 });
// The boost takes him into its own lane, which can be two lane moves from the way past the next block or drop.
const BOOST_LANES = 0.3;
function addForeverBoost(course, prev, p) {
  if (!prev || prev.group || p.group || prev.s >= p.s || p.s < course.boostNext) return;
  const v = foreverSpeed(prev.s);
  if (p.s - prev.s < v * FOREVER_BOOST.room) return;
  if (course.corners.some((c) => c.s > prev.s - 200 && c.s < p.s + 60)) return;
  const s = Math.round((prev.s + p.s) / 2);
  course.pieces.splice(course.pieces.length - 1, 0, { id: "fboost" + course.boosts, kind: "boost", s, lane: laneOfStarsAt(course.pieces, s) });
  course.boosts += 1;
  course.boostNext = s + v * FOREVER_BOOST.every;
  course.boostReach = s + v * 1.1 * BOOST.mult * BOOST.most;
}

// A corner or pattern placed after a boost can leave it only a moment to run, so a boost that would get under
// FOREVER_BOOST.least seconds goes again (it is still past what he can see).
function dropShortBoost(course, stopAt) {
  for (let i = course.pieces.length - 1; i >= 0 && course.pieces[i].s > stopAt - 3000; i--) {
    const b = course.pieces[i];
    if (b.kind !== "boost" || b.s >= stopAt) continue;
    if (stopAt - b.s < foreverSpeed(b.s) * BOOST.mult * FOREVER_BOOST.least) {
      course.pieces.splice(i, 1);
      course.boostNext = b.s;
      course.boostReach = 0;
    }
  }
}

function foreverRand(course) {
  course.seed = (course.seed * 16807) % 2147483647;
  return (course.seed - 1) / 2147483646;
}

// FOREVER builds ahead of him with the course's own rules: obstacles come closer in seconds as it goes (fewer stars
// between them, then none, and some pairs close together), and a corner every few obstacles, more often as it goes.
// The 1.7 second swipe window stays 1.7 seconds.
function growForever(course, upTo) {
  while (lastS(course) < upTo) {
    const k = course.made;
    const tNow = foreverSecondsAt(lastS(course));
    const o = {
      need: tNow < 40 ? 2 : tNow < 90 ? 1 : 0,
      cornerNeed: 3,
      cornerLine: true,
      windowAll: true,
      first: 600,
      gap: (s) => {
        const sec = foreverSecondsAt(s);
        const last = course.pieces[course.pieces.length - 1];
        const boosted = s < course.boostReach;
        const fair = (foreverFairSeconds(last && last.kind, o.kind, sec) + (boosted && FOREVER_HOW[o.kind] === "lane" ? BOOST_LANES : 0)) * (boosted ? BOOST.mult : 1);
        return Math.round(foreverSpeed(s) * Math.max(fair, foreverGapSeconds(sec) * (0.7 + 0.6 * foreverRand(course))));
      },
      win: (s) => Math.round(1.7 * Math.max(SPEED_FAST, foreverSpeed(s))),
      // No dodge in the window (a swipe there turns), and nothing else in the 0.6 seconds before the camera swings.
      clearBefore: (win) => Math.max(300, Math.round(win * 0.35)),
      clearAfter: (s) => Math.max(380, Math.round(foreverSpeed(s) * 0.6)),
    };
    if (course.pieces.length && course.sinceCorner >= Math.max(2, 4 - Math.floor(k / 10) - (tNow > 120 ? 1 : 0))) {
      placeCorner(course, { id: "fturn" + course.corners.length, dir: foreverRand(course) < 0.5 ? -1 : 1 }, o);
      const c = course.corners[course.corners.length - 1];
      dropShortBoost(course, c.s - Math.max(BOOST_CLEAR, c.win + 60));
      course.sinceCorner = 0;
    } else {
      const pattern = foreverPatternFor(course, tNow);
      if (pattern) {
        placeForeverPattern(course, pattern, k, o);
        let first = course.pieces.length - 1;
        while (first > 0 && course.pieces[first - 1].group === "f" + k) first--;
        dropShortBoost(course, course.pieces[first].s - BOOST.clearGroup);
        course.sinceGap += 1;
      }
      else {
        let kind = FOREVER_KINDS[Math.floor(foreverRand(course) * FOREVER_KINDS.length)];
        // A gap at least every GAP_MOST obstacles, so the third gap (Otis's room) comes in every run.
        if (course.sinceGap >= GAP_MOST - 1) kind = "gap";
        course.sinceGap = kind === "gap" ? 0 : course.sinceGap + 1;
        o.kind = kind;
        const item = { id: "f" + k, kind, lane: 0 };
        if (kind === "drop") item.lane = foreverRand(course) < 0.5 ? -1 : 1;
        if (kind === "block") Object.assign(item, { lane: foreverRand(course) < 0.5 ? -1 : 0, span: 2 });
        const prev = course.pieces[course.pieces.length - 1];
        addForeverBoost(course, prev, placePiece(course, item, o));
      }
      course.made += 1;
      course.sinceCorner += 1;
    }
    // Stars are settled two things back, where nothing still to come can crowd them.
    const marks = course.pieces.filter((p) => p.kind !== "boost").map((p) => p.s).concat(course.corners.map((c) => c.s)).sort((a, b) => a - b);
    const settle = marks.length > 2 ? marks[marks.length - 3] : 0;
    if (settle > course.starTo) {
      for (const st of layStars(course.pieces, course.corners, course.starTo + 1, settle)) {
        if (st.s >= course.bigNext && bigStarFits(course.pieces, course.corners, st, foreverSpeed(st.s))) {
          makeBig(st);
          course.bigNext = st.s + BIG_EVERY;
        }
        course.stars.push(st);
      }
      course.starTo = settle;
    }
  }
}

const COURSE = buildCourse();
const PIECES = Object.freeze(COURSE.pieces.map((p) => Object.freeze(p)));
const CORNERS = Object.freeze(COURSE.corners.map((c) => Object.freeze(c)));
const SEGS = Object.freeze(COURSE.segs);
const STARS = Object.freeze(COURSE.stars.map((st) => Object.freeze(st)));
const LENGTH = COURSE.length;
const HATCH_S = LENGTH + 160;

const TEACH_JUMP = "low0";
const TEACH_DUCK = "high1";

function starBank(stars) {
  let n = 0;
  for (const s of stars) n += s.n || 1;
  return n;
}

function feelClock(t) {
  const s = Math.max(0, Math.round(t));
  return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
}

// FOREVER's score (Brian, Dec 7 2026): the seconds he lasted plus a second for every 4 stars (a big star is 5).
// Whole seconds, so the card's three numbers add up as shown.
const STARS_PER_SECOND = 4;
// Otis's part (spacesuit-otis.js otisBonus) goes on top: a flat bonus for heading home with him, or the seconds run
// together counted again.
function foreverScore(seconds, stars, otis) {
  const run = Math.max(0, Math.round(seconds));
  const bonus = Math.floor(Math.max(0, stars) / STARS_PER_SECOND);
  const dog = otisBonus(otis);
  return { run, bonus, otis: dog, total: run + bonus + dog };
}
// The card's tally, in seconds after it comes up: the run time, the stars counting into it, then the total.
const TALLY = Object.freeze({ count: 0.6, perStar: 0.05, countMax: 1.8, total: 0.4 });
function tallyAt(t, stars, withOtis) {
  const len = Math.min(TALLY.countMax, stars * TALLY.perStar);
  const u = len > 0 ? Math.max(0, Math.min(1, (t - TALLY.count) / len)) : t >= TALLY.count ? 1 : 0;
  const counted = Math.round(stars * u);
  const dogAt = TALLY.count + len + TALLY.total;
  return { counted, started: t >= TALLY.count, otisShown: !!withOtis && t >= dogAt, showTotal: t >= dogAt + (withOtis ? TALLY.total : 0) };
}

function readStore(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null || raw === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch (e) {
    return null;
  }
}

function writeStore(key, value) {
  try { localStorage.setItem(key, String(value)); } catch (e) { /* private mode */ }
}

export const FEEL_COURSE = Object.freeze({ PIECES, STARS, CORNERS, PIPE_TOP, HALF, TURN_WINDOW, SPEED_FAST, LENGTH, HATCH_S, STAR_STEP, STAR_LEAD, starBank, cornerCueLane, BIG_H, JUMP_H, bigStarFits });
export const FEEL_FOREVER = Object.freeze({ foreverCourse, growForever, foreverSpeed, foreverSecondsAt, foreverFairSeconds, SEE, FOREVER_PATTERNS, STEP_TOP, BIG_H, bigStarFits, foreverScore, tallyAt, STARS_PER_SECOND, GAP_MOST });
// The window Bob washes is the party hall's big window from outside: in the locked hall picture it is 625 by 163
// (x 37 to 662, y 75 to 238) with its far end rounded, so here it keeps that shape and 625:163, in the rig's units.
// Through it the party goes on: the locked hall in its 960 by 640 game space with the party's lights and the
// approved guests at their CAST spots, and this crop of it (game x, y, w, h: the dance floor in front of the window).
export const HALL_VIEW = Object.freeze({ crop: Object.freeze([540, 302, 364, 95]) });
const HALL_WINDOW = Object.freeze({ x: -12, y: -17.5 - Math.round((170 * 163) / 625 * 10) / 10, w: 170, h: Math.round((170 * 163) / 625 * 10) / 10, round: 5.5 });
const DAVIT_PLATE = Object.freeze({ x: 1, y: HALL_WINDOW.y - 20, w: 22, h: 12 });
// Everything the rig draws, in its own units (x is mirrored on screen: its smallest x is its right edge there).
const RIG_BOX = Object.freeze({ x0: -19, x1: HALL_WINDOW.x + HALL_WINDOW.w + 6, y0: DAVIT_PLATE.y - 14, y1: Math.max(HALL_WINDOW.y + HALL_WINDOW.h + 9.5, -1) });
const BOB_PX = 30;
export const FEEL_HERO = Object.freeze({ HERO_K, HEAD_Y, SLIDE_HEAD_Y, HELMET_R, HEAD_R, HAT_W, HAT_UP, BEAM_BOTTOM });

export function startSpacesuitFeel(canvas, options) {
  "use strict";
  const opts = options || {};
  const onEnd = opts.onEnd || function () {};
  const onTick = opts.onTick || null;
  const drive = opts.drive || null;
  const speedMul = opts.speed > 0 ? opts.speed : 1;
  const ctx = canvas.getContext("2d");
  const REGULAR = { pieces: PIECES, corners: CORNERS, segs: SEGS, stars: STARS, length: LENGTH };
  let C = REGULAR;
  let forever = false;
  let hasCleared = readStore(CLEARED) != null;
  const segAt = (s) => segIndexIn(C.corners, s);
  canvas.style.touchAction = "none";

  let V = { w: 960, h: 640, ground: 520, phone: false };
  let running = true;
  let raf = 0;
  let last = 0;
  let bank = 0;
  let phase = "play";
  let card = "";
  let reported = false;
  let cardTime = 0;
  let progress = 0;
  let playTime = 0;
  let finishTime = 0;
  let lane = 0;
  let laneX = 0;
  let octoX = 0;
  let jumpT = 0;
  // Standing on a row of crates in a FOREVER hop chain: the height he stands at, and the height a jump left from.
  let perch = 0;
  // The pipe or crate he is standing on (not a hop row), how fast he is falling, and his height a frame ago.
  let onTop = null;
  let fallV = 0;
  let lastH = 0;
  // The head-on hit he is recovering from: when, and the piece (null for a missed corner, which has no knock back).
  let bumpAt = -10;
  let bumpPiece = null;
  let bumpRecovered = true;
  let jumpBase = 0;
  let jumpQueued = false;
  let pointerDuck = false;
  let slideT = 0;
  let stride = 0;
  let shownStars = 0;
  let chase = 160;
  let chaseGoal = 150;
  // How far a trip on an obstacle has knocked the octopus back, on top of chase (Brian, Dec 7: it has to really
  // lose ground, and take a few seconds to make it up).
  let knock = 0;
  let knockAt = -10;
  let knocks = 0;
  const octoPassed = new Set();
  let octoSalt = 0;
  const octoFirst = new Map();
  const octoDraw = { lift: 0, wide: 1, side: 0, land: 0, miss: false };
  let lastHit = -10;
  let hitCount = 0;
  // Otis (spacesuit-otis.js), FOREVER only: "" until the third gap, then "room", "chase", "catch", and after it
  // "home" or "together"; "gone" if he got away.
  let otis = "";
  let otisGap = null;
  let roomT = 0;
  // JUMPs pressed in Otis's room so far (OTIS_ROOM.waits: onto the octopus, onto Otis, out of the hole).
  let roomTaps = 0;
  // The size the Otis bubble's words were last drawn at (for the tests).
  let otisLineSize = 0;
  const lineFit = { w: -1, phone: false, font: "", tw: 0 };
  // Always running, for the JUMP button's pulse while the run's own clock is stopped.
  let pulseT = 0;
  let catchT = 0;
  let otisT = 0;
  let otisLead = 0;
  let leashA = 0;
  const LEASH_FADE = 0.22;
  let otisX = 0;
  let otisSide = 1;
  let sniffAt = 0;
  let lineT = 9;
  let together = 0;
  let barkReady = 0;
  let barkId = "";
  let barkT = 9;
  let treatsGot = 0;
  let treatNext = 0;
  let treatTurn = 0;
  const treats = [];
  // Pieces taken off the course: the few right where he lands after the room, and the one Otis barks away.
  const gone = new Set();
  let endingT = 0;
  let shake = 0;
  let boostAge = -1;
  let boostOutAt = -1;
  let boostStop = Infinity;
  let dragT = 0;
  let duckVis = 0;
  let landT = 0;
  let grabT = 0;
  let usingDrive = false;
  let driveDuck = false;
  let turned = 0;
  let turnQueued = -1;
  let swingT = 0;
  let swingDir = 0;
  // Corner timing cues: the camera leans toward a bend while its window is open, and snaps further on a good swipe.
  let leanNow = 0;
  let swingLean = 0;
  let cue = "";
  let cueT = 9;
  let ringT = 0;
  let lateCorner = null;
  let segLock = -1;
  let octoClear = true;
  let washerOnDome = true;
  let windowView = "";
  let hallGuests = 0;
  // Run Amok, the octopus chase's track (music-picks.js "parkour"), at the game's music level and its loudness match.
  // Browsers only let sound start from a tap or key, so it waits for the player's first one.
  const musicSpan = spanFor("parkour");
  const musicLevel = MIX.music * matchFor("parkour");
  let music = null;
  let musicFade = 0;
  let musicArmed = false;
  // Pictures are asked for cross-origin on the web so a canvas they are drawn on can still be read back (the opening
  // measures the octopus) when the host forwards them to another site, as raw.githack.com does.
  const crossOrigin = typeof location !== "undefined" && /^https?:$/.test(location.protocol) ? "anonymous" : "";
  // The hall with the snack bar's cabinet door (v4): the opening's surprise door is that door.
  const hallView = Object.assign(new Image(), { crossOrigin, src: INTRO_HALL_PICTURE });
  hallView.onerror = () => {
    hallView.onerror = null;
    if (hallView.crossOrigin) {
      hallView.removeAttribute("crossorigin");
      hallView.src = INTRO_HALL_PICTURE;
    }
  };
  const guestArt = createGuestArt({ crossOrigin });
  // The outfit he chose for the party in the game, read once (never written here).
  const partyOutfit = (opts.outfit && wholeOutfit(opts.outfit)) || readPartyOutfit();
  // Its lunges come at uneven times and strengths, from a seed that starts the same on the first run (so a recording can be replayed) and changes on each retry.
  let lungeSeed = 1;
  let lungeRun = 0;
  let lungeAt = 3;
  let lungeLen = 0.85;
  let lungeAmp = 1;
  let lungeNext = 3;
  const lungeLog = [];
  let wasJ = false;
  let wasL = false;
  let wasR = false;
  let bestTime = null;
  let bestStars = null;
  const got = new Set();
  const cleared = new Set();
  // Pipes and crates he is already over or past, still live for landing on, but no longer the next thing to act on.
  const passing = new Set();
  const flies = [];
  const hits = [];
  const wobble = {};
  const keys = {};
  let swipe = null;
  let audioCtx = null;

  function syncView() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(320, r.width || 960);
    // A phone turned sideways is 300 to 430 tall: draw at its own height, not squashed into it.
    const h = Math.max(260, r.height || 640);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.max(1, Math.round(w * dpr));
    const bh = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const phone = h > w * 1.05;
    const controls = (phone ? 96 : 104) + 28;
    V = { w, h, ground: h - controls, phone };
    return V;
  }

  function layout() {
    const v = V;
    let btn = v.phone ? 96 : 104;
    const margin = 16;
    if (margin * 2 + btn * 2 + 24 > v.w) btn = Math.max(44, Math.floor((v.w - margin * 2 - 24) / 2));
    const y = v.h - margin - btn;
    const cw = Math.min(v.w - 28, 520);
    // Tall enough for the card's rows above its buttons, also on a phone held sideways.
    const ch = Math.min(v.h - 40, Math.max(v.h * 0.52, 300), 400);
    const panelY = Math.max(24, (v.h - ch) / 2 - 16);
    const gapB = 12;
    const bw = Math.max(44, Math.floor((cw - 36 - gapB) / 2));
    const by = panelY + ch - 72;
    const bx = (v.w - cw) / 2 + 18;
    // Once the course has been won on this device, the win card has FOREVER between RUN AGAIN and BACK TO PARTY.
    const offer = card === "win" && hasCleared;
    const bw3 = Math.max(44, Math.floor((cw - 24 - gapB * 2) / 3));
    const bx3 = (v.w - cw) / 2 + 12;
    return {
      duck: { x: margin, y, w: btn, h: btn },
      jump: { x: v.w - margin - btn, y, w: btn, h: btn },
      give: card === "lose" || card === "forever"
        ? { x: bx + bw + gapB, y: by, w: bw, h: 56 }
        : { x: margin, y: 8, w: 118, h: 48 },
      again: offer ? { x: bx3, y: by, w: bw3, h: 56 } : { x: bx, y: by, w: bw, h: 56 },
      forever: offer ? { x: bx3 + bw3 + gapB, y: by, w: bw3, h: 56 } : { x: -1000, y: -1000, w: 0, h: 0 },
      home: card === "otis" ? otisChoice(v, cw, ch, panelY, 0) : { x: -1000, y: -1000, w: 0, h: 0 },
      keep: card === "otis" ? otisChoice(v, cw, ch, panelY, 1) : { x: -1000, y: -1000, w: 0, h: 0 },
      next: offer ? { x: bx3 + (bw3 + gapB) * 2, y: by, w: bw3, h: 56 } : { x: bx + bw + gapB, y: by, w: bw, h: 56 },
      panelY,
      panelH: ch,
    };
  }

  // Otis's two choices, big for a thumb: on a phone held upright, one above the other across the card; otherwise
  // side by side. i 0 is Head home, 1 Keep running.
  function otisChoice(v, cw, ch, panelY, i) {
    const h = v.phone ? 76 : 88;
    const x0 = (v.w - cw) / 2 + 16;
    const bottom = panelY + ch - 16;
    if (v.phone) return { x: x0, y: bottom - h - (1 - i) * (h + 14), w: cw - 32, h };
    const w = Math.floor((cw - 32 - 14) / 2);
    return { x: x0 + i * (w + 14), y: bottom - h, w, h };
  }

  function hitRect(p, b) {
    return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  }

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    const src = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0] : e;
    return {
      x: ((src.clientX - r.left) / Math.max(1, r.width)) * V.w,
      y: ((src.clientY - r.top) / Math.max(1, r.height)) * V.h,
    };
  }

  function cam() {
    const horizon = V.h * 0.3;
    const sNear = Math.min(V.w * 0.96, V.h * 0.6) / (HALF * 2);
    const focal = PLAYER_Z * sNear;
    const feetY = V.h * 0.78;
    return { horizon, focal, camH: (feetY - horizon) / sNear, sNear, feetY };
  }

  function worldOf(s, x, i) {
    const g = C.segs[i == null ? segAt(s) : i];
    const d = s - g.from;
    return { x: g.ox + g.hx * d + g.rx * x, z: g.oz + g.hz * d + g.rz * x };
  }

  function camYaw() {
    const a = C.segs[Math.min(turned, C.segs.length - 1)].a;
    if (swingT <= 0) return a + leanNow;
    const u = 1 - swingT / SWING;
    const e = u * u * (3 - 2 * u);
    return a - swingDir * (Math.PI / 2 - swingDir * swingLean) * (1 - e);
  }

  function view() {
    const yaw = camYaw();
    const hx = Math.sin(yaw);
    const hz = Math.cos(yaw);
    const p = worldOf(progress, 0, Math.min(turned, C.segs.length - 1));
    return { px: p.x - hx * PLAYER_Z, pz: p.z - hz * PLAYER_Z, hx, hz, rx: hz, rz: -hx, yaw };
  }

  // Camera space: cx to the right, cz ahead. Nothing is placed nearer than NEAR; quad() clips at it.
  function projCam(cx, y, cz) {
    const c = cam();
    const s = c.focal / Math.max(NEAR, cz);
    return { x: V.w * 0.5 + cx * s - laneX * 8, y: c.horizon + (c.camH - y) * s, s, cx, cy: y, cz };
  }

  function projWorld(wp, y, v) {
    const vv = v || view();
    const dx = wp.x - vv.px;
    const dz = wp.z - vv.pz;
    return projCam(dx * vv.rx + dz * vv.rz, y, dx * vv.hx + dz * vv.hz);
  }

  // Track space: localX across the walkway, z = PLAYER_Z + how far ahead along the track.
  function project(localX, y, z) {
    return projWorld(worldOf(progress + z - PLAYER_Z, localX, segLock >= 0 ? segLock : null), y);
  }

  function projectOn(i, localX, y, z) {
    return projWorld(worldOf(progress + z - PLAYER_Z, localX, i), y);
  }

  function runSpeed() {
    let v = SPEED_SLOW;
    if (forever) v = foreverSpeed(progress);
    else if (progress >= SLOW_UNTIL) {
      const u = Math.min(1, (progress - SLOW_UNTIL) / 480);
      v = SPEED_SLOW + (SPEED_FAST - SPEED_SLOW) * u;
    }
    v *= 1 + (BOOST.mult - 1) * boostLevel();
    if (dragT > 0) v *= 0.82;
    return v;
  }

  // While Otis is in the run a boost would tear Squatch away from him, so the arrows are not there to take.
  function boostable() {
    return !otis || otis === "gone";
  }

  // 0 to 1: how much of the boost's extra speed he has now.
  function boostLevel() {
    if (boostAge < 0) return 0;
    const inn = smooth01(boostAge / BOOST.rampIn);
    return boostOutAt < 0 ? inn : inn * (1 - smooth01((boostAge - boostOutAt) / BOOST.easeOut));
  }

  function tickBoost(dt) {
    if (boostAge < 0) return;
    boostAge += dt;
    if (boostOutAt < 0) {
      // Steps it still covers while it eases out from here (the smooth ease loses half its extra on the way).
      const base = runSpeed() / (1 + (BOOST.mult - 1) * boostLevel());
      const outSteps = base * BOOST.easeOut * (1 + (BOOST.mult - 1) * boostLevel() * 0.5);
      if (boostAge >= BOOST.most - BOOST.easeOut || progress + outSteps >= boostStop) boostOutAt = boostAge;
    } else if (boostAge - boostOutAt >= BOOST.easeOut) boostAge = -1;
  }

  // Two things met while boosted must still be as far apart in seconds as FOREVER's fair table asks, so the boost
  // is over before the first of any pair it would squeeze too close.
  function startBoost() {
    if (boostAge >= 0 && boostOutAt < 0) {
      boostAge = Math.min(boostAge, BOOST.rampIn);
      return;
    }
    boostAge = 0;
    boostOutAt = -1;
    if (forever) growForever(C, progress + runSpeedAt(progress) * BOOST.mult * BOOST.most * 1.1 + BOOST_CLEAR + 400);
    const c = C.corners[turned];
    boostStop = c ? c.s - Math.max(BOOST_CLEAR, c.win + 60) : Infinity;
    const fast = runSpeedAt(progress) * BOOST.mult;
    let last = null;
    for (const q of C.pieces) {
      if (q.s <= progress) continue;
      if (q.s - BOOST.clearGroup >= boostStop) break;
      if (q.group) {
        boostStop = q.s - BOOST.clearGroup;
        break;
      }
      if (!FOREVER_HOW[q.kind]) continue;
      if (last && (q.s - last.s) / fast < foreverFairSeconds(last.kind, q.kind, forever ? foreverSecondsAt(q.s) : 0) - 0.02) {
        boostStop = Math.min(boostStop, last.s - 20);
        break;
      }
      last = q;
    }
  }

  function jumpH() {
    if (jumpT <= 0) return perch;
    const u = 1 - jumpT / JUMP_T;
    return 4 * JUMP_H * u * (1 - u) + jumpBase * (1 - u);
  }

  // The crate row of a hop chain under him, and whether he is under a long slide.
  function rowUnder() {
    for (const p of C.pieces) if (p.hop && Math.abs(p.s - progress) <= 16) return p;
    return null;
  }
  function underSlide() {
    for (const p of C.pieces) if (p.slide && p.s - progress <= 20 && p.s - progress >= -20) return true;
    return false;
  }

  function duckingNow() {
    if (usingDrive) return driveDuck || slideT > 0;
    if (pointerDuck || keys.ArrowDown || keys.KeyS) return true;
    return slideT > 0;
  }

  function blip() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = "sine";
      o.frequency.value = 720;
      const now = audioCtx.currentTime;
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      o.stop(now + 0.1);
    } catch (e) { /* the star still flies */ }
  }

  function inGapAt(s) {
    return C.pieces.some((p) => p.kind === "gap" && s > p.s - 14 && s < p.s + 36);
  }

  function dropAt(s) {
    return C.pieces.find((p) => p.kind === "drop" && s > p.s - 20 && s < p.s + 42) || null;
  }

  // The octopus meets every jump and duck thing, and a side block in the lane it is in (it clears most and mistimes
  // about one in four, and a mistime is a knock-back); it floats over a gap.
  function octoTrips(p) {
    if (phase !== "play" || p.kind === "boost" || p.kind === "gap" || p.kind === "drop") return false;
    if (p.kind === "block") return octoInBlock(p);
    return true;
  }

  // A side block covers `span` lanes from its lane; the octopus is in the way if its lane is any of them.
  function octoInBlock(p) {
    return octoX > p.lane - 0.6 && octoX < p.lane + (p.span || 1) - 1 + 0.6;
  }

  // How deep on the walkway the octopus is drawn, so the pieces that pass below him pass it too: the depth at which the
  // deck's line on the screen is the one its feet stand on.
  function octoZ() {
    const m = layout();
    const sq = heroScale();
    const gap = m.jump.x - (m.duck.x + m.duck.w);
    const sc = Math.min(sq * 0.66, Math.max(1, gap) / 124);
    const target = Math.min(V.h - 16 * sc, heroAt(0).y + 8 + 132 * sc);
    let lo = 30;
    let hi = PLAYER_Z;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      if (projCam(0, 0, mid).y > target) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  function octoRoll(key) {
    let h = (2166136261 ^ octoSalt) | 0;
    const str = String(key);
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }

  // The first piece of a pattern is the one the octopus can run into; the rest of it it clears.
  function octoFirstOf(p) {
    if (!p.group) return true;
    if (!octoFirst.has(p.group)) octoFirst.set(p.group, (C.pieces.find((q) => q.group === p.group) || p).id);
    return octoFirst.get(p.group) === p.id;
  }

  function octoMisses(p) {
    if (p.kind === "boost" || p.kind === "gap" || p.kind === "drop") return false;
    const key = p.group || p.id;
    if (hits.includes(key) || !octoFirstOf(p)) return false;
    const chance = opts.octoMiss != null ? opts.octoMiss : OCTO_MISS;
    return octoRoll(key) < chance;
  }

  // What the octopus is doing about the pieces passing it this frame: how high it is (0 to 1, a half sine over the arc),
  // how flat (0 to 1), how far it slid round a block (-1 to 1), and how much it is squashed landing.
  function octoMove() {
    const out = { hop: 0, flat: 0, side: 0, land: 0 };
    if (phase !== "play" || caught()) return out;
    const zO = octoZ();
    for (const p of C.pieces) {
      const arc = OCTO_ARC[p.kind];
      if (!arc || gone.has(p.id)) continue;
      const d = PLAYER_Z + (p.s - progress) - zO;
      if (d > arc || d < -arc - OCTO_LAND) continue;
      const miss = octoMisses(p);
      const u = 0.5 - d / (2 * arc);
      if (p.kind === "low" || p.kind === "crate") {
        if (d >= -arc) {
          // Mistimed, it hops too early and is down again before the thing reaches it.
          const h = miss ? (u < 0.4 ? 0.3 * Math.sin((u / 0.4) * Math.PI) : 0) : Math.sin(u * Math.PI);
          out.hop = Math.max(out.hop, h);
        } else if (!miss) out.land = Math.max(out.land, 1 - (-d - arc) / OCTO_LAND);
      } else if (p.kind === "block") {
        // In the block's lane it slides over; in the lane beside it, it squeezes past, tucked a little away from it.
        const near = octoX > p.lane - 1.2 && octoX < p.lane + (p.span || 1) - 1 + 1.2;
        if (miss || !near || d < -arc) continue;
        const dir = p.lane > -1 ? -1 : 1;
        const w = Math.sin(u * Math.PI) * (octoInBlock(p) ? 1 : 0.6);
        if (w > Math.abs(out.side)) out.side = dir * w;
      } else if (!miss && d >= -arc) out.flat = Math.max(out.flat, Math.min(1, 2.2 * Math.sin(u * Math.PI)));
    }
    return out;
  }

  function octoTrip() {
    knock = Math.min(KNOCK_MAX, knock + KNOCK);
    knockAt = playTime;
    knocks += 1;
  }

  // 0 to 1 over the trip's recoil: it rocks back with its arms thrown up.
  function octoRecoil() {
    const u = (playTime - knockAt) / RECOIL_LEN;
    return phase === "play" && u >= 0 && u < 1 ? Math.sin(u * Math.PI) : 0;
  }

  function stumble(id, p) {
    if (hits[hits.length - 1] === id) return;
    hits.push(id);
    shake = 0.22;
    wobble[id] = 0.4;
    // Hit in the air, he drops from where he is, with gravity.
    if (jumpT > 0) {
      perch = jumpH();
      fallV = 0;
    }
    jumpT = 0;
    onTop = null;
    if (p && p.kind !== "gap" && p.kind !== "drop") {
      bumpAt = playTime;
      bumpPiece = p;
      bumpRecovered = false;
    }
    if (otis === "chase") {
      // No octopus now: a hit just lets Otis pull further ahead.
      otisLead += OTIS_CHASE.hitPush;
      dragT = 1.15;
      lastHit = playTime;
      return;
    }
    knock = 0;
    chaseGoal = Math.max(34, chase - 90);
    chase = chaseGoal;
    dragT = 1.15;
    hitCount += 1;
    const close = lastHit > 0 && playTime - lastHit < PAIR;
    lastHit = playTime;
    if (close || hitCount >= 3 || (octoHere() && chase + knock < 30)) lose();
  }

  function lose() {
    if (phase !== "play") return;
    finishTime = playTime;
    if (!octoHere()) {
      // No octopus behind him (chasing Otis, or with Otis caught): the run ends on the hit itself, with the FOREVER card.
      phase = "lose";
      endForever();
      return;
    }
    phase = "grab";
    grabT = 0;
    chase = 30;
    chaseGoal = 30;
    knock = 0;
  }

  function win() {
    if (phase !== "play" && phase !== "ending") return;
    for (const fly of flies) shownStars += flyStars(fly);
    flies.length = 0;
    if (phase === "play") finishTime = playTime;
    phase = "win";
    card = "win";
    cardTime = 0;
    const time = Math.round(finishTime * 10) / 10;
    const prevT = readStore(BEST_TIME);
    const prevS = readStore(BEST_STARS);
    bestTime = prevT == null ? time : Math.min(prevT, time);
    bestStars = prevS == null ? shownStars : Math.max(prevS, shownStars);
    writeStore(BEST_TIME, bestTime);
    writeStore(BEST_STARS, bestStars);
    writeStore(CLEARED, 1);
    hasCleared = true;
  }

  function flyStars(fly) {
    return fly.treat ? 0 : fly.n || 1;
  }

  // What Otis adds to the FOREVER score: heading home with him, or the seconds run together.
  function otisPlan() {
    if (otis === "home") return { home: true };
    if (otis === "together") return { together };
    return null;
  }

  function endForever() {
    for (const fly of flies) shownStars += flyStars(fly);
    flies.length = 0;
    card = "forever";
    cardTime = 0;
    const time = foreverScore(finishTime, shownStars, otisPlan()).total;
    const prevT = readStore(FOREVER_TIME);
    const prevS = readStore(FOREVER_STARS);
    bestTime = prevT == null ? time : Math.max(prevT, time);
    bestStars = prevS == null ? shownStars : Math.max(prevS, shownStars);
    writeStore(FOREVER_TIME, bestTime);
    writeStore(FOREVER_STARS, bestStars);
  }

  function endGiveUp() {
    if (reported) return;
    finishTime = card ? finishTime : playTime;
    reported = true;
    phase = "ended";
    card = "";
    onEnd({ won: false, passed: true, points: 0, seconds: Math.round(finishTime * 10) / 10 });
  }

  function endWin() {
    if (reported) return;
    reported = true;
    phase = "ended";
    onEnd({ won: true, passed: true, points: shownStars, seconds: Math.round(finishTime * 10) / 10 });
  }

  function resetRun(mode) {
    forever = mode === "forever";
    C = forever ? foreverCourse(opts.seed || (1 + 104729 * (lungeRun + 1))) : REGULAR;
    if (forever) growForever(C, SEE + 1600);
    progress = 0;
    playTime = 0;
    finishTime = 0;
    leashA = 0;
    lane = 0;
    laneX = 0;
    octoX = 0;
    jumpT = 0;
    perch = 0;
    onTop = null;
    fallV = 0;
    lastH = 0;
    bumpAt = -10;
    bumpPiece = null;
    bumpRecovered = true;
    jumpBase = 0;
    jumpQueued = false;
    pointerDuck = false;
    slideT = 0;
    stride = 0;
    shownStars = 0;
    chase = 160;
    chaseGoal = 150;
    knock = 0;
    knockAt = -10;
    knocks = 0;
    octoPassed.clear();
    lastHit = -10;
    hitCount = 0;
    otis = "";
    otisGap = null;
    roomT = 0;
    roomTaps = 0;
    catchT = 0;
    otisT = 0;
    otisLead = 0;
    otisX = 0;
    otisSide = 1;
    lineT = 9;
    together = 0;
    barkId = "";
    barkT = 9;
    treatsGot = 0;
    treats.length = 0;
    gone.clear();
    shake = 0;
    boostAge = -1;
    boostOutAt = -1;
    boostStop = Infinity;
    dragT = 0;
    duckVis = 0;
    landT = 0;
    grabT = 0;
    turned = 0;
    turnQueued = -1;
    swingT = 0;
    swingDir = 0;
    leanNow = 0;
    swingLean = 0;
    cue = "";
    cueT = 9;
    ringT = 0;
    lateCorner = null;
    octoSalt = ((opts.seed | 0) + lungeRun * 7919) | 0;
    octoFirst.clear();
    lungeSeed = 1 + 7919 * lungeRun++;
    washerOnDome = true;
    windowView = "";
    hallGuests = 0;
    lungeAt = -10;
    lungeNext = 2.6 + lungeRand() * 1.2;
    lungeLog.length = 0;
    card = "";
    cardTime = 0;
    reported = false;
    phase = "play";
    endingT = 0;
    hits.length = 0;
    got.clear();
    cleared.clear();
    passing.clear();
    flies.length = 0;
    for (const k in wobble) delete wobble[k];
    if (opts.from > 0) {
      if (forever) growForever(C, opts.from + SEE + 1600);
      progress = Math.min(C.length - 10, opts.from);
      turned = segAt(progress);
      playTime = 1.5;
      for (const p of C.pieces) if (p.s < progress) {
        cleared.add(p.id);
        octoPassed.add(p.group || p.id);
      }
      C.stars.forEach((s) => { if (s.s < progress) got.add(s); });
    }
  }

  function lungeRand() {
    lungeSeed = (lungeSeed * 16807) % 2147483647;
    return (lungeSeed - 1) / 2147483646;
  }

  function tickLunge() {
    if (phase !== "play" || playTime < lungeNext) return;
    lungeAt = playTime;
    lungeLen = 0.7 + lungeRand() * 0.4;
    lungeAmp = 0.55 + lungeRand() * 0.45;
    lungeNext = playTime + 2.5 + lungeRand() * 2.5;
    lungeLog.push({ at: lungeAt, amp: lungeAmp });
  }

  function hereLane() {
    return Math.max(-1, Math.min(1, Math.round(laneX)));
  }

  function openLane(p) {
    if (p.kind === "drop") return p.lane;
    const span = p.span || 1;
    const blocked = [];
    for (let i = 0; i < span; i++) blocked.push(p.lane + i);
    const open = [-1, 0, 1].filter((n) => blocked.indexOf(n) < 0);
    let best = open[0];
    for (const n of open) if (Math.abs(n - lane) < Math.abs(best - lane)) best = n;
    return best;
  }

  function hitsLane(p) {
    const here = hereLane();
    if (p.kind === "drop") return here !== p.lane;
    if (p.kind === "block") {
      const span = p.span || 1;
      for (let i = 0; i < span; i++) if (here === p.lane + i) return true;
      return false;
    }
    return true;
  }

  // `step`: how far he ran this tick. In FOREVER he can outrun a piece's few steps in one tick, so it still counts.
  function occupied(p, ahead, step) {
    const late = forever ? step : 0;
    if (p.kind === "gap" || p.kind === "drop") return ahead <= 10 && ahead >= -30 - late;
    return ahead <= 16 && ahead >= -16 - late;
  }

  function bad(p) {
    const h = jumpH();
    if (p.kind === "gap" || p.kind === "drop") return p.kind === "gap" ? h < PIPE_TOP + 4 : hitsLane(p);
    if (p.kind === "block") return hitsLane(p);
    if (p.kind === "high" || p.kind === "duct" || p.kind === "swing") return !duckingNow() || h > 10;
    return h < PIPE_TOP + 3;
  }

  // ---- Otis (spacesuit-otis.js), FOREVER only ----
  const BARKABLE = new Set(["low", "crate", "high", "duct", "swing", "block"]);

  // The octopus falls into Otis's room and stays down there through the chase, and for the rest of the run once he is
  // caught. If Otis gets away it comes back from behind, and the run goes on as plain FOREVER.
  function octoHere() {
    return !otisGap || otis === "gone";
  }

  function gapNumber(p) {
    let n = 0;
    for (const q of C.pieces) if (q.kind === "gap" && q.s <= p.s) n += 1;
    return n;
  }

  function enterRoom(p) {
    otis = "room";
    otisGap = p;
    phase = "room";
    boostAge = -1;
    boostOutAt = -1;
    boostStop = Infinity;
    roomT = 0;
    roomTaps = 0;
    jumpT = 0;
    jumpQueued = false;
    swipe = null;
    pointerDuck = false;
    cleared.add(p.id);
  }

  // The room waits at each step for a JUMP; one pressed a moment early still counts.
  function roomWaiting() {
    return phase === "room" && roomTaps < OTIS_ROOM.waits.length && roomT >= OTIS_ROOM.waits[roomTaps];
  }
  function roomTap() {
    if (phase === "room" && roomTaps < OTIS_ROOM.waits.length && roomT >= OTIS_ROOM.waits[roomTaps] - 0.12) roomTaps += 1;
  }

  // Back on the catwalk past the gap: clear of a corner's window, with nothing right where he lands.
  function resumeAt(at) {
    let s0 = at;
    for (let i = 0; i < 4; i++) {
      growForever(C, s0 + SEE + 1600);
      const c = C.corners[segAt(s0)];
      if (c && c.s - s0 < c.win + runSpeedAt(s0) * 1.2) s0 = c.s + 90;
      else break;
    }
    progress = s0;
    turned = segAt(s0);
    boostAge = -1;
    boostOutAt = -1;
    boostStop = Infinity;
    turnQueued = -1;
    swingT = 0;
    leanNow = 0;
    lane = 0;
    laneX = 0;
    octoX = 0;
    perch = 0;
    passing.clear();
    lastH = 0;
    onTop = null;
    fallV = 0;
    bumpAt = -10;
    bumpPiece = null;
    bumpRecovered = true;
    slideT = 0;
    jumpQueued = false;
    const near = s0 + runSpeedAt(s0) * 1.6;
    const groups = new Set();
    for (const p of C.pieces) {
      if (p.s < s0) {
        cleared.add(p.id);
        octoPassed.add(p.group || p.id);
      } else if (p.s < near) {
        gone.add(p.id);
        if (p.group) groups.add(p.group);
      }
    }
    for (const p of C.pieces) if (p.group && groups.has(p.group)) gone.add(p.id);
    for (const st of C.stars) if (st.s < s0) got.add(st);
  }

  function runSpeedAt(s0) {
    return forever ? foreverSpeed(s0) : SPEED_FAST;
  }

  function startChase() {
    resumeAt(otisGap.s + 60);
    otis = "chase";
    phase = "play";
    otisT = 0;
    otisLead = OTIS_CHASE.start;
    leashA = 0;
    otisX = 0;
    // The line waits until he is clear ahead of Squatch, so its bubble does not cover him.
    lineT = -0.85;
    sniffAt = OTIS_CHASE.dashLen + OTIS_CHASE.sniffEvery * 0.6;
    treatNext = progress + runSpeed() * 0.8;
    treatTurn = 0;
  }

  // Treats along the way while he chases Otis: in the middle lane where it is clear, else a side lane, never in a
  // corner's swipe window.
  const TREAT_LANES = [0, -1, 1];
  function starNear(at, lane) {
    for (const st of C.stars) if (st.lane === lane && Math.abs(st.s - at) < 60) return true;
    return false;
  }
  // A treat about every TREAT_GAP seconds of running; where no lane is clear it tries again a little farther on.
  const TREAT_GAP = 1.1;
  function layTreats() {
    const upTo = progress + SEE;
    while (treatNext < upTo) {
      const st = treatNext;
      const v = runSpeedAt(st);
      treatNext += v * 0.25;
      let inCorner = false;
      for (const c of C.corners) if (st > c.s - c.win - 60 && st < c.s + 200) inCorner = true;
      if (inCorner) continue;
      // The lanes take turns, so a treat is something he steers to, not one he runs into anyway.
      for (let j = 0; j < 3; j++) {
        const ln = TREAT_LANES[(treatTurn + j) % 3];
        if (starClear(C.pieces, st, ln, STAR_H, false) && !starNear(st, ln)) {
          treats.push({ s: Math.round(st), lane: ln, h: STAR_H, treat: true, n: 0, got: false });
          treatTurn += 1;
          treatNext = st + v * TREAT_GAP;
          break;
        }
      }
    }
  }

  // After the chase the hit count starts fresh, and the treats go.
  function afterChase() {
    lastHit = -10;
    hitCount = 0;
    treats.length = 0;
  }

  function otisEscapes() {
    otis = "gone";
    afterChase();
    chase = 170;
    chaseGoal = 150;
    knock = KNOCK_MAX;
    knockAt = playTime - RECOIL_LEN;
    lungeNext = playTime + 2.5;
    for (const p of C.pieces) if (p.s < progress) octoPassed.add(p.group || p.id);
  }

  function catchOtis() {
    finishTime = playTime;
    otis = "catch";
    phase = "catch";
    catchT = 0;
    jumpT = 0;
    jumpQueued = false;
    swipe = null;
    pointerDuck = false;
  }

  function chooseHome() {
    otis = "home";
    finishTime = playTime;
    phase = "lose";
    endForever();
  }

  function chooseKeep() {
    otis = "together";
    card = "";
    phase = "play";
    jumpQueued = false;
    together = 0;
    otisLead = 0;
    barkReady = playTime + 0.8;
    afterChase();
    const near = progress + runSpeed() * 0.45;
    for (const p of C.pieces) if (p.s >= progress - 20 && p.s < near && !cleared.has(p.id)) gone.add(p.id);
  }

  function woof() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      for (const at of [0, 0.16]) {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = "square";
        o.frequency.setValueAtTime(260, now + at);
        o.frequency.exponentialRampToValueAtTime(150, now + at + 0.1);
        g.gain.setValueAtTime(0.03, now + at);
        g.gain.exponentialRampToValueAtTime(0.001, now + at + 0.12);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(now + at);
        o.stop(now + at + 0.13);
      }
    } catch (e) { /* the bark still shows */ }
  }

  // Where Otis is across the walkway, and his hop or crouch for the thing at his feet.
  function foreverTally() {
    const sc = foreverScore(finishTime, shownStars, otisPlan());
    return Object.assign({ cardTime }, sc, tallyAt(cardTime, shownStars, sc.otis > 0));
  }

  // How far ahead Otis is drawn. The lead itself (the paw on the bar, the catch, the escape) is the real one; past
  // SHOW_NEAR it is drawn closer in, so even about to escape he stays big and clear ahead of Squatch on a phone.
  const SHOW_NEAR = 40;
  const SHOW_K = 0.42;
  function otisShown() {
    return otisLead <= SHOW_NEAR ? otisLead : SHOW_NEAR + (otisLead - SHOW_NEAR) * SHOW_K;
  }

  const feet = { air: 0, crouch: 0, h: 0 };
  function otisFeet() {
    const at = progress + (otis === "together" ? 8 : otisShown());
    let air = 0;
    let crouch = 0;
    for (const p of C.pieces) {
      const d = p.s - at;
      if (d < -40 || d > 40 || gone.has(p.id)) continue;
      if (JUMP_KINDS.has(p.kind)) air = Math.max(air, 1 - (d / 40) * (d / 40));
      else if (DUCK_KINDS.has(p.kind)) crouch = 1;
    }
    feet.air = air;
    feet.crouch = crouch;
    feet.h = air * 30;
    return feet;
  }

  // Is lane ln off the walkway, or blocked by a block or drop from near to far ahead of Squatch?
  function laneBlocked(ln, near, far) {
    if (ln < -1 || ln > 1) return true;
    for (const p of C.pieces) {
      const d = p.s - progress;
      if (d > far) break;
      if (d < near || gone.has(p.id) || (p.kind !== "block" && p.kind !== "drop")) continue;
      if (p.kind === "drop" ? ln !== p.lane : ln >= p.lane && ln < p.lane + (p.span || 1)) return true;
    }
    return false;
  }

  function tickOtis(dt) {
    if (otis !== "chase" && otis !== "together") return;
    otisT += dt;
    lineT += dt;
    if (otis === "together") {
      together += dt;
      barkT += dt;
      // He runs beside Squatch on the side toward the middle, or the other side when a block fills that lane;
      // with both sides blocked he tucks in behind him.
      const lane = Math.round(laneX);
      let side = laneX > 0.2 ? -1 : 1;
      if (laneBlocked(lane + side, -40, 280)) side = laneBlocked(lane - side, -40, 280) ? 0 : -side;
      otisSide += (side - otisSide) * Math.min(1, dt * 6);
      if (!barkId && playTime >= barkReady) {
        // He barks at the next thing coming, once it is a little way off, so the one barked away is the one in view.
        const v = runSpeed();
        let p = null;
        for (const q of C.pieces) {
          const d = q.s - progress;
          if (gone.has(q.id) || cleared.has(q.id) || d < 20 || q.kind === "boost") continue;
          if (d >= v * 0.6 && d < v * 2.2 && !q.group && BARKABLE.has(q.kind)) p = q;
          break;
        }
        if (p) {
          barkId = p.id;
          barkT = 0;
          gone.add(p.id);
          woof();
        }
      }
      return;
    }
    const K = OTIS_CHASE;
    if (otisT < K.dashLen) otisLead += ((K.dash - K.start) / K.dashLen) * dt;
    else if (otisT >= sniffAt && otisT < sniffAt + K.sniffLen) otisLead -= K.sniffGain * dt;
    else otisLead += K.drift * dt;
    if (otisT >= sniffAt + K.sniffLen) sniffAt = otisT + K.sniffEvery + lungeRand() * K.sniffVary;
    otisLead = Math.max(K.closest, otisLead);
    leashA = Math.max(0, Math.min(1, leashA + (otisInReach() ? 1 : -1) * (dt / LEASH_FADE)));
    // He weaves from lane to lane, so he is not hidden behind Squatch for long.
    let want = Math.sin(otisT * 0.9) * 0.85;
    for (const p of C.pieces) {
      const d = p.s - (progress + otisShown());
      if (d > -20 && d < 140 && (p.kind === "block" || p.kind === "drop") && !gone.has(p.id)) {
        want = openLaneOf(p, 0);
        break;
      }
    }
    otisX += (want - otisX) * Math.min(1, dt * 5);
    layTreats();
    const h = jumpH();
    for (const tr of treats) {
      if (tr.got) continue;
      const ahead = tr.s - progress;
      if (Math.abs(ahead) < 26 && Math.abs(laneX - tr.lane) < 0.55 && Math.abs(h - tr.h) < 22) {
        tr.got = true;
        treatsGot += 1;
        otisLead = Math.max(K.closest, otisLead - K.treatPull);
        const q = project(tr.lane * LANE, tr.h, PLAYER_Z + ahead);
        flies.push({ x: q.x, y: q.y, t: 0, life: 0.36, n: 0, treat: true });
        blip();
      }
    }
    while (treats.length && treats[0].s < progress - 60) treats.shift();
    if (otisLead >= K.escapeAt) otisEscapes();
  }

  // Close enough to grab: his leash shows, and a tap on him (or it) catches him. JUMP only jumps.
  function otisInReach() {
    return otis === "chase" && phase === "play" && otisT >= OTIS_CHASE.dashLen && otisLead <= OTIS_CHASE.catchAt;
  }

  function sniffing() {
    return otis === "chase" && otisT >= sniffAt && otisT < sniffAt + OTIS_CHASE.sniffLen;
  }

  function tickPlay(dt) {
    if (forever) growForever(C, progress + SEE + 1400);
    playTime += dt;
    const spd = runSpeed();
    const move = bumpMove(spd);
    progress += move * dt;
    // Knocked back, he never goes back round a corner he has turned.
    if (move < 0 && turned > 0) progress = Math.max(progress, C.corners[turned - 1].s + 1);
    tickTurn(dt);
    if (phase !== "play") return;
    stride += dt * 14;
    if (octoHere()) tickLunge();
    slideT = Math.max(0, slideT - dt);
    shake = Math.max(0, shake - dt);
    tickBoost(dt);
    dragT = Math.max(0, dragT - dt);
    const wantDuck = duckingNow() ? 1 : 0;
    duckVis += (wantDuck - duckVis) * Math.min(1, dt * (wantDuck ? 26 : 9));
    landT = Math.max(0, landT - dt);
    if (jumpT > 0) {
      jumpT -= dt * (wantDuck ? 3 : 1);
      if (jumpT <= 0) landT = LAND;
    }
    for (const id in wobble) {
      wobble[id] -= dt;
      if (wobble[id] <= 0) delete wobble[id];
    }
    const step = Math.min(Math.abs(lane - laneX), dt / SLIDE);
    laneX += Math.sign(lane - laneX) * step;
    octoX += (laneX - octoX) * Math.min(1, dt * 3);
    if (playTime < 0.7) chaseGoal = 150;
    else if (playTime - lastHit > 6.5) chaseGoal = Math.min(190, chaseGoal + 16 * dt);
    const pull = playTime < 0.9 ? 3.4 : 2.4;
    chase += (chaseGoal - chase) * Math.min(1, dt * pull);
    knock -= knock * Math.min(1, dt * KNOCK_PULL);
    if (knock < 0.5) knock = 0;
    if (!bumpRecovered && playTime - bumpAt >= BUMP.back) recoverFromBump();
    // A press while he is knocked back waits for the knock-back to end.
    const knockedBack = bumping() && playTime - bumpAt < BUMP.back;
    if (jumpQueued && jumpT <= 0 && !knockedBack) {
      jumpT = JUMP_T;
      jumpBase = perch;
      perch = 0;
      onTop = null;
      fallV = 0;
    }
    if (!knockedBack) jumpQueued = false;
    const row = forever ? rowUnder() : null;
    if (row && jumpT > 0 && jumpT < JUMP_T * 0.5 && jumpH() <= STEP_TOP + 6) {
      jumpT = 0;
      perch = STEP_TOP;
      fallV = 0;
      landT = LAND;
    }
    // With nothing under him he falls with the jump's gravity, onto the next crate row if one comes under him in time.
    if (jumpT <= 0 && perch > 0 && !onTop && !(row && perch >= STEP_TOP - 0.5)) {
      if (row && perch >= STEP_TOP - TOP_TOL) {
        perch = STEP_TOP;
        fallV = 0;
        landT = LAND;
      } else {
        fallV += FALL_G * dt;
        perch = Math.max(0, perch - fallV * dt);
        if (perch <= 0) {
          fallV = 0;
          landT = LAND;
        }
      }
    }
    // Once he is down under a long slide he stays down to its end, from a swipe as well as the held DUCK button.
    if (forever && duckingNow() && underSlide()) slideT = Math.max(slideT, 0.12);

    const h = jumpH();
    for (const star of C.stars) {
      if (got.has(star)) continue;
      const ahead = star.s - progress;
      if (Math.abs(ahead) < 26 && Math.abs(laneX - star.lane) < 0.55 && Math.abs(h - star.h) < 22) {
        got.add(star);
        const p = project(star.lane * LANE, star.h, PLAYER_Z + ahead);
        flies.push({ x: p.x, y: p.y, t: 0, life: 0.36, n: star.n || 1 });
        blip();
      }
    }
    for (const fly of flies) fly.t += dt;
    while (flies.length && flies[0].t >= flies[0].life) {
      shownStars += flyStars(flies[0]);
      flies.shift();
    }

    for (const p of C.pieces) {
      if (gone.has(p.id)) continue;
      const ahead = p.s - progress;
      // The octopus reaches a piece when it is as far behind him as the octopus is; a pattern is one thing to trip on,
      // and the thing he stumbled on does not trip it (his stumble brings it right up behind him).
      const key = p.group || p.id;
      if (octoHere() && !octoPassed.has(key) && PLAYER_Z + ahead < octoZ()) {
        octoPassed.add(key);
        if (octoMisses(p) && octoTrips(p) && !hits.includes(key)) {
          octoTrip();
          wobble[key] = 0.4;
        }
      }
      if (cleared.has(p.id)) continue;
      // A pipe or a crate he comes down on, feet at its top or no more than TOP_TOL under it, he lands on and runs
      // along; off its far edge he falls. Feet that high going over it are not a hit either.
      if ((p.kind === "low" || p.kind === "crate") && !p.hop) {
        const top = PIPE_TOP + 1;
        const back = p.kind === "crate" ? -38 : -12;
        const over = ahead <= 12 && ahead >= back;
        if (onTop === p) {
          if (over) {
            perch = top;
            continue;
          }
          onTop = null;
          fallV = 0;
          // Knocked back off its front, it is still ahead of him.
          if (ahead < back) cleared.add(p.id);
          continue;
        }
        // Past its far edge, coming down behind it is the floor, not the pipe.
        if (ahead < back) {
          cleared.add(p.id);
          continue;
        }
        const hh = jumpH();
        if (ahead <= 16 && ahead >= back && (hh > 0 || lastH > 0)) {
          // His feet crossed its top coming down this frame: he lands on it.
          if (over && hh <= top && hh <= lastH && lastH >= top - TOP_TOL) {
            passing.add(p.id);
            onTop = p;
            jumpT = 0;
            perch = top;
            fallV = 0;
            landT = LAND;
            continue;
          }
          if (hh >= top - TOP_TOL) {
            if (ahead <= 12) passing.add(p.id);
            continue;
          }
        }
      }
      if (ahead < -40 - (forever ? spd * dt : 0)) {
        cleared.add(p.id);
        continue;
      }
      if (p === bumpPiece) continue;
      if (p.kind === "boost") {
        if (ahead > 16) continue;
        if (Math.abs(laneX - p.lane) < 0.6 && boostable()) {
          startBoost();
          chaseGoal = Math.min(170, chase + 55);
          chase = chaseGoal;
        }
        cleared.add(p.id);
        continue;
      }
      if (!occupied(p, ahead, spd * dt)) continue;
      if (bad(p)) {
        if (p.kind === "gap" && forever && !otis && gapNumber(p) === OTIS_GAP) {
          enterRoom(p);
          return;
        }
        if ((p.kind === "gap" || p.kind === "drop") && otis !== "chase") lose();
        else stumble(p.group || p.id, p);
      }
      // A pipe or a crate stays live until he is past its far edge, so a jump that comes down on it lands on it.
      if ((p.kind === "low" || p.kind === "crate") && !p.hop && ahead >= (p.kind === "crate" ? -38 : -12)) {
        passing.add(p.id);
        continue;
      }
      cleared.add(p.id);
      if (phase !== "play") return;
    }

    lastH = jumpH();
    tickOtis(dt);
    if (progress >= C.length) beginEnding();
  }

  function bumping() {
    return !!bumpPiece && playTime - bumpAt < BUMP.len;
  }

  // His speed along the track just after a head-on hit: knocked back, then back up to speed.
  function bumpMove(spd) {
    if (!bumping()) return spd;
    const u = playTime - bumpAt;
    if (u < BUMP.back) return -BUMP.speed * (1 - u / BUMP.back);
    return spd * ((u - BUMP.back) / (BUMP.len - BUMP.back));
  }

  // Back on his feet in front of the thing he hit: over a pipe or crate, under a bar, round a block.
  function recoverFromBump() {
    bumpRecovered = true;
    const p = bumpPiece;
    if (!p || phase !== "play") return;
    if (p.kind === "low" || p.kind === "crate") {
      jumpT = JUMP_T;
      jumpBase = perch;
      perch = 0;
      fallV = 0;
    } else if (p.kind === "high" || p.kind === "duct" || p.kind === "swing") slideT = Math.max(slideT, 0.8);
    else if (p.kind === "block") lane = openLaneOf(p, lane);
  }

  function beginEnding() {
    if (phase !== "play") return;
    finishTime = playTime;
    phase = "ending";
    endingT = 0;
  }

  function glowFor() {
    if (phase !== "play") return "";
    const c = C.corners[turned];
    if (c && turnQueued !== turned && c.s - progress <= c.win && c.s - progress > 0) return "turn";
    for (const p of C.pieces) {
      if (p.id !== TEACH_JUMP && p.id !== TEACH_DUCK && p.id !== "drop2") continue;
      if (cleared.has(p.id)) continue;
      const ahead = p.s - progress;
      if (ahead < 24 || ahead > 520) continue;
      if (p.id === TEACH_JUMP) return "jump";
      if (p.id === TEACH_DUCK) return "duck";
      if (p.id === "drop2") return p.lane > 0 ? "right" : "left";
    }
    return "";
  }

  function nearest() {
    const spd = phase === "play" ? runSpeed() : SPEED_SLOW;
    let best = null;
    for (const p of C.pieces) {
      if (p.kind === "boost") continue;
      if (cleared.has(p.id) || gone.has(p.id) || passing.has(p.id)) continue;
      const ahead = p.s - progress;
      if (ahead < -36 || ahead > spd * 1.15) continue;
      const lane = p.kind === "drop" || p.kind === "block" ? openLane(p) : p.lane;
      if (!best || ahead < best.ahead) best = { id: p.id, kind: p.kind, ahead, lane };
    }
    return best;
  }

  function snapshot() {
    const m = layout();
    const near = nearest();
    const spd = phase === "play" ? runSpeed() : SPEED_SLOW;
    let act = null;
    if (near) {
      const duck = near.kind === "high" || near.kind === "duct" || near.kind === "swing";
      const move = near.kind === "drop" || near.kind === "block";
      const lim = duck ? 180 : move ? 520 : spd * 0.36;
      if (near.ahead < lim) act = near;
    }
    const corner = phase === "play" ? C.corners[turned] : null;
    if (corner && turnQueued !== turned && corner.s - progress < corner.win && corner.s - progress >= 0) {
      act = { id: corner.id, kind: "turn", ahead: corner.s - progress, lane: corner.dir };
    }
    const glow = glowFor();
    return {
      phase: card || phase,
      forever,
      cleared: hasCleared,
      turnCue: turnCueNow(glow),
      nextStarLane: nextStarLane(),
      intro: phase === "intro" ? introBeatAt(introT).id : "",
      outfit: { ...partyOutfit },
      cardTitle: card ? cardTitle() : "",
      buttons: card ? cardLabels.slice() : [],
      bestLine: card === "forever" ? foreverBestLine() : "",
      tally: card === "forever" ? foreverTally() : null,
      jumpQueued,
      otis: { stage: otis, gap: otisGap ? gapNumber(otisGap) : 0, roomT, roomTaps, roomWait: roomWaiting(), lineSize: otisLineSize, catchT, lead: otisLead, reach: otisInReach(), leash: leashA, tapBox: otis === "chase" ? otisTapSpot() : null, sniff: sniffing(), line: otis === "chase" && lineT >= 0 && lineT < OTIS_CHASE.lineLen, together, barked: barkId, barkT, side: otisSide, inBlock: otis === "together" && laneBlocked(Math.round(laneX + (otisSide * 30) / LANE), -12, 12), selfBlocked: otis === "together" && Math.round(laneX + (otisSide * 30) / LANE) === Math.round(laneX) && laneBlocked(Math.round(laneX), -12, 12), treats: treatsGot, treatsAhead: treats.filter((t) => !t.got && t.s > progress).length, treatTurn, treatLane: (treats.find((t) => !t.got && t.s > progress + 20) || { lane: null }).lane },
      // (tests) Where each star and piece still ahead is on screen: how fast they come down it is the scroll speed.
      aheadYs: opts.look ? C.pieces.concat(C.stars || []).filter((q) => q.s - progress > 0 && q.s - progress < SEE - 100).map((q) => ({ s: q.s + (q.kind ? "p" : "s"), y: project((q.lane || 0) * LANE, q.h || 0, PLAYER_Z + q.s - progress).y })) : null,
      // For the sims only: what is on the walkway ahead, as far as he can see.
      upcoming: opts.look ? C.pieces.filter((p) => p.kind !== "boost" && !cleared.has(p.id) && !gone.has(p.id) && p.s - progress > -40 && p.s - progress < SEE).map((p) => ({ id: p.id, group: p.group, kind: p.kind, ahead: p.s - progress, lane: p.kind === "drop" || p.kind === "block" ? openLane(p) : p.lane })) : null,
      lean: leanNow,
      ring: ringT > 0,
      starGap: opts.measure && phase === "play" ? starGapNow() : null,
      endView: opts.measure && phase === "play" && !forever ? endViewNow() : null,
      cueLane: phase === "play" && C.corners[turned] ? cornerLane(C.corners[turned]) : null,
      best: { time: bestTime, stars: bestStars },
      bar: phase === "play" && !forever,
      ending: endingT,
      onTop: onTop ? onTop.id : "",
      falling: fallV > 0,
      bump: bumping() ? playTime - bumpAt : -1,
      bumpKind: bumping() ? bumpPiece.kind : "",
      grate: phase === "ending" || phase === "win" ? grateMove() : null,
      squeeze: phase === "ending" || phase === "win" ? Math.max(0, Math.min(1, (endingT - DANCE - SQUEEZE_AT) / SQUEEZE_LEN)) : 0,
      x: progress,
      seconds: phase === "play" ? playTime : finishTime,
      clock: feelClock(phase === "play" ? playTime : finishTime),
      lane,
      laneX,
      turned,
      turnQueued,
      swinging: swingT > 0,
      octoClear,
      octoSize: octoSeen.now,
      boosting: boostLevel() > 0,
      boost: boostLevel(),
      washerOnDome,
      washer: washerFit(),
      panel: { y: m.panelY, h: m.panelH, k: Math.min(1, (m.panelH - 84) / 220) },
      windowView,
      hallGuests,
      music: music ? { playing: !music.paused, volume: music.volume } : null,
      lunge: octoLunge(),
      lunges: lungeLog.slice(),
      stars: shownStars,
      starTotal: starBank(C.stars),
      flying: flies.length,
      glow,
      jumping: jumpT > 0,
      ducking: duckingNow(),
      chase: chase + knock,
      octopus: octoHere(),
      octoLift: octoDraw.lift,
      octoWide: octoDraw.wide,
      octoSide: octoDraw.side,
      octoLand: octoDraw.land,
      octoHit: octoDraw.miss,
      octoMove: opts.look ? octoMove() : null,
      perch,
      height: jumpH(),
      knock,
      knocks,
      hits: hits.slice(),
      hat: lastHit > 0 ? Math.max(0, (playTime - lastHit) / 0.6) : 0,
      act,
      speed: spd,
      targets: {
        jumpX: m.jump.x + m.jump.w / 2,
        jumpY: m.jump.y + m.jump.h / 2,
        duckX: m.duck.x + m.duck.w / 2,
        duckY: m.duck.y + m.duck.h / 2,
        giveX: m.give.x + m.give.w / 2,
        giveY: m.give.y + m.give.h / 2,
        againX: m.again.x + m.again.w / 2,
        againY: m.again.y + m.again.h / 2,
        homeX: m.home.x + m.home.w / 2,
        homeY: m.home.y + m.home.h / 2,
        keepX: m.keep.x + m.keep.w / 2,
        keepY: m.keep.y + m.keep.h / 2,
        homeW: m.home.w,
        homeH: m.home.h,
        keepW: m.keep.w,
        keepH: m.keep.h,
        foreverX: m.forever.x + m.forever.w / 2,
        foreverY: m.forever.y + m.forever.h / 2,
        nextX: m.next.x + m.next.w / 2,
        nextY: m.next.y + m.next.h / 2,
        cardX: m.next.x + m.next.w / 2,
        cardY: m.next.y + m.next.h / 2,
      },
    };
  }

  function sampleDrive() {
    usingDrive = !!drive;
    if (drive && phase === "room") {
      const r = drive(snapshot()) || {};
      if (r.jump && !wasJ) roomTap();
      wasJ = !!r.jump;
      return;
    }
    if (!drive || phase !== "play") return;
    const d = drive(snapshot()) || {};
    driveDuck = !!(d.duck || d.slide);
    if (d.left && !wasL) nudgeLane(-1);
    if (d.right && !wasR) nudgeLane(1);
    wasL = !!d.left;
    wasR = !!d.right;
    if (d.jump && !wasJ) jumpQueued = true;
    wasJ = !!d.jump;
  }

  // Temple Run's rule: a swipe toward a corner just ahead turns; any other side swipe changes lane.
  function cornerAhead() {
    const c = C.corners[turned];
    if (!c) return null;
    const ahead = c.s - progress;
    return ahead <= c.win ? { c, ahead } : null;
  }

  // A swipe toward the bend this far before its window is "too early": it still changes lane.
  const EARLY = 200;
  function cueFlash(kind) {
    cue = kind;
    cueT = 0;
  }

  function leanTarget() {
    const c = phase === "play" ? C.corners[turned] : null;
    if (!c) return 0;
    const ahead = c.s - progress;
    if (ahead > c.win || ahead < 0) return 0;
    return c.dir * (turnQueued === turned ? LEAN_LOCK : LEAN_OPEN * (1 - ahead / c.win));
  }

  function nudgeLane(dir) {
    if (phase !== "play") return;
    const near = cornerAhead();
    if (near && dir === near.c.dir) {
      if (turnQueued !== turned) cueFlash("good");
      turnQueued = turned;
      return;
    }
    const c = C.corners[turned];
    if (c && dir === c.dir && c.s - progress > c.win && c.s - progress <= c.win + EARLY) cueFlash("early");
    lane = Math.max(-1, Math.min(1, lane + dir));
  }

  function tickTurn(dt) {
    swingT = Math.max(0, swingT - dt);
    cueT += dt;
    ringT = Math.max(0, ringT - dt);
    const want = leanTarget();
    leanNow += (want - leanNow) * Math.min(1, dt * (turnQueued === turned ? 16 : 5));
    const c = C.corners[turned];
    if (!c || progress < c.s) return;
    const made = turnQueued === turned;
    turned += 1;
    turnQueued = -1;
    swingT = SWING;
    swingDir = c.dir;
    swingLean = leanNow;
    leanNow = 0;
    if (made) ringT = RING;
    else {
      stumble(c.id);
      cueFlash("late");
      lateCorner = c;
    }
  }

  function wakeRunMusic() {
    if (!musicSpan) return;
    musicArmed = true;
    if (!music) {
      music = new Audio(MUSIC_FILES[musicSpan.file].url);
      music.preload = "auto";
      music.volume = 0;
    }
    if (music.paused && !card && phase !== "ended") {
      const p = music.play();
      if (p && p.catch) p.catch(() => {});
    }
  }

  // The track loops over its span with the span's short fades, and fades out over SPAN_FADE.quiet once a card is up.
  function tickRunMusic(dt) {
    if (!music) return;
    const t = music.currentTime || 0;
    if (t >= musicSpan.to || t < musicSpan.from - 0.25) {
      try {
        music.currentTime = musicSpan.from;
      } catch (e) { /* not loaded yet */ }
    }
    const quiet = card || phase === "ended";
    musicFade = quiet ? Math.max(0, musicFade - dt / SPAN_FADE.quiet) : Math.min(1, musicFade + dt / SPAN_FADE.in);
    const edge = Math.max(0, Math.min(1, (musicSpan.to - t) / SPAN_FADE.out, (t - musicSpan.from + 0.05) / SPAN_FADE.in));
    music.volume = Math.max(0, Math.min(1, musicLevel * musicFade * edge));
    if (!quiet && musicArmed && music.paused) {
      const p = music.play();
      if (p && p.catch) p.catch(() => {});
    }
    if (quiet && musicFade === 0 && !music.paused) {
      music.pause();
      try {
        music.currentTime = musicSpan.from;
      } catch (e) { /* not loaded yet */ }
    }
  }

  function onKeyDown(e) {
    wakeRunMusic();
    const move = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "Space", "Enter"];
    if (move.indexOf(e.code) >= 0) e.preventDefault();
    keys[e.code] = true;
    if (!e.repeat && phase === "room" && (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space")) roomTap();
    if (e.repeat || phase !== "play") return;
    if (e.code === "ArrowLeft" || e.code === "KeyA") nudgeLane(-1);
    if (e.code === "ArrowRight" || e.code === "KeyD") nudgeLane(1);
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") jumpQueued = true;
  }
  function onKeyUp(e) {
    keys[e.code] = false;
  }

  function onPointerDown(e) {
    if (e.cancelable) e.preventDefault();
    wakeRunMusic();
    syncView();
    const p = toLogical(e);
    const m = layout();
    if (card === "otis") {
      if (cardTime < 0.25) return;
      if (hitRect(p, m.home)) chooseHome();
      else if (hitRect(p, m.keep)) chooseKeep();
      return;
    }
    if (phase === "room") {
      if (hitRect(p, m.jump)) roomTap();
      return;
    }
    if (phase === "intro" || phase === "catch") return;
    if (card === "win") {
      if (cardTime < 0.25) return;
      if (hitRect(p, m.next)) endWin();
      else if (hitRect(p, m.again)) resetRun();
      else if (hasCleared && hitRect(p, m.forever)) resetRun("forever");
      return;
    }
    if (card === "lose" || card === "forever") {
      if (cardTime < 0.25) return;
      if (hitRect(p, m.again)) resetRun(card === "forever" ? "forever" : "");
      else if (hitRect(p, m.give)) endGiveUp();
      return;
    }
    if (phase !== "play") return;
    if (hitRect(p, m.give)) {
      endGiveUp();
      return;
    }
    if (!hitRect(p, m.jump) && !hitRect(p, m.duck) && otisInReach() && tapsOtis(p)) {
      catchOtis();
      return;
    }
    swipe = { x: p.x, y: p.y, t: playTime, jump: hitRect(p, m.jump), duck: hitRect(p, m.duck), side: false };
    if (swipe.jump) jumpQueued = true;
    if (swipe.duck) pointerDuck = true;
  }
  function sideSwipe(p) {
    if (phase !== "play" || !swipe || swipe.jump || swipe.duck || swipe.side) return false;
    const dx = p.x - swipe.x;
    if (Math.abs(dx) <= 36 || Math.abs(dx) <= Math.abs(p.y - swipe.y)) return false;
    swipe.side = true;
    nudgeLane(dx > 0 ? 1 : -1);
    return true;
  }
  function onPointerMove(e) {
    if (swipe) sideSwipe(toLogical(e));
  }
  function onPointerUp(e) {
    const p = toLogical(e);
    if (phase === "play" && swipe && !swipe.jump && !swipe.duck && !swipe.side) {
      const dy = p.y - swipe.y;
      const held = playTime - swipe.t;
      if (!sideSwipe(p)) {
        if (dy < -42) jumpQueued = true;
        else if (dy > 42 && held < 0.28) slideT = 0.22;
      }
    }
    pointerDuck = false;
    swipe = null;
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  // Inside the story (party-parkour.js, `embedded`) the game is still on the page underneath: the run takes every
  // key first (window, capture) and keeps it from the game, so a key never moves or skips anything under the run.
  const keyOpt = opts.embedded ? true : false;
  const keyDown = opts.embedded ? (e) => (e.stopPropagation(), onKeyDown(e)) : onKeyDown;
  const keyUp = opts.embedded ? (e) => (e.stopPropagation(), onKeyUp(e)) : onKeyUp;
  window.addEventListener("keydown", keyDown, keyOpt);
  window.addEventListener("keyup", keyUp, keyOpt);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  function paintStar(x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const b = a + Math.PI / 5;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      ctx.lineTo(x + Math.cos(b) * r * 0.42, y + Math.sin(b) * r * 0.42);
    }
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.16);
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
  }

  function paintJupiter(cx, cy, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    const bands = ["#ffe9c9", "#f2a65a", "#ffd9a8", "#e98a4a", "#ffe9c9", "#f2a65a", "#ffd9a8", "#e98a4a", "#ffe9c9"];
    const bh = (2 * r) / bands.length;
    for (let i = 0; i < bands.length; i++) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(cx - r, cy - r + i * bh, r * 2, bh + 1);
    }
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.42, cy + r * 0.6, r * 0.13, r * 0.06, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = "#e5533d";
    ctx.fill();
    const shade = ctx.createRadialGradient(cx + r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
    shade.addColorStop(0, "rgba(255,255,255,0.12)");
    shade.addColorStop(0.62, "rgba(0,0,0,0)");
    shade.addColorStop(0.86, "rgba(18,14,30,0.42)");
    shade.addColorStop(1, "rgba(18,14,30,0.78)");
    ctx.fillStyle = shade;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  function dome() {
    const horizon = cam().horizon;
    const r = V.phone ? V.w * 0.62 : V.h * (smallRig() ? 0.56 : 0.42);
    // Placed from where the window washer hangs, so his window is on the dome at every screen size.
    const c = cam();
    const washerX = V.w / 2 - (HALF + washerOut()) * (c.focal / 400);
    return { r, cx: Math.min(washerX - r * 0.3, V.w * 0.25), cy: horizon + r * 0.62 };
  }

  function paintDome() {
    const { r, cx, cy } = dome();
    const shade = ctx.createRadialGradient(cx + r * 0.42, cy - r * 0.45, r * 0.06, cx, cy, r);
    shade.addColorStop(0, "#ffffff");
    shade.addColorStop(0.45, "#d9e4ef");
    shade.addColorStop(0.85, "#97aabd");
    shade.addColorStop(1, "#6f849a");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = "rgba(30,36,48,0.32)";
    ctx.lineWidth = 2;
    for (const k of [-0.5, -0.1, 0.3]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * k, r * Math.sqrt(1 - k * k), r * 0.16, 0, 0, Math.PI);
      ctx.stroke();
    }
    for (const k of [0.35, 0.7]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * k, r, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    const band = -0.3;
    const bandR = r * Math.sqrt(1 - band * band);
    // None nearer the washer: his rig's window is the only one on that side of the dome.
    for (const a of [0.75, 1.15]) {
      const x = cx + Math.sin(a) * bandR;
      const y = cy + r * band + Math.cos(a) * r * 0.16;
      const ww = r * 0.08 * Math.cos(a) + 2;
      ctx.beginPath();
      ctx.roundRect(x - ww / 2, y - r * 0.05, ww, r * 0.1, 3);
      ctx.fillStyle = "#e7f2fb";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.restore();
  }

  function cutNear(a, b) {
    const t = (NEAR - a.cz) / (b.cz - a.cz);
    return projCam(a.cx + (b.cx - a.cx) * t, a.cy + (b.cy - a.cy) * t, NEAR);
  }

  function clipNear(pts) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const inA = a.cz >= NEAR;
      const inB = b.cz >= NEAR;
      if (inA) out.push(a);
      if (inA !== inB) out.push(cutNear(a, b));
    }
    return out;
  }

  function quad(p0, p1, p2, p3, color) {
    let pts = [p0, p1, p2, p3];
    if (pts.some((p) => p.cz < NEAR)) pts = clipNear(pts);
    if (pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Adds a line to the current path, cut where it passes behind the camera.
  function line(a, b) {
    if (a.cz < NEAR && b.cz < NEAR) return;
    const p = a.cz < NEAR ? cutNear(b, a) : a;
    const q = b.cz < NEAR ? cutNear(a, b) : b;
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
  }

  function polyline(pts) {
    let on = false;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!p) { on = false; continue; }
      const prev = i > 0 ? pts[i - 1] : null;
      if (p.cz >= NEAR) {
        if (!on) {
          const q = prev && prev.cz < NEAR ? cutNear(p, prev) : p;
          ctx.moveTo(q.x, q.y);
          if (q !== p) ctx.lineTo(p.x, p.y);
          on = true;
        } else ctx.lineTo(p.x, p.y);
      } else if (on) {
        const q = cutNear(prev, p);
        ctx.lineTo(q.x, q.y);
        on = false;
      }
    }
  }

  function deckAt(s) {
    if (inGapAt(s)) return null;
    const drop = dropAt(s);
    if (!drop) return { x0: -HALF, x1: HALF, cut: null };
    if (drop.lane > 0) return { x0: 4, x1: HALF, cut: 4 };
    return { x0: -HALF, x1: -4, cut: -4 };
  }

  function paintVoid(x0, x1, zFar, zNear) {
    if (x1 - x0 < 4 || zFar - zNear < 8) return;
    const a = project(x0, 0, zFar);
    const b = project(x1, 0, zFar);
    const c = project(x1, 0, zNear);
    const d = project(x0, 0, zNear);
    quad(a, b, c, d, HOLE);
    ctx.fillStyle = "#f7f8fb";
    const sNear = progress + (zNear - PLAYER_Z);
    const sFar = progress + (zFar - PLAYER_Z);
    for (let s = Math.floor(sNear / 36) * 36; s <= sFar; s += 36) {
      const z = PLAYER_Z + (s - progress);
      if (z < zNear || z > zFar) continue;
      for (let x = x0 + 10; x < x1 - 6; x += 16) {
        const n = Math.abs((Math.floor(s / 12) * 5 + Math.floor(x) * 3) | 0);
        if (n % 4 !== 0) continue;
        const p = project(x, -2, z);
        if (p.cz < NEAR) continue;
        ctx.globalAlpha = 0.9;
        const w = n % 8 === 0 ? 2.4 : 1.5;
        ctx.fillRect(p.x, p.y, w, w);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Each straight's rail on one side runs from where the last corner's square ends to where the next one begins:
  // the inside rail stops short of the corner (the opening), the outside rail wraps round it.
  function railRange(i, side) {
    const g = C.segs[i];
    const next = C.corners[i];
    const start = i === 0 ? -1e9 : g.from + (side === g.dir ? HALF : -HALF);
    const end = next ? next.s + (side === next.dir ? -HALF : HALF) : 1e9;
    return [start, end];
  }

  function paintEdgeTrim(side, sA, sB, i) {
    const zA = PLAYER_Z + (sA - progress);
    const zB = PLAYER_Z + (sB - progress);
    const x = side * HALF;
    const inner = x - side * 4;
    const f0 = projectOn(i, x, 0, zB);
    const n0 = projectOn(i, x, 0, zA);
    const f1 = projectOn(i, inner, 0, zB);
    const n1 = projectOn(i, inner, 0, zA);
    quad(f0, n0, n1, f1, RAIL);
    ctx.beginPath();
    line(f0, n0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function paintDeck(x0, x1, zFar, zNear) {
    if (x1 - x0 < 3 || zFar - zNear < 2) return;
    const a = project(x0, 0, zFar);
    const b = project(x1, 0, zFar);
    const c = project(x1, 0, zNear);
    const d = project(x0, 0, zNear);
    quad(a, b, c, d, GRATE);
    ctx.beginPath();
    for (let x = -HALF + 100 / 6; x < HALF - 1; x += 100 / 6) {
      if (x <= x0 + 1 || x >= x1 - 1) continue;
      line(project(x, 0, zFar), project(x, 0, zNear));
    }
    const sFar = progress + zFar - PLAYER_Z;
    if (Math.abs(sFar / 28 - Math.round(sFar / 28)) < 0.01) line(a, b);
    ctx.strokeStyle = "#2b3a50";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const sNear = progress + zNear - PLAYER_Z;
    for (const side of [-1, 1]) {
      const x = side * HALF;
      if (x < x0 - 0.5 || x > x1 + 0.5) continue;
      const r = railRange(segLock, side);
      if (sNear < r[0] - 0.5 || sFar > r[1] + 0.5) continue;
      paintEdgeTrim(side, sNear, sFar, segLock);
    }
  }

  function paintCutZ(x, zFar, zNear) {
    const steps = 8;
    for (let i = 0; i < steps; i++) {
      const z0 = zFar + (zNear - zFar) * (i / steps);
      const z1 = zFar + (zNear - zFar) * ((i + 1) / steps);
      const a = project(x, 0, z0);
      const b = project(x, 0, z1);
      const aL = project(x, -12, z0);
      const bL = project(x, -12, z1);
      quad(a, b, bL, aL, "#334155");
    }
    const a = project(x, 0, zFar);
    const b = project(x, 0, zNear);
    const aL = project(x, -12, zFar);
    const bL = project(x, -12, zNear);
    ctx.beginPath();
    line(aL, bL);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    line(a, b);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function paintEdgeFace(z, x0, x1) {
    const tl = project(x0, 0, z);
    const tr = project(x1, 0, z);
    const br = project(x1, -12, z);
    const bl = project(x0, -12, z);
    quad(tl, tr, br, bl, "#334155");
    ctx.beginPath();
    line(tl, tr);
    line(tr, br);
    line(br, bl);
    line(bl, tl);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    line(tl, tr);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function paintEdgeLip(z, x0, x1) {
    ctx.beginPath();
    line(project(x0, 0, z), project(x1, 0, z));
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  function holeOf(p) {
    const start = p.kind === "gap" ? p.s - 14 : p.s - 20;
    const end = p.kind === "gap" ? p.s + 36 : p.s + 42;
    if (p.kind === "gap") return { start, end, x0: -HALF, x1: HALF };
    return p.lane > 0 ? { start, end, x0: -HALF, x1: 4 } : { start, end, x0: -4, x1: HALF };
  }

  function roadSpan() {
    return { lo: progress - 240, hi: progress + SEE + 40 };
  }

  // The outside quarter of a corner's square, past where the straight ends: the walkway's far end and its turn.
  function paintCornerCap(k) {
    const c = C.corners[k];
    const i = k;
    const x0 = c.dir < 0 ? 0 : -HALF;
    const x1 = c.dir < 0 ? HALF : 0;
    const zA = PLAYER_Z + (c.s - progress);
    const zB = zA + HALF;
    segLock = i;
    quad(project(x0, 0, zB), project(x1, 0, zB), project(x1, 0, zA), project(x0, 0, zA), GRATE);
    ctx.beginPath();
    for (let x = -HALF + 100 / 6; x < HALF - 1; x += 100 / 6) {
      if (x <= x0 + 1 || x >= x1 - 1) continue;
      line(project(x, 0, zB), project(x, 0, zA));
    }
    ctx.strokeStyle = "#2b3a50";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    paintEdgeTrim(-c.dir, c.s, c.s + HALF, i);
    const e0 = project(x0, 0, zB);
    const e1 = project(x1, 0, zB);
    quad(e0, e1, project(x1, 0, zB - 4), project(x0, 0, zB - 4), RAIL);
    ctx.beginPath();
    line(e0, e1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    segLock = -1;
  }

  function paintRoad() {
    const holes = C.pieces.filter((p) => p.kind === "gap" || p.kind === "drop").map(holeOf);
    paintBraces();
    const { lo, hi } = roadSpan();
    const marks = [lo, hi];
    for (let s = Math.ceil(lo / 28) * 28; s < hi; s += 28) marks.push(s);
    for (const hole of holes) marks.push(hole.start, hole.end);
    for (const c of C.corners) marks.push(c.s, c.s - HALF, c.s + HALF);
    const cuts = marks.filter((s) => s >= lo && s <= hi).sort((a, b) => a - b);
    const items = [];
    const v = view();
    const depth = (i, s) => projWorld(worldOf(s, 0, i), 0, v).cz;
    for (let k = 0; k < cuts.length - 1; k++) {
      const a = cuts[k];
      const b = cuts[k + 1];
      if (b - a < 0.5) continue;
      const i = segAt((a + b) / 2);
      items.push({ a, b, i, d: depth(i, (a + b) / 2) });
    }
    C.corners.forEach((c, k) => {
      if (c.s + HALF < lo || c.s > hi) return;
      items.push({ cap: k, d: depth(k, c.s + HALF / 2) + 0.01 });
    });
    items.sort((x, y) => y.d - x.d);
    for (const it of items) {
      if (it.cap != null) {
        paintCornerCap(it.cap);
        continue;
      }
      segLock = it.i;
      const { a, b } = it;
      const zA = PLAYER_Z + (b - progress);
      const zB = PLAYER_Z + (a - progress);
      const deck = deckAt((a + b) / 2);
      if (!deck) paintVoid(-HALF, HALF, zA, zB);
      else {
        if (deck.x0 > -HALF + 1) paintVoid(-HALF, deck.x0, zA, zB);
        if (deck.x1 < HALF - 1) paintVoid(deck.x1, HALF, zA, zB);
        paintDeck(deck.x0, deck.x1, zA, zB);
        if (deck.cut != null) paintCutZ(deck.cut, zA, zB);
      }
      for (const hole of holes) {
        if (Math.abs(a - hole.start) > 0.5) continue;
        const zEnd = PLAYER_Z + (hole.end - progress);
        if (zEnd < PLAYER_Z + SEE + 40) paintEdgeFace(zEnd, hole.x0, hole.x1);
      }
      segLock = -1;
    }
    for (const hole of holes) {
      const zStart = PLAYER_Z + (hole.start - progress);
      if (hole.end > lo && hole.start < hi) {
        segLock = segAt(hole.start);
        paintEdgeLip(zStart, hole.x0, hole.x1);
        segLock = -1;
      }
    }
    paintRails();
  }

  function railOpen(side, s) {
    if (inGapAt(s)) return false;
    const drop = dropAt(s);
    if (drop && ((drop.lane > 0 && side < 0) || (drop.lane < 0 && side > 0))) return false;
    return s < (C.length + 160);
  }

  // The stretches of one side's rail in sight, each on its own straight.
  function railRuns(side) {
    const { lo, hi } = roadSpan();
    const out = [];
    for (let i = 0; i < C.segs.length; i++) {
      const r = railRange(i, side);
      const a = Math.max(r[0], lo);
      const b = Math.min(r[1], hi);
      if (b > a) out.push({ i, a, b });
    }
    return out;
  }

  function paintRailLine(side, y, width) {
    ctx.beginPath();
    for (const run of railRuns(side)) {
      const pts = [];
      for (let s = run.a; ; s = Math.min(run.b, s + 14)) {
        pts.push(railOpen(side, s) ? projectOn(run.i, side * HALF, y, PLAYER_Z + (s - progress)) : null);
        if (s >= run.b) break;
      }
      polyline(pts);
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + 2.5;
    ctx.stroke();
    ctx.strokeStyle = RAIL;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function braceSpots(side) {
    const step = 78;
    const out = [];
    for (const run of railRuns(side)) {
      for (let s = Math.ceil(run.a / step) * step; s <= run.b; s += step) {
        if (!railOpen(side, s)) continue;
        out.push({ s, i: run.i, z: PLAYER_Z + (s - progress) });
      }
    }
    return out;
  }

  function paintBraces() {
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      const spots = braceSpots(side);
      const chords = {};
      for (const { s, i, z } of spots) {
        const low = projectOn(i, side * (HALF + 24), -24, z);
        const edgeA = projectOn(i, side * HALF, -2, z + 30);
        const edgeB = projectOn(i, side * HALF, -2, z - 30);
        (chords[i] = chords[i] || []).push(low);
        if (low.cz < NEAR) continue;
        ctx.beginPath();
        line(edgeA, low);
        line(low, edgeB);
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(3, low.s * 2.6);
        ctx.stroke();
        ctx.strokeStyle = RAIL;
        ctx.lineWidth = Math.max(1.6, low.s * 1.6);
        ctx.stroke();
      }
      ctx.beginPath();
      for (const k in chords) polyline(chords[k]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.strokeStyle = RAIL;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  function paintRails() {
    for (const side of [-1, 1]) {
      paintRailLine(side, 14, 2.6);
      for (const { i, z } of braceSpots(side)) {
        const foot = projectOn(i, side * HALF, 0, z);
        const top = projectOn(i, side * HALF, 30, z);
        if (foot.cz < NEAR) continue;
        ctx.beginPath();
        line(foot, top);
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(3, foot.s * 2.4);
        ctx.stroke();
        ctx.strokeStyle = RAIL;
        ctx.lineWidth = Math.max(1.6, foot.s * 1.4);
        ctx.stroke();
      }
      paintRailLine(side, 30, 4);
    }
  }

  function dropShadow(x, y, rx, ry) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(x, y + 3, Math.max(4, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const OVERHEAD = { high: 1, duct: 1, swing: 1 };

  // Pieces and stars beyond Squatch draw before him, those he has reached draw after him (so a bar he ducks under
  // passes in front of him), each list far to near, so nothing is ever painted over a thing in front of it.
  function thingsInView(near, band) {
    const list = [];
    const zO = band ? octoZ() : 0;
    const up = jumpH() >= STEP_TOP - 1;
    for (const p of C.pieces) {
      const z = PLAYER_Z + (p.s - progress);
      // A crate row he is up on draws under him.
      const far = z >= PLAYER_Z || p === onTop || (up && p.hop && z > PLAYER_Z - 40);
      if (gone.has(p.id) && !(p.id === barkId && barkT < 0.5)) continue;
      if (z > 55 && z < PLAYER_Z + SEE && (near ? !far : far)) list.push({ p, z });
    }
    for (const st of C.stars) {
      if (got.has(st)) continue;
      const z = PLAYER_Z + (st.s - progress);
      if (z >= 70 && z <= PLAYER_Z + SEE && (near ? z < PLAYER_Z : z >= PLAYER_Z)) list.push({ st, z });
    }
    for (const tr of treats) {
      if (tr.got) continue;
      const z = PLAYER_Z + (tr.s - progress);
      if (z >= 70 && z <= PLAYER_Z + SEE && (near ? z < PLAYER_Z : z >= PLAYER_Z)) list.push({ tr, z });
    }
    // Otis always draws behind Squatch: caught, he sits in his raised arms with the hands over him.
    if (!near && (otis === "chase" || otis === "catch" || otis === "together")) list.push({ dog: true, z: PLAYER_Z + (otis === "together" ? 8 : otisShown()) });
    // Band 1 is what is still farther off than the octopus, band 2 what has passed it (drawn over it).
    return list.filter((o) => !band || (band === 1 ? o.z >= zO : o.z < zO)).sort((a, b) => b.z - a.z);
  }

  function paintThings(near, band) {
    for (const o of thingsInView(near, band)) {
      if (o.st) paintWorldStar(o.st, o.z);
      else if (o.tr) paintWorldTreat(o.tr, o.z);
      else if (o.dog) paintOtis(o.z);
      else paintPiece(o.p, o.z);
    }
  }

  function paintWorldTreat(tr, z) {
    const q = project(tr.lane * LANE, tr.h, z);
    drawTreat(ctx, q.x, q.y, Math.max(5, q.s * 9), 0.35);
  }

  // Otis on the walkway: ahead in the chase (from behind, running away), beside him once they run together.
  function otisPlace(z) {
    const f = otisFeet();
    const up = otis === "catch" ? Math.max(0, Math.min(1, 1 - otisLead / 40)) : 0;
    const lx = otis === "together" ? laneX * LANE + otisSide * 30 : otisX * LANE * (1 - up) + laneX * LANE * up;
    const q = project(lx, f.h * (1 - up) + up * 30, z);
    const deck = project(lx, 0, z);
    // Running away he is drawn bigger the farther ahead he is, so he never shrinks to a speck.
    const sc = q.s * 0.3 * (otis === "together" ? 1 : 1.12 + 0.6 * Math.min(1, Math.max(0, z - PLAYER_Z) / 230));
    return { f, q, deck, sc };
  }

  // The leash: from the navy collar back to Squatch's hand, a slack curve. Points of it, in screen pixels.
  const LEASH_SAG = 26;
  function leashCurve(place) {
    const { q, sc } = place;
    const a = { x: q.x, y: q.y - 70 * sc };
    const hero = heroAt(jumpH());
    const b = { x: hero.x, y: hero.y - 52 * heroScale() };
    const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + LEASH_SAG };
    return { a, b, c };
  }

  // A forgiving target round Otis, as big as a finger needs, and a strip along his leash.
  function otisTapSpot() {
    const place = otisPlace(PLAYER_Z + otisShown());
    return { x: place.q.x, y: place.q.y - 50 * place.sc, hw: Math.max(48, 42 * place.sc) };
  }

  function tapsOtis(p) {
    const place = otisPlace(PLAYER_Z + otisShown());
    const { q, sc } = place;
    const hw = Math.max(48, 42 * sc);
    const top = q.y - Math.max(130 * sc, 100) - 14;
    const bottom = q.y + 16;
    if (Math.abs(p.x - q.x) <= hw && p.y >= top && p.y <= bottom) return true;
    const { a, b, c } = leashCurve(place);
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const x = (1 - u) * (1 - u) * a.x + 2 * u * (1 - u) * c.x + u * u * b.x;
      const y = (1 - u) * (1 - u) * a.y + 2 * u * (1 - u) * c.y + u * u * b.y;
      if (Math.hypot(p.x - x, p.y - y) <= 26) return true;
    }
    return false;
  }

  function paintLeash(place) {
    if (leashA <= 0.01) return;
    const { a, b, c } = leashCurve(place);
    const w = Math.max(3, place.sc * 5);
    ctx.save();
    ctx.globalAlpha = leashA;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(c.x, c.y, b.x, b.y);
    ctx.lineCap = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + 3;
    ctx.stroke();
    ctx.strokeStyle = LEASH;
    ctx.lineWidth = w;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(a.x, a.y, w * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = LEASH_CLIP;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  function paintOtis(z) {
    const place = otisPlace(z);
    const { f, q, deck, sc } = place;
    dropShadow(deck.x, deck.y - 2, sc * 26 * (1 - f.air * 0.3), sc * 7);
    const sniff = sniffing();
    const still = sniff || phase !== "play";
    otisPose.run = playTime * GALLOP_HZ;
    otisPose.go = still ? 0 : 1;
    otisPose.air = f.air > 0.05 ? Math.min(1, f.air * 1.6) : 0;
    otisPose.crouch = Math.max(f.crouch, sniff ? 0.45 : 0);
    otisPose.wag = Math.sin(playTime * 14) * 6;
    otisPose.bark = otis === "together" && barkT < 0.4;
    drawOtisBack(ctx, q.x, q.y, sc, otisPose);
    if (otis === "chase") paintLeash(place);
    otisHead.x = q.x;
    otisHead.y = q.y - 88 * sc;
    otisHead.s = sc;
  }
  const otisHead = { x: 0, y: 0, s: 1 };
  const otisPose = { run: 0, go: 0, air: 0, crouch: 0, wag: 0, bark: false };

  function paintPiece(p, z) {
    const wob = wobble[p.group || p.id] || 0;
    ctx.save();
    if (p.id === barkId && barkT < 0.5) {
      // Barked away: it lifts off the walkway, tumbles and fades.
      const u = barkT / 0.5;
      const c = project(p.kind === "block" ? (p.lane + ((p.span || 1) - 1) / 2) * LANE : 0, 12, z);
      ctx.globalAlpha = 1 - u;
      ctx.translate(c.x, c.y - u * 140);
      ctx.rotate(u * 1.4);
      ctx.translate(-c.x, -c.y);
    }
    if (wob > 0) {
      const c = project(0, 12, z);
      ctx.translate(c.x, c.y);
      ctx.rotate(Math.sin(wob * 40) * 0.08);
      ctx.translate(-c.x, -c.y);
    }
    if (OVERHEAD[p.kind]) paintBarShadow(z);
    else if (p.kind !== "gap" && p.kind !== "drop") {
      const deck = project(p.lane ? p.lane * LANE : 0, 0, z);
      dropShadow(deck.x, deck.y, Math.max(10, deck.s * 16), Math.max(4, deck.s * 5));
    }
    if (p.kind === "low") paintFloorPipe(z);
    else if (p.kind === "crate") paintCargo(z);
    else if (p.kind === "block") paintBlock(z, p.lane, p.span || 1);
    else if (p.kind === "high") paintOverhead(z);
    else if (p.kind === "duct") paintDuct(z);
    else if (p.kind === "swing") paintSwing(z);
    else if (p.kind === "boost" && boostable()) paintBoost(z, p.lane);
    ctx.restore();
  }

  // The hatch door and the last obstacle on screen, as boxes, while both are in view.
  function endViewNow() {
    const zW = hatchZ();
    const lastP = C.pieces.filter((p) => p.kind !== "boost").slice(-1)[0];
    const zP = PLAYER_Z + (lastP.s - progress);
    if (zW > PLAYER_Z + SEE + 40 || zW < 60 || zP < 55 || zP > PLAYER_Z + SEE) return null;
    const box = (pts) => {
      const q = pts.filter((p) => p.cz >= NEAR);
      return q.length ? [Math.min(...q.map((p) => p.x)), Math.min(...q.map((p) => p.y)), Math.max(...q.map((p) => p.x)), Math.max(...q.map((p) => p.y))] : null;
    };
    const wall = box([project(-HALF - 6, 0, zW), project(HALF + 6, 0, zW), project(HALF + 6, 104, zW), project(-HALF - 6, 104, zW)]);
    const pieces = pieceBoxes(lastP).map((b) => {
      const pts = [];
      for (const x of [b[0], b[1]]) for (const y of [b[2], b[3]]) for (const dz of [b[4], b[5]]) pts.push(project(x, y, zP + dz));
      return box(pts);
    }).filter(Boolean);
    return { door: wall, piece: pieces, id: lastP.id, run: zW - zP };
  }

  const cornerLanes = new Map();
  function cornerLane(c) {
    if (cornerLanes.has(c)) return cornerLanes.get(c);
    const lane = cornerCueLane(C.pieces, c);
    // FOREVER builds as he goes: keep the answer once the track past the bend is built.
    const last = C.pieces[C.pieces.length - 1];
    if (last && last.s > c.s + STAR_LEAD) cornerLanes.set(c, lane);
    return lane;
  }

  // How close (screen px) the nearest star comes to the picture of any piece in view; below 0 they overlap.
  function starGapNow() {
    const box = (pts) => {
      const q = pts.filter((p) => p.cz >= NEAR);
      if (!q.length) return null;
      return [Math.min(...q.map((p) => p.x)), Math.min(...q.map((p) => p.y)), Math.max(...q.map((p) => p.x)), Math.max(...q.map((p) => p.y))];
    };
    const things = thingsInView(false).concat(thingsInView(true));
    const pieces = [];
    const stars = [];
    for (const o of things) {
      if (o.st) {
        const p = project(o.st.lane * LANE, o.st.h, o.z);
        const r = starRadius(p.s, (o.st.n || 1) > 1);
        stars.push({ id: o.st.s + ":" + o.st.lane, b: [p.x - r, p.y - r, p.x + r, p.y + r] });
      } else if (o.p.kind === "boost") {
        const p = project(o.p.lane * LANE, 16, o.z);
        if (p.cz >= NEAR && boostable()) pieces.push({ id: o.p.id, b: boostScreenBox(p.x, p.y, p.s) });
      } else {
        for (const b of pieceBoxes(o.p)) {
          const pts = [];
          for (const x of [b[0], b[1]]) for (const y of [b[2], b[3]]) for (const dz of [b[4], b[5]]) pts.push(project(x, y, o.z + dz));
          const bb = box(pts);
          if (bb) pieces.push({ id: o.p.id, b: bb });
        }
      }
    }
    let gap = Infinity;
    let pair = null;
    const onScreen = (b) => b[2] > 0 && b[0] < V.w && b[3] > 0 && b[1] < V.h;
    for (const s of stars) {
      if (!onScreen(s.b)) continue;
      for (const p of pieces) {
        if (!onScreen(p.b)) continue;
        const d = Math.max(s.b[0] - p.b[2], p.b[0] - s.b[2], s.b[1] - p.b[3], p.b[1] - s.b[3]);
        if (d < gap) {
          gap = d;
          pair = s.id + "/" + p.id;
        }
      }
    }
    return { gap, pair };
  }

  // The dark band on the floor right under a bar: the bar's own shadow, so its depth reads.
  function paintBarShadow(z) {
    quad(project(-HALF, 0, z + 10), project(HALF, 0, z + 10), project(HALF, 0, z - 10), project(-HALF, 0, z - 10), "rgba(0, 0, 0, 0.55)");
  }

  // A grey leg from the floor up to a bar: the gap under the bar shows between the legs.
  function paintLeg(x, z, top) {
    const foot = project(x, 0, z);
    const head = project(x, top, z);
    if (foot.cz < NEAR) return;
    ctx.beginPath();
    line(foot, head);
    ctx.lineCap = "butt";
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(5, foot.s * 4.2);
    ctx.stroke();
    ctx.strokeStyle = RAIL;
    ctx.lineWidth = Math.max(3, foot.s * 2.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y, Math.max(4, foot.s * 3.2), Math.max(2, foot.s * 1.2), 0, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  }

  function deckSpan(z) {
    const left = project(-HALF + 2, 0, z);
    const right = project(HALF - 2, 0, z);
    return { left, right, span: Math.max(8, right.x - left.x), y: (left.y + right.y) / 2 };
  }

  function paintFloorPipe(z) {
    const topL = project(-HALF + 4, PIPE_TOP, z);
    const botL = project(-HALF + 4, 0, z);
    const topR = project(HALF - 4, PIPE_TOP, z);
    const h = Math.max(6, botL.y - topL.y);
    const x = topL.x;
    const w = Math.max(8, topR.x - topL.x);
    ctx.beginPath();
    ctx.roundRect(x, topL.y, w, h, h * 0.5);
    ctx.fillStyle = DANGER;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, topL.y + h * 0.5, h * 0.34, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#991b1b";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + w, topL.y + h * 0.5, h * 0.34, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function barBox(x0, x1, z) {
    return [project(x0, BEAM_TOP, z), project(x1, BEAM_TOP, z), project(x1, BEAM_BOTTOM, z), project(x0, BEAM_BOTTOM, z)];
  }

  function strokePoly(pts, width) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) line(pts[i], pts[(i + 1) % pts.length]);
    ctx.lineCap = "round";
    ctx.lineWidth = width;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  // A low beam on two legs, its underside at head height.
  function paintOverhead(z) {
    paintLeg(-HALF - 3, z, BEAM_TOP);
    paintLeg(HALF + 3, z, BEAM_TOP);
    const b = barBox(-HALF - 7, HALF + 7, z);
    quad(b[0], b[1], b[2], b[3], DANGER);
    const under = [project(-HALF - 7, BEAM_BOTTOM + 3, z), project(HALF + 7, BEAM_BOTTOM + 3, z), b[2], b[3]];
    quad(under[0], under[1], under[2], under[3], "#7f1d1d");
    strokePoly(b, 4);
  }

  function paintCargo(z) {
    const frontL = project(-HALF + 10, PIPE_TOP, z);
    const frontR = project(HALF - 10, PIPE_TOP, z);
    const backL = project(-HALF + 16, PIPE_TOP, z + 26);
    const backR = project(HALF - 16, PIPE_TOP, z + 26);
    const deckL = project(-HALF + 10, 0, z);
    const deckR = project(HALF - 10, 0, z);
    ctx.beginPath();
    ctx.moveTo(backL.x, backL.y);
    ctx.lineTo(backR.x, backR.y);
    ctx.lineTo(frontR.x, frontR.y);
    ctx.lineTo(frontL.x, frontL.y);
    ctx.closePath();
    ctx.fillStyle = "#991b1b";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(frontL.x, frontL.y);
    ctx.lineTo(frontR.x, frontR.y);
    ctx.lineTo(deckR.x, deckR.y);
    ctx.lineTo(deckL.x, deckL.y);
    ctx.closePath();
    ctx.fillStyle = DANGER;
    ctx.fill();
    ctx.stroke();
    const band = (frontL.y + deckL.y) / 2;
    ctx.beginPath();
    ctx.moveTo(frontL.x, band);
    ctx.lineTo(frontR.x, band + (frontR.y - frontL.y));
    ctx.strokeStyle = "#7f1d1d";
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // A round duct across the walkway, held up on two legs, with rings round it.
  function paintDuct(z) {
    paintLeg(-HALF - 3, z, BEAM_TOP - 2);
    paintLeg(HALF + 3, z, BEAM_TOP - 2);
    const b = barBox(-HALF - 8, HALF + 8, z);
    const h = Math.max(6, b[3].y - b[0].y);
    const x = b[0].x;
    const w = Math.max(10, b[1].x - b[0].x);
    ctx.beginPath();
    ctx.roundRect(x, b[0].y, w, h, h * 0.5);
    ctx.fillStyle = DANGER;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "#7f1d1d";
    ctx.fillRect(x + h * 0.4, b[0].y + h * 0.7, w - h * 0.8, h * 0.18);
    ctx.strokeStyle = "#7f1d1d";
    ctx.lineWidth = Math.max(2, h * 0.14);
    ctx.beginPath();
    for (const f of [0.22, 0.5, 0.78]) {
      ctx.moveTo(x + w * f, b[0].y + 2);
      ctx.lineTo(x + w * f, b[0].y + h - 2);
    }
    ctx.stroke();
  }

  // An arm on a post at the left edge, sweeping back and forth across the walkway at head height.
  function paintSwing(z) {
    paintLeg(-HALF - 3, z, BEAM_TOP + 10);
    const ang = (0.5 + 0.5 * Math.sin(playTime * 2.6)) * 0.22;
    const len = HALF * 2 + 2;
    const ex = -HALF - 3 + Math.cos(ang) * len;
    const ez = z + Math.sin(ang) * len;
    const pts = [project(-HALF - 3, BEAM_TOP, z), project(ex, BEAM_TOP, ez), project(ex, BEAM_BOTTOM, ez), project(-HALF - 3, BEAM_BOTTOM, z)];
    quad(pts[0], pts[1], pts[2], pts[3], DANGER);
    const mid = [project(-HALF - 3, BEAM_BOTTOM + 3, z), project(ex, BEAM_BOTTOM + 3, ez), pts[2], pts[3]];
    quad(mid[0], mid[1], mid[2], mid[3], "#7f1d1d");
    strokePoly(pts, 4);
    const pivot = project(-HALF - 3, (BEAM_TOP + BEAM_BOTTOM) / 2, z);
    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, Math.max(4, pivot.s * 4), 0, Math.PI * 2);
    ctx.fillStyle = RAIL;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  function paintBoost(z, lane) {
    const p = project(lane * LANE, 16, z);
    const s = Math.max(16, p.s * 22);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(s * 0.7, 0);
    ctx.lineTo(-s * 0.2, s * 0.38);
    ctx.lineTo(-s * 0.2, -s * 0.38);
    ctx.closePath();
    ctx.fillStyle = "#f7f8fb";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-s * 0.55, -s * 0.16, s * 0.34, s * 0.32);
    ctx.strokeRect(-s * 0.55, -s * 0.16, s * 0.34, s * 0.32);
    ctx.fillStyle = "#8b97a3";
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, s * 0.16);
    ctx.lineTo(-s * 0.85, s * 0.34);
    ctx.lineTo(-s * 0.85, -s * 0.34);
    ctx.lineTo(-s * 0.55, -s * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function paintBlock(z, lane, span) {
    const x0 = lane * LANE - LANE * 0.46;
    const x1 = (lane + span - 1) * LANE + LANE * 0.46;
    const left = project(x0, 0, z);
    const right = project(x1, 0, z);
    const top = project(x0, 98, z);
    const w = Math.max(8, right.x - left.x);
    const h = Math.max(8, left.y - top.y);
    ctx.beginPath();
    ctx.roundRect(left.x, top.y, w, h, 4);
    ctx.fillStyle = DANGER;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#7f1d1d";
    ctx.fillRect(left.x, top.y + h * 0.33, w, h * 0.16);
    ctx.fillRect(left.x, top.y + h * 0.66, w, h * 0.16);
    ctx.strokeRect(left.x, top.y, w, h);
  }

  function paintWorldStar(star, z) {
    const p = project(star.lane * LANE, star.h, z);
    const big = (star.n || 1) > 1;
    const r = starRadius(p.s, big);
    if (big) {
      const core = Math.max(8, p.s * 16);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(143, 220, 255, 0.4)";
      ctx.fill();
      paintStar(p.x, p.y, core);
    } else paintStar(p.x, p.y, r);
  }

  function suitLimb(x0, y0, x1, y1, x2, y2, w) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + 3.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = SUIT;
    ctx.lineWidth = w;
    ctx.stroke();
  }

  function heroScale() {
    return HERO_K * cam().sNear;
  }

  function hatPop() {
    if (phase !== "play" || lastHit <= 0) return { x: 0, y: 0, spin: 0 };
    const u = (playTime - lastHit) / 0.6;
    if (u <= 0 || u >= 1) return { x: 0, y: 0, spin: 0 };
    return {
      x: Math.sin(u * Math.PI * 2) * 12,
      y: -Math.sin(u * Math.PI) * 32,
      spin: u < 0.72 ? u * Math.PI * 5 : (1 - u) * Math.PI,
    };
  }

  const mix = (a, b, t) => a + (b - a) * t;
  const mixP = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });

  // One limb's three points (hip/shoulder, knee/elbow, foot/hand) for a pose: run (k is the stride, -1..1),
  // tuck (in the air) and slide (ducking: low, one leg out along the floor, arms out for balance).
  function legPose(side, k, air, crouch) {
    const p = side < 0 ? k : -k;
    const up = Math.max(0, p);
    const run = {
      hip: { x: side * 5, y: -17 },
      knee: { x: side * (6.5 + up), y: -8.5 - up * 3 },
      foot: { x: side * (5 + up), y: p > 0 ? -2 - up * 10 : p * 1.5 },
    };
    const tuck = { hip: { x: side * 5, y: -17 }, knee: { x: side * 9, y: -15 }, foot: { x: side * 6.5, y: -7 } };
    const slide = side < 0
      ? { hip: { x: -5, y: -7 }, knee: { x: -14, y: -4.5 }, foot: { x: -23, y: -1.5 } }
      : { hip: { x: 5, y: -7 }, knee: { x: 13, y: -12 }, foot: { x: 10, y: -0.5 } };
    const out = {};
    for (const j of ["hip", "knee", "foot"]) out[j] = mixP(mixP(run[j], tuck[j], air), slide[j], crouch);
    out.lift = mix(up, 0, Math.max(air, crouch));
    out.lying = side < 0 ? crouch : 0;
    return out;
  }

  function armPose(side, k, air, crouch, raise) {
    const q = side < 0 ? -k : k;
    const back = Math.max(0, q);
    const fwd = Math.max(0, -q);
    const shY = mix(-40, -16, crouch);
    const run = {
      sh: { x: side * 12, y: -40 },
      el: { x: side * (15.5 + back), y: -32 + fwd * -5 },
      hand: { x: side * (14 + back * 3), y: -26 + back * 2 - fwd * 17 },
    };
    const tuck = { sh: { x: side * 12, y: -40 }, el: { x: side * 18, y: -45 }, hand: { x: side * 20, y: -55 } };
    const slide = side < 0
      ? { sh: { x: -12, y: shY }, el: { x: -20, y: -17 }, hand: { x: -27, y: -14 } }
      : { sh: { x: 12, y: shY }, el: { x: 17, y: -13 }, hand: { x: 18, y: -2.5 } };
    const cheer = { sh: { x: side * 12, y: -40 }, el: { x: side * 17, y: -58 }, hand: { x: side * 18, y: -84 } };
    const out = {};
    for (const j of ["sh", "el", "hand"]) out[j] = mixP(mixP(mixP(run[j], tuck[j], air), slide[j], crouch), cheer[j], raise);
    return out;
  }

  function paintBoot(x, y, lift, lying) {
    const rx = 3.6 + lift * 1.2 + lying * 1.2;
    const ry = 2.2 + lift * 1.4 - lying * 0.3;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = SUIT;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    if (lift > 0.25) {
      ctx.beginPath();
      ctx.ellipse(x, y + ry * 0.25, rx * 0.72, ry * 0.55, 0, 0, Math.PI * 2);
      ctx.fillStyle = BOOT_SOLE;
      ctx.fill();
    }
  }

  // The back of his locked head (squatch-art.js): the same fuzzy brown outline, the ears where the front view has
  // them, shaggy tufts and darker strands of fur, and his sunglasses' arms running back over his ears.
  function drawSquatchBackHead(cx, cy, r) {
    const u = r / 13.8;
    ctx.save();
    ctx.translate(cx, cy);
    const n = 17;
    const ry = r * 0.93;
    const lump = [1, 0.55, 1.25, 0.7, 1.1, 0.5, 1.3, 0.8, 1.0, 0.6, 1.35, 0.75, 1.15, 0.55, 1.4, 0.85, 1.2];
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      const px = Math.cos(a) * r * 0.94;
      const py = Math.sin(a) * ry * 0.94;
      if (i === 0) {
        ctx.moveTo(px, py);
        continue;
      }
      const m = -Math.PI / 2 + ((i - 0.5) / n) * Math.PI * 2;
      const out = 1 + 0.2 * lump[(i - 1) % n];
      ctx.quadraticCurveTo(Math.cos(m) * r * out, Math.sin(m) * ry * out, px, py);
    }
    ctx.closePath();
    ctx.fillStyle = SQUATCH_FUR;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.4, r * 0.45, r * 0.28, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 236, 214, 0.16)";
    ctx.fill();
    // Layers of shaggy fur: rows of small scallops, each row a little wider lower down.
    ctx.beginPath();
    for (const [fx, fy] of [[-0.38, -0.42], [0.18, -0.5], [-0.62, 0.04], [-0.08, -0.04], [0.48, -0.06], [-0.34, 0.44], [0.24, 0.4]]) {
      const x0 = fx * r;
      const y0 = fy * r;
      const w = r * 0.3;
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + w * 0.5, y0 + w * 0.6, x0 + w, y0);
    }
    ctx.strokeStyle = SQUATCH_LOOK.dark;
    ctx.lineJoin = "round";
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.beginPath();
    for (const [tx, ty, dx, dy] of [[-0.18, -0.9, -0.12, -0.32], [0.1, -0.93, 0.14, -0.34], [-0.98, 0.42, -0.28, 0.12], [0.98, 0.42, 0.28, 0.12], [-0.3, 0.86, -0.08, 0.3], [0.22, 0.88, 0.1, 0.3]]) {
      const bx = tx * r;
      const by = ty * r;
      const w = r * 0.12;
      const ax = Math.abs(dy) > Math.abs(dx) ? w : 0;
      const ay = ax ? 0 : w;
      ctx.moveTo(bx - ax, by - ay);
      ctx.lineTo(bx + dx * r, by + dy * r);
      ctx.lineTo(bx + ax, by + ay);
    }
    ctx.fillStyle = SQUATCH_FUR;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = INK;
    ctx.lineJoin = "round";
    ctx.stroke();
    // His ears as the locked front has them (radius 3.4 on a head 13.8 round, the locked ear colour), seen from
    // behind: tipped back a little, coming out of the fur, and kept inside the helmet glass.
    for (const side of [-1, 1]) {
      const ex = side * r * 0.95;
      const ey = r * 0.02;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.4 * u, 3.9 * u, side * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = SQUATCH_EAR;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.4 * u, 3.9 * u, side * 0.35, side > 0 ? Math.PI * 0.55 : -Math.PI * 0.45, side > 0 ? Math.PI * 1.45 : Math.PI * 0.45);
      ctx.strokeStyle = SQUATCH_FUR;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // The sunglasses' arm: a thin dark line from the front, over the top of the ear, tucking in behind it.
      ctx.beginPath();
      ctx.moveTo(side * r * 1.2, -r * 0.2);
      ctx.quadraticCurveTo(side * r * 1.02, -r * 0.36, side * r * 0.78, -r * 0.06);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.lineCap = "round";
      ctx.stroke();
    }
    ctx.restore();
  }

  // Squatch in his suit from behind: white suit with a waist ring and backpack, the round glass helmet with the back
  // of his brown head in it (his locked head, brown fur and ears), and his own top hat on the helmet.
  function drawSuitBack(x, y, sc, o) {
    const k = o.run == null ? 0 : Math.sin(o.run);
    const air = o.air || 0;
    const crouch = o.crouch || 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(o.lean || 0);
    const flip = o.flip == null ? 1 : o.flip;
    const sq = o.squash || 0;
    ctx.scale(sc * flip * (1 + sq * 0.5), sc * (1 - sq + (o.stretch || 0)));
    if (o.boost > 0) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineCap = "round";
      for (let i = 0; i < 10; i++) {
        const side = i % 2 ? 1 : -1;
        const row = i >> 1;
        const flick = 0.75 + 0.25 * Math.sin(playTime * 31 + i * 1.7);
        const y0 = -46 + row * 13;
        const len = (34 + row * 7) * flick * o.boost;
        ctx.beginPath();
        ctx.moveTo(side * (17 + (row === 4 ? 0 : 2)), y0);
        ctx.lineTo(side * (17 + len), y0 + len * 0.28);
        ctx.globalAlpha = 0.92 * o.boost;
        ctx.lineWidth = row % 2 ? 3 : 4.2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    const still = Math.max(air, crouch);
    ctx.translate(0, -Math.abs(k) * 2.2 * (1 - still));
    const legs = [-1, 1].map((side) => legPose(side, k, air, crouch));
    legs.sort((a, b) => a.lift - b.lift);
    for (const l of legs) {
      suitLimb(l.hip.x, l.hip.y, l.knee.x, l.knee.y, l.foot.x, l.foot.y, 5);
      paintBoot(l.foot.x, l.foot.y, l.lift, l.lying);
    }
    const hipY = mix(-15, -4, crouch);
    const shY = mix(-44, -18, crouch);
    const arms = [-1, 1].map((side) => armPose(side, k, air, crouch, side < 0 ? o.armL || 0 : o.armR || 0));
    for (const a of arms) if (a.hand.y < a.sh.y - 2) suitLimb(a.sh.x, a.sh.y, a.el.x, a.el.y, a.hand.x, a.hand.y, 4);
    ctx.beginPath();
    ctx.roundRect(-12.5, shY - 1, 25, hipY - shY + 3, 9);
    ctx.fillStyle = SUIT;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, hipY - 1, 11, 2.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = SUIT_SHADE;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const packH = (hipY - shY) * 0.72;
    ctx.beginPath();
    ctx.roundRect(-9.5, shY + 1.5, 19, packH, 4);
    ctx.fillStyle = PACK;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, shY + 1.5 + packH * 0.32);
    ctx.lineTo(5, shY + 1.5 + packH * 0.32);
    ctx.moveTo(-5, shY + 1.5 + packH * 0.55);
    ctx.lineTo(5, shY + 1.5 + packH * 0.55);
    ctx.strokeStyle = SEAM;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    for (const a of arms) {
      if (a.hand.y < a.sh.y - 2) continue;
      suitLimb(a.sh.x, a.sh.y, a.el.x, a.el.y, a.hand.x, a.hand.y, 4);
    }
    for (const a of arms) {
      ctx.beginPath();
      ctx.arc(a.hand.x, a.hand.y, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = GLOVE;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    const headY = mix(HEAD_Y, SLIDE_HEAD_Y, crouch) + air * -1;
    ctx.beginPath();
    ctx.ellipse(0, headY + HELMET_R - 0.5, 11.5, 3.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = SUIT_SHADE;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, headY, HELMET_R, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(186, 220, 242, 0.28)";
    ctx.fill();
    ctx.save();
    ctx.clip();
    if (o.glance) {
      ctx.translate(-4, headY);
      ctx.rotate(-0.7);
      drawSquatchHead(ctx, 2, 0, HEAD_R + 2);
      ctx.scale(13 / 13.8, 13 / 13.8);
      drawPiece(ctx, "shades", 0, 3.1, 20);
    } else drawSquatchBackHead(0, headY, HEAD_R);
    ctx.restore();
    // The glass: a soft rim of light just inside the ring and a bright glare top left, so the head reads inside.
    ctx.beginPath();
    ctx.arc(0, headY, HELMET_R - 1.4, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, headY, HELMET_R, 0, Math.PI * 2);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, headY, HELMET_R - 3.2, -2.55, -1.75);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, headY, HELMET_R - 3.2, -1.5, -1.3);
    ctx.stroke();
    if (o.hat !== false) {
      ctx.save();
      ctx.translate(o.hatX || 0, headY - HAT_UP + (HAT_W * 0.95) / 2 + (o.hatY || 0));
      ctx.rotate(o.hatSpin || 0);
      drawPiece(ctx, "tophat", 0, 0, HAT_W);
      ctx.restore();
    }
    ctx.restore();
  }

  function caught() {
    return phase === "grab" || phase === "lose";
  }

  function heroPose() {
    const h = jumpH();
    const since = playTime - lastHit;
    const stumLen = bumping() ? BUMP.len : 0.45;
    const stum = phase === "play" && lastHit > 0 && since < stumLen ? 1 - since / stumLen : 0;
    const pop = hatPop();
    const air = jumpT > 0 ? Math.min(1, Math.sin(Math.min(1, 1 - jumpT / JUMP_T) * Math.PI) * 1.8) : fallV > 0 ? 0.7 : 0;
    return {
      h,
      stum,
      run: caught() ? 0.5 : stride,
      air,
      crouch: jumpT <= 0 ? duckVis : 0,
      lean: (lane - laneX) * 0.45 + Math.sin(stum * Math.PI * 3) * 0.26 * stum,
      squash: (landT / LAND) * 0.14 + stum * 0.12,
      stretch: jumpT > JUMP_T - 0.12 ? 0.1 : 0,
      glance: caught() || playTime % 8 > 7.4 || stum > 0,
      boost: caught() ? 0 : boostLevel(),
      hat: !caught() || grabT < GRAB_TAKE,
      hatX: pop.x,
      hatY: pop.y,
      hatSpin: pop.spin,
      armL: phase === "catch" ? 1 : 0,
      armR: phase === "catch" ? 1 : 0,
    };
  }

  function heroAt(h) {
    return projCam(laneX * LANE, h, PLAYER_Z);
  }

  function cornerPath(c, i0) {
    ctx.beginPath();
    let on = false;
    const x = cornerLane(c) * LANE;
    const a = C.segs[i0];
    const b = C.segs[i0 + 1];
    // In a lane off the middle the two straights' lane lines meet at the bend's corner point, not on it.
    const bend = b ? { x: b.ox + a.rx * x + b.rx * x, z: b.oz + a.rz * x + b.rz * x } : null;
    const reach = Math.abs(x);
    const pts = [];
    let bent = !bend;
    for (let s = Math.max(c.s - 40, progress + 30); s <= c.s + 260; s += 20) {
      if (s < c.s - reach) {
        pts.push(worldOf(s, x, i0));
        continue;
      }
      if (!bent) {
        pts.push(bend);
        bent = true;
      }
      if (s > c.s + reach) pts.push(worldOf(s, x, i0 + 1));
    }
    for (const wp of pts) {
      const p = projWorld(wp, 1);
      if (p.cz < NEAR) {
        on = false;
        continue;
      }
      if (on) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
      on = true;
    }
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
  }

  // The bend glows pale blue while its swipe window is open (pulsing: now is the time). A good swipe makes it
  // solid with a quick flash, and a pale-blue ring pulses at his feet as he snaps round. Too early or too late
  // flashes the bend red.
  function nextStarLane() {
    for (const st of C.stars) if (!got.has(st) && st.s > progress + 10 && st.s < progress + 700) return st.lane;
    return null;
  }

  function turnCueNow(glow) {
    if (cueT < CUE_LEN && cue) return cue;
    const c = C.corners[turned];
    if (phase === "play" && c && turnQueued === turned && c.s - progress > 0) return "locked";
    return glow === "turn" ? "open" : "";
  }

  function paintCornerCue(glow) {
    if (phase !== "play") return;
    const c = C.corners[turned];
    const fade = Math.max(0, 1 - cueT / CUE_LEN);
    ctx.save();
    if (c && turnQueued === turned && c.s - progress > 0) {
      cornerPath(c, turned);
      ctx.strokeStyle = "#8fdcff";
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = 11 + (cue === "good" ? 12 * fade : 0);
      ctx.stroke();
    } else if (glow === "turn") {
      cornerPath(c, turned);
      ctx.strokeStyle = "#8fdcff";
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(playTime * 7);
      ctx.lineWidth = 9;
      ctx.stroke();
    }
    if (fade > 0 && (cue === "early" || cue === "late")) {
      const at = cue === "late" ? lateCorner : c;
      if (at) {
        cornerPath(at, cue === "late" ? turned - 1 : turned);
        ctx.strokeStyle = DANGER;
        ctx.globalAlpha = fade;
        ctx.lineWidth = 12;
        ctx.stroke();
      }
    }
    if (ringT > 0) {
      const u = 1 - ringT / RING;
      const deck = heroAt(0);
      const sc = heroScale();
      ctx.beginPath();
      ctx.ellipse(deck.x, deck.y - 2, sc * (24 + 46 * u), sc * (7 + 13 * u), 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#8fdcff";
      ctx.globalAlpha = 1 - u;
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintSquatch() {
    if (phase === "ending" || phase === "win") return;
    const pose = heroPose();
    const feet = heroAt(pose.h);
    const deck = heroAt(0);
    const sc = heroScale();
    const air = pose.h / JUMP_H;
    dropShadow(deck.x, deck.y - 2, sc * (22 + pose.crouch * 8) * (1 - air * 0.45), sc * 6 * (1 - air * 0.45));
    drawSuitBack(feet.x, feet.y + 1 + pose.stum * 8, sc, pose);
  }

  function octoArm(x0, y0, cx, cy, x1, y1, w) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.lineCap = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + 6;
    ctx.stroke();
    ctx.strokeStyle = PINK;
    ctx.lineWidth = w;
    ctx.stroke();
  }

  // The locked octopus (spacesuit-parkour-art.js drawMiniOctopus) seen from behind: pink head in the round
  // helmet, white suit and collar, the same little top hat. It scrambles: four lower tentacles run in turn,
  // and the two upper ones pump forward, reaching for Squatch.
  function drawOctoBack(o) {
    const ph = o.ph || 0;
    const hunch = o.hunch || 0;
    for (let i = 0; i < 4; i++) {
      const bx = [-15, -5, 5, 15][i];
      const f = ph + (i % 2 ? Math.PI : 0) + (i < 2 ? 0 : 0.5);
      const lift = Math.max(0, Math.sin(f));
      octoArm(bx, -8, bx * 1.8, 8 - lift * 8, bx * 2.6 + Math.cos(f) * 6, 18 - lift * 13, 8);
    }
    for (const side of [-1, 1]) {
      const tip = side < 0 ? o.tipL : o.tipR;
      if (side > 0 && o.skipRight) continue;
      octoArm(side * 16, -22, side * 46 + (tip.x - side * 46) * 0.3, -30 + (tip.y + 30) * 0.4, tip.x, tip.y, 9);
    }
    ctx.beginPath();
    ctx.roundRect(-22 - hunch * 2, -28, 44 + hunch * 4, 22, 5);
    ctx.fillStyle = "#f7f8fb";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    const headY = -58 + hunch * 7;
    ctx.beginPath();
    ctx.arc(0, headY, 32, 0, Math.PI * 2);
    ctx.fillStyle = PINK;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, headY, 40, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(186, 220, 242, 0.18)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, headY, 33, -1.2, -0.5);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -24, 28, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f7f8fb";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    const hatY = (o.hatLift || 0) - hunch * 7;
    ctx.fillStyle = "#111318";
    ctx.fillRect(-7, -112 - hatY, 14, 8);
    ctx.strokeRect(-7, -112 - hatY, 14, 8);
    ctx.fillStyle = "#1a1c22";
    ctx.fillRect(-6, -132 - hatY, 12, 24);
    ctx.strokeRect(-6, -132 - hatY, 12, 24);
    ctx.fillStyle = "#f4f7fb";
    ctx.fillRect(-6, -112 - hatY, 12, 5);
  }

  function octoSurge() {
    return Math.max(0, Math.min(1, (165 - Math.max(24, chase + knock)) / 115));
  }

  // Every 2.5 to 5 seconds it lunges for him, some lunges harder than others, then drops back.
  function octoLunge() {
    if (phase !== "play") return 0;
    const u = (playTime - lungeAt) / lungeLen;
    return u >= 0 && u < 1 ? lungeAmp * Math.sin(u * Math.PI) : 0;
  }

  function octoTips(x, y, sc, reach, aim, ph) {
    const local = (p) => ({ x: (p.x - x) / sc, y: (p.y - y) / sc });
    return [-1, 1].map((side) => {
      const r = { x: side * 50, y: -44 + Math.sin(ph + (side < 0 ? 0 : Math.PI)) * 8 };
      if (!aim) return r;
      const pump = side < 0 ? Math.sin(ph) : -Math.sin(ph);
      const k = Math.max(0, Math.min(1, reach * (0.62 + 0.38 * pump)));
      const t = local(side < 0 ? aim.l : aim.r);
      return { x: r.x + (t.x - r.x) * k, y: r.y + (t.y - r.y) * k };
    });
  }

  // Its normal size: the size it runs at in the chase, in front of the buttons.
  function octoNormal() {
    const m = layout();
    return Math.min(heroScale() * 0.66, Math.max(1, m.jump.x - (m.duck.x + m.duck.w)) / 124);
  }

  // (tests, with opts.look) The smallest it was drawn in the last frame, as a share of its normal size: the scale it
  // was really drawn at (from the canvas), less only how far off it is (opt.dist: 1 in the chase, smaller as it runs
  // off to the far hatch, the same as the hatch itself gets smaller). Squash and stretch keep their area, so they
  // never count as smaller.
  const octoSeen = { now: null };
  function noteOctoSize(dist) {
    if (!opts.look) return;
    const t = ctx.getTransform();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.sqrt(Math.abs(t.a * t.d - t.b * t.c)) / dpr / (dist * octoNormal());
    octoSeen.now = octoSeen.now == null ? size : Math.min(octoSeen.now, size);
  }

  function paintOctoAt(x, y, sc, reach, aim, held, hatLift, opt) {
    const o = opt || {};
    const ph = o.ph == null ? playTime * 9 + endingT * 9 : o.ph;
    const bob = Math.abs(Math.sin(ph)) * 6 * sc;
    const lift = o.lift || 0;
    const yy = y - bob - lift;
    const tips = o.tips || octoTips(x, yy, sc, reach, aim, ph);
    dropShadow(x, y - 2 * sc, sc * 44 * (1 - Math.min(0.4, lift / 140)), sc * 10);
    ctx.save();
    ctx.translate(x, yy);
    ctx.rotate(Math.sin(ph) * 0.05 + (o.tilt || 0));
    const wide = (1 + 0.12 * (o.squash || 0)) * (o.wide || 1);
    ctx.scale(sc * wide, sc / wide);
    noteOctoSize(o.dist || 1);
    drawOctoBack({ ph, hunch: o.hunch || 0, tipL: tips[0], tipR: tips[1], hatLift: hatLift || 0, skipRight: !!o.skipRight });
    if (held) {
      ctx.translate(tips[1].x, tips[1].y);
      ctx.rotate(held.spin);
      drawPiece(ctx, "tophat", 0, 0, held.size);
    }
    ctx.restore();
  }

  // It runs right behind him, nearer the camera, between the two buttons: below his feet while he runs clean,
  // up on his heels when it lunges or after a hit. In the grab its tentacle curls round his side to his hat.
  function paintOctopus() {
    const m = layout();
    const sq = heroScale();
    const pose = heroPose();
    const hero = heroAt(pose.h);
    const deckY = heroAt(0).y;
    const lunge = octoLunge();
    let surge = Math.min(1, octoSurge() + lunge * 0.85);
    let take = 0;
    let back = 0;
    if (caught()) {
      surge += (1 - surge) * Math.min(1, grabT / 0.25);
      take = Math.min(1, grabT / GRAB_TAKE);
      back = Math.max(0, Math.min(1, (grabT - GRAB_TAKE) / (GRAB_LEN - GRAB_TAKE - 0.2)));
    }
    // Big enough to loom, and never wider than the gap between the buttons on this screen.
    const gap = m.jump.x - (m.duck.x + m.duck.w);
    const sc = Math.min(sq * (0.66 + surge * 0.14 + take * 0.04), Math.max(1, gap) / 124);
    const lo = m.duck.x + m.duck.w + sc * 60;
    const hi = m.jump.x - sc * 60;
    const want = V.w / 2 + (hero.x - V.w / 2) * 0.7;
    const x = lo < hi ? Math.max(lo, Math.min(hi, want)) : V.w / 2;
    const clean = deckY + 8 + 132 * sc;
    // Knocked back it drops nearer the camera, lower on the screen, and climbs back as it catches up.
    const fall = Math.min(1, knock / KNOCK);
    const y = Math.min(V.h - 16 * sc, clean - surge * 26 * sq + fall * 38 * sq);
    const recoil = octoRecoil();
    const mv = octoMove();
    const wideMax = Math.min(1.4, Math.max(1, (gap - 4) / (112 * sc)));
    const wide = Math.min(wideMax, 1 + 0.4 * mv.flat);
    const lift = mv.hop * OCTO_HOP_H * sq;
    const slide = mv.side * 50 * sc;
    // Flattened it is wider, so it keeps that much more room from each button.
    const half = 56 * sc * wide + 4;
    const lo2 = Math.max(lo, m.duck.x + m.duck.w + half + 1);
    const hi2 = Math.min(hi, m.jump.x - half - 1);
    const xs = lo < hi ? (lo2 <= hi2 ? Math.max(lo2, Math.min(hi2, x + slide)) : V.w / 2) : x;
    const crouch = mv.flat * 12 * sq;
    octoDraw.lift = lift;
    octoDraw.wide = wide;
    octoDraw.side = xs - x;
    octoDraw.land = mv.land;
    octoDraw.miss = recoil > 0;
    const body = { x: xs - 56 * sc * wide, y: y - lift + crouch - 140 * sc / wide, w: 112 * sc * wide, h: 164 * sc };
    const meets = (b) => body.x < b.x + b.w && body.x + body.w > b.x && body.y < b.y + b.h && body.y + body.h > b.y;
    octoClear = !meets(m.duck) && !meets(m.jump);
    const boots = hero.y - 6 * sq;
    let aim = { l: { x: hero.x - 12 * sq, y: boots }, r: { x: hero.x + 12 * sq, y: boots } };
    let reach = Math.min(1, 0.25 + surge * 0.6 + lunge * 0.3);
    let held = null;
    if (caught()) {
      const hat = { x: hero.x, y: hero.y + (HEAD_Y - HAT_UP + (HAT_W * 0.95) / 2) * sq };
      const hold = { x: x + 40 * sc, y: y - 150 * sc };
      const tipR = grabT < GRAB_TAKE
        ? { x: hold.x + (hat.x - hold.x) * take, y: hold.y + (hat.y - hold.y) * take }
        : { x: hat.x + (hold.x - hat.x) * back, y: hat.y + (hold.y - hat.y) * back };
      if (grabT >= GRAB_TAKE) held = { size: (HAT_W * sq) / sc, spin: back * 0.5 };
      const ph = playTime * 9 + grabT * 6;
      const tips = octoTips(x, y, sc, 1, aim, ph);
      tips[1] = { x: (tipR.x - x) / sc, y: (tipR.y - y) / sc };
      paintGrabArm(x, y, sc, tips[1], held, hero, sq);
      paintOctoAt(x, y, sc, 1, aim, null, 0, { ph, tips, hunch: 1, skipRight: true });
      return;
    }
    if (recoil > 0) {
      reach = 1;
      aim = { l: { x: x - 70 * sc, y: y - 200 * sc }, r: { x: x + 70 * sc, y: y - 200 * sc } };
    }
    const jolt = recoil > 0 ? Math.sin(recoil * 18 + knocks) * 9 * sq * recoil : 0;
    paintOctoAt(xs + jolt, y + crouch, sc, reach, aim, held, 0, {
      hunch: Math.max(mv.flat, surge * (1 - recoil)),
      tilt: recoil * 0.45 * (knocks % 2 ? 1 : -1) + mv.side * 0.25,
      squash: Math.max(recoil, mv.land * 0.9) + 0,
      flat: mv.flat,
      wide,
      lift,
    });
  }

  // The grabbing tentacle bends out past his right side so his body stays clear.
  function paintGrabArm(x, y, sc, tip, held, hero, sq) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    const out = (hero.x + 34 * sq - x) / sc;
    ctx.beginPath();
    ctx.moveTo(16, -22);
    ctx.bezierCurveTo(out, (hero.y + 4 * sq - y) / sc, out, (hero.y - 70 * sq - y) / sc, tip.x, tip.y);
    ctx.lineCap = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 15;
    ctx.stroke();
    ctx.strokeStyle = PINK;
    ctx.lineWidth = 9;
    ctx.stroke();
    if (held) {
      ctx.translate(tip.x, tip.y);
      ctx.rotate(held.spin);
      drawPiece(ctx, "tophat", 0, 0, held.size);
    }
    ctx.restore();
  }

  function roundButton(b, label, held, glow) {
    const r = b.w / 2;
    const cx = b.x + r;
    const cy = b.y + r;
    if (glow) {
      const pulse = 0.55 + 0.45 * Math.sin(pulseT * 7);
      ctx.beginPath();
      ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#8fdcff";
      ctx.globalAlpha = 0.45 + 0.55 * pulse;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    ctx.fillStyle = held ? "#1f9a6c" : "#2bc48a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + Math.max(14, Math.round(b.w * (label.length > 6 ? 0.15 : 0.2))) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, cy + 1);
  }

  // The labels the card drew, left to right, for the tests (kept, not made each frame).
  const cardLabels = [];
  // plain: white, like PLAY AGAIN on every other end card (it only plays the same run again)
  function cardButton(b, label, big, plain) {
    cardLabels.push(label);
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, Math.min(28, b.h / 2));
    ctx.fillStyle = plain ? "#ffffff" : "#2bc48a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = plain ? "#1e2430" : "#ffffff";
    let size = big ? 28 : 16;
    ctx.font = "bold " + size + 'px "Trebuchet MS", Arial, sans-serif';
    while (size > 14 && ctx.measureText(label).width > b.w - 12) {
      size -= 1;
      ctx.font = "bold " + size + 'px "Trebuchet MS", Arial, sans-serif';
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let cut = -1;
    for (let i = 0; i < label.length; i++) if (label[i] === " " && (cut < 0 || Math.abs(i - label.length / 2) < Math.abs(cut - label.length / 2))) cut = i;
    if (ctx.measureText(label).width > b.w - 12 && cut > 0) {
      ctx.fillText(label.slice(0, cut), b.x + b.w / 2, b.y + b.h / 2 - size * 0.58);
      ctx.fillText(label.slice(cut + 1), b.x + b.w / 2, b.y + b.h / 2 + size * 0.58);
    } else ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2);
  }

  function paintHud(starHud) {
    const w = V.w;
    const timeLabel = feelClock(phase === "play" ? playTime : finishTime);
    // In FOREVER the time is the score, so the stopwatch is bigger.
    ctx.font = "bold " + (forever ? (V.phone ? 44 : 52) : V.phone ? 28 : 34) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#0b132b";
    ctx.lineJoin = "round";
    const tw = ctx.measureText(timeLabel).width;
    const hudY = V.phone ? 72 : 64;
    const hudX = w / 2 - tw / 2;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.7)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.strokeText(timeLabel, hudX, hudY);
    ctx.restore();
    ctx.fillStyle = "#f7f8fb";
    ctx.fillText(timeLabel, hudX, hudY);
    const starHudX = hudX + tw + 18;
    paintStar(starHudX, hudY, 9);
    ctx.font = "bold " + (V.phone ? 22 : 26) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.strokeStyle = "#0b132b";
    ctx.lineWidth = 6;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.7)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.strokeText(String(shownStars), starHudX + 16, hudY);
    ctx.restore();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(String(shownStars), starHudX + 16, hudY);
    starHud.x = starHudX;
    starHud.y = hudY;
    paintProgress();
  }

  // While he chases Otis: his head at the start of the bar and Otis's paw as far along as Otis is ahead; at the
  // bar's end Otis gets away.
  const pawAt = { x: 0, y: 0 };
  function paintOtisBar() {
    const g = layout().give;
    const x = g.x + g.w + 10;
    const y = 14;
    const w = V.w - x - 12;
    const h = 8;
    if (w < 40) return;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fillStyle = "#243044";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#f7f8fb";
    ctx.stroke();
    const span = w - 22;
    const hx = x + w - 8;
    ctx.fillStyle = "#c5ced6";
    ctx.fillRect(hx, y - 5, 8, h + 10);
    ctx.strokeStyle = "#1e2430";
    ctx.strokeRect(hx, y - 5, 8, h + 10);
    drawSquatchHead(ctx, x + 8, y + h / 2, 6);
    const u = Math.max(0, Math.min(1, otisLead / OTIS_CHASE.escapeAt));
    pawAt.x = x + 8 + u * span;
    pawAt.y = y + h / 2 + 1;
    ctx.beginPath();
    ctx.arc(pawAt.x, pawAt.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#f7f8fb";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    drawPaw(ctx, pawAt.x, pawAt.y - 0.5, 12, "#1e2430");
  }

  // Squatch's line (WORDS.otisLine) over him as Otis dashes off.
  function paintOtisLine() {
    if (otis !== "chase" || phase !== "play" || lineT < 0 || lineT >= OTIS_CHASE.lineLen) return;
    const hero = heroAt(jumpH());
    const top = hero.y + (HEAD_Y - HELMET_R - 10) * heroScale();
    // Big enough to read at a glance on a 360 px phone; it shrinks only if the screen is narrower still.
    // Measured once per screen width, not every frame.
    if (lineFit.w !== V.w || lineFit.phone !== V.phone) {
      let fit = V.phone ? 26 : 30;
      ctx.font = "bold " + fit + 'px "Trebuchet MS", Arial, sans-serif';
      while (fit > 18 && ctx.measureText(WORDS.otisLine).width + 44 > V.w - 16) {
        fit -= 1;
        ctx.font = "bold " + fit + 'px "Trebuchet MS", Arial, sans-serif';
      }
      lineFit.w = V.w;
      lineFit.phone = V.phone;
      lineFit.font = ctx.font;
      lineFit.tw = ctx.measureText(WORDS.otisLine).width;
      otisLineSize = fit;
    }
    const size = otisLineSize;
    ctx.font = lineFit.font;
    const tw = lineFit.tw;
    const bw = tw + 44;
    const bh = Math.round(size * 2.15);
    const bx = Math.max(8, Math.min(V.w - bw - 8, hero.x - bw / 2));
    const by = Math.max(V.phone ? 110 : 96, top - bh - 14);
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 18);
    ctx.moveTo(hero.x - 12, by + bh);
    ctx.lineTo(hero.x, by + bh + 16);
    ctx.lineTo(hero.x + 12, by + bh);
    ctx.fillStyle = "#f4f1ea";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#1e2430";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(WORDS.otisLine, bx + bw / 2, by + bh / 2 + 1);
  }

  // The bark: rings going out from his helmet toward the thing he barks away.
  function paintBark() {
    if (otis !== "together" || barkT >= 0.45) return;
    const u = barkT / 0.45;
    ctx.save();
    ctx.strokeStyle = "#f7f8fb";
    ctx.lineCap = "round";
    ctx.globalAlpha = 1 - u;
    for (let i = 0; i < 3; i++) {
      const r = (14 + i * 12 + u * 40) * otisHead.s * 2.2;
      ctx.lineWidth = Math.max(2, 4 * otisHead.s * 2);
      ctx.beginPath();
      ctx.arc(otisHead.x, otisHead.y, r, -Math.PI * 0.78, -Math.PI * 0.22);
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintProgress() {
    if (phase === "play" && otis === "chase") {
      paintOtisBar();
      return;
    }
    if (phase !== "play" || forever) return;
    const g = layout().give;
    const x = g.x + g.w + 10;
    const y = 14;
    const w = V.w - x - 12;
    const h = 8;
    if (w < 40) return;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fillStyle = "#243044";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#f7f8fb";
    ctx.stroke();
    const u = Math.max(0, Math.min(1, progress / C.length));
    const span = w - 22;
    const hx = x + w - 8;
    ctx.fillStyle = "#c5ced6";
    ctx.fillRect(hx, y - 5, 8, h + 10);
    ctx.strokeStyle = "#1e2430";
    ctx.strokeRect(hx, y - 5, 8, h + 10);
    drawSquatchHead(ctx, x + 8 + u * span, y + h / 2, 6);
    const behind = Math.max(0, Math.min(1, (progress - chase - knock) / C.length));
    ctx.beginPath();
    ctx.arc(x + 8 + behind * span, y + h / 2 + 1, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#dc7896";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
  }

  function hatchZ() {
    return PLAYER_Z + ((C.length + 160) - progress);
  }

  function hatchOpen() {
    if (phase !== "ending") return 1;
    const k = Math.max(0, Math.min(1, (endingT - DANCE - 1.05) / 0.4));
    return 1 - k * k;
  }

  function finaleHero() {
    const t = endingT;
    const zW = hatchZ();
    const base = { z: PLAYER_Z, x: laneX * LANE, y: 0, run: 0, lean: 0, flip: 1, armL: 0, armR: 0, glance: false, squash: 0 };
    if (t < DANCE) {
      if (t < 0.6) {
        const k = t / 0.3;
        base.y = Math.abs(Math.sin(k * Math.PI)) * 14;
        base.armL = Math.floor(k) % 2 === 0 ? 1 : 0.2;
        base.armR = Math.floor(k) % 2 === 0 ? 0.2 : 1;
      } else if (t < 1.3) {
        const k = Math.sin((t - 0.6) * 12);
        base.lean = k * 0.3;
        base.x += k * 6;
        base.armL = 0.8 + 0.2 * k;
        base.armR = 0.8 - 0.2 * k;
        base.run = k * 0.5;
      } else if (t < 1.75) {
        const k = (t - 1.3) / 0.45;
        base.flip = Math.cos(k * Math.PI * 2);
        base.glance = Math.abs(base.flip) < 0.6;
        base.armL = 0.5;
        base.armR = 0.5;
        base.y = Math.sin(k * Math.PI) * 6;
      } else {
        const k = (t - 1.75) / 0.25;
        base.y = Math.sin(k * Math.PI) * 30;
        base.armL = 1;
        base.armR = 1;
        base.squash = k < 0.15 ? 0.12 : 0;
      }
      return base;
    }
    const run = Math.min(1, (t - DANCE) / 0.75);
    const dive = Math.max(0, Math.min(1, (t - DANCE - 0.75) / 0.3));
    if (dive >= 1) return null;
    base.z = PLAYER_Z + (zW - 34 - PLAYER_Z) * run * run + 40 * dive;
    base.x = laneX * LANE * (1 - run);
    base.run = t * 16 * (1 - dive);
    base.y = Math.sin(dive * Math.PI) * 26;
    base.armL = dive;
    base.armR = dive;
    base.squash = dive * 0.25;
    return base;
  }

  function paintFinaleHero(hero, zW) {
    const feet = project(hero.x, hero.y, hero.z);
    const deck = project(hero.x, 0, hero.z);
    const sc = heroScale() * (feet.s / cam().sNear);
    const inside = hero.z > zW - 8;
    ctx.save();
    if (inside) {
      const tl = project(-22, 84, zW);
      const br = project(22, 0, zW);
      ctx.beginPath();
      ctx.rect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
      ctx.clip();
    } else dropShadow(deck.x, deck.y, sc * 22, sc * 7);
    drawSuitBack(feet.x, feet.y + sc, sc, hero);
    ctx.restore();
  }

  function paintHatch() {
    const zW = hatchZ();
    if (zW > PLAYER_Z + SEE + 40 || zW < 60) return;
    const wall = [project(-HALF - 6, 0, zW), project(HALF + 6, 0, zW), project(HALF + 6, 104, zW), project(-HALF - 6, 104, zW)];
    quad(wall[0], wall[1], wall[2], wall[3], "#dfe7ef");
    ctx.beginPath();
    wall.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    const dl = project(-22, 0, zW);
    const dr = project(22, 0, zW);
    const dt = project(22, 84, zW);
    const dtl = project(-22, 84, zW);
    quad(dl, dr, dt, dtl, "#141820");
    paintVent(zW);
    const hero = phase === "ending" ? finaleHero() : null;
    const heroNear = hero && hero.z > zW - 40;
    if (heroNear) paintFinaleHero(hero, zW);
    const ang = hatchOpen() * 1.25;
    const fx = 22 - 44 * Math.cos(ang);
    const fz = zW - 44 * Math.sin(ang);
    const door = [project(22, 0, zW), project(22, 84, zW), project(fx, 84, fz), project(fx, 0, fz)];
    quad(door[0], door[1], door[2], door[3], "#ffd43b");
    ctx.beginPath();
    door.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.lineWidth = Math.max(2, dl.s * 1.6);
    ctx.strokeStyle = INK;
    ctx.stroke();
    if (hero && !heroNear) paintFinaleHero(hero, zW);
  }

  function paintEndingOcto() {
    const t = endingT;
    const sq = heroScale();
    const m = layout();
    const scBand = octoNormal();
    const lo = m.duck.x + m.duck.w + scBand * 60;
    const hi = m.jump.x - scBand * 60;
    const band = { x: Math.max(lo, Math.min(hi, V.w / 2 + (heroAt(0).x - V.w / 2) * 0.7)), y: Math.min(V.h - 16 * scBand, heroAt(0).y + 8 + 132 * scBand) };
    const go = Math.max(0, Math.min(1, (t - DANCE - 1.2) / 0.8));
    const zW = hatchZ();
    const stop = project(0, 0, zW - 14);
    const scStop = sq * 0.84 * (stop.s / cam().sNear);
    const e = go * go;
    const side = project(-12, 0, zW - 14);
    const sidle = smooth01((t - DANCE - SIDLE_AT) / 0.3);
    const x = band.x + (stop.x - band.x) * e + (side.x - stop.x) * sidle;
    const y = band.y + (stop.y - band.y) * e + (side.y - stop.y) * sidle;
    const sc = scBand + (scStop - scBand) * e;
    const bonk = Math.max(0, Math.min(1, (t - DANCE - 2.0) / 0.45));
    const lift = Math.sin(bonk * Math.PI) * 40;
    ctx.save();
    if (bonk > 0 && bonk < 1) {
      ctx.translate(x, y);
      const wide = 1 + Math.sin(bonk * Math.PI) * 0.18;
      ctx.scale(wide, 1 / wide);
      ctx.translate(-x, -y);
    }
    const squeeze = Math.max(0, Math.min(1, (t - DANCE - SQUEEZE_AT) / SQUEEZE_LEN));
    if (squeeze >= 1) {
      ctx.restore();
      return;
    }
    // How far off it is next to where it ran in the chase (its feet on the deck, like everything else there).
    const horizon = cam().horizon;
    const dist = Math.max(0.01, y - horizon) / Math.max(0.01, band.y - horizon);
    const reach = go <= 0 ? 0.2 : go < 1 ? 0.7 : 0.5;
    const aim = { l: { x: x - 34 * sc, y: y - 150 * sc }, r: { x: x + 34 * sc, y: y - 150 * sc } };
    const hold = smooth01((t - DANCE - GRIP_AT) / 0.25) * (1 - smooth01((t - DANCE - LET_GO_AT) / 0.15));
    let tips = null;
    const ph = playTime * 9 + endingT * 9;
    if (hold > 0) {
      // Both tentacle tips on the grate's two sides, wherever the grate is.
      const g = ventCorners(zW, grateMove());
      const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
      const grip = [mid(g[0], g[3]), mid(g[1], g[2])];
      const yy = y - Math.abs(Math.sin(ph)) * 6 * sc;
      tips = octoTips(x, yy, sc, reach, aim, ph).map((r, i) => ({ x: r.x + ((grip[i].x - x) / sc - r.x) * hold, y: r.y + ((grip[i].y - yy) / sc - r.y) * hold }));
    }
    if (squeeze > 0) paintOctoPour(x, y, sc, squeeze, zW, ph, lift, dist);
    else paintOctoAt(x, y, sc, reach, aim, null, lift, { ph, tips, dist });
    ctx.restore();
  }

  // It pours itself in through the vent at its full size: its arms first, then its body after them like toothpaste.
  // It is drawn in upright strips, left (the hole's side) to right. The strips nearest the hole are squeezed to the
  // hole's height and stretched wide by the same amount, so it keeps all its size; the strips already through the
  // hole are out of sight behind the wall.
  function paintOctoPour(x, y, sc, k, zW, ph, lift, dist) {
    const hole = ventCorners(zW, { out: 0, fold: 0 });
    const ex = (hole[0].x + hole[1].x) / 2;
    const ey = (hole[0].y + hole[3].y) / 2;
    const hh = Math.abs(hole[0].y - hole[3].y);
    const yy = y - Math.abs(Math.sin(ph)) * 6 * sc;
    const top = yy - 140 * sc;
    const bottom = y + 22 * sc;
    const mid = (top + bottom) / 2;
    const left = x - 92 * sc;
    const right = x + 62 * sc;
    const neck = smooth01(k / POUR.neck);
    const u0 = left + (right - left) * smooth01((k - POUR.armsFor) / (1 - POUR.armsFor));
    const thin = Math.min(1, (hh * 0.92) / (bottom - top));
    const long = 110 * sc;
    const reachIn = smooth01(k / POUR.armsFor);
    const rest = octoTips(x, yy, sc, 0.5, null, ph);
    const tips = [
      { x: rest[0].x + ((u0 + 2 - x) / sc - rest[0].x) * reachIn, y: rest[0].y + ((mid - yy) / sc - rest[0].y) * reachIn },
      { x: rest[1].x + ((u0 + 14 - x) / sc - rest[1].x) * reachIn, y: rest[1].y + ((mid - yy) / sc + 10 - rest[1].y) * reachIn },
    ];
    const step = (right - left) / POUR.columns;
    let at = u0 + (ex - u0) * neck;
    for (let u = u0; u < right - 0.01; ) {
      const w = Math.min(step, right - u);
      const near = smooth01((u + w / 2 - u0) / long);
      const f = 1 + (thin + (1 - thin) * near - 1) * neck;
      const cy = mid + (ey + (mid - ey) * near - mid) * neck;
      const dw = w / f;
      ctx.save();
      ctx.beginPath();
      ctx.rect(at - 0.4, 0, dw + 0.8, V.h);
      ctx.clip();
      ctx.translate(at, cy);
      ctx.scale(1 / f, f);
      ctx.translate(-u, -mid);
      paintOctoAt(x, y, sc, 0.5, null, null, lift, { ph, tips, dist });
      ctx.restore();
      at += dw;
      u += w;
    }
  }

  // How far the grate has come off the vent: out (toward the camera) and fold (0 upright on the wall, 1 flat on the deck).
  function grateMove() {
    if (phase !== "ending" && phase !== "win") return { out: 0, fold: 0 };
    const u = endingT - DANCE;
    return { out: 12 * smooth01((u - PULL_AT) / 0.3), fold: smooth01((u - FOLD_AT) / 0.3) };
  }

  // The grate's four corners, moved as a whole: its bottom edge comes off the wall and down to the deck, and it
  // tips over on that edge.
  function ventCorners(zW, m) {
    const yB = VENT.y * (1 - m.fold);
    const zB = zW - 1 - m.out;
    const a = (m.fold * Math.PI) / 2;
    const yT = yB + VENT.h * Math.cos(a);
    const zT = zB - VENT.h * Math.sin(a);
    return [project(VENT.x, yB, zB), project(VENT.x + VENT.w, yB, zB), project(VENT.x + VENT.w, yT, zT), project(VENT.x, yT, zT)];
  }

  function paintVent(zW) {
    const m = grateMove();
    if (m.out > 0) {
      const h = ventCorners(zW, { out: 0, fold: 0 });
      quad(h[0], h[1], h[2], h[3], "#0b0f16");
      ctx.beginPath();
      h.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.lineWidth = Math.max(1.5, h[0].s * 1.2);
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    const [a, b, c, d] = ventCorners(zW, m);
    const at = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k });
    quad(a, b, c, d, "#3a4454");
    ctx.beginPath();
    [a, b, c, d].forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.lineWidth = Math.max(1.5, a.s * 1.2);
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    const inset = 2 / VENT.w;
    for (let k = 1; k < 4; k++) {
      const p = at(at(a, d, k / 4), at(b, c, k / 4), inset);
      const q = at(at(a, d, k / 4), at(b, c, k / 4), 1 - inset);
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
    }
    ctx.stroke();
  }

  function paintEnding() {
    paintWorld();
  }

  // Bob the janitor, once, washing the hall's big window on the dome. No words.
  function washerSpot() {
    // Bob's rig is placed for the regular course's straight; FOREVER's corners can fall anywhere, so it is not there.
    if (forever) return null;
    const z = PLAYER_Z + (WASHER_S - progress);
    if (z < 110 || z > PLAYER_Z + SEE) return null;
    const seat = project(-HALF - washerOut(), -30, z);
    const k = smallRig() ? WASHER_PHONE : 1;
    return { seat, sc: Math.min(1.8 * k, seat.s * 1.8 * k) };
  }

  // On a phone the rig is drawn smaller and hangs a little nearer, so less of the long window runs off the left
  // edge (Brian, round 5); the guests through the glass still read about 30 px tall.
  function washerOut() {
    return V.phone ? WASHER_OUT_PHONE : WASHER_OUT;
  }

  // A phone held sideways is short, and the dome is sized from the height: the phone's smaller rig keeps the
  // davit's plate on it.
  function smallRig() {
    return V.phone || V.h < 520;
  }

  // No part of the rig may sit behind the walkway (Brian, round 4): the walkway's silhouette here is its rail tops, the
  // deck's edge face and the braces under it, on the rows the rig covers.
  function washerFit() {
    const w = washerSpot();
    if (!w) return null;
    const { seat, sc } = w;
    const right = seat.x - RIG_BOX.x0 * sc;
    const left = seat.x - RIG_BOX.x1 * sc;
    const top = seat.y + RIG_BOX.y0 * sc;
    const bottom = seat.y + RIG_BOX.y1 * sc;
    let gap = Infinity;
    let prev = null;
    const edge = (a, b) => {
      const lo = Math.min(a.y, b.y);
      const hi = Math.max(a.y, b.y);
      if (hi < top || lo > bottom) return;
      let xs = [a, b].filter((p) => p.y >= top && p.y <= bottom).map((p) => p.x);
      for (const row of [top, bottom]) if (row > lo && row < hi) xs.push(a.x + ((row - a.y) / (b.y - a.y)) * (b.x - a.x));
      if (xs.length) gap = Math.min(gap, Math.min(...xs) - right);
    };
    for (let s = progress - PLAYER_Z + NEAR; s < progress + SEE; s += 12) {
      const zz = PLAYER_Z + (s - progress);
      const pts = [project(-HALF, 30, zz), project(-HALF, -12, zz), project(-HALF - 24, -24, zz)];
      edge(pts[0], pts[1]);
      edge(pts[1], pts[2]);
      if (prev) for (let k = 0; k < 3; k++) edge(prev[k], pts[k]);
      prev = pts;
    }
    const [cx0, , cw] = HALL_VIEW.crop;
    const far = Math.max(...CAST.guests.filter((g) => g.x > cx0 && g.x < cx0 + cw).map((g) => g.x));
    const farX = seat.x - (HALL_WINDOW.x + ((far - cx0) * HALL_WINDOW.w) / cw + 12) * sc;
    return {
      gap,
      whole: left >= 0 && right <= V.w && top >= 0 && bottom <= V.h,
      offLeft: Math.max(0, Math.min(1, -left / (right - left))),
      guestsOn: farX >= 0 && top >= 0 && bottom <= V.h,
      guestPx: adultPxFor("hall") * (HALL_WINDOW.w / HALL_VIEW.crop[2]) * sc,
    };
  }

  function paintWasher() {
    const w = washerSpot();
    if (!w) return;
    const { seat, sc } = w;
    // The davit's bolted plate sits on the dome wherever it is on screen; the window and the plate are cut by the
    // dome's outline, since they are part of its surface.
    const d = dome();
    washerOnDome = [[DAVIT_PLATE.x, DAVIT_PLATE.y], [DAVIT_PLATE.x + DAVIT_PLATE.w, DAVIT_PLATE.y], [DAVIT_PLATE.x, DAVIT_PLATE.y + DAVIT_PLATE.h], [DAVIT_PLATE.x + DAVIT_PLATE.w, DAVIT_PLATE.y + DAVIT_PLATE.h]].every(([lx, ly]) => {
      const px = seat.x - lx * sc;
      const py = seat.y + ly * sc;
      return px < 0 || py < 0 || Math.hypot(px - d.cx, py - d.cy) < d.r;
    });
    ctx.save();
    ctx.translate(seat.x, seat.y);
    ctx.scale(-sc, sc);
    drawWasherRig(Math.sin(playTime * 3.2), { x: (d.cx - seat.x) / -sc, y: (d.cy - seat.y) / sc, r: d.r / sc });
    ctx.restore();
  }

  function paintHallParty(x, y, w, h) {
    windowView = hallView.complete && hallView.naturalWidth > 0 ? "hall" : "glow";
    if (windowView !== "hall") {
      ctx.fillStyle = "#f3e6c8";
      ctx.fillRect(x, y, w, h);
      return;
    }
    const [cx, cy, cw, ch] = HALL_VIEW.crop;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / cw, h / ch);
    ctx.translate(-cx, -cy);
    ctx.drawImage(hallView, 0, 0, 960, 640);
    const adult = adultPxFor("hall");
    const people = CAST.guests.slice().sort((a, b) => a.y - b.y);
    hallGuests = 0;
    for (const g of people) {
      const mate = g.pair && CAST.guests.find((q) => q.id === g.pair);
      if (guestArt.drawId(ctx, g.id, g.x, g.y, adult, playTime, mate ? 1 : 0, mate ? Math.sign(mate.x - g.x) : 0) !== false) hallGuests += 1;
    }
    drawPartyLights(ctx, DANCE_SPOT, playTime, 0.4);
    ctx.restore();
  }

  function drawWasherRig(wipe, hull) {
    const ink = "#1e2430";
    const G = HALL_WINDOW;
    // The rig is one piece of the dome: the party hall's big window seen from outside (its shape mirrored, its
    // proportions kept), a davit bolted to the hull above it, two ropes from the davit's beam, and the plank hanging
    // against the glass. Light comes from the dome's lit side (screen right, which is -x here: the rig is mirrored).
    const lit = ctx.createLinearGradient(G.x - 8, 0, G.x + G.w + 8, 0);
    lit.addColorStop(0, "#eef3f8");
    lit.addColorStop(1, "#b4c2d0");
    const corners = [0, G.round, G.round, 0];
    ctx.save();
    ctx.beginPath();
    ctx.arc(hull.x, hull.y, hull.r, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.roundRect(G.x - 6, G.y - 6, G.w + 12, G.h + 12, [0, G.round + 6, G.round + 6, 0]);
    ctx.fillStyle = lit;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ink;
    ctx.stroke();
    for (let i = 0; i <= 8; i++) {
      for (const by of [G.y - 3, G.y + G.h + 3]) {
        ctx.beginPath();
        ctx.arc(G.x + 4 + (i * (G.w - 14)) / 8, by, 1.1, 0, Math.PI * 2);
        ctx.fillStyle = "#6b7785";
        ctx.fill();
      }
    }
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(G.x, G.y, G.w, G.h, corners);
    ctx.clip();
    paintHallParty(G.x, G.y, G.w, G.h);
    ctx.fillStyle = "rgba(150, 196, 230, 0.18)";
    ctx.fillRect(G.x, G.y, G.w, G.h);
    ctx.fillStyle = "rgba(40, 60, 85, 0.22)";
    ctx.fillRect(G.x, G.y, G.w, 4);
    ctx.beginPath();
    for (const [gx, gw] of [[G.x + 18, 9], [G.x + 32, 3], [G.x + 92, 7]]) {
      ctx.moveTo(gx, G.y);
      ctx.lineTo(gx + gw, G.y);
      ctx.lineTo(gx + gw - G.h * 0.6, G.y + G.h);
      ctx.lineTo(gx - G.h * 0.6, G.y + G.h);
      ctx.closePath();
    }
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(G.x, G.y, G.w, G.h, corners);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = ink;
    ctx.stroke();
    // The hall window's sill, under the glass, and the plank's shadow on it.
    ctx.beginPath();
    ctx.roundRect(G.x - 4, G.y + G.h + 6, G.w + 10, 3.5, 1);
    ctx.fillStyle = "#c9d3dd";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-12, -7, 52, 6, 2.5);
    ctx.fillStyle = "rgba(20, 30, 45, 0.3)";
    ctx.fill();
    // The davit: a bolted plate on the hull, a post, and a beam out over the plank.
    ctx.beginPath();
    ctx.roundRect(DAVIT_PLATE.x, DAVIT_PLATE.y, DAVIT_PLATE.w, DAVIT_PLATE.h, 2);
    ctx.fillStyle = lit;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ink;
    ctx.stroke();
    for (const bx of [5, 19]) {
      ctx.beginPath();
      ctx.arc(bx, DAVIT_PLATE.y + 6, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = "#6b7785";
      ctx.fill();
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.restore();
    const top = DAVIT_PLATE.y;
    ctx.beginPath();
    ctx.moveTo(12, top);
    ctx.lineTo(12, top - 10);
    ctx.lineWidth = 5;
    ctx.strokeStyle = ink;
    ctx.lineCap = "butt";
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#8a97a6";
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-19, top - 14, 50, 5, 1.5);
    ctx.fillStyle = "#8a97a6";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, top + 1);
    ctx.lineTo(-10, top - 9);
    ctx.moveTo(21, top + 1);
    ctx.lineTo(26, top - 9);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#6b7785";
    ctx.stroke();
    ctx.strokeStyle = "#6a645c";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const rx of [-16, 28]) {
      ctx.moveTo(rx, -13);
      ctx.lineTo(rx, top - 9);
    }
    ctx.stroke();
    for (const rx of [-16, 28]) {
      ctx.beginPath();
      ctx.arc(rx, top - 7.5, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "#94a3b8";
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = ink;
      ctx.stroke();
    }
    // Bob (the approved janitor, alien-workers.js) stands on the plank and wipes the glass behind him.
    const tip = wipe * 0.1;
    const px = BOB_PX;
    const k = (px * ALIEN_WORKERS.bob.tall) / 100;
    ctx.save();
    ctx.translate(8 + wipe * 3, -14);
    ctx.rotate(tip);
    drawAlienWorker(ctx, "bob", 0, 0, px, { arms: "up" });
    const hx = (ALIEN_WORKERS.bob.body + 10) * k;
    const hy = -98 * k;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + 1, hy - 6);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "#94a3b8";
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(hx - 6, hy - 8.5, 14, 3, 1);
    ctx.fillStyle = "#5c6770";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(-18, -14, 48, 6, 1.4);
    ctx.fillStyle = "#7a4e2d";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.strokeStyle = "#5c3a22";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-16, -11);
    ctx.lineTo(28, -11);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-17, -24);
    ctx.lineTo(-7, -24);
    ctx.lineTo(-8.5, -14);
    ctx.lineTo(-15.5, -14);
    ctx.closePath();
    ctx.fillStyle = "#94a3b8";
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-12, -24, 5, 1.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#cfe3f5";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-12, -24, 5, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function paintWorld() {
    const w = V.w;
    const h = V.h;
    const horizon = cam().horizon;
    const jx = shake > 0 ? Math.sin(shake * 80) * 6 : 0;
    ctx.save();
    ctx.translate(jx, 0);
    ctx.fillStyle = "#1b2140";
    ctx.fillRect(-8, 0, w + 16, h);
    ctx.fillStyle = "#f7f8fb";
    const pan = -view().yaw * w * 0.9;
    for (let i = 0; i < 70; i++) {
      const x = ((i * 97 - progress * 0.02 + pan) % (w + 20) + w + 20) % (w + 20);
      const y = (i * 53) % Math.max(40, horizon + 30);
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x, y, i % 5 === 0 ? 2.2 : 1.2, i % 5 === 0 ? 2.2 : 1.2);
    }
    ctx.globalAlpha = 1;
    const jR = Math.min(w, h) * (V.phone ? 1.02 : 0.84);
    paintJupiter(w + jR * 0.12, -jR * 0.22, jR);
    paintDome();
    paintWasher();
    paintRoad();
    // The hatch is the farthest thing on the course: drawn first, so nothing in front of it is ever painted over.
    paintHatch();
    paintThings(false);
    paintBoostRush();
    paintSquatch();
    octoDraw.lift = 0;
    octoDraw.wide = 1;
    octoDraw.side = 0;
    octoDraw.land = 0;
    octoDraw.miss = false;
    paintThings(true, 1);
    if (phase === "ending" || phase === "win") paintEndingOcto();
    else if (octoHere()) paintOctopus();
    paintThings(true, 2);
    paintBark();
    ctx.restore();
    const starHud = { x: w / 2, y: 28 };
    paintHud(starHud);
    for (const fly of flies) {
      const u = Math.max(0, Math.min(1, fly.t / fly.life));
      const to = fly.treat ? pawAt : starHud;
      const x = fly.x + (to.x - fly.x) * u;
      const y = fly.y + (to.y - fly.y) * u - Math.sin(u * Math.PI) * 28;
      if (fly.treat) drawTreat(ctx, x, y, 12 - u * 5, 0.35);
      else paintStar(x, y, 16 - u * 6);
    }
    paintOtisLine();
    if (phase === "play") {
      const g = layout().give;
      ctx.beginPath();
      ctx.roundRect(g.x, g.y, g.w, g.h, 16);
      ctx.fillStyle = "#243044";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f7f8fb";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = 'bold 16px "Trebuchet MS", Arial, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(WORDS.giveUp, g.x + g.w / 2, g.y + g.h / 2);
    }
    const m = layout();
    const glow = glowFor();
    if (glow === "left" || glow === "right") {
      const side = glow === "right" ? 1 : -1;
      const a = project(side * HALF, 10, PLAYER_Z + 30);
      const b = project(side * HALF, 10, PLAYER_Z + 240);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = "#8fdcff";
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(playTime * 7);
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    paintCornerCue(glow);
    roundButton(m.duck, WORDS.duck, duckingNow(), glow === "duck");
    roundButton(m.jump, WORDS.jump, false, glow === "jump");
  }

  // Boosting, white streaks rush out from far down the walkway past the screen's edges and along the floor.
  function paintBoostRush() {
    const k = phase === "play" && !caught() ? boostLevel() : 0;
    if (k <= 0) return;
    const c = cam();
    const cx = V.w * 0.5 - laneX * 8;
    const thick = V.phone ? 1 : 1.35;
    ctx.save();
    ctx.strokeStyle = "#ffffff";
    ctx.lineCap = "round";
    for (let i = 0; i < RUSH_ANGLES.length; i++) {
      const a = RUSH_ANGLES[i];
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const edge = Math.min(Math.abs(ca) > 0.01 ? (ca > 0 ? V.w - cx : cx) / Math.abs(ca) : 1e9, (V.h - c.horizon) / Math.max(0.01, sa));
      const u = (playTime * (1.4 + (i % 3) * 0.35) + i * 0.618) % 1;
      const r0 = edge * (0.12 + 0.95 * u * u);
      const len = edge * (0.16 + 0.1 * (i % 2)) * (0.4 + u) * k;
      ctx.beginPath();
      ctx.moveTo(cx + ca * r0, c.horizon + sa * r0);
      ctx.lineTo(cx + ca * (r0 + len), c.horizon + sa * (r0 + len));
      ctx.globalAlpha = 0.85 * k * Math.min(1, u * 5);
      ctx.lineWidth = (2.5 + 9 * u) * thick;
      ctx.stroke();
    }
    ctx.restore();
  }

  function foreverBestLine() {
    return WORDS.highScore + "   " + feelClock(bestTime == null ? foreverScore(finishTime, shownStars, otisPlan()).total : bestTime) + "   ★ " + (bestStars == null ? shownStars : bestStars);
  }

  function cardTitle() {
    if (card === "win") return WORDS.win;
    if (card === "forever") return WORDS.foreverOver;
    if (card === "otis") return "";
    return WORDS.lose;
  }

  function paintCard() {
    cardLabels.length = 0;
    paintWorld();
    ctx.fillStyle = "rgba(27, 30, 38, 0.45)";
    ctx.fillRect(0, 0, V.w, V.h);
    const m = layout();
    const cw = Math.min(V.w - 28, 520);
    const ch = m.panelH;
    const x = (V.w - cw) / 2;
    const y = m.panelY;
    // On a short screen (a phone held sideways) the rows close up so the lowest stays above the buttons.
    const k = Math.min(1, (ch - 84) / 220);
    const row = (d) => y + d * k;
    ctx.fillStyle = "#fffdf8";
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, 22);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#1e2430";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold " + (V.phone ? 26 : 32) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillText(cardTitle(), V.w / 2, row(58));
    if (card === "forever") {
      // The tally plays once: the run time, the stars counting up into it, then the total, which stays.
      const sc = foreverScore(finishTime, shownStars, otisPlan());
      const dog = sc.otis > 0;
      const ta = tallyAt(cardTime, shownStars, dog);
      ctx.font = "bold " + (V.phone ? 26 : 30) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText(feelClock(sc.run), V.w / 2, row(dog ? 90 : 96));
      if (ta.started) {
        ctx.font = "bold " + (V.phone ? 22 : 24) + 'px "Trebuchet MS", Arial, sans-serif';
        ctx.fillText("★ " + ta.counted + "   +" + Math.floor(ta.counted / STARS_PER_SECOND) + " s", V.w / 2, row(dog ? 121 : 134));
      }
      if (ta.otisShown) {
        // Otis's part: a paw, then the flat bonus for heading home or the together seconds counted again.
        ctx.font = "bold " + (V.phone ? 20 : 22) + 'px "Trebuchet MS", Arial, sans-serif';
        const txt = (otis === "together" ? "\u00D7" + OTIS_SCORE.together + "   +" : "+") + sc.otis + " s";
        const tw = ctx.measureText(txt).width;
        drawPaw(ctx, V.w / 2 - tw / 2 - 8, row(150), 18, "#1e2430");
        ctx.fillText(txt, V.w / 2 + 12, row(150));
      }
      if (ta.showTotal) {
        ctx.font = "bold " + (dog ? (V.phone ? 34 : 40) : V.phone ? 38 : 44) + 'px "Trebuchet MS", Arial, sans-serif';
        ctx.fillText("= " + feelClock(sc.total), V.w / 2, row(dog ? 184 : 176));
        ctx.font = "bold 18px \"Trebuchet MS\", Arial, sans-serif";
        ctx.fillText(foreverBestLine(), V.w / 2, row(dog ? 216 : 212));
      }
      cardButton(m.again, WORDS.again);
      cardButton(m.give, WORDS.giveUp);
    } else if (card === "otis") {
      // Caught: Squatch and Otis together, and the two choices; it waits for a tap.
      const room = Math.min(m.home.y, m.keep.y) - m.panelY;
      const r = Math.max(26, Math.min(50, room * 0.2, V.w * 0.1));
      const fy = m.panelY + room * 0.5;
      drawSquatchHead(ctx, V.w / 2 - r * 1.3, fy, r);
      drawOtisFace(ctx, V.w / 2 + r * 1.25, fy - r * 0.1, r * 0.7);
      cardButton(m.home, WORDS.headHome, true);
      cardButton(m.keep, WORDS.keepRunning, true);
    } else if (card === "win") {
      ctx.font = "bold " + (V.phone ? 28 : 34) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText(feelClock(finishTime), V.w / 2, row(108));
      ctx.font = "bold " + (V.phone ? 22 : 26) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText("★ " + shownStars + "/" + starBank(C.stars), V.w / 2, row(150));
      const bt = bestTime == null ? finishTime : bestTime;
      const bs = bestStars == null ? shownStars : bestStars;
      ctx.font = "bold 18px \"Trebuchet MS\", Arial, sans-serif";
      ctx.fillText(feelClock(bt) + "   ★ " + bs, V.w / 2, row(188));
      cardButton(m.again, WORDS.again, false, true);
      if (hasCleared) cardButton(m.forever, WORDS.forever);
      cardButton(m.next, WORDS.next);
    } else {
      ctx.font = "bold " + (V.phone ? 28 : 34) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText(feelClock(finishTime), V.w / 2, row(118));
      ctx.font = "bold " + (V.phone ? 22 : 26) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText("★ " + shownStars, V.w / 2, row(164));
      cardButton(m.again, WORDS.again);
      cardButton(m.give, WORDS.giveUp);
    }
  }

  function paint() {
    syncView();
    octoSeen.now = null;
    if (card) paintCard();
    else if (phase === "ending") paintEnding();
    else if (phase === "intro") paintSpacesuitIntro(ctx, V.w, V.h, introT, { hall: hallView, guests: guestArt, outfit: partyOutfit, planet: paintJupiter });
    else if (phase === "room") {
      paintOtisRoom(ctx, V.w, V.h, roomT, { guests: guestArt, outfit: partyOutfit, planet: paintJupiter });
      // His JUMP button, pulsing while the room waits for it.
      roundButton(layout().jump, WORDS.jump, false, roomWaiting());
    }
    else paintWorld();
  }

  // A frame that throws is logged and the next one still comes, so one bad frame cannot leave the page blank.
  const frameErrors = [];
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    try {
      runFrame(now);
    } catch (e) {
      const msg = String((e && e.message) || e);
      if (!frameErrors.includes(msg)) {
        frameErrors.push(msg);
        console.error("Spacesuit Parkour frame:", e);
      }
      try {
        canvas.width = canvas.width;
      } catch (e2) { /* the next frame sizes it again */ }
    }
  }

  function runFrame(now) {
    const t = now || performance.now();
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    syncView();
    tickRunMusic(dt);
    pulseT += dt;
    if (card) cardTime += dt * speedMul;
    else if (phase === "intro") {
      introT += dt * speedMul;
      if (introT >= INTRO_LEN) phase = "play";
    } else if (phase === "room") {
      sampleDrive();
      const stopAt = roomTaps < OTIS_ROOM.waits.length ? OTIS_ROOM.waits[roomTaps] : Infinity;
      roomT = Math.min(stopAt, roomT + dt * speedMul);
      if (roomT >= OTIS_ROOM.len) startChase();
    } else if (phase === "catch") {
      catchT += dt * speedMul;
      otisLead += (-6 - otisLead) * Math.min(1, dt * speedMul * 5);
      if (catchT >= OTIS_CHASE.catchLen) {
        card = "otis";
        cardTime = 0;
      }
    } else if (phase === "grab") {
      grabT += dt * speedMul;
      swingT = Math.max(0, swingT - dt * speedMul);
      if (grabT >= GRAB_LEN) {
        phase = "lose";
        if (forever) endForever();
        else card = "lose";
        cardTime = 0;
      }
    } else if (phase === "play" || phase === "ending") {
      bank += dt * speedMul;
      if (bank > 0.45) bank = 0.45;
      let steps = 0;
      while (bank >= 1 / 60 && steps < 48) {
        bank -= 1 / 60;
        steps += 1;
        if (phase === "ending") {
          endingT += 1 / 60;
          if (endingT >= ENDING_LEN) win();
        } else if (phase === "play") {
          sampleDrive();
          tickPlay(1 / 60);
        } else break;
        if (onTick) onTick(snapshot());
      }
    }
    showSkip(phase === "intro" && introT - introFrom >= SKIP.after);
    if (phase !== "play" && onTick) onTick(snapshot());
    paint();
  }

  // The opening's skip button: the game's own (skip.js), in the top-right corner, up from 3 seconds in.
  let skipBtn = null;
  function showSkip(on) {
    if (!on) {
      if (skipBtn && skipBtn.style.display !== "none") skipBtn.style.display = "none";
      return;
    }
    if (!skipBtn) {
      skipBtn = document.createElement("button");
      skipBtn.type = "button";
      // (inside the story the game has its own skip button, #ss-skip, under the run)
      skipBtn.id = opts.embedded ? "ss-parkour-skip" : "ss-skip";
      skipBtn.style.cssText = SKIP_BUTTON_CSS;
      skipBtn.style.position = "fixed";
      skipBtn.style.zIndex = opts.embedded ? "2147483001" : "5";
      skipBtn.style.top = "calc(6px + env(safe-area-inset-top, 0px))";
      skipBtn.style.right = "calc(6px + env(safe-area-inset-right, 0px))";
      skipBtn.textContent = WORDS.skip;
      skipBtn.setAttribute("aria-label", "Skip");
      const press = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (phase === "intro" && introT - introFrom >= SKIP.after) phase = "play";
        showSkip(false);
      };
      skipBtn.addEventListener("pointerdown", press);
      skipBtn.addEventListener("click", (ev) => ev.stopPropagation());
      document.body.appendChild(skipBtn);
    }
    if (skipBtn.style.display !== "block") skipBtn.style.display = "block";
  }

  function stop() {
    running = false;
    if (music) music.pause();
    cancelAnimationFrame(raf);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("keydown", keyDown, keyOpt);
    window.removeEventListener("keyup", keyUp, keyOpt);
    if (skipBtn) skipBtn.remove();
    skipBtn = null;
  }

  // The opening plays once, by itself, when the page starts; RUN AGAIN and FOREVER go straight to the run.
  // introFrom "line": inside the story the party's own hug has just played, so the opening starts at his line and
  // shows one hug, not two (Brian, 2026-12-07). SKIP still comes up 3 seconds after the opening starts.
  const introFrom = opts.introFrom ? introStartOf(opts.introFrom) : 0;
  let introT = introFrom;
  resetRun(opts.forever ? "forever" : "");
  if (opts.intro) phase = "intro";
  syncView();
  raf = requestAnimationFrame(frame);
  // One frame of the opening as the page draws it, in the outfit this page read (for the test's pixel check).
  function paintIntro(c2, w, h, at, opts) {
    paintSpacesuitIntro(c2, w, h, at, { hall: hallView, guests: guestArt, outfit: partyOutfit, ...opts });
  }

  return { stop, snapshot, paintIntro, frameErrors };
}
