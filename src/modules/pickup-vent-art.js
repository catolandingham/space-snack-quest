/**
 * Pickup day in the vent room (round 9, fixes 74, 76, 78 (b) and 80; Brian 2026-11-28, Snack Quest Chat): the things
 * drawn over the locked vent room picture (docs/locked-rooms/vent-room-empty-v2.png, never changed): two toy boomerangs poking
 * out of the TOYS box, the Infinite Nerf beside them, Mops's cleaning caddy on the floor with the spare blue jacket
 * folded on top, and a shiny steel panel on the back wall where the two goats see themselves ("Two goats."). Every
 * drawing here is NEW and waits for Brian's yes. No words, except "INFINITE NERF" on the blaster's side (Brian's own
 * words: "And it should say Infinite Nerf on the side").
 */
import { drawSnippedBeard } from "./pickup-people-art.js";
import { esRect, esPaint, ES_INK } from "./escape-art.js";
import { drawBoomerang, BOOMERANG_COLORS, drawDisguisedSquatch } from "./disguise-art.js";

const PV_TAU = Math.PI * 2;
const PV_RED = "#e23b3b",
  PV_ORANGE = "#ff8a1f",
  PV_WHITE = "#f7f7f2",
  PV_BALL_BLUE = "#3d8cf0",
  PV_BALL_YELLOW = "#ffd23a",
  PV_JACKET = "#3478f6",
  PV_JACKET_DARK = "#2456b0";

/**
 * Two toy boomerangs poking up out of the TOYS box (until he picks them up): one red, one blue, leaning apart, the
 * same chunky drawing he later wears on his head (disguise-art.js; Brian 2026-11-29: "I like the boomerangs").
 */
export function drawToyBoomerangs(ctx, box) {
  const cx = box.x0 + (box.x1 - box.x0) * 0.5,
    y = box.y0 + 8;
  ctx.save();
  // only what is above the box's rim shows: they stand in it, their ends down inside
  ctx.beginPath();
  ctx.rect(0, 0, 960, box.y0 + 11);
  ctx.clip();
  [
    [-1, -0.12, BOOMERANG_COLORS[0], -4],
    [1, 0.12, BOOMERANG_COLORS[1], 4],
  ].forEach(([s, tilt, color, dx]) => {
    ctx.save();
    ctx.translate(cx + dx, y + 84);
    ctx.rotate(tilt);
    ctx.scale(2.3, 2.3);
    drawBoomerang(ctx, s, color);
    ctx.restore();
  });
  ctx.restore();
  return true;
}

/**
 * The Infinite Nerf (fix 80; Brian: "a Nerf gun with a vacuum stick on the top of it. And it should say Infinite Nerf
 * on the side"): a chunky red blaster, an orange tip, a white hand vacuum on top with a clear cup of small blue and
 * yellow foam balls, a long black tube forward to a white nozzle at the floor, "INFINITE NERF" in white on the red
 * side. Drawn at (x, y) = the grip's bottom, `k` its size (1: about 140 px long), `f` the way the tip points, `tilt`
 * how far the nose points down (radians; the close-up points it at the floor so the stick can suck the balls up).
 * The vacuum stick is straight and stiff, forward from the vacuum along the barrel and past the tip, a white nozzle at
 * its end (Brian 2026-11-29: "it should be like a vacuum stick, not like a hose running from the top ... it should run
 * straight like a vacuum stick. And so you'd have to point it down since it's straight in order to suck up the balls").
 */
