/**
 * The floor vent in the other loading bays takes fur (Brian, 2026-12-04, after the Day 2 bay: "can / should we audit for
 * similar ones?"; the decided rule, docs/DECISIONS.md "Vents behave the same everywhere"; Brian 2026-11-23: "if squatch
 * gets too close at any time, it sucks in fur and sets off alarm"; docs/audits/same-rule-everywhere.md failures 3 and 4).
 * The one rule is party-vent.js; each bay runs it in the step where Squatch walks free AND has a place to hide:
 *   - pickup day, the sneak step (?beat=pickup:sneak: the mailbox or a ball to hide in);
 *   - the escape night, the sneak step (?beat=escape:sneak: the ball).
 * Read from the game's own state and what the frame drew (the tufts' drawn spots, nearer the grille each frame), not strings.
 *   SSQ_PORT_OFFSET=6000 node tests/vents-bays.mjs
 */
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { startGame, root } from "./game-page.mjs";

const { BAY_VENT } = await import(join(root, "src", "modules", "evening-place.js"));
const g = await startGame({ port: 9867, name: "vents bays" });
const { ES_BAY } = await import(join(root, "src", "modules", "escape-place.js"));
const V = BAY_VENT.floor;

const BEATS = [
  { name: "pickup day", link: "?beat=pickup:sneak", id: "ch1-pickup", field: "ch1Pickup", sneak: "sneak" },
  { name: "escape night", link: "?beat=escape:sneak", id: "ch1-escape", field: "ch1Escape", sneak: "sneak" },
];

