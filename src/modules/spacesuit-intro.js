/**
 * The opening of Spacesuit Parkour: it plays by itself, with no tap (Brian, Dec 4-5: "A: the opening plays itself").
 *
 *   paintSpacesuitIntro(ctx, w, h, t, { hall, guests, outfit })
 *
 * The octopus hugs Squatch in the party hall, Squatch says "I gotta juke this foo", runs to the snack bar, ducks
 * into the cabinet, dashes through the short tunnel under the ship (the octopus comes after him), twists the
 * airlock wheel, is suited up, and the octopus comes out of the airlock suited too as the outer door shuts; then
 * they run. Brian, Dec 7: one story, slow enough to follow. The camera follows Squatch, he walks or runs into each
 * shot from where the last one left him, a room change is a short fade, and each key moment is held.
 *
 * The drawings are the approved design stills (docs/spacesuit-parkour/render-stills.html: open-hug, open-line,
 * bar-run, bar-duck, tunnel-run, octo-tunnel, airlock-slam, suit-in-lock, close-outer, octo-close) on the locked
 * hall picture, with the real Squatch in the outfit chosen for the party in the dress-up (or the game's default),
 * the approved octopus guest (its crown is part of that picture) and the game's hug. The close-outer still's yellow
 * station door is left out, so the exit is the only yellow thing to go to; the dress-up's boots and bow keep their
 * own colours.
 */
import { drawSquatchArt, armEnds, SQUATCH_LOOK } from "./squatch-art.js";
import { drawPiece, drawOutfit } from "./party-art.js";
import { drawOctopusArmsOut, drawHug } from "./party-octopus-art.js";
import { PARTY_DEFAULT_OUTFIT } from "./party-outfit-save.js";

const INK = "#1e2430";
const WHITE = "#f7f8f4";
const NAVY = "#2b3a67";
const BLUE = "#3478f6";
const SKY = "#161b2e";
const VOID = "#10141f";
const HULL = "#2a3344";
const WINDOW = "#4d6278";
const WALK = "#d5dbe3";
const WALK_UNDER = "#7e8c9a";
const PAW = "#f4c39a";
const SCALE = 3.15;
// The octopus's size: measured once, the way the design stills size him, a little taller than suited Squatch.
let ADULT = (SCALE * 45) / 0.8;
let fitted = false;
// One measuring canvas, kept: iPhone Safari caps the memory all canvases share and frees dropped ones late, so a
// new one each frame while the guest pictures load can use it up and stop the page drawing.
let fitCanvas = null;
let fitTried = -Infinity;
// What he wore to the party (party-outfit-save.js): set by each paint from `art.outfit`.
let introOutfit = PARTY_DEFAULT_OUTFIT;
const RUN = [{ a: -0.55 }, { a: 0.95 }];
const STAGE_W = 960;
const STAGE_H = 640;

const SX = 960 / 1280;
const SY = 640 / 830;
// The snack bar's lower panel on the locked hall picture (docs/spacesuit-parkour/SPACESUIT-PARKOUR.md).
const CAB = { x: 1087 * SX, y: 718 * SY, w: (1230 - 1087) * SX, h: (754 - 718) * SY };

// The beats and how long each lasts, in seconds.
export const INTRO_BEATS = Object.freeze([
  ["hug", 1.8],
  ["line", 2.2],
  ["bar", 2.0],
  ["duck", 1.4],
  ["tunnel", 2.6],
  ["wheel", 2.0],
  ["suit", 1.9],
  ["outer", 2.9],
]);
// The room each beat is in; going from one room to the next fades through dark over FADE seconds each side.
const ROOM = { hug: "hall", line: "hall", bar: "hall", duck: "hall", tunnel: "tunnel", wheel: "lock", suit: "suit", outer: "out" };
const FADE = 0.35;
export const INTRO_LEN = INTRO_BEATS.reduce((n, b) => n + b[1], 0);
export const INTRO_LINE = "I gotta juke this foo";

