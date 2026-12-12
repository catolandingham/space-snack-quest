/**
 * Chapter 3's two games open, and Zip does not call security. Also (2026-12-11):
 *   - the rope rescue plays once, and the story goes straight on to the next beat (no old GRAB / THROW afterwards),
 *   - Zip's "Whoa! A Squatch! ...Pretzel?" shows once, from the chapter's start through the riddles,
 *   - a lost riddle round does not move the story on (it asks again, with different riddles), a won one does,
 *   - SKIP on each piece still moves on.
 *   node tests/ch3-play.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9180, name: "ch3-play" });
const src = readFileSync(join(root, "src", "game", "25-capture.js"), "utf8");
g.check("Zip does not call security", !src.includes('sSec("zip"'));

const { ctx, page, errors } = await g.open("?ch=1", { width: 390, height: 844 });
for (let i = 0; i < 10; i++) await page.evaluate(() => window.__ss && window.__ss.tick(0.05));

async function openAndSkip(id) {
  const opened = await page.evaluate((beat) => {
    window.__pieceDone = 0;
    return window.SSQ.beat(beat).open(() => { window.__pieceDone = 1; });
  }, id);
  g.check(id + " opens", opened === true);
  let api = null;
  for (let i = 0; i < 40 && !api; i++) {
    await sleep(100);
    api = await page.evaluate(() => {
      const f = document.getElementById("ssq-piece");
      const canvas = f && f.contentDocument && f.contentDocument.querySelector("canvas");
      return !!(canvas && canvas.__pieceApi && canvas.__pieceApi.click);
    });
  }
  g.check(id + " has a skip", api === true);
  await page.evaluate(() => document.getElementById("ssq-piece").contentDocument.querySelector("canvas").__pieceApi.click("skip"));
  await sleep(200);
  const done = await page.evaluate(() => window.__pieceDone === 1 && !document.getElementById("ssq-piece"));
  g.check(id + " skip returns to the story", done === true);
}

await openAndSkip("ch3-riddles");
await openAndSkip("ch3-rope");
g.check("no page errors", errors.length === 0, errors);
await ctx.close();

// ---- helpers for the story-level checks ----
const tick = (page, n = 10) => page.evaluate((k) => { for (let i = 0; i < k; i++) window.__ss.tick(0.05); }, n);
// Records which piece pages draw Zip's first line (every document, the game's page and each piece's iframe).
const spyZipLine = (page) =>
  page.evaluateOnNewDocument(() => {
    const seen = (window.top.__zipLine = window.top.__zipLine || []);
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      try {
        if (/Whoa! A Squatch|\.\.\.Pretzel\?/.test(String(t))) {
          const k = location.pathname;
          if (!seen.includes(k)) seen.push(k);
        }
      } catch (e) {}
      return orig.call(this, t, ...r);
    };
  });
const pieceNow = (page) => page.evaluate(() => { const f = document.getElementById("ssq-piece"); return f ? f.title : ""; });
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
const deckOf = (page) => page.evaluate(() => document.getElementById("ssq-piece").contentDocument.querySelector("canvas").__pieceApi.core.S.deck.map((r) => r.q));

// ---- 1. The rope rescue plays once and the story goes on ----
// (2026-12-11) The pad after the temple is pieces/ramp.html (src/modules/ch3-ramp.js): the ramp, Mops's float, then Rope
// Rescue once, then the ramp page's "board" part. Here the ramp is skipped (SKIP twice: the sneak, then Mops's walk), the
// rope ends as told, and the board part is played with NEXT and BOARD, reading its lines.
async function ropeRun(outcomes) {
  const { ctx, page, errors } = await g.open("?scene=P4", { width: 390, height: 844 });
  await tick(page, 5);
  const before = await page.evaluate(() => ({ stars: window.__ss.op.stars }));
  const r = { before, chips: new Set(), opened: [], verbs: new Set(), pulses: new Set(), bubbles: new Set(), controlOnPad: false, leg: false, errors };
  let used = 0;
  for (let i = 0; i < 400 && !r.leg; i++) {
    const s = await page.evaluate(() => {
      const ss = window.__ss, n = ss.op;
      const f = document.getElementById("ssq-piece");
      if (f && !f.__round) f.__round = (window.__rounds = (window.__rounds || 0) + 1);
      const api = f && f.contentWindow && f.contentWindow.__tp;
      return { piece: f ? f.title : "", round: f ? f.__round : 0, part: api ? api.part : "", leg: !!document.getElementById("ssq-ship-leg"), verb: n.act ? n.act.verb : "", pulse: [...n.pulse], ctrl: n.ctrl, scene: n.scene, chip: String(ss.chipNow() || ""), text: n.cur && n.cur.b ? String(n.cur.b.text) : "" };
    });
    r.leg = s.leg;
    s.verb && r.verbs.add(s.verb);
    s.pulse.forEach((p) => r.pulses.add(p));
    s.text && r.bubbles.add(s.text);
    s.scene === "P4" && s.chip && r.chips.add(s.chip);
    if (s.ctrl && s.scene === "P4" && !s.piece) r.controlOnPad = true;
    if (s.piece && s.round > r.opened.length) {
      r.opened.push(s.piece + (s.part === "board" ? ":board" : ""));
      if (s.piece === "roperescue") { await pieceReady(page, "roperescue"); await endPiece(page, outcomes[Math.min(used++, outcomes.length - 1)]); }
      else if (s.piece === "ramp" && s.part !== "board") { await page.evaluate(() => { const a = document.getElementById("ssq-piece").contentWindow.__tp; a.click("skip"); a.click("skip"); }); }
      await sleep(200);
      continue;
    }
    if (s.piece === "ramp" && s.part === "board") { // play it: read each line, NEXT, then BOARD
      const said = await page.evaluate(() => { const a = document.getElementById("ssq-piece").contentWindow.__tp, l = a.core.lineUp(); if (l) { a.click("next"); return l.text; } if (a.core.goal() === "board") a.click("board"); return ""; });
      said && r.bubbles.add(said);
      await sleep(120);
      continue;
    }
    if (!s.piece) { await tick(page, 6); await page.keyboard.press("Enter"); await sleep(30); }
    else await sleep(60);
  }
  r.after = await page.evaluate(() => { const n = window.__ss.op; return { stars: n.stars, ghost3: n.found.has("ghost3"), sqPose: n.sqPose, moPose: n.moPose }; });
  await ctx.close();
  return r;
}
const CATCH_LINE = "I'll always come get you.";
for (const [label, outcomes, pieces, lines] of [
  ["SKIP", ["skip"], 1, true],
  ["a win", ["win"], 1, false],
  ["a miss, then a win", ["lose", "win"], 2, false],
]) {
  const r = await ropeRun(outcomes);
  const ropes = r.opened.filter((t) => t === "roperescue");
  g.check(`rope rescue (${label}): the piece opens ${pieces === 1 ? "once" : pieces + " times, once per try"}, between the ramp and boarding`, ropes.length === pieces && r.opened[0] === "ramp" && r.opened[r.opened.length - 1] === "ramp:board", r.opened);
  g.check(`rope rescue (${label}): the old GRAB and THROW are never offered, and the pad never hands back control`, !r.verbs.has("GRAB") && !r.verbs.has("THROW") && !r.pulses.has("cart") && !r.pulses.has("edge") && !r.controlOnPad, { verbs: [...r.verbs], pulses: [...r.pulses], controlOnPad: r.controlOnPad });
  g.check(`rope rescue (${label}): no goal chip about the old rope grab is up after the piece`, ![...r.chips].some((c) => /rope/i.test(c)), [...r.chips]);
  g.check(`rope rescue (${label}): the story goes on to the next beat (the ship leg opens)`, r.leg === true, r.after);
  g.check(`rope rescue (${label}): Chapter 3's end state is set (never-caught star, Squatch and Mops aboard)`, r.after.ghost3 === true && r.after.stars === r.before.stars + 250 && r.after.sqPose === "hidden" && r.after.moPose === "hidden", r.after);
  g.check(`rope rescue (${label}): the catch lines play once (${lines ? "from the boarding page, the rope was skipped" : "from the rope piece, not again after it"})`, r.bubbles.has(CATCH_LINE) === lines, [...r.bubbles]);
  g.check(`rope rescue (${label}): no page errors`, r.errors.length === 0, r.errors);
}

// ---- 2 and 3. Zip's line shows once, and a lost riddle round asks again ----
{
  const { ctx, page, errors } = await g.open("?ch=3", { width: 390, height: 844 }, spyZipLine);
  const outcomes = ["lose", "win"];
  const decks = [];
  let sceneAfterLoss = null, sceneAfterWin = null;
  for (let i = 0; i < 240 && !sceneAfterWin; i++) {
    const s = await page.evaluate(() => {
      const ss = window.__ss, n = ss.op, f = document.getElementById("ssq-piece");
      if (f && !f.__round) f.__round = (window.__rounds = (window.__rounds || 0) + 1);
      return { piece: f ? f.title : "", round: f ? f.__round : 0, phase: ss.ch3.phase, ctrl: n.ctrl, mops: ss.ch.mops, scene: n.scene };
    });
    if (s.piece === "ch3-found") {
      await page.evaluate(() => document.getElementById("ssq-piece").contentDocument.getElementById("next").click());
      await sleep(300);
      continue;
    }
    if (s.piece === "zipriddles") {
      if (!(await pieceReady(page, "zipriddles"))) continue;
      const ph = await page.evaluate(() => document.getElementById("ssq-piece").contentDocument.querySelector("canvas").__pieceApi.core.S.phase);
      if (ph === "intro") {
        await page.evaluate(() => document.getElementById("ssq-piece").contentDocument.querySelector("canvas").__pieceApi.click("next"));
        await sleep(250);
        continue;
      }
      const round = decks.length + 1;
      decks.push(await deckOf(page));
      const how = outcomes[round - 1] || "win";
      await endPiece(page, how);
      await sleep(400);
      if (how === "lose") {
        for (let k = 0; k < 12; k++) { await tick(page, 6); await sleep(30); }
        sceneAfterLoss = await page.evaluate(() => ({ scene: window.__ss.op.scene, phase: window.__ss.ch3.phase, piece: (document.getElementById("ssq-piece") || {}).title || "" }));
      }
      continue;
    }
    if (decks.length >= 2 && s.scene === "P3") { sceneAfterWin = s; break; }
    if (s.phase === "p2" && s.ctrl && s.mops && decks.length === 0) {
      await page.evaluate(() => { const n = window.__ss.op; n.mo.x = 230; n.mo.y = 480; });
      await tick(page, 3);
      await page.evaluate(() => { window.__ss.actionDown(); window.__ss.actionUp && window.__ss.actionUp(); });
      await tick(page, 4);
      continue;
    }
    await tick(page, 6);
    await page.keyboard.press("Enter");
    await sleep(40);
  }
  const zipLine = await page.evaluate(() => window.__zipLine || []);
  g.check("Zip's first line is drawn by one page only, ch3-found, from the chapter's start through the riddles", zipLine.length === 1 && zipLine[0].endsWith("/pieces/ch3-found.html"), zipLine);
  g.check("a lost riddle round does not move the story on: it asks the riddles again", decks.length >= 2 && !!sceneAfterLoss && sceneAfterLoss.scene === "P2" && sceneAfterLoss.phase === "p2" && sceneAfterLoss.piece === "zipriddles", { rounds: decks.length, sceneAfterLoss });
  g.check("the second round asks different riddles than the lost one", decks.length >= 2 && decks[0].length > 0 && decks[1].length > 0 && decks[1].every((q) => !decks[0].includes(q)), decks);
  g.check("a won riddle round moves the story on to the temple", !!sceneAfterWin && sceneAfterWin.scene === "P3", sceneAfterWin);
  g.check("the riddles opened twice in all (one lost, one won)", decks.length === 2, decks.length);
  // (2026-12-11, the temple piece) the won round goes on to the temple, played as its own piece, and its SKIP goes on to the pad
  let templeUp = false;
  for (let k = 0; k < 60 && !templeUp; k++) { templeUp = (await pieceNow(page)) === "temple"; if (!templeUp) await sleep(100); }
  g.check("after the won riddles the temple opens as a piece (pieces/temple.html)", templeUp);
  let padAfter = null;
  if (templeUp) {
    for (let k = 0; k < 40; k++) { if (await page.evaluate(() => { const c = document.getElementById("ssq-piece").contentWindow; return !!(c && c.__tp); })) break; await sleep(100); }
    await page.evaluate(() => document.getElementById("ssq-piece").contentWindow.__tp.click("skip"));
    for (let k = 0; k < 120 && !padAfter; k++) {
      const sc = await page.evaluate(() => window.__ss.op.scene);
      if (sc === "P4") padAfter = sc; else { await tick(page, 4); await page.keyboard.press("Enter"); await sleep(30); }
    }
  }
  g.check("SKIP on the temple still plays its lines and goes on to the pad (P4)", padAfter === "P4", padAfter);
  g.check("riddles story run: no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---- SKIP after a loss still moves on, on both pieces ----
{
  const { ctx, page, errors } = await g.open("?ch=1", { width: 390, height: 844 });
  for (let i = 0; i < 10; i++) await page.evaluate(() => window.__ss && window.__ss.tick(0.05));
  for (const [beat, title] of [["ch3-riddles", "zipriddles"], ["ch3-rope", "roperescue"]]) {
    await page.evaluate((b) => { window.__done = 0; window.SSQ.beat(b).open(() => { window.__done++; }); }, beat);
    await pieceReady(page, title);
    await endPiece(page, "lose");
    await sleep(400);
    const afterLoss = await page.evaluate(() => ({ done: window.__done, piece: (document.getElementById("ssq-piece") || {}).title || "" }));
    g.check(`${beat}: a lost round does not call the story back, it opens the piece again`, afterLoss.done === 0 && afterLoss.piece === title, afterLoss);
    await pieceReady(page, title);
    await endPiece(page, "skip");
    await sleep(300);
    const afterSkip = await page.evaluate(() => ({ done: window.__done, piece: !!document.getElementById("ssq-piece") }));
    g.check(`${beat}: SKIP after a loss moves on`, afterSkip.done === 1 && afterSkip.piece === false, afterSkip);
  }
  g.check("skip runs: no page errors", errors.length === 0, errors);
  await ctx.close();
}
await g.finish("ch3-play");
