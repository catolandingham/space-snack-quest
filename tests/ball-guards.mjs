/**
 * Only guards see through the ball, and a pop-up teaches it the first time (Brian 2026-12-04: "I think it's already
 * that only guards see it...that's why mop can explain it with \"big hairball\" etc."; the pop-up: "This is when we teach
 * him that hiding in a ball doesn't work with guards - shoud just be a popup..."; 2026-12-08 he picked "Pop-up with the
 * line", "Guards can spot a ball up close.").
 *   - a guest's cone on the ball within 70 px for 3 s does not find him (the lunch); the escape night's robot neither
 *   - an alarm guard's beam on the ball within 70 px for 2 s does: the pop-up shows once, with the line, a white ring,
 *     the "!" over the guard, and waits for NEXT (nothing moves behind it); after NEXT the guard catches him (LOCKUP)
 *   - the second time a guard spots the ball there is no pop-up: the catch comes straight on
 *   - the bay's guard (bay-watch.js guardTick) keeps the same up-close rule
 *   node tests/ball-guards.mjs
 * SSQ_SHOTS=<folder> saves a still of the pop-up at 390x844 (deviceScaleFactor 2).
 */
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const g = await startGame({ port: 9461, name: "ball-guards" });
const LINE = "Guards can spot a ball up close.";
const EV = await import(join(root, "src", "modules", "evening-lines.js"));
const line = EV.EVENING_LINES.find((l) => l.id === "teach-ball-guard");
g.check("the pop-up's line is in evening-lines.js, word for word, approved, quoting Brian", !!line && line.text === LINE && line.status === "approved" && /Good, but let's maybe do a visual\?/.test(line.source), line);

// ---------- the bay's guard, as a module (bay-watch.js) ----------
{
  const BW = await import(join(root, "src", "modules", "bay-watch.js"));
  const sq = { x: 500, y: 450 },
    k = 1,
    run = (ball, hidden) => {
      const gd = BW.newGuard(sq);
      Object.assign(gd, { x: sq.x - 50, y: sq.y, a: 0, f: 1, phase: "search", route: [], look: -99 });
      const out = [];
      for (let i = 0; i < 60; i++) {
        // (held where he stands, looking at the ball: the up-close rule, not his walk, is what this checks)
        Object.assign(gd, { x: sq.x - 50, y: sq.y, a: 0, route: [] });
        gd.phase === "chase" || (gd.phase = "search");
        out.push(BW.guardTick(gd, sq, k, hidden, 0.05, ball));
      }
      return { at: out.indexOf("ball"), res: out, g: gd };
    };
  const balled = run(true, true),
    hidden = run(false, true);
  g.check("the bay's guard: his beam on the ball 50 px off spots it at 2 s (not before), says \"!\" and goes for him", balled.at >= 38 && balled.at <= 41 && balled.g.phase === "chase" && balled.g.mark === "!", { at: balled.at, phase: balled.g.phase, mark: balled.g.mark });
  g.check("the bay's guard: in a hiding place (not the ball) he never sees him", hidden.at < 0 && hidden.g.phase !== "chase", { phase: hidden.g.phase });
}

const { page, errors } = await g.open("?ch=1", { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));

// Sets up the lunch with an alarm on and the guards in the hall, Squatch rolled up out of every look.
const setup = () =>
  page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      beat = window.SSQ.beat("ch1-lunch"),
      lu = beat.place,
      st = () => n.ch1Lunch,
      tick = (s) => {
        for (let i = 0; i < Math.round(s / 0.05); i++) ss.tick(0.05);
      };
    window.__bg = { ss, n, beat, lu, st, tick };
    n.q = [];
    n.cur = null;
    ss.ch1JumpBeat(25);
    n.ch1Rolled = true;
    tick(0.2);
    // standing in the teal guest's look: seen, the alarm
    const teal = lu.WATCHERS.find((w) => w.id === "teal");
    for (let t = 0; t < 20; t += 0.01) {
      const p = lu.watcherNow(teal, t);
      if (p.phase === "look" && p.k < 0.01) {
        st().t = t + 0.05;
        break;
      }
    }
    n.sq.x = Math.round(teal.x + Math.cos(teal.look) * 60);
    n.sq.y = Math.round(teal.y + Math.sin(teal.look) * 60);
    for (let i = 0; i < 400 && !(st().alarm && st().alarm.guards.some((q) => q.room === "hall")); i++) {
      n.cur && n.cur.k !== "jail" && ((n.bt = 1), (n.cur = null));
      ss.tick(0.05);
    }
    n.cur && n.cur.id !== "jail" && (n.cur = null);
    // out of everyone's look, in the open, then rolled up
    n.sq.x = 480;
    n.sq.y = 560;
    n.ctrl = true;
    beat.spots().find((q) => q.id === "lu-ball").f();
    st().alarm.spotted = false;
    return { alarm: !!st().alarm, guards: st().alarm.guards.filter((q) => q.room === "hall").length, pose: st().pose };
  });
