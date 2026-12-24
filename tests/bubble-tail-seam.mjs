/**
 * No line across a speech bubble's tail (Brian 2026-12-10: "get rid of line in speech bubble"; 2026-12-12: "an overall
 * audit on speech bubbles, because there's a lot of places where it still has the kind of artifact underneath the
 * words on the speech bubble").
 *
 * The artifact: where the tail joins the bubble, the bubble's own outline (4 px wide, 2 px each side of the edge) ran
 * across the tail's mouth. The seam patch that covers it reached only 1.5 px past the edge, so about half a pixel of
 * dark line stayed. The patch now reaches lw / 2 + 1.2, derived from the line width.
 *
 * What it checks:
 *   1. Source: no ssTail copy (pieces/*.html, ship/*.html, ship/characters.js, side-games/, hit-balloon.html) and not
 *      the engine's bubble-tail.js still has the old fixed `o = 1.5` seam.
 *   2. Engine (src/modules/bubble-tail.js, as built into index.html): a bubble is drawn the way the game draws it
 *      (white, whisper dashed #f6f7fb, song pink #ffe3f1; outline 4 or 3) and its tail leaves each of the four sides,
 *      at device scale 2 and 3. The pixel band across the tail's mouth (the outline's width, between the tail's inner
 *      edges) holds the bubble's own fill and no outline-coloured pixel. A whisper or song bubble keeps its own fill
 *      there (no white patch on a non-white bubble).
 *   3. Engine, in the game: real Chapter 1 bubbles (the escape talk at home), read from the game's own canvas.
 *   4. Every piece and ship page that draws a tailed bubble: the page's own ssBubble is called on a canvas at device
 *      scale 2 and 3, with the head below, above, left and right of the bubble, and the same band is read.
 *   SSQ_PORT_OFFSET=70 node tests/bubble-tail-seam.mjs
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root } from "./game-page.mjs";

const { tailPlan } = await import(pathToFileURL(join(root, "src", "modules", "bubble-tail.js")).href);
const g = await startGame({ port: 9830, name: "bubble-tail-seam" });
let totalBad = 0;
const fails = [];
const tally = (label, bad, detail) => {
  totalBad += bad;
  g.check(label, bad === 0, detail);
  if (bad) fails.push(label + " (" + bad + ")");
};

// ---- 1. source: no copy keeps the old seam
const files = [];
for (const d of ["pieces", "ship", "side-games"]) for (const f of readdirSync(join(root, d))) if (/\.(html|js)$/.test(f)) files.push(d + "/" + f);
files.push("hit-balloon.html", "src/modules/bubble-tail.js");
const oldSeam = [];
let copies = 0;
for (const f of files) {
  const src = readFileSync(join(root, f), "utf8");
  for (const m of src.matchAll(/function (ssTail|drawBubbleTail)\b[\s\S]*?\n\}/g)) {
    copies++;
    if (/\bo = 1\.5\b/.test(m[0])) oldSeam.push(f + ":" + m[1]);
  }
}
g.check("source: the check found the tail copies (21 pages and the engine)", copies >= 22, copies);
tally("source: no ssTail copy still has the old `o = 1.5` seam", oldSeam.length, oldSeam);

// ---- the band across a tail's mouth, read in the page: pixels that differ from the bubble's fill
const BAND = `
  window.__band = function (cv, dsf, b, base, side, lw, fill) {
    const want = [1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16));
    const horiz = side === 'bottom' || side === 'top'; // the edge runs along x
    const edge = side === 'bottom' ? b.y + b.h : side === 'top' ? b.y : side === 'right' ? b.x + b.w : b.x;
    const half = 4, reach = lw / 2 + 1; // between the tail's inner edges (its sides start 10 out), across the outline and a pixel more
    const x0 = Math.floor((horiz ? base.x - half : edge - reach) * dsf), x1 = Math.ceil((horiz ? base.x + half : edge + reach) * dsf);
    const y0 = Math.floor((horiz ? edge - reach : base.y - half) * dsf), y1 = Math.ceil((horiz ? edge + reach : base.y + half) * dsf);
    const d = cv.getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data;
    let bad = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      n++;
      if (Math.max(Math.abs(d[i] - want[0]), Math.abs(d[i + 1] - want[1]), Math.abs(d[i + 2] - want[2])) > 12) bad++;
    }
    return { bad, n };
  };`;

const SIDES = [
  { side: "bottom", head: { x0: 230, y0: 250, x1: 270, y1: 286 }, at: [150, 100] },
  { side: "top", head: { x0: 230, y0: 20, x1: 270, y1: 56 }, at: [150, 150] },
  { side: "right", head: { x0: 450, y0: 130, x1: 490, y1: 166 }, at: [90, 100] },
  { side: "left", head: { x0: 20, y0: 130, x1: 60, y1: 166 }, at: [200, 100] },
];

// ---- 2. engine, as built
{
  const { ctx, page, errors } = await g.open("?debug=1", { width: 390, height: 844 });
  await page.evaluate(BAND);
  const KINDS = [
    { name: "speech white, outline 4", fill: "#ffffff", lw: 4, dash: false, r: 18 },
    { name: "small speech white, outline 3", fill: "#ffffff", lw: 3, dash: false, r: 18 },
    { name: "whisper dashed #f6f7fb", fill: "#f6f7fb", lw: 3, dash: true, r: 18 },
    { name: "song pink #ffe3f1", fill: "#ffe3f1", lw: 4, dash: false, r: 26 },
  ];
  for (const dsf of [2, 3])
    for (const K of KINDS) {
      let bad = 0;
      const per = [];
      for (const S of SIDES) {
        const b = { x: S.at[0], y: S.at[1], w: 200, h: 70 };
        const plan = tailPlan(b, S.head);
        const r = await page.evaluate(
          (K, b, target, dsf, side, base) => {
            const cv = document.createElement("canvas");
            cv.width = 520 * dsf;
            cv.height = 360 * dsf;
            const c = cv.getContext("2d");
            c.scale(dsf, dsf);
            c.fillStyle = "#cfd8e3";
            c.fillRect(0, 0, 520, 360);
            c.beginPath();
            c.roundRect(b.x, b.y, b.w, b.h, K.r);
            c.fillStyle = K.fill;
            c.fill();
            K.dash && c.setLineDash([4, 6]);
            c.lineWidth = K.lw;
            c.strokeStyle = "#1e2430";
            c.stroke();
            c.setLineDash([]);
            const t = window.SSQ.drawBubbleTail(c, b, target, "speech", K.fill, "#1e2430", K.lw);
            const out = window.__band(cv, dsf, b, base, side, K.lw, K.fill);
            out.side = t && t.side;
            return out;
          },
          K, b, S.head, dsf, S.side, plan.base
        );
        bad += r.bad + (r.side === S.side ? 0 : 1000);
        per.push(S.side + ":" + r.bad + "/" + r.n);
      }
      tally(`engine, scale ${dsf}: ${K.name}: no outline pixel across the tail mouth on any side`, bad, per);
    }
  g.check("engine: no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---- 3. engine, in the game: real bubbles on the game's own canvas (960x640, scale 1)
{
  const { ctx, page, errors } = await g.open("?beat=escape:cal", { width: 375, height: 812 });
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await page.evaluate(BAND);
  const reads = await page.evaluate(async () => {
    const { tailPlan } = await import("/src/modules/bubble-tail.js");
    const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-escape"), res = [];
    const cv = [...document.querySelectorAll("canvas")].find((c) => c.width === 960);
    for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length); i++) ss.tick(0.05);
    Object.assign(n.mo, { x: 300, y: 560, f: 1 });
    Object.assign(n.sq, { x: 330, y: 470, f: -1 });
    const cal = ((B.spots && B.spots()) || []).find((s) => /calendar/.test(s.id || "") || /calendar/.test(s.cap || ""));
    cal && cal.f && cal.f();
    for (let i = 0; i < 2000 && !(n.ctrl && !n.cur && !n.q.length && i > 10); i++) {
      Object.assign(n.mo, { x: 300, y: 560 });
      Object.assign(n.sq, { x: 330, y: 470 });
      ss.tick(0.05);
      ss.drawFrame();
      const b = ss.lastBubble;
      if (n.cur && n.cur.k === "bub" && b && b.target && b.tail && !(b.tail.circles && b.tail.circles.length) && !res.some((q) => q.text === b.text)) {
        const rect = { x: b.x, y: b.y, w: b.w, h: b.h }, pl = tailPlan(rect, b.target);
        const r = window.__band(cv, 1, rect, pl.base, pl.side, 4, "#ffffff");
        res.push({ text: b.text, side: pl.side, bad: r.bad, n: r.n });
      }
      if (n.cur && n.cur.k === "bub") ss.opTap();
    }
    return res;
  });
  g.check("game: real speech bubbles with a pointed tail were drawn (at least 3)", reads.length >= 3, reads);
  tally("game: a real Chapter 1 bubble's tail mouth has no outline pixel (canvas pixels)", reads.reduce((s, r) => s + r.bad, 0), reads.map((r) => r.text.slice(0, 16) + ":" + r.side + ":" + r.bad));
  g.check("game: no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---- 4. every piece and ship page with a tailed bubble
{
  const { ctx, page } = await g.open("?debug=1", { width: 390, height: 844 });
  const origin = new URL(page.url()).origin;
  const pages = [];
  for (const d of ["pieces", "ship"]) for (const f of readdirSync(join(root, d)).filter((f) => f.endsWith(".html"))) if (/function ssTail\b/.test(readFileSync(join(root, d, f), "utf8"))) pages.push(d + "/" + f);
  g.check("pages: found the pages that draw a tailed bubble (6 pieces, 15 ship pages)", pages.length >= 21, pages.length);
  for (const f of pages) {
    const pageErrors = [];
    const onErr = (e) => pageErrors.push(String(e.message || e));
    page.on("pageerror", onErr);
    await page.goto(origin + "/" + f + (f.startsWith("ship/") ? "?host=1" : ""), { waitUntil: "domcontentloaded" });
    await new Promise((r) => setTimeout(r, 350));
    page.off("pageerror", onErr);
    await page.evaluate(BAND);
    let bad = 0;
    const per = [];
    for (const dsf of [2, 3])
      for (const S of SIDES)
        for (const small of [false, true]) {
          if (small && S.side !== "bottom") continue;
          const r = await page.evaluate(
            (S, dsf, small) => {
              const cv = document.createElement("canvas");
              cv.width = 520 * dsf;
              cv.height = 360 * dsf;
              const c = cv.getContext("2d");
              c.scale(dsf, dsf);
              c.fillStyle = "#cfd8e3";
              c.fillRect(0, 0, 520, 360);
              let cap = null;
              const orig = window.ssTail;
              window.ssTail = function (ctx2, b, t, fill, lw) {
                const out = orig.apply(this, arguments);
                cap = { b: { ...b }, out, lw };
                return out;
              };
              try {
                window.ssBubble(c, { text: "Hello there, friend", who: small ? "sq" : "mops", head: S.head, W: 520, H: 360, small, at: () => ({ x: S.at[0], y: S.at[1] }) });
              } finally {
                window.ssTail = orig;
              }
              if (!cap) return { missing: true };
              const r = window.__band(cv, dsf, cap.b, cap.out.base, cap.out.side, cap.lw, "#ffffff");
              r.side = cap.out.side;
              return r;
            },
            S, dsf, small
          );
          if (r.missing) {
            bad += 1000;
            per.push(S.side + " no tail drawn");
          } else {
            bad += r.bad + (r.side === S.side ? 0 : 1000);
            r.bad && per.push(`x${dsf} ${S.side}${small ? " small" : ""}: ${r.bad}/${r.n}`);
          }
        }
    tally(`${f}: no outline pixel across the tail mouth (scale 2 and 3, four sides)`, bad, per.slice(0, 4));
    g.check(`${f}: no page errors while loading`, pageErrors.length === 0, pageErrors);
  }
  await ctx.close();
}


// ---- 5. the cutaway bubbles' own drawing (src/modules/tv-story-art.js bubble(): the TV story, the bedtime story, the egg pictures)
{
  const { ctx, page, errors } = await g.open("?debug=1", { width: 390, height: 844 });
  await page.evaluate(BAND);
  let bad = 0;
  const per = [];
  for (const dsf of [2, 3])
    for (const named of [false, true]) {
      const r = await page.evaluate(
        async (dsf, named) => {
          const { bubble } = await import("/src/modules/tv-story-art.js");
          const cv = document.createElement("canvas");
          cv.width = 960 * dsf;
          cv.height = 400 * dsf;
          const c = cv.getContext("2d");
          c.scale(dsf, dsf);
          c.fillStyle = "#cfd8e3";
          c.fillRect(0, 0, 960, 400);
          const engine = { text: (t, x, y, size, color, align, weight) => ((c.font = (weight || 800) + " " + size + "px system-ui, sans-serif"), (c.fillStyle = color), (c.textAlign = align || "center"), (c.textBaseline = "middle"), t && c.fillText(t, x, y)) };
          const b = bubble(c, engine, "Hello there, my friend", 480, 300, 26, 300, named ? "Mops" : "", "#2bc48a", 20);
          const w = b.x1 - b.x0, mid = Math.min(Math.max(480, b.x0 + 24), b.x0 + w - 24);
          return window.__band(cv, dsf, { x: b.x0, y: b.y0, w, h: b.y1 - b.y0 }, { x: mid, y: b.y1 }, "bottom", 4, "#ffffff");
        },
        dsf, named
      );
      bad += r.bad;
      r.bad && per.push(`x${dsf}${named ? " named" : ""}: ${r.bad}/${r.n}`);
    }
  tally("tv-story-art bubble (cutaways): no outline pixel across the tail mouth (scale 2 and 3)", bad, per);
  g.check("tv-story-art: no page errors", errors.length === 0, errors);
  await ctx.close();
}


// ---- 6. Hit Balloon's own bubble (hit-balloon.html drawIsfredBubble): the tail's moveTo calls are recorded to find the mouth
{
  const { ctx, page } = await g.open("?debug=1", { width: 960, height: 640 });
  const origin = new URL(page.url()).origin;
  let bad = 0;
  const per = [];
  for (const dsf of [2, 3]) {
    await page.setViewport({ width: 960, height: 640, deviceScaleFactor: dsf });
    await page.evaluateOnNewDocument(() => {
      if (window.__mvOn) return;
      window.__mvOn = true;
      const mv = CanvasRenderingContext2D.prototype.moveTo;
      window.__mv = [];
      CanvasRenderingContext2D.prototype.moveTo = function (x, y) {
        window.__mv.push([x, y]);
        window.__mv.length > 400 && window.__mv.shift();
        return mv.call(this, x, y);
      };
    });
    const open = new Map();
    page.on("request", (r) => open.set(r, r.url().slice(0, 100))).on("requestfinished", (r) => open.delete(r)).on("requestfailed", (r) => open.delete(r));
    try {
      await page.goto(origin + "/hit-balloon.html?shot=1", { waitUntil: "networkidle0" });
    } catch (e) {
      console.log("DIAG dsf", dsf, "unfinished:", JSON.stringify([...open.values()]));
      console.log("DIAG state:", await Promise.race([page.evaluate(() => `${location.pathname} ${document.readyState} HB=${!!window.__HB}`), new Promise((r) => setTimeout(() => r("page does not answer"), 20000))]));
      throw e;
    }
    await page.waitForFunction(() => window.__HB && window.__HB.PAW_Y);
    await page.evaluate(BAND);
    await page.evaluate(() => window.__HB.pressButton());
    await new Promise((r) => setTimeout(r, 1500));
    const r = await page.evaluate((dsf) => {
      const mv = window.__mv;
      for (let i = mv.length - 1; i > 0; i--)
        if (mv[i][0] === mv[i - 1][0] && Math.abs(mv[i][1] - mv[i - 1][1] - 1) < 1e-6) {
          const base = { x: mv[i][0] + 22, y: mv[i][1] };
          return window.__band(document.querySelector("canvas"), dsf, { x: base.x - 100, y: base.y - 50, w: 200, h: 50 }, base, "bottom", 5, "#fffdf8");
        }
      return null;
    }, dsf);
    bad += r ? r.bad : 1000;
    per.push(`x${dsf}: ${r ? r.bad + "/" + r.n : "mouth not found"}`);
  }
  tally("hit-balloon.html Isfred bubble: no outline pixel across the tail mouth (scale 2 and 3)", bad, per);
  await ctx.close();
}


// ---- 7. Checkers' own end-card bubble (ship/checkers.html drawEnd): the tail's path calls are recorded to find the mouth
{
  const { ctx, page } = await g.open("?debug=1", { width: 390, height: 844 });
  const origin = new URL(page.url()).origin;
  let bad = 0;
  const per = [];
  for (const dsf of [2, 3]) {
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: dsf });
    await page.evaluateOnNewDocument(() => {
      if (window.__pcOn) return;
      window.__pcOn = true;
      const P = CanvasRenderingContext2D.prototype, mv = P.moveTo, ln = P.lineTo;
      window.__pc = [];
      const rec = (k, x, y) => (window.__pc.push([k, x, y]), window.__pc.length > 600 && window.__pc.shift());
      P.moveTo = function (x, y) { rec("m", x, y); return mv.call(this, x, y); };
      P.lineTo = function (x, y) { rec("l", x, y); return ln.call(this, x, y); };
      window.SHIP_DEBUG = true;
    });
    await page.goto(origin + "/ship/checkers.html", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.getElementById("game") && document.getElementById("game").__checkers, { timeout: 8000 }).catch(() => {});
    await page.evaluate(BAND);
    const r = await page.evaluate((dsf) => {
      const cv = document.getElementById("game"), api = cv && cv.__checkers;
      if (!api) return null;
      api._S.mode = "one";
      api._S.result = { winner: 1, points: 0, mode: "one" };
      api._S.screen = "end";
      api._S.endShownAt = performance.now();
      return new Promise((ok) => setTimeout(() => {
        const pc = window.__pc;
        for (let i = pc.length - 3; i >= 0; i--) {
          const [a, b, c] = [pc[i], pc[i + 1], pc[i + 2]];
          if (a[0] === "m" && b[0] === "l" && c[0] === "l" && Math.abs(b[1] - a[1] - 10) < 1e-6 && Math.abs(c[1] - a[1] - 20) < 1e-6 && Math.abs(c[2] - a[2]) < 1e-6 && b[2] - a[2] > 10 && b[2] - a[2] < 20) {
            const base = { x: b[1], y: b[2] - 14 };
            return ok(window.__band(cv, dsf, { x: base.x - 100, y: base.y - 40, w: 200, h: 40 }, base, "bottom", 4, "#ffffff"));
          }
        }
        ok(null);
      }, 400));
    }, dsf);
    bad += r ? r.bad : 1000;
    per.push(`x${dsf}: ${r ? r.bad + "/" + r.n : "mouth not found"}`);
  }
  tally("ship/checkers.html end-card bubble: no outline pixel across the tail mouth (scale 2 and 3)", bad, per);
  await ctx.close();
}

console.log(`\nOutline-coloured pixels across tail mouths: ${totalBad}. Failing places: ${fails.length}${fails.length ? "\n  " + fails.join("\n  ") : ""}`);
await g.finish("bubble-tail-seam");
