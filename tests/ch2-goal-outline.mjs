/**
 * Chapter 2's goals are a dashed outline round the thing, never a circle on the floor (Brian, 2026-12-13: "Chapter 1's rule
 * is that a goal is never a circle on the floor: it is a dashed yellow outline round the thing itself, with a white label").
 * For every Chapter 2 step that glows a goal (the gas stop, the diner, the kitchen), one frame is drawn and:
 *   1. no floor ring is drawn: the older program's ring list is empty, and the frame paints no glowing circle (the
 *      ring's gold glow, shadowBlur on an arc);
 *   2. an outline is drawn round the named thing, the same code as Chapter 1's (src/modules/ch2-goal-outline.js);
 *   3. standing at the goal, the white "VERB · thing" label (the words the step already has) is on screen and inside the
 *      canvas (n.lastCap).
 * Pictures at 390x844 with SSQ_PICS=<folder> (and SSQ_SIDE=before or after, for the file names).
 *   SSQ_PORT_OFFSET=14400 SSQ_SHOTS=$(mktemp -d) node tests/ch2-goal-outline.mjs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep } from "./game-page.mjs";

const PICS = process.env.SSQ_PICS || "";
const SIDE = process.env.SSQ_SIDE || "now";
PICS && mkdirSync(PICS, { recursive: true });

// phase to place, what to set first, the room it is in, the spot that glows, the thing outlined, and the label the step already has
const STEPS = [
  { name: "lot-crate", ph: "g1", room: "gas", id: "crateg", thing: "the crate by the pump", label: "HIDE · crate" },
  { name: "lot-kitchen-door", ph: "back", room: "gas", id: "backd", thing: "the kitchen door", label: "ENTER · kitchen door" },
  { name: "lot-lure-crate", ph: "g6", fill: { fuel: true, has: "" }, room: "gas", id: "lure", thing: "the crate by the ship", label: "HIDE · crate" },
  { name: "diner-counter", ph: "g2", room: "diner", id: "counter", thing: "Gloop at the counter", label: "ASK · for work" },
  { name: "diner-counter-ask", ph: "g4", fill: { has: "", jar: 10 }, room: "diner", id: "counter", thing: "Gloop at the counter", label: "ASK · Gloop" },
  { name: "diner-counter-buy", ph: "g4", fill: { has: "coins", jar: 0 }, room: "diner", id: "counter", thing: "Gloop at the counter", label: "BUY · soup 30" },
  { name: "diner-kitchen-door", ph: "g4", fill: { has: "soup" }, room: "diner", id: "kdoor", thing: "the kitchen door", label: "ENTER · kitchen" },
  { name: "diner-tip-jar", ph: "g6d", fill: { has: "", jar: 30, fuel: false }, room: "diner", id: "jar", thing: "the tip jar", label: "GRAB · tip jar" },
  { name: "diner-exit", ph: "g6d", fill: { has: "coins", jar: 0, fuel: false }, room: "diner", id: "dfront", thing: "the way out", label: "EXIT · the lot" },
  { name: "kitchen-dish-rack", ph: "wash1", fill: { done: 0, held: -1 }, room: "kitchen", id: "rail", thing: "the order window", label: "GRAB · dish" },
  { name: "kitchen-sink", ph: "wash1", fill: { done: 0, held: 1 }, room: "kitchen", id: "sink", thing: "the sink", label: "SCRUB · dish" },
  { name: "kitchen-crate-hide", ph: "g3hide", room: "kitchen", id: "kcrate", thing: "the crate by the door", label: "HIDE · crate" },
  { name: "kitchen-crate-soup", ph: "g4k", fill: { has: "soup" }, room: "kitchen", id: "kcrate", thing: "the crate by the door", label: "LEAVE SOUP · crate", ownLabel: true },
  { name: "kitchen-dish-rack-2", ph: "wash5", fill: { done: 3, held: -1, greasy: false }, room: "kitchen", id: "rail", thing: "the order window", label: "GRAB · dish" },
  { name: "kitchen-mop-pot", ph: "wash5", fill: { done: 3, held: 6, greasy: true, mopN: 0 }, mops: true, room: "kitchen", id: "sink", thing: "the sink", label: "MOP · pot" },
];

const g = await startGame({ port: 9320, name: "ch2-goal-outline" });
const { page, errors } = await g.open("?ch=2", { width: 390, height: 844 });
// spy: every arc drawn with the ring's gold glow on (the old floor ring set shadowColor #ffcf33 and a blur), per frame
await page.evaluate(() => {
  window.__ringArcs = 0;
  const P = CanvasRenderingContext2D.prototype,
    arc = P.arc;
  P.arc = function (...a) {
    if (this.shadowColor === "#ffcf33" && this.shadowBlur > 10 && a[2] > 30) window.__ringArcs++;
    return arc.apply(this, a);
  };
});

for (const s of STEPS) {
  await page.evaluate(
    (s) => {
      const ss = window.__ss;
      Object.assign(ss.ch2, s.fill || {});
      ss.resetTo(s.ph);
      Object.assign(ss.ch2, s.fill || {});
      s.mops && ((ss.ch.mops = true), (ss.op.mo.x = 300), (ss.op.mo.y = 500));
      ss.op.pulse.clear();
      ss.op.pulse.add(s.id);
      ss.op.sq.x = -300; // (the ring and outline do not depend on where he stands; park both away from the thing)
      ss.op.cur = null;
      ss.op.q.length = 0;
      ss.op.live.length = 0;
      ss.op.ctrl = true;
    },
    s,
  );
  for (let i = 0; i < 12; i++) await page.evaluate(() => window.__ss.tick(0.05));
  const r = await page.evaluate((s) => {
    const ss = window.__ss,
      cv = document.querySelector("canvas"),
      cx = cv.getContext("2d");
    // gold (the outline's colour) pixels inside a box of the canvas
    const gold = (b) => {
      const x = Math.max(0, Math.floor(b.x0) - 12), y = Math.max(0, Math.floor(b.y0) - 12);
      const d = cx.getImageData(x, y, Math.min(960, Math.ceil(b.x1) + 12) - x, Math.min(640, Math.ceil(b.y1) + 12) - y).data;
      let k = 0;
      for (let i = 0; i < d.length; i += 4) d[i] > 170 && d[i + 1] > 130 && d[i + 2] < 120 && d[i] - d[i + 2] > 100 && k++;
      return k;
    };
    window.__ringArcs = 0;
    ss.drawFrame();
    ss.drawFrame();
    const all = window.SSQ.ch2Outlines ? window.SSQ.ch2Outlines().filter((o) => o.room === s.room && o.id === s.id) : [],
      out = all.length ? all[all.length - 1] : null,
      rings = ss.rings().length,
      glowArcs = window.__ringArcs,
      withIt = out ? gold(out.box.x0 != null ? out.box : out.box) : 0;
    // the same frame without the goal: the gold that is not the outline (the jar's coins)
    const keep = [...ss.op.pulse];
    ss.op.pulse.clear();
    ss.drawFrame();
    const without = out ? gold(out.box) : 0;
    keep.forEach((k) => ss.op.pulse.add(k));
    ss.drawFrame();
    return { room: ss.op.room, rings, glowArcs, outlines: out, drawnGold: withIt - without, spot: !!ss.spotsNow().find((o) => o && o.id === s.id && o.when !== false) };
  }, s);
  g.check(`${s.name}: in the ${s.room}`, r.room === s.room, r);
  g.check(`${s.name}: the goal spot is live`, r.spot, r);
  g.check(`${s.name}: no floor ring is drawn`, r.rings === 0 && r.glowArcs === 0, r);
  g.check(`${s.name}: an outline is drawn round ${s.thing} (its dashes are on the canvas)`, !!r.outlines && !!r.outlines.box && r.drawnGold >= 40, r);
  PICS && (await page.screenshot({ path: join(PICS, `${s.name}-outline-${SIDE}.png`) }));
  // stand at the goal: the label
  const lab = await page.evaluate(async (s) => {
    const ss = window.__ss,
      sp = ss.spotsNow().find((o) => o && o.id === s.id && o.when !== false);
    if (!sp) return null;
    const who = sp.who === "mo" ? ss.op.mo : ss.op.sq,
      at = sp.at ? { x: sp.x != null ? sp.x : sp.at[0], y: sp.y != null ? sp.y : sp.at[1] } : { x: sp.x, y: sp.y };
    who.x = at.x;
    who.y = at.y;
    for (let i = 0; i < 6; i++) ss.tick(0.05);
    ss.op.lastCap = null;
    ss.drawFrame();
    const cap = ss.op.lastCap;
    return { cap: cap && cap.text, box: cap && cap.box, act: ss.op.act && ss.op.act.verb + " · " + ss.op.act.cap };
  }, s);
  // (LEAVE SOUP is the one step whose words the game paints on a note over the crate itself, 25-capture.js: the action's name is the label)
  s.ownLabel
    ? g.check(`${s.name}: the step offers "${s.label}"`, !!lab && lab.act === s.label, lab)
    : (g.check(`${s.name}: label "${s.label}" is on screen`, !!lab && lab.cap === s.label, lab),
      g.check(`${s.name}: the label is inside the canvas`, !!lab && !!lab.box && lab.box.x0 >= 0 && lab.box.y0 >= 0 && lab.box.x1 <= 960 && lab.box.y1 <= 640, lab));
  PICS && (await page.evaluate(() => {}), await page.screenshot({ path: join(PICS, `${s.name}-label-${SIDE}.png`) }));
}
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("ch2-goal-outline");