export function introBeatAt(t) {
  let at = 0;
  for (const [id, len] of INTRO_BEATS) {
    if (t < at + len) return { id, u: (t - at) / len };
    at += len;
  }
  return { id: "done", u: 1 };
}

function introInk(ctx, fill, lw) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (lw) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

function sleeve(ctx, a, color) {
  const dx = a.hand.x - a.shoulder.x;
  const dy = a.hand.y - a.shoulder.y;
  const len = Math.hypot(dx, dy) || 1;
  const x1 = a.hand.x - (dx / len) * 3.1;
  const y1 = a.hand.y - (dy / len) * 3.1;
  const straight = a.elbow.x === a.hand.x && a.elbow.y === a.hand.y;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(a.shoulder.x, a.shoulder.y);
  ctx.lineTo(straight ? x1 : a.elbow.x, straight ? y1 : a.elbow.y);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.4;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.6;
  ctx.stroke();
}

// The bubble suit, in Squatch's own units, over his shirt and boots so their yellow is covered.
function bubbleSuit(ctx, arms) {
  ctx.beginPath();
  ctx.roundRect(-13.2, -22.5, 26.4, 16.2, 4);
  introInk(ctx, WHITE, 1.3);
  ctx.beginPath();
  ctx.roundRect(-4.6, -13.4, 9.2, 4.6, 1.2);
  introInk(ctx, BLUE, 1);
  ctx.beginPath();
  ctx.moveTo(-10, -11.2);
  ctx.lineTo(10, -11.2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const x of [-3.1, 3.1]) {
    ctx.beginPath();
    ctx.moveTo(x, -7.2);
    ctx.lineTo(x, -1.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7.4;
    ctx.stroke();
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 5.4;
    ctx.stroke();
  }
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(s * 7.2 - 6.2, -12, 12.4, 16, 2.4);
    introInk(ctx, NAVY, 1.3);
  }
  for (const a of armEnds(arms)) sleeve(ctx, a, WHITE);
  for (const a of armEnds(arms)) {
    ctx.beginPath();
    ctx.arc(a.hand.x, a.hand.y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = PAW;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, -33.5, 19.5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(143, 220, 255, 0.16)";
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  drawPiece(ctx, "tophat", 0, -54 - 26 * 0.95 * 0.48, 26, 0);
}

function drawHero(ctx, x, feetY, o) {
  const arms = o.arms || null;
  const flip = o.flip == null ? 1 : o.flip;
  if (o.shadow !== false) {
    ctx.beginPath();
    ctx.ellipse(x, feetY + SCALE, (SQUATCH_LOOK.bodyW + 6) * SCALE, 3.2 * SCALE, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(30,36,48,0.38)";
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, feetY - (o.lift || 0));
  if (flip !== 1) ctx.scale(Math.sign(flip) * Math.max(0.06, Math.abs(flip)), 1);
  drawSquatchArt(ctx, 0, 0, SCALE, { line: 2 * SCALE, arms, shadow: false, feet: true });
  if (o.suit) {
    // Suited, the helmet and the suit's boots take his head and leg pieces' places (the approved suit keeps its top
    // hat); his face piece shows through the glass.
    drawOutfit(ctx, 0, 0, SCALE, { ...introOutfit, head: "", legs: "" }, 1, { arms, picture: true });
    ctx.scale(SCALE, SCALE);
    bubbleSuit(ctx, arms);
  } else drawOutfit(ctx, 0, 0, SCALE, introOutfit, 1, { arms, picture: true });
  ctx.restore();
}

function drawOctopus(ctx, guests, x, feet, suit) {
  guests.drawId(ctx, "octopus-guest", x, feet, ADULT, 0);
  if (!suit) return;
  const h = guests.height("octopus-guest", ADULT);
  const k = h / 583;
  const cy = feet - h + 172 * k;
  const r = 122 * k;
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(143, 220, 255, 0.16)";
  ctx.fill();
  ctx.lineWidth = Math.max(3, 5 * k);
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, cy + r * 0.78, r * 0.78, Math.max(6, r * 0.16), 0, 0, Math.PI * 2);
  ctx.fillStyle = WHITE;
  ctx.fill();
  ctx.stroke();
}

// The suited Squatch and the suited octopus as the opening draws them, for the Otis room (spacesuit-otis.js).
export function paintIntroHero(ctx, x, feetY, o, outfit) {
  introOutfit = outfit || PARTY_DEFAULT_OUTFIT;
  // o is the caller's own reused object (no new one each frame); it gets the suit on.
  o.suit = true;
  drawHero(ctx, x, feetY, o);
}
export function paintIntroOctopus(ctx, guests, x, feet) {
  fitAdult(guests);
  drawOctopus(ctx, guests, x, feet, true);
}
// How far above its feet the top of the suited octopus's helmet is.
export function introOctopusTop(guests) {
  const h = guests.height("octopus-guest", ADULT);
  return h - 50 * (h / 583);
}

function inkHeight(c) {
  const { data, width, height } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 24) continue;
      if (y < top) top = y;
      bottom = y;
      break;
    }
  }
  return bottom < 0 ? 0 : bottom - top;
}

