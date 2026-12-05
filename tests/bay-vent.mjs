/**
 * The Day 2 loading bay's floor vent sucks in fur (Brian, 2026-12-04, watching a clip of the fur scanner's alarm: "it
 * seems like he can walk over vent without having it suck in his fur?"; the decided rule, docs/DECISIONS.md "Vents
 * behave the same everywhere": Brian 2026-11-23, "if squatch gets too close at any time, it sucks in fur and sets off
 * alarm"). The rule is party-vent.js (the party hall and the night bay use it too); loading-bay.js runs it in the
 * sneak step. Squatch is walked with the arrow keys, frame by frame, as a kid steers him.
 *   - walked onto the floor vent (?beat=bay:sneak): a tuft of fur is DRAWN drifting to the grille (the bay's drawing
 *     state, not a string: the tufts it drew this frame, nearer the grille each frame);
 *   - he stays: a cloud of fur goes in and the bay's FUR alarm rings, the one capture rule ("by the vent"); HIDE · plant
 *     is offered; caught, the LOCKUP card reads "A guard saw him." (the night bay's approved words);
 *   - hidden in the plant, or rolled up: the vent takes nothing.
 *   SSQ_PORT_OFFSET=3600 node tests/bay-vent.mjs
 */
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const { BAY_VENT } = await import(join(root, "src", "modules", "evening-place.js"));
const { VENT, ventDistance } = await import(join(root, "src", "modules", "party-vent.js"));
const { BAY } = await import(join(root, "src", "modules", "loading-bay-place.js"));
const g = await startGame({ port: 9864, name: "bay vent" });
const V = BAY_VENT.floor;

async function openAt(link, size = { width: 1100, height: 800 }) {
  const o = await g.open(link, size);
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await o.page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    window.__sc = {
      frame: () => (ss.tick(1 / 30), ss.drawFrame()),
      bay: () => n.ch1Bay || {},
      drew: () => (window.SSQ.beat("ch1-bay") ? window.SSQ.beat("ch1-bay").debug().drew || {} : {}),
      tap: () => (n.cur && (n.cur.k === "bub" || n.cur.k === "card") ? ((n.bt = 1), ss.opTap(), true) : false),
      toCtrl() {
        for (let i = 0; i < 3000 && !(n.ctrl && !n.cur); i++) (window.__sc.tap(), ss.tick(0.05), ss.drawFrame());
        return n.ctrl;
      },
    };
  });
  await o.page.evaluate(() => window.__sc.toCtrl());
  return o;
}
async function walk(page, key, stop, frames = 300) {
  await page.keyboard.down(key);
  await page.evaluate(
    (stop, frames) => {
      const n = window.__ss.op,
        f = new Function("s", "b", "return " + stop);
      for (let i = 0; i < frames && !f(n.sq, window.__sc.bay()); i++) window.__sc.frame();
    },
    stop,
    frames,
  );
  await page.keyboard.up(key);
}
// One axis at a time, "x300" / "y540" legs, stopping early on `until` (an expression on s, his feet, and b, the bay).
async function route(page, legs, until = "false") {
  for (const leg of legs) {
    const ax = leg[0],
      v = +leg.slice(1);
    const at = await page.evaluate(() => [window.__ss.op.sq.x, window.__ss.op.sq.y]);
    const c = ax === "x" ? at[0] : at[1];
    if (Math.abs(c - v) < 5) continue;
    const up = v > c;
    const key = ax === "x" ? (up ? "ArrowRight" : "ArrowLeft") : up ? "ArrowDown" : "ArrowUp";
    await walk(page, key, `(s.${ax} ${up ? ">=" : "<="} ${up ? v - 4 : v + 4}) || (${until})`);
  }
  return page.evaluate(() => ({ x: Math.round(window.__ss.op.sq.x), y: Math.round(window.__ss.op.sq.y) }));
}
const toVent = ["y540", "x" + (V.x + 70), "x" + (V.x + 40)];

g.check("the plant's hiding spot is out of the vent's reach (hiding beside it is safe)", ventDistance(BAY.plant.stand, V) > VENT.near, { stand: BAY.plant.stand, V });

