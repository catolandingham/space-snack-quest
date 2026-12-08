/**
 * The opening of Spacesuit Parkour: it plays by itself, with no tap (Brian, Dec 4-5: "A: the opening plays itself").
 *
 *   paintSpacesuitIntro(ctx, w, h, t, { hall, guests, outfit, planet })
 *
 * One story the camera follows, left to right (Brian, Dec 7, round 8: "a surprise door in the side of the snack bar",
 * "slides down a chute", "the airlock, shown clearly", "the octopus squeezes into the airlock ... gasping ... suction
 * cups stick onto Squatch's suit"):
 *   the party hall: the octopus hugs Squatch; "I gotta juke this fool"; he backs away to the snack bar with the octopus
 *   coming after him; he bumps the bar's end, a little door pops open beside him, a double take, he dives in head
 *   first; the door slams, the octopus pries it open and squeezes in after him.
 *   the lower deck (spacesuit-intro-deck.js): he slides down the chute and comes out running down the hallway (the
 *   octopus shoots out behind him and lands flat); the airlock's inner door opens, he steps in, it shuts behind him
 *   and the lamp goes red; the locker opens and he pulls the suit on, boots first, then the helmet; the vents take
 *   the air, the lamp goes green, the outer hatch opens and he steps out. The octopus squeezes in under the inner
 *   door, gasps, grabs the spare clear ball from the other locker, lunges out, and its suckers stick on Squatch's
 *   suit; he yanks free and runs. Then the run.
 *
 * Everyone is drawn at the party's own size (Brian, Dec 7: "You made them super large at the beginning? We fixed that
 * before many times."): Squatch at the party hall's scale from the room table (room-scale.js ROOM_SCALE.hall) and the
 * octopus at the hall's grown-up height (room-sizes.js adultPxFor("hall")), in every shot; and the camera never comes
 * in closer than the whole 960 by 640 room fitted to the screen, the way the game shows the hall
 * (tests/spacesuit-intro.mjs). The hall is the party's own: its night picture (night-look.js), the party lights, the
 * approved guests dancing at their places and the band. Squatch wears the outfit chosen for the party in the dress-up
 * (or the game's default), and the approved suit (spacesuit-suits.js). No new words. Nothing yellow is added.
 */
import { ROOM_SCALE } from "./room-scale.js";
import { adultPxFor } from "./room-sizes.js";
import { drawOctopusArmsOut, drawHug, drawOctopusArm, armAt } from "./party-octopus-art.js";
import { drawPartyLights, drawBand, SONG_LIGHT } from "./party-art.js";
import { drawBubbleTail } from "./bubble-tail.js";
import { CAST, DANCE_SPOT } from "./party-hall.js";
import { nightPicture, NIGHT_TINT } from "./night-look.js";
import { PARTY_DEFAULT_OUTFIT } from "./party-outfit-save.js";
import { drawSuitedSquatch, drawOctopusBall, octopusHeight } from "./spacesuit-suits.js";
import { DECK, paintDeck, chuteAt } from "./spacesuit-intro-deck.js";

export { paintIntroHero, paintIntroOctopus, introOctopusTop } from "./spacesuit-suits.js";

const INK = "#1e2430";
const VOID = "#10141f";
const VIEW_W = 960;
const VIEW_H = 640;

/** The party's sizes, the only sizes the opening draws anyone at. */
export const INTRO_SIZE = Object.freeze({ squatch: ROOM_SCALE.hall, adult: adultPxFor("hall") });
const SQ = INTRO_SIZE.squatch;
const ADULT = INTRO_SIZE.adult;

// The beats and how long each lasts, in seconds.
export const INTRO_BEATS = Object.freeze([
  ["hug", 1.6],
  ["line", 2.2],
  ["backup", 1.5],
  ["door", 3.2],
  ["follow", 1.8],
  ["chute", 2.0],
  ["hallway", 1.8],
  ["inner", 2.0],
  ["suit", 3.0],
  ["vent", 1.4],
  ["outer", 1.4],
  ["squeeze", 2.6],
  ["helmet", 1.8],
  ["lunge", 2.6],
]);
const IN_HALL = new Set(["hug", "line", "backup", "door", "follow"]);
const FADE = 0.35;
export const INTRO_LEN = INTRO_BEATS.reduce((n, b) => n + b[1], 0);
export const INTRO_LINE = "I gotta juke this fool";
// Where a beat starts, in seconds into the opening. Inside the story the party has already played the hug, so the
// opening starts at the line (Brian, 2026-12-07: one hug, not two).
export function introStartOf(id) {
  let at = 0;
  for (const [b, len] of INTRO_BEATS) {
    if (b === id) return at;
    at += len;
  }
  return 0;
}

// The surprise door is the snack bar's cabinet door in the locked hall picture v4 (Brian, Dec 7 2026: "the door Squatch
// finds is the cabinet door from the hall"), in that picture's own pixels and colours (docs/locked-rooms/
// hall_room_v4.py DOOR, HANDLE, PANEL and DARK; tests/spacesuit-intro.mjs reads them from there). Shut, it is the
// picture itself; open, it swings out on its left edge, the handle on its free right edge.
export const INTRO_HALL_PICTURE = "docs/locked-rooms/hall-room-empty-v4.png";
export const HALL_CABINET = Object.freeze({
  door: Object.freeze([1134, 761, 1206, 778]),
  handle: Object.freeze([1188, 766, 1194, 774]),
  panel: "rgb(188,190,198)",
  ink: "rgb(34,36,44)",
});
const PIC_X = 960 / 1280;
const PIC_Y = 640 / 830;
export const INTRO_DOOR = Object.freeze({
  x: HALL_CABINET.door[0] * PIC_X,
  y: HALL_CABINET.door[1] * PIC_Y,
  w: (HALL_CABINET.door[2] - HALL_CABINET.door[0]) * PIC_X,
  h: (HALL_CABINET.door[3] - HALL_CABINET.door[1]) * PIC_Y,
});
const DOOR = INTRO_DOOR;
const HANDLE = Object.freeze({
  x: (HALL_CABINET.handle[0] - HALL_CABINET.door[0]) * PIC_X,
  y: (HALL_CABINET.handle[1] - HALL_CABINET.door[1]) * PIC_Y,
  w: (HALL_CABINET.handle[2] - HALL_CABINET.handle[0]) * PIC_X,
  h: (HALL_CABINET.handle[3] - HALL_CABINET.handle[1]) * PIC_Y,
});

