/**
 * The office's wall of video feeds (Brian, 2026-11-28: "in the office, we should be able to go and look at the video
 * feeds in the corner and see some different feeds and maybe something funny there as well").
 *
 * The wall is the 2x2 screens in the top-left of the escape week's office (escape-place.js OFFICE.screens, the locked
 * picture's monitor housing). It is optional. Yellow is only "go here and act" (outline.js; DECISIONS, 2026-11-28, two
 * kinds of light). A soft white glow (named-glow.js) is how a thing reads as something to notice, not the goal: the
 * "?" tiles and a piece lying on the floor use the same glow. DECISIONS also says optional things a line does not name
 * have no outline and players discover them; this wall has no chip and no new words (a line would need Brian's yes),
 * so the white glow is the cue, on the grey housing where it can be seen. It is never the gold goal line.
 *
 * One way in: LOOK · screens (escape.js), and a tap on the wall does that same thing. The close-up opens with the
 * loading bay on the first feed. The gallery's ✕ (evening-art.js drawCloseX) closes it, and so does Escape. Then
 * Squatch and Mops say the lines they already say for LOOK · screens. The feeds cycle through rooms. Four are
 * wordless jokes. Timestamp digits and corner marks, no other words.
 */
import { OFFICE } from "./escape-place.js";
import { drawNamedGlow } from "./named-glow.js";
import { openFullScreen, closeFullScreen } from "./fullscreen.js";
import { drawCloseX } from "./evening-art.js";
import { LOCKED_LOOK, lookRound, lookFill, lookShine } from "./locked-look.js";
import { drawRobot } from "./loading-bay-art.js";
import { ROBOT_SIZE } from "./loading-bay-place.js";
import { createGuestArt, GUEST_EYES, TEAL_PX } from "./guests.js";
import { drawOctopusArmsOut } from "./party-octopus-art.js";

/** How long one room stays on a feed before the next, in seconds. The four screens are staggered. */
const FEED_HOLD = 3.4;
/** Rooms the cameras cycle through. Four are the jokes; the others are the station, so the wall is feeds, not a cartoon. */
const FEED_ROOMS = Object.freeze(["bay", "charger", "hallway", "vendor", "hall", "jog", "vacuum"]);
/** The close-up's name for the page (not drawn). */
export const FEED_LABEL = "security feeds";
/** The approved octopus picture, in its own pixels (party-octopus-art.js). Eyes are shut over it. */
const OCTOPUS_PIC = Object.freeze({ w: 253, h: 583 });

const guestArt = createGuestArt();
let getEngine = () => null;
let onClosed = null;
let onEscape = null;
let finishing = false;
let viewSize = { w: 0, h: 0 };
let closeDown = false;

/** The escape hands its engine over, so the close-up can leave when the office does. */
export function watchCameraFeeds(fn) {
  getEngine = typeof fn === "function" ? fn : () => null;
}

/** True while LOOK · screens is showing the feeds (the office, that step, no other close-up). */
function watchingFeeds() {
  const e = getEngine();
  if (!e) return false;
  const l = e.get("ch1Escape");
  return !!(l && e.room() === "office" && l.step === "screened" && !l.cu);
}

/**
 * The four feeds, and the ✕ below them in the dark frame (the gallery's ✕ sits below the photo the same way).
 * Screen pixels. The button's disc does not meet a feed.
 */
export function feedLayout(w, h) {
  const m = Math.max(14, Math.round(Math.min(w, h) * 0.04));
  const r = Math.max(28, Math.min(40, Math.min(w, h) * 0.05));
  const band = r * 2 + m;
  const house = { x: m, y: m, w: Math.max(40, w - m * 2), h: Math.max(40, h - m - band - m) };
  const gap = Math.max(8, Math.round(Math.min(house.w, house.h) * 0.028));
  const sw = (house.w - gap * 3) / 2;
  const sh = (house.h - gap * 3) / 2;
  const cells = [0, 1, 2, 3].map((i) => {
    const col = i % 2,
      row = (i / 2) | 0;
    return { x: house.x + gap + col * (sw + gap), y: house.y + gap + row * (sh + gap), w: sw, h: sh };
  });
  // in the dark band under the housing, to the right, the way the gallery's ✕ sits below the photo
  const close = { x: w - m - r, y: house.y + house.h + band * 0.5, r };
  return { house, cells, close };
}

