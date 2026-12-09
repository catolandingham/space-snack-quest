/**
 * The party hall's floor vent on the escape night's trip to the snack bar and on pickup day (Brian, 2026-12-04, "A": a
 * swirl on the hall floor vents so they take fur too; 2026-12-07: "there's no time they shouldn't"; 2026-12-08: "Build
 * it, still first"). The rule is the party's, party-vent.js (the same numbers, the escape's and pickup's own furVent
 * state); the swirl is vent-pull.js's, drawn over the hall's picture the older program draws (bridge.js ventPull, the
 * beat's hallVent). Real frames (the game's tick and draw); what the scene DREW is read, never a string.
 *   The escape night, the walk home from the bar (step gohome, the hall):
 *     1. the vent's swirl is drawn every frame in the hall;
 *     2. standing on the grille with control, a tuft of fur is drawn and the FUR alarm rings (after the tuft has landed);
 *        no guard comes and no LOCKUP (there is nowhere to hide there: DECISIONS "Both floor vents take fur always");
 *     3. rolled up, nothing; while the scene plays itself, nothing.
 *   Pickup day, Mops pushing the crate through the hall (step push):
 *     4. the vent's swirl is drawn in the hall;
 *     5. Squatch is in the crate (hidden, and the player is Mops): the vent takes nothing, the crate pushed right over it;
 *     6. the rule is wired there all the same: with Squatch the one walking and standing on the grille, the tuft and the
 *        FUR alarm (no guard).
 *   And off the escape and pickup day, the older program's hall draws no swirl of these beats (they own nothing then).
 *   SSQ_PORT_OFFSET=2800 node tests/hall-vent-trips.mjs
 */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root } from "./game-page.mjs";

const { HALL } = await import(pathToFileURL(join(root, "src", "modules", "party-hall.js")).href);
const g = await startGame({ port: 9872, name: "hall vent trips" });
const SIZE = { width: 1100, height: 800 };

async function open(link, setup) {
  const o = await g.open(link, SIZE);
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await o.page.evaluate(
    (setup) => {
      const ss = window.__ss,
        n = ss.op;
      for (let i = 0; i < 3000 && !(n.ctrl && !n.cur && !n.q.length); i++) {
        n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
        ss.tick(0.05);
        ss.drawFrame();
      }
      setup && new Function("return (" + setup + ")")()();
      for (let i = 0; i < 4; i++) (ss.tick(1 / 30), ss.drawFrame());
    },
    setup ? setup.toString() : null,
  );
  return o;
}

// Stand him on the hall's grille for `frames` frames: the tufts the beat drew, its fur state, the FUR alarm, any guard or
// LOCKUP, and how many times the hall's swirl was drawn.
const stand = (page, beat, field, mode, frames = 200) =>
  page.evaluate(
    ({ beat, field, mode, frames, at }) => {
      const ss = window.__ss,
        n = ss.op,
        B = window.SSQ.beat(beat),
        st = () => n[field] || {},
        pull0 = (window.SSQ.ventPullDrawn().hall || {}).n || 0;
      const r = { room: n.room, step: st().step, drawn: 0, state: 0, rang: false, rangAfter: -1, guard: false, lockup: false, pulls: 0 };
      for (let i = 0; i < frames; i++) {
        if (mode !== "crate") ((n.sq.x = at.x), (n.sq.y = at.y));
        if (mode === "ball") ((st().pose = "ball"), (n.sqPose = "ball"));
        mode === "scripted" && (n.ctrl = false);
        // (the vacuum on the walk home is far from the vent; keep it parked so only the vent can do anything)
        st().vacuum && Object.assign(st().vacuum, { spin: 0, ready: false });
        ss.tick(1 / 30);
        ss.drawFrame();
        const d = (B.debug() || {}).drew || {};
        r.drawn = Math.max(r.drawn, (d.tufts || []).length);
        const v = st().furVent && st().furVent.vent;
        r.state = Math.max(r.state, v ? v.tufts.length + (v.stuck || []).length : 0);
        if (st().furRangAt != null && !r.rang) ((r.rang = true), (r.rangAfter = i));
        st().guard && (r.guard = true);
        (n.q.some((q) => q.id === "jail") || (n.cur && n.cur.id === "jail")) && (r.lockup = true);
      }
      r.pulls = ((window.SSQ.ventPullDrawn().hall || {}).n || 0) - pull0;
      return r;
    },
    { beat, field, mode, frames, at: HALL.vent },
  );

