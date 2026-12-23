/**
 * Zip's pad, the page behind three Chapter 3 scenes (pieces/ch3-pad.html: "found", "song", "board"), at 390x844, 390x640 and 844x390.
 * Every part is stepped to its end through its own rules, and at every step:
 *   - nobody's body overlaps anybody else's, walking or standing (Mops afloat over the edge is not on the ground),
 *   - one bubble at a time: on screen, off every face, the stand's sign and the poster; no goal chip while it is up,
 *   - a must-do has its yellow outline and its label, both on screen, 44 px or more; nothing else is yellow,
 *   - the picture covers the whole screen (its corners and edges are painted), and Squatch is a tenth of a 390x844 phone's height.
 * And: he braces about two seconds with no words; he stays behind the barrel while the poster is read; SKIP at any step says how
 * much was heard; everybody is aboard at the end; the shared art copies are in step.
 *   node tests/ch3-pad.mjs
 */
import { execFileSync } from "node:child_process";
import { startGame, root, sleep } from "./game-page.mjs";
import { SCENES, CHIPS, LABELS } from "./ch3-lines.mjs";

const g = await startGame({ port: 9342, name: "ch3-pad" });
let sync = "";
try { execFileSync("node", ["scripts/sync-ch3-art.mjs", "--check"], { cwd: root, stdio: "pipe" }); } catch (e) { sync = String(e.stdout || e); }
g.check("every page carries the same Chapter 3 art (scripts/sync-ch3-art.mjs --check)", sync === "", sync);

const API = `document.getElementById("ssq-piece").contentWindow.__tp`;
async function open(size, part, won = true) {
  const run = await g.open("?ch=2", size);
  await run.page.evaluate((p, w) => { window.__done = null; window.SSQ.startPiece("ch3-pad", { part: p, won: w, onEnd: (r) => (window.__done = r) }); }, part, won);
  for (let i = 0; i < 100; i++) { if (await run.page.evaluate(() => { const f = document.getElementById("ssq-piece"); return !!(f && f.contentWindow && f.contentWindow.__tp); })) break; await sleep(100); }
  return run;
}
// One small step and what the picture looks like after it.
const look = (page, dt) => page.evaluate(new Function("dt", `
  const a = ${API}; a.tick(dt);
  const S = a.S, U = a.U, c = a.core, b = c.bodies(), hits = [], hit = (r, q) => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y;
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const X = b[i].box, Y = b[j].box; if (X.x0 < Y.x1 - 1 && Y.x0 < X.x1 - 1 && X.y0 < Y.y1 - 1 && Y.y0 < X.y1 - 1) hits.push(b[i].who + "+" + b[j].who); }
  if (a.part === "song") { const m = b.find((q) => q.who === "mops"); if (m && m.box.x0 < 110 && m.box.y1 > 459 && m.box.y0 < 560) hits.push("mops+barrel"); } // (on the way to the edge he goes round it)
  const l = c.line(), r = U.bubbleRect, out = [];
  if (l) { if (!r) out.push("no bubble"); else { if (r.x < 0 || r.y - 26 < 0 || r.x + r.w > U.W || r.y + r.h > U.H) out.push("off screen"); for (const k of a.keepOff(l.who, false)) if (hit(r, k)) out.push("covers " + k.name); const h = a.headOf(l.who); if (hit(r, { x: h.x0, y: h.y0, w: h.x1 - h.x0, h: h.y1 - h.y0 })) out.push("covers the speaker"); if (U.chip) out.push("a chip is up too"); } }
  const goal = c.goal(), on = (q) => q && q.x >= 0 && q.y >= 0 && q.x + q.w <= U.W + 0.5 && q.y + q.h <= U.H + 0.5;
  return { i: S.i, wait: c.waiting(), goal, line: l && l.text, panel: c.panel(), hits, bubble: out, chip: U.chip, label: U.label && U.label.text,
    goalOk: !goal || (on(U.band) && on(U.label) && U.label.h >= 44 && U.label.w >= 44), yellow: !!U.band || !!U.label, sq: { x: S.sq.x, y: S.sq.y, pose: S.sq.pose || "" }, tall: 0.89 * a.size.sq * U.k / U.H, k: U.k, ending: S.ending };
`), dt);
const painted = (page) => page.evaluate(() => {
  const c = document.getElementById("ssq-piece").contentDocument.querySelector("canvas"), x = c.getContext("2d"), bad = [];
  for (const [px, py] of [[2, 2], [c.width - 3, 2], [2, c.height - 3], [c.width - 3, c.height - 3], [2, c.height >> 1], [c.width - 3, c.height >> 1], [c.width >> 1, c.height - 3]]) { const d = x.getImageData(px, py, 1, 1).data; if (d[3] < 255 || (d[0] > 245 && d[1] > 245 && d[2] > 245)) bad.push([px, py]); }
  const q = c.getBoundingClientRect(); if (q.width < innerWidth - 1 || q.height < innerHeight - 1) bad.push("canvas smaller than the screen");
  return bad;
});
const click = (page, id) => page.evaluate(new Function("id", `const a = ${API}; return a.click(id);`), id);

