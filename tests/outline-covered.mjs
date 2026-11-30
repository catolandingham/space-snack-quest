/**
 * The goal outline is covered by the real pixels of anyone standing in front of the thing, and only of them (CLAUDE.md; Brian
 * 2026-11-29, his phone: the TOYS box's yellow line was drawn over Squatch standing in front of it, and a read-only sweep found five
 * more: the Day 2 morning lunch bag, the lunch sneak's hallway door, the loading bay's plant, the evening's snack counter and the
 * party's plant). One rule: drawn-bounds.js peopleInFront, against each thing's OWN foot line (where it meets the floor: a flat rect's
 * bottom, or the lowest row of the thing's own pixels; bridge.js drawGoalOutline), a few pixels of give (FRONT_TOL), no slack
 * beyond that. At each of the moments Squatch (then Mops) is stood with his feet at the thing's foot line or just below it: the frame
 * is drawn with and without the line (control off), and the line's pixels on his own drawn pixels are counted: only a small edge
 * count (under 25: dashes meeting the edge of his drawing). Standing BEHIND the plant (25 px above its foot line) the line stays
 * fully visible over him. The two cases a plain walk could not reach (the hallway door and the snack counter) use the recipes of the
 * recheck ("Squatchbot Dos"): ?beat=day2 and ch1JumpBeat(25), him at (926, 341); ?beat=evening:38, him at (894, 432).
 *   SSQ_PORT_OFFSET=7650 node tests/outline-covered.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9798, name: "outline-covered" });
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const EDGE = 25;
const CASES = [
  { name: "the Day 2 morning lunch bag (TAKE · lunch)", url: "?ch=1", setup: `ss.ch1JumpBeat(22); window.SSQ.beat("ch1-home-morning").jump("lunch");`, id: "hm-lunch" },
  { name: "the lunch sneak's hallway door (Dos's recipe: ?beat=day2, ch1JumpBeat(25), him at 926, 341)", url: "index.html?beat=day2", setup: `ss.ch1JumpBeat(25);`, id: "lu-door", at: [926, 341] },
  { name: "the loading bay's plant (hide)", url: "?beat=bay:sneak", setup: ``, id: "d2-HIDE-plant", behind: true },
  { name: "the evening's snack counter (hide; Dos's recipe: ?beat=evening:38, him at 894, 432)", url: "?beat=evening:38", setup: ``, id: "ev-counter", at: [894, 432] },
  { name: "the party's plant (hide)", url: "?beat=party:P2", setup: ``, id: "hide", behind: true },
];
const results = [];
for (const C of CASES) {
  const { page, errors } = await g.open(C.url, PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await new Promise((r) => setTimeout(r, 800));
  const r = await page.evaluate((C) => {
    const ss = window.__ss, n = ss.op;
    n.q = []; n.cur = null;
    new Function("ss", "n", C.setup)(ss, n);
    // (Dos: stand him there in the same turn as the jump, before anything ticks, then draw)
    if (C.at) {
      (n.sq.x = C.at[0]), (n.sq.y = C.at[1]), (n.sqPose = "stand");
      n.ctrl = true; n.cur = null; n.q = [];
    } else {
      for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.05));
      ss.tick(0.02);
    }
    ss.drawFrame();
    const sp = (ss.spotsNow() || []).find((s) => s && s.id === C.id);
    window.SSQ.outlineChecks();
    ss.drawFrame();
    const real = window.SSQ.outlineChecks()[0];
    if (!real) return { found: !!sp, routed: false };
    const T = real.thing, foot = T.foot;
    const cv = document.querySelector("canvas"), c = cv.getContext("2d", { willReadFrequently: true }), W = cv.width, H = cv.height;
    const PAL = { sq: [[0x6b, 0x44, 0x28], [0x55, 0x35, 0x1f], [0xf4, 0xc3, 0x9a], [0xd9, 0x8c, 0x62]], mo: [[0x34, 0x78, 0xf6], [0xff, 0xff, 0xff], [0xf4, 0xf5, 0xf8]] };
    const out = { found: !!sp, routed: true, thing: [T.x0, T.y0, T.x1, T.y1].map(Math.round), foot: Math.round(foot), tries: [] };
    const count = (who, x, y) => {
      n.sqPose = "stand";
      n.sq.x = who === "sq" ? x : (x < 480 ? 800 : 120); n.sq.y = who === "sq" ? y : 330;
      n.moPose = who === "mo" ? "stand" : "hidden";
      who === "mo" ? ((n.mo.x = x), (n.mo.y = y)) : (n.mo.x = -900);
      n.ctrl = true; n.cur = null; n.q = [];
      ss.tick(0.02);
      ss.drawFrame();
      const A = c.getImageData(0, 0, W, H).data;
      n.ctrl = false;
      ss.drawFrame();
      const B = c.getImageData(0, 0, W, H).data;
      n.ctrl = true;
      let line = 0, onHim = 0;
      for (let i = 0; i < A.length; i += 4)
        if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) {
          line++;
          PAL[who].some((p) => Math.abs(B[i] - p[0]) < 10 && Math.abs(B[i + 1] - p[1]) < 10 && Math.abs(B[i + 2] - p[2]) < 10) && onHim++;
        }
      let drawn = 0;
      if (who === "mo") for (let yy = Math.round((y - 70) * H / 640); yy < Math.round(y * H / 640); yy++) for (let xx = Math.round((x - 30) * W / 960); xx < Math.round((x + 30) * W / 960); xx++) { const k = (yy * W + xx) * 4; Math.abs(B[k] - 0x34) < 12 && Math.abs(B[k + 1] - 0x78) < 12 && Math.abs(B[k + 2] - 0xf6) < 12 && drawn++; }
      return { line, onHim, drawn };
    };
    const cx = (T.x0 + T.x1) / 2, xs = [T.x0 + 6, T.x0 + 24, cx - 26, cx - 10, cx, cx + 10, cx + 26, T.x1 - 24, T.x1 - 6];
    for (const who of C.at ? ["sq"] : ["sq", "mo"]) {
      // in front: feet at the foot line, just below it, a few px above it (inside the give)
      for (const dy of C.at ? [0] : [6, 0, -3]) {
        const best = xs.map((x) => ({ x: Math.round(x), ...count(who, C.at ? C.at[0] : x, C.at ? C.at[1] : foot + dy) }));
        out.tries.push({ who, kind: "front", dy, worst: Math.max(...best.map((b) => b.onHim)), line: Math.max(...best.map((b) => b.line)) });
      }
      // behind (the plants): feet 25 px above the foot line: the line stays visible over him somewhere along the plant
      if (C.behind) {
        const best = xs.map((x) => ({ x: Math.round(x), ...count(who, x, foot - 25) }));
        out.tries.push({ who, kind: "behind", thing: out.thing, all: best.map((b) => [b.x, b.line, b.onHim, b.drawn]), best: Math.max(...best.map((b) => b.onHim)), drawn: Math.max(...best.map((b) => b.drawn || 0)) });
      }
    }
    return out;
  }, C);
  results.push({ C, errors, ...r });
  await page.close();
}
for (const r of results) {
  const front = (r.tries || []).filter((t) => t.kind === "front"),
    behind = (r.tries || []).filter((t) => t.kind === "behind");
  g.check(`${r.C.name}: the goal outline is drawn through the one rule, and at the thing's foot line the line has only a small edge count (under ${EDGE}) on Squatch${r.C.at ? "" : " and on Mops"}`, r.routed && front.length > 0 && front.every((t) => t.worst < EDGE), r);
  r.C.behind && g.check(`${r.C.name}: standing BEHIND it (25 px above its foot line) the full dashed line stays visible over Squatch and over Mops`, behind.length === 2 && behind.every((t) => t.best > 40 || (t.who === "mo" && t.drawn === 0)) /* Mops is not drawn in the party hall, so there is nothing of him to check there */, behind);
  g.check(`${r.C.name}: no page errors`, r.errors.length === 0, r.errors.slice(0, 3));
}
await g.finish("outline-covered");