const BEAT = { id: "hug", u: 0, at: 0 };
export function introBeatAt(t) {
  let at = 0;
  for (const [id, len] of INTRO_BEATS) {
    if (t < at + len) return { id, u: (t - at) / len };
    at += len;
  }
  return { id: "done", u: 1 };
}
function beatInto(t, out) {
  let at = 0;
  for (let i = 0; i < INTRO_BEATS.length; i++) {
    const len = INTRO_BEATS[i][1];
    if (t < at + len) {
      out.id = INTRO_BEATS[i][0];
      out.u = (t - at) / len;
      out.at = at;
      return out;
    }
    at += len;
  }
  out.id = "done";
  out.u = 1;
  return out;
}

const introEase = (u) => u * u * (3 - 2 * u);
const introMix = (a, b, u) => a + (b - a) * u;
const introClamp = (u) => Math.max(0, Math.min(1, u));
const lin = (u, a, b) => introClamp((u - a) / (b - a));
const span = (u, a, b) => introEase(lin(u, a, b));
const hop = (t, rate) => Math.abs(Math.sin(t * rate)) * 4;

// Everything a frame needs, kept and filled in again each frame (no new objects while it plays).
const ARMS = [{ a: -0.35 }, { a: 0.35 }];
const HERO = { arms: ARMS, flip: 1, lift: 0, rot: 0, shadow: true, suit: null };
const SUIT_ON = { body: 0, helmet: 0 };
const SQ_AT = { x: 0, y: 0 };
const OG = { id: "octopus-guest", x: 0, y: 0, arms: { k: 1, toward: 1, hug: false, tired: 0, bored: false } };
const OCT = { show: false, sx: 1, sy: 1, ball: false, ballUp: 0, grab: 0 };
const DS = { inner: 0, outer: 0, lamp: "off", air: 0, puffs: 0, lockers: [0, 0], suitIn: true, ballIn: true };
const PT = { x: 0, y: 0, a: 0 };
const CAM = { s: 1, ox: 0, oy: 0, focus: 480, back: VOID };
const BUBBLE = { x: 0, y: 0, w: 0, h: 0 };
const TARGET = { x0: 0, y0: 0, x1: 0, y1: 0 };
const ROOT = { x0: 0, y0: 0, x1: 0, y1: 0, bend: 0 };
const SCENE = { sx: 0, sy: 0, sq: true, door: 0, say: false, focus: 480 };

function arms(a, b) {
  ARMS[0].a = a;
  ARMS[1].a = b;
  return ARMS;
}
const RUN_A = -0.55;
const RUN_B = 0.95;
const runArms = (t) => arms(RUN_A + Math.sin(t * 14) * 0.25, RUN_B - Math.sin(t * 14) * 0.25);


// The party hall as the party shows it: its night picture with the party lights over it, made once, kept.
let hallCanvas = null;
let hallEdge = "#5e5470";
function partyHall(hall) {
  if (hallCanvas) return hallCanvas;
  if (!hall || !hall.complete || !hall.naturalWidth || typeof document === "undefined") return null;
  const pic = nightPicture("hall", hall);
  if (!pic || !pic.nightLook) return null;
  const c = document.createElement("canvas");
  c.width = pic.naturalWidth || pic.width;
  c.height = pic.naturalHeight || pic.height;
  const g = c.getContext("2d");
  if (!g) return null;
  g.drawImage(pic, 0, 0, c.width, c.height);
  g.save();
  g.scale(c.width / 960, c.height / 640);
  drawPartyLights(g, DANCE_SPOT, 0, 1, SONG_LIGHT);
  g.restore();
  try {
    const d = g.getImageData(2, 2, 1, 1).data;
    hallEdge = "rgb(" + d[0] + "," + d[1] + "," + d[2] + ")";
  } catch (e) {
    // (a picture from another site cannot be read back: the edge keeps its usual colour)
  }
  hallCanvas = c;
  return c;
}

function paintHallRoom(ctx, art, t) {
  const pic = partyHall(art.hall);
  if (pic) ctx.drawImage(pic, 0, 0, 960, 640);
  else {
    ctx.fillStyle = "#4b4560";
    ctx.fillRect(0, 0, 960, 640);
  }
  drawBand(ctx, CAST.band, ADULT * 0.98, t, true);
  const g = art.guests;
  if (!g) return;
  for (const q of CAST.guests) {
    if (q.id === "octopus-guest") continue;
    g.drawId(ctx, q.id, q.x, q.y, ADULT, t, q.pair ? 1 : 0, q.id === "robot" ? 1 : q.pair === "stilt" ? 1 : q.pair ? -1 : 0);
  }
}