// ---------- 1: onto the vent: the tuft, then the alarm ----------
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak");
  const at = await route(page, toVent);
  const out = await page.evaluate(
    ({ V, near }) => {
      const n = window.__ss.op,
        r = { tufts: [], warn: false, alarm: null, phases: [], offer: null, sq: null };
      for (let i = 0; i < 300; i++) {
        window.__sc.frame();
        const d = window.__sc.drew(),
          b = window.__sc.bay();
        d.tufts && d.tufts.length && r.tufts.push(d.tufts.map((t) => Math.hypot(t.x - V.x, t.y - V.y)));
        if (b.alarm) {
          r.alarm = r.alarm || { w: b.alarm.w.id, who: b.alarm.who, where: b.alarm.where, place: b.alarm.place };
          r.phases[r.phases.length - 1] !== b.alarm.phase && r.phases.push(b.alarm.phase);
          const sp = window.SSQ.beat("ch1-bay").spots().find((q) => q.verb);
          sp && !r.offer && (r.offer = sp.verb + " · " + sp.cap);
          if (b.alarm.phase === "search") break;
        }
      }
      r.sq = { x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
      return r;
    },
    { V, near: VENT.near },
  );
  g.check("walked onto the floor vent, a tuft of fur is drawn", out.tufts.length > 0, { at, out });
  // the first tuft drifts nearer the grille frame by frame
  const first = [];
  for (const t of out.tufts) {
    if (first.length && t[0] > first[first.length - 1] + 0.5) break; // the next tuft starts out at his fur again
    first.push(t[0]);
  }
  g.check("the tuft drifts to the grille (its drawn spot gets nearer the vent every frame, ending at its mouth)", first.length >= 3 && first[first.length - 1] < first[0] - 5 && first[first.length - 1] < 20, first);
  g.check("staying too close, the fur goes in and rings the bay's FUR alarm: the one capture rule, 'by the vent'", !!out.alarm && out.alarm.w === "fur-alarm" && out.alarm.who === "who-guard" && out.alarm.where === "where-vent" && out.alarm.place === "bay-day", out.alarm);
  g.check("the alarm rings, security comes and searches; HIDE · plant is the offer", out.phases.includes("ring") && out.phases.includes("search") && out.offer === "HIDE · plant", { phases: out.phases, offer: out.offer });
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2: caught: the LOCKUP card ----------
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak");
  await route(page, toVent, "!!b.alarm");
  const card = await page.evaluate(() => {
    const n = window.__ss.op;
    for (let i = 0; i < 1800; i++) {
      window.__sc.frame();
      if (n.cur && n.cur.k === "card") return JSON.stringify(n.cur, (k, v) => (typeof v === "function" ? undefined : v));
    }
    return null;
  });
  g.check('caught in the open, the LOCKUP card reads "A guard saw him." (the night bay\'s approved words)', !!card && /LOCKUP/.test(card) && /A guard saw him\./.test(card), card);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 3: hidden in the plant, or rolled up: nothing ----------
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak");
  await route(page, ["y420", "x294", "y390"]);
  const res = await page.evaluate(() => {
    const ss = window.__ss,
      o = ss.offerNow();
    o && o.f();
    let tufts = 0,
      alarm = false;
    for (let i = 0; i < 60; i++) {
      window.__sc.frame();
      (window.__sc.drew().tufts || []).length && tufts++;
      window.__sc.bay().alarm && (alarm = true);
    }
    return { hidden: !!window.__sc.bay().hidden, tufts, alarm };
  });
  g.check("hidden in the plant beside the vent: no tuft, no alarm", res.hidden && res.tufts === 0 && !res.alarm, res);
  // standing away from the vent, then placed on it hidden: the vent still takes nothing
  const res2 = await page.evaluate((V) => {
    const n = window.__ss.op;
    n.sq.x = V.x;
    n.sq.y = V.y;
    let tufts = 0,
      alarm = false;
    for (let i = 0; i < 120; i++) {
      window.__sc.frame();
      (window.__sc.drew().tufts || []).length && tufts++;
      window.__sc.bay().alarm && (alarm = true);
    }
    return { hidden: !!window.__sc.bay().hidden, tufts, alarm };
  }, V);
  g.check("hidden, even with his feet on the vent: the vent takes nothing", res2.hidden && res2.tufts === 0 && !res2.alarm, res2);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak");
  await route(page, toVent, "!!b.alarm");
  const res = await page.evaluate(() => {
    const n = window.__ss.op,
      b = window.__sc.bay();
    // a fresh walk: ↺ clears the alarm, then roll up on the vent
    window.__ss.sectionReset();
    for (let i = 0; i < 5; i++) window.__sc.frame();
    return { alarm: !!window.__sc.bay().alarm, step: window.__sc.bay().step, tufts: ((window.__sc.bay().vent || {}).tufts || []).length };
  });
  g.check("↺ clears the vent's tufts and the alarm (the beat's own state)", !res.alarm && res.step === "sneak" && res.tufts === 0, res);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}
