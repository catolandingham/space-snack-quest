/**
 * The lower deck of the Spacesuit Parkour opening: one side cutaway of the station, left to right (stage units, 640
 * tall, DECK.w wide): the chute down from the snack bar's surprise door, a plain hallway, the airlock (from the first
 * try's airlock cutaway: the lockers, the inner door, the lamp that goes red then green, the vents, the outer hatch),
 * and the walkway outside, above Jupiter. New small pieces, not locked rooms: the station's cream walls, tan floors and
 * dark outlines (the hallway's colours, docs/locked-rooms/hallway-room-empty-v7.png), the run's dark walkway with grey
 * rails, and the party night's tint over the rooms (night-look.js NIGHT_TINT). No words and nothing yellow.
 *
 *   paintDeck(ctx, state, planet)   state: { inner, outer (0 shut to 1 open), lamp ("off", "red", "green"), air (0 to
 *                                  1, how far the air has gone), puffs (0 to 1 through the vent), lockers [0..1, 0..1]
 *                                  (how far each locker door is open), suitIn, ballIn (still hanging inside) }
 */
import { NIGHT_TINT } from "./night-look.js";

const INK = "#1e2430";
export const DECK = Object.freeze({
  w: 2300,
  floor: 450,
  ceil: 250,
  doorTop: 300,
  hullTop: 200,
  hullRight: 1460,
  hullBottom: 530,
  neck: Object.freeze({ x0: 60, x1: 240 }),
  // Where the camera centres the deck, up and down.
  midY: 380,
  // The chute: from above the view, down through the deck above, to its mouth on the hallway floor.
  chute: Object.freeze({ x0: 150, y0: -80, cx: 130, cy: 380, x1: 300, y1: 428, r: 30 }),
  // The doors are slabs that slide up into the wall above them.
  innerX: 990,
  outerX: 1430,
  slab: 30,
  lockers: Object.freeze([Object.freeze({ x: 1196, w: 58 }), Object.freeze({ x: 1262, w: 58 })]),
  lockerTop: 332,
  lamp: Object.freeze({ x: 1215, y: 278, r: 9 }),
  ventTop: Object.freeze({ x: 1050, w: 56 }),
  ventFloor: Object.freeze({ x: 1330, w: 60 }),
  walkTo: 2300,
});

// Star positions, made once.
const STARS = new Float32Array(180);
for (let i = 0; i < 90; i++) {
  STARS[i * 2] = (i * 397) % 2400 - 50;
  STARS[i * 2 + 1] = (i * 211) % 980 - 260;
}

function deckBox(ctx, x, y, w, h, fill, lw, r) {
  ctx.beginPath();
  if (r) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}

/** The point on the chute's middle line at u (0 top, 1 mouth), into out (reused), with its slope angle. */
export function chuteAt(u, out) {
  const c = DECK.chute;
  const v = 1 - u;
  out.x = v * v * c.x0 + 2 * v * u * c.cx + u * u * c.x1;
  out.y = v * v * c.y0 + 2 * v * u * c.cy + u * u * c.y1;
  const dx = 2 * v * (c.cx - c.x0) + 2 * u * (c.x1 - c.cx);
  const dy = 2 * v * (c.cy - c.y0) + 2 * u * (c.y1 - c.cy);
  out.a = Math.atan2(dy, dx);
  return out;
}

function chutePath(ctx) {
  const c = DECK.chute;
  ctx.beginPath();
  ctx.moveTo(c.x0, c.y0);
  ctx.quadraticCurveTo(c.cx, c.cy, c.x1, c.y1);
}