// The cabinet door: `open` 0 shut (the hall picture's own door, nothing drawn) to about 1.7 (radians, swung out past
// edge-on).
const DOOR_LINE = 2 * PIC_X;
const DOOR_ROUND = 3 * PIC_X;
function paintBarDoor(ctx, open) {
  if (open <= 0.05) return;
  ctx.beginPath();
  ctx.roundRect(DOOR.x, DOOR.y, DOOR.w, DOOR.h, DOOR_ROUND);
  ctx.fillStyle = "#1a2030";
  ctx.fill();
  ctx.lineWidth = DOOR_LINE;
  ctx.strokeStyle = HALL_CABINET.ink;
  ctx.stroke();
  // The leaf, swung out on its left edge: narrower as it turns toward us, then its back showing past the hinge.
  const hinge = DOOR.x;
  const lw = DOOR.w * Math.cos(open);
  const x0 = Math.min(hinge, hinge + lw);
  ctx.beginPath();
  ctx.roundRect(x0, DOOR.y - 1, Math.max(2, Math.abs(lw)), DOOR.h + 2, Math.min(DOOR_ROUND, Math.abs(lw) / 2));
  ctx.fillStyle = lw >= 0 ? HALL_CABINET.panel : "rgb(160,162,170)";
  ctx.fill();
  ctx.lineWidth = DOOR_LINE;
  ctx.strokeStyle = HALL_CABINET.ink;
  ctx.stroke();
  if (lw > HANDLE.x + HANDLE.w) {
    const k = lw / DOOR.w;
    ctx.beginPath();
    ctx.roundRect(hinge + HANDLE.x * k, DOOR.y + HANDLE.y, Math.max(1, HANDLE.w * k), HANDLE.h, 2 * PIC_X);
    ctx.fillStyle = HALL_CABINET.ink;
    ctx.fill();
  }
  const right = Math.max(DOOR.x + DOOR.w, hinge + lw);
  nightOver(ctx, x0 - DOOR_LINE, DOOR.y - 1 - DOOR_LINE, right - x0 + 2 * DOOR_LINE, DOOR.h + 2 + 2 * DOOR_LINE);
}

// The hall is its night picture, so what the intro adds to it gets the same tint.
function nightOver(ctx, x, y, w, h) {
  ctx.globalAlpha = NIGHT_TINT.alpha;
  ctx.fillStyle = NIGHT_TINT.color;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
}

// Clip to what is in front of the bar: the room left of the door, and the door's opening.
function clipIntoDoor(ctx) {
  ctx.beginPath();
  ctx.rect(-50, -50, DOOR.x + 50, 760);
  ctx.rect(DOOR.x, DOOR.y + 1, DOOR.w, DOOR.h - 1);
  ctx.clip();
}

function drawSquatch(ctx, art) {
  if (art.only === "octopus" || art.only === "octopus-body") return;
  drawSuitedSquatch(ctx, SCENE.sx, SCENE.sy, SQ, art.outfit || PARTY_DEFAULT_OUTFIT, HERO);
}

// Brian, Dec 7 2026: the octopus never shrinks. It is never scaled below its party size; it squeezes through an
// opening by pouring through it (see drawPouring), and its gulps only puff it out a little.
function drawOcto(ctx, art, t, base) {
  if (art.only === "squatch" || !OCT.show || !art.guests) return;
  const sx = Math.max(1, Math.min(1.06, OCT.sx));
  const sy = Math.max(1, Math.min(1.06, OCT.sy));
  ctx.save();
  ctx.translate(OG.x, OG.y);
  ctx.scale(sx, sy);
  ctx.translate(-OG.x, -OG.y);
  if (art.probe) {
    const m = ctx.getTransform();
    art.probe.min = Math.min(art.probe.min, Math.abs(m.a) / base, Math.abs(m.d) / base);
  }
  drawOctopusArmsOut(ctx, art.guests, OG, ADULT, t);
  if (OCT.ball) drawOctopusBall(ctx, art.guests, OG.x, OG.y, ADULT, OCT.ballUp, true);
  ctx.restore();
}

// An opening the octopus pours through, left to right: its two sides x0 and x1, its top, its bottom on the floor, and
// the side that is inside something and not seen ("left", "right" or "").
const POUR = { on: false, x0: 0, x1: 0, top: 0, bottom: 0, hide: "", squatch: false };
// How far either side of an opening the body narrows into it, in stage units.
export const POUR_TAPER = 18;
// How tall Squatch is lying flat, diving head first, in his own drawing's units.
const SQUATCH_FLAT = 34;
function pourThrough(x0, x1, top, bottom, hide, squatch) {
  POUR.on = true;
  POUR.squatch = !!squatch;
  POUR.x0 = x0;
  POUR.x1 = x1;
  POUR.top = top;
  POUR.bottom = bottom;
  POUR.hide = hide;
}
/**
 * How tall the octopus is drawn at stage x while it pours through opening p, as a share of its full height `full`:
 * 1 (full size) everywhere except in the opening (just its height) and the taper either side of it.
 */