// One guard stands 50 px left of the ball, his flashlight on it, each frame (the other guard far away): `s` seconds.
const guardOnBall = (s) =>
  page.evaluate((s) => {
    const { ss, n, st } = window.__bg,
      out = { cardAt: -1 };
    for (let i = 0; i < Math.round(s / 0.05); i++) {
      const a = st().alarm;
      if (a) {
        a.st = 0;
        const [g0, g1] = a.guards.filter((q) => q.room === "hall");
        Object.assign(g0, { x: n.sq.x - 50, y: n.sq.y + 4, a: Math.atan2(n.sq.y - 30 - (n.sq.y + 4 - 70), 50) });
        g1 && Object.assign(g1, { x: 120, y: 420, a: Math.PI });
      }
      ss.tick(0.05);
      if (out.cardAt < 0 && n.cur && n.cur.teach === "ball-guard") out.cardAt = +((i + 1) * 0.05).toFixed(2);
    }
    const c = n.cur;
    out.cur = c ? { k: c.k, id: c.id || "", teach: c.teach || "", text: c.text || "", ring: c.ring || "" } : null;
    out.jail = !!(c && c.id === "jail");
    out.sees = st().alarm ? st().alarm.guards.some((q) => q.sees) : false;
    out.pose = st().pose;
    return out;
  }, s);

const first = await setup();
g.check("set-up: an alarm is on, two guards in the hall, Squatch rolled up", first.alarm && first.guards >= 1 && first.pose === "ball", first);

// a guest's look on the ball, 50 px off, for 3 s: no alarm guard near, nothing finds him (the guests are not guards)
const guest = await page.evaluate(() => {
  const { ss, n, lu, st, tick } = window.__bg;
  const a = st().alarm;
  // the guards far off, facing away, the whole time
  const teal = lu.WATCHERS.find((w) => w.id === "teal");
  n.sq.x = Math.round(teal.x + Math.cos(teal.look) * 50);
  n.sq.y = Math.round(teal.y + Math.sin(teal.look) * 50);
  for (let t = 0; t < 20; t += 0.01) {
    const p = lu.watcherNow(teal, t);
    if (p.phase === "look" && p.k < 0.01) {
      st().t = t + 0.05;
      break;
    }
  }
  const near = [];
  for (let i = 0; i < 60; i++) {
    a.guards.forEach((q, j) => Object.assign(q, { x: 100 + j * 40, y: 400, a: Math.PI }));
    a.st = 0; // (the guards keep searching: not "They lost you." while this runs)
    ss.tick(0.05);
    near.push(JSON.stringify(st().ballNear || {}));
  }
  return { pose: st().pose, ballNear: st().ballNear, card: !!(n.cur && n.cur.teach), jail: !!(n.cur && n.cur.id === "jail"), sawNear: near.some((x) => x !== "{}") };
});
g.check("a guest's look on the ball 50 px off for 3 s does not find him: no count, no pop-up, no catch", guest.pose === "ball" && !guest.sawNear && !guest.card && !guest.jail, guest);

