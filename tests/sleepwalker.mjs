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
// Brian 2026-11-29, his pick A: the sleepwalker is a sleepwalker: striped pajamas, a floppy striped nightcap with a pom-pom,
// eyes shut and arms stretched out in front while he sleeps (eyes open when he wakes), drawn 1.2 times the bay's adult, and
// his cone starts at his drawn head. Nothing yellow, nothing like a guard.
{
  const SW = await import(pathToFileURL(join(root, "src", "modules", "sleepwalker.js")).href);
  const { drawSleeper, sleeperCone, sleeperHeight } = SW;
  const rec = () => {
    const log = { scale: [], rotate: [], eyeArcs: 0, fills: [], strokes: [] };
    const st = { fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, globalAlpha: 1 };
    const ctx = new Proxy(st, {
      get: (o, k) => (k in o ? o[k] : k === "scale" ? (...a) => log.scale.push(a) : k === "rotate" ? (a) => log.rotate.push(a) : k === "arc" ? (x, y, r, a0, a1) => r === 2.2 && Math.abs(a0 - 0.15 * Math.PI) < 1e-6 && log.eyeArcs++ : k === "fill" ? () => log.fills.push(String(o.fillStyle).toLowerCase()) : k === "stroke" ? () => log.strokes.push(String(o.strokeStyle).toLowerCase()) : () => {}),
      set: (o, k, v) => ((o[k] = v), true),
    });
    return { ctx, log };
  };
  const ADULT = 66, at = { x: 300, y: SW.SLEEPWALKER.y };
  const asleep = { x: 300, f: 1, t: 0.5 }, awake = { x: 300, f: 1, t: SW.SLEEPWALKER.shut + 0.3 };
  const a = rec(), w = rec();
  drawSleeper(a.ctx, asleep, at, ADULT, 0);
  drawSleeper(w.ctx, awake, at, ADULT, 0);
  g.check("asleep he has closed eyes (two curved lids); awake his eyes are open (round, no lids)", a.log.eyeArcs === 2 && w.log.eyeArcs === 0, { asleep: a.log.eyeArcs, awake: w.log.eyeArcs });
  const out = (r) => r.log.rotate.filter((x) => Math.abs(Math.abs(x) - Math.PI / 2) < 0.06 || Math.abs(Math.abs(x) - 1.56) < 0.06).length;
  g.check("asleep both arms are stretched straight out in front (two quarter-turn arms); awake they hang", out(a) === 2 && out(w) === 0, { asleep: out(a), awake: out(w) });
  const k = a.log.scale.find((x) => x.length === 2 && x[0] > 0.3)[0], drawn = k * 100;
  g.check("he is drawn 1.15 to 1.25 times the bay's adult height", drawn / ADULT >= 1.15 && drawn / ADULT <= 1.25 && Math.abs(sleeperHeight(ADULT) - drawn) < 0.01, { drawn, ratio: drawn / ADULT });
  const cone = sleeperCone(awake, (id, x, y, ang, size) => ({ id, x, y, ox: x, oy: y - 28, a: ang, half: 1, len: 1 }), { half: 1, len: 1 });
  const eyeY = at.y - 0.84 * drawn;
  g.check("his cone starts at his drawn head (its origin is at his drawn eye height, not 28 px up)", !!cone && Math.abs(cone.oy - eyeY) <= 0.03 * drawn && cone.oy < at.y - 0.7 * drawn, { oy: cone && cone.oy, eyeY });
  const colours = [...a.log.fills, ...a.log.strokes];
  g.check("his drawing has no yellow (pajamas and cap are red and white)", !colours.some((c) => /^#(ff|f[a-f]|e[a-f])[0-9a-f]{2}[0-5][0-9a-f]$/.test(c)) && colours.includes(SW.SLEEPWALKER.look.stripe.toLowerCase()), [...new Set(colours)]);
  g.check("he has a striped nightcap and striped pajamas (not a guard's flat cap and plain clothes)", !!SW.SLEEPWALKER.look.nightcap && !!SW.SLEEPWALKER.look.stripe && !SW.SLEEPWALKER.look.cap, SW.SLEEPWALKER.look);
}
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("sleepwalker");
