/**
 * Otis, the FOREVER Easter egg in Spacesuit Parkour (Brian, Dec 7 2026, approved with its words).
 *
 * Otis is Brian's real Bernedoodle (docs/spacesuit-parkour/otis-sheet.jpg): adult and lean, very curly, a black head
 * and ears, black going grey round the eyes, a cream and grey beard, a big black nose, a closed mouth, a white body
 * with a black saddle, a white-tipped tail, a navy collar, and a glass bubble helmet like Squatch's.
 *
 * The third gap of a FOREVER run drops Squatch into Otis's room under the catwalk (grey bed, water bowl, red chew
 * toy, a porthole with the planet, light coming down from the hole). The octopus falls in after him, Otis climbs on
 * the octopus, Squatch climbs on Otis and jumps out, Otis jumps out after him and dashes ahead. The run's part is
 * in spacesuit-feel.js; this file draws him and his room, and holds his numbers.
 *
 *   drawOtisSide(ctx, x, feetY, s, { flip, run, air })   his side, facing right (flip -1: left)
 *   drawOtisBack(ctx, x, feetY, s, { run, air, crouch, wag, bark })   from behind, running away from the camera
 *   drawOtisFace(ctx, x, y, r)   his face from the front, in the helmet
 *   paintOtisRoom(ctx, w, h, t, art)   the room and what happens in it, at t seconds
 */
import { paintIntroHero, paintIntroOctopus, introOctopusTop } from "./spacesuit-intro.js";

const INK = "#1e2430";
const BLACK = "#16181d";
const BLACK_HI = "#2c3038";
const GREY_EYE = "#6d717a";
const GREY_BROW = "#8f939b";
const WHITE = "#f6f3ec";
const WHITE_FAR = "#ddd7cb";
const CURL = "#cfc8b9";
const BEARD = "#ece6d8";
const BEARD_GREY = "#c9c3b6";
const NAVY = "#22346e";
const TAG = "#b8c0c8";
const GLASS = "rgba(143, 220, 255, 0.16)";
const TREAT = "#9c5f37";
const TREAT_DARK = "#6e3f22";

// The approved words (Brian, Dec 7 2026).
export const OTIS_WORDS = Object.freeze({ line: "Otis, come back!", home: "Head home", keep: "Keep running" });
// Which gap of a FOREVER run opens his room.
export const OTIS_GAP = 3;
// The room: how long it lasts, and its moments, in seconds from the fall.
export const OTIS_ROOM = Object.freeze({
  len: 5.6,
  land: 0.7,
  octoFrom: 1.2,
  octoLand: 1.9,
  otisFrom: 2.1,
  otisOn: 2.9,
  climbFrom: 3.0,
  climbOn: 3.6,
  outFrom: 3.7,
  outGone: 4.2,
  otisOut: 4.4,
  otisGone: 4.9,
  fadeIn: 0.3,
  fadeOut: 0.4,
});
// The chase, in steps of the course ahead of Squatch, and seconds.
export const OTIS_CHASE = Object.freeze({
  start: 30,
  dash: 190,
  dashLen: 1.1,
  drift: 40,
  treatPull: 90,
  hitPush: 70,
  sniffEvery: 5.5,
  sniffVary: 2.5,
  sniffLen: 1.4,
  sniffGain: 70,
  catchAt: 65,
  closest: 22,
  escapeAt: 460,
  lineLen: 2.6,
  catchLen: 1.3,
});
// After the catch: "Head home" adds a flat bonus, "Keep running" counts each second together this many times.
export const OTIS_SCORE = Object.freeze({ home: 30, together: 2 });

// The together part of the FOREVER score, in whole seconds: { home: true } or { together: seconds run together }.
export function otisBonus(o) {
  if (!o) return 0;
  if (o.home) return OTIS_SCORE.home;
  return Math.max(0, Math.round((o.together || 0) * (OTIS_SCORE.together - 1)));
}

// Little curls in his white coat, placed once (unit circle, angle): nothing is made while drawing.
const CURLS = [];
for (let i = 0; i < 22; i++) {
  const a = i * 2.399963;
  const d = Math.sqrt((i + 0.5) / 22) * 0.86;
  CURLS.push([Math.cos(a) * d, Math.sin(a) * d, (i * 1.7) % 6.28]);
}