function fitAdult(guests) {
  if (fitted || typeof document === "undefined" || !guests) return;
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - fitTried < 300) return;
  if (!fitCanvas) {
    fitCanvas = document.createElement("canvas");
    fitCanvas.width = 700;
    fitCanvas.height = 700;
  }
  const c = fitCanvas;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  // Until the octopus's picture is in, try again only now and then.
  if (!guests.drawId(ctx, "octopus-guest", -9999, -9999, ADULT, 0)) {
    fitTried = now;
    return;
  }
  try {
    for (let i = 0; i < 8; i++) {
      ctx.clearRect(0, 0, 700, 700);
      drawHero(ctx, 350, 660, { suit: true, arms: null, shadow: false });
      const sq = inkHeight(c);
      ctx.clearRect(0, 0, 700, 700);
      if (!guests.drawId(ctx, "octopus-guest", 350, 660, ADULT, 0)) return;
      drawOctopus(ctx, { drawId() {}, height: (id, a) => guests.height(id, a) }, 350, 660, true);
      const oct = inkHeight(c);
      if (!sq || !oct) return;
      if (oct >= sq * 1.08) break;
      ADULT *= (sq * 1.12) / oct;
    }
  } catch (e) {
    // The browser would not let the pixels be read (the picture came from another site): keep the standard size.
    ADULT = (SCALE * 45) / 0.8;
  }
  fitted = true;
}

function hallBackdrop(ctx, hall) {
  if (hall && hall.complete && hall.naturalWidth) ctx.drawImage(hall, 0, 0, STAGE_W, STAGE_H);
  else {
    ctx.fillStyle = "#f4f1ea";
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }
}

function cabinetMark(ctx, open) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  if (open) {
    ctx.fillStyle = "#1a2030";
    ctx.fillRect(CAB.x, CAB.y, CAB.w * 0.72, CAB.h);
    ctx.strokeRect(CAB.x, CAB.y, CAB.w * 0.72, CAB.h);
    ctx.fillStyle = "#ececf0";
    ctx.fillRect(CAB.x + CAB.w * 0.62, CAB.y - 4, CAB.w * 0.4, CAB.h + 8);
    ctx.strokeRect(CAB.x + CAB.w * 0.62, CAB.y - 4, CAB.w * 0.4, CAB.h + 8);
    return;
  }
  ctx.strokeRect(CAB.x + 4, CAB.y + 2, CAB.w - 8, CAB.h - 4);
  ctx.beginPath();
  ctx.arc(CAB.x + CAB.w - 18, CAB.y + CAB.h / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
}

