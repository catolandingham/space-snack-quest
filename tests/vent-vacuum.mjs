/**
 * The little robot vacuum cleans the fur off a vent (Brian, 2026-12-05: "when fur goes on vent, maybe we should have it
 * cleaned up? Either robot or something else??"; he picked "Robot vacuum after the alarm"; src/modules/vent-vacuum.js).
 * Checked in the three places a vent takes fur (the party hall P2, the Day 2 bay's floor vent, night one's bay), with the
 * game stepped frame by frame the way a kid's walk does:
 *   - nothing happens during the alarm: the tufts stay stuck on the grate, no vacuum (also not while he hides);
 *   - once the alarm is over the vacuum rolls in from the nearest edge, the tufts count goes to 0 by its end, it leaves;
 *   - it is the camera feeds' vacuum (the same drawing), it asks for nothing (no goal, no spot, no words);
 *   - if he stands on the grate when it would come, it waits; if he steps back on, it stops and leaves;
 *   - ↺ mid-clean leaves nothing: no vacuum, no tufts;
 *   - the clean takes about 3 seconds from rolling in to gone.
 *   SSQ_PORT_OFFSET=6000 node tests/vent-vacuum.mjs
 */
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";

const { BAY_VENT } = await import(join(root, "src", "modules", "evening-place.js"));
const { HALL } = await import(join(root, "src", "modules", "party-hall.js"));
const { VAC, suckTime, drawVentTufts } = await import(join(root, "src", "modules", "vent-vacuum.js"));
const { ventTufts } = await import(join(root, "src", "modules", "party-vent.js"));
const g = await startGame({ port: 9871, name: "vent vacuum" });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };

g.check("the clean is about 3 seconds from rolling in to gone (1 tuft to 8)", [1, 4, 8].every((n) => { const t = VAC.rollIn + suckTime(n) + VAC.bump + VAC.rollOut; return t >= 1.9 && t <= 3.2; }), [1, 4, 8].map((n) => VAC.rollIn + suckTime(n) + VAC.bump + VAC.rollOut));

// Draw order (Brian, 2026-12-05, "Tufts go into it"): a tuft being sucked is drawn BEFORE (under) the vacuum; the rest after.
{
  const order = [],
    ctx = new Proxy({}, { get: (_, k) => (k === "canvas" ? {} : () => (order.push("vacuum"), undefined)), set: () => true });
  drawVentTufts(ctx, [{ x: 1, y: 1, s: 20, rot: 0, stuck: true }, { x: 2, y: 2, s: 9, rot: 0, stuck: true, sucking: true }, { x: 3, y: 3, s: 20, rot: 0 }, { x: 4, y: 4, s: 20, rot: 0, stuck: true }], { x: 200, y: 500, face: 1, bump: 0, k: 0.8 }, (c, x) => order.push(x === 2 ? "sucked" : "other"));
  const v0 = order.indexOf("vacuum"), v1 = order.lastIndexOf("vacuum");
  g.check("every tuft stuck on the grate, the one being sucked included, is drawn before (under) the vacuum; only a tuft in the air is drawn after it", order.slice(0, v0).includes("sucked") && v0 === 3 && order.slice(v1 + 1).join() === "other", order.slice(0, 4).concat(order.slice(-3)));
  // and the vent hands out the sucked ones flagged, sliding to the vacuum's front intake and shrinking to nothing there
  const P = { vent: { tufts: [], stuck: [{ vx: 100, vy: 400, x: 100, y: 400, rot: 0, sk: 0.5, ex: 126, ey: 405 }, { vx: 100, vy: 400, x: 90, y: 400, rot: 0, sk: 1, ex: 126, ey: 405 }, { vx: 100, vy: 400, x: 110, y: 400, rot: 0 }] } };
  const t = ventTufts(P, { x: 100, y: 400 });
  g.check("a tuft goes toward the front intake as it shrinks (half way: half size, half way there; done: gone)", t.length === 2 && t.filter((q) => q.sucking).length === 1 && Math.abs(t.find((q) => q.sucking).x - 113) < 0.01 && t.find((q) => q.sucking).s < t.find((q) => !q.sucking).s, t);
  const front = VAC.intakeIn;
  g.check("the intake is at the vacuum's front edge, inside its body (about 26 px of its 30 px half length)", front > 20 && front < 30, front);
}

// Common helpers, run in the page. Each scene gives: now() { tufts, vacuum, alarm }, state() { vent, alarm }.
const HELP = `
  window.__vv = {
    f: () => (window.__ss.tick(1 / 30), window.__ss.drawFrame()),
    run(sec, until) { for (let i = 0; i < sec * 30 && !(until && until()); i++) window.__vv.f(); },
  };`;