// An ellipse with a curly edge: n bumps, each pushed out by b.
function curly(ctx, cx, cy, rx, ry, n, b, rot) {
  const r0 = rot || 0;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = r0 + (i / n) * Math.PI * 2;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else {
      const m = a - Math.PI / n;
      ctx.quadraticCurveTo(cx + Math.cos(m) * (rx + b * 2), cy + Math.sin(m) * (ry + b * 2), x, y);
    }
  }
  ctx.closePath();
}

function fillInk(ctx, fill, lw) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}

function curls(ctx, cx, cy, rx, ry, r, n) {
  ctx.strokeStyle = CURL;
  ctx.lineWidth = 1.2;
  ctx.lineCap = "round";
  for (let i = 0; i < Math.min(n, CURLS.length); i++) {
    const c = CURLS[i];
    ctx.beginPath();
    ctx.arc(cx + c[0] * rx, cy + c[1] * ry, r, c[2], c[2] + 3.8);
    ctx.stroke();
  }
}

// The glass goes behind his head (back) and only its rim and shine in front, so his colours stay true.
function helmetBack(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = GLASS;
  ctx.fill();
}

function helmet(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.84, -2.5, -1.7);
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2.4;
  ctx.stroke();
}

function otisLeg(ctx, x0, y0, x1, y1, x2, y2, color) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14.5;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x2 + 2, y2 - 1, 7.5, 4.6, 0, 0, Math.PI * 2);
  fillInk(ctx, color, 1.8);
}

// One leg of his side view: hx where it meets the body, side 1 front or 0 back, far the pair behind.
function sideLeg(ctx, hx, side, far, k, air) {
  const sw = air ? (side ? 0.9 : -0.9) * air : k * 0.55 * (side ? 1 : -1);
  const a = (far ? -1 : 1) * sw + (air && far ? sw * 2 : 0);
  const fx = hx + Math.sin(a) * 52;
  const fy = -58 + Math.cos(a) * 54;
  otisLeg(ctx, hx, -58, (hx + fx) / 2 + (side ? -3 : 4), (-58 + fy) / 2, fx, fy, far ? WHITE_FAR : WHITE);
}

