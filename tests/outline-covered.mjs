/**
 * The goal outline is covered by the real pixels of anyone standing in front of the thing (CLAUDE.md; Brian 2026-11-29, his
 * phone: the TOYS box's yellow line was drawn over Squatch standing in front of it, and a read-only sweep found five more:
 * the Day 2 morning lunch bag, the lunch sneak's hallway door, the loading bay's plant, the evening's snack counter and the
 * party's plant). One rule in drawn-bounds.js and outline.js highlightBox. At each of the six moments Squatch is stood
 * with his feet just below the thing's floor line (and a little above it, within FRONT_SLACK, where the traced box's bottom is
 * lower than the floor line); the frame is drawn with and without the line (control off), and the line's pixels that land on
 * Squatch's own drawn pixels are counted: there must be none.
 *   SSQ_PORT_OFFSET=7650 node tests/outline-covered.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9798, name: "outline-covered" });
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const CASES = [
  ["the Day 2 morning lunch bag (TAKE · lunch)", "?ch=1", `ss.ch1JumpBeat(22); window.SSQ.beat("ch1-home-morning").jump("lunch");`, "hm-lunch"],
  ["the lunch sneak's hallway door", "?ch=1", `ss.ch1JumpBeat(22); window.SSQ.beat("ch1-lunch").jump("door");`, "lu-door"],
  ["the loading bay's plant (hide)", "?beat=bay:sneak", ``, "d2-HIDE-plant"],
  ["the evening's snack counter (hide)", "?beat=evening:38", ``, "ev-counter"],
  ["the party's plant (hide)", "?beat=party:P2", ``, "hide"],
];
const results = [];
for (const [name, url, setup, id] of CASES) {
  const { page, errors } = await g.open(url, PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await new Promise((r) => setTimeout(r, 800));
  const r = await page.evaluate((setup, id) => {
    const ss = window.__ss, n = ss.op;
    n.q = []; n.cur = null;
    new Function("ss", "n", setup)(ss, n);
    for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.05));
    ss.tick(0.05); ss.drawFrame();
    const sp = (ss.spotsNow() || []).find((s) => s && s.id === id);
    if (!sp || !sp.thing) return { id, found: false };
    // the box the line really goes round (the traced box, a little bigger than the spot's thing): its bottom is the floor line
    window.SSQ.outlineChecks();
    ss.drawFrame();
    const real = window.SSQ.outlineChecks()[0],
      T = (real && real.thing) || sp.thing,
      cv = document.querySelector("canvas"),
      c = cv.getContext("2d", { willReadFrequently: true }),
      W = cv.width, H = cv.height,
      pal = [[0x6b, 0x44, 0x28], [0x55, 0x35, 0x1f], [0xf4, 0xc3, 0x9a], [0xd9, 0x8c, 0x62]];
    const cx = (T.x0 + T.x1) / 2;
    const out = { id, found: true, routed: !!real, thing: [T.x0, T.y0, T.x1, T.y1].map(Math.round), tries: [] };
    // feet just below the floor line, and a little above it (inside the slack); the middle and either side of the thing
    for (const [dx, dy] of [[0, 6], [-26, 6], [26, 6], [0, -8], [0, -18], [0, -30]]) {
      n.sq.x = cx + dx;
      n.sq.y = T.y1 + dy;
      n.sqPose = "stand";
      n.ctrl = true;
      ss.tick(0.02);
      ss.drawFrame();
      const A = c.getImageData(0, 0, W, H).data;
      n.ctrl = false;
      ss.drawFrame();
      const B = c.getImageData(0, 0, W, H).data;
      n.ctrl = true;
      let line = 0, onHim = 0;
      for (let i = 0; i < A.length; i += 4) {
        if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) {
          line++;
          pal.some((p) => Math.abs(B[i] - p[0]) < 10 && Math.abs(B[i + 1] - p[1]) < 10 && Math.abs(B[i + 2] - p[2]) < 10) && onHim++;
        }
      }
      out.tries.push({ dx, dy, line, onHim });
    }
    return out;
  }, setup, id);
  results.push({ name, errors, ...r });
  await page.close();
}
for (const r of results) {
  g.check(`${r.name}: the goal outline is drawn, and none of its pixels land on Squatch standing in front of the thing`, r.found && r.routed && r.tries.every((t) => t.onHim === 0), r);
  g.check(`${r.name}: no page errors`, r.errors.length === 0, r.errors.slice(0, 3));
}
await g.finish("outline-covered");