export function pourHeight(x, p, full) {
  const g = Math.min(1, (p.bottom - p.top) / full);
  if (x >= p.x0 && x <= p.x1) return g;
  const d = x < p.x0 ? p.x0 - x : x - p.x1;
  return d >= POUR_TAPER ? 1 : introMix(g, 1, introEase(d / POUR_TAPER));
}
// It is drawn whole, at full size, on a canvas of its own, then copied in thin upright strips: full height away from
// the opening, pressed to the opening's height only where a strip is in it, so its arms and then its body pour through.
// Its canvas is at the screen's own pixels and lined up with them, so the full-size parts copy pixel for pixel.
let pourRes = 1;
let screenPx = 1;
const POUR_W = 460;
const POUR_H = 240;
const POUR_FLOOR = 200;
const POUR_STEP = 0.5;
let pourCanvas = null;
let pourCtx = null;
function pourStrip(ctx, left, top, a, b, f) {
  if (b <= a) return;
  const fl = top + POUR_FLOOR;
  ctx.drawImage(pourCanvas, (a - left) * pourRes, 0, (b - a) * pourRes, POUR_H * pourRes, a, fl - (fl - top) * f, b - a, POUR_H * f);
}
// Squatch pours through the cabinet door the same way (it is far smaller than he is; he is never scaled down).
function drawPouring(ctx, art, t) {
  const sq = POUR.squatch;
  if (sq ? art.only === "octopus" || art.only === "octopus-body" : art.only === "squatch" || !OCT.show || !art.guests) return;
  if (typeof document === "undefined") {
    if (sq) drawSquatch(ctx, art);
    else {
      if (OCT.grab > 0) drawGrab(ctx, art, OCT.grab);
      drawOcto(ctx, art, t, CAM.s * (art.probe ? art.probe.base : 1));
    }
    return;
  }
  const res = Math.min(4, CAM.s * screenPx);
  if (!pourCanvas) {
    pourCanvas = document.createElement("canvas");
    pourCtx = pourCanvas.getContext("2d");
  }
  if (res !== pourRes || !pourCanvas.width) {
    pourRes = res;
    pourCanvas.width = Math.ceil(POUR_W * res);
    pourCanvas.height = Math.ceil(POUR_H * res);
  }
  const left = (Math.round((CAM.ox + ((sq ? SCENE.sx : OG.x) - POUR_W / 2) * CAM.s) * screenPx) / screenPx - CAM.ox) / CAM.s;
  const top = (Math.round((CAM.oy + (POUR.bottom - POUR_FLOOR) * CAM.s) * screenPx) / screenPx - CAM.oy) / CAM.s;
  const g = pourCtx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, pourCanvas.width, pourCanvas.height);
  g.setTransform(res, 0, 0, res, -left * res, -top * res);
  if (sq) drawSquatch(g, art);
  else {
    if (OCT.grab > 0) drawGrab(g, art, OCT.grab);
    drawOcto(g, art, t, res);
  }
  const full = sq ? SQUATCH_FLAT * SQ : octopusHeight(art.guests, ADULT);
  const right = left + POUR_W;
  const z0 = Math.max(left, POUR.x0 - POUR_TAPER);
  const z1 = Math.min(right, POUR.x1 + POUR_TAPER);
  const from = POUR.hide === "left" ? Math.max(left, POUR.x0) : left;
  const to = POUR.hide === "right" ? Math.min(right, POUR.x1) : right;
  pourStrip(ctx, left, top, from, Math.min(to, z0), 1);
  for (let x = Math.max(from, z0); x < Math.min(to, z1); x += POUR_STEP) {
    pourStrip(ctx, left, top, x, Math.min(x + POUR_STEP, to, z1), pourHeight(x + POUR_STEP / 2, POUR, full));
  }
  pourStrip(ctx, left, top, Math.max(from, z1), to, 1);
}

