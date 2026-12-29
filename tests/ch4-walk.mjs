/**
 * Walks a Chapter 4 piece from its first line to its last and looks at every moment that waits for the player. Not a suite itself.
 * It reads what is really drawn: each person's box is measured from the pixels the game's own drawing leaves on an empty canvas,
 * and a bubble's box is the one the bubble drawing returns. Used by tests/ch4-look.mjs.
 *   const w = await walkPiece(g, "ch4-stand", { width: 390, height: 844 }, async (page, m) => { ... });
 */
import { sleep } from "./game-page.mjs";

export const CH4_PIECES = { searchlight: "__sl", "ch4-stand": "__st", "ch4-slip": "__vn", "ch4-house": "__hs", "ch4-reunion": "__ru", "ch4-end": "__te" };

// Runs in the piece's own window: records one frame's people, bubbles and words.
function recorder(w) {
  if (w.__look) return;
  const L = (w.__look = { on: false, people: [], bubbles: [], texts: [] });
  const box = (ctx, draw) => {
    const c = w.document.createElement("canvas");
    c.width = ctx.canvas.width + 800;
    c.height = ctx.canvas.height + 800;
    const q = c.getContext("2d", { willReadFrequently: true }), m = ctx.getTransform(), dpr = ctx.canvas.width / w.innerWidth;
    q.setTransform(m.a, m.b, m.c, m.d, m.e + 400, m.f + 400);
    draw(q);
    const d = q.getImageData(0, 0, c.width, c.height).data;
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 120) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return x1 < 0 ? null : { x: (x0 - 400) / dpr, y: (y0 - 400) / dpr, w: (x1 - x0 + 1) / dpr, h: (y1 - y0 + 1) / dpr };
  };
  for (const [fn, who] of [["drawSquatch", "squatch"], ["drawSquatchPose", "squatch"], ["drawMops", "mops"]]) {
    const orig = w[fn];
    if (typeof orig !== "function") continue;
    w[fn] = function (ctx, x, y, size, mood, more) {
      if (L.on && ctx.canvas.isConnected) L.people.push({ who, size, mood: String(mood), box: box(ctx, (q) => orig(q, x, y, size, mood, more)) });
      return orig.call(this, ctx, x, y, size, mood, more);
    };
  }
  const sb = w.ssBubble;
  if (typeof sb === "function") w.ssBubble = function (ctx, o) {
    const r = sb.call(this, ctx, o);
    if (L.on) L.bubbles.push({ text: o.text, who: o.who || o.name || "", head: o.head, box: { x: r.x, y: r.y, w: r.w, h: r.h } });
    return r;
  };
  const ft = w.CanvasRenderingContext2D.prototype.fillText;
  w.CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
    if (L.on) L.texts.push(String(t));
    return ft.call(this, t, ...r);
  };
}

/** What is on screen now: people (tallest last), bubbles, goal, its rectangles, words. */
export const look = (page, hook) =>
  page.evaluate(async (hook, src) => {
    const w = document.getElementById("ssq-piece").contentWindow;
    new Function("w", `(${src})(w)`)(w);
    const a = w[hook], L = w.__look;
    Object.assign(L, { people: [], bubbles: [], texts: [] });
    L.on = true;
    if (a.tick) a.tick(0);
    else await new Promise((ok) => w.requestAnimationFrame(() => w.requestAnimationFrame(ok)));
    L.on = false;
    const r = a.rects(), S = a.S || {};
    return {
      W: w.innerWidth, H: w.innerHeight, goal: (a.core && a.core.goal && a.core.goal()) || "", rects: r, labels: (a.labels && a.labels()) || {},
      step: S.step, people: L.people, bubbles: L.bubbles, texts: [...new Set(L.texts)], faces: (a.faces && a.faces()) || [], chip: !!(a.U && a.U.chipUp),
    };
  }, hook, recorder.toString());

/** Runs the piece's clock (its own rules, faster than real time) until something waits for the player, then lets walking stop. */
const settle = (page, hook) =>
  page.evaluate((hook) => {
    const f = document.getElementById("ssq-piece"), a = f && f.contentWindow[hook];
    if (!a) return "";
    if (!a.tick) return a.rects().next ? "next" : a.rects().go ? "go" : "";
    for (let i = 0; i < 1200; i++) {
      const r = a.rects(), goal = a.core && a.core.goal && a.core.goal();
      if (r.next || (goal && r[goal])) {
        for (let j = 0; j < 40; j++) a.tick(0.05);
        const q = a.rects(), again = a.core && a.core.goal && a.core.goal();
        if (q.next) return "next";
        if (again && q[again]) return again;
      }
      a.tick(0.05);
      if (!document.getElementById("ssq-piece")) return "";
    }
    return "";
  }, hook);

export async function openPiece(g, id, size, scale = 1) {
  const run = await g.open(`?piece=${id}`, size, async (p) => p.setViewport({ ...size, deviceScaleFactor: scale, isMobile: true, hasTouch: true }));
  const hook = CH4_PIECES[id];
  for (let i = 0; i < 100; i++) {
    if (await run.page.evaluate((h) => { const f = document.getElementById("ssq-piece"); return !!(f && f.contentWindow && f.contentWindow[h]); }, hook)) break;
    await sleep(100);
  }
  return { ...run, hook };
}

/** Opens the piece, stops at every line, picture and must-do step, calls seen(page, moment), and goes on. Returns the moments. */
export async function walkPiece(g, id, size, seen = null, scale = 1) {
  const { ctx, page, hook, errors } = await openPiece(g, id, size, scale);
  const out = [];
  for (let n = 0; n < 60; n++) {
    const at = await settle(page, hook);
    if (!at || !(await page.evaluate(() => !!document.getElementById("ssq-piece")))) break;
    const m = { n, at, ...(await look(page, hook)) };
    out.push(m);
    seen && (await seen(page, m));
    await page.evaluate((hook, at) => document.getElementById("ssq-piece").contentWindow[hook].click(at), hook, at);
    await sleep(60);
  }
  await ctx.close();
  return Object.assign(out, { errors });
}
