/**
 * Chapter 3's pad after the temple, played as pieces (src/modules/ch3-ramp.js: pieces/ramp.html, then Rope Rescue once,
 * then pieces/ramp.html part "board"), with real touch taps at 390x844, the way a phone plays it:
 *   - nothing moves on by itself: each step waits for its tap (each line, HIDE, SING, STOP, BOARD),
 *   - Squatch walks to the barrel himself (HIDE · barrel); he is not put in it,
 *   - SING pulls the rover off the ramp toward the barrel; STOP leaves it looking around; BOARD gets Squatch up the ramp,
 *   - Mops's short sad walk to the edge has no new words, then he floats ("Whoa. Low gravity." / "MOPS?!"),
 *   - Rope Rescue opens once, then the boarding page: Zip's "Rovers, cargo hold!", the catch lines only if the rescue was
 *     skipped, BOARD · ship, and the story ends the chapter (the never-caught +250, the sneaky star, the tally, Chapter 4),
 *   - a catch (the rover reaches the barrel, or sees Squatch) plays the old catch lines and the same step starts again,
 *   - SKIP during the sneak goes straight to Mops's walk,
 *   - every word the pages draw is a line the old pad already had, word for word; tap targets are 44 px or more.
 *   node tests/ch3-ramp.mjs
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9187, name: "ch3-ramp" });
const PHONE = { width: 390, height: 844 };
const touch = async (page) => page.setViewport({ ...PHONE, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

// The old pad's words (its file, its catches, and the HUD's method lines), read from git before this change, so the list cannot drift.
let old = "";
try {
  old = ["src/game/30-ch3.js", "src/game/25-capture.js", "src/game/80-hud.js"].map((f) => execFileSync("git", ["show", "81560e86:" + f], { cwd: root, encoding: "utf8" })).join("\n");
} catch (e) {}
const LINES = [
  "Rover's on the ramp. Go on. Sing it.", "...It's still our song. For now.",
  "WOOKIE?!", "Just a fuzzy mop! In a barrel. Very fuzzy.", "...Back to the ramp.",
  "Loose rug! ROLL IT UP!", "That's pretzel packing! Back in the barrel, uh, pretzels.",
  "I'll... get some air.", "Whoa. Low gravity.", "MOPS?!",
  "Rovers, cargo hold!", "I'll always come get you.", "...I know, kiddo.",
  "Squatch: hide in the barrel", "Squatch: get the rover off the ramp", "Squatch: run to the ship", "Squatch: get on board",
  "ZIP'S PRETZELS", "Mars deliveries daily!", "PRETZELS", "EDGE", "ZIP",
];
const LABELS = ["HIDE · barrel", "SING · song", "STOP · singing", "BOARD · ship"];
const CHROME = ["NEXT", "SKIP", "Squatch", "Mops", "Zip", "Rover", "!", "♪", "Z"];
const oldHas = (t) => {
  if (old.includes(t)) return true;
  const [verb, thing] = t.split(" · ");
  return !!thing && old.includes(`"${verb}"`) && old.includes(`"${thing}"`);
};
g.check("the word list is the old pad's own words (read from git)", !!old && LINES.concat(LABELS).every(oldHas), LINES.concat(LABELS).filter((t) => !oldHas(t)));
const ALLOWED = LINES.concat(LABELS, CHROME);
const allowedText = (t) => ALLOWED.some((a) => a === t || (` ${a} `).includes(` ${t} `));
const spyText = (page) =>
  page.evaluateOnNewDocument(() => {
    if (!/\/pieces\/ramp\.html/.test(location.pathname)) return;
    const seen = (window.top.__rampText = window.top.__rampText || []);
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      try { const s = String(t); if (!seen.includes(s)) seen.push(s); } catch (e) {}
      return orig.call(this, t, ...r);
    };
  });

const tp = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const a = f && f.title === "ramp" && f.contentWindow && f.contentWindow.__tp; return (${expr});`));
const pieceNow = (page) => page.evaluate(() => { const f = document.getElementById("ssq-piece"); const a = f && f.contentWindow && f.contentWindow.__tp; return f ? f.title + (a && a.part === "board" ? ":board" : "") : ""; });
async function waitFor(page, expr, ms = 8000) {
  for (let t = 0; t < ms; t += 50) { if (await tp(page, expr)) return true; await sleep(50); }
  return false;
}
async function waitPiece(page, want, ms = 10000) {
  for (let t = 0; t < ms; t += 100) { if ((await pieceNow(page)) === want && (want !== "ramp" && want !== "ramp:board" || (await tp(page, "a && a.U.frame > 2")))) return true; await sleep(100); }
  return false;
}
async function tap(page, id) {
  const r = await tp(page, `a && a.rects()[${JSON.stringify(id)}]`);
  if (!r) return false;
  await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2);
  await sleep(60);
  return true;
}
const lineNow = (page) => tp(page, "a && a.core.lineUp() && a.core.lineUp().text");
async function readLines(page, n) { // n lines, each read, held a moment (it must not move on), then NEXT
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = await lineNow(page);
    if (!t) break;
    await sleep(500);
    if ((await lineNow(page)) !== t) { out.push("MOVED ON BY ITSELF: " + t); break; }
    out.push(t);
    await tap(page, "next");
    await sleep(120);
  }
  return out;
}
async function open(beforeGoto) {
  const run = await g.open("?scene=P4", PHONE, async (page) => { await touch(page); beforeGoto && (await beforeGoto(page)); });
  const up = await waitPiece(run.page, "ramp");
  return { ...run, up };
}
const yellowCount = (page) =>
  tp(page, `(() => { const c = f.contentDocument.querySelector("canvas"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - 255) < 14 && Math.abs(d[i + 1] - 207) < 18 && Math.abs(d[i + 2] - 51) < 30) n++; return n; })()`);

// The Chapter 3 tally is page text (src/modules/chapter-tally.js): every row, the title, the label and number inside a row, and NEXT
// must sit inside the screen and inside the board, with no two boxes overlapping (2026-12-11: on a phone the two-line "never caught"
// reason overlapped and the card cut off at "Total").
const tallyBoxes = (page) =>
  page.evaluate(() => {
    const root = document.getElementById("ss-chapter-tally");
    if (!root || getComputedStyle(root).display === "none") return null;
    const box = (n) => { const r = n.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, t: (n.textContent || "").slice(0, 90) }; };
    const items = [root.querySelector("#ss-tally-title"), ...root.querySelectorAll("[data-tally-row]"), root.querySelector("#ss-tally-next")].filter(Boolean).map(box);
    const spans = [...root.querySelectorAll("[data-tally-row] > span")].map(box);
    return { items, spans, board: box(root), view: { w: innerWidth, h: innerHeight }, rows: root.querySelectorAll("[data-tally-row]").length, scrolls: root.scrollHeight > root.clientHeight + 1 };
  });
function tallyProblems(b) {
  if (!b) return ["the tally board is not up"];
  const bad = [];
  const inside = (r, o) => r.x >= o.x - 0.5 && r.y >= o.y - 0.5 && r.x + r.w <= o.x + o.w + 0.5 && r.y + r.h <= o.y + o.h + 0.5;
  const screen = { x: 0, y: 0, w: b.view.w, h: b.view.h };
  const all = b.items.concat(b.spans);
  for (const r of all) { if (!inside(r, screen)) bad.push("off screen: " + r.t); if (!inside(r, b.board)) bad.push("outside the board: " + r.t); }
  const hit = (a, c) => a.x < c.x + c.w - 0.5 && c.x < a.x + a.w - 0.5 && a.y < c.y + c.h - 0.5 && c.y < a.y + a.h - 0.5;
  for (let i = 0; i < b.items.length; i++) for (let j = i + 1; j < b.items.length; j++) if (hit(b.items[i], b.items[j])) bad.push("overlap: " + b.items[i].t + " / " + b.items[j].t);
  const byRow = {};
  b.spans.forEach((r) => (byRow[Math.round(r.y)] = (byRow[Math.round(r.y)] || []).concat(r)));
  for (const k of Object.keys(byRow)) { const l = byRow[k]; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (hit(l[i], l[j])) bad.push("label and number overlap: " + l[i].t); }
  if (b.rows < 7) bad.push("rows missing: " + b.rows);
  return bad;
}

// ---------- 1. A clean run, then the rope (won) and boarding; the chapter ends ----------
{
  const { ctx, page, errors, up } = await open(spyText);
  g.check("after the temple the ramp opens as a piece (?scene=P4)", up);
  const stars0 = await page.evaluate(() => window.__ss.op.stars);
  await sleep(1500);
  g.check("the first line waits for NEXT, and no yellow shows while it is up", (await lineNow(page)) === "Rover's on the ramp. Go on. Sing it." && (await yellowCount(page)) === 0);
  const rects = await tp(page, "a.rects()");
  g.check("NEXT and SKIP are at least 44 px", ["next", "skip"].every((k) => rects[k] && rects[k].w >= 44 && rects[k].h >= 44), rects);
  g.check("the two arrival lines, each on NEXT", JSON.stringify(await readLines(page, 2)) === JSON.stringify(["Rover's on the ramp. Go on. Sing it.", "...It's still our song. For now."]));
  await sleep(1200);
  g.check("then HIDE · barrel is the goal, and Squatch is not put in the barrel by the story", (await tp(page, "a.core.goal()")) === "hide" && !(await tp(page, "a.S.sq.inBarrel")) && (await yellowCount(page)) > 50);
  const from = await tp(page, "[a.S.sq.x, a.S.sq.y]");
  await tap(page, "hide");
  g.check("HIDE · barrel: Squatch walks there himself and climbs in (only his eyes show)", await waitFor(page, "a.S.sq.inBarrel && a.S.step === 'sneak'"));
  g.check("he walked from where he stood, not a jump", from[0] < 100, from);
  await sleep(1500);
  g.check("then SING is the goal, and the rover stays on its ramp until he sings", (await tp(page, "a.core.goal()")) === "sing" && (await tp(page, "a.S.rov.state")) === "guard");
  const home = await tp(page, "a.S.rov.x");
  await tap(page, "sing");
  g.check("SING pulls the rover off the ramp toward the barrel, and STOP · singing becomes the goal", await waitFor(page, "a.core.goal() === 'stop'", 5000) && (await tp(page, "a.S.rov.x")) < home - 30);
  await tap(page, "stop");
  await sleep(300);
  g.check("STOP: the rover stops and looks around; BOARD · ship is the goal", (await tp(page, "a.S.rov.state")) === "puzzled" && (await tp(page, "a.core.goal()")) === "board");
  const all = await tp(page, "a.rects()");
  g.check("every tap target is at least 44 px (BOARD, SKIP)", Object.values(all).every((r) => r.w >= 44 && r.h >= 44), all);
  await tap(page, "board");
  g.check("BOARD · ship: Squatch runs up the ramp into the ship without a catch", await waitFor(page, "a.S.sq.aboard || a.S.step === 'float'", 6000) && (await tp(page, "a.S.catches")) === 0);
  g.check("Mops's line before his walk waits for NEXT", (await lineNow(page)) === "I'll... get some air.");
  await sleep(500); await tap(page, "next");
  await sleep(600);
  const walk = await tp(page, "({ walking: a.S.mo.walk, sad: a.S.mo.sad, line: a.core.lineUp() })");
  g.check("the short sad walk to the edge: Mops walks with his head down, and no words are on screen", walk.walking && walk.sad && !walk.line, walk);
  g.check("then he floats, and the two old lines wait for NEXT", await waitFor(page, "a.core.lineUp() && a.core.lineUp().text === 'Whoa. Low gravity.'", 15000) && (await tp(page, "a.S.mo.float > 0")));
  g.check("Whoa. Low gravity. / MOPS?!", JSON.stringify(await readLines(page, 2)) === JSON.stringify(["Whoa. Low gravity.", "MOPS?!"]));
  g.check("then Rope Rescue opens (once)", await waitPiece(page, "roperescue"));
  // win the rope the way the play test does: its end card after a win
  for (let i = 0; i < 40; i++) { if (await page.evaluate(() => { const c = document.getElementById("ssq-piece").contentDocument.querySelector("canvas"); return !!(c && c.__pieceApi && c.__pieceApi.core); })) break; await sleep(100); }
  await page.evaluate(() => { const a = document.getElementById("ssq-piece").contentDocument.querySelector("canvas").__pieceApi; a.core.S.phase = "won"; a.core.S.points = 200; a.U.card = "won"; a.click("back"); });
  g.check("after the rescue the boarding page opens", await waitPiece(page, "ramp:board"));
  const board = await readLines(page, 4);
  g.check("boarding after a won rescue: only Zip's line (the rope piece already played the catch lines)", JSON.stringify(board) === JSON.stringify(["Rovers, cargo hold!"]), board);
  g.check("the rover rolls up into the ship, then BOARD · ship is the goal", await waitFor(page, "a.core.goal() === 'board'", 8000));
  await tap(page, "board");
  let leg = false, tally = false, tallyChecked = false;
  for (let i = 0; i < 200 && !leg; i++) {
    const s = await page.evaluate(() => { const n = window.__ss.op; return { piece: !!document.getElementById("ssq-piece"), leg: !!document.getElementById("ssq-ship-leg"), panel: n.cur && n.cur.k === "panel" ? n.cur.id : "" }; });
    leg = s.leg; tally = tally || s.panel === "tally3";
    if (s.panel === "tally3" && !tallyChecked) {
      tallyChecked = true;
      for (let t = 0; t < 8000 && !(await tallyBoxes(page)); t += 50) await sleep(50); // wait for the board itself, not a fixed delay
      await sleep(150);
      const phoneBoard = await tallyBoxes(page);
      g.check("the tally at 390x844: every row, title and NEXT sits inside the screen and the board, none overlap, nothing scrolls", tallyProblems(phoneBoard).length === 0 && !phoneBoard.scrolls, tallyProblems(phoneBoard));
      g.check("the tally shows the reason, Times caught, the chapter score and Total as rows (not cut off)", phoneBoard && ["without being caught", "Times caught", "Chapter score", "Total"].every((w) => phoneBoard.items.some((i) => i.t.includes(w)) || phoneBoard.spans.some((i) => i.t.includes(w))), phoneBoard && phoneBoard.items.map((i) => i.t));
      await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
      await sleep(500);
      const sideBoard = await tallyBoxes(page);
      g.check("the tally at 844x390: the same, every row inside the screen, none overlap", tallyProblems(sideBoard).length === 0 && !sideBoard.scrolls, tallyProblems(sideBoard));
      await page.setViewport({ ...PHONE, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
      await sleep(300);
    }
    if (!s.piece && !leg) {
      // The ticks can open the tally themselves. A tap within 0.3 s of a panel opening is kept and applied at 0.3 s
      // (00-core.js nf, 60-frame-draw.js tapLate), so an Enter sent right after the tally opens would close it before the
      // check below reads it (the 2026-12-12 flake under load). Send no Enter while the unchecked tally is up.
      const opened = await page.evaluate(() => { for (let k = 0; k < 4; k++) window.__ss.tick(0.05); const n = window.__ss.op; return !!(n.cur && n.cur.k === "panel" && n.cur.id === "tally3"); });
      if (!(opened && !tallyChecked)) await page.keyboard.press("Enter");
    }
    await sleep(60);
  }
  const end = await page.evaluate(() => { const n = window.__ss.op; return { stars: n.stars, ghost3: n.found.has("ghost3"), sneak: n.found.has("sneak-p4"), caught: window.__ss.ch3.caught }; });
  g.check("the chapter ends: the Chapter 3 tally, then the ship leg to Chapter 4", tally && leg, { tally, leg });
  g.check("a clean run keeps the sneaky star (sneak-p4) and the never-caught +250", end.sneak && end.ghost3 && end.caught === 0 && end.stars >= stars0 + 250, { stars0, end });
  const drawn = await page.evaluate(() => window.__rampText || []);
  const odd = drawn.filter((t) => t.trim() && !allowedText(t));
  g.check("every word the ramp pages drew is an old pad line (or a button or label already in the game)", drawn.length > 10 && odd.length === 0, odd);
  g.check("clean run: no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2. Two catches, each retries the same step; SKIP during the sneak; the rope skipped ----------
{
  const { ctx, page, errors, up } = await open();
  g.check("catch run: the ramp opens", up);
  await readLines(page, 2);
  await waitFor(page, "a.core.goal() === 'hide'"); await tap(page, "hide");
  await waitFor(page, "a.S.sq.inBarrel && a.S.step === 'sneak'");
  await tap(page, "sing"); // and never STOP: the rover reaches the barrel
  const lured = await waitFor(page, "a.core.lineUp() && a.core.lineUp().text === 'WOOKIE?!'", 12000);
  g.check("singing too long: the rover reaches the barrel and sees him (its \"!\"), the old catch lines play", lured && (await tp(page, "a.S.rov.alert > 0")));
  g.check("the barrel catch's three lines", JSON.stringify(await readLines(page, 3)) === JSON.stringify(["WOOKIE?!", "Just a fuzzy mop! In a barrel. Very fuzzy.", "...Back to the ramp."]));
  const back = await tp(page, "({ step: a.S.step, inBarrel: a.S.sq.inBarrel, rover: a.S.rov.state, home: a.S.rov.x === 330, catches: a.S.catches, goal: a.core.goal() })");
  g.check("the same step again: Squatch still in the barrel, the rover back on its ramp, SING is the goal", back.step === "sneak" && back.inBarrel && back.rover === "guard" && back.home && back.catches === 1 && back.goal === "sing", back);
  await tap(page, "board"); // BOARD while the rover is on guard: it sees him on the way
  const seen = await waitFor(page, "a.core.lineUp() && a.core.lineUp().text === 'Loose rug! ROLL IT UP!'", 8000);
  const cone = await tp(page, "a.S.rov.alert > 0 && a.S.rov.state === 'guard'");
  g.check("BOARD with the rover still looking: its cone (drawn, red) holds Squatch, the old ramp catch lines play", seen && cone);
  g.check("the ramp catch's two lines", JSON.stringify(await readLines(page, 2)) === JSON.stringify(["Loose rug! ROLL IT UP!", "That's pretzel packing! Back in the barrel, uh, pretzels."]));
  g.check("again the same step: back in the barrel, two catches", (await tp(page, "a.S.step === 'sneak' && a.S.sq.inBarrel && a.S.catches === 2")));
  await tap(page, "skip");
  await sleep(200);
  g.check("SKIP during the sneak goes straight to Mops's walk (his line waits)", (await lineNow(page)) === "I'll... get some air." && (await tp(page, "a.S.skippedSneak")));
  await tap(page, "skip");
  g.check("SKIP again closes the page; Rope Rescue opens", await waitPiece(page, "roperescue"));
  for (let i = 0; i < 40; i++) { if (await page.evaluate(() => { const c = document.getElementById("ssq-piece").contentDocument.querySelector("canvas"); return !!(c && c.__pieceApi); })) break; await sleep(100); }
  await page.evaluate(() => document.getElementById("ssq-piece").contentDocument.querySelector("canvas").__pieceApi.click("skip"));
  g.check("after a skipped rescue the boarding page opens", await waitPiece(page, "ramp:board"));
  const board = await readLines(page, 1);
  await waitFor(page, "a.core.lineUp()", 8000);
  const more = await readLines(page, 3);
  g.check("boarding after a skipped rescue: Zip's line, then the catch lines here", JSON.stringify(board.concat(more)) === JSON.stringify(["Rovers, cargo hold!", "I'll always come get you.", "...I know, kiddo."]), board.concat(more));
  await waitFor(page, "a.core.goal() === 'board'", 8000); await tap(page, "board");
  let end = null;
  for (let i = 0; i < 200 && !end; i++) {
    const s = await page.evaluate(() => ({ piece: !!document.getElementById("ssq-piece"), leg: !!document.getElementById("ssq-ship-leg") }));
    if (s.leg) end = await page.evaluate(() => { const n = window.__ss.op; return { ghost3: n.found.has("ghost3"), sneak: n.found.has("sneak-p4"), caught: window.__ss.ch3.caught }; });
    else if (!s.piece) { await page.evaluate(() => { for (let k = 0; k < 4; k++) window.__ss.tick(0.05); }); await page.keyboard.press("Enter"); }
    await sleep(60);
  }
  g.check("the two catches count in the story: no sneaky star, no never-caught +250", !!end && end.caught === 2 && !end.sneak && !end.ghost3, end);
  g.check("catch run: no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 3. The old ramp, float and rope code is gone from src/game ----------
{
  // (2026-12-12) 30-ch3.js is gone: Chapter 3's block is the end of 25-capture.js, from its "Chapter 3, Phobos" comment.
  const src = (() => { const all = readFileSync(join(root, "src", "game", "25-capture.js"), "utf8"); return all.slice(all.indexOf("// Chapter 3, Phobos (scenes P0 to P4)")); })();
  g.check("the old ramp rover, BOARD spot, float and rope aftermath are gone (no l6, r6, c6, p4a, p4b, cart, edge)", !/function (l6|r6|c6|y6)\(/.test(src) && !/p4a|p4b|ringOf\("(cart|edge|ramp)"\)|Q\.rope|floatT/.test(src));
  g.check("the story opens the ramp beat with a fallback", /window\.SSQ\.beat\("ch3-ramp"\)/.test(src) && /if \(!\(b && b\.open\(done\)\)\) lines\(\);/.test(src));
}
await g.finish("ch3-ramp");