/** Where the ✕ sits on a screen of `w` by `h` (screen pixels). */
export function feedCloseAt(w, h) {
  return feedLayout(w, h).close;
}

/**
 * Opens the feeds. `done` runs when the player closes them (the ✕ or Escape), not when the office goes away.
 */
export function openOfficeFeeds(done) {
  onClosed = typeof done === "function" ? done : null;
  closeDown = false;
  if (onEscape) window.removeEventListener("keydown", onEscape, true);
  onEscape = (ev) => {
    if (ev.code !== "Escape" && ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopPropagation();
    finishFeeds(true);
  };
  window.addEventListener("keydown", onEscape, true);
  openFullScreen({
    label: FEED_LABEL,
    draw(ctx, w, h, t) {
      viewSize = { w, h };
      if (!watchingFeeds()) return finishFeeds(false);
      paintSecurityWall(ctx, w, h, t);
      const c = feedCloseAt(w, h);
      drawCloseX(ctx, c.x, c.y, c.r);
    },
    pointer(kind, x, y) {
      const c = feedCloseAt(viewSize.w, viewSize.h);
      const on = c.r > 0 && Math.hypot(x - c.x, y - c.y) <= c.r + 8;
      if (kind === "down") closeDown = on;
      if (kind === "up" && closeDown && on) finishFeeds(true);
      if (kind === "up") closeDown = false;
    },
  });
}

/** `play` runs the LOOK · screens lines. Leaving the office just closes. */
function finishFeeds(play) {
  if (finishing) return;
  finishing = true;
  const done = play ? onClosed : null;
  onClosed = null;
  closeDown = false;
  if (onEscape) (window.removeEventListener("keydown", onEscape, true), (onEscape = null));
  closeFullScreen();
  finishing = false;
  done && done();
}

/**
 * The soft white glow on the monitor housing (inset, so the bright stroke sits on the grey frame, not the cream wall).
 * No gold. Returns true when it drew.
 */
export function drawOfficeFeedGlow(ctx, t) {
  // On the housing's own dark edge, where a white stroke can be seen. Not the gold goal line.
  drawNamedGlow(ctx, OFFICE.screens.thing, t, 1, 1.7);
  return true;
}

/** Which room screen `i` (0 to 3) shows at time `t`. Screen 0 is the loading bay when the close-up opens. */
export function feedRoomAt(i, t) {
  const n = FEED_ROOMS.length;
  return FEED_ROOMS[Math.floor(Math.max(0, t) / FEED_HOLD + i) % n];
}

function paintSecurityWall(ctx, w, h, t) {
  const L = LOCKED_LOOK,
    lay = feedLayout(w, h),
    house = lay.house;
  ctx.fillStyle = "#12151c";
  ctx.fillRect(0, 0, w, h);
  lookRound(ctx, house.x, house.y, house.w, house.h, 10);
  lookFill(ctx, L.desk, 3);
  lay.cells.forEach((cell, i) => drawOneFeed(ctx, cell, feedRoomAt(i, t), t, i));
}

function drawOneFeed(ctx, cell, room, t, screen) {
  const L = LOCKED_LOOK,
    bezel = Math.max(6, Math.min(cell.w, cell.h) * 0.045),
    inner = { x: cell.x + bezel, y: cell.y + bezel, w: cell.w - bezel * 2, h: cell.h - bezel * 2 };
  lookRound(ctx, cell.x, cell.y, cell.w, cell.h, 4);
  lookFill(ctx, L.bezel, 2);
  // the red lamp on the bezel (the office picture has one). No word with it.
  ctx.beginPath();
  ctx.arc(cell.x + cell.w - bezel * 0.85, cell.y + bezel * 0.7, Math.max(2.5, bezel * 0.28), 0, Math.PI * 2);
  ctx.fillStyle = L.red;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.rect(inner.x, inner.y, inner.w, inner.h);
  ctx.clip();
  ctx.fillStyle = "rgb(36,42,62)";
  ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
  const flick = 0.9 + 0.1 * Math.sin(t * 17 + screen);
  ctx.save();
  ctx.globalAlpha = flick;
  (DRAW_FEED[room] || drawFeedBay)(ctx, inner, t);
  ctx.restore();
  drawFeedGrain(ctx, inner, t, screen);
  drawFeedCorners(ctx, inner);
  drawFeedStamp(ctx, inner, t, screen);
  ctx.restore();
}

const DRAW_FEED = {
  bay: drawFeedBay,
  hall: drawFeedHall,
  hallway: drawFeedHallway,
  charger: drawFeedCharger,
  vendor: drawFeedVendor,
  jog: drawFeedJog,
  vacuum: drawFeedVacuum,
};

function feedRoom(ctx, b, horizon) {
  const L = LOCKED_LOOK,
    y = b.y + b.h * horizon;
  ctx.fillStyle = L.feedWall;
  ctx.fillRect(b.x, b.y, b.w, b.h * horizon);
  ctx.fillStyle = L.feedFloor;
  ctx.fillRect(b.x, y, b.w, b.h * (1 - horizon));
  ctx.fillStyle = "rgb(170,166,158)";
  ctx.fillRect(b.x, y, b.w, Math.max(1, b.h * 0.008));
}

function feedBox(ctx, x, y, w, h, fill, r, lw) {
  lookRound(ctx, x, y, w, h, r);
  lookFill(ctx, fill, lw);
}

/** The loading bay, the way the office picture's own little screen draws it: window, ship, floor. No one in it. */
function drawFeedBay(ctx, b) {
  const L = LOCKED_LOOK;
  ctx.fillStyle = L.navy;
  ctx.fillRect(b.x, b.y, b.w, b.h * 0.42);
  ctx.fillStyle = L.star;
  for (const [u, v] of [
    [0.12, 0.08],
    [0.22, 0.22],
    [0.7, 0.1],
    [0.8, 0.28],
    [0.4, 0.16],
    [0.58, 0.3],
  ])
    ctx.fillRect(b.x + b.w * u, b.y + b.h * v, 2, 2);
  feedBox(ctx, b.x + b.w * 0.28, b.y + b.h * 0.08, b.w * 0.44, b.h * 0.22, L.hull, 6, 1.5);
  ctx.fillStyle = L.port;
  for (const u of [0.36, 0.44, 0.52, 0.6]) (ctx.beginPath(), ctx.arc(b.x + b.w * u, b.y + b.h * 0.18, Math.max(2, b.w * 0.012), 0, Math.PI * 2), ctx.fill());
  ctx.fillStyle = L.feedFloor;
  ctx.fillRect(b.x, b.y + b.h * 0.42, b.w, b.h * 0.58);
  ctx.beginPath();
  ctx.moveTo(b.x + b.w * 0.4, b.y + b.h * 0.3);
  ctx.lineTo(b.x + b.w * 0.52, b.y + b.h * 0.3);
  ctx.lineTo(b.x + b.w * 0.66, b.y + b.h * 0.78);
  ctx.lineTo(b.x + b.w * 0.28, b.y + b.h * 0.78);
  ctx.closePath();
  ctx.fillStyle = "rgb(168,172,182)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = L.feedLine;
  ctx.stroke();
}

/** The party hall's back door, empty. */
function drawFeedHall(ctx, b) {
  const L = LOCKED_LOOK;
  feedRoom(ctx, b, 0.62);
  const dw = b.w * 0.28,
    dh = b.h * 0.4,
    x = b.x + (b.w - dw) / 2,
    y = b.y + b.h * 0.62 - dh;
  feedBox(ctx, x, y, dw, dh, L.desk, 2, 1.4);
  ctx.strokeStyle = L.seam;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + dw / 2, y + 4);
  ctx.lineTo(x + dw / 2, y + dh - 3);
  ctx.stroke();
}

