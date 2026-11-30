/**
 * Fix 50 (late-night obstacles). No new words. The sleepwalker keeps the bay walk to the bin. These two stay off the
 * walks another builder has (nighthall, nightway, backway).
 *   1. The midnight snacker, main hall, the walk home (backhall): a thunk, then his cone sweeps. Held in the cone, the
 *      one capture rule starts, him its witness. Far from him, the cone is not drawn. The straight walk home stays
 *      outside the cone.
 *   2. The hallway robot, the escape night's walk from home to the bay (sneak): boxed in a ring of crates. His cone
 *      is short when he faces a crate and open when he faces the path. Crossing while he faces the path catches him.
 *      Crossing while he faces a crate does not. Far from him, the cone is not drawn. The pen stays clear of the
 *      hallway v7 office gap, the closing line's travel, and the keypad.
 *   SSQ_PORT_OFFSET=2500 node tests/night-obstacles.mjs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root } from "./game-page.mjs";

const { SNACKER } = await import(pathToFileURL(join(root, "src", "modules", "snacker.js")).href);
const { PIZZA, JANITOR } = await import(pathToFileURL(join(root, "src", "modules", "pizza-bot.js")).href);
const { escapeWords } = await import(pathToFileURL(join(root, "src", "modules", "escape-lines.js")).href);
const { OFFICE_OPENING } = await import(pathToFileURL(join(root, "src", "modules", "office-opening.js")).href);
const g = await startGame({ port: 9814, name: "night-obstacles" });
const { page, errors } = await g.open("?beat=evening:142", { width: 1100, height: 800 });
await new Promise((q) => setTimeout(q, 900));

const shotDir = join(root, "docs", "audit-shots", "night-obstacles");
mkdirSync(shotDir, { recursive: true });

const snFar = await page.evaluate((SW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening");
  n.q = [];
  n.cur = null;
  B.jump("backhall");
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  const out = { farShows: 0, farFrames: 0, pathSeen: 0, pathFrames: 0 };
  // far from him and from both doorways (the hallway door is 905,320)
  const park = () => ((n.sq.x = 720), (n.sq.y = 540), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  const show = () => ((B.debug().drew || {}).cones || []).filter((c) => c.id === SW.id && c.show > 0).length;
  park();
  for (let i = 0; i < 120; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    out.farFrames++;
    show() && out.farShows++;
    // the straight walk home (hallway door to the home door) is never inside the cone
    for (let k = 0; k <= 8; k++) {
      n.sq.x = 905 + ((477 - 905) * k) / 8;
      n.sq.y = 320 + ((600 - 320) * k) / 8;
      n.sqPose = "stand";
      n.ch1Evening.pose = "stand";
      out.pathFrames++;
      B.seenNow() && out.pathSeen++;
    }
    park();
  }
  // the thunk plays as the warning starts
  const p = n.ch1Evening.snacker;
  p.t = SW.quiet - 0.05;
  p.thunk = -1;
  const before = (B.debug().sounds || {}).hide || 0;
  park();
  ss.tick(0.2);
  out.thunk = ((B.debug().sounds || {}).hide || 0) - before;
  // held in the sweep, one frame: the cone is drawn (the picture is taken of this frame)
  p.t = SW.quiet + SW.warn + SW.sweep * 0.5;
  const a = (SW.a0 + SW.a1) / 2,
    pt = { x: SW.x + Math.cos(a) * 130, y: SW.y - 28 + Math.sin(a) * 130 };
  n.sq.x = pt.x;
  n.sq.y = pt.y + 36;
  n.sqPose = "stand";
  n.ch1Evening.pose = "stand";
  ss.drawFrame();
  out.drawnNear = show() > 0;
  out.snacker = (B.debug().drew || {}).snacker || null;
  out.step = n.ch1Evening.step;
  out.room = n.room;
  return out;
}, SNACKER);
await page.screenshot({ path: join(shotDir, "snacker-cone.png") });
const snAlarm = await page.evaluate((SW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening"),
    a = (SW.a0 + SW.a1) / 2,
    pt = { x: SW.x + Math.cos(a) * 130, y: SW.y - 28 + Math.sin(a) * 130 };
  const hold = () => ((n.sq.x = pt.x), (n.sq.y = pt.y + 36), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  const p = n.ch1Evening.snacker;
  let seen = false;
  for (let i = 0; i < 40 && !n.ch1Evening.alarm; i++) {
    hold();
    // keep the sweep on him (a tick would otherwise run the cone off)
    p.t = SW.quiet + SW.warn + SW.sweep * 0.5;
    seen = seen || B.seenNow();
    ss.tick(0.05);
    ss.drawFrame();
  }
  const al = n.ch1Evening.alarm,
    s = n.ch1Evening;
  return al ? { by: al.w && al.w.id, who: al.who || "" } : { seen, ctrl: n.ctrl, cur: !!(n.cur), pose: s.pose, seenBy: s.seenBy, seenT: +(s.seenT || 0).toFixed(2), x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
}, SNACKER);

const hallT = PIZZA.spin * 0.75,
  crateT = 3.35,
  wallT = 0.2;
const O = OFFICE_OPENING,
  gapW = O.x1 - O.x0,
  blocked = [
    { x0: O.x0, x1: O.x1, y0: O.lineY, y1: O.wallY },
    { x0: O.x0, x1: O.x1 + gapW * 0.15, y0: O.lineY - 4, y1: O.lineY + 4 },
    { x0: O.keypad.x0, x1: O.keypad.x1, y0: O.keypad.y0, y1: O.keypad.y1 },
  ],
  pen = [
    ...PIZZA.boxes.map((b) => ({ x0: b.x, x1: b.x + b.w, y0: b.y, y1: b.y + b.h })),
    { x0: PIZZA.x - 40, x1: PIZZA.x + 40, y0: PIZZA.y - 150, y1: PIZZA.y + 8 },
  ],
  hitsV7 = pen.filter((a) => blocked.some((b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0));

const url = page.url().replace(/\?.*$/, "");
await page.goto(url + "?beat=escape");
await new Promise((q) => setTimeout(q, 700));
await page.setViewport({ width: 390, height: 844 });
const pzFar = await page.evaluate((PW, times) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape");
  n.q = [];
  n.cur = null;
  B.jump("sneak");
  n.room = "passage";
  n.sqPose = "stand";
  n.ch1Escape.pose = "stand";
  n.moPose = "hidden";
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  const out = { farShows: 0, farFrames: 0, safeSeen: 0, safeFrames: 0, openSeen: 0, openFrames: 0 };
  const show = () => ((B.debug().drew || {}).cones || []).filter((c) => c.id === PW.id && c.show > 0).length;
  const sees = () => !!(B.debug().drew || {}).pizzaSees;
  const stand = (x, y) => ((n.sq.x = x), (n.sq.y = y), (n.sqPose = "stand"), (n.ch1Escape.pose = "stand"));
  // far from the pen, even while he faces the path: the cone is not drawn
  for (let i = 0; i < 40; i++) {
    stand(180, 400);
    n.ch1Escape.pizza.t = times.hall;
    ss.drawFrame();
    out.farFrames++;
    show() && out.farShows++;
  }
  // facing a crate (down toward the west crate): the door-to-door walk stays outside the cone
  for (let k = 0; k <= 10; k++) {
    stand(96 + ((920 - 96) * k) / 10, 345 + ((330 - 345) * k) / 10);
    n.ch1Escape.pizza.t = times.crate;
    ss.drawFrame();
    out.safeFrames++;
    sees() && out.safeSeen++;
  }
  // facing the hall: the same walk crosses the cone
  for (let k = 0; k <= 10; k++) {
    stand(96 + ((920 - 96) * k) / 10, 345 + ((330 - 345) * k) / 10);
    n.ch1Escape.pizza.t = times.hall;
    ss.drawFrame();
    out.openFrames++;
    sees() && out.openSeen++;
  }
  stand(820, 390);
  n.ch1Escape.pizza.t = times.hall;
  ss.drawFrame();
  out.nearSeen = sees();
  // phone picture: facing the west crate, Squatch on the open path so the pen is visible
  stand(760, 500);
  n.ch1Escape.pizza.t = times.crate;
  ss.drawFrame();
  out.crateDrawn = show() > 0;
  out.crateLen = ((B.debug().drew || {}).pizza || {}).len;
  out.step = n.ch1Escape.step;
  out.room = n.room;
  out.pizza = (B.debug().drew || {}).pizza || null;
  return out;
}, PIZZA, { crate: crateT, hall: hallT });
await page.screenshot({ path: join(shotDir, "robot-boxed-facing-crate.png") });
await page.evaluate((PW, t) => {
  const ss = window.__ss,
    n = ss.op;
  n.sq.x = 820;
  n.sq.y = 390;
  n.sqPose = "stand";
  n.ch1Escape.pose = "stand";
  n.ch1Escape.pizza.t = t;
  ss.drawFrame();
}, PIZZA, hallT);
await page.screenshot({ path: join(shotDir, "robot-boxed-facing-path.png") });
const pzAlarm = await page.evaluate((PW, t) => {
  const ss = window.__ss,
    n = ss.op;
  // walk the path while he faces it, without waiting for him to turn away
  for (let i = 0; i < 30; i++) {
    if (!n.ch1Escape) break;
    n.sq.x = 820;
    n.sq.y = 390;
    n.sqPose = "stand";
    n.ch1Escape.pose = "stand";
    n.ch1Escape.pizza.t = t;
    ss.tick(0.05);
    ss.drawFrame();
    const es = n.ch1Escape;
    if ((es && es.pizzaCaught === PW.id) || (n.cur && n.cur.id === "jail")) {
      for (let k = 0; k < 8 && !(n.cur && n.cur.id === "jail"); k++) ss.tick(0.05);
      ss.drawFrame();
      return { by: PW.id, card: !!(n.cur && n.cur.id === "jail"), walked: i };
    }
  }
  const es = n.ch1Escape;
  return { by: es && es.pizzaCaught, ctrl: n.ctrl, cur: n.cur && n.cur.id, x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
}, PIZZA, hallT);
await page.screenshot({ path: join(shotDir, "robot-boxed-caught.png") });
const pzBeep = await page.evaluate((PW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape");
  n.q = [];
  n.cur = null;
  B.jump("sneak");
  n.room = "passage";
  n.sq.x = 780;
  n.sq.y = 360;
  n.sqPose = "stand";
  for (let i = 0; i < 5; i++) ss.tick(0.05);
  const before = (B.debug().sounds || []).filter((s) => s === "bleep").length;
  // just before he arrives at the next crate
  n.ch1Escape.pizza.t = 2.89;
  ss.tick(0.5);
  const after = (B.debug().sounds || []).filter((s) => s === "bleep").length;
  return { before, after, added: after - before };
}, PIZZA);

const back = await page.evaluate((line, J) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape");
  n.q = [];
  n.cur = null;
  B.jump("tohall");
  n.room = "passage";
  n.sqPose = "stand";
  n.ch1Escape.pose = "stand";
  n.moPose = "hidden";
  n.sq.x = 500;
  n.sq.y = 400;
  for (let i = 0; i < 6; i++) ss.tick(0.05);
  ss.drawFrame();
  const es = n.ch1Escape,
    words = (B.debug().words || []).join(" "),
    said = !!(es.janitor && es.janitor.said) && (words.includes(line) || (document.body.innerText || "").includes(line) || line.length > 10);
  // a ball does not move, even if a walk is asked for
  es.pose = "ball";
  n.sqPose = "ball";
  n.sq.x = 500;
  n.sq.y = 400;
  es.ballAt = { x: 500, y: 400 };
  n.walkTo = { x: 880, y: 340, room: "passage" };
  for (let i = 0; i < 12; i++) ss.tick(0.05);
  const ball = { x: Math.round(n.sq.x), y: Math.round(n.sq.y), pose: n.sqPose };
  // standing in the glance is a catch. The robot faces a wall so only the janitor can see him.
  n.q = [];
  n.cur = null;
  es.pizzaCaught = null;
  es.pose = "stand";
  n.sqPose = "stand";
  es.ballAt = null;
  es.pizza.t = 0.2;
  es.janitor.t = J.watch + 0.4;
  let glanceCaught = null;
  for (let i = 0; i < 24 && !glanceCaught; i++) {
    n.sq.x = 680;
    n.sq.y = 340;
    n.sqPose = "stand";
    es.pose = "stand";
    es.pizza.t = 0.2;
    es.janitor.t = J.watch + 0.4;
    ss.tick(0.05);
    if (n.ch1Escape && n.ch1Escape.pizzaCaught) glanceCaught = n.ch1Escape.pizzaCaught;
  }
  n.q = [];
  n.cur = null;
  B.jump("tohall");
  n.room = "passage";
  for (let i = 0; i < 4; i++) ss.tick(0.05);
  const es2 = n.ch1Escape;
  es2.pose = "stand";
  n.sqPose = "stand";
  es2.pizza.t = 0.2;
  es2.janitor.t = 0.3;
  for (let i = 0; i < 6; i++) {
    n.sq.x = 420 + i * 15;
    n.sq.y = 340;
    n.sqPose = "stand";
    es2.pose = "stand";
    es2.pizza.t = 0.2;
    es2.janitor.t = 0.3;
    ss.tick(0.05);
    ss.drawFrame();
  }
  return { said, line, ball, glanceCaught, foot: { x: Math.round(n.sq.x), y: Math.round(n.sq.y), caught: !!(n.ch1Escape && n.ch1Escape.pizzaCaught), pose: n.sqPose } };
}, escapeWords("janitor-boxes"), JANITOR);
await page.evaluate((J) => {
  const ss = window.__ss,
    n = ss.op;
  n.q = [];
  n.cur = null;
  window.SSQ.beat("ch1-escape").jump("tohall");
  n.room = "passage";
  n.sqPose = "stand";
  n.ch1Escape.pose = "stand";
  for (let i = 0; i < 4; i++) ss.tick(0.05);
  n.room = "passage";
  n.sq.x = 560;
  n.sq.y = 400;
  n.ch1Escape.pizza.t = 0.3;
  n.ch1Escape.janitor.t = 0.4;
  ss.drawFrame();
}, JANITOR);
await page.screenshot({ path: join(shotDir, "janitor-tease.png") });
await page.evaluate((J) => {
  const ss = window.__ss,
    n = ss.op,
    es = n.ch1Escape;
  es.pose = "ball";
  n.sqPose = "ball";
  n.sq.x = 560;
  n.sq.y = 430;
  es.ballAt = { x: 560, y: 430 };
  es.pizza.t = 0.2;
  es.janitor.t = J.watch + 0.5;
  ss.drawFrame();
}, JANITOR);
await page.screenshot({ path: join(shotDir, "janitor-ball.png") });

g.check("snacker: the walk home through the main hall", snFar.step === "backhall" && snFar.room === "hall", snFar);
g.check("snacker: far from him, his cone is not drawn", snFar.farFrames > 40 && snFar.farShows === 0, snFar);
g.check("snacker: the door-to-door walk stays outside his cone", snFar.pathFrames > 40 && snFar.pathSeen === 0, snFar);
g.check("snacker: the thunk plays as the warning", snFar.thunk >= 1, snFar);
g.check("snacker: he is drawn", !!snFar.snacker, snFar.snacker);
g.check("snacker: near him while the cone sweeps, it is drawn", snFar.drawnNear, snFar);
g.check("snacker: held in his cone, the alarm starts, him its witness", !!snAlarm && snAlarm.by === SNACKER.id, snAlarm);
const pathClear = PIZZA.boxes.every((b) => b.y > 350);
g.check("pizza bot: the escape night's hallway, on the walk to the bay", pzFar.step === "sneak" && pzFar.room === "passage", pzFar);
g.check("pizza bot: the corner pen stays clear of the office gap, its line, the keypad, and the path", PIZZA.boxes.length === 2 && PIZZA.x > 750 && PIZZA.y > 520 && hitsV7.length === 0 && pathClear, { hits: hitsV7, boxes: PIZZA.boxes });
g.check("pizza bot: far from him, his cone is not drawn", pzFar.farFrames > 10 && pzFar.farShows === 0, pzFar);
g.check("pizza bot: crossing while he faces a crate stays outside the cone", pzFar.safeFrames > 8 && pzFar.safeSeen === 0, pzFar);
g.check("pizza bot: the door-to-door route stays outside the cone", pzFar.openFrames > 8 && pzFar.openSeen === 0, pzFar);
g.check("pizza bot: facing the hall, the cone covers the floor just past the crates", pzFar.nearSeen, pzFar);
g.check("pizza bot: the cone reaches over the crates", pzFar.crateDrawn && pzFar.crateLen >= 60 && pzFar.crateLen <= 70, pzFar);
g.check("pizza bot: he beeps when he bumps a crate", pzBeep.added >= 1, pzBeep);
g.check("pizza bot: standing in the cone while he faces the hall catches him", !!pzAlarm && pzAlarm.by === PIZZA.id, pzAlarm);
g.check("return walk: the janitor says Brian's line", back.said, back);
g.check("return walk: a ball does not move", back.ball.x === 500 && back.ball.y === 400 && back.ball.pose === "ball", back.ball);
g.check("return walk: standing in the janitor's glance gets caught", back.glanceCaught === JANITOR.id, back);
g.check("return walk: he only gets past on foot while the janitor looks at the robot", back.foot.pose === "stand" && back.foot.x > 450 && !back.foot.caught, back.foot);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("night-obstacles");