// back to the open spot, and a guard comes up to the ball
await page.evaluate(() => {
  const { n, st } = window.__bg;
  n.sq.x = 480;
  n.sq.y = 560;
  st().ballNear = {};
});
const spot = await guardOnBall(2.5);
g.check("a guard's beam on the ball 50 px off: at 2 s the pop-up comes up, with the line", spot.cardAt >= 1.95 && spot.cardAt <= 2.2 && spot.cur && spot.cur.k === "card" && spot.cur.id === "focus" && spot.cur.text === LINE, spot);
g.check("the pop-up's ring is white (yellow means only go here and act), and the \"!\" is over the guard", spot.cur && spot.cur.ring === "#ffffff" && spot.sees, spot);

if (process.env.SSQ_SHOTS) {
  const { mkdirSync } = await import("node:fs");
  mkdirSync(process.env.SSQ_SHOTS, { recursive: true });
  await page.evaluate(() => window.__ss.drawFrame());
  await page.screenshot({ path: join(process.env.SSQ_SHOTS, "ball-guard-popup.png") });
}

// the pop-up waits for NEXT: 4 more seconds and it is still up, the guard has not caught him
const held = await page.evaluate(() => {
  const { ss, n, st } = window.__bg;
  const g0 = st().alarm.guards.filter((q) => q.room === "hall")[0],
    at = { x: g0.x, y: g0.y };
  for (let i = 0; i < 80; i++) ss.tick(0.05);
  return { teach: n.cur && n.cur.teach, moved: Math.hypot(g0.x - at.x, g0.y - at.y), jail: !!(n.cur && n.cur.id === "jail"), alarm: !!st().alarm };
});
g.check("the pop-up waits for NEXT: 4 s later it is still up, the guard has not moved, no catch yet", held.teach === "ball-guard" && held.moved < 1 && !held.jail && held.alarm, held);

// NEXT: the usual catch follows (the guard goes for him; the LOCKUP card)
const caught = await page.evaluate(() => {
  const { ss, n } = window.__bg;
  n.bt = 1;
  ss.opTap();
  let jailAt = -1;
  for (let i = 0; i < 200 && jailAt < 0; i++) {
    ss.tick(0.05);
    n.cur && n.cur.id === "jail" && (jailAt = +((i + 1) * 0.05).toFixed(2));
  }
  const a = window.__bg.st().alarm;
  return { jailAt, by: n.cur && n.cur.by, cur: n.cur && [n.cur.k, n.cur.id], phase: a && a.phase, gs: a && a.guards.map((q) => [Math.round(q.x), Math.round(q.y), q.room, q.sees]), sq: [n.sq.x, n.sq.y], pose: window.__bg.st().pose, q: n.q.map((x) => x.k + ":" + (x.id || "")).slice(0, 5), log: n.log.slice(-6) };
});
g.check("after NEXT the guard catches him: the LOCKUP card", caught.jailAt > 0, caught);

// the second time: no pop-up, the catch comes straight on
await setup();
const again = await guardOnBall(2.5);
const caught2 = await page.evaluate(() => {
  const { ss, n } = window.__bg;
  let jailAt = -1,
    teach = false;
  for (let i = 0; i < 200 && jailAt < 0; i++) {
    ss.tick(0.05);
    n.cur && n.cur.teach && (teach = true);
    n.cur && n.cur.id === "jail" && (jailAt = i);
  }
  return { jailAt, teach };
});
g.check("the second time a guard spots the ball: no pop-up, and he is caught", again.cardAt < 0 && !caught2.teach && (again.jail || caught2.jailAt >= 0), { again, caught2 });

g.check("no script errors", errors.length === 0, errors.slice(0, 5));
await g.finish("ball-guards");