/** The hallway: frames on the wall, the office door below. */
function drawFeedHallway(ctx, b) {
  const L = LOCKED_LOOK;
  feedRoom(ctx, b, 0.52);
  for (let row = 0; row < 2; row++)
    for (let col = 0; col < 3; col++) {
      const fw = b.w * 0.16,
        fh = b.h * 0.12;
      feedBox(ctx, b.x + b.w * (0.12 + col * 0.28), b.y + b.h * (0.1 + row * 0.18), fw, fh, "rgb(200,220,236)", 2, 1.2);
    }
  const dw = b.w * 0.22,
    dh = b.h * 0.28;
  feedBox(ctx, b.x + (b.w - dw) / 2, b.y + b.h * 0.96 - dh, dw, dh, L.desk, 2, 1.3);
}

/** A robot asleep on its charger: z z z, and a drip of oil. The robot is the game's delivery robot. */
function drawFeedCharger(ctx, b, t) {
  const L = LOCKED_LOOK;
  feedRoom(ctx, b, 0.58);
  const k = Math.min(b.w, b.h) / 160,
    feetX = b.x + b.w * 0.58,
    feetY = b.y + b.h * 0.9,
    px = b.x + b.w * 0.2,
    py = b.y + b.h * 0.34;
  feedBox(ctx, px, py, 18 * k, 24 * k, L.hullDark, 3, 1.5);
  ctx.beginPath();
  ctx.moveTo(px + 9 * k, py + 24 * k);
  ctx.quadraticCurveTo(px + 8 * k, feetY - 6 * k, feetX - 8 * k, feetY - 3 * k);
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = Math.max(1.5, 2.4 * k);
  ctx.lineCap = "round";
  ctx.stroke();
  feedBox(ctx, feetX - 28 * k, feetY - 5 * k, 56 * k, 10 * k, L.desk, 3, 1.5);
  const rk = (b.h * 0.46) / ROBOT_SIZE.h;
  ctx.save();
  ctx.translate(feetX, feetY);
  ctx.rotate(0.2);
  drawRobot(ctx, 0, 0, 0, rk, 0, 0);
  // the lit eye goes out, and a lid shuts over the visor
  const ey = -ROBOT_SIZE.h * rk * 0.8;
  ctx.beginPath();
  ctx.arc(0, ey, 5 * rk, 0, Math.PI * 2);
  ctx.fillStyle = "#2b3a67";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, ey + rk, 6.5 * rk, Math.PI * 0.12, Math.PI * 0.88);
  ctx.strokeStyle = "#f4f7fb";
  ctx.lineWidth = Math.max(1.6, 2.4 * rk);
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();
  // a small puddle on the floor under the charger, clear of the robot
  ctx.beginPath();
  ctx.ellipse(feetX - 20 * k, feetY + 16 * k, 8 * k, 3 * k, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(42,34,24,0.92)";
  ctx.fill();
  drawSnoreZeds(ctx, feetX - 4 * k, feetY - ROBOT_SIZE.h * rk * 1.22, t, Math.max(0.9, rk));
}