// His two arms on the near side, out to GRAB (Squatch's suit, the door's edge, the ball in the locker; `reach` 0 at
// home to 1 there), with a sucker on each tip.
const GRAB = { x: 0, y: 0, dy: 0 };
function grabAt(x, y, dy) {
  GRAB.x = x;
  GRAB.y = y;
  GRAB.dy = dy;
}
function drawGrab(ctx, art, reach) {
  if (art.only === "squatch" || art.only === "octopus-body" || reach <= 0) return;
  for (let i = 4; i < 6; i++) {
    const p = armAt(i, OG.x, OG.y, ADULT, OG.arms.k, 0, 1);
    ROOT.x0 = p.x0;
    ROOT.y0 = p.y0;
    const tx = GRAB.x;
    const ty = GRAB.y + (i === 4 ? 0 : GRAB.dy);
    ROOT.x1 = introMix(p.x1, tx, reach);
    ROOT.y1 = introMix(p.y1, ty, reach);
    drawOctopusArm(ctx, ADULT, ROOT.x0, ROOT.y0, ROOT.x1, ROOT.y1, (i === 4 ? -6 : 6) * (1 - reach * 0.6));
    if (reach > 0.96) {
      ctx.beginPath();
      ctx.arc(ROOT.x1, ROOT.y1, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#ffb4be";
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "#22242c";
      ctx.stroke();
    }
  }
}

// A double take: the times (fractions of the door beat) and how far he leans (toward the door is +), and his hop.
const TAKE = Object.freeze([
  [0.3, 0, 0],
  [0.36, 0.3, 0],
  [0.44, 0.3, 0],
  [0.48, -0.25, 0],
  [0.55, -0.25, 0],
  [0.6, 0.45, 14],
  [0.74, 0.45, 0],
]);
function takeAt(u, which) {
  if (u <= TAKE[0][0]) return 0;
  for (let i = 1; i < TAKE.length; i++) {
    const a = TAKE[i - 1];
    const b = TAKE[i];
    if (u <= b[0]) {
      const k = introEase((u - a[0]) / (b[0] - a[0]));
      return which === 1 ? introMix(a[1], b[1], k) : which === 2 ? (b[2] ? Math.sin(k * Math.PI) * b[2] : 0) : 0;
    }
  }
  return which === 1 ? TAKE[TAKE.length - 1][1] : 0;
}
// The door popping open on its spring, k from 0: swings out, overshoots, settles at about 1.7 radians.
const pop = (k) => (k <= 0 ? 0 : 1.7 * (1 - Math.exp(-5 * k) * Math.cos(11 * k)));

function resetScene() {
  HERO.flip = 1;
  HERO.lift = 0;
  HERO.rot = 0;
  HERO.shadow = true;
  HERO.suit = null;
  SUIT_ON.body = 0;
  SUIT_ON.helmet = 0;
  OCT.show = true;
  OCT.sx = 1;
  OCT.sy = 1;
  OCT.ball = false;
  OCT.ballUp = 0;
  OCT.grab = 0;
  POUR.on = false;
  POUR.squatch = false;
  OG.arms.k = 1;
  OG.arms.toward = 1;
  OG.arms.hug = false;
  OG.arms.tired = 0;
  SCENE.sq = true;
  SCENE.door = 0;
  SCENE.say = false;
  DS.inner = 0;
  DS.outer = 0;
  DS.lamp = "off";
  DS.air = 0;
  DS.puffs = 0;
  DS.lockers[0] = 0;
  DS.lockers[1] = 0;
  DS.suitIn = true;
  DS.ballIn = true;
}

// Gasping for air: it gulps (puffs out a little, never smaller) and flails its arms, with the tired puffs.
function gasp(t) {
  const g = Math.abs(Math.sin(t * 7));
  OCT.sx = 1 + 0.03 * g;
  OCT.sy = 1;
  OG.arms.k = 0.2 + 0.8 * g;
  OG.arms.tired = 1;
}
// The spare ball on its shelf in the airlock's second locker.
const LOCKER_BALL = Object.freeze({ x: DECK.lockers[1].x + DECK.lockers[1].w / 2, y: DECK.lockerTop + 40 });

// Where everyone is and what they do at this moment (fills SCENE, HERO, OG, OCT and DS).
function stage(b, t) {
  resetScene();
  const u = b.u;
  const F = DECK.floor;
  arms(-0.35, 0.35);
  if (b.id === "hug") {
    SCENE.sx = 650;
    SCENE.sy = 596;
    arms(0.4, -0.2);
    OG.x = 588;
    OG.y = 594;
    OG.arms.hug = true;
    SCENE.focus = 480;
  } else if (b.id === "line") {
    // He slips out of the hug; the octopus is left with its arms out.
    SCENE.sx = introMix(650, 690, span(u, 0, 0.2));
    SCENE.sy = 596;
    OG.x = 588;
    OG.y = 594;
    OG.arms.k = 1 - 0.25 * span(u, 0, 0.2);
    SCENE.say = u > 0.08;
    SCENE.focus = 480;
  } else if (b.id === "backup") {
    // He backs away to the snack bar, watching the octopus, which waddles after him.
    const k = span(u, 0, 1);
    SCENE.sx = introMix(690, 792, k);
    SCENE.sy = introMix(596, 604, k);
    HERO.rot = -0.1;
    HERO.lift = k > 0 && k < 1 ? hop(t, 9) : 0;
    OG.x = introMix(588, 660, k);
    OG.y = introMix(594, 600, k);
    OG.arms.k = 0.85 + 0.1 * Math.sin(t * 6);
    SCENE.focus = 480;
  } else if (b.id === "door") {
    // The bump, the door pops open, the double take, then he dives in head first.
    SCENE.door = pop(lin(u, 0.08, 0.3) * 1.2);
    SCENE.sx = 792 - 3 * Math.sin(lin(u, 0, 0.08) * Math.PI);
    SCENE.sy = 604;
    HERO.rot = takeAt(u, 1);
    HERO.lift = (u < 0.08 ? Math.sin((u / 0.08) * Math.PI) * 3 : 0) + takeAt(u, 2);
    if (u > 0.58 && u < 0.74) arms(-2.4, 2.4);
    if (u >= 0.74) {
      // Head first into the hole: tipped over toward it, low, and in.
      const tip = span(u, 0.74, 0.8);
      HERO.rot = introMix(0.45, 1.52, tip);
      HERO.shadow = false;
      SCENE.sy = introMix(604, DOOR.y + DOOR.h - 1, tip);
      SCENE.sx = introMix(792, DOOR.x + 24, span(u, 0.8, 0.98));
      arms(2.9, -2.9);
      pourThrough(DOOR.x, DOOR.x + 6, DOOR.y + 1, DOOR.y + DOOR.h, "right", true);
      SCENE.sq = u < 0.99;
    }
    OG.x = introMix(660, 735, span(u, 0, 0.9));
    OG.y = 600;
    OG.arms.k = 1;
    SCENE.focus = 480;
  } else if (b.id === "follow") {
    // The door slams; the octopus gets there, pries it open and squeezes in after him.
    SCENE.sq = false;
    SCENE.door = u < 0.08 ? 1.7 * (1 - lin(u, 0, 0.07)) : u < 0.44 ? 0 : pop(lin(u, 0.44, 0.62));
    OG.x = u < 0.62 ? introMix(735, 815, span(u, 0, 0.26)) : introMix(815, DOOR.x + DOOR.w + 110, span(u, 0.62, 0.96));
    OG.y = 604;
    // Two arms out to the handle on the door's free edge; they pull, and it pops open.
    if (u > 0.26 && u < 0.56) {
      OG.arms.hug = true;
      grabAt(DOOR.x + HANDLE.x + HANDLE.w / 2, DOOR.y + HANDLE.y + HANDLE.h / 2, -4);
      OCT.grab = span(u, 0.26, 0.4);
      if (u > 0.44) OG.x = 815 - 6 * span(u, 0.44, 0.52);
    }
    if (u >= 0.56) {
      // Arms first into the hole, then its whole body pours in after them, at full size.
      OG.arms.hug = true;
      // Going in is going into the dark inside the bar: past the hole's near edge it is out of sight.
      grabAt(DOOR.x + 30, DOOR.y + DOOR.h * 0.6, 8);
      OCT.grab = u < 0.84 ? span(u, 0.56, 0.66) : 1 - span(u, 0.84, 0.93);
      pourThrough(DOOR.x, DOOR.x + 6, DOOR.y + 1, DOOR.y + DOOR.h, "right");
    }
    OG.arms.k = u < 0.56 ? 0.9 : 0.4;
    OCT.show = u < 0.97;
    SCENE.focus = 480;
  } else if (b.id === "chute") {
    // Down the chute, arms up; out of its mouth onto the hallway floor, landing running.
    const p = Math.pow(lin(u, 0.06, 0.62), 1.5);
    if (u < 0.62) {
      chuteAt(p, PT);
      SCENE.sx = PT.x;
      SCENE.sy = PT.y + DECK.chute.r - 12;
      HERO.rot = -(Math.PI / 2 - PT.a) * 0.8;
      HERO.shadow = false;
      arms(-2.6, 2.6);
      SCENE.sq = u > 0.06;
    } else {
      const k = lin(u, 0.62, 0.82);
      SCENE.sx = u < 0.82 ? introMix(DECK.chute.x1, 400, k) : introMix(400, 470, span(u, 0.82, 1));
      SCENE.sy = F;
      HERO.lift = u < 0.82 ? Math.sin(k * Math.PI) * 20 : hop(t, 12);
      HERO.rot = u < 0.82 ? introMix(-0.6, 0, k) : 0;
      if (u < 0.82) arms(-2.6, 2.6);
      else runArms(t);
    }
    OCT.show = false;
    SCENE.focus = 480;
  } else if (b.id === "hallway") {
    // He runs down the hallway to the airlock; behind him the octopus pours out of the chute's mouth, arms first.
    SCENE.sx = introMix(470, 955, span(u, 0, 0.85));
    SCENE.sy = F;
    HERO.lift = u < 0.85 ? hop(t, 12) : 0;
    if (u < 0.85) runArms(t);
    const m = DECK.chute;
    OCT.show = u > 0.12;
    if (u < 0.5) {
      pourThrough(m.x1 - 6, m.x1 + 4, m.y1 - m.r, F, "left");
      OG.arms.hug = true;
      grabAt(m.x1 + 70, F - 8, -6);
      OCT.grab = u < 0.38 ? span(u, 0.12, 0.24) : 1 - span(u, 0.38, 0.5);
    }
    OG.x = u < 0.5 ? introMix(m.x1 - 80, m.x1 + 95, span(u, 0.22, 0.46)) : introMix(m.x1 + 95, 560, span(u, 0.62, 1));
    OG.y = F;
    OG.arms.k = u < 0.62 ? 0.3 : 0.85 + 0.1 * Math.sin(t * 6);
    // Both in sight: him running, and the octopus pouring out of the chute behind him.
    SCENE.focus = Math.max(480, Math.min(SCENE.sx, OG.x + 400));
  } else if (b.id === "inner") {
    // The inner door opens, he steps in, the door shuts behind him, and the lamp goes red.
    DS.inner = u < 0.6 ? span(u, 0.05, 0.3) : 1 - span(u, 0.6, 0.85);
    DS.lamp = u > 0.85 ? "red" : "off";
    SCENE.sx = introMix(955, 1110, span(u, 0.3, 0.6));
    SCENE.sy = F;
    HERO.lift = u > 0.3 && u < 0.6 ? hop(t, 12) : 0;
    if (u > 0.3 && u < 0.6) runArms(t);
    if (u > 0.62) HERO.rot = -0.12 * span(u, 0.62, 0.75);
    OG.x = introMix(560, 760, span(u, 0, 1));
    OG.y = F;
    OG.arms.k = 0.85 + 0.1 * Math.sin(t * 6);
    SCENE.focus = introMix(955, 1180, span(u, 0, 0.6));
  } else if (b.id === "suit") {
    // The locker opens; he pulls the suit on from his boots up, then the helmet comes down on his head.
    DS.lamp = "red";
    DS.lockers[0] = u < 0.9 ? span(u, 0.06, 0.18) : 1 - span(u, 0.9, 1);
    DS.suitIn = u < 0.28;
    SCENE.sx = introMix(1110, 1165, span(u, 0, 0.12));
    SCENE.sy = F;
    if (u > 0.18 && u < 0.28) arms(-0.35, -1.55);
    else if (u >= 0.28 && u < 0.9) arms(0.7 + Math.sin(t * 10) * 0.35, -0.7 - Math.sin(t * 10) * 0.35);
    SUIT_ON.body = span(u, 0.28, 0.66);
    SUIT_ON.helmet = span(u, 0.7, 0.9);
    HERO.suit = SUIT_ON;
    HERO.lift = u > 0.91 ? Math.sin(lin(u, 0.91, 1) * Math.PI) * 5 : 0;
    // Outside the inner door the octopus bonks into it, again and again.
    OG.x = u < 0.4 ? introMix(760, 945, span(u, 0, 0.4)) : 948 - 8 * Math.abs(Math.sin(t * 5));
    OG.y = F;
    OG.arms.k = 0.9;
    SCENE.focus = 1180;
  } else if (b.id === "vent") {
    // The vents take the air; the lamp goes green.
    DS.lamp = u < 0.78 ? "red" : "green";
    DS.puffs = lin(u, 0, 0.75);
    DS.air = lin(u, 0.2, 0.75);
    SCENE.sx = 1165;
    SCENE.sy = F;
    HERO.suit = true;
    HERO.rot = Math.sin(u * Math.PI * 2) * 0.1;
    OG.x = 948 - 8 * Math.abs(Math.sin(t * 5));
    OG.y = F;
    OG.arms.k = 0.9;
    SCENE.focus = 1180;
  } else if (b.id === "outer") {
    // The outer hatch opens and he steps out onto the walkway.
    DS.lamp = "green";
    DS.air = 1;
    DS.outer = span(u, 0, 0.4);
    SCENE.sx = introMix(1165, 1580, span(u, 0.25, 1));
    SCENE.sy = F;
    HERO.suit = true;
    HERO.lift = u > 0.25 ? hop(t, 10) : 0;
    if (u > 0.25) runArms(t);
    OG.x = 948 - 8 * Math.abs(Math.sin(t * 5));
    OG.y = F;
    OG.arms.k = 0.9;
    SCENE.focus = introMix(1180, 1330, span(u, 0.2, 1));
  } else if (b.id === "squeeze") {
    // The octopus pours in under the inner door through the crack, arms first, at full size; then it gasps.
    DS.lamp = "green";
    DS.air = 1;
    DS.outer = 1;
    DS.inner = u < 0.5 ? 0.17 * span(u, 0, 0.08) : 0.17 * (1 - span(u, 0.5, 0.58));
    if (u < 0.5) {
      pourThrough(DECK.innerX, DECK.innerX + DECK.slab, F - DS.inner * (F - DECK.doorTop) + 2, F, "");
      OG.arms.hug = true;
      grabAt(DECK.innerX + DECK.slab + 60, F - 6, -4);
      OCT.grab = u < 0.36 ? span(u, 0.06, 0.16) : 1 - span(u, 0.4, 0.5);
    }
    SCENE.sx = 1580;
    SCENE.sy = F;
    HERO.suit = true;
    HERO.rot = -0.14 * span(u, 0, 0.2);
    OG.x = u < 0.5 ? introMix(945, 1100, span(u, 0.16, 0.46)) : 1100;
    OG.y = F;
    if (u > 0.56) gasp(t);
    else OG.arms.k = 0.3;
    SCENE.focus = 1330;
  } else if (b.id === "helmet") {
    // Gasping, it grabs the spare clear ball from the other locker and plops it on; then it can breathe.
    DS.lamp = "green";
    DS.air = 1;
    DS.outer = 1;
    DS.lockers[1] = u < 0.88 ? span(u, 0.18, 0.3) : 1 - span(u, 0.88, 1);
    DS.ballIn = u < 0.46;
    SCENE.sx = 1580;
    SCENE.sy = F;
    HERO.suit = true;
    HERO.rot = -0.14;
    OG.x = introMix(1100, LOCKER_BALL.x - 20, span(u, 0, 0.26));
    OG.y = F;
    // Still gasping, two arms into the locker for the clear ball; down onto its head it comes, and it can breathe.
    if (u > 0.28 && u < 0.5) {
      OG.arms.hug = true;
      grabAt(LOCKER_BALL.x, LOCKER_BALL.y, 8);
      OCT.grab = span(u, 0.28, 0.4);
    }
    OCT.ball = u >= 0.46;
    OCT.ballUp = 40 * (1 - span(u, 0.46, 0.66));
    if (u < 0.66) gasp(t);
    else OG.arms.k = introMix(1, 0.3, span(u, 0.66, 0.85));
    SCENE.focus = 1330;
  } else if (b.id === "lunge") {
    // It lunges out of the hatch; two arms shoot out and their suckers stick on his suit; he tugs, pops free, runs.
    DS.lamp = "green";
    DS.air = 1;
    DS.outer = 1;
    HERO.suit = true;
    OCT.ball = true;
    OG.y = F;
    OG.arms.toward = 1;
    OG.arms.hug = true;
    OG.arms.k = 1;
    OG.x = u < 0.74 ? introMix(LOCKER_BALL.x - 20, 1450, span(u, 0, 0.25)) : introMix(1450, 1760, span(u, 0.74, 1));
    OCT.grab = u < 0.66 ? span(u, 0.14, 0.32) : 1 - span(u, 0.66, 0.74);
    if (u >= 0.74) OG.arms.hug = false;
    SCENE.sy = F;
    if (u < 0.32) {
      SCENE.sx = 1580;
      HERO.rot = -0.14;
    } else if (u < 0.5) {
      // Stuck: pulled back a step, arms up.
      SCENE.sx = introMix(1580, 1566, span(u, 0.32, 0.4));
      HERO.rot = -0.22;
      arms(-2.3, 2.3);
    } else if (u < 0.66) {
      // He tugs, leaning hard away.
      SCENE.sx = 1566 + Math.sin(t * 30) * 1.5;
      HERO.rot = 0.32;
      arms(1.4, 1.9);
    } else {
      SCENE.sx = introMix(1566, 2000, span(u, 0.66, 1));
      HERO.rot = 0;
      HERO.lift = hop(t, 12);
      runArms(t);
    }
    SCENE.focus = introMix(1330, 1760, span(u, 0.62, 1));
    grabAt(SCENE.sx - 10 * SQ, SCENE.sy - 13 * SQ, -8 * SQ);
  }
  SQ_AT.x = SCENE.sx;
  SQ_AT.y = SCENE.sy;
}

function paintStage(ctx, b, t, art) {
  const bare = !!art.bare;
  if (IN_HALL.has(b.id)) {
    if (!bare) paintHallRoom(ctx, art, t);
    if (!bare) paintBarDoor(ctx, SCENE.door);
    if (POUR.on && !POUR.squatch) {
      ctx.save();
      clipIntoDoor(ctx);
      drawPouring(ctx, art, t);
      ctx.restore();
    } else {
      if (OCT.grab > 0) drawGrab(ctx, art, OCT.grab);
      drawOcto(ctx, art, t, CAM.s * (art.probe ? art.probe.base : 1));
    }
    if (SCENE.sq) {
      if (POUR.on && POUR.squatch) {
        ctx.save();
        clipIntoDoor(ctx);
        drawPouring(ctx, art, t);
        ctx.restore();
      } else drawSquatch(ctx, art);
    }
    if (b.id === "hug" && art.only !== "squatch" && art.only !== "octopus-body" && art.guests) drawHug(ctx, OG, SQ_AT, SQ, ADULT, t, Math.min(1, b.u * 1.6));
  } else {
    if (!bare) paintDeck(ctx, DS, art.planet);
    if (POUR.on) drawPouring(ctx, art, t);
    else {
      if (OCT.grab > 0) drawGrab(ctx, art, OCT.grab);
      drawOcto(ctx, art, t, CAM.s * (art.probe ? art.probe.base : 1));
    }
    // Pouring under the inner door: the door is in front of it, down to the gap it pours through.
    if (!bare && b.id === "squeeze" && POUR.on) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(DECK.innerX - 4, DECK.doorTop, DECK.slab + 8, POUR.top - 2 - DECK.doorTop);
      ctx.clip();
      paintDeck(ctx, DS, null);
      ctx.restore();
    }
    if (SCENE.sq) drawSquatch(ctx, art);
  }
}