function tunnelRoom(ctx) {
  ctx.fillStyle = "#1c2430";
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.fillStyle = "#2a3340";
  ctx.fillRect(0, 430, STAGE_W, 210);
  ctx.strokeStyle = "#8a93a3";
  ctx.lineWidth = 8;
  for (let x = 80; x < STAGE_W; x += 140) {
    ctx.beginPath();
    ctx.moveTo(x, 80);
    ctx.lineTo(x, 430);
    ctx.stroke();
  }
  ctx.strokeStyle = "#5c6b7a";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(0, 120);
  ctx.lineTo(STAGE_W, 120);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 430, STAGE_W, 34);
}

function airlockRoom(ctx) {
  ctx.fillStyle = "#2c3548";
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.fillStyle = "#3e4b5e";
  ctx.fillRect(0, 500, STAGE_W, 140);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 501.5, 957, 137);
}

// The round airlock door with its wheel; spin turns the wheel, shut 0..1 swings an open door closed.
function roundDoor(ctx, x, y, r, spin, shut) {
  if (shut < 1) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = SKY;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.max(0.08, shut), 1);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = "#3a4454";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.rotate(spin);
  ctx.beginPath();
  ctx.moveTo(-28, 0);
  ctx.lineTo(28, 0);
  ctx.moveTo(0, -22);
  ctx.lineTo(0, 22);
  ctx.stroke();
  ctx.restore();
}

function sky(ctx) {
  ctx.fillStyle = SKY;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.fillStyle = VOID;
  ctx.fillRect(0, 560, STAGE_W, STAGE_H - 560);
  ctx.fillStyle = HULL;
  ctx.fillRect(0, 36, STAGE_W, 78);
  ctx.fillStyle = WINDOW;
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  for (const x of [48, 132, 720, 804]) {
    ctx.fillRect(x, 54, 34, 26);
    ctx.strokeRect(x + 1.5, 55.5, 31, 23);
  }
}

function platform(ctx, x, y, w) {
  ctx.fillStyle = WALK_UNDER;
  ctx.fillRect(x, y, w, 34);
  ctx.fillStyle = WALK;
  ctx.fillRect(x, y, w, 12);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, 31);
}

function sayLine(ctx, x, y, text) {
  ctx.font = "700 28px Trebuchet MS, Arial, sans-serif";
  const w = Math.ceil(ctx.measureText(text).width) + 36;
  const h = 54;
  const left = Math.max(16, Math.min(STAGE_W - w - 16, x - w / 2));
  const top = Math.max(16, y - h - 18);
  ctx.beginPath();
  ctx.roundRect(left, top, w, h, 16);
  ctx.fillStyle = "#f4f1ea";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, left + w / 2, top + h / 2);
}

const introEase = (u) => u * u * (3 - 2 * u);
const introMix = (a, b, u) => a + (b - a) * u;

const span = (u, a, b) => introEase(Math.max(0, Math.min(1, (u - a) / (b - a))));
const hop = (u, n) => Math.abs(Math.sin(u * Math.PI * n)) * 10;

// Where Squatch is in each beat (stage x): the camera follows him.
function heroX(b) {
  const u = b.u;
  if (b.id === "hug") return 520;
  if (b.id === "line") return introMix(520, 560, span(u, 0, 0.2));
  if (b.id === "bar") return introMix(560, CAB.x - 40, span(u, 0.1, 0.9));
  if (b.id === "duck") return CAB.x + 30;
  if (b.id === "tunnel") return introMix(40, 900, span(u, 0, 0.95));
  if (b.id === "wheel") return u < 0.85 ? introMix(60, 520, span(u, 0, 0.3)) : introMix(520, 640, span(u, 0.85, 1));
  if (b.id === "suit") return introMix(220, 480, span(u, 0, 0.35));
  return u < 0.75 ? introMix(220, 560, span(u, 0, 0.3)) : introMix(560, 920, span(u, 0.75, 1));
}