/** The octopus guest asleep, hugging a vending machine. His head and arms are the game's octopus. */
function drawFeedVendor(ctx, b, t) {
  feedRoom(ctx, b, 0.72);
  const adult = b.h * 0.9,
    feetX = b.x + b.w * 0.46,
    feetY = b.y + b.h * 0.96,
    mw = b.w * 0.3,
    mh = b.h * 0.5,
    mx = feetX - mw * 0.35,
    my = feetY - mh;
  drawVendingMachine(ctx, mx, my, mw, mh);
  const g = { id: "octopus-guest", x: feetX, y: feetY, arms: { k: 0.16, hug: false, toward: 1, bored: false, tired: 0 } };
  const ok = drawOctopusArmsOut(ctx, guestArt, g, adult, t);
  ok ? shutGuestEyes(ctx, "octopus-guest", feetX, feetY, adult, t) : drawOctopusHeadFallback(ctx, feetX, feetY, adult);
  drawSnoreZeds(ctx, feetX + b.w * 0.02, feetY - adult * 0.92, t, Math.max(0.7, b.h / 220));
}

function drawVendingMachine(ctx, x, y, w, h) {
  const L = LOCKED_LOOK;
  feedBox(ctx, x, y, w, h, L.hull, 4, 2);
  feedBox(ctx, x + w * 0.12, y + h * 0.08, w * 0.76, h * 0.58, L.port, 3, 1.4);
  lookShine(ctx, x + w * 0.28, y + h * 0.16, Math.max(2, w * 0.07));
  ["#e5533d", "#ffcf33", "#2bc48a"].forEach((color, i) => feedBox(ctx, x + w * 0.22, y + h * (0.16 + i * 0.15), w * 0.56, h * 0.09, color, 2, 1.1));
  feedBox(ctx, x + w * 0.28, y + h * 0.76, w * 0.44, h * 0.1, L.ink, 2, 0);
}