// The follow-the-action camera: the whole room fitted to the screen, never closer; it pans along the deck.
function camera(w, h, b) {
  const s = introCameraScale(w, h);
  const vw = w / s;
  const stageW = IN_HALL.has(b.id) ? VIEW_W : DECK.w;
  let left = (stageW - vw) / 2;
  if (vw < stageW) left = Math.max(0, Math.min(stageW - vw, SCENE.focus - vw / 2));
  CAM.s = s;
  CAM.ox = -left * s;
  CAM.oy = IN_HALL.has(b.id) ? (h - VIEW_H * s) / 2 : h / 2 - DECK.midY * s;
  CAM.back = IN_HALL.has(b.id) ? hallEdge : "#1b2140";
  return CAM;
}

const OCT_NOW = { show: false, x: 0, pour: false, x0: 0, x1: 0, hide: "", camS: 1, camX: 0, camY: 0, pose: OG, ball: false, ballUp: 0, hall: false };
/** Tests: where the octopus is at time t on a w by h screen, its pose, and the opening it is pouring through, if any. */
export function introOctopusAt(t, w, h) {
  const b = beatInto(Math.min(t, INTRO_LEN - 1e-6), BEAT);
  stage(b, t);
  camera(w, h, b);
  OCT_NOW.show = OCT.show;
  OCT_NOW.x = OG.x;
  OCT_NOW.pour = POUR.on && !POUR.squatch;
  OCT_NOW.x0 = POUR.x0;
  OCT_NOW.x1 = POUR.x1;
  OCT_NOW.hide = POUR.hide;
  OCT_NOW.camS = CAM.s;
  OCT_NOW.camX = CAM.ox;
  OCT_NOW.camY = CAM.oy;
  OCT_NOW.ball = OCT.ball;
  OCT_NOW.ballUp = OCT.ballUp;
  OCT_NOW.hall = IN_HALL.has(b.id);
  return OCT_NOW;
}

