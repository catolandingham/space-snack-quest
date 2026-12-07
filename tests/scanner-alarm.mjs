/**
 * The fur scanner sets off the alarm (Brian, 2026-11-30, playtest: "If you walk thru the fur scanner it should set off
 * the alarm."; src/modules/scanner-alarm.js, wired in src/modules/loading-bay.js). Squatch is walked with the arrow keys,
 * frame by frame, as a kid steers him; nothing places him.
 *   - Day 2's loading bay, the sneak step (?beat=bay:sneak, the only place he walks under the arch by himself with the
 *     ship docked): walked into the arch, it flashes its red stop, says "FUR. STOP." (ear) and the one capture rule runs
 *     with the scanner as the one who saw him: the alarm, the guards, HIDE · plant (no yellow on the arch);
 *   - hidden in the plant: "They lost you.", the calm, and he comes back out to the sneak step (Brian 2026-11-30, "I
 *     think come back and hide?"): no robots until a real HIDE · plant press, which plays the robots part as normal;
 *   - stood still: caught, the LOCKUP card "The scanner saw him." (Brian 2026-11-30);
 *   - ↺ during the alarm: the sneak step again, no alarm, no red stop;
 *   - walked past the arch's foot and up beside its posts: nothing;
 *   - the scripted passes are unchanged: the robots under the arch and Lou's hat (no alarm), pickup day's goat walk
 *     through the arch (no alarm), and the night bay and pickup day's bay keep the walkway solid.
 *   SSQ_PORT_OFFSET=4600 node tests/scanner-alarm.mjs
 */
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const { BAY } = await import(join(root, "src", "modules", "loading-bay-place.js"));
const { inScannerField, scannerWitness } = await import(join(root, "src", "modules", "scanner-alarm.js"));
const g = await startGame({ port: 9860, name: "scanner alarm" });

g.check("the witness stands clear of the arch's field (the rule's run to the wall alarm starts outside it)", !inScannerField(BAY.arch, scannerWitness(BAY.arch)), scannerWitness(BAY.arch));

// Opens a link and plays it to the player's control (bubbles and cards tapped).
async function openAt(link) {
  const o = await g.open(link, { width: 1100, height: 800 });
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await o.page.evaluate(() => {
    // in the page: one frame (draws too), the bay's state, and the tap a kid gives a bubble or a card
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
      log: [],
    };
  });
  await o.page.evaluate(() => window.__sc.toCtrl());
  return o;
}
// Holds an arrow key while frames play, until `stop` (an expression on s, his feet, and b, the bay) or `frames` run out.
async function walk(page, key, stop, frames = 240) {
  await page.keyboard.down(key);
  const r = await page.evaluate(
    (stop, frames) => {
      const n = window.__ss.op,
        f = new Function("s", "b", "return " + stop);
      let i = 0;
      for (; i < frames && !f(n.sq, window.__sc.bay()); i++) window.__sc.frame();
      return { x: Math.round(n.sq.x), y: Math.round(n.sq.y), frames: i };
    },
    stop,
    frames,
  );
  await page.keyboard.up(key);
  return r;
}
// Walks along a route of "x465" / "y540" legs, one axis at a time, stopping early on `until`.
async function route(page, legs, until = "false") {
  for (const leg of legs) {
    const ax = leg[0],
      v = +leg.slice(1);
    const at = await page.evaluate(() => [window.__ss.op.sq.x, window.__ss.op.sq.y]);
    const c = ax === "x" ? at[0] : at[1];
    if (Math.abs(c - v) < 5) continue;
    const up = v > c;
    const key = ax === "x" ? (up ? "ArrowRight" : "ArrowLeft") : up ? "ArrowDown" : "ArrowUp";
    const reach = `s.${ax} ${up ? ">=" : "<="} ${up ? v - 4 : v + 4}`;
    await walk(page, key, `(${reach}) || (${until})`);
  }
  return page.evaluate(() => ({ x: Math.round(window.__ss.op.sq.x), y: Math.round(window.__ss.op.sq.y) }));
}
const THROUGH = ["y540", "x465", "y330"];
const fired = (b) => "!!b.alarm";