/** A guest runs past this same camera, leaves, and comes past again. The picture is the game's guest. */
function drawFeedJog(ctx, b, t) {
  const L = LOCKED_LOOK;
  feedRoom(ctx, b, 0.5);
  const dw = b.w * 0.2,
    dh = b.h * 0.36;
  feedBox(ctx, b.x + b.w * 0.68, b.y + b.h * 0.5 - dh, dw, dh, L.desk, 2, 1.4);
  ctx.fillStyle = L.green;
  ctx.beginPath();
  ctx.arc(b.x + b.w * 0.16, b.y + b.h * 0.4, b.w * 0.06, 0, Math.PI * 2);
  ctx.fill();
  feedBox(ctx, b.x + b.w * 0.12, b.y + b.h * 0.46, b.w * 0.08, b.h * 0.16, "rgb(196,120,80)", 2, 1.2);
  // across this same camera, off one side and back on the other, over and over
  const lap = 2.6,
    u = (t % lap) / lap,
    margin = b.w * 0.2,
    jx = b.x - margin + u * (b.w + margin * 2),
    jy = b.y + b.h * 0.94,
    adult = b.h * 0.55;
  ctx.save();
  ctx.strokeStyle = "rgba(80,86,100,0.55)";
  ctx.lineWidth = Math.max(1.5, b.h * 0.012);
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const yy = jy - adult * (0.35 + i * 0.12);
    ctx.beginPath();
    ctx.moveTo(jx - b.w * 0.06, yy);
    ctx.lineTo(jx - b.w * (0.16 + i * 0.04), yy);
    ctx.stroke();
  }
  ctx.translate(jx, jy);
  ctx.rotate(-0.08);
  const hop = Math.abs(Math.sin(t * 16)) * b.h * 0.025;
  ctx.translate(0, -hop);
  guestArt.drawId(ctx, "teal", 0, 0, adult, 0) || drawJoggerStandIn(ctx, adult, t);
  ctx.restore();
}

/** Only until the guest picture has loaded: a runner who is not Squatch and not Mops. */
function drawJoggerStandIn(ctx, h, t) {
  const k = h / 78,
    step = Math.sin(t * 14);
  ctx.strokeStyle = LOCKED_LOOK.ink;
  ctx.lineWidth = Math.max(1.5, 3 * k);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4 * k, -20 * k);
  ctx.lineTo(-4 * k + step * 12 * k, 0);
  ctx.moveTo(5 * k, -20 * k);
  ctx.lineTo(5 * k - step * 12 * k, 0);
  ctx.stroke();
  feedBox(ctx, -11 * k, -46 * k, 22 * k, 28 * k, "#3478f6", 5 * k, 1.5 * k);
  ctx.beginPath();
  ctx.arc(2 * k, -54 * k, 9 * k, 0, Math.PI * 2);
  lookFill(ctx, "#f2c1b0", 1.5 * k);
}

/** A flat robot vacuum from the side, on the floor under a table. It bumps a leg and turns back. */
function drawFeedVacuum(ctx, b, t) {
  const L = LOCKED_LOOK;
  feedRoom(ctx, b, 0.58);
  const legW = Math.max(7, b.w * 0.055),
    left = b.x + b.w * 0.16,
    right = b.x + b.w * 0.84,
    floor = b.y + b.h * 0.9,
    bodyW = b.w * 0.3,
    bodyH = b.h * 0.14,
    // its front edge touches the leg at each end of the run
    span0 = left + legW + bodyW * 0.5,
    span1 = right - legW - bodyW * 0.5,
    bump = vacuumBumpAt(t),
    trip = bump.trip,
    face = bump.face,
    cx = span0 + (span1 - span0) * trip,
    hit = bump.hit,
    under = floor - bodyH * 2.35;
  // seen from the side, a turn reads as the body narrowing to its end and widening again, the lamp now on the other side
  ctx.save();
  ctx.translate(cx, floor);
  ctx.scale(bump.width, 1);
  ctx.translate(-cx, -floor);
  drawSideVacuum(ctx, cx, floor, bodyW, bodyH * (bump.squash ? 0.86 : 1), face);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = L.feedLine;
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1.5, bodyH * 0.07);
  const back = -face;
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = bump.turning ? 0 : hit ? 0.2 : 0.75 - i * 0.18;
    const my = floor - bodyH * (0.28 + i * 0.22);
    ctx.beginPath();
    ctx.moveTo(cx + back * bodyW * (0.52 + i * 0.08), my);
    ctx.lineTo(cx + back * bodyW * (0.78 + i * 0.14), my);
    ctx.stroke();
  }
  if (bump.squash) {
    ctx.globalAlpha = 0.95;
    const lx = trip < 0.5 ? left + legW : right - legW;
    ctx.beginPath();
    ctx.arc(lx, floor - bodyH * 0.45, bodyH * 0.42, face > 0 ? -1 : Math.PI + 0.2, face > 0 ? 0.7 : Math.PI + 1.6);
    ctx.stroke();
  }
  ctx.restore();
  for (const lx of [left, right - legW]) {
    ctx.fillStyle = L.desk;
    ctx.fillRect(lx, under, legW, floor - under);
    ctx.strokeStyle = L.ink;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(lx, under, legW, floor - under);
  }
  feedBox(ctx, left - 8, under - b.h * 0.055, right - left + 16, b.h * 0.06, L.deskTop, 3, 1.8);
}