export const NERF_STICK = Object.freeze({ from: { x: 30, y: -74 }, to: { x: 150, y: -74 }, nozzle: { x: 150, y: -82, w: 16, h: 16 } });
export function drawInfiniteNerf(ctx, x, y, k = 1, f = 1, cupBalls = 6, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * f, k);
  ctx.rotate(tilt);
  // the straight black vacuum stick, forward from the vacuum past the tip, a white nozzle at its end
  ctx.lineCap = "round";
  ctx.strokeStyle = ES_INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(NERF_STICK.from.x, NERF_STICK.from.y);
  ctx.lineTo(NERF_STICK.to.x, NERF_STICK.to.y);
  ctx.stroke();
  ctx.strokeStyle = "#2a2d33";
  ctx.lineWidth = 6;
  ctx.stroke();
  esRect(ctx, NERF_STICK.nozzle.x, NERF_STICK.nozzle.y, NERF_STICK.nozzle.w, NERF_STICK.nozzle.h, 3);
  esPaint(ctx, PV_WHITE, 2);
  // the grip
  ctx.beginPath();
  ctx.moveTo(-34, -30);
  ctx.lineTo(-18, -30);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-30, 0);
  ctx.closePath();
  esPaint(ctx, PV_RED, 2.5);
  // the body and the barrel, the orange tip
  esRect(ctx, -56, -58, 130, 32, 8);
  esPaint(ctx, PV_RED, 2.5);
  esRect(ctx, 70, -52, 18, 20, 4);
  esPaint(ctx, PV_ORANGE, 2.5);
  // INFINITE NERF on the red side
  ctx.fillStyle = PV_WHITE;
  ctx.font = "900 11px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.save();
  f < 0 && ctx.scale(-1, 1);
  ctx.fillText("INFINITE NERF", 0, -42);
  ctx.restore();
  // the hand vacuum on top, white, with its clear cup of foam balls in front
  esRect(ctx, -44, -84, 74, 24, 10);
  esPaint(ctx, PV_WHITE, 2.5);
  esRect(ctx, 6, -92, 30, 32, 8);
  ctx.fillStyle = "rgba(210,236,255,.55)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ES_INK;
  ctx.stroke();
  for (let i = 0; i < cupBalls; i++) {
    ctx.beginPath();
    ctx.arc(13 + (i % 3) * 8, -66 - Math.floor(i / 3) * 8, 3.6, 0, PV_TAU);
    ctx.fillStyle = i % 2 ? PV_BALL_YELLOW : PV_BALL_BLUE;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
  return true;
}

/** One foam ball (a small round ball, never a dart). */
function nerfBall(ctx, x, y, r, i) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, PV_TAU);
  ctx.fillStyle = i % 2 ? PV_BALL_YELLOW : PV_BALL_BLUE;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ES_INK;
  ctx.stroke();
}

/**
 * The Infinite Nerf, close (fix 80): two foam balls fire from the tip, bounce on the floor and roll back under the
 * nozzle, which sucks them up the tube into the cup; about a 2 s loop. Returns what it drew (tests).
 */
export const NERF_LOOP = 2;
// the close-up's blaster: the grip, its size, and the nose pointed down so the straight stick's nozzle is on the floor
export const NERF_CLOSE = Object.freeze({ x: 300, y: 470, k: 2.4, tilt: 0.4 });
/** The close-up blaster's box in the picture (its drawing's corners, x -56 to 166 and y -92 to 0, turned and placed), so
 * a bubble can keep clear of it (pickup.js bubbleThings). */