// ---------- 1: walked into the arch, it fires ----------
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak");
  const start = await page.evaluate(() => ({ step: window.__sc.bay().step, docked: window.__sc.bay().ramp > 0.5, outline: window.__sc.drew().outline || null }));
  g.check("?beat=bay:sneak: the sneak step, the ship docked, Squatch steering", start.step === "sneak" && start.docked, start);
  const at = await route(page, THROUGH, fired());
  const now = await page.evaluate(() => {
    const n = window.__ss.op,
      b = window.__sc.bay(),
      live = (n.live || []).map((l) => ({ who: l.who, text: l.text, style: l.style, ear: !!l.ear }));
    window.__sc.frame();
    return { ctrl: n.ctrl && !n.cur, alarm: b.alarm && { phase: b.alarm.phase, w: b.alarm.w.id, who: b.alarm.who, where: b.alarm.where, place: b.alarm.place }, stopAt: b.stopAt, live, inArch: n.sq.y < 420 && n.sq.x > 364 && n.sq.x < 566 };
  });
  g.check("walked up into the arch, the scanner raises the one capture rule as its witness (the bay's alarm place)", !!now.alarm && now.alarm.w === "scanner" && now.alarm.who === "lockup-scanner" && now.alarm.place === "bay-day" && now.inArch, { at, now });
  g.check("the arch shows its red stop (drawScannerStop) the moment it sees him", now.stopAt >= 0, now.stopAt);
  g.check('the scanner says its approved line "FUR. STOP." as an overheard bubble with the ear icon (rule 10), moving on by itself (Brian 2026-11-29, "A"), Squatch still steering', now.live.some((l) => l.who === "scanner" && l.text === "FUR. STOP." && l.style === "ear" && l.ear) && now.ctrl, now);
  // the rule plays on: the run to the wall alarm, the bell, the guards come in; HIDE · plant is offered; no yellow on the arch
  const rule = await page.evaluate(() => {
    const n = window.__ss.op,
      out = { phases: [], guards: 0, offer: null, outlines: [], arch: false, bubbleOver: null };
    for (let i = 0; i < 200; i++) {
      window.__sc.frame();
      const a = window.__sc.bay().alarm;
      if (!a) break;
      out.phases[out.phases.length - 1] !== a.phase && out.phases.push(a.phase);
      out.guards = Math.max(out.guards, a.guards.length);
      const sp = window.SSQ.beat("ch1-bay").spots().find((q) => q.verb);
      sp && !out.offer && (out.offer = sp.verb + " · " + sp.cap);
      // every yellow outline drawn this frame: the bay's own, and the older program's goal ring (n.lastRing, drawGoalMark)
      const d = window.__sc.drew();
      d.outline && out.outlines.push(d.outline);
      n.lastRing && n.T - n.lastRing.T < 0.05 && out.outlines.push({ ...n.lastRing.box, id: n.lastRing.id });
      const lb = window.__ss.lastBubble;
      lb && !out.bubbleOver && (out.bubbleOver = { x: lb.x, y: lb.y, w: lb.w, h: lb.h });
      if (a.phase === "search") break;
    }
    out.stopNow = window.__sc.bay().stopAt;
    out.lineGone = !(n.live || []).some((l) => l.text === "FUR. STOP.");
    return out;
  });
  g.check("the alarm rings and security comes in (two guards, then the search)", rule.phases.includes("ring") && rule.phases.includes("search") && rule.guards === 2, rule);
  g.check("while it rings, the time to hide: HIDE · plant is the step's one spot", rule.offer === "HIDE · plant", rule.offer);
  const A = BAY.arch;
  const overArch = (o) => o && o.x0 < A.field.x1 && o.x1 > A.field.x0 && o.y0 < A.foot && o.y1 > A.bar.y0;
  g.check("no yellow outline on the arch while it rings (rule 4: yellow only for where to go and act)", !rule.outlines.some(overArch), rule.outlines.slice(0, 3));
  const L = BAY.plant.leaves;
  g.check("while it rings the yellow outline goes round the plant, where to hide (rule 11: he knows the next step)", rule.outlines.some((o) => o.x0 < L.x1 && o.x1 > L.x0 && o.y0 < L.y1 && o.y1 > L.y0), rule.outlines.slice(0, 3));
  g.check('"FUR. STOP." has moved on by itself by the time the guards search (no NEXT)', rule.lineGone, rule.phases);
  g.check("the red stop stays on while the alarm rings", rule.stopNow >= 0, rule.stopNow);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2: hidden in the plant, "They lost you." ----------
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak");
  const chipBefore = await page.evaluate(() => window.__ss.op.ch1Chip);
  await route(page, THROUGH, fired());
  // he walks to the plant (down out of the arch, left, up to it) while the alarm rings, and presses HIDE · plant
  const there = await route(page, ["y470", "x300", "y390"]);
  const res = await page.evaluate((before) => {
    const ss = window.__ss,
      n = ss.op,
      out = { offer: null, lost: false, phases: [], after: null, card: null, before };
    const o = ss.offerNow();
    out.offer = o ? o.verb + " · " + o.cap : null;
    o && o.f();
    for (let i = 0; i < 900; i++) {
      window.__sc.frame();
      const b = window.__sc.bay();
      b.alarm && out.phases[out.phases.length - 1] !== b.alarm.phase && out.phases.push(b.alarm.phase);
      n.log.some((e) => e.text === "They lost you.") && (out.lost = true);
      n.cur && n.cur.k === "card" && (out.card = n.cur.text || "card");
      if (out.lost && !b.alarm) {
        out.after = { step: b.step, hidden: b.hidden, pose: n.sqPose, stopAt: b.stopAt, ctrl: n.ctrl && !n.cur, chip: n.ch1Chip, ch1Step: n.ch1Step };
        break;
      }
    }
    return out;
  }, chipBefore);
  g.check("at the plant during the alarm, HIDE · plant hides him", res.offer === "HIDE · plant", { there, offer: res.offer });
  g.check('hidden, the guards search and give up: "They lost you."', res.lost && !res.card, res);
  g.check("after the calm he comes back out of the plant to the sneak step, its goal as before (Squatch: hide), steering; the red stop is off", !!res.after && !res.after.hidden && res.after.pose === "stand" && res.after.step === "sneak" && res.after.ch1Step === "bay-sneak" && res.after.chip === res.before && res.after.ctrl && res.after.stopAt < 0, { before: res.before, after: res.after });
  // he waits: nothing goes on by itself (no robots, no Isfred)
  const waits = await page.evaluate(() => {
    for (let i = 0; i < 150; i++) window.__sc.frame();
    const b = window.__sc.bay();
    return { step: b.step, robots: b.robots.filter((r) => r.show).length, isfred: !!b.isfred.show, alarm: !!b.alarm };
  });
  g.check("out of the plant, nothing plays on by itself: still the sneak step, no robots, no Isfred", waits.step === "sneak" && waits.robots === 0 && !waits.isfred && !waits.alarm, waits);
  // a real press of the action key at the plant: the step's own hide, and the robots part as normal
  const offer2 = await page.evaluate(() => {
    const o = window.__ss.offerNow();
    return o ? o.verb + " · " + o.cap : null;
  });
  await page.keyboard.down("Space");
  await page.evaluate(() => {
    for (let i = 0; i < 4; i++) window.__sc.frame();
  });
  await page.keyboard.up("Space");
  const hid = await page.evaluate(() => {
    const out = { steps: [] };
    for (let i = 0; i < 600; i++) {
      window.__sc.frame();
      window.__sc.tap();
      const b = window.__sc.bay();
      out.steps[out.steps.length - 1] !== b.step && out.steps.push(b.step);
      if (b.robots.some((r) => r.show)) {
        out.robots = true;
        break;
      }
    }
    out.hidden = window.__sc.bay().hidden;
    return out;
  });
  g.check("HIDE · plant pressed (the action key) hides him and the robots part plays as normal", offer2 === "HIDE · plant" && hid.hidden && hid.steps.includes("robots") && !!hid.robots, { offer2, hid });
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 3: caught, the LOCKUP card; then ↺ clears it ----------
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak");
  await route(page, THROUGH, fired());
  const caught = await page.evaluate(() => {
    const n = window.__ss.op;
    for (let i = 0; i < 1500; i++) {
      window.__sc.frame();
      if (n.cur && n.cur.k === "card") return JSON.stringify(n.cur, (k, v) => (typeof v === "function" ? undefined : v));
    }
    return null;
  });
  g.check('stood in the open, a guard catches him: the LOCKUP card says "The scanner saw him." (Brian\'s words, 2026-11-30)', !!caught && /LOCKUP/.test(caught) && /The scanner saw him\./.test(caught) && !/Fur Scanner/.test(caught), caught);
  // the card tapped away, the section starts again: the sneak step, no alarm, no red stop
  const after = await page.evaluate(() => {
    const n = window.__ss.op;
    for (let i = 0; i < 400 && !(n.ctrl && !n.cur && !(window.__sc.bay().alarm)); i++) (window.__sc.tap(), window.__sc.frame());
    const b = window.__sc.bay();
    return { step: b.step, alarm: !!b.alarm, stopAt: b.stopAt, ctrl: n.ctrl, room: n.room };
  });
  g.check("the LOCKUP card tapped away, the section starts again: the sneak step, no alarm, no red stop", after.step === "sneak" && !after.alarm && after.stopAt < 0 && after.ctrl && after.room === "hangar", after);
  await ctx.close();
  const o2 = await openAt("?beat=bay:sneak");
  await route(o2.page, THROUGH, fired());
  const again = await o2.page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    for (let i = 0; i < 40; i++) window.__sc.frame();
    const before = { alarm: !!window.__sc.bay().alarm, stopAt: window.__sc.bay().stopAt };
    ss.sectionReset();
    for (let i = 0; i < 5; i++) window.__sc.frame();
    const b = window.__sc.bay();
    return { before, step: b.step, alarm: !!b.alarm, stopAt: b.stopAt, ctrl: n.ctrl, room: n.room, sq: { x: Math.round(n.sq.x), y: Math.round(n.sq.y) } };
  });
  g.check("↺ during the scanner's alarm: the sneak step again, no alarm, no red stop, Squatch steering", again.before.alarm && again.before.stopAt >= 0 && again.step === "sneak" && !again.alarm && again.stopAt < 0 && again.ctrl && again.room === "hangar", again);
  g.check("no page errors", errors.length === 0 && o2.errors.length === 0, [...errors, ...o2.errors]);
  await o2.ctx.close();
}