async function scene(link, size = PHONE) {
  const o = await g.open(link, size);
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await o.page.evaluate(HELP);
  return o;
}

/**
 * Runs the same story in one scene. `api` is a function string returning { vent, alarm, vac, tufts, free } in the page.
 * Steps: stand on the vent until the alarm rings; check the fur stays and no vacuum while it rings; end the alarm (by
 * `endAlarm`), step away; watch the vacuum come, clean and leave.
 */
async function story(name, page, api, putOn, endAlarm, away, during = 90) {
  const o = await page.evaluate(
    ({ api, putOn, endAlarm, away, during }) => {
      const A = new Function("return (" + api + ")")();
      const out = { during: { vac: false, stuckMin: 99 }, after: {}, frames: 0 };
      new Function(putOn)();
      // 1. stand on the grate until the alarm rings (the tufts land first)
      window.__vv.run(8, () => A().alarm);
      out.rang = !!A().alarm;
      out.stuckAtAlarm = A().vent.stuck.length;
      // 2. the alarm is on: for the first seconds the fur stays and no vacuum comes (the hiding below checks the rest)
      for (let i = 0; i < during && A().alarm; i++) {
        window.__vv.f();
        A().vac && (out.during.vac = true);
        out.during.stuckMin = Math.min(out.during.stuckMin, A().vent.stuck.length);
      }
      // 3. the alarm is over; he steps away
      new Function(endAlarm)();
      out.alarmOver = !A().alarm;
      out.during.vac = out.during.vac || window.__hideVac === true;
      new Function(away)();
      const first = A();
      out.before = { tufts: first.tufts.length };
      // 4. the vacuum: appears (not before the hold), its path, the tufts shrinking, and it is gone
      const seen = { vacFrames: 0, minX: 1e9, maxX: -1e9, firstX: null, appearAt: null, goneAt: null, tuftCounts: [], bump: false, sizes: [] };
      for (let i = 0; i < 30 * 12; i++) {
        window.__vv.f();
        const a = A();
        if (a.vac) {
          seen.appearAt == null && (seen.appearAt = i / 30);
          seen.vacFrames++;
          seen.firstX == null && (seen.firstX = a.vac.x);
          seen.minX = Math.min(seen.minX, a.vac.x);
          seen.maxX = Math.max(seen.maxX, a.vac.x);
          a.vac.bump > 0 && (seen.bump = true);
          seen.face0 == null && (seen.face0 = a.vac.face);
          seen.faceN = a.vac.face;
          seen.tuftCounts.push(a.tufts.length);
          a.tufts.forEach((t) => seen.sizes.push(Math.round(t.s)));
        } else if (seen.appearAt != null) {
          seen.goneAt = i / 30;
          break;
        }
      }
      out.seen = seen;
      out.after = { tufts: A().tufts.length, stuck: A().vent.stuck.length, vac: !!A().vac };
      return out;
    },
    { api, putOn, endAlarm, away, during },
  );
  return o;
}

function verdict(name, o, at) {
  const s = o.seen;
  g.check(name + ": standing on the vent the alarm rang and the fur was stuck on the grate", o.rang && o.stuckAtAlarm >= 1, { rang: o.rang, stuck: o.stuckAtAlarm });
  g.check(name + ": nothing happens during the alarm (the fur stays, no vacuum)", !o.during.vac && o.during.stuckMin >= 1, o.during);
  g.check(name + ": once the alarm is over the vacuum rolls in from the nearest edge (off the left, the vent is on the left)", o.alarmOver && s.appearAt != null && s.firstX < 0, { alarmOver: o.alarmOver, appearAt: s.appearAt, firstX: s.firstX });
  g.check(name + ": it waits a moment after the alarm so the fur is seen first (1 s)", s.appearAt != null && s.appearAt >= VAC.hold - 0.1, s.appearAt);
  g.check(name + ": it reaches the vent, bumps once and goes back off the edge it came from", s.maxX >= at.x - VAC.intakeIn - VAC.gap - 12 && s.maxX <= at.x - VAC.intakeIn - VAC.gap + 12 && s.bump && s.face0 === 1 && s.faceN === -1 && s.goneAt != null, { maxX: s.maxX, at: at.x, bump: s.bump, face0: s.face0, faceN: s.faceN });
  g.check(name + ": the tufts shrink away one by one and the drawn count goes to 0", o.before.tufts >= 1 && Math.min(...s.tuftCounts) === 0 && s.tuftCounts[s.tuftCounts.length - 1] === 0 && o.after.tufts === 0 && o.after.stuck === 0, { before: o.before.tufts, counts: s.tuftCounts.filter((_, i) => i % 6 === 0) });
  g.check(name + ": a tuft is drawn smaller as it goes in (it shrinks, it does not just vanish)", s.sizes.some((z) => z > 0 && z < 22), [...new Set(s.sizes)]);
  const dur = s.vacFrames / 30;
  g.check(name + ": the vacuum is on screen about 3 seconds (2 to 3.5)", dur >= 2 && dur <= 3.5, dur);
  g.check(name + ": nothing is left when it is gone (no vacuum, no tufts)", !o.after.vac && o.after.tufts === 0 && o.after.stuck === 0, o.after);
}