/**
 * Where the vacuum is in its loop at time t: it drives to one leg, bumps it (squashes for a moment), turns round (narrows
 * to its end and widens again, facing the other way), then drives back. trip 0 is the left leg, 1 the right.
 */
export function vacuumBumpAt(t) {
  const period = 3.6,
    u = (((t % period) + period) % period) / period,
    drive = 0.38, // each drive is this share of the loop; the rest is the bump and the turn at the leg
    turnAt = (p) => {
      // p 0..1 through the stop at a leg: a short squash, then the turn
      const squash = p < 0.25,
        k = squash ? 0 : (p - 0.25) / 0.75;
      return { squash, turning: !squash, width: squash ? 1.04 : Math.max(0.3, Math.abs(Math.cos(Math.PI * k))), flipped: !squash && k >= 0.5 };
    };
  if (u < drive) return { trip: u / drive, face: 1, hit: false, squash: false, turning: false, width: 1 };
  if (u < 0.5) {
    const s = turnAt((u - drive) / (0.5 - drive));
    return { trip: 1, face: s.flipped ? -1 : 1, hit: true, squash: s.squash, turning: s.turning, width: s.width };
  }
  if (u < 0.5 + drive) return { trip: 1 - (u - 0.5) / drive, face: -1, hit: false, squash: false, turning: false, width: 1 };
  const s = turnAt((u - 0.5 - drive) / (0.5 - drive));
  return { trip: 0, face: s.flipped ? 1 : -1, hit: true, squash: s.squash, turning: s.turning, width: s.width };
}

