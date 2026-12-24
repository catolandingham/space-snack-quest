/**
 * Chapter 3's joins, with the pages ended for it: Rope Rescue plays once per try between the song and boarding, whatever way it
 * ends; every page's SKIP goes on; the depot's catches count; and the tally's rows can all be earned to their top number.
 * (tests/ch3-playthrough.mjs plays the whole chapter by touch; tests/ch3-pad.mjs steps the pad page.)
 *   node tests/ch3-play.mjs
 */
import { startGame, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9180, name: "ch3-play" });
// ---- helpers for the story-level checks ----
const tick = (page, n = 10) => page.evaluate((k) => { for (let i = 0; i < k; i++) window.__ss.tick(0.05); }, n);
// The open piece's api (null until its page has started).
const pieceReady = async (page, title) => {
  for (let i = 0; i < 60; i++) {
    const ok = await page.evaluate((t) => {
      const f = document.getElementById("ssq-piece");
      const c = f && f.title === t && f.contentDocument && f.contentDocument.querySelector("canvas");
      return !!(c && c.__pieceApi && c.__pieceApi.click && c.__pieceApi.core);
    }, title);
    if (ok) return true;
    await sleep(100);
  }
  return false;
};
// End the open piece the way a player does: SKIP, or the end card's BACK TO THE STORY after a win or a loss (points kept).
const endPiece = (page, how) =>
  page.evaluate((how) => {
    const f = document.getElementById("ssq-piece");
    const c = f && f.contentDocument && f.contentDocument.querySelector("canvas");
    const api = c && c.__pieceApi;
    if (!api) return false;
    if (how === "skip") return api.click("skip");
    api.core.S.phase = how === "win" ? "won" : "lost";
    api.core.S.points = Math.max(api.core.S.points || 0, 200);
    api.U.card = how === "win" ? "won" : "lost";
    api.click("back");
  }, how);

const state = (page) => page.evaluate(() => { const f = document.getElementById("ssq-piece"), a = f && f.contentWindow && f.contentWindow.__tp, n = window.__ss.op; return { piece: f ? f.title : "", part: (a && a.part) || "", ready: !!a, leg: !!document.getElementById("ssq-ship-leg"), text: n.cur && n.cur.b ? n.cur.b.text : "", scene: n.scene }; });

// ---- 1. Rope Rescue, however it ends ----
const CATCH_LINE = "I'll always come get you.";
for (const [label, outcomes] of [["SKIP", ["skip"]], ["a win", ["win"]], ["a miss, then a win", ["lose", "win"]]]) {
  const { ctx, page, errors } = await g.open("?scene=P4", { width: 390, height: 844 });
  await tick(page, 5);
  const before = await page.evaluate(() => window.__ss.op.stars), opened = [], bubbles = [];
  let used = 0, leg = false, frame = "";
  for (let i = 0; i < 300 && !leg; i++) {
    const s = await state(page);
    leg = s.leg;
    s.text && !bubbles.includes(s.text) && bubbles.push(s.text);
    if (s.piece === "roperescue") {
      if (!(await pieceReady(page, "roperescue"))) break;
      opened.push("roperescue"); await endPiece(page, outcomes[Math.min(used++, outcomes.length - 1)]); await sleep(250); frame = ""; continue;
    }
    if (s.piece && s.ready) {
      const k = s.piece + ":" + s.part;
      if (frame !== k) { frame = k; opened.push(k); }
      if (s.part === "board") { const t = await page.evaluate(() => { const a = document.getElementById("ssq-piece").contentWindow.__tp, l = a.core.line(); return l ? l.text : ""; }); t && !bubbles.includes(t) && bubbles.push(t); }
      await page.evaluate(() => document.getElementById("ssq-piece").contentWindow.__tp.click("skip"));
      await sleep(200); continue;
    }
    if (!s.piece) { await tick(page, 6); await page.keyboard.press("Enter"); }
    await sleep(40);
  }
  const after = await page.evaluate(() => { const n = window.__ss.op; return { stars: n.stars, ghost3: n.found.has("ghost3"), sq: n.sqPose, mo: n.moPose }; });
  g.check(`rope rescue (${label}): it opens once per try, between the song and boarding`, JSON.stringify(opened) === JSON.stringify(["ch3-pad:song", ...outcomes.map(() => "roperescue"), "ch3-pad:board"]), opened);
  g.check(`rope rescue (${label}): the story goes on to the ship ride`, leg, after);
  g.check(`rope rescue (${label}): the catch lines are ${outcomes[0] === "skip" ? "said once by the story, the rope was skipped" : "not said again after the page said them"}`, bubbles.includes(CATCH_LINE) === (outcomes[0] === "skip"), bubbles);
  g.check(`rope rescue (${label}): the chapter's end state is set (no never-caught bonus, both aboard)`, !after.ghost3 && after.stars === before && after.sq === "hidden" && after.mo === "hidden", after);
  g.check(`rope rescue (${label}): no page errors`, errors.length === 0, errors);
  await ctx.close();
}