// Where the camera looks (stage x) and what fills the screen around the stage, per beat.
function focusOf(b) {
  const back = { hall: "#1b2140", tunnel: "#1c2430", lock: "#2c3548", suit: "#2c3548", out: SKY }[ROOM[b.id]];
  if (b.id === "hug") return { x: 440, back };
  if (b.id === "line") return { x: introMix(440, 530, span(b.u, 0, 0.5)), back };
  if (b.id === "duck") return { x: CAB.x - 40, back };
  if (b.id === "wheel") return { x: (heroX(b) + 700) / 2, back };
  if (b.id === "outer") return { x: Math.max(380, heroX(b) - 120), back };
  return { x: heroX(b), back };
}

function paintBeat(ctx, b, t, art) {
  const g = art.guests;
  const u = b.u;
  const x = heroX(b);
  if (b.id === "hug") {
    hallBackdrop(ctx, art.hall);
    const og = { id: "octopus-guest", x: 360, y: 500, arms: { k: 1, toward: 1, hug: true } };
    drawOctopusArmsOut(ctx, g, og, ADULT, t);
    drawHero(ctx, 520, 500, { arms: [{ a: 0.4 }, { a: -0.2 }] });
    drawHug(ctx, og, { x: 520, y: 500 }, SCALE, ADULT, t, 1);
  } else if (b.id === "line") {
    hallBackdrop(ctx, art.hall);
    // He slips out of the hug; the octopus is left with its arms out.
    const og = { id: "octopus-guest", x: introMix(360, 320, span(u, 0, 0.2)), y: 500, arms: { k: 1 - 0.4 * span(u, 0, 0.2), toward: 1, hug: false } };
    drawOctopusArmsOut(ctx, g, og, ADULT, t);
    drawHero(ctx, x, 500, { arms: u > 0.85 ? RUN : [{ a: 0.4 }, { a: -0.2 }] });
    if (u > 0.18) sayLine(ctx, x, 250, INTRO_LINE);
  } else if (b.id === "bar" || b.id === "duck") {
    hallBackdrop(ctx, art.hall);
    const duck = b.id === "duck";
    const open = duck && u > 0.15;
    cabinetMark(ctx, open);
    // The octopus sets off after him a moment later and gets to the bar as he is gone.
    const oc = duck ? introMix(520, 600, span(u, 0, 0.6)) : introMix(320, 520, span(u, 0.3, 1));
    const chase = { id: "octopus-guest", x: oc, y: duck ? introMix(530, 545, span(u, 0, 0.6)) : introMix(500, 530, span(u, 0.3, 1)), arms: { k: 0.85, toward: 1, hug: false } };
    drawOctopusArmsOut(ctx, g, chase, ADULT, t);
    if (duck) {
      const down = span(u, 0.2, 0.75);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, STAGE_W, CAB.y + CAB.h);
      ctx.clip();
      drawHero(ctx, x, CAB.y + 36 + down * 150, { arms: [{ a: 1.2 }, { a: 0.5 }] });
      ctx.restore();
      cabinetMark(ctx, open);
    } else drawHero(ctx, x, introMix(500, CAB.y + 20, span(u, 0.1, 0.9)), { arms: RUN, lift: u > 0.1 && u < 0.9 ? hop(u, 5) : 0 });
  } else if (b.id === "tunnel") {
    tunnelRoom(ctx);
    // It comes in behind him and closes the gap as they go.
    const og = { id: "octopus-guest", x: x - introMix(480, 210, span(u, 0.15, 0.85)), y: 430, arms: { k: 0.7, toward: 1, hug: false } };
    drawOctopusArmsOut(ctx, g, og, ADULT * 0.72, t);
    drawHero(ctx, x, 430, { arms: RUN, lift: hop(u, 7) });
  } else if (b.id === "wheel") {
    airlockRoom(ctx);
    const shut = 1 - span(u, 0.7, 0.85);
    roundDoor(ctx, 700, 340, 120, span(u, 0.3, 0.7) * Math.PI * 2, shut);
    const twist = u > 0.3 && u < 0.7;
    drawHero(ctx, x, 500, { arms: twist ? [{ a: -1.6 + Math.sin(u * Math.PI * 6) * 0.5 }, { a: 1.2 }] : RUN, lift: u < 0.3 || u > 0.85 ? hop(u, 4) : 0 });
  } else if (b.id === "suit") {
    airlockRoom(ctx);
    roundDoor(ctx, 180, 340, 110, Math.PI, span(u, 0.3, 0.45));
    // A full turn on the spot, and he comes round in the suit, his party look showing through the glass.
    const turn = span(u, 0.38, 0.62);
    drawHero(ctx, x, 500, { suit: turn >= 0.5, arms: u < 0.35 ? RUN : null, flip: Math.cos(turn * Math.PI * 2), lift: u < 0.35 ? hop(u, 3) : 0 });
  } else if (b.id === "outer") {
    sky(ctx);
    platform(ctx, 0, 500, STAGE_W);
    const out = span(u, 0.3, 0.55);
    const shut = span(u, 0.55, 0.7);
    roundDoor(ctx, 160, 360, 100, Math.PI, shut);
    const run = span(u, 0.75, 1);
    drawOctopus(ctx, g, introMix(170, 330, out) + 290 * run, 500, true);
    // He looks back at the octopus, then runs.
    const back = u > 0.58 && u < 0.75 ? -1 : 1;
    drawHero(ctx, x, 500, { suit: true, arms: u < 0.3 || u > 0.75 ? RUN : [{ a: -1.4 }, { a: 0.8 }], flip: back, lift: u < 0.3 || u > 0.75 ? hop(u, 5) : 0 });
  }
}