export const NERF_CLOSE_BOX = (() => {
  const c = Math.cos(NERF_CLOSE.tilt),
    s = Math.sin(NERF_CLOSE.tilt),
    pts = [[-56, -92], [166, -92], [-56, 0], [166, 0]].map(([x, y]) => [NERF_CLOSE.x + NERF_CLOSE.k * (x * c - y * s), NERF_CLOSE.y + NERF_CLOSE.k * (x * s + y * c)]);
  return Object.freeze({ x0: Math.min(...pts.map((p) => p[0])), y0: Math.min(...pts.map((p) => p[1])), x1: Math.max(...pts.map((p) => p[0])), y1: Math.max(...pts.map((p) => p[1])) });
})();
export function drawNerfCloseup(ctx, t) {
  ctx.save();
  ctx.fillStyle = "rgba(30,36,48,.55)";
  ctx.fillRect(0, 0, 960, 640);
  esRect(ctx, 120, 90, 720, 460, 26);
  esPaint(ctx, "#c3cad6", 4);
  // the floor
  ctx.fillStyle = "#a7adb9";
  ctx.fillRect(124, 430, 712, 116);
  const u = (t % NERF_LOOP) / NERF_LOOP,
    at = NERF_CLOSE,
    put = (p) => ({ x: at.x + at.k * (p.x * Math.cos(at.tilt) - p.y * Math.sin(at.tilt)), y: at.y + at.k * (p.x * Math.sin(at.tilt) + p.y * Math.cos(at.tilt)) }),
    tip = put({ x: 88, y: -42 }),
    nozzle = put({ x: NERF_STICK.nozzle.x + NERF_STICK.nozzle.w / 2, y: NERF_STICK.to.y });
  // the balls: out of the tip in an arc past the nozzle to the floor (u 0 to 0.45), back along the floor to the nozzle
  // (0.45 to 0.8), up into the stick (0.8 to 1)
  const out = [],
    floor = nozzle.y + 6,
    land = nozzle.x + 90;
  for (let i = 0; i < 2; i++) {
    const v = (u + i * 0.12) % 1;
    let x, y;
    if (v < 0.45) {
      const a = v / 0.45;
      x = tip.x + a * (land - tip.x);
      y = tip.y - Math.sin(a * Math.PI) * 90 + a * (floor - tip.y);
    } else if (v < 0.8) {
      const a = (v - 0.45) / 0.35;
      x = land - a * (land - nozzle.x);
      y = floor;
    } else {
      const a = (v - 0.8) / 0.2;
      x = nozzle.x;
      y = floor - a * 20;
    }
    if (v < 0.95) (nerfBall(ctx, x, y, 11, i), out.push({ x: Math.round(x), y: Math.round(y) }));
  }
  drawInfiniteNerf(ctx, NERF_CLOSE.x, NERF_CLOSE.y, NERF_CLOSE.k, 1, 6 - out.length, NERF_CLOSE.tilt);
  // a puff of air at the nozzle while it sucks
  if (u > 0.7) {
    ctx.strokeStyle = "rgba(255,255,255,.9)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) (ctx.beginPath(), ctx.arc(nozzle.x + 4, nozzle.y + 4, 10 + i * 8, Math.PI * 1.1, Math.PI * 1.9), ctx.stroke());
  }
  ctx.restore();
  return { balls: out, nozzle: { x: Math.round(nozzle.x), y: Math.round(nozzle.y) }, tip: { x: Math.round(tip.x), y: Math.round(tip.y) } };
}

/** Mops's cleaning caddy on the vent room floor (a grey tote, a spray bottle, a rag), the spare jacket folded on top. */
export function drawCleaningCaddy(ctx, b, jacket) {
  const w = b.x1 - b.x0,
    h = b.y1 - b.y0;
  ctx.save();
  // the spray bottle and the rag behind the tote's rim
  esRect(ctx, b.x0 + w * 0.66, b.y0 - 26, 14, 30, 4);
  esPaint(ctx, "#7fd1c3", 2);
  esRect(ctx, b.x0 + w * 0.62, b.y0 - 34, 12, 9, 2);
  esPaint(ctx, "#ffffff", 2);
  ctx.beginPath();
  ctx.ellipse(b.x0 + w * 0.3, b.y0 + 2, w * 0.18, 7, -0.2, 0, PV_TAU);
  esPaint(ctx, "#9ee08a", 2); // a green rag (never yellow: yellow means "go here and act")
  // the tote
  ctx.beginPath();
  ctx.moveTo(b.x0, b.y0 + 4);
  ctx.lineTo(b.x1, b.y0 + 4);
  ctx.lineTo(b.x1 - 6, b.y1);
  ctx.lineTo(b.x0 + 6, b.y1);
  ctx.closePath();
  esPaint(ctx, "#8d95a3", 2.5);
  ctx.beginPath();
  ctx.moveTo(b.x0 + w * 0.25, b.y0 + 4);
  ctx.quadraticCurveTo(b.x0 + w / 2, b.y0 - 22, b.x0 + w * 0.75, b.y0 + 4);
  ctx.lineWidth = 3;
  ctx.strokeStyle = ES_INK;
  ctx.stroke();
  // the spare jacket, folded: a blue square with a collar point and a button
  if (jacket) {
    esRect(ctx, b.x0 + 4, b.y0 - 14, w * 0.56, 20, 4);
    esPaint(ctx, PV_JACKET, 2.5);
    ctx.beginPath();
    ctx.moveTo(b.x0 + 12, b.y0 - 14);
    ctx.lineTo(b.x0 + 20, b.y0 - 4);
    ctx.lineTo(b.x0 + 28, b.y0 - 14);
    esPaint(ctx, PV_JACKET_DARK, 1.5);
  }
  ctx.restore();
  return { jacket: !!jacket, h };
}

/**
 * A shiny steel panel on the vent room's back wall (76, "'Two goats.' uses a shiny surface in the vent room"). With
 * `show`, the two of them in it, small and a little blue: Mops (short beard once snipped) and a goat-dressed Squatch.
 */
