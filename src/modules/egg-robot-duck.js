/**
 * Easter egg: the robot duck (Brian, 2026-11-29). While Squatch is the ball in the office knee-hole, a tap on the
 * ball thinks a small cloud over that ball. Inside it, a little duck in the robot's white and red waddles, and the
 * only words are "Robot duck?". It plays by itself for a short moment, then it is gone. He stays the ball, still
 * hidden, so the robot cannot catch him while it shows. Nothing is drawn on the ball itself.
 * No yellow. It is not a secret find: no list, and no list name (the chapter's finds are a different list).
 */
import { EGG_LINES } from "./egg-lines.js";
import { eggOn } from "./egg-run.js";
import { drawThoughtCloud } from "./thought-bubble.js";
import { kneeBallBox } from "./office-robot.js";
import { adultPxFor } from "./room-sizes.js";

/** How long the thought stays up, in seconds (about 2 to 3). */
export const ROBOT_DUCK_SHOW = 2.5;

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

/** A simple duck in the robot's white and red, shifted by `wob` as it waddles. Nothing yellow. */
function drawDuck(ctx, wob) {
  ctx.save();
  ctx.translate(wob, 2);
  ctx.rotate(wob * 0.04);
  ctx.lineWidth = 2;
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

/**
 * The thought, over the ball, when it is up. Called from the office drawing, after the ball, so it sits on top.
 * Returns what it drew, or null.
 */
export function paintOfficeDuck(ctx, e, bridge) {
  if (!stillShowing(e, bridge) || !ctx) return null;
  const ball = hiddenNow(e, bridge);
  if (!ball) return null;
  const wob = Math.sin((e.time() - show.t0) * 7) * 6;
  ctx.save();
  ctx.font = `${TEXT.weight} ${TEXT.size}px system-ui, -apple-system, sans-serif`;
  const tw = Math.ceil(ctx.measureText(LINE.text).width);
  ctx.restore();
  const content = { w: Math.max(44, tw), h: 36 + TEXT.size };
  const th = drawThoughtCloud(ctx, ball.head, 1, content, (c, cx, cy) => {
    c.save();
    c.translate(cx, cy - 8);
    drawDuck(c, wob);
    c.restore();
    e.text(LINE.text, cx, cy + 16, TEXT.size, TEXT.color, "center", TEXT.weight);
  });
  lastDrawn = { wob: +wob.toFixed(2), x: Math.round(ball.x), y: Math.round(ball.y) };
  lastThought = { text: LINE.text, kind: "thought-cloud", tag: false, box: th.box, head: th.head, trail: th.trail };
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
