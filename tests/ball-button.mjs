/**
 * Fixer 2 (j) and (f), 2026-11-28 (outside play check 2: the big button said ROLL · ball, or LOOK · calendar, while the
 * yellow outline was on the real next thing). One rule for every beat (bridge.js orderSpots):
 *   (j) Brian "A": "ROLL · ball takes the big button only while a cone is near him; the rest of the time the button
 *       names the yellow thing, or stays plain ACTION until he reaches it."
 *       1. The lunch (walking to the hallway): far from every guest's cone the button is never ROLL · ball; inside a
 *          guest's cone it is.
 *       2. The night bay (?beat=evening:142, every robot asleep): the button is never ROLL · ball anywhere on the floor.
 *       3. Pickup day's sneak (?beat=pickup:sneak): next to a robot's cone ROLL · ball; far from every cone not.
 *   (f) An optional extra never takes the button while the step has a goal: Day 2's lunch step, standing by the
 *       wardrobe, the button is not LOOK · calendar (TAKE · lunch, or plain ACTION); a tap on the calendar still opens it.
 *   SSQ_PORT_OFFSET=4700 node tests/ball-button.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9877, name: "ball-button" });
const phone = { width: 375, height: 812, isMobile: true, hasTouch: true };

// Plays NEXT to control, then for each floor spot: stands there, draws a frame, reads the big button and whether a
// drawn cone is within 120 of his feet.
async function sample(link, setup, taught = false) {
  const { page, errors, ctx } = await g.open(link, phone);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate((setup, taught) => {
    const ss = window.__ss,
      n = ss.op;
    if (setup === "lunch") (window.SSQ.engine().startChapter(), window.SSQ.ch1Continue.begin("lunch"));
    for (let i = 0; i < 400 && !(n.ctrl && !n.cur && !n.q.length); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
    n.ch1Rolled = taught; // (rolling taught once, tests/ball-taught.mjs: until then no optional ball is offered)
    const dist = (c, x, y) => {
      const dx = x - c.ox,
        dy = y - c.oy;
      let t = Math.atan2(dy, dx) - c.a;
      while (t > Math.PI) t -= 2 * Math.PI;
      while (t < -Math.PI) t += 2 * Math.PI;
      return Math.abs(t) <= c.half ? Math.max(0, Math.hypot(dx, dy) - c.len) : Math.min(...[c.a - c.half, c.a + c.half].map((a) => {
        const ex = Math.cos(a), ey = Math.sin(a), k = Math.max(0, Math.min(c.len, dx * ex + dy * ey));
        return Math.hypot(dx - ex * k, dy - ey * k);
      }));
    };
    const out = [];
    for (let x = 140; x <= 820; x += 60)
      for (let y = 340; y <= 600; y += 50) {
        Object.assign(n, { walkTo: null, sqPose: "stand", ctrl: true });
        n.sq.x = x;
        n.sq.y = y;
        ss.tick(0.02);
        ss.drawFrame();
        if (Math.abs(n.sq.x - x) > 2 || Math.abs(n.sq.y - y) > 2) continue; // (inside a thing: pushed out)
        const a = ss.offerNow(),
          label = a && a.spot && a.spot.verb ? a.spot.verb + " · " + a.spot.cap : "ACTION",
          cones = ss.conesDrawn().filter((c) => c.room === n.room),
          near = cones.some((c) => dist(c, x, y) <= 120);
        out.push({ x, y, label, near, cones: cones.length });
      }
    return { out, room: n.room, step: n.ch1Step };
  }, setup, taught);
  await ctx.close();
  return { ...r, errors };
}

{
  const r = await sample("", "lunch", true);
  const far = r.out.filter((s) => !s.near),
    ballFar = far.filter((s) => s.label === "ROLL · ball"),
    ballNear = r.out.filter((s) => s.near && s.label === "ROLL · ball");
  g.check("(j) 1. the lunch: far from every guest's cone the big button is never ROLL · ball", far.length > 0 && ballFar.length === 0, { far: far.length, ballFar: ballFar.slice(0, 4), step: r.step });
  g.check("(j) 1. the lunch: near a guest's cone the big button is ROLL · ball", ballNear.length > 0, { near: r.out.filter((s) => s.near).slice(0, 4) });
  g.check("(j) 1. no page errors", r.errors.length === 0, r.errors);
  // (Brian 2026-11-29, C) the same lunch with rolling not yet taught: not even near a cone
  const u = await sample("", "lunch", false);
  g.check("(j) 1. the lunch, rolling not taught yet: the big button is never ROLL · ball, near a cone or not", u.out.length > 0 && u.out.every((s) => s.label !== "ROLL · ball"), { balls: u.out.filter((s) => s.label === "ROLL · ball").slice(0, 4) });
}
{
  const r = await sample("?beat=evening:142");
  const ball = r.out.filter((s) => s.label === "ROLL · ball");
  g.check("(j) 2. the night bay (every robot asleep): the big button is never ROLL · ball", r.out.length > 0 && ball.length === 0, { ball: ball.slice(0, 4), room: r.room, labels: [...new Set(r.out.map((s) => s.label))] });
}
{
  const r = await sample("?beat=pickup:sneak", "", true);
  const far = r.out.filter((s) => !s.near),
    near = r.out.filter((s) => s.near);
  g.check("(j) 3. pickup's sneak: far from every robot's cone the big button is not ROLL · ball", far.length > 0 && far.every((s) => s.label !== "ROLL · ball"), { far: far.filter((s) => s.label === "ROLL · ball").slice(0, 4), n: far.length });
  g.check("(j) 3. pickup's sneak: near a robot's cone (out of the mailbox's reach) the big button is ROLL · ball", near.some((s) => s.label === "ROLL · ball"), { near: near.slice(0, 6) });
}
{
  const { page, errors, ctx } = await g.open("?beat=day2", phone);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      H = window.SSQ.beat("ch1-home-morning");
    H.jump("lunch");
    for (let i = 0; i < 400 && !(n.ctrl && !n.cur && !n.q.length && n.ch1HomeMorning.step === "lunch"); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
    const labels = [];
    // by the wardrobe (where LOOK · calendar used to take the button; home-morning.mjs's spot, 300 398) and at the bag
    const bag = H.spots().find((s) => s.id === "hm-lunch");
    for (const [at, x, y] of [["wardrobe", 300, 398], ["hm-lunch", bag.x, bag.y]]) {
      n.sq.x = x;
      n.sq.y = y;
      ss.tick(0.02);
      ss.drawFrame();
      const a = ss.offerNow();
      labels.push({ at, label: a && a.spot && a.spot.verb ? a.spot.verb + " · " + a.spot.cap : "ACTION" });
    }
    // a tap on the calendar (on the wardrobe door, 99 to 167 by 196 to 279) still opens it
    n.sq.x = bag.x;
    n.sq.y = bag.y;
    ss.tick(0.02);
    const opened = !!H.tap(133, 237);
    return { labels, opened, step: n.ch1HomeMorning.step };
  });
  g.check("(f) Day 2's lunch step: by the wardrobe the big button is not LOOK · calendar, and at the bag it is TAKE · lunch", r.labels.length === 2 && r.labels.every((l) => l.label !== "LOOK · calendar") && (r.labels.find((l) => l.at === "hm-lunch") || {}).label === "TAKE · lunch", r);
  g.check("(f) a tap on the calendar still opens it", r.opened, r);
  g.check("(f) no page errors", errors.length === 0, errors);
  await ctx.close();
}
await g.finish("ball-button");
