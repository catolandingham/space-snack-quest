/**
 * Fix 50 (late-night obstacles), its first: the sleepwalker on the night bay's walk to the bin (fix 2, Brian 2026-11-28
 * "yes to 1"; src/modules/sleepwalker.js, wired in evening.js). No new words.
 *   1. He shuffles along his walk with his eyes shut, and then has no cone at all.
 *   2. His eyes open every few seconds; then his cone is there (and drawn when Squatch is near).
 *   3. Squatch standing in his cone while his eyes are open: the one capture rule starts (the alarm, him as its witness,
 *      the lockup card would name the tourist).
 *   4. Squatch standing in the same place while his eyes are shut: nothing happens.
 *   5. The night robots stay asleep (decision 125 A).
 *   SSQ_PORT_OFFSET=1700 node tests/sleepwalker.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { SLEEPWALKER } = await import(pathToFileURL(join(root, "src", "modules", "sleepwalker.js")).href);
const g = await startGame({ port: 9795, name: "sleepwalker" });
const { page, errors } = await g.open("?beat=evening:142", { width: 375, height: 812 });
await new Promise((q) => setTimeout(q, 900));
const r = await page.evaluate((SW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening"),
    out = { shutCones: 0, shutFrames: 0, openCones: 0, openFrames: 0, xs: [] };
  for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length); i++) (n.cur && n.cur.b && ((n.bt = 1), ss.opTap()), ss.tick(0.05));
  out.step = n.ch1Evening.step;
  // Squatch tucked away by the door, out of every cone (hidden pose off: standing far left, above his walk)
  const park = () => ((n.sq.x = 70), (n.sq.y = 330), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  park();
  const awake = () => {
    const p = n.ch1Evening.sleeper;
    return !!p && p.t % (SW.shut + SW.open) >= SW.shut;
  };
  for (let i = 0; i < 200; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    const p = n.ch1Evening.sleeper,
      has = ((B.debug().drew || {}).cones || []).some((c) => c.id === SW.id);
    if (!p) continue;
    out.xs.push(Math.round(p.x));
    awake() ? (out.openFrames++, has && out.openCones++) : (out.shutFrames++, has && out.shutCones++);
  }
  out.moved = Math.max(...out.xs) - Math.min(...out.xs);
  // 2. near him while his eyes are open, the cone is drawn
  const p = n.ch1Evening.sleeper;
  const inFront = () => ((n.sq.x = p.x + p.f * 70), (n.sq.y = SW.y - 10), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  // 4. eyes shut: wait until they are, then stand in front of him for a whole shut stretch
  for (let i = 0; i < 200 && awake(); i++) (park(), ss.tick(0.05));
  let alarmShut = false;
  for (let i = 0; i < 40 && !awake(); i++) (inFront(), ss.tick(0.05), (alarmShut = alarmShut || !!n.ch1Evening.alarm));
  out.alarmShut = alarmShut;
  // 3. eyes open: stand in front of him
  for (let i = 0; i < 200 && !awake(); i++) (park(), ss.tick(0.05));
  let drawnNear = false;
  for (let i = 0; i < 40 && !n.ch1Evening.alarm; i++) {
    inFront();
    ss.tick(0.05);
    ss.drawFrame();
    drawnNear = drawnNear || ((B.debug().drew || {}).cones || []).some((c) => c.id === SW.id);
  }
  out.drawnNear = drawnNear;
  const a = n.ch1Evening.alarm;
  out.alarm = a ? { by: a.w && a.w.id, who: a.who || a.whoId || "" } : null;
  out.awakeRobots = !!n.ch1Evening.awake;
  out.sleeperDrawn = !!(B.debug().drew || {}).sleeper;
  return out;
}, SLEEPWALKER);
g.check("the night bay's walk to the bin is up", r.step === "bin", r);
g.check("1. he shuffles along his walk", r.moved > 40, { moved: r.moved });
g.check("1. with his eyes shut he has no cone", r.shutFrames > 20 && r.shutCones === 0, r);
g.check("2. his eyes open every few seconds", r.openFrames > 5, r);
g.check("4. standing in front of him while his eyes are shut: nothing happens", !r.alarmShut, r);
g.check("2. near him with his eyes open, his cone is drawn", r.drawnNear, r);
g.check("3. in his cone with his eyes open: the alarm starts, him its witness", !!r.alarm && r.alarm.by === SLEEPWALKER.id, r.alarm);
g.check("5. the night robots stay asleep", !r.awakeRobots, r);
g.check("he is drawn", r.sleeperDrawn, r);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("sleepwalker");
