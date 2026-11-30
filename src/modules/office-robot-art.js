/**
 * The office robot scene's two drawings (Chapter 1 escape, beat 51; Brian's goal spec 2026-11-29).
 *   drawOfficeBall   Squatch rolled up in the desk's knee-hole: the shared ball (the game's one Squatch ball, nothing worn
 *                    on it: no glasses, hat, horns or jacket), drawn bigger than the older rooms draw it and with a light
 *                    outline round its dark one, so it reads on a phone against the dark knee-hole.
 *   esduck           the "Robot duck?" moment: a zoom in on Squatch (the game's own drawing of him), a thought cloud rising from
 *                    his head with a small duck that is clearly a robot (steel body, bolts, a plate for a wing, a jointed neck,
 *                    a bill on a hinge, the same red light as the Chapter 1 robot's head) waddling inside it, and his words
 *                    "Robot duck?" under it. It plays by itself about a second after Mops's "Robot! Duck!", about 2.5 seconds,
 *                    then straight back (cutaway.js AUTO). It is a gag: no secret find, no stars.
 * Drawn in the game's flat style with dark outlines. A PLACEHOLDER drawing for Brian, as every escape drawing is. Never
 * Squatch or Mops. The words come from escape-lines.js.
 */
import { escapeWords } from "./escape-lines.js";
import { esRect, esPaint, esWords, ES_INK } from "./escape-art.js";
import { drawThoughtCloud } from "./thought-bubble.js";
import { OFFICE } from "./escape-place.js";

const TAU = Math.PI * 2;
/** How big his ball is drawn in the knee-hole (the shared ball's own scale is 1) and the light outline round it. */
export const OFFICE_BALL = Object.freeze({ k: 1.8, rim: "#ffffff", rimWidth: 4.5 });

/** The ball's floor-line bottom, in the knee-hole: its middle is this far above (the ball's circle sits 2 below its middle, 20 round). */
export const ballMiddle = () => ({ x: OFFICE.kneeAt.x, y: OFFICE.kneeAt.y - 22 * OFFICE_BALL.k });
/**
 * Draws his ball (`ball` is the engine's shared ball: its drawOn) in the knee-hole, a light outline under it. Returns
 * the box it covers (tests, and the tap on it).
 */
export function drawOfficeBall(ctx, ball) {
  const B = OFFICE_BALL,
    m = ballMiddle();
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.scale(B.k, B.k);
  // the same round-and-lumpy shape the shared ball draws (60-frame-draw.js drawL2Ball), outlined in light
  ctx.beginPath();
  ctx.arc(0, 2, 20, 0, TAU);
  ctx.moveTo(-6, -6);
  ctx.arc(-14, -6, 8, 0, TAU);
  ctx.moveTo(9, -12);
  ctx.arc(0, -12, 9, 0, TAU);
  ctx.moveTo(22, -6);
  ctx.arc(14, -6, 8, 0, TAU);
  ctx.moveTo(-9, -10);
  ctx.arc(-16, -10, 7, 0, TAU);
  ctx.moveTo(23, -10);
  ctx.arc(16, -10, 7, 0, TAU);
  ctx.lineJoin = "round";
  ctx.lineWidth = B.rimWidth / B.k + 3;
  ctx.strokeStyle = B.rim;
  ctx.stroke();
  ctx.fillStyle = B.rim;
  ctx.fill();
  ctx.restore();
  ball && ball.drawOn(ctx, m.x, m.y, B.k);
  const r = 23 * B.k + B.rimWidth;
  return { x0: Math.round(m.x - r), y0: Math.round(m.y - 21 * B.k - B.rimWidth), x1: Math.round(m.x + r), y1: Math.round(m.y + 22 * B.k + B.rimWidth / 2), k: B.k };
}

