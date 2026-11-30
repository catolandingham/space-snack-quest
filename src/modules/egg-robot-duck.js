/**
 * Easter egg: the robot duck (Brian, 2026-11-30). While Squatch is the ball in the office knee-hole, a tap on the
 * ball cuts to a full picture of a big white-and-red robot duck waddling. The only words are "Robot duck?", as his
 * thought, above the duck. It stays about 2.5 seconds, then the office is back. He is still the ball, still hidden.
 * Nothing else changes. No yellow. It is not a secret find and it has no list name.
 */
import { EGG_LINES } from "./egg-lines.js";
import { eggOn } from "./egg-run.js";
import { drawThoughtCloud } from "./thought-bubble.js";
import { kneeBallBox } from "./office-robot.js";
import { adultPxFor } from "./room-sizes.js";

/** How long the cutaway stays up, in seconds (about 2 to 3). */
export const ROBOT_DUCK_SHOW = 2.5;
/** How big the duck is drawn on the full picture, times the little duck's own size. */
export const ROBOT_DUCK_SCALE = 8;

const LINE = EGG_LINES.robotDuck[0];
const TEXT = Object.freeze({ size: 18, weight: 800, color: "#1e2430" });
const WHITE = "#f4f6f8";
const RED = "#e5533d";
const INK = "#1e2430";

let show = null;
let lastThought = null;
let lastDrawn = null;

function engineOf(bridge) {
  return bridge.engine();
}

/** Squatch's office scale (room-scale.js: office 2.6). */
function sqK() {
  return (adultPxFor("office") * 0.8) / 45;
}

function hiddenNow(e, bridge) {
  const es = bridge.beat("ch1-escape");
  if (!e || !es || !es.active || !es.active() || e.room() !== "office" || e.get("sqPose") !== "ball") return null;
  const st = es.debug && es.debug().state;
  if (!st || st.step !== "hidden" || !st.inKnee) return null;
  return kneeBallBox(e.pos("sq"), sqK());
}

function endShow() {
  show = null;
  lastThought = null;
}

function stillShowing(e, bridge) {
  if (!show) return false;
  if (!e || !hiddenNow(e, bridge) || e.time() - show.t0 >= ROBOT_DUCK_SHOW) {
    endShow();
    return false;
  }
  return true;
}

/** A simple duck in the robot's white and red, shifted by `wob` as it waddles. Nothing yellow. `scale` grows it. */
function drawDuck(ctx, wob, scale) {
  ctx.save();
  ctx.translate(wob, 2);
  ctx.rotate(wob * 0.04);
  ctx.scale(scale, scale);
  ctx.lineWidth = 2 / scale;
  ctx.strokeStyle = INK;
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.ellipse(2, 6, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-6, -4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-11, -4);
  ctx.lineTo(-18, -2);
  ctx.lineTo(-11, 0);
  ctx.closePath();
  ctx.fillStyle = RED;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-6, -5, 1.8, 0, Math.PI * 2);
  ctx.fillStyle = RED;
  ctx.fill();
  ctx.restore();
}

/** Where the big duck sits on the full picture, and the box it fills (the words stay above this). */
function duckPlace(wob) {
  const s = ROBOT_DUCK_SCALE,
    x = 480 + wob,
    y = 430;
  return { x, y, box: { x0: x - 20 * s, y0: y - 14 * s, x1: x + 18 * s, y1: y + 18 * s } };
}

/**
 * The cutaway, over the office, when it is up. Called after the ball is drawn, so the picture covers the room.
 * Returns what it drew, or null.
 */
export function paintOfficeDuck(ctx, e, bridge) {
  if (!stillShowing(e, bridge) || !ctx) return null;
  const ball = hiddenNow(e, bridge);
  if (!ball) return null;
  const wob = Math.sin((e.time() - show.t0) * 7) * 6,
    duck = duckPlace(wob);
  ctx.save();
  ctx.fillStyle = "#f6f1e6";
  ctx.fillRect(0, 0, 960, 640);
  ctx.font = `${TEXT.weight} ${TEXT.size}px system-ui, -apple-system, sans-serif`;
  const tw = Math.ceil(ctx.measureText(LINE.text).width);
  ctx.restore();
  const content = { w: Math.max(44, tw), h: TEXT.size + 8 };
  const th = drawThoughtCloud(ctx, { x: 480, y: duck.box.y0 }, 1, content, (c, cx, cy) => {
    e.text(LINE.text, cx, cy, TEXT.size, TEXT.color, "center", TEXT.weight);
  });
  ctx.save();
  ctx.translate(duck.x, duck.y);
  drawDuck(ctx, 0, ROBOT_DUCK_SCALE);
  ctx.restore();
  lastDrawn = { wob: +wob.toFixed(2), x: Math.round(duck.x), y: Math.round(duck.y), scale: ROBOT_DUCK_SCALE, duck: duck.box };
  lastThought = { text: LINE.text, kind: "cutaway", tag: false, box: th.box, head: th.head, trail: th.trail, duck: duck.box };
  return lastThought;
}

export function createEggRobotDuck(bridge) {
  const E = () => engineOf(bridge);
  bridge.addEgg({
    id: "robot-duck",
    tapAt(e, x, y) {
      const ball = hiddenNow(e, bridge);
      if (!ball || !eggOn(ball.box, x, y, 0)) return false;
      if (stillShowing(e, bridge)) return true;
      show = { t0: e.time() };
      return true;
    },
    running() {
      return stillShowing(E(), bridge);
    },
    thought() {
      return lastThought;
    },
    drawn() {
      return lastDrawn;
    },
  });
}