export function drawShinyPanel(ctx, engine, b, show, mopsSnipped) {
  ctx.save();
  esRect(ctx, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, 6);
  const g = ctx.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
  g.addColorStop(0, "#e9eef5");
  g.addColorStop(0.5, "#b9c3d0");
  g.addColorStop(1, "#dfe5ee");
  esPaint(ctx, g, 3);
  // its rivets and two shine streaks
  for (const [x, y] of [
    [b.x0 + 8, b.y0 + 8],
    [b.x1 - 8, b.y0 + 8],
    [b.x0 + 8, b.y1 - 8],
    [b.x1 - 8, b.y1 - 8],
  ])
    (ctx.beginPath(), ctx.arc(x, y, 2.5, 0, PV_TAU), (ctx.fillStyle = "#6b7480"), ctx.fill());
  if (show && engine) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x0 + 3, b.y0 + 3, b.x1 - b.x0 - 6, b.y1 - b.y0 - 6);
    ctx.clip();
    const mid = (b.x0 + b.x1) / 2,
      foot = b.y1 - 8,
      k = (b.y1 - b.y0) / 120;
    drawDisguisedSquatch(engine, ctx, mid - 16 * k, foot, 1.0 * k, { f: 1, jacket: true, goatBeard: true, horns: true, picture: true });
    // (round 9, fixes 78 and 79: once snipped, his short tuft, not the long beard, in the panel too)
    engine.drawMopsOn(ctx, mid + 20 * k, foot, 0.9 * k, { f: -1, noBeard: !!mopsSnipped });
    mopsSnipped && drawSnippedBeard(ctx, mid + 20 * k, foot, 0.9 * k, -1);
    ctx.fillStyle = "rgba(160,190,230,.25)";
    ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    ctx.restore();
  }
  ctx.strokeStyle = "rgba(255,255,255,.8)";
  ctx.lineWidth = 4;
  for (const d of [0.2, 0.34]) {
    ctx.beginPath();
    ctx.moveTo(b.x0 + (b.x1 - b.x0) * d, b.y1 - 10);
    ctx.lineTo(b.x0 + (b.x1 - b.x0) * (d + 0.28), b.y0 + 10);
    ctx.stroke();
  }
  ctx.restore();
  return { show: !!show, snipped: !!mopsSnipped, mopsTuft: !!(show && engine && mopsSnipped) };
}

/**
 * An old toy tape recorder resting on Mops's desk top (Brian 2026-11-28, "Let's do both recommended placements"; moved from the TOYS box to the desk, 2026-12-04, "Move to desk"): a small
 * grey box, a cassette window with two reels, a red key; `playing` turns the reels and lights a small green light.
 */
export function drawToyRecorder(ctx, b, playing, t) {
  const w = b.x1 - b.x0,
    h = b.y1 - b.y0;
  ctx.save();
  esRect(ctx, b.x0, b.y0, w, h, 4);
  esPaint(ctx, "#9aa3b2", 2);
  esRect(ctx, b.x0 + w * 0.12, b.y0 + h * 0.2, w * 0.56, h * 0.56, 3);
  esPaint(ctx, "#3a3f4b", 1.5);
  for (const k of [0.27, 0.53]) {
    const cx = b.x0 + w * k,
      cy = b.y0 + h * 0.48;
    ctx.beginPath();
    ctx.arc(cx, cy, h * 0.16, 0, PV_TAU);
    ctx.fillStyle = "#f7f7f2";
    ctx.fill();
    const a = playing ? t * 6 : 0;
    ctx.strokeStyle = ES_INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * h * 0.14, cy + Math.sin(a) * h * 0.14);
    ctx.lineTo(cx - Math.cos(a) * h * 0.14, cy - Math.sin(a) * h * 0.14);
    ctx.stroke();
  }
  esRect(ctx, b.x0 + w * 0.76, b.y0 + h * 0.22, w * 0.16, h * 0.3, 2);
  esPaint(ctx, "#e23b3b", 1.5);
  ctx.beginPath();
  ctx.arc(b.x0 + w * 0.84, b.y0 + h * 0.72, 2.2, 0, PV_TAU);
  ctx.fillStyle = playing ? "#2bc48a" : "#5b6170";
  ctx.fill();
  ctx.restore();
  return { playing: !!playing };
}