/** His side, standing, running or in the air, facing right; feet at (x, feetY), s pixels a unit (about 120 tall). */
export function drawOtisSide(ctx, x, feetY, s, o) {
  const opt = o || {};
  const k = opt.run == null ? 0 : Math.sin(opt.run);
  const air = opt.air || 0;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(s * (opt.flip == null ? 1 : opt.flip), s);
  ctx.translate(0, -Math.abs(k) * 3 * (1 - air));
  // Legs: the far pair first, a shade darker; in the air the front pair reach forward and the back pair kick back.
  sideLeg(ctx, 38, 1, true, k, air);
  sideLeg(ctx, -28, 0, true, k, air);
  // The tail: up and curled forward, black at the base, a white curly tip.
  const wag = Math.sin((opt.run || 0) * 0.5) * 4;
  ctx.beginPath();
  ctx.moveTo(-40, -80);
  ctx.quadraticCurveTo(-64, -96, -54 + wag, -118);
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.strokeStyle = BLACK;
  ctx.lineWidth = 8.5;
  ctx.stroke();
  curly(ctx, -50 + wag, -122, 9, 8, 7, 1.4, 0.3);
  fillInk(ctx, WHITE, 1.8);
  // The body, white and curly, with the black saddle over the back.
  curly(ctx, 0, -70, 48, 23, 18, 1.6);
  fillInk(ctx, WHITE, 2.2);
  curls(ctx, 4, -64, 40, 14, 3, 12);
  curly(ctx, -8, -82, 31, 13, 11, 1.5, 0.2);
  fillInk(ctx, BLACK, 1.8);
  sideLeg(ctx, 32, 1, false, k, air);
  sideLeg(ctx, -34, 0, false, k, air);
  // Neck and chest, then the head, drawn big as on his sheet.
  helmetBack(ctx, 61, -103, 40);
  ctx.save();
  ctx.translate(50, -92);
  ctx.scale(1.22, 1.22);
  ctx.translate(-50, 92);
  curly(ctx, 40, -84, 16, 19, 9, 1.5);
  fillInk(ctx, WHITE, 2);
  curly(ctx, 52, -106, 19, 18, 12, 1.6);
  fillInk(ctx, BLACK, 2.2);
  ctx.beginPath();
  ctx.ellipse(48, -108, 6, 4, 0.4, 0, Math.PI * 2);
  ctx.fillStyle = BLACK_HI;
  ctx.fill();
  // Grey round the eye, the eye, the cream and grey beard, the big black nose and the closed mouth.
  ctx.beginPath();
  ctx.ellipse(61, -107, 7.5, 6.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = GREY_EYE;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(60, -113.5, 5, 3.6, 5.6);
  ctx.strokeStyle = GREY_BROW;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(63, -107, 2.9, 0, Math.PI * 2);
  ctx.fillStyle = "#0b0c0f";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(64, -108, 0.95, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  curly(ctx, 70, -95, 14, 10, 9, 1.3);
  fillInk(ctx, BEARD, 1.8);
  curly(ctx, 66, -87, 10, 6.5, 7, 1.1);
  fillInk(ctx, BEARD_GREY, 1.4);
  ctx.beginPath();
  ctx.ellipse(82.5, -100, 6, 4.8, 0, 0, Math.PI * 2);
  fillInk(ctx, "#0b0c0f", 1.2);
  ctx.beginPath();
  ctx.arc(83.5, -101.5, 1.3, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(79, -93.5);
  ctx.quadraticCurveTo(75, -91, 70, -92);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // The ear hangs at the back of the head.
  curly(ctx, 43, -92, 9, 17, 10, 1.4, 0.15);
  fillInk(ctx, BLACK, 1.8);
  // The navy collar with its tag.
  ctx.save();
  ctx.translate(41, -71);
  ctx.rotate(-0.55);
  ctx.beginPath();
  ctx.roundRect(-4.5, -15, 9, 30, 4);
  fillInk(ctx, NAVY, 1.6);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(50, -60, 3.2, 0, Math.PI * 2);
  fillInk(ctx, TAG, 1.2);
  ctx.restore();
  helmet(ctx, 61, -103, 40);
  ctx.restore();
}

/**
 * From behind, running away: his back legs, white rump, black saddle, the tail up with its white tip, and his black
 * curly head and ears in the helmet. Feet at (x, feetY), s pixels a unit (about 112 tall).
 */
export function drawOtisBack(ctx, x, feetY, s, o) {
  const opt = o || {};
  const k = opt.run == null ? 0 : Math.sin(opt.run);
  const air = opt.air || 0;
  const crouch = opt.crouch || 0;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(s * (1 + crouch * 0.12), s * (1 - crouch * 0.35));
  ctx.translate(0, -Math.abs(k) * 3 * (1 - air));
  const up = opt.bark ? -6 : 0;
  // The head is farther from the camera, so the body covers its lower half.
  helmetBack(ctx, 0, -88 + up, 26);
  helmet(ctx, 0, -88 + up, 26);
  curly(ctx, -14, -80 + up, 7.5, 14, 8, 1.3, 0.2);
  fillInk(ctx, BLACK, 1.8);
  curly(ctx, 14, -80 + up, 7.5, 14, 8, 1.3, -0.2);
  fillInk(ctx, BLACK, 1.8);
  curly(ctx, 0, -88 + up, 16, 16, 12, 1.5);
  fillInk(ctx, BLACK, 2);
  ctx.beginPath();
  ctx.roundRect(-13, -73 + up * 0.5, 26, 6, 3);
  fillInk(ctx, NAVY, 1.4);
  // The back legs, one up and one down as he runs; in the air both tuck.
  for (let side = -1; side <= 1; side += 2) {
    const lift = air ? 10 * air : Math.max(0, side * k) * 12;
    const fx = side * 12;
    otisLeg(ctx, side * 12, -42, side * 13, -22 - lift * 0.6, fx, -2 - lift, WHITE);
  }
  curly(ctx, 0, -50, 25, 21, 14, 1.5);
  fillInk(ctx, WHITE, 2.2);
  curls(ctx, 0, -44, 18, 12, 2.6, 9);
  curly(ctx, 0, -61, 21, 10, 10, 1.4);
  fillInk(ctx, BLACK, 1.8);
  // The tail stands up and wags.
  const wag = opt.wag || 0;
  ctx.beginPath();
  ctx.moveTo(4, -60);
  ctx.quadraticCurveTo(14 + wag * 0.5, -72, 24 + wag, -86);
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = BLACK;
  ctx.lineWidth = 7.5;
  ctx.stroke();
  curly(ctx, 27 + wag, -91, 8.5, 8, 7, 1.3, 0.4);
  fillInk(ctx, WHITE, 1.8);
  ctx.restore();
}

/** His face from the front in the helmet (the sheet's right-hand drawing), centred at (x, y), head radius r. */
export function drawOtisFace(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 40, r / 40);
  helmetBack(ctx, 0, 6, 62);
  curly(ctx, 0, 62, 40, 26, 14, 1.8);
  fillInk(ctx, WHITE, 2.4);
  curls(ctx, 0, 66, 30, 14, 3, 10);
  for (let side = -1; side <= 1; side += 2) {
    curly(ctx, side * 40, 14, 17, 34, 12, 2, side * 0.15);
    fillInk(ctx, BLACK, 2.2);
  }
  curly(ctx, 0, 0, 40, 39, 18, 2);
  fillInk(ctx, BLACK, 2.4);
  for (let side = -1; side <= 1; side += 2) {
    ctx.beginPath();
    ctx.ellipse(side * 15, -3, 12, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = GREY_EYE;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * 15, -13, 8, 3.7, 5.7);
    ctx.strokeStyle = GREY_BROW;
    ctx.lineWidth = 3.4;
    ctx.stroke();
  }
  curly(ctx, 0, 19, 22, 17, 12, 1.4);
  fillInk(ctx, BEARD, 2);
  curly(ctx, 0, 29, 16, 9, 9, 1.2);
  fillInk(ctx, BEARD_GREY, 1.6);
  for (let side = -1; side <= 1; side += 2) {
    ctx.beginPath();
    ctx.arc(side * 15, -3, 4.8, 0, Math.PI * 2);
    ctx.fillStyle = "#0b0c0f";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * 15 + 1.5, -4.6, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(0, 10, 8.5, 6.2, 0, 0, Math.PI * 2);
  fillInk(ctx, "#0b0c0f", 1.4);
  ctx.beginPath();
  ctx.arc(-2.5, 8, 1.7, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.lineTo(0, 21);
  ctx.moveTo(-7, 22);
  ctx.quadraticCurveTo(-3.5, 25, 0, 21);
  ctx.quadraticCurveTo(3.5, 25, 7, 22);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-27, 39, 54, 9, 4.5);
  fillInk(ctx, NAVY, 1.8);
  ctx.beginPath();
  ctx.arc(0, 53, 4.6, 0, Math.PI * 2);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = TAG;
  ctx.stroke();
  helmet(ctx, 0, 6, 62);
  ctx.restore();
}

/** A dog treat (a little bone biscuit) centred at (x, y), r across half its length. */
export function drawTreat(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  ctx.scale(r / 10, r / 10);
  ctx.beginPath();
  ctx.roundRect(-7, -2.8, 14, 5.6, 2);
  for (let sx = -1; sx <= 1; sx += 2) for (let sy = -1; sy <= 1; sy += 2) {
    ctx.moveTo(sx * 7 + 3.2, sy * 2.6);
    ctx.arc(sx * 7, sy * 2.6, 3.2, 0, Math.PI * 2);
  }
  ctx.fillStyle = TREAT;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = TREAT_DARK;
  ctx.stroke();
  ctx.restore();
}

/** A paw print, centred at (x, y), r across. */
export function drawPaw(ctx, x, y, r, color) {
  ctx.fillStyle = color || INK;
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.28, r * 0.42, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = -2.45 + i * 0.63;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.62, y + 0.05 * r + Math.sin(a) * r * 0.58, r * 0.16, r * 0.2, a + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

const STAGE_W = 960;
const STAGE_H = 640;
const FEET = 562;
const HOLE_X = 480;
const BED = { x: 742, y: 520 };
const OTIS_S = 1.15;
const SQ_LAND = 470;
const SQ_SIDE = 330;
const STARS_IN = [];
for (let i = 0; i < 26; i++) STARS_IN.push([(i * 73) % 300, (i * 41) % 90, i % 4 === 0 ? 2.4 : 1.4]);
const roomEase = (u) => u * u * (3 - 2 * u);
const roomSpan = (t, a, b) => roomEase(Math.max(0, Math.min(1, (t - a) / (b - a))));
const roomMix = (a, b, u) => a + (b - a) * u;
// On a tall screen the room's things sit closer round the hole (roomK below 1) so the porthole and the bed stay in.
let roomK = 1;
const rx = (x) => HOLE_X + (x - HOLE_X) * roomK;

// L, R, T, B: the screen's edges in stage units; the walls, ceiling and floor run out to them.
function roomWalls(ctx, planet, L, R, T, B) {
  ctx.fillStyle = "#1d222c";
  ctx.fillRect(L, T, R - L, -T);
  ctx.fillStyle = "#262c38";
  ctx.fillRect(L, 0, R - L, STAGE_H);
  ctx.strokeStyle = "#1d222c";
  ctx.lineWidth = 3;
  for (let x = 120 - 180 * Math.ceil((120 - L) / 180); x < R; x += 180) {
    ctx.beginPath();
    ctx.moveTo(x, 130);
    ctx.lineTo(x, 470);
    ctx.stroke();
  }
  ctx.fillStyle = "#2f3644";
  ctx.fillRect(L, 118, R - L, 22);
  ctx.strokeRect(L - 2, 118, R - L + 4, 22);
  // Pipes: one down the left wall, one along the right with an elbow.
  ctx.lineCap = "butt";
  for (let i = 0; i < 2; i++) {
    ctx.strokeStyle = i ? "#3a4250" : INK;
    ctx.lineWidth = i ? 18 : 24;
    ctx.beginPath();
    ctx.moveTo(rx(56), 140);
    ctx.lineTo(rx(56), 470);
    ctx.moveTo(rx(610), 232);
    ctx.lineTo(rx(880), 232);
    ctx.lineTo(rx(880), 400);
    ctx.stroke();
  }
  ctx.fillStyle = "#30363f";
  ctx.fillRect(L, 470, R - L, B - 470);
  ctx.strokeStyle = "#1b1f27";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(L, 470);
  ctx.lineTo(R, 470);
  ctx.stroke();
  ctx.lineWidth = 2;
  const deep = (B - 470) / (STAGE_H - 470);
  for (let x = -200 - 160 * Math.ceil(-L / 160); x < R + 200; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x + 80, 470);
    ctx.lineTo(x + 80 + (-120 + (x - 400) * 0.25) * deep, B);
    ctx.stroke();
  }
  // The porthole, with the planet in it.
  ctx.save();
  ctx.beginPath();
  const px = rx(250);
  ctx.arc(px, 300, 84, 0, Math.PI * 2);
  ctx.fillStyle = "#0e1430";
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = "#f7f8fb";
  for (const s of STARS_IN) ctx.fillRect(px - 80 + s[0] * 0.5, 225 + s[1] * 1.6, s[2], s[2]);
  if (planet) planet(px - 18, 322, 66);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(px, 300, 92, 0, Math.PI * 2);
  ctx.lineWidth = 18;
  ctx.strokeStyle = "#4a5160";
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(px, 300, 101, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px, 300, 83, 0, Math.PI * 2);
  ctx.stroke();
}

// The torn hole in the ceiling he fell through, the catwalk's sky beyond it, and the light coming down.
const HOLE_PTS = [[330, 0], [350, 52], [392, 44], [420, 78], [470, 62], [520, 86], [560, 56], [606, 70], [630, 0]];

function roomHole(ctx, T) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(330, T);
  for (const p of HOLE_PTS) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(630, T);
  ctx.closePath();
  ctx.fillStyle = "#0e1430";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#f7f8fb";
  for (let y = 0; y > T - 90; y -= 90) for (const s of STARS_IN) ctx.fillRect(330 + s[0], y + s[1] * 0.6, s[2], s[2]);
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(330, 28);
  ctx.lineTo(630, 18);
  ctx.stroke();
  ctx.restore();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#c9ced6";
  ctx.lineJoin = "miter";
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(392, 50);
  ctx.lineTo(580, 64);
  ctx.lineTo(700, FEET + 12);
  ctx.lineTo(270, FEET + 12);
  ctx.closePath();
  ctx.fillStyle = "rgba(220, 235, 255, 0.09)";
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(HOLE_X, FEET + 6, 220, 42, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(220, 235, 255, 0.13)";
  ctx.fill();
}

function roomThings(ctx) {
  // His bed.
  ctx.beginPath();
  const bx = rx(BED.x);
  ctx.ellipse(bx, BED.y + 8, 150, 42, 0, 0, Math.PI * 2);
  fillInk(ctx, "#4b505a", 3);
  ctx.beginPath();
  ctx.ellipse(bx, BED.y - 6, 124, 27, 0, 0, Math.PI * 2);
  fillInk(ctx, "#5d636e", 2.5);
  ctx.beginPath();
  ctx.ellipse(bx, BED.y - 3, 98, 17, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#555b66";
  ctx.fill();
  // The water bowl.
  const wx = rx(586);
  ctx.beginPath();
  ctx.moveTo(wx - 38, 568);
  ctx.lineTo(wx - 30, 588);
  ctx.lineTo(wx + 30, 588);
  ctx.lineTo(wx + 38, 568);
  ctx.closePath();
  fillInk(ctx, "#8a939d", 2.5);
  ctx.beginPath();
  ctx.ellipse(wx, 568, 38, 9, 0, 0, Math.PI * 2);
  fillInk(ctx, "#a7b0b9", 2.5);
  ctx.beginPath();
  ctx.ellipse(wx, 568, 28, 5.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#6fa6c9";
  ctx.fill();
  // The red chew toy.
  ctx.save();
  ctx.translate(rx(858), 600);
  ctx.rotate(-0.3);
  ctx.beginPath();
  ctx.roundRect(-30, -7, 60, 14, 5);
  for (let sx = -1; sx <= 1; sx += 2) for (let sy = -1; sy <= 1; sy += 2) {
    ctx.moveTo(sx * 30 + 9, sy * 6);
    ctx.arc(sx * 30, sy * 6, 9, 0, Math.PI * 2);
  }
  fillInk(ctx, "#d63a3a", 2.5);
  ctx.restore();
}

// Where everyone is at time t in the room.
// Reused every frame (no new objects while it plays). They start and end above the top of the tallest screen's shaft.
const PLACES = { sq: { x: 0, y: 0, on: false, air: 0, flip: 1 }, octo: { x: 0, y: 0, show: false }, ot: { x: 0, y: 0, flip: -1, air: 0 } };
const SKY_Y = -620;
const EXIT_Y = -460;
function roomPlaces(t, octoTop) {
  const R = OTIS_ROOM;
  const { sq, octo, ot } = PLACES;
  sq.x = SQ_LAND;
  sq.y = FEET;
  sq.on = t >= R.land - 0.05;
  sq.air = 0;
  sq.flip = 1;
  if (t < R.land) sq.y = roomMix(SKY_Y, FEET, (t / R.land) * (t / R.land));
  else if (t < R.climbFrom) {
    sq.x = roomMix(SQ_LAND, rx(SQ_SIDE), roomSpan(t, 0.85, 1.35));
    sq.flip = t > 1.35 ? 1 : -1;
  }
  octo.x = HOLE_X;
  octo.y = roomMix(SKY_Y - 80, FEET, Math.pow(Math.max(0, Math.min(1, (t - R.octoFrom) / (R.octoLand - R.octoFrom))), 2));
  octo.show = t >= R.octoFrom;
  const top = FEET - octoTop;
  ot.x = rx(BED.x);
  ot.y = BED.y - 10;
  ot.flip = -1;
  ot.air = 0;
  if (t >= R.otisFrom) {
    const u = roomSpan(t, R.otisFrom, R.otisOn);
    ot.x = roomMix(rx(BED.x), HOLE_X + 6, u);
    ot.y = roomMix(BED.y - 10, top + 4, u) - Math.sin(u * Math.PI) * 120;
    ot.air = u > 0 && u < 1 ? 1 : 0;
  }
  const back = top + 4 - 86 * OTIS_S;
  if (t >= R.climbFrom) {
    const u = roomSpan(t, R.climbFrom, R.climbOn);
    sq.x = roomMix(rx(SQ_SIDE), HOLE_X - 4, u);
    sq.y = roomMix(FEET, back, u) - Math.sin(u * Math.PI) * 70;
    sq.air = u < 1 ? 1 : 0;
    sq.flip = 1;
  }
  if (t >= R.outFrom) {
    const u = roomSpan(t, R.outFrom, R.outGone);
    sq.y = roomMix(back, EXIT_Y, u);
    sq.air = 1;
  }
  if (t >= R.otisOut) {
    const u = roomSpan(t, R.otisOut, R.otisGone);
    ot.y = roomMix(top + 4, EXIT_Y, u);
    ot.air = 1;
    ot.flip = 1;
  }
  return PLACES;
}

const ARMS_RUN = [{ a: -0.55 }, { a: 0.95 }];
const ARMS_UP = [{ a: -2.6 }, { a: 2.6 }];
const SIDE_POSE = { flip: 1, air: 0, run: 0 };
const HERO_POSE = { arms: null, flip: 1, shadow: true };

/**
 * Paints the room at t seconds (0 to OTIS_ROOM.len). art: { guests, outfit, planet(cx, cy, r) }. The 960 by 640
 * stage is scaled to the screen's height and kept on the hole, as the opening does.
 */
export function paintOtisRoom(ctx, w, h, t, art) {
  const R = OTIS_ROOM;
  roomK = Math.max(0.6, Math.min(1, 0.6 + ((w / h - 0.46) / 0.74) * 0.4));
  const s = Math.min(h / STAGE_H, w / (STAGE_W * roomK));
  const ox = w / 2 - HOLE_X * s;
  const oy = (h - STAGE_H * s) / 2;
  const L = -ox / s, R2 = (w - ox) / s, T = Math.min(0, -oy / s), B = Math.max(STAGE_H, (h - oy) / s);
  const guests = art.guests;
  const places = roomPlaces(t, introOctopusTop(guests));
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  roomWalls(ctx, art.planet, L, R2, T, B);
  roomHole(ctx, T);
  roomThings(ctx);
  // They fall in and leap out only through the hole, never through the ceiling round it.
  ctx.beginPath();
  ctx.rect(L, 0, R2 - L, B);
  ctx.rect(330, T, 300, -T);
  ctx.clip();
  const { sq, octo, ot } = places;
  if (octo.show) paintIntroOctopus(ctx, guests, octo.x, octo.y);
  // Squatch is always in front: on Otis's back he stands on him, not behind him.
  SIDE_POSE.flip = ot.flip;
  SIDE_POSE.air = ot.air;
  SIDE_POSE.run = ot.air ? 0 : t * 2;
  drawOtisSide(ctx, ot.x, ot.y, OTIS_S, SIDE_POSE);
  HERO_POSE.arms = sq.air ? ARMS_UP : sq.on && t < R.climbFrom ? ARMS_RUN : null;
  HERO_POSE.flip = sq.flip;
  HERO_POSE.shadow = sq.y > FEET - 4;
  paintIntroHero(ctx, sq.x, sq.y, HERO_POSE, art.outfit);
  ctx.restore();
  const dark = Math.max(1 - t / R.fadeIn, (t - (R.len - R.fadeOut)) / R.fadeOut);
  if (dark > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, dark);
    ctx.fillStyle = "#10141f";
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  return places;
}