// ---------- the robot duck ----------
export const DUCK = Object.freeze({
  steel: "#aab6c6",
  steelDark: "#7f8da3",
  plate: "#d3dbe6",
  bolt: "#5b667a",
  bill: "#f2b134",
  foot: "#f08a24",
  light: "#e5533d", // the red light on the Chapter 1 robot's head (60-frame-draw.js dq)
  floorY: 560,
});
const bolt = (ctx, x, y, r = 5) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  esPaint(ctx, DUCK.bolt, 2);
};
// a foot: flat, three toes, a bolt at the ankle; `lift` raises it as it steps
function duckFoot(ctx, x, lift) {
  ctx.save();
  ctx.translate(x, DUCK.floorY - lift);
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.lineTo(-14, -52);
  ctx.lineTo(10, -52);
  ctx.lineTo(10, -4);
  esPaint(ctx, DUCK.steelDark, 4);
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.quadraticCurveTo(-16, -14, 4, -12);
  ctx.quadraticCurveTo(40, -12, 62, 0);
  ctx.lineTo(44, 4);
  ctx.lineTo(28, -1);
  ctx.lineTo(12, 4);
  ctx.closePath();
  esPaint(ctx, DUCK.foot, 4);
  bolt(ctx, -2, -44, 4.5);
  ctx.restore();
}
// the duck itself, `x` along the floor at `D.floorY` (shadow, feet, body, wing, neck, head, bill, eye, red light)
function drawDuck(ctx, x, phase, rock, bob) {
  const D = DUCK;
  // its shadow
  ctx.beginPath();
  ctx.ellipse(x - 10, D.floorY + 4, 170, 15, 0, 0, TAU);
  ctx.fillStyle = "rgba(30,36,48,.16)";
  ctx.fill();
  // the feet, one up while the other is down
  duckFoot(ctx, x - 60, Math.max(0, Math.sin(phase)) * 20);
  duckFoot(ctx, x + 40, Math.max(0, -Math.sin(phase)) * 20);
  ctx.save();
  ctx.translate(x, D.floorY - 150 + bob);
  ctx.rotate(rock);
  // tail fin, stepped metal
  ctx.beginPath();
  ctx.moveTo(-110, -20);
  ctx.lineTo(-176, -52);
  ctx.lineTo(-160, -16);
  ctx.lineTo(-184, 6);
  ctx.lineTo(-118, 26);
  ctx.closePath();
  esPaint(ctx, D.steelDark, 5);
  // body
  ctx.beginPath();
  ctx.ellipse(0, 0, 138, 94, 0, 0, TAU);
  esPaint(ctx, D.steel, 5);
  // the belly plate and the seams
  ctx.beginPath();
  ctx.ellipse(18, 38, 92, 44, 0, 0, Math.PI);
  esPaint(ctx, D.plate, 3);
  ctx.strokeStyle = "rgba(30,36,48,.45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-60, -86);
  ctx.quadraticCurveTo(-76, 0, -56, 80);
  ctx.moveTo(70, -80);
  ctx.quadraticCurveTo(88, 0, 72, 76);
  ctx.stroke();
  for (const [bx, by] of [[-62, -60], [-70, -20], [-68, 22], [-58, 60], [74, -56], [84, -16], [82, 26]]) bolt(ctx, bx, by);
  // the wing: a plate on a hinge, three bolts, lifting a little with each step
  ctx.save();
  ctx.translate(-14, -22);
  ctx.rotate(-0.1 + Math.sin(phase + 1) * 0.07);
  esRect(ctx, -62, -8, 120, 62, 26);
  esPaint(ctx, D.steelDark, 4);
  for (const bx of [-38, -4, 30]) bolt(ctx, bx, 22, 4.5);
  ctx.restore();
  // the neck: a ringed tube, then the head
  esRect(ctx, 76, -138, 44, 96, 12);
  esPaint(ctx, D.steelDark, 5);
  ctx.strokeStyle = ES_INK;
  ctx.lineWidth = 3;
  for (const ny of [-118, -98, -78, -58]) {
    ctx.beginPath();
    ctx.moveTo(77, ny);
    ctx.lineTo(119, ny);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(112, -176);
  ctx.rotate(-rock * 0.8);
  // the antenna with the red light
  ctx.strokeStyle = ES_INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-6, -50);
  ctx.lineTo(-10, -92);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-10, -102, 13, 0, TAU);
  esPaint(ctx, D.light, 4);
  // the head, the bill on its hinge, the eye
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, TAU);
  esPaint(ctx, D.steel, 5);
  ctx.beginPath();
  ctx.moveTo(36, 8);
  ctx.quadraticCurveTo(110, -6, 142, 14);
  ctx.quadraticCurveTo(118, 44, 40, 38);
  ctx.closePath();
  esPaint(ctx, D.bill, 5);
  ctx.strokeStyle = ES_INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(44, 22);
  ctx.lineTo(132, 20);
  ctx.stroke();
  bolt(ctx, 94, 10, 3.5);
  ctx.beginPath();
  ctx.arc(24, -14, 17, 0, TAU);
  esPaint(ctx, "#ffffff", 4);
  ctx.beginPath();
  ctx.arc(28, -14, 7, 0, TAU);
  ctx.fillStyle = ES_INK;
  ctx.fill();
  bolt(ctx, -30, 4, 5);
  bolt(ctx, -18, 34, 4);
  ctx.restore();
  ctx.restore();
}
/**
 * The "Robot duck?" moment (Brian, 2026-11-29: "Thought bubble needs to more clearly come from squatch, so maybe zoom in versus
 * cutaway"; it plays by itself about a second after Mops's "Robot! Duck!"): the picture zooms in on Squatch standing where he is,
 * drawn by the game's own drawing, and a thought cloud comes up from his head with the robot duck waddling inside it and his words
 * under it. `t` seconds in; the zoom takes ZOOM.in seconds. Returns what it drew (tests): where his head is and the cloud's trail.
 */
