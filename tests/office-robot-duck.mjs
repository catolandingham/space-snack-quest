/**
 * The robot duck (Brian, 2026-11-29). While Squatch is the ball in the office knee-hole, a tap on that ball
 * cuts to a full picture of a big white-and-red duck waddling, with "Robot duck?" as his thought above the duck.
 * About 2.5 seconds, then the office is back. He stays the ball, still hidden. It is not a secret find.
 *   SSQ_PORT_OFFSET=2500 node tests/office-robot-duck.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { ROBOT_DUCK_SHOW, ROBOT_DUCK_SCALE } from "../src/modules/egg-robot-duck.js";

const g = await startGame({ port: 9944, name: "office-robot-duck" });
const duckSrc = readFileSync(join(root, "src", "modules", "egg-robot-duck.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
const hallSrc = readFileSync(join(root, "src", "game", "11-ch1-hall.js"), "utf8");
const tally = hallSrc.slice(hallSrc.indexOf("function jh()"), hallSrc.indexOf("function vA()"));

g.check("the duck draws no yellow outline and no ball of its own", !/drawGoalOutline|highlightBox|shadowBlur|#[fF][fF]|yellow|drawL2Ball|drawSquatch/.test(duckSrc));
g.check("the duck has no list name and does not award a secret", !/LIST_NAME|Secrets found|ee\(|found\.add|n\.found/.test(duckSrc));
g.check("the chapter tally does not count the robot duck", !/robot-duck|robotDuck|Robot duck/.test(tally));

const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const { page } = await g.open("?beat=escape:duck", PHONE);
await new Promise((r) => setTimeout(r, 800));

const play = await page.evaluate((showFor) => {
  const ss = window.__ss, n = ss.op, es = window.SSQ.beat("ch1-escape");
  n.q = []; n.cur = null; es.jump("duck");
  n.sq.x = 700; n.sq.y = 578; n.sqPose = "stand"; n.ch1Escape.pose = "stand";
  ss.tick(0.05);
  const offer = ss.offerNow();
  const press = offer ? offer.verb + " · " + offer.cap : "";
  offer && offer.f();
  ss.drawFrame();
  const foundBefore = [...(n.found || [])].sort();
  const ball = (es.debug().drew || {}).ball;
  const miss = window.SSQ.thingTap(80, 80);
  const off = { playing: window.SSQ.eggPlaying(), thought: window.SSQ.eggThought("robot-duck") };
  const tap = ball ? window.SSQ.thingTap(ball.x, ball.y - 16 * ball.k) : false;
  ss.drawFrame();
  const up = window.SSQ.eggThought("robot-duck");
  const drew0 = window.SSQ.eggDrawn("robot-duck");
  ss.tick(0.3);
  ss.drawFrame();
  const mid = { thought: window.SSQ.eggThought("robot-duck"), drew: window.SSQ.eggDrawn("robot-duck"), pose: n.sqPose, step: n.ch1Escape.step, knee: n.ch1Escape.inKnee };
  const again = window.SSQ.thingTap(ball.x, ball.y - 16 * ball.k);
  let jail = "";
  const card = () => (n.cur && (n.cur.id === "jail" || (n.cur.k === "card" && /caught/i.test(n.cur.cause || ""))) ? (n.cur.cause || n.cur.id) : "");
  for (let i = 0; i < Math.ceil((showFor + 0.4) / 0.05); i++) {
    ss.tick(0.05);
    ss.drawFrame();
    jail = jail || card();
  }
  const after = {
    playing: window.SSQ.eggPlaying(),
    thought: window.SSQ.eggThought("robot-duck"),
    pose: n.sqPose,
    step: n.ch1Escape.step,
    knee: n.ch1Escape.inKnee,
    jail,
    phase: n.ch1Escape.office && n.ch1Escape.office.phase,
    found: [...(n.found || [])].sort(),
  };
  for (let i = 0; i < 200 && n.ch1Escape.step !== "computer"; i++) {
    ss.tick(0.05);
    jail = jail || card();
  }
  return {
    press,
    registered: window.SSQ.eggIds().includes("robot-duck") && !window.SSQ.beatIds().includes("robot-duck"),
    foundBefore,
    ball,
    miss,
    off,
    tap,
    up,
    drew0,
    mid,
    again,
    after,
    stood: n.ch1Escape.step,
    poseEnd: n.sqPose,
    jail,
  };
}, ROBOT_DUCK_SHOW);

g.check("the egg is registered, and it is not a beat", play.registered);
g.check("HIDE · desk puts him in the knee-hole as the ball", play.press === "HIDE · desk" && play.ball && play.ball.knee && play.ball.k > 2, play.ball);
g.check("a tap off the ball does nothing", play.miss === false && !play.off.playing && !play.off.thought, play.off);
const clear = (a, b) => a && b && (a.y1 < b.y0 || b.y1 < a.y0 || a.x1 < b.x0 || b.x1 < a.x0);
g.check(
  "a tap on the ball cuts to \"Robot duck?\" as his thought, above a big duck",
  !!play.tap && play.up && play.up.text === "Robot duck?" && play.up.kind === "cutaway" && play.up.tag === false && play.up.duck && play.up.duck.x1 - play.up.duck.x0 >= 200 && clear(play.up.box, play.up.duck) && play.up.box.y1 <= play.up.duck.y0,
  play.up && { text: play.up.text, kind: play.up.kind, box: play.up.box, duck: play.up.duck },
);
g.check("the duck is the big one, it waddles, and he is still the hidden ball", play.mid.drew && play.drew0 && play.mid.drew.scale === ROBOT_DUCK_SCALE && play.mid.drew.scale >= 8 && play.mid.drew.wob !== play.drew0.wob && play.mid.pose === "ball" && play.mid.step === "hidden" && play.mid.knee, play.mid);
g.check("a second tap does not start a new thought", play.again === true);
g.check("when the thought ends he is still hidden, not caught, and nothing was added to his finds", !play.after.playing && !play.after.thought && play.after.pose === "ball" && play.after.step === "hidden" && !play.after.jail && play.after.found.join() === play.foundBefore.join(), play.after);
g.check("after the visit he stands at the computer, still not caught", play.stood === "computer" && play.poseEnd === "stand" && !play.jail, { stood: play.stood, pose: play.poseEnd, jail: play.jail });

await g.finish("office-robot-duck");