// ---------- the escape night: the walk home from the bar ----------
{
  const { page, ctx, errors } = await open("?beat=escape:gohome");
  const r = await stand(page, "ch1-escape", "ch1Escape", "stand");
  g.check("the escape: the walk home from the bar is up, in the hall", r.step === "gohome" && r.room === "hall", r);
  g.check("1. the escape: the hall vent's swirl is drawn every frame", r.pulls >= 200, r.pulls);
  g.check("2. the escape: standing on the hall vent, a tuft of fur is DRAWN", r.drawn > 0 && r.state > 0, r);
  g.check("2. the escape: staying, the FUR alarm rings, after the tuft has landed", r.rang && r.rangAfter > 30, r);
  g.check("2. the escape: no guard and no LOCKUP (nowhere to hide in the hall)", !r.guard && !r.lockup, r);
  g.check("the escape: no page errors", errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}
for (const mode of ["ball", "scripted"]) {
  const { page, ctx } = await open("?beat=escape:gohome");
  const r = await stand(page, "ch1-escape", "ch1Escape", mode, 150);
  g.check(`3. the escape: ${mode === "ball" ? "rolled up on the hall vent" : "while the scene plays itself"}, it takes nothing: no tuft, no alarm`, r.drawn === 0 && r.state === 0 && !r.rang, r);
  await ctx.close();
}

// ---------- pickup day: Mops pushes the crate through the hall ----------
const intoHall = () => {
  const E = window.SSQ.engine();
  E.enterRoom("hall", window.__ss.op.scene);
  E.place("mops", 300, 560);
};
{
  const { page, ctx, errors } = await open("?beat=pickup:push", intoHall);
  const r = await page.evaluate(
    (at) => {
      const ss = window.__ss,
        n = ss.op,
        E = window.SSQ.engine(),
        B = window.SSQ.beat("ch1-pickup"),
        pull0 = (window.SSQ.ventPullDrawn().hall || {}).n || 0,
        out = { room: n.room, step: n.ch1Pickup.step, playing: E.playing(), sqPose: n.sqPose, drawn: 0, rang: false };
      // Mops walks the crate right over the grille and back
      for (let i = 0; i < 150; i++) {
        E.place("mops", at.x + 140 - i, at.y + 10);
        ss.tick(1 / 30);
        ss.drawFrame();
        out.drawn = Math.max(out.drawn, ((B.debug().drew || {}).tufts || []).length);
        n.ch1Pickup.furRangAt != null && (out.rang = true);
      }
      out.pulls = ((window.SSQ.ventPullDrawn().hall || {}).n || 0) - pull0;
      return out;
    },
    HALL.vent,
  );
  g.check("pickup day: the push is up, Mops pushing, in the hall", r.step === "push" && r.room === "hall" && r.playing === "mops", r);
  g.check("4. pickup day: the hall vent's swirl is drawn every frame", r.pulls >= 150, r.pulls);
  g.check("5. pickup day: Squatch is in the crate (hidden), so the vent takes nothing as the crate goes over it", r.sqPose === "hidden" && r.drawn === 0 && !r.rang, r);
  g.check("pickup day: no page errors", errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}
{
  // 6: the rule is wired: Squatch the one walking, standing on the grille
  const { page, ctx } = await open("?beat=pickup:push", () => {
    const E = window.SSQ.engine(),
      n = window.__ss.op;
    E.enterRoom("hall", n.scene);
    E.playAs("squatch");
    n.sqPose = "stand";
  });
  const r = await stand(page, "ch1-pickup", "ch1Pickup", "stand");
  g.check("6. pickup day: with Squatch the one walking in the hall, standing on the vent: a tuft is drawn and the FUR alarm rings, no guard, no LOCKUP", r.drawn > 0 && r.rang && r.rangAfter > 30 && !r.guard && !r.lockup, r);
  await ctx.close();
}

// ---------- off these beats: the hall the older program draws gets no swirl from them ----------
{
  const { page, ctx } = await open("?beat=escape:gohome");
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      B = window.SSQ.beat("ch1-escape"),
      P = window.SSQ.beat("ch1-pickup"),
      ctx = document.createElement("canvas").getContext("2d");
    window.__ss.op.ch1Escape.step = "done";
    return { escape: B.hallVent(ctx, 0), pickup: P.hallVent(ctx, 0) };
  });
  g.check("off the escape and pickup day, neither draws the hall vent (they own nothing then)", r.escape === false && r.pickup === false, r);
  await ctx.close();
}

await g.finish("hall vent trips");