/** Tests: the camera's scale for a screen w by h (game pixels to screen pixels). */
export function introCameraScale(w, h) {
  return Math.min(w / VIEW_W, h / VIEW_H);
}

// "I gotta juke this fool": a speech bubble in screen pixels over his head, its tail to him, in the game's bubble type.
const LINE_FONT = '700 17px "Trebuchet MS", Arial, sans-serif';
function sayLine(ctx, w) {
  const font = 17;
  ctx.font = LINE_FONT;
  const tw = Math.ceil(ctx.measureText(INTRO_LINE).width);
  const bw = tw + 28;
  const bh = font + 22;
  const hx = CAM.ox + SCENE.sx * CAM.s;
  const top = CAM.oy + (SCENE.sy - 100 * SQ) * CAM.s;
  BUBBLE.w = bw;
  BUBBLE.h = bh;
  BUBBLE.x = Math.max(8, Math.min(w - bw - 8, hx - bw / 2));
  BUBBLE.y = Math.max(8, top - bh - 16);
  ctx.beginPath();
  ctx.roundRect(BUBBLE.x, BUBBLE.y, bw, bh, 14);
  ctx.fillStyle = "#fffdf8";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(INTRO_LINE, BUBBLE.x + bw / 2, BUBBLE.y + bh / 2 + 1);
  TARGET.x0 = hx - 6;
  TARGET.x1 = hx + 6;
  TARGET.y0 = top + 4;
  TARGET.y1 = top + 14;
  drawBubbleTail(ctx, BUBBLE, TARGET, "speech", "#fffdf8", INK, 2.5);
}