function slabDoor(ctx, x, open, fill) {
  const h = DECK.floor - DECK.doorTop;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 4, DECK.doorTop, DECK.slab + 8, h + 4);
  ctx.clip();
  const y = DECK.doorTop - h * Math.max(0, Math.min(1, open));
  deckBox(ctx, x, y, DECK.slab, h, fill, 3, 3);
  ctx.beginPath();
  ctx.moveTo(x + DECK.slab / 2, y + 14);
  ctx.lineTo(x + DECK.slab / 2, y + h - 14);
  ctx.strokeStyle = "#9aa3b2";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function locker(ctx, L, open, inside) {
  const top = DECK.lockerTop;
  const h = DECK.floor - 2 - top;
  deckBox(ctx, L.x, top, L.w, h, "#3a4454", 3, 3);
  if (inside === "suit") {
    // The suit on its hook, its helmet on the shelf above.
    deckBox(ctx, L.x + 14, top + 46, L.w - 28, 40, "#f7f8f4", 2, 5);
    deckBox(ctx, L.x + 17, top + 86, 10, 22, "#2b3a67", 2, 2);
    deckBox(ctx, L.x + L.w - 27, top + 86, 10, 22, "#2b3a67", 2, 2);
    ctx.beginPath();
    ctx.arc(L.x + L.w / 2, top + 24, 15, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(143, 220, 255, 0.3)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else if (inside === "ball") {
    ctx.beginPath();
    ctx.arc(L.x + L.w / 2, top + 40, 22, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(143, 220, 255, 0.3)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(L.x + L.w / 2, top + 58, 17, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f7f8f4";
    ctx.fill();
    ctx.stroke();
  }
  // The door swings open on its right edge.
  const k = Math.cos(Math.max(0, Math.min(1, open)) * Math.PI * 0.62);
  const dw = L.w * k;
  deckBox(ctx, L.x + L.w - dw, top, Math.max(4, dw), h, "#d9d0c4", 3, 3);
  if (dw > 16) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(L.x + L.w - dw + 10, top + 14 + i * 7);
      ctx.lineTo(L.x + L.w - 10, top + 14 + i * 7);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    deckBox(ctx, L.x + L.w - dw + 8, top + h * 0.5, 6, 16, "#9aa3b2", 2, 2);
  }
}

function vent(ctx, x, y, w) {
  deckBox(ctx, x, y - 4, w, 8, "#9aa3b2", 2, 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w * i) / 5, y - 3);
    ctx.lineTo(x + (w * i) / 5, y + 3);
    ctx.stroke();
  }
}

// `toTop`: the neck only down to the module, for the tint, which must not go over the module twice.
function hullPath(ctx, neck, toTop) {
  ctx.beginPath();
  if (neck) ctx.rect(DECK.neck.x0, -1200, DECK.neck.x1 - DECK.neck.x0, 1200 + DECK.hullTop + (toTop ? 0 : 12));
  else ctx.roundRect(-1200, DECK.hullTop, DECK.hullRight + 1200, DECK.hullBottom - DECK.hullTop, 22);
}

/** The space behind everything, the stars, and Jupiter (`planet(cx, cy, r)`, the run's own). */
function deckSpace(ctx, planet) {
  ctx.fillStyle = "#1b2140";
  ctx.fillRect(-1200, -1200, DECK.w + 2400, 3200);
  ctx.fillStyle = "#f7f8fb";
  for (let i = 0; i < STARS.length; i += 2) ctx.fillRect(STARS[i], STARS[i + 1], i % 10 === 0 ? 2.4 : 1.6, i % 10 === 0 ? 2.4 : 1.6);
  if (planet) planet(2120, 760, 340);
}

/** The deck at one moment (see the file's top). Stage units: call with the camera already applied. */
export function paintDeck(ctx, s, planet) {
  deckSpace(ctx, planet);
  const F = DECK.floor;
  const C = DECK.ceil;
  // The hull, cut away: a module of white hull round the rooms, its neck carrying the chute up to the party deck.
  ctx.lineJoin = "round";
  ctx.lineWidth = 10;
  ctx.strokeStyle = INK;
  hullPath(ctx, false);
  ctx.stroke();
  hullPath(ctx, true);
  ctx.stroke();
  ctx.fillStyle = "#eaf2ff";
  hullPath(ctx, false);
  ctx.fill();
  hullPath(ctx, true);
  ctx.fill();
  deckBox(ctx, 20, C, DECK.outerX - 20, F + 22 - C, "#f3f1ea", 0, 0);
  // The airlock's walls go a little blue as its air goes.
  deckBox(ctx, DECK.innerX + DECK.slab, C, DECK.outerX - DECK.innerX - DECK.slab, F - C, s.air > 0.5 ? "#e7eef4" : "#efe8dc", 0, 0);
  deckBox(ctx, 20, F, DECK.outerX - 20, 22, "#e8e4da", 0, 0);
  deckBox(ctx, DECK.innerX, F, DECK.outerX - DECK.innerX, 22, "#d7cec2", 0, 0);
  // The wall line along the hallway, and the wall above each door.
  ctx.beginPath();
  ctx.moveTo(20, F - 70);
  ctx.lineTo(DECK.innerX, F - 70);
  ctx.strokeStyle = "#c8c3b6";
  ctx.lineWidth = 3;
  ctx.stroke();
  deckBox(ctx, DECK.innerX - 4, C, DECK.slab + 8, DECK.doorTop - C, "#c9ced8", 3, 0);
  deckBox(ctx, DECK.outerX - 4, C, DECK.slab + 4, DECK.doorTop - C, "#c9ced8", 3, 0);
  ctx.beginPath();
  ctx.rect(20, C, DECK.outerX - 20, F + 22 - C);
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, F);
  ctx.lineTo(DECK.outerX, F);
  ctx.lineWidth = 3;
  ctx.stroke();
  // The chute: a grey tube, cut open so he shows sliding down inside it; its mouth on the hallway floor.
  chutePath(ctx);
  ctx.lineCap = "butt";
  ctx.strokeStyle = INK;
  ctx.lineWidth = DECK.chute.r * 2 + 8;
  ctx.stroke();
  ctx.strokeStyle = "#c5ced8";
  ctx.lineWidth = DECK.chute.r * 2;
  ctx.stroke();
  ctx.strokeStyle = "#5c6b7a";
  ctx.lineWidth = DECK.chute.r * 2 - 16;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(DECK.chute.x1, DECK.chute.y1, 7, DECK.chute.r + 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#c5ced8";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // The airlock: vents, lockers, doors.
  vent(ctx, DECK.ventTop.x, C + 6, DECK.ventTop.w);
  vent(ctx, DECK.ventFloor.x, F - 4, DECK.ventFloor.w);
  locker(ctx, DECK.lockers[0], s.lockers[0], s.suitIn ? "suit" : "");
  locker(ctx, DECK.lockers[1], s.lockers[1], s.ballIn ? "ball" : "");
  // Behind the outer hatch, the way out to space.
  deckBox(ctx, DECK.outerX, DECK.doorTop, DECK.slab, F - DECK.doorTop, "#1b2140", 0, 0);
  slabDoor(ctx, DECK.innerX, s.inner, "#d5dbe3");
  slabDoor(ctx, DECK.outerX, s.outer, "#c5ced8");
  // The party night's tint over the rooms (not over space), as every room has at night.
  ctx.save();
  ctx.globalAlpha = NIGHT_TINT.alpha * 0.6;
  ctx.fillStyle = NIGHT_TINT.color;
  hullPath(ctx, false);
  ctx.fill();
  hullPath(ctx, true, true);
  ctx.fill();
  ctx.restore();
  // The lamp keeps its light over the tint.
  ctx.beginPath();
  ctx.arc(DECK.lamp.x, DECK.lamp.y, DECK.lamp.r, 0, Math.PI * 2);
  ctx.fillStyle = s.lamp === "red" ? "#e23b32" : s.lamp === "green" ? "#3cb371" : "#8a938c";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // The air going: white puffs drawn in to the two vents.
  if (s.puffs > 0 && s.puffs < 1) {
    ctx.save();
    ctx.globalAlpha = 0.85 * Math.sin(s.puffs * Math.PI);
    ctx.fillStyle = "#f7f8fb";
    for (let i = 0; i < 6; i++) {
      const up = i % 2 === 0;
      const vx = up ? DECK.ventTop.x + DECK.ventTop.w / 2 : DECK.ventFloor.x + DECK.ventFloor.w / 2;
      const vy = up ? C + 8 : F - 6;
      const k = (s.puffs * 2.2 + i / 6) % 1;
      const sx = DECK.innerX + 60 + (i * 61) % 300;
      const sy = C + 60 + (i * 37) % 120;
      ctx.beginPath();
      ctx.arc(sx + (vx - sx) * k, sy + (vy - sy) * k, 9 * (1 - k) + 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // Outside: the run's dark walkway with its grey rail, out from the outer hatch.
  const x0 = DECK.outerX + DECK.slab;
  deckBox(ctx, x0, F, DECK.walkTo - x0 + 200, 14, "#3a4454", 3, 0);
  deckBox(ctx, x0, F + 14, DECK.walkTo - x0 + 200, 8, "#8a96a6", 2, 0);
  ctx.strokeStyle = "#9aa3b2";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x0, F - 38);
  ctx.lineTo(DECK.walkTo + 200, F - 38);
  for (let x = x0 + 40; x < DECK.walkTo + 200; x += 90) {
    ctx.moveTo(x, F - 38);
    ctx.lineTo(x, F);
  }
  ctx.stroke();
}