// ---------- 4: the home step (also a free walk in the hangar): the vent takes nothing ----------
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak");
  const res = await page.evaluate((V) => {
    const n = window.__ss.op,
      b = window.__sc.bay();
    b.step = "home"; // the walk home is a free walk in the same room
    n.sq.x = V.x;
    n.sq.y = V.y;
    let tufts = 0;
    for (let i = 0; i < 120; i++) {
      window.__sc.frame();
      (window.__sc.drew().tufts || []).length && tufts++;
    }
    const nb = window.__sc.bay();
    return { step: nb.step, ctrl: !!n.ctrl, tufts, alarm: !!nb.alarm };
  }, V);
  g.check("the home step: standing on the vent takes no fur and rings nothing", res.step === "home" && res.tufts === 0 && !res.alarm, res);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}
// ---------- 5: the tuft is big enough to read on a phone (Brian, 2026-12-04, review page card 1: "Tuft needs to be bigger") ----------
// Its real drawn size: the same frame drawn with the tuft and without it (the bay's own fur list emptied), the pixels
// that differ near the tuft, measured on the 390x844 phone screen (canvas pixels times the canvas's shown width).
// Before the change the tuft drew 11 world pixels across and measured 5 by 5 on the phone; now 12 by 8 (the whole game is 960 wide, shown 390 wide).
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak", { width: 390, height: 844 });
  await route(page, toVent, "(window.__sc.drew().tufts || []).length > 0");
  const m = await page.evaluate(() => {
    const ss = window.__ss,
      cv = document.querySelector("canvas"),
      c = cv.getContext("2d"),
      shown = cv.getBoundingClientRect().width / cv.width;
    let best = null;
    for (let i = 0; i < 120 && !best; i++) {
      window.__sc.frame();
      const t = (window.__sc.drew().tufts || [])[0];
      if (!t || t.s < 22) continue; // measure it while it is still fresh (it shrinks on its way in)
      const b = window.__sc.bay(),
        k = cv.width / 960,
        R = Math.round(60 * k),
        x0 = Math.max(0, Math.round(t.x * k) - R),
        y0 = Math.max(0, Math.round(t.y * k) - R);
      ss.drawFrame();
      const withT = c.getImageData(x0, y0, 2 * R, 2 * R).data;
      const keep = b.vent.tufts;
      b.vent.tufts = [];
      ss.drawFrame();
      const without = c.getImageData(x0, y0, 2 * R, 2 * R).data;
      b.vent.tufts = keep;
      let minX = 1e9, maxX = -1, minY = 1e9, maxY = -1;
      for (let p = 0; p < withT.length; p += 4) {
        if (Math.abs(withT[p] - without[p]) + Math.abs(withT[p + 1] - without[p + 1]) + Math.abs(withT[p + 2] - without[p + 2]) < 30) continue;
        const px = (p / 4) % (2 * R),
          py = Math.floor(p / 4 / (2 * R));
        minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py);
      }
      best = { s: t.s, w: Math.round((maxX - minX + 1) * shown), h: Math.round((maxY - minY + 1) * shown), shown: Math.round(shown * 100) / 100 };
    }
    return best;
  });
  g.check("the drawn tuft measures at least 10 px wide and 7 px tall on a 390x844 phone (before: 5 by 5)", !!m && m.w >= 10 && m.h >= 7, m);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}
await g.finish("bay vent");