// How dark the room-change fade is at this moment, 0 to 1.
function fadeAt(t) {
  let at = 0;
  for (let i = 0; i < INTRO_BEATS.length; i++) {
    const [id, len] = INTRO_BEATS[i];
    const end = at + len;
    if (t < end) {
      const next = INTRO_BEATS[i + 1];
      const prev = INTRO_BEATS[i - 1];
      if (next && ROOM[next[0]] !== ROOM[id] && end - t < FADE) return 1 - (end - t) / FADE;
      if (prev && ROOM[prev[0]] !== ROOM[id] && t - at < FADE) return 1 - (t - at) / FADE;
      return 0;
    }
    at = end;
  }
  return 0;
}

/**
 * Paints the opening at time t (seconds). The 960 by 640 stage is scaled to the screen's height (on a narrow phone,
 * to show about 470 stage pixels across) and follows the action; what is outside the stage is the room's own colour.
 */
export function paintSpacesuitIntro(ctx, w, h, t, art) {
  introOutfit = art.outfit || PARTY_DEFAULT_OUTFIT;
  const b = introBeatAt(Math.min(t, INTRO_LEN - 1e-6));
  fitAdult(art.guests);
  const f = focusOf(b);
  const s = Math.min(h / STAGE_H, Math.max(w / STAGE_W, w / 470));
  const ox = STAGE_W * s <= w ? (w - STAGE_W * s) / 2 : Math.max(w - STAGE_W * s, Math.min(0, w / 2 - f.x * s));
  const oy = (h - STAGE_H * s) / 2;
  ctx.save();
  ctx.fillStyle = f.back;
  ctx.fillRect(0, 0, w, h);
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.rect(0, 0, STAGE_W, STAGE_H);
  ctx.clip();
  paintBeat(ctx, b, t, art);
  ctx.restore();
  const dark = fadeAt(t);
  if (dark > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, dark);
    ctx.fillStyle = VOID;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  return b;
}
