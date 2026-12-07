/**
 * The Day 2 loading bay's floor vent sucks in fur (Brian, 2026-12-04, watching a clip of the fur scanner's alarm: "it
 * seems like he can walk over vent without having it suck in his fur?"; the decided rule, docs/DECISIONS.md "Vents
 * behave the same everywhere": Brian 2026-11-23, "if squatch gets too close at any time, it sucks in fur and sets off
 * alarm"). The rule is party-vent.js (the party hall and the night bay use it too); loading-bay.js runs it in the
 * sneak step. Squatch is walked with the arrow keys, frame by frame, as a kid steers him.
 *   - walked onto the floor vent (?beat=bay:sneak): a tuft of fur is DRAWN lifting off him and drifting to the grille
 *     (the bay's drawing state, not a string: the tufts it drew this frame, nearer the grille each frame) and ends stuck on it;
 *   - he stays: once the tuft has landed on the grate (it sticks on its outside) the bay's FUR alarm rings, the one capture rule ("by the vent"); HIDE · plant
 *     is offered; caught, the LOCKUP card reads "A guard saw him." (the night bay's approved words);
 *   - hidden in the plant, or rolled up: the vent takes nothing.
 *   SSQ_PORT_OFFSET=3600 node tests/bay-vent.mjs
 */
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const { BAY_VENT } = await import(join(root, "src", "modules", "evening-place.js"));
const { VENT, ventDistance } = await import(join(root, "src", "modules", "party-vent.js"));
const { squatchBody } = await import(join(root, "src", "modules", "party-vent.js"));
const { adultPxFor } = await import(join(root, "src", "modules", "room-sizes.js"));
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
        r = { tufts: [], landedAt: null, alarmAt: null, warn: false, alarm: null, phases: [], offer: null, sq: null };
      for (let i = 0; i < 300; i++) {
        window.__sc.frame();
        const d = window.__sc.drew(),
          b = window.__sc.bay();
        const air = (d.tufts || []).filter((t) => !t.stuck);
        air.length && r.tufts.push(air.map((t) => Math.hypot(t.x - V.x, t.y - V.y)));
        (d.tufts || []).some((t) => t.stuck) && r.landedAt == null && (r.landedAt = i);
        b.alarm && r.alarmAt == null && (r.alarmAt = i);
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
  g.check("the tuft has landed on the grate before the alarm rings (the cause shows first)", out.landedAt != null && out.alarmAt != null && out.landedAt <= out.alarmAt, { landedAt: out.landedAt, alarmAt: out.alarmAt });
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
  // (the alarm waits for the tuft to land, so keep standing there until it rings)
  await page.evaluate(() => {
    for (let i = 0; i < 400 && !window.__sc.bay().alarm; i++) window.__sc.frame();
  });
  const before = await page.evaluate(() => ((window.__sc.bay().vent || {}).stuck || []).length);
  g.check("before ↺ a tuft is stuck on the grate", before > 0, before);
  const res = await page.evaluate(() => {
    const n = window.__ss.op,
      b = window.__sc.bay();
    // a fresh walk: ↺ clears the alarm, then roll up on the vent
    window.__ss.sectionReset();
    for (let i = 0; i < 5; i++) window.__sc.frame();
    const vv = window.__sc.bay().vent || {};
    return { alarm: !!window.__sc.bay().alarm, step: window.__sc.bay().step, tufts: (vv.tufts || []).length, stuck: (vv.stuck || []).length, drawn: (window.__sc.drew().tufts || []).length };
  });
  g.check("↺ clears the vent's tufts (in the air and stuck) and the alarm (the beat's own state)", !res.alarm && res.step === "sneak" && res.tufts === 0 && res.stuck === 0 && res.drawn === 0, res);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}
