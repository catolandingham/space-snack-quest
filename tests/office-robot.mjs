/**
 * The office robot after "Robot! Duck!" (Brian 2026-11-29: yes to the four-part fix).
 *   He comes in on his own. His cone starts at the red light, is the usual 210 by 48°, and the filing cabinet
 *   blocks it. Standing in that cone is caught (security, then the LOCKUP card). HIDE · desk, the ball in the
 *   knee-hole, is not caught. The ball there is drawn bigger. The beam is see-through yellow (Brian 2026-11-29,
 *   4:29 PM): the floor shows through it, and the look on him is stronger but still see-through.
 *   SSQ_PORT_OFFSET=2500 node tests/office-robot.mjs
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root } from "./game-page.mjs";

const mod = await import(pathToFileURL(join(root, "src", "modules", "office-robot.js")).href);
const { cabinetBlocks, OFFICE_CABINET, KNEE_BALL, RED_EYE, OFFICE_AIM, OFFICE_BEAM } = mod;
const beamAlpha = (c) => Number(c.match(/[\d.]+\)$/)[0].slice(0, -1));
const { SIGHT } = await import(pathToFileURL(join(root, "src", "modules", "bay-watch.js")).href);
const { ROBOT_SIZE } = await import(pathToFileURL(join(root, "src", "modules", "loading-bay-place.js")).href);

const g = await startGame({ port: 9933, name: "office-robot" });
const shotDir = "/opt/cursor/artifacts";
try { mkdirSync(shotDir, { recursive: true }); } catch { /* the test still checks the play */ }

g.check("the cabinet blocks a look through it, and not a look across the open floor to the desk", cabinetBlocks(400, 400, 80, 420) && !cabinetBlocks(400, 400, OFFICE_AIM.x, OFFICE_AIM.y));
g.check("the cone is the usual length and width", SIGHT.len === 210 && Math.abs(SIGHT.half - 0.42) < 0.001, SIGHT);
g.check(
  "the office beam is see-through, and stronger once it is on him",
  beamAlpha(OFFICE_BEAM.fill) <= 0.2 && beamAlpha(OFFICE_BEAM.found) > beamAlpha(OFFICE_BEAM.fill) && beamAlpha(OFFICE_BEAM.found) <= 0.35 && beamAlpha(OFFICE_BEAM.foundEdge) <= 0.55,
  OFFICE_BEAM,
);

const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const { page } = await g.open("?beat=escape:duck", PHONE);
await new Promise((r) => setTimeout(r, 800));

const caught = await page.evaluate(() => {
  const ss = window.__ss, n = ss.op, es = window.SSQ.beat("ch1-escape");
  const S = () => n.ch1Escape || {};
  const reset = () => { n.q = []; n.cur = null; es.jump("duck"); };
  const card = () => (n.cur && (n.cur.id === "jail" || n.cur.k === "card") ? (n.cur.cause || n.cur.text || n.cur.id) : "");
  reset();
  // hold him where the scene puts him, and where the cone will reach
  const x = n.sq.x, y = n.sq.y;
  let first = null, yellow = null, jail = "", guard = false;
  for (let i = 0; i < 500 && !jail; i++) {
    n.sq.x = x; n.sq.y = y; n.sqPose = "stand"; S().pose = "stand";
    ss.tick(0.05);
    ss.drawFrame();
    const d = (es.debug().drew || {}).officeRobot;
    const w = S().office;
    if (d && d.cone && d.inside && !first) {
      const cv = document.querySelector("canvas"),
        g2 = cv.getContext("2d"),
        k = cv.width / 960,
        px = (x, y) => {
          const p = g2.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data;
          return [p[0], p[1], p[2]];
        },
        along = [];
      for (let t = 24; t <= 200; t += 16) along.push({ t, rgb: px(d.eye.x + Math.cos(d.a) * t, d.eye.y + Math.sin(d.a) * t) });
      first = { ...d, t: +(i * 0.05).toFixed(2), seen: w && +w.seenT.toFixed(2), phase: w && w.phase, light: px(d.eye.x, d.eye.y), floor: px(400, 500), along, png: cv.toDataURL("image/png") };
    }
    if (d && d.inside && w && (w.phase === "in" || w.mark === "!") && !yellow) yellow = { ...d, t: +(i * 0.05).toFixed(2), phase: w.phase, guard: !!(w.guard), png: document.querySelector("canvas").toDataURL("image/png") };
    w && w.guard && (guard = true);
    jail = card();
  }
  const eyeDrop = first ? first.y - first.eye.y : 0;
  return { x, y, first, yellow, jail, guard };
});
const savePng = (name, dataUrl) => {
  if (!dataUrl || !existsSync(shotDir)) return;
  writeFileSync(join(shotDir, name), Buffer.from(dataUrl.split(",")[1], "base64"));
};
savePng("office-robot-enter.png", caught.first && caught.first.png);
savePng("office-robot-caught.png", caught.yellow && caught.yellow.png);
if (caught.first) delete caught.first.png;
if (caught.yellow) delete caught.yellow.png;

