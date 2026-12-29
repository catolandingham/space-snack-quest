/**
 * Plays Chapter 4 from ?ch=4 (its card) to the title screen, at phone size, with real touch taps, the way a person does:
 * the dock, the stand, the van, the house, the port and the ending are pieces, and each is played by tapping what it
 * asks for: NEXT when it shows, else the yellow goal, else (in the dance) the glowing spot. Between pieces the story's
 * own NEXT is tapped. A second run taps SKIP in every piece instead, and must reach the title too.
 *   node tests/ch4-playthrough.mjs     (SSQ_SHOTS=<folder> saves a still at each piece)
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9206, name: "ch4-playthrough" });
const PHONE = { width: 390, height: 844 };
const SHOTS = process.env.SSQ_SHOTS || "";
SHOTS && mkdirSync(SHOTS, { recursive: true });
const PIECES = { searchlight: "__sl", "ch4-stand": "__st", "ch4-slip": "__vn", "ch4-house": "__hs", "ch4-reunion": "__ru", "ch4-end": "__te" };

// What to tap now, in page coordinates: { x, y, why } or null (wait).
const whatToTap = (page, skip) =>
  page.evaluate((PIECES, skip) => {
    const f = document.getElementById("ssq-piece");
    if (f) {
      const w = f.contentWindow, a = w && w[PIECES[f.title]];
      if (!a || !a.rects) return null;
      const r = a.rects(), fr = f.getBoundingClientRect(), at = (q, why) => ({ x: fr.x + q.x + q.w / 2, y: fr.y + q.y + q.h / 2, why: f.title + ":" + why });
      if (skip && r.skip) return at(r.skip, "skip");
      if (skip && a.S && a.S.t < 3.4) return null; // (the game's SKIP comes up 3 seconds into a scene: wait for it, as a player who means to skip does)
      for (const id of ["next", "go", "retry", "again", "try"]) if (r[id]) return at(r[id], id);
      if (a.U && a.U.spot) return at({ x: a.U.spot.x - 1, y: a.U.spot.y - 1, w: 2, h: 2 }, "spot");
      const goal = a.core && a.core.goal && a.core.goal();
      if (goal && r[goal]) return at(r[goal], goal);
      return null;
    }
    const b = document.querySelector('[role="button"]');
    if (b) { const q = b.getBoundingClientRect(); if (q.width > 0) return { x: q.x + q.width / 2, y: q.y + q.height / 2, why: "story:" + (b.textContent || "").trim().slice(0, 12) }; }
    return null;
  }, PIECES, skip);
const atTitle = (page) => page.evaluate(() => !document.getElementById("ssq-piece") && window.__ss && !window.__ss.op.on && window.__ss.op.state !== "op");

async function play(skip, label) {
  const { ctx, page, errors } = await g.open("?ch=4", PHONE, async (p) => p.setViewport({ ...PHONE, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true }));
  await sleep(1500);
  const seen = [], t0 = Date.now();
  let title = false, taps = 0, idle = 0;
  const tapped = new Set();
  while (Date.now() - t0 < 600000 && !title) {
    const id = await page.evaluate(() => { const f = document.getElementById("ssq-piece"); return f ? f.title : ""; });
    if (id && seen[seen.length - 1] !== id) { seen.push(id); await sleep(500); SHOTS && (await page.screenshot({ path: join(SHOTS, `${label}-${String(seen.length).padStart(2, "0")}-${id}.png`) })); }
    if (!id && seen.includes("ch4-end") && (title = await atTitle(page))) break; // (the title screen's own buttons are not tapped)
    const t = await whatToTap(page, skip);
    if (t) { await page.touchscreen.tap(t.x, t.y); tapped.add(t.why); taps++; idle = 0; await sleep(t.why.endsWith("spot") ? 120 : 260); }
    else { idle++; await sleep(120); }
  }
  title = title || (await atTitle(page));
  const secs = Math.round((Date.now() - t0) / 1000);
  const state = await page.evaluate(() => ({ stars: window.__ss.op.stars, caught: window.__ss.ch4 && window.__ss.ch4.caught }));
  console.log(`  ${label}: ${taps} taps, ${secs} s, pieces ${seen.join(" > ")}, ${JSON.stringify(state)}`);
  await ctx.close();
  return { title, seen, errors, tapped: [...tapped] };
}

const ALL = ["searchlight", "ch4-stand", "ch4-slip", "ch4-house", "ch4-reunion", "ch4-end"];
{
  const r = await play(false, "played");
  g.check("played by tapping: every Chapter 4 piece opens, in order", JSON.stringify(r.seen) === JSON.stringify(ALL), r.seen);
  g.check("played by tapping: the chapter ends at the title screen", r.title);
  g.check("played by tapping: the family's cake is eaten in the house (one tap) and never at the stand (Brian, 2026-12-13)", r.tapped.includes("ch4-house:cake") && !r.tapped.includes("ch4-stand:cake"), r.tapped);
  g.check("no page errors (played)", r.errors.length === 0, r.errors);
}
{
  const r = await play(true, "skipped");
  g.check("SKIP in every piece: every Chapter 4 piece still opens, in order", JSON.stringify(r.seen) === JSON.stringify(ALL), r.seen);
  g.check("SKIP in every piece: the chapter still ends at the title screen", r.title);
  g.check("no page errors (skipped)", r.errors.length === 0, r.errors);
}
await g.finish("ch4-playthrough");