// ---------- 1: the Day 2 bay's floor vent ----------
{
  const { page, ctx, errors } = await scene("?beat=bay:sneak");
  await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    window.__sc = { bay: () => n.ch1Bay || {}, drew: () => (window.SSQ.beat("ch1-bay").debug().drew || {}) };
    for (let i = 0; i < 3000 && !(n.ctrl && !n.cur); i++) {
      n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
      ss.drawFrame();
    }
  });
  const V = BAY_VENT.floor;
  const api = `() => { const b = window.__sc.bay(), d = window.__sc.drew(); return { vent: b.vent || { stuck: [], tufts: [] }, alarm: !!b.alarm, vac: (b.vent && b.vent.vac) ? { x: b.vent.vac.x, face: b.vent.vac.face, bump: b.vent.vac.bump || 0 } : null, tufts: d.tufts || [] }; }`;
  const o = await story(
    "bay",
    page,
    api,
    `const n = window.__ss.op; n.sq.x = ${V.x + 20}; n.sq.y = ${V.y};`,
    // hide in the plant (HIDE · plant) and wait until "They lost you." ends the alarm: the real way it ends
    `const n = window.__ss.op, ss = window.__ss; n.sq.x = 294; n.sq.y = 384; ss.tick(0.05); const o = ss.offerNow(); o && o.f(); window.__hideVac = false; window.__vv.run(60, () => (window.__hideVac = window.__hideVac || !!window.__sc.bay().vent.vac, !window.__sc.bay().alarm));`,
    `window.__vv.run(0.1);`,
    15,
  );
  verdict("bay", o, V);
  // never a target: no spot or prompt for it
  const offer = await page.evaluate(() => window.SSQ.beat("ch1-bay").spots().map((q) => q.id + ":" + (q.verb || "")));
  g.check("bay: the vacuum is not a target (no goal spot or prompt mentions it)", !offer.some((q) => /vac|robot-vac/i.test(q)), offer);
  g.check("bay: no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2: the same, with him standing on the grate when the alarm ends (it waits), then ↺ mid-clean ----------
{
  const { page, ctx, errors } = await scene("?beat=bay:sneak");
  await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    window.__sc = { bay: () => n.ch1Bay || {}, drew: () => (window.SSQ.beat("ch1-bay").debug().drew || {}) };
    for (let i = 0; i < 3000 && !(n.ctrl && !n.cur); i++) {
      n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
      ss.drawFrame();
    }
  });
  const V = BAY_VENT.floor;
  const r = await page.evaluate(
    ({ V }) => {
      const n = window.__ss.op,
        ss = window.__ss,
        B = () => window.__sc.bay(),
        out = {};
      n.sq.x = V.x + 20;
      n.sq.y = V.y;
      window.__vv.run(8, () => B().alarm);
      // the alarm ends while he still stands on the grate (a test hook: the alarm object is the beat's own state)
      B().alarm = null;
      window.__vv.run(1.2);
      out.waitedOnGrate = !(B().vent && B().vent.vac) && B().vent.stuck.length > 0;
      // he steps back on while it is working: first let him off so it starts
      n.sq.x = 420;
      n.sq.y = 420;
      window.__vv.run(4, () => B().vent.vac && B().vent.vac.ph === "suck");
      out.started = !!(B().vent.vac && B().vent.vac.ph === "suck");
      // ↺ in the middle of the clean
      ss.sectionReset();
      window.__vv.run(0.3);
      const v = B().vent || {};
      out.afterReset = { vac: !!v.vac, stuck: (v.stuck || []).length, air: (v.tufts || []).length, drawn: (window.__sc.drew().tufts || []).length, vacDrawn: !!window.__sc.drew().vacuum };
      return out;
    },
    { V },
  );
  g.check("bay: with him standing on the grate when the alarm ends, the vacuum waits (the fur stays)", r.waitedOnGrate, r);
  g.check("bay: it starts once he steps off the grate", r.started, r);
  g.check("bay: ↺ in the middle of the clean leaves no vacuum and no tufts", !r.afterReset.vac && r.afterReset.stuck === 0 && r.afterReset.air === 0 && r.afterReset.drawn === 0 && !r.afterReset.vacDrawn, r.afterReset);
  g.check("bay: no page errors (wait, then ↺ mid-clean)", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 3: he steps back on the grate while it works: it stops and rolls away ----------
{
  const { page, ctx, errors } = await scene("?beat=bay:sneak");
  await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    window.__sc = { bay: () => n.ch1Bay || {}, drew: () => (window.SSQ.beat("ch1-bay").debug().drew || {}) };
    for (let i = 0; i < 3000 && !(n.ctrl && !n.cur); i++) {
      n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
      ss.drawFrame();
    }
  });
  const V = BAY_VENT.floor;
  const r = await page.evaluate(
    ({ V }) => {
      const n = window.__ss.op,
        B = () => window.__sc.bay(),
        out = {};
      n.sq.x = V.x + 20;
      n.sq.y = V.y;
      window.__vv.run(8, () => B().alarm);
      B().alarm = null;
      n.sq.x = 420;
      n.sq.y = 420;
      window.__vv.run(6, () => B().vent.vac);
      window.__vv.run(0.1);
      out.started = !!B().vent.vac;
      // he is not blocked: he walks through where it is
      n.sq.x = V.x + 20;
      n.sq.y = V.y;
      window.__vv.f();
      out.phase = B().vent.vac && B().vent.vac.ph;
      out.blocked = n.sq.x !== V.x + 20;
      window.__vv.run(2, () => !B().vent.vac);
      out.gone = !B().vent.vac;
      return out;
    },
    { V },
  );
  g.check("bay: stepping back on the grate while it works makes it roll away (it never blocks him: his feet are where he put them)", r.started && r.phase === "out" && !r.blocked && r.gone, r);
  g.check("bay: no page errors (step back on)", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 4: the party hall (P2) ----------
{
  const { page, ctx, errors } = await scene("?beat=party:P2");
  await sleep(600);
  const api = `() => { const p = window.__ss.op.ch1PartyNow || {}, d = window.SSQ.beat("ch1-party").now() || {}; return { vent: p.vent || { stuck: [], tufts: [] }, alarm: !!p.alarm, vac: (p.vent && p.vent.vac) ? { x: p.vent.vac.x, face: p.vent.vac.face, bump: p.vent.vac.bump || 0 } : null, tufts: d.tufts || [] }; }`;
  const o = await story(
    "hall",
    page,
    api,
    `const n = window.__ss.op; n.sq.x = ${HALL.vent.x + 40}; n.sq.y = ${HALL.vent.y + 20};`,
    // the alarm ends (the hall's alarm object is the scene's own state; hiding in the plant is tested in party-scenes.mjs)
    `window.__ss.op.ch1PartyNow.alarm = null;`,
    `const n = window.__ss.op; n.sq.x = 700; n.sq.y = 520; window.__vv.run(0.1);`,
  );
  verdict("hall", o, HALL.vent);
  g.check("hall: no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 5: night one's bay (the evening); its drawn tufts are read from the vent's own state ----------
{
  const { page, ctx, errors } = await scene("?beat=evening:37");
  await sleep(600);
  await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    window.__jump = (b) => ((n.q = []), (n.cur = null), ss.ch1JumpBeat(b), ss.tick(0.05));
    window.__jump(142);
    window.__vv.run(0.3);
  });
  const V = BAY_VENT.floor;
  const api = `() => { const s = window.__ss.op.ch1Evening || {}, v = s.vent || { stuck: [], tufts: [] }; return { vent: v, alarm: !!s.alarm, vac: v.vac ? { x: v.vac.x, face: v.vac.face, bump: v.vac.bump || 0 } : null, tufts: [...v.stuck.map((q) => ({ s: 24 * (1 - (q.sk || 0)) })), ...v.tufts.filter((q) => q.k >= 0).map(() => ({ s: 24 }))].filter((q) => q.s > 0.5) }; }`;
  const o = await story(
    "night one",
    page,
    api,
    `const n = window.__ss.op; n.sq.x = ${V.x}; n.sq.y = ${V.y + 5};`,
    `window.__ss.op.ch1Evening.alarm = null;`,
    `const n = window.__ss.op; n.sq.x = 265; n.sq.y = 540; window.__vv.run(0.1);`,
  );
  verdict("night one", o, V);
  g.check("night one: no page errors", errors.length === 0, errors);
  await ctx.close();
}
await g.finish("vent vacuum");