async function openAt(b) {
  const o = await g.open(b.link, { width: 1100, height: 800 });
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await o.page.evaluate(
    ({ id, field }) => {
      const ss = window.__ss,
        n = ss.op;
      window.__sc = {
        frame: () => (ss.tick(1 / 30), ss.drawFrame()),
        st: () => n[field] || {},
        drew: () => (window.SSQ.beat(id) ? window.SSQ.beat(id).debug().drew || {} : {}),
      };
      for (let i = 0; i < 3000 && !(n.ctrl && !n.cur && !n.q.length); i++) {
        n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
        ss.tick(0.05);
        ss.drawFrame();
      }
    },
    b,
  );
  // the escape's walk begins at home: bring him into the bay as the walk does (the night robot on its rounds)
  b.field === "ch1Escape" &&
    (await o.page.evaluate((P) => {
      const n = window.__ss.op,
        E = window.SSQ.engine();
      E.enterRoom("hangar", n.scene);
      E.set("ch1Night", true);
      n.ch1Escape.robot = { x: P.x0, y: P.y, f: 1, phase: "patrol", t: 0, seenT: 0, near: 0, route: [] };
      for (let i = 0; i < 3; i++) (window.__ss.tick(1 / 30), window.__ss.drawFrame());
    }, ES_BAY.patrol));
  return o;
}
// Stand him with his feet on the grille; no robot can see him (pickup: the cleaning robot is dropped; escape: the night robot
// is sent to its far end), so only the vent can raise anything. Then step frames and record what the game and the frame show.
const standOn = (page, b, at, frames = 240, pose = "stand") =>
  page.evaluate(
    ({ b, at, frames, pose }) => {
      const ss = window.__ss,
        n = ss.op,
        st = n[b.field];
      if (b.field === "ch1Pickup") st.bots = [];
      else Object.assign(st.robot, { x: 900, f: -1 });
      n.sq.x = at.x;
      n.sq.y = at.y;
      if (pose === "ball") ((st.pose = "ball"), n.sqPose !== undefined && (n.sqPose = "ball"));
      const r = { step: st.step, tufts: [], guard: false, guardAfter: -1, robot: "", mid: [] };
      for (let i = 0; i < frames; i++) {
        window.__sc.frame();
        const d = window.__sc.drew(),
          s = window.__sc.st();
        d.tufts && d.tufts.length && r.tufts.push(d.tufts.map((t) => Math.hypot(t.x - at.x, t.y - at.y)));
        if (s.guard && !r.guard) ((r.guard = true), (r.guardAfter = i), (r.robot = (s.robot && s.robot.phase) || ""));
      }
      r.sq = { x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
      return r;
    },
    { b, at, frames, pose },
  );

for (const b of BEATS) {
  // ---------- 1: onto the vent: the tuft, then the alarm ----------
  {
    const { page, ctx, errors } = await openAt(b);
    const step = await page.evaluate(() => window.__sc.st().step);
    g.check(b.name + ": the sneak step is where he stands free", step === b.sneak, step);
    const out = await standOn(page, b, V);
    g.check(b.name + ": walked onto the floor vent, a tuft of fur is DRAWN", out.tufts.length > 0, out);
    // (main, Brian 2026-12-04: the tuft lifts off him first, a short rise away from the vent, then flies slowly to the
    // grate and stays stuck on its outside; stuck tufts are drawn first, so the first drawn tuft ends on the grate)
    const first = out.tufts.map((t) => t[0]),
      near = Math.min(...first);
    g.check(b.name + ": the tuft lifts off him, flies to the grate and lands on it (the first drawn tuft ends within 20 px of the grate)", first.length >= 3 && near < 20 && first[0] - near > 5, { start: first[0], nearest: near, frames: first.length });
    g.check(b.name + ": staying too close, the fur goes in and security comes (the one capture rule); nothing else could have raised it", out.guard && out.guardAfter > 30, { guard: out.guard, after: out.guardAfter, robot: out.robot });
    b.field === "ch1Escape" && g.check(b.name + ": the night robot goes to pull the alarm, as when it sees him", out.robot === "pull", out.robot);
    g.check(b.name + ": no page errors", errors.length === 0, errors);
    await ctx.close();
  }
  // ---------- 2: caught: the LOCKUP card (the existing cause line) ----------
  {
    const { page, ctx } = await openAt(b);
    const card = await page.evaluate(
      ({ b, V }) => {
        const n = window.__ss.op,
          st = n[b.field];
        if (b.field === "ch1Pickup") st.bots = [];
        else Object.assign(st.robot, { x: 900, f: -1 });
        n.sq.x = V.x;
        n.sq.y = V.y;
        for (let i = 0; i < 2400; i++) {
          window.__sc.frame();
          if (n.cur && n.cur.k === "card") return JSON.stringify(n.cur, (k, v) => (typeof v === "function" ? undefined : v));
        }
        return null;
      },
      { b, V },
    );
    g.check(b.name + ": standing on the vent until security finds him ends on the LOCKUP card", !!card && /LOCKUP/.test(card), card);
    g.check(b.name + ': the card after a vent capture reads "A guard saw him." (the approved who-guard id, like the Day 2 bay), not a robot', !!card && /A guard saw him\./.test(card) && !/robot/i.test(card), card);
    await ctx.close();
  }
  // ---------- 3: rolled up (the way to hide): nothing ----------
  {
    const { page, ctx } = await openAt(b);
    await page.evaluate((b) => {
      const n = window.__ss.op;
      n[b.field].pose = "ball";
      n.sqPose = "ball";
    }, b);
    const out = await standOn(page, b, V, 200, "ball");
    g.check(b.name + ": rolled up on the vent, it takes nothing: no tuft, no alarm", out.tufts.length === 0 && !out.guard, out);
    await ctx.close();
  }
  // ---------- 4: another step in the same room: it takes fur there too (Brian, 2026-12-07, "Always, with 3 pauses") ----------
  {
    const { page, ctx } = await openAt(b);
    await page.evaluate((b) => (window.__ss.op[b.field].step = b.field === "ch1Pickup" ? "tovent" : "ball"), b);
    const out = await standOn(page, b, V, 200);
    // (pickup's tovent still has the mailbox and the ball, so a guard comes; the escape's ball step has none: the FUR alarm only rings)
    g.check(b.name + ": in the next step (no longer only the sneak) standing on the vent takes fur: the tuft is drawn", out.tufts.length > 0, out);
    g.check(b.name + ": and " + (b.field === "ch1Pickup" ? "security comes (a place to hide)" : "the FUR alarm rings with no guard (nothing to hide in)"), b.field === "ch1Pickup" ? out.guard : !out.guard, out);
    await ctx.close();
  }
  // ---------- 5: the step restart clears it ----------
  {
    const { page, ctx } = await openAt(b);
    const res = await page.evaluate(
      ({ b, V }) => {
        const n = window.__ss.op,
          st = n[b.field];
        b.field === "ch1Pickup" ? (st.bots = []) : Object.assign(st.robot, { x: 900, f: -1 });
        n.sq.x = V.x;
        n.sq.y = V.y;
        for (let i = 0; i < 20; i++) window.__sc.frame();
        const before = ((window.__sc.st().furVent || {}).vent || {}).tufts || [];
        window.__ss.sectionReset();
        for (let i = 0; i < 5; i++) window.__sc.frame();
        const s = window.__sc.st();
        return { before: before.length, after: (((s.furVent || {}).vent || {}).tufts || []).length, guard: !!s.guard, step: s.step };
      },
      { b, V },
    );
    g.check(b.name + ": ↺ clears the tufts and the alarm (the beat's own state)", res.before > 0 && res.after === 0 && !res.guard, res);
    await ctx.close();
  }
}
// the night bay's rule is the shared one: no second copy of it in evening.js
const ev = readFileSync(join(root, "src", "modules", "evening.js"), "utf8");
g.check("the night bay and hall use party-vent.js's rule (no inline copy of the distance or the tuft push in evening.js)", /tickVent\(s, dt/.test(ev) && !/VENT\.near|VENT\.stay|VENT\.drift/.test(ev));
await g.finish("vents bays");