for (const [W, H] of [[390, 844], [390, 640], [844, 390]]) {
  for (const part of ["found", "song", "board"]) {
    const { ctx, page, errors } = await open({ width: W, height: H }, part);
    const at = `${part} at ${W}x${H}`, hits = new Set(), bub = new Set(), badGoals = [], yellow = [], goals = [], lines = [];
    let brace = 0, moved = false, words = false, tall = 0, unpainted = [], afterHide = false;
    for (let n = 0; n < 2500; n++) {
      if (await page.evaluate(() => !!window.__done)) break;
      let s;
      try { s = await look(page, 0.05); } catch (e) { break; } // (the page closed)
      tall = s.tall;
      s.hits.forEach((h) => hits.add(`step ${s.i}: ${h}`)); s.bubble.forEach((h) => bub.add(`"${s.line}": ${h}`));
      if (!s.goalOk) badGoals.push(s.goal); if (!s.goal && s.yellow) yellow.push(s.i);
      if (s.sq.pose === "ball") { brace += 0.05; if (s.line) words = true; }
      if (part === "found" && s.goal === "read") afterHide = s.sq.x;
      if (part === "found" && afterHide !== false && s.sq.x !== afterHide) moved = true;
      if (s.wait) { s.line ? lines.push(s.line) : lines.push(s.panel); if (!unpainted.length) unpainted = await painted(page); await click(page, "next"); }
      else if (s.goal) { goals.push([s.goal, s.label]); await click(page, s.goal); }
    }
    const done = await page.evaluate(() => window.__done);
    g.check(`${at}: played to its end, every line and picture shown`, !!done && done.played && !done.skipped && done.heard === SCENES[part].length && JSON.stringify(lines) === JSON.stringify(SCENES[part].map((x) => x[1])), { done, lines });
    g.check(`${at}: nobody ever stands on or walks through anybody`, hits.size === 0, [...hits]);
    g.check(`${at}: every bubble is on screen, off every face, the sign and the poster, with no chip up`, bub.size === 0, [...bub]);
    g.check(`${at}: one must-do, with its yellow outline and its label on screen; nothing else is yellow`, goals.length === 1 && LABELS.includes(goals[0][1]) && badGoals.length === 0 && yellow.length === 0, { goals, badGoals, yellow });
    g.check(`${at}: the picture fills the screen`, unpainted.length === 0, unpainted);
    if (H === 844) g.check(`${at}: Squatch is a tenth of the picture's height or more`, tall >= 0.094, tall);
    if (part === "found") { g.check(`${at}: Squatch braces about two seconds, no words, and no alarm comes`, brace > 1.4 && brace < 2.6 && !words, { brace, words }); g.check(`${at}: he stays behind the barrel while Mops reads the poster`, afterHide !== false && !moved, { afterHide, moved }); }
    g.check(`${at}: no page errors`, errors.length === 0, errors);
    await ctx.close();
  }
}
// the goal chip comes only after a long wait, and is one of the approved ones
for (const part of ["found", "song", "board"]) {
  const { ctx, page } = await open({ width: 390, height: 844 }, part);
  let early = "", late = "";
  for (let n = 0; n < 2500; n++) { const s = await look(page, 0.05); if (s.wait) await click(page, "next"); else if (s.goal) { early = s.chip; for (let i = 0; i < 25; i++) late = (await look(page, 1)).chip; break; } }
  g.check(`${part}: no chip at first, then after a long wait the approved goal chip`, early === "" && CHIPS.includes(late), { early, late });
  await ctx.close();
}
// SKIP: `heard` counts what was shown, so the story can say the rest
{
  const { ctx, page } = await open({ width: 390, height: 844 }, "found");
  for (let n = 0, next = 0; n < 1500 && next < 3; n++) { const s = await look(page, 0.05); if (s.wait) { await click(page, "next"); next++; } }
  await look(page, 0.05); await click(page, "skip"); await sleep(400);
  const done = await page.evaluate(() => window.__done);
  g.check("SKIP during the fourth line: four were heard", !!done && done.skipped && !done.played && done.heard === 4, done);
  await ctx.close();
}
await g.finish("ch3-pad");