// ---- the rule for every chapter: a score card with nothing to count is not shown ----
{
  const { tallyHasRows } = await import("../src/modules/chapter-tally.js");
  const { ctx, page } = await g.open("?ch=2", { width: 390, height: 844 });
  const rows = await page.evaluate(() => ({ two: window.__ss.ch2Tally(), three: window.__ss.ch3Tally(), four: window.__ss.ch4Tally() }));
  g.check("Chapters 2 and 4 have rows to count, so they keep their score cards; Chapter 3 has none", tallyHasRows(rows.two) && tallyHasRows(rows.four) && !tallyHasRows(rows.three), rows);
  g.check("one row is enough to bring a card back", tallyHasRows(["Got past the robots! +100", "Chapter score \u2605 100", "Total \u2605 640"]));
  await ctx.close();
}

// ---- 2. the depot's result and the tally ----
// (chokes: every robot that reached him; chokesAfter: those after the first one, which the scene cannot do without)
for (const [label, res] of [["only the first robot reached him", { played: true, catches: 0, stalls: 3, chokes: 1, chokesAfter: 0 }], ["three robots reached him", { played: true, catches: 0, seenEarly: true, stalls: 4, chokes: 3, chokesAfter: 2 }], ["SKIP", { played: false, skipped: true, catches: 0, stalls: 0, chokes: 0, chokesAfter: 0 }]]) {
  // a stand-in for the depot page that ends at once with this result: what the story does with the page's contract
  const { ctx, page, errors } = await g.open("?ch=2", { width: 390, height: 844 }, async (p) => {
    await p.setRequestInterception(true);
    p.on("request", (q) => (/pieces\/ch3-depot\.html/.test(q.url())
      ? q.respond({ contentType: "text/html", body: `<canvas id="game"></canvas><script>function startPiece(c, o) { setTimeout(() => o.onEnd(${JSON.stringify(res)}), 50); return {}; }</script>` })
      : q.continue()));
  });
  await page.evaluate(() => { window.__ss.op.q = []; window.__ss.op.cur = null; window.__ss.ch3Start(); window.__ss.op.q = []; window.__ss.op.cur = null; window.__ss.sceneP3(); });
  await page.evaluate(() => { // the words the story's own room draws behind the lines
    window.__room = []; const P = CanvasRenderingContext2D.prototype, fill = P.fillText;
    P.fillText = function (s, ...r) { if (!window.__room.includes(String(s))) window.__room.push(String(s)); return fill.call(this, s, ...r); };
  });
  await sleep(900);
  const said = [];
  for (let i = 0; i < 60; i++) { const s = await state(page); if (s.piece) break; s.text && !said.includes(s.text) && said.push(s.text); await tick(page, 4); await page.keyboard.press("Enter"); await sleep(30); }
  const { rows, stars, kept, sparks } = await page.evaluate(() => { const n = window.__ss.op; return { rows: window.__ss.ch3Tally(), stars: n.stars, kept: window.__ss.ch3.reached, sparks: n.sparks.map((s) => s.s) }; });
  g.check(`the depot (${label}): the tally is the chapter score and the total, nothing about sneaking or being caught`, JSON.stringify(rows) === JSON.stringify(["Chapter score \u2605 0", "Total \u2605 " + stars]), rows);
  g.check(`the depot (${label}): the story keeps how many robots reached him`, JSON.stringify(kept) === JSON.stringify(res.played ? { all: res.chokes, after: res.chokesAfter } : null), kept);
  g.check(`the depot (${label}): no star pops up for getting past anybody`, !sparks.some((s) => /Got past|Sneaky/.test(s)), sparks);
  g.check(`the depot (${label}): ${res.played ? "nothing is said twice" : "the story says its three lines"}`, said.length === (res.played ? 0 : 3), said);
  if (!res.played) { const drew = await page.evaluate(() => window.__room), signs = ["JANITOR BOTS", "SHIP TO:", "STORMTOP", "FUR TEST:", "FAILED"]; g.check(`the depot (${label}): behind the lines is the depot page's own room, all its signs there`, signs.every((s) => drew.includes(s)), drew); }
  g.check(`the depot (${label}): the tally has no row for secrets or funny finds, and no page errors`, !rows.some((r) => /Secrets|Funny/.test(r)) && errors.length === 0, { rows, errors });
  await ctx.close();
}
await g.finish("ch3-play");