// ---------- 4: the home step (also a free walk in the hangar): the vent takes fur there too (Brian, 2026-12-07, "Always") ----------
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
  g.check("the home step: standing on the vent takes fur too (the tuft is drawn)", res.step === "home" && res.tufts > 0, res);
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
      if (!t || t.s < 22) continue; // measure it while it is drawn at full size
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
// ---------- 6: the tuft lifts off him, flies slowly, and stays stuck on the grate (Brian, 2026-12-04, seeing the bigger tuft) ----------
// "it should get stuck on the outside of the vent rather than going in ... is it obvious when it comes off from the
// body? It should like lift up and really be clear ... it should probably move a little bit slow". Real pixels on a
// 390x844 phone: the same frame drawn with the tuft and with the bay's lists emptied; the differing pixels are the tuft's.
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak", { width: 390, height: 844 });
  await route(page, toVent, "(window.__sc.drew().tufts || []).length > 0");
  const sq0 = await page.evaluate(() => ({ x: window.__ss.op.sq.x, y: window.__ss.op.sq.y }));
  const box = squatchBody(sq0, (adultPxFor("hangar") * 0.8) / 45);
  const r = await page.evaluate(
    ({ V, box, lift: LIFT }) => {
      const ss = window.__ss,
        cv = document.querySelector("canvas"),
        c = cv.getContext("2d"),
        k = cv.width / 960;
      // the pixels the tuft(s) add inside a clip box (world px): drawn as the game does, and with a list emptied
      const diff = (clip, which) => {
        const b = window.__sc.bay(),
          x0 = Math.max(0, Math.round(clip.x0 * k)),
          y0 = Math.max(0, Math.round(clip.y0 * k)),
          w = Math.round((clip.x1 - clip.x0) * k),
          h = Math.round((clip.y1 - clip.y0) * k);
        ss.drawFrame();
        const a = c.getImageData(x0, y0, w, h).data,
          keep = b.vent[which];
        b.vent[which] = [];
        ss.drawFrame();
        const z = c.getImageData(x0, y0, w, h).data;
        b.vent[which] = keep;
        const px = [];
        for (let p = 0; p < a.length; p += 4) Math.abs(a[p] - z[p]) + Math.abs(a[p + 1] - z[p + 1]) + Math.abs(a[p + 2] - z[p + 2]) >= 30 && px.push([x0 + ((p / 4) % w), y0 + Math.floor(p / 4 / w)]);
        return px;
      };
      const out = { rise: [], lift: [], flight: 0, landed: false, stuckPx: [], alarmBeforeLanding: false };
      let started = null, landedAt = null;
      for (let i = 0; i < 400 && landedAt == null; i++) {
        window.__sc.frame();
        const d = window.__sc.drew().tufts || [],
          air = d.filter((t) => !t.stuck);
        window.__sc.bay().alarm && air.length && (out.alarmBeforeLanding = true);
        if (air.length && started == null) started = i;
        if (!air.length && d.some((t) => t.stuck)) landedAt = i;
        started != null && air.length && i - started <= Math.round(LIFT * 30) && out.rise.push({ y: air[0].y, s: air[0].s });
        if (started != null && air.length && i - started < 8) {
          const px = diff({ x0: 0, y0: 0, x1: 960, y1: 640 }, "tufts"),
            inside = px.filter(([x, y]) => x >= box.x0 * k && x <= box.x1 * k && y >= box.y0 * k && y <= box.y1 * k).length,
            t = air[0],
            // the tuft's own drawn rectangle (0.62 s either side, 0.66 s up, 0.3 s down) against Squatch's body box
            rx0 = t.x - 0.62 * t.s, rx1 = t.x + 0.62 * t.s, ry0 = t.y - 0.66 * t.s, ry1 = t.y + 0.3 * t.s,
            ox = Math.max(0, Math.min(rx1, box.x1) - Math.max(rx0, box.x0)),
            oy = Math.max(0, Math.min(ry1, box.y1) - Math.max(ry0, box.y0));
          out.lift.push({ px: px.length, inside, rect: Math.round(((ox * oy) / ((rx1 - rx0) * (ry1 - ry0))) * 100) / 100, x: t.x, y: t.y });
        }
      }
      out.flight = landedAt != null && started != null ? (landedAt - started) / 30 : 0;
      out.landed = landedAt != null;
      // after landing: 3.2 s with the alarm ringing, the tuft's pixels are still on the grate (sampled every 5th frame)
      for (let j = 0; j < 96; j++) {
        window.__sc.frame();
        j % 5 === 0 && out.stuckPx.push(diff({ x0: V.x - 40, y0: V.y - 40, x1: V.x + 40, y1: V.y + 30 }, "stuck").length);
      }
      out.stuckCount = ((window.__sc.bay().vent || {}).stuck || []).length;
      return out;
    },
    { V, box, lift: VENT.lift * VENT.drift },
  );
  const frac = r.lift.length ? r.lift.reduce((a, q) => a + q.inside, 0) / Math.max(1, r.lift.reduce((a, q) => a + q.px, 0)) : 1;
  g.check("lift-off: the first frames the tuft is drawn clear of Squatch's body box (pixels and drawn rectangle), the very first frame not touching it at all", r.lift.length >= 5 && frac < 0.2 && r.lift.every((q) => q.rect < 0.2) && r.lift.every((q) => q.px > 60) && r.lift[0].rect === 0 && r.lift[0].inside === 0, { frac, lift: r.lift });
  const ys = r.rise.map((q) => q.y), ss = r.rise.map((q) => q.s);
  g.check("it visibly lifts: within the lift's first " + Math.round(VENT.lift * VENT.drift * 100) / 100 + " s the drawn tuft rises 20 world px or more and its size pops (at least 10% bigger than 24)", r.rise.length >= 10 && ys[0] - Math.min(...ys) >= 20 && Math.max(...ss) >= 24 * 1.1, { first: ys[0], min: Math.min(...ys), maxSize: Math.max(...ss), frames: r.rise.length });
  g.check("from lift to landing takes at least 1.8 s (it is set to " + VENT.drift + " s)", r.landed && r.flight >= 1.8, { flight: r.flight });
  g.check("the alarm waits until the tuft has landed", !r.alarmBeforeLanding, r);
  g.check("after landing the tuft's pixels stay on the grate for 3 s (every sample, on a 390x844 phone)", r.stuckPx.length >= 18 && r.stuckPx.every((n) => n >= 80), r.stuckPx);
  // the pictures' stills (when SSQ_SHOTS is set): lifting off, and stuck on the grate
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}
// ---------- 7: the sound (Brian, 2026-12-05, answer 2, clicked option) ----------
// "Replace the suck-in sound that plays when the alarm starts with a soft puff as the tuft lifts off." The puff is the
// game's own `swish` (party-board-sounds.js; no new audio file). It plays when the first tuft lifts, and no `suckIn` plays.
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak");
  await route(page, toVent, "(window.__sc.drew().tufts || []).length > 0");
  const r = await page.evaluate(() => {
    const heard = () => (window.SSQ.beat("ch1-bay").debug().vsounds || []).slice();
    const atLift = heard();
    let alarmAt = null;
    for (let i = 0; i < 400 && alarmAt == null; i++) (window.__sc.frame(), window.__sc.bay().alarm && (alarmAt = i));
    return { atLift, atAlarm: heard(), alarmAt };
  });
  g.check("the soft puff (swish) plays as the first tuft lifts off him", r.atLift.includes("swish"), r.atLift);
  g.check("when the fur alarm starts no suck-in plays (the alarm did ring)", r.alarmAt != null && !r.atAlarm.includes("suckIn"), r);
  g.check("the alarm delay is unchanged (Brian's answer 1): the alarm rings no sooner than 2.0 s after the tuft lifts (VENT.drift)", VENT.drift === 2 && r.alarmAt != null && r.alarmAt >= 2 * 30 - 6 && r.alarmAt <= 2.3 * 30, { drift: VENT.drift, alarmAt: r.alarmAt });
  g.check("the puff plays only as tufts lift: once for the first tuft and once for the three more when the alarm starts (2 in all, none repeated)", r.atAlarm.filter((x) => x === "swish").length === 2, r.atAlarm);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 8: a stuck tuft is drawn ON TOP of Squatch standing on the grate (Brian, 2026-12-05, answer 3) ----------
