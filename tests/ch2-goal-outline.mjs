/**
 * Chapter 2's goals are a dashed outline round the thing, never a circle on the floor (Brian, 2026-12-13), and nothing else:
 * no white words beside it, Chapter 1's rule (Brian, 2026-11-27, src/modules/cap-place.js; Chapter 2 since 2026-12-23).
 * For every Chapter 2 step that glows a goal (the gas stop, the diner, the kitchen), one frame is drawn and:
 *   1. no floor ring is drawn: the older program's ring list is empty, and the frame paints no glowing circle (the
 *      ring's gold glow, shadowBlur on an arc);
 *   2. an outline is drawn round the named thing, the same code as Chapter 1's (src/modules/ch2-goal-outline.js);
 *   3. standing at the goal, no "VERB · thing" label is drawn in the picture (n.lastCap), and the big action button on
 *      the page reads exactly those words;
 *   4. the outline is outside the thing on every side (Rusty's feet, the whole kitchen door).
 * Then every checkpoint of the chapter: one goal is outlined at a time, and it is the one the chip names.
 * Pictures at 390x844 with SSQ_PICS=<folder> (and SSQ_SIDE=before or after, for the file names).
 *   SSQ_PORT_OFFSET=14400 SSQ_SHOTS=$(mktemp -d) node tests/ch2-goal-outline.mjs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep } from "./game-page.mjs";

const PICS = process.env.SSQ_PICS || "";
const SIDE = process.env.SSQ_SIDE || "now";
PICS && mkdirSync(PICS, { recursive: true });

// phase to place, what to set first, the room it is in, the spot that glows, the thing outlined, and the words on the action button
const STEPS = [
  { name: "lot-crate", ph: "g1", room: "gas", id: "crateg", thing: "the crate by the pump", label: "HIDE · crate" },
  { name: "lot-diner-door", ph: "g1", hide: true, room: "gas", id: "ddoor", thing: "the diner's front door", label: "ENTER · diner door", whole: { x0: 264, x1: 336, y0: 290, y1: 380 } },
  { name: "lot-rusty", ph: "g6", fill: { fuel: false, has: "coins", jar: 0 }, room: "gas", id: "rusty", thing: "Rusty", label: "GIVE · coins", rusty: true },
  { name: "lot-kitchen-door", ph: "back", room: "gas", id: "backd", thing: "the kitchen door", label: "ENTER · kitchen door", whole: { x0: 31, x1: 139, y0: 300, y1: 380 } },
  { name: "lot-lure-crate", ph: "g6", fill: { fuel: true, has: "" }, room: "gas", id: "lure", thing: "the crate by the ship", label: "HIDE · crate" },
  { name: "diner-counter", ph: "g2", room: "diner", id: "counter", thing: "Gloop at the counter", label: "ASK · for work" },
  { name: "diner-counter-ask", ph: "g4", fill: { has: "", jar: 10 }, room: "diner", id: "counter", thing: "Gloop at the counter", label: "ASK · Gloop" },
  { name: "diner-counter-buy", ph: "g4", fill: { has: "coins", jar: 0 }, room: "diner", id: "counter", thing: "Gloop at the counter", label: "BUY · soup 30" },
  { name: "diner-kitchen-door", ph: "g4", fill: { has: "soup" }, room: "diner", id: "kdoor", thing: "the kitchen door", label: "ENTER · kitchen" },
  { name: "diner-tip-jar", ph: "g6d", fill: { has: "", jar: 30, fuel: false }, room: "diner", id: "jar", thing: "the tip jar", label: "GRAB · tip jar" },
  { name: "diner-exit", ph: "g6d", fill: { has: "coins", jar: 0, fuel: false }, room: "diner", id: "dfront", thing: "the way out", label: "EXIT · the lot" },
  { name: "kitchen-dish-rack", ph: "wash1", fill: { done: 0, held: -1 }, room: "kitchen", id: "rail", thing: "the dirty plates", label: "GRAB · dish", whole: { x0: 678, x1: 726, y0: 283, y1: 313 } },
  { name: "kitchen-sink", ph: "wash1", fill: { done: 0, held: 1 }, room: "kitchen", id: "sink", thing: "the sink", label: "SCRUB · dish" },
  { name: "kitchen-crate-hide", ph: "g3hide", room: "kitchen", id: "kcrate", thing: "the crate by the door", label: "HIDE · crate" },
  { name: "kitchen-crate-soup", ph: "g4k", fill: { has: "soup" }, room: "kitchen", id: "kcrate", thing: "the crate by the door", label: "LEAVE SOUP · crate" },
  { name: "kitchen-dish-rack-2", ph: "wash5", fill: { done: 3, held: -1, greasy: false }, room: "kitchen", id: "rail", thing: "the dirty plates", label: "GRAB · dish", whole: { x0: 678, x1: 726, y0: 283, y1: 313 } },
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
      s.hide && (ss.spotsNow().find((o) => o && o.id === "crateg").f(), ss.drain());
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
    // how far gold reaches left, right, up and down of the thing's own box, in a band 4 to 22 px outside it
    const t = s.rusty ? { x0: ss.ch2.rust.x - 30, x1: ss.ch2.rust.x + 30, y0: 470 - 64 * 2.1, y1: 470 + 14 * 2.1 } : s.whole;
    const mid = t && [(t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2],
      band = t && { left: [t.x0 - 22, mid[1] - 20, 18, 40], right: [t.x1 + 4, mid[1] - 20, 18, 40], top: [mid[0] - 20, t.y0 - 22, 40, 19], bottom: [mid[0] - 20, t.y1 + 3, 40, 19] },
      sides = {};
    for (const k in band || {}) {
      const d = cx.getImageData(...band[k].map(Math.round)).data;
      sides[k] = 0;
      for (let i = 0; i < d.length; i += 4) d[i] > 170 && d[i + 1] > 130 && d[i + 2] < 120 && d[i] - d[i + 2] > 100 && sides[k]++;
    }
    return { sides, room: ss.op.room, rings, glowArcs, outlines: out, drawnGold: withIt - without, spot: !!ss.spotsNow().find((o) => o && o.id === s.id && o.when !== false) };
  }, s);
  g.check(`${s.name}: in the ${s.room}`, r.room === s.room, r);
  g.check(`${s.name}: the goal spot is live`, r.spot, r);
  g.check(`${s.name}: no floor ring is drawn`, r.rings === 0 && r.glowArcs === 0, r);
  g.check(`${s.name}: an outline is drawn round ${s.thing} (its dashes are on the canvas)`, !!r.outlines && !!r.outlines.box && r.drawnGold >= 40, r);
  (s.whole || s.rusty) && g.check(`${s.name}: the line is outside ${s.thing} on all four sides`, Object.values(r.sides).length === 4 && Object.values(r.sides).every((k) => k >= 15), r.sides);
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
  g.check(`${s.name}: no words are drawn beside the thing (the gold line alone)`, !!lab && !lab.cap, lab);
  await sleep(200);
  const btn = await page.evaluate(() => {
    const el = document.querySelector('[role="button"]');
    return el && { text: el.innerText.replace(/\s+/g, " ").trim(), aria: el.getAttribute("aria-label") };
  });
  g.check(`${s.name}: the big button reads "${s.label}"`, !!btn && btn.text === s.label && btn.aria === s.label, btn);
  PICS && (await page.evaluate(() => {}), await page.screenshot({ path: join(PICS, `${s.name}-label-${SIDE}.png`) }));
}
// One goal at a time, at every checkpoint, and it is the thing the chip is about.
const ONE = [
  ["g1", {}, "crateg", /crate/],
  ["back", {}, "backd", /KITCHEN door/],
  ["g2", {}, "counter", /counter/],
  ["wash1", { done: 0, held: -1 }, "rail", /dishes/],
  ["g3hide", {}, "kcrate", /crate/],
  ["g4", { jar: 30, has: "" }, "jar", /tip jar/],
  ["g4", { jar: 0, has: "coins" }, "counter", /counter/],
  ["g4", { jar: 0, has: "soup" }, "kdoor", /kitchen door/],
  ["g4k", { has: "soup" }, "kcrate", /crate/],
  ["wash5", { done: 3, held: -1, greasy: false }, "rail", /dishes/],
  ["g6d", { jar: 30, has: "", fuel: false }, "jar", /tip jar/],
  ["g6", { jar: 0, has: "coins", fuel: false }, "rusty", /Rusty/],
  ["g6", { has: "", fuel: true }, "lure", /lure/],
];
const lit = () => {
  const ss = window.__ss,
    n = ss.op;
  const live = new Set(ss.spotsNow().filter((o) => o && o.when !== false).map((o) => o.id));
  return { goals: [...n.pulse].filter((id) => live.has(id)), chip: window.__ss.CH2_CHIPS[ss.ch2ChipKey()] || "" };
};
for (const [ph, fill, id, words] of ONE) {
  await page.evaluate((ph, fill) => {
    const ss = window.__ss, n = ss.op;
    Object.assign(ss.ch2, { held: -1, greasy: false }, fill);
    ss.swapTo(false);
    n.pulse.clear();
    ss.resetTo(ph);
    Object.assign(ss.ch2, fill);
    n.q.length = 0;
    n.cur = null;
    n.ctrl = true;
  }, ph, fill);
  const r = await page.evaluate(lit);
  g.check(`${ph} ${JSON.stringify(fill)}: one goal is outlined, the one the chip names`, r.goals.length === 1 && r.goals[0] === id && words.test(r.chip), r);
}
// played, not placed: Mops comes out front to the jar and to Gloop (both were lit at once before 2026-12-23)
const played = await page.evaluate((litSrc) => {
  const lit = (0, eval)("(" + litSrc + ")"),
    ss = window.__ss,
    n = ss.op;
  Object.assign(ss.ch2, { jar: 30, has: "", held: -1, greasy: false });
  n.pulse.clear();
  ss.resetTo("g3hide");
  for (const b of ss.ch2.bots) b.x = b.hx;
  ss.spotsNow().find((o) => o && o.id === "kcrate").f();
  ss.drain();
  const front = lit();
  ss.spotsNow().find((o) => o && o.id === "jar" && o.when !== false).f();
  return { front, coins: lit() };
}, lit.toString());
g.check("Mops out front: only the tip jar is outlined, then only Gloop", played.front.goals.join() === "jar" && played.coins.goals.join() === "counter", played);
// played: Mops walks out to the lot with the coins, Rusty is outlined, and once he has them nothing of his is
await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op;
  n.pulse.clear();
  Object.assign(ss.ch2, { jar: 0, has: "coins", fuel: false });
  ss.resetTo("g6d");
  Object.assign(ss.ch2, { jar: 0, has: "coins" });
  n.q.length = 0;
  n.cur = null;
  n.ctrl = true;
  n.pulse.clear();
  ss.spotsNow().find((o) => o && o.verb === "EXIT" && o.when !== false).f();
  for (let i = 0; i < 200 && !(n.room === "gas" && n.ctrl); i++) ss.tick(0.05);
});
const out = await page.evaluate(lit);
const paid = await page.evaluate(() => (window.__ss.spotsNow().find((o) => o && o.id === "rusty" && o.when !== false).f(), window.__ss.drain(), [...window.__ss.op.pulse]));
g.check("Mops walks out with the coins: Rusty is outlined, and no longer once he is paid", out.goals.join() === "rusty" && !paid.includes("rusty"), { out, paid });
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("ch2-goal-outline");