const eyeDrop = 58 * RED_EYE * ((2.6 * 45) / 0.8 / 47);
g.check("standing where the scene puts him, the cone reaches him from the red light (the usual 210 by 48°)", !!caught.first && caught.first.len === 210 && Math.abs(caught.first.half - 0.42) < 0.001 && caught.first.inside, caught.first);
g.check("the cone starts at the robot's red eye", !!caught.first && Math.abs(caught.first.y - caught.first.eye.y - eyeDrop) < 2, { drop: caught.first && caught.first.y - caught.first.eye.y, eyeDrop });
const ramp = (rgb) => rgb && rgb[0] > 230 && rgb[1] > 190 && rgb[2] < 145 && rgb[0] - rgb[2] > 100;
const showsFloor = (rgb, floor) => rgb && floor && rgb[2] >= floor[2] - 70 && rgb[0] - rgb[2] >= floor[0] - floor[2] + 18;
const beamOnFloor = caught.first && caught.first.along.filter((s) => showsFloor(s.rgb, caught.first.floor));
g.check(
  "on him, the beam is still see-through: the floor shows through, and it is not a solid yellow ramp",
  !!caught.first && caught.first.light[0] > 180 && caught.first.light[1] < 130 && beamOnFloor.length > 0 && !caught.first.along.some((s) => ramp(s.rgb)),
  caught.first && { light: caught.first.light, floor: caught.first.floor, onFloor: beamOnFloor, along: caught.first.along },
);
g.check("staying in the cone brings security, then the caught card", !!caught.jail && /caught/i.test(caught.jail) && caught.guard, caught);

const hid = await page.evaluate((bigger) => {
  const ss = window.__ss, n = ss.op, es = window.SSQ.beat("ch1-escape");
  n.q = []; n.cur = null; es.jump("duck");
  n.sq.x = 700; n.sq.y = 578; n.sqPose = "stand"; n.ch1Escape.pose = "stand";
  ss.tick(0.05);
  const offer = ss.offerNow();
  const press = offer ? offer.verb + " · " + offer.cap : "";
  offer && offer.f();
  let jail = "", ball = null, saw = false;
  const card = () => (n.cur && (n.cur.id === "jail" || (n.cur.k === "card" && /caught/i.test(n.cur.cause || ""))) ? (n.cur.cause || n.cur.id) : "");
  for (let i = 0; i < 400 && !(n.ch1Escape.step === "computer" && n.ctrl); i++) {
    ss.tick(0.05);
    ss.drawFrame();
    const d = es.debug().drew || {};
    d.officeRobot && d.officeRobot.inside && n.sqPose === "stand" && (saw = true);
    if (d.ball && d.ball.knee && !ball) ball = { ...d.ball, png: document.querySelector("canvas").toDataURL("image/png") };
    jail = jail || card();
  }
  return { press, pose: n.sqPose, step: n.ch1Escape.step, jail, ball, saw, bigger };
}, KNEE_BALL);
savePng("office-ball-hole.png", hid.ball && hid.ball.png);
if (hid.ball) delete hid.ball.png;

g.check("HIDE · desk before the cone reaches him: he is the ball in the knee-hole, not caught, then he stands at the computer", hid.press === "HIDE · desk" && hid.ball && hid.ball.knee && !hid.jail && !hid.saw && hid.step === "computer" && hid.pose === "stand", hid);
g.check("the ball in the knee-hole is drawn bigger than the ordinary ball", !!hid.ball && hid.ball.k > 2, hid.ball);

const lost = await page.evaluate(() => {
  const ss = window.__ss, n = ss.op, es = window.SSQ.beat("ch1-escape");
  n.q = []; n.cur = null; es.jump("duck");
  const x = n.sq.x, y = n.sq.y;
  let armed = false, jail = "", lostNote = false;
  for (let i = 0; i < 500 && !jail && !(armed && n.ch1Escape.office && n.ch1Escape.office.phase === "done"); i++) {
    const w = n.ch1Escape.office;
    if (w && w.phase === "in" && !armed) {
      armed = true;
      n.sqPose = "ball";
      n.ch1Escape.pose = "ball";
      n.sq.x = 735; n.sq.y = 534;
    } else if (!armed) {
      n.sq.x = x; n.sq.y = y; n.sqPose = "stand"; n.ch1Escape.pose = "stand";
    }
    ss.tick(0.05);
    const c = n.cur;
    if (c && (c.id === "jail" || (c.k === "card" && /caught/i.test(c.cause || "")))) jail = c.cause || c.id;
    n.log && n.log.some((r) => r.text === "They lost you." || r.detail === "They lost you.") && (lostNote = true);
  }
  return { armed, jail, lostNote, phase: n.ch1Escape.office && n.ch1Escape.office.phase, log: (n.log || []).slice(-6).map((r) => r.text || r.kind || r.detail || "") };
});
g.check("seen, then hiding in the knee-hole: security does not catch him", lost.armed && !lost.jail && (lost.phase === "done" || lost.lostNote), lost);

await g.finish("office-robot");