// Real pixels: Squatch placed on the vent with a stuck tuft on the grate. The pixels the stuck tuft adds over him must
// match what it adds with him far away (if his feet drew over it, it would add far fewer). The HUD is page text over the canvas.
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak", { width: 390, height: 844 });
  await route(page, toVent, "(window.__sc.drew().tufts || []).length > 0");
  await page.evaluate(() => {
    for (let i = 0; i < 400 && !(window.__sc.drew().tufts || []).some((t) => t.stuck); i++) window.__sc.frame();
  });
  const r = await page.evaluate(
    ({ V }) => {
      const ss = window.__ss,
        n = ss.op,
        cv = document.querySelector("canvas"),
        c = cv.getContext("2d"),
        k = cv.width / 960;
      const stuck = (window.__sc.drew().tufts || []).filter((t) => t.stuck);
      const x0 = Math.round((V.x - 50) * k), y0 = Math.round((V.y - 50) * k), w = Math.round(100 * k), h = Math.round(90 * k);
      const added = () => {
        const b = window.__sc.bay();
        ss.drawFrame();
        const a = c.getImageData(x0, y0, w, h).data,
          keep = b.vent.stuck;
        b.vent.stuck = [];
        ss.drawFrame();
        const z = c.getImageData(x0, y0, w, h).data;
        b.vent.stuck = keep;
        let m = 0;
        for (let p = 0; p < a.length; p += 4) Math.abs(a[p] - z[p]) + Math.abs(a[p + 1] - z[p + 1]) + Math.abs(a[p + 2] - z[p + 2]) >= 30 && m++;
        return m;
      };
      const at = { x: n.sq.x, y: n.sq.y };
      n.sq.x = 40; n.sq.y = 560; // far from the grate: the tuft alone
      const alone = added();
      n.sq.x = V.x; n.sq.y = V.y; // his feet on the grate
      const onVent = added();
      n.sq.x = at.x; n.sq.y = at.y;
      return { stuck: stuck.length, alone, onVent };
    },
    { V },
  );
  g.check("a tuft is stuck on the grate to look at", r.stuck > 0 && r.alone >= 80, r);
  g.check("Squatch standing on the grate: the stuck tuft's pixels are all still drawn over him (at least 90% of what it shows with him away)", r.onVent >= r.alone * 0.9, r);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}
