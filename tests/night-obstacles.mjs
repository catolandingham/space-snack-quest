/**
 * Fix 50 (late-night obstacles), the next two (src/modules/snacker.js, src/modules/pizza-bot.js, wired in evening.js).
 * No new words. The sleepwalker keeps the bay's walk to the bin; these two take different night walks.
 *   1. The midnight snacker, main hall, night walk nighthall (on the way to the bin): a thunk, then his cone sweeps.
 *      Held in the cone, the one capture rule starts, him its witness. Far from him, the cone is not drawn.
 *   2. The pizza bot, hallway, night walk nightway (on the way to the bay): he leans out, and his cone pops out on
 *      that side. Held in it, the same capture rule, him its witness. Far from him, the cone is not drawn.
 *   3. The door-to-door walk of each of those nights stays outside the cone.
 *   SSQ_PORT_OFFSET=2500 node tests/night-obstacles.mjs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root } from "./game-page.mjs";

const { SNACKER } = await import(pathToFileURL(join(root, "src", "modules", "snacker.js")).href);
const { PIZZA } = await import(pathToFileURL(join(root, "src", "modules", "pizza-bot.js")).href);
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
  B.jump("nighthall");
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
    // the door-to-door walk (home door to the hallway door) is never inside the cone
    for (let k = 0; k <= 8; k++) {
      n.sq.x = 477 + ((905 - 477) * k) / 8;
      n.sq.y = 556 + ((320 - 556) * k) / 8;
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

const pzFar = await page.evaluate((PW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening");
  n.q = [];
  n.cur = null;
  B.jump("nightway");
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  const out = { farShows: 0, farFrames: 0, pathSeen: 0, pathFrames: 0 };
  // far from him, on the walk toward the bay door (the office door is the bottom middle; this is not on it)
  const park = () => ((n.sq.x = 780), (n.sq.y = 360), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  const show = () => ((B.debug().drew || {}).cones || []).filter((c) => c.id === PW.id && c.show > 0).length;
  park();
  for (let i = 0; i < 140; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    out.farFrames++;
    show() && out.farShows++;
    for (let k = 0; k <= 8; k++) {
      n.sq.x = 110 + ((910 - 110) * k) / 8;
      n.sq.y = 350 + ((330 - 350) * k) / 8;
      n.sqPose = "stand";
      n.ch1Evening.pose = "stand";
      out.pathFrames++;
      B.seenNow() && out.pathSeen++;
    }
    park();
  }
  const p = n.ch1Evening.pizza;
  p.t = PW.hidden + PW.peek * 0.5;
  const x = PW.x + PW.lean,
    pt = { x: x + Math.cos(PW.a) * 120, y: PW.y - 28 + Math.sin(PW.a) * 120 };
  n.sq.x = pt.x;
  n.sq.y = pt.y + 36;
  n.sqPose = "stand";
  n.ch1Evening.pose = "stand";
  ss.drawFrame();
  out.drawnNear = show() > 0;
  out.pizza = (B.debug().drew || {}).pizza || null;
  out.step = n.ch1Evening.step;
  out.room = n.room;
  return out;
}, PIZZA);
await page.screenshot({ path: join(shotDir, "pizza-bot-cone.png") });
const pzAlarm = await page.evaluate((PW) => {
  const ss = window.__ss,
    n = ss.op,
    x = PW.x + PW.lean,
    pt = { x: x + Math.cos(PW.a) * 120, y: PW.y - 28 + Math.sin(PW.a) * 120 };
  const hold = () => ((n.sq.x = pt.x), (n.sq.y = pt.y + 36), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  const B = window.SSQ.beat("ch1-evening"),
    p = n.ch1Evening.pizza;
  let seen = false;
  for (let i = 0; i < 40 && !n.ch1Evening.alarm; i++) {
    hold();
    p.t = PW.hidden + PW.peek * 0.5;
    seen = seen || B.seenNow();
    ss.tick(0.05);
    ss.drawFrame();
  }
  const al = n.ch1Evening.alarm,
    s = n.ch1Evening;
  return al ? { by: al.w && al.w.id, who: al.who || "" } : { seen, ctrl: n.ctrl, cur: !!(n.cur), pose: s.pose, seenBy: s.seenBy, seenT: s.seenT, x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
}, PIZZA);

g.check("snacker: the night walk through the main hall", snFar.step === "nighthall" && snFar.room === "hall", snFar);
g.check("snacker: far from him, his cone is not drawn", snFar.farFrames > 40 && snFar.farShows === 0, snFar);
g.check("snacker: the door-to-door walk stays outside his cone", snFar.pathFrames > 40 && snFar.pathSeen === 0, snFar);
g.check("snacker: the thunk plays as the warning", snFar.thunk >= 1, snFar);
g.check("snacker: he is drawn", !!snFar.snacker, snFar.snacker);
g.check("snacker: near him while the cone sweeps, it is drawn", snFar.drawnNear, snFar);
g.check("snacker: held in his cone, the alarm starts, him its witness", !!snAlarm && snAlarm.by === SNACKER.id, snAlarm);
g.check("pizza bot: the night walk through the hallway", pzFar.step === "nightway" && pzFar.room === "passage", pzFar);
g.check("pizza bot: far from him, his cone is not drawn", pzFar.farFrames > 40 && pzFar.farShows === 0, pzFar);
g.check("pizza bot: the door-to-door walk stays outside his cone", pzFar.pathFrames > 40 && pzFar.pathSeen === 0, pzFar);
g.check("pizza bot: he is drawn", !!pzFar.pizza, pzFar.pizza);
g.check("pizza bot: near him while he peeks, his cone is drawn", pzFar.drawnNear, pzFar);
g.check("pizza bot: held in his cone, the alarm starts, him its witness", !!pzAlarm && pzAlarm.by === PIZZA.id, pzAlarm);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("night-obstacles");