/** The vacuum's side: a low white disc, a grey bumper, a wheel, and a small blue lamp. Not a top-down eye. */
function drawSideVacuum(ctx, x, floor, w, h, face) {
  const L = LOCKED_LOOK;
  ctx.save();
  ctx.translate(x, floor);
  ctx.beginPath();
  ctx.ellipse(0, 1, w * 0.46, h * 0.14, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(30,36,48,.22)";
  ctx.fill();
  lookRound(ctx, -w * 0.5, -h, w, h * 0.78, h * 0.28);
  lookFill(ctx, "#f3f5f8", Math.max(1.5, h * 0.09));
  lookRound(ctx, -w * 0.5, -h * 0.42, w, h * 0.28, h * 0.1);
  lookFill(ctx, L.bezel, Math.max(1.2, h * 0.07));
  ctx.beginPath();
  ctx.arc(-face * w * 0.12, -h * 0.16, h * 0.2, 0, Math.PI * 2);
  lookFill(ctx, "#59657d", Math.max(1.2, h * 0.06));
  lookRound(ctx, -w * 0.16, -h * 1.18, w * 0.32, h * 0.28, h * 0.12);
  lookFill(ctx, "#f3f5f8", Math.max(1.2, h * 0.07));
  ctx.beginPath();
  ctx.arc(face * w * 0.4, -h * 0.55, Math.max(2.2, h * 0.1), 0, Math.PI * 2);
  ctx.fillStyle = "#8fdcff";
  ctx.fill();
  ctx.lineWidth = Math.max(1, h * 0.05);
  ctx.strokeStyle = L.ink;
  ctx.stroke();
  ctx.restore();
}

/** Three zeds drifting up. The only letters on a feed: the snore, not a caption. */
function drawSnoreZeds(ctx, x, y, t, k) {
  ctx.save();
  ctx.font = `700 ${Math.max(12, 16 * k)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(2, 3 * k);
  ctx.strokeStyle = LOCKED_LOOK.ink;
  ctx.fillStyle = "#f7f4ee";
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.42 + i * 0.33) % 1;
    ctx.globalAlpha = 1 - u * 0.85;
    const zx = x + (i - 1) * 16 * k,
      zy = y - u * 28 * k;
    ctx.strokeText("z", zx, zy);
    ctx.fillText("z", zx, zy);
  }
  ctx.restore();
}

/** Lids over the guest picture's eyes, so the octopus reads as asleep. The picture itself is not redrawn. */
function shutGuestEyes(ctx, id, x, y, adult, t) {
  const eyes = GUEST_EYES[id];
  if (!eyes) return;
  const k = adult / TEAL_PX,
    bob = Math.sin(t * 2 + x * 0.01) * 1.5,
    left = x - (OCTOPUS_PIC.w * k) / 2,
    top = y - OCTOPUS_PIC.h * k + bob;
  ctx.save();
  for (const [ex, ey, er] of eyes.eyes) {
    const cx = left + ex * k,
      cy = top + ey * k,
      r = (er + 1) * k;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.05, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fillStyle = eyes.skin;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.05, r * 0.92, Math.PI * 0.12, Math.PI * 0.88);
    ctx.strokeStyle = LOCKED_LOOK.ink;
    ctx.lineWidth = Math.max(1.2, r * 0.2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A pink head in the octopus's colours, only until his picture has loaded. */
function drawOctopusHeadFallback(ctx, x, y, adult) {
  const r = adult * 0.22;
  ctx.beginPath();
  ctx.arc(x, y - adult * 0.72, r, 0, Math.PI * 2);
  lookFill(ctx, "#dc7896", 2);
}

function drawFeedGrain(ctx, b, t, screen) {
  ctx.save();
  ctx.fillStyle = "rgba(10,14,24,0.2)";
  const step = Math.max(3, b.h * 0.014);
  for (let y = b.y; y < b.y + b.h; y += step) ctx.fillRect(b.x, y, b.w, 1);
  ctx.fillStyle = "rgba(230,234,240,0.35)";
  const bucket = Math.floor(t * 8) + screen * 3;
  for (let i = 0; i < 16; i++) {
    const u = speck(i, bucket),
      v = speck(i + 40, bucket);
    ctx.fillRect(b.x + u * b.w, b.y + v * b.h, 1.5, 1.5);
  }
  ctx.restore();
}

function speck(i, f) {
  const n = Math.sin(i * 127.1 + f * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function feedMark(b) {
  return { m: Math.max(4, Math.min(b.w, b.h) * 0.05), len: Math.max(8, Math.min(b.w, b.h) * 0.09) };
}

function drawFeedCorners(ctx, b) {
  const { m, len } = feedMark(b);
  ctx.strokeStyle = "rgba(226,236,220,0.92)";
  ctx.lineWidth = Math.max(1.25, Math.min(b.w, b.h) * 0.008);
  ctx.lineCap = "square";
  for (const [sx, sy] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    const x = sx > 0 ? b.x + m : b.x + b.w - m,
      y = sy > 0 ? b.y + m : b.y + b.h - m;
    ctx.beginPath();
    ctx.moveTo(x, y + sy * len);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * len, y);
    ctx.stroke();
  }
}

/** Digits in the corner, like a camera's clock, clear of the corner bracket. No words. */
function drawFeedStamp(ctx, b, t, screen) {
  const s = Math.floor(t + 18 * 3600 + screen * 97),
    hh = String(Math.floor(s / 3600) % 24).padStart(2, "0"),
    mm = String(Math.floor(s / 60) % 60).padStart(2, "0"),
    ss = String(s % 60).padStart(2, "0"),
    size = Math.max(10, Math.min(b.w, b.h) * 0.075),
    { m, len } = feedMark(b),
    gap = Math.max(6, size * 0.55);
  ctx.save();
  ctx.font = `600 ${size}px ui-monospace, monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  const text = `${hh}:${mm}:${ss}`,
    tx = b.x + m + len + gap,
    ty = b.y + b.h - m - gap,
    tw = ctx.measureText(text).width,
    pad = size * 0.25;
  // a dark plate behind the digits, so a table leg or a tentacle under them never makes them hard to read
  ctx.fillStyle = "rgba(20,24,34,0.72)";
  ctx.fillRect(tx - pad, ty - size * 1.05 - pad * 0.4, tw + pad * 2, size * 1.05 + pad * 1.2);
  ctx.fillStyle = "rgba(198,224,186,0.95)";
  // to the right of the bracket's upright, and above its foot, so "18" is not read as "L8"
  ctx.fillText(text, tx, ty);
  ctx.restore();
}