// ---------- 9: a guard walking over the grate does not hide the stuck tuft (Brian, 2026-12-05, answer 3) ----------
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak", { width: 390, height: 844 });
  await route(page, toVent, "(window.__sc.drew().tufts || []).length > 0");
  const r = await page.evaluate(
    ({ V }) => {
      const ss = window.__ss, n = ss.op, cv = document.querySelector("canvas"), c = cv.getContext("2d"), k = cv.width / 960;
      for (let i = 0; i < 400 && !(window.__sc.drew().tufts || []).some((t) => t.stuck); i++) window.__sc.frame();
      for (let i = 0; i < 400 && !(window.__sc.bay().alarm && window.__sc.bay().alarm.guards.some((q) => q.room === "hangar")); i++) window.__sc.frame();
      const b = window.__sc.bay(), gd = b.alarm && b.alarm.guards.find((q) => q.room === "hangar");
      if (!gd) return { noGuard: true };
      const x0 = Math.round((V.x - 50) * k), y0 = Math.round((V.y - 50) * k), w = Math.round(100 * k), h = Math.round(90 * k);
      const added = () => {
        ss.drawFrame();
        const a = c.getImageData(x0, y0, w, h).data, keep = b.vent.stuck;
        b.vent.stuck = [];
        ss.drawFrame();
        const z = c.getImageData(x0, y0, w, h).data;
        b.vent.stuck = keep;
        let m = 0;
        for (let p = 0; p < a.length; p += 4) Math.abs(a[p] - z[p]) + Math.abs(a[p + 1] - z[p + 1]) + Math.abs(a[p + 2] - z[p + 2]) >= 30 && m++;
        return m;
      };
      const was = { x: gd.x, y: gd.y };
      gd.x = 40; gd.y = 600;
      const alone = added();
      gd.x = V.x - 4; gd.y = V.y + 4;
      const over = added();
      gd.x = was.x; gd.y = was.y;
      return { alone, over };
    },
    { V },
  );
  g.check("a guard standing on the grate does not hide the stuck tuft (at least 90% of its pixels show)", !r.noGuard && r.over >= r.alone * 0.9 && r.alone >= 80, r);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}
await g.finish("bay vent");