// ---------- 4: near the arch but not through it: nothing ----------
{
  const { page, ctx, errors } = await openAt("?beat=bay:sneak");
  // along the floor just in front of the arch's foot, left to right, then up beside its right post, then up left of the left post
  const path = await route(page, ["y540", "x330", "y445", "x640", "y330", "y445", "x330", "y330"], fired());
  const res = await page.evaluate(() => {
    for (let i = 0; i < 30; i++) window.__sc.frame();
    const b = window.__sc.bay();
    return { alarm: !!b.alarm, stopAt: b.stopAt, live: (window.__ss.op.live || []).map((l) => l.text) };
  });
  g.check("walked past the arch's foot and up beside both posts, the scanner does nothing", !res.alarm && res.stopAt < 0 && !res.live.includes("FUR. STOP."), { path, res });
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 5: the scripted passes are unchanged ----------
{
  // Day 2: he hides; the robots roll under the arch ("NO FUR. PROCEED.") and Lou's hat is stopped and let through, with no alarm
  const { page, ctx, errors } = await openAt("?beat=bay:sneak");
  const plant = await route(page, ["y420", "x294", "y390"]);
  const res = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      out = { lines: [], alarm: false, louStop: false };
    let lastText = "";
    const o = ss.offerNow();
    out.offer = o ? o.verb + " · " + o.cap : null;
    o && o.f();
    for (let i = 0; i < 6000; i++) {
      window.__sc.frame();
      const b = window.__sc.bay();
      b.alarm && (out.alarm = true);
      b.stopAt >= 0 && (out.louStop = true);
      n.cur && n.cur.k === "bub" && n.cur.b.text !== lastText && out.lines.push((lastText = n.cur.b.text));
      window.__sc.tap();
      if (b.step === "peek") break;
    }
    return out;
  });
  g.check('Day 2\'s robots and Lou go through the arch as scripted: "NO FUR. PROCEED.", "FUR. STOP." and "HAIR. PROCEED.", no alarm', !res.alarm && res.louStop && ["NO FUR. PROCEED.", "FUR. STOP.", "HAIR. PROCEED."].every((t) => res.lines.includes(t)) && res.offer === "HIDE · plant", { plant, res });
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}
{
  // pickup day: the goat disguise walked through the arch is the story's own scan ("HAIR..." "...PROBABLY." "PROCEED."), no alarm
  const { page, ctx, errors } = await openAt("?beat=pickup:board");
  await route(page, ["y540", "x465", "y330"], "!!(window.__ss.op.cur)");
  const res = await page.evaluate(() => {
    const n = window.__ss.op,
      out = { lines: [], alarm: false, card: false };
    let lastText = "";
    for (let i = 0; i < 400; i++) {
      window.__sc.frame();
      (n.ch1Bay && n.ch1Bay.alarm) || (n.ch1Pickup && n.ch1Pickup.guard) ? (out.alarm = true) : 0;
      n.cur && n.cur.k === "card" && (out.card = true);
      n.cur && n.cur.k === "bub" && n.cur.b.text !== lastText && out.lines.push((lastText = n.cur.b.text));
      if (n.cur && n.cur.k === "bub" && n.cur.b.text === "PROCEED.") break;
      if (n.ctrl && !n.cur && (n.ch1Pickup || {}).step === "peel") {
        const o = window.__ss.offerNow();
        o && o.f();
      }
      window.__sc.tap();
    }
    return out;
  });
  g.check('pickup day: walked through the arch as two goats, the scripted scan plays ("HAIR..." "...PROBABLY." "PROCEED."), no alarm, no lockup', !res.alarm && !res.card && ["HAIR...", "...PROBABLY.", "PROCEED."].every((t) => res.lines.includes(t)), res);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}
for (const [link, label, legs] of [
  ["?beat=evening:142", "the night bay (getting the form from the bin)", ["y540", "x465", "y330"]],
  ["?beat=evening:144", "the night bay (sneaking home)", ["y540", "x465", "y330"]],
  // (out of the mail room by its doorway first)
  ["?beat=pickup:tovent", "pickup day's bay (sneaking to the big vent)", ["y486", "x618", "y540", "x465", "y330"]],
]) {
  const { page, ctx, errors } = await openAt(link);
  const at = await route(page, legs);
  const res = await page.evaluate(() => {
    for (let i = 0; i < 20; i++) window.__sc.frame();
    const n = window.__ss.op;
    return { room: n.room, live: (n.live || []).map((l) => l.text), cur: n.cur && n.cur.b ? n.cur.b.text : "" };
  });
  g.check(`${label}: the walkway under the arch stays solid (he stops at its foot), and the scanner says nothing`, res.room === "hangar" && at.y > BAY.arch.field.y0 + 60 && !res.live.includes("FUR. STOP.") && res.cur !== "FUR. STOP.", { at, res });
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}

await g.finish("scanner alarm");