export const ZOOM = Object.freeze({ in: 0.5, from: 3.2, to: 5.5, feet: Object.freeze({ x: 300, y: 650 }), cloudAt: 0.55 });
export function drawRobotDuck(ctx, t, engine) {
  const Z = ZOOM,
    u = Math.min(1, t / Z.in),
    k = Z.from + (Z.to - Z.from) * (1 - (1 - u) * (1 - u)),
    feet = Z.feet,
    head = { x: feet.x + 2 * k, y: feet.y - 45 * k };
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, 960, 640);
  ctx.fillStyle = "#ebe6da";
  ctx.fillRect(0, 560, 960, 80);
  ctx.strokeStyle = "rgba(30,36,48,.18)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(960, 560);
  ctx.stroke();
  engine && engine.drawSquatch(ctx, feet.x, feet.y, k, { f: 1, walk: 0 });
  const words = escapeWords("sq-robot-duck");
  let cloud = null;
  const a = Math.max(0, Math.min(1, (t - Z.cloudAt) / 0.25));
  if (a > 0) {
    const c = t - Z.cloudAt;
    cloud = drawThoughtCloud(ctx, head, a, { w: 340, h: 200 }, (g, cx, cy) => {
      // the duck, small, waddling to and fro inside the cloud; his words under it
      g.save();
      g.beginPath();
      g.rect(cx - 170, cy - 108, 340, 150);
      g.clip();
      const phase = c * Math.PI * 4,
        x = Math.sin(c * 1.6) * 120;
      g.translate(cx, cy + 15);
      g.scale(0.26, 0.26);
      g.translate(0, -DUCK.floorY);
      drawDuck(g, x * 3.4, phase, Math.sin(phase) * 0.07, Math.abs(Math.sin(phase)) * -9);
      g.restore();
      esWords(g, words, cx, cy + 72, 44, ES_INK, "center", 800);
    });
  }
  return { pic: "esduck", words, zoom: +u.toFixed(2), squatch: { x: feet.x, y: feet.y, k: +k.toFixed(2) }, head: { x: Math.round(head.x), y: Math.round(head.y) }, cloud: cloud && cloud.box, trail: cloud && cloud.trail, cloudA: +a.toFixed(2) };
}
export const OFFICE_DUCK_PANELS = Object.freeze({ esduck: [drawRobotDuck] });
/** The picture's seconds (cutaway.js AUTO): about 2.5, then straight back. */
export const DUCK_SECONDS = 2.5;
/** Seconds after Mops's "Robot! Duck!" before the zoom starts (Brian, 2026-11-29: "a second after"). */
export const ZOOM_DELAY = 1;