// How dark the room-change fade is at this moment, 0 to 1 (only between the hall and the deck).
function fadeAt(t) {
  let at = 0;
  for (let i = 0; i < INTRO_BEATS.length; i++) {
    const [id, len] = INTRO_BEATS[i];
    const end = at + len;
    if (t < end) {
      const next = INTRO_BEATS[i + 1];
      const prev = INTRO_BEATS[i - 1];
      if (next && IN_HALL.has(next[0]) !== IN_HALL.has(id) && end - t < FADE) return 1 - (end - t) / FADE;
      if (prev && IN_HALL.has(prev[0]) !== IN_HALL.has(id) && t - at < FADE) return 1 - (t - at) / FADE;
      return 0;
    }
    at = end;
  }
  return 0;
}

/**
 * Paints the opening at time t (seconds) on a w by h screen. art: { hall (the locked hall picture), guests
 * (guests.js), outfit, planet(cx, cy, r) }. Tests may pass bare (no rooms) and only ("squatch" or "octopus").
 */
export function paintSpacesuitIntro(ctx, w, h, t, art) {
  screenPx = ctx.canvas && ctx.canvas.width > 0 ? ctx.canvas.width / w : 1;
  const b = beatInto(Math.min(t, INTRO_LEN - 1e-6), BEAT);
  stage(b, t);
  const c = camera(w, h, b);
  ctx.save();
  if (!art.bare) {
    ctx.fillStyle = c.back;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.translate(c.ox, c.oy);
  ctx.scale(c.s, c.s);
  if (IN_HALL.has(b.id)) {
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, VIEW_H);
    ctx.clip();
  }
  paintStage(ctx, b, t, art);
  ctx.restore();
  if (SCENE.say && !art.bare) sayLine(ctx, w);
  const dark = art.bare ? 0 : fadeAt(t);
  if (dark > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, dark);
    ctx.fillStyle = VOID;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  return b;
}
