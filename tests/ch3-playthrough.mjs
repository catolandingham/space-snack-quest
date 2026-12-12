/**
 * Plays all of Chapter 3 on a phone (390x844), start to end, with real touches, the way a kid does:
 *   Leg 2 lands -> Zip finds them (piece) -> the story's lines -> ASK · Zip (walk there by tapping) -> Zip's riddles (piece)
 *   -> the temple (piece) -> the pad ramp and float (piece) -> Rope Rescue (piece) -> the boarding page (piece)
 *   -> the Chapter 3 tally -> Leg 3 opens.
 * Run 1 plays every piece for real. Run 2 taps SKIP on every piece and still finishes the chapter.
 *
 * What is played for real, and what is not:
 *   - Found, riddles, temple, ramp and boarding: played with touches on the things the pieces offer. Riddles: the test reads
 *     the right button from the page's own state and taps it (a kid who knows every answer).
 *   - Rope Rescue: the page's own kid bot ("careful", `autoplay`) does the swinging and the leap (the piece has no scripted
 *     route; ch2-playthrough does the same for the pump bell). The test taps GO and, if the bot falls, TRY AGAIN, by touch.
 *   - Nothing is forced: no end state is written, no position is set. Leg 2 itself is not played here (tests/ship-trip.mjs
 *     plays it); the chapter starts where Leg 2 lands (?ch=3).
 * Checks: the order of beats; nothing moves on without a tap (every line, card and panel is held 700 ms and must still be
 * up); every line shown is in the approved lines (tests/ch3-lines.mjs); phase p1 (the old pad hide) is never entered; the
 * never-caught star and Leg 3 at the end.
 *   node tests/ch3-playthrough.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";
import { ENGINE_LINES, TEMPLE_LINES, RAMP_LINES, LABELS, CHROME, PIECE_FILES, TALLY_WORDS } from "./ch3-lines.mjs";

const g = await startGame({ port: 9190, name: "ch3-playthrough" });
const PHONE = { width: 390, height: 844 };
const touch = async (page) => page.setViewport({ ...PHONE, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

// ---------- the approved lines ----------
const SRC = Object.fromEntries(PIECE_FILES.map((f) => [f, readFileSync(join(root, "pieces", f), "utf8")]));
const pieceLiteral = (file, t) => !!SRC[file] && (SRC[file].includes(t) || t.split(/\s+/).every((w) => w.length < 3 || SRC[file].includes(w))); // a piece's own words (proposed, in its source)
const engineOk = (t) => ENGINE_LINES.some((l) => l === t) || /^(Which way to the|Could you take us to the) .+ stand\?$/.test(t); // (the stand's name comes from the game: SSQ.snack("family"))
// A piece wraps a long line over several draws: a drawn piece of a line, cut at spaces, counts as that line.
const fragmentOf = (list, t) => list.some((a) => a === t || (` ${a} `).includes(` ${t} `));
const pieceLineOk = (title, t) => (title === "temple" ? TEMPLE_LINES : title === "ramp" ? RAMP_LINES : []).includes(t);

// Every string a piece page draws (canvas text), with the page it came from.
const spyText = (page) =>
  page.evaluateOnNewDocument(() => {
    if (!/\/pieces\//.test(location.pathname)) return;
    const seen = (window.top.__drawn = window.top.__drawn || []);
    const file = location.pathname.split("/").pop();
    // one record per piece page that opened (a retry is a new page): the distinct strings it drew, for the repeat count
    const doc = { file, items: [] };
    (window.top.__docs = window.top.__docs || []).push(doc);
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      try { const k = file + "\u0001" + String(t); if (!seen.includes(k)) seen.push(k); if (!doc.items.includes(String(t))) doc.items.push(String(t)); } catch (e) {}
      return orig.call(this, t, ...r);
    };
  });

// ---------- reading the page ----------
const readState = (page) =>
  page.evaluate(() => {
    const ss = window.__ss, n = ss.op, f = document.getElementById("ssq-piece");
    const tp = f && f.contentWindow && f.contentWindow.__tp;
    const leg = document.getElementById("ssq-ship-leg");
    const board = document.getElementById("ss-chapter-tally");
    return {
      piece: f ? f.title : "", part: tp && tp.part === "board" ? "board" : "",
      scene: n.scene, phase: ss.ch3.phase, ctrl: n.ctrl, mops: ss.ch.mops,
      cur: n.cur ? { k: n.cur.k, id: n.cur.id || "", text: n.cur.b ? n.cur.b.text : "" } : null,
      verb: n.act ? n.act.verb : "", leg: leg ? (leg.getAttribute("src") || "") : "",
      board: !!(board && getComputedStyle(board).display !== "none"),
    };
  });
const tp = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const a = f && f.contentWindow && f.contentWindow.__tp; return (${expr});`));
const pieceApi = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const c = f && f.contentDocument && f.contentDocument.querySelector("canvas"); const a = c && c.__pieceApi; return (${expr});`));

// ---------- touches ----------
async function tapPage(page, x, y) { await page.touchscreen.tap(x, y); await sleep(80); }
async function tapBigButton(page) {
  const b = await page.evaluate(() => { const e = [...document.querySelectorAll("[data-pad]")].find((q) => q.getAttribute("role") === "button"); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (!b) return false;
  await tapPage(page, b.x, b.y);
  return true;
}
async function tapTp(page, id) { // a thing a __tp piece reports (page coordinates already)
  const r = await tp(page, `a && a.rects()[${JSON.stringify(id)}]`);
  if (!r) return false;
  await tapPage(page, r.x + r.w / 2, r.y + r.h / 2);
  return true;
}
async function tapPieceButton(page, id) { // a button on a canvas piece (riddles, rope)
  const r = await page.evaluate((id) => {
    const f = document.getElementById("ssq-piece"), c = f && f.contentDocument.querySelector("canvas"), a = c && c.__pieceApi;
    const b = a && a.U && a.U.buttons && a.U.buttons.find((q) => q.id === id);
    if (!b) return null;
    const fr = f.getBoundingClientRect(), cr = c.getBoundingClientRect();
    return { x: fr.left + cr.left + b.x + b.w / 2, y: fr.top + cr.top + b.y + b.h / 2 };
  }, id);
  if (!r) return false;
  await tapPage(page, r.x, r.y);
  return true;
}
async function tapFoundButton(page, id) { // the found piece's own DOM buttons
  const r = await page.evaluate((id) => {
    const f = document.getElementById("ssq-piece"), b = f && f.contentDocument.getElementById(id);
    if (!b) return null;
    const fr = f.getBoundingClientRect(), br = b.getBoundingClientRect();
    return { x: fr.left + br.left + br.width / 2, y: fr.top + br.top + br.height / 2 };
  }, id);
  if (!r) return false;
  await tapPage(page, r.x, r.y);
  return true;
}

// ---------- one run ----------
async function run(mode) {
  const { ctx, page, errors } = await g.open("?ch=3&debug=1", PHONE, async (p) => { await touch(p); await spyText(p); });
  const log = { mode, beats: [], shown: [], heldFails: [], odd: [], errors, taps: 0, ropeTries: 0, riddleTaps: 0 };
  const beat = (b) => { if (log.beats[log.beats.length - 1] !== b) log.beats.push(b); };
  await page.evaluate(() => { // record every value the pad's phase takes
    const Q = window.__ss.ch3; let v = Q.phase; window.__phases = [v];
    Object.defineProperty(Q, "phase", { get: () => v, set: (x) => { v = x; window.__phases.push(x); }, configurable: true, enumerable: true });
  });
  const say = (who, t) => { log.shown.push(who + ": " + t); };

  // A line, card or panel waits for its tap: still the same 700 ms later.
  async function holdThenTap(read, label, tap) {
    await sleep(700);
    const again = await read();
    if (again !== label) log.heldFails.push({ was: label, then: again });
    await tap();
    log.taps++;
  }

  const deadline = Date.now() + 10 * 60 * 1000;
  let last = "";
  let ropeBotOn = false;
  let templeStage = 0, rampStage = 0, boardStage = 0, riddleLast = "";
  while (Date.now() < deadline) {
    const s = await readState(page);
    if (s.leg) { beat("leg3"); log.leg = s.leg; break; }
    if (s.board) {
      beat("panel:tally3");
      const words = await page.evaluate(() => [...document.querySelectorAll("#ss-chapter-tally [data-tally-row]")].map((r) => r.textContent));
      log.tallyRows = words;
      if (process.env.SSQ_TALLY_SHOT && mode === "play") await page.screenshot({ path: process.env.SSQ_TALLY_SHOT });
      const read = async () => ((await readState(page)).board ? "tally3" : "gone");
      await holdThenTap(read, "tally3", async () => {
        const r = await page.evaluate(() => { const b = document.getElementById("ss-tally-next"); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
        r && (await tapPage(page, r.x, r.y));
      });
      await sleep(300);
      continue;
    }
    if (s.piece) {
      const title = s.piece + (s.part ? ":" + s.part : "");
      beat(title);
      if (title === "ch3-found") {
        if (mode === "skip") { await sleep(500); await tapFoundButton(page, "skip"); await sleep(300); continue; }
        await sleep(900);
        const still = (await readState(page)).piece === "ch3-found";
        still || log.heldFails.push({ was: "ch3-found", then: "closed by itself" });
        await tapFoundButton(page, "next"); log.taps++;
        await sleep(400);
        continue;
      }
      if (title === "zipriddles") {
        if (mode === "skip") { await sleep(600); await tapPieceButton(page, "skip"); await sleep(300); continue; }
        const ps = await pieceApi(page, "a ? { ids: a.U.buttons.map((b) => b.id), phase: a.S.phase, card: a.U.card, ok: a.S.choices ? a.S.choices.findIndex((c) => c.ok) : -1, q: a.S.cur ? a.S.cur.q : '' } : null");
        if (!ps) { await sleep(100); continue; }
        if (ps.card === "won" && ps.ids.includes("back")) { await sleep(700); await tapPieceButton(page, "back"); log.taps++; await sleep(400); continue; }
        if (ps.ids.includes("choice0") && ps.ok >= 0) {
          if (ps.q !== riddleLast) { riddleLast = ps.q; log.riddles = (log.riddles || 0) + 1; await sleep(500); }
          await tapPieceButton(page, "choice" + ps.ok); log.riddleTaps++; await sleep(500); continue;
        }
        if (ps.ids.includes("next")) { await sleep(600); await tapPieceButton(page, "next"); log.taps++; await sleep(300); continue; }
        await sleep(120);
        continue;
      }
      if (title === "temple") {
        if (mode === "skip") { await sleep(600); await tapTp(page, "skip"); await sleep(300); continue; }
        const up = await tp(page, "a && a.U.frame > 2");
        if (!up) { await sleep(100); continue; }
        const lineText = await tp(page, "a.core.lineUp() && a.core.lineUp().text");
        if (lineText) {
          say("temple", lineText);
          await holdThenTap(async () => (await tp(page, "a.core.lineUp() && a.core.lineUp().text")) || "", lineText, () => tapTp(page, "next"));
          await sleep(200);
          continue;
        }
        const goal = await tp(page, "a.core.goal()");
        if (goal === "hide" && templeStage < 1) { await tapTp(page, "hide"); templeStage = 1; }
        else if (goal === "sing" && templeStage < 2) { await sleep(900); await tapTp(page, "sing"); templeStage = 2; await sleep(1800); }
        else if (goal === "m1" && templeStage < 3) { await tapTp(page, "m1"); templeStage = 3; }
        else if (goal === "m2" && templeStage < 4) { await tapTp(page, "m2"); templeStage = 4; }
        else if (goal === "exit") { await tapTp(page, "exit"); }
        await sleep(150);
        continue;
      }
      if (title === "ramp" || title === "ramp:board") {
        if (mode === "skip") {
          await sleep(600);
          await tapTp(page, "skip"); await sleep(400);
          if ((await readState(page)).piece === "ramp") { await tapTp(page, "skip"); await sleep(300); }
          continue;
        }
        const lineText = await tp(page, "a && a.core.lineUp() && a.core.lineUp().text");
        if (lineText) {
          say("ramp", lineText);
          await holdThenTap(async () => (await tp(page, "a && a.core.lineUp() && a.core.lineUp().text")) || "", lineText, () => tapTp(page, "next"));
          await sleep(200);
          continue;
        }
        const goal = await tp(page, "a && a.core.goal()");
        if (title === "ramp") {
          if (goal === "hide" && rampStage < 1) { await tapTp(page, "hide"); rampStage = 1; }
          else if (goal === "sing" && rampStage < 2) { await sleep(900); await tapTp(page, "sing"); rampStage = 2; }
          else if (goal === "stop" && rampStage < 3) { await tapTp(page, "stop"); rampStage = 3; }
          else if (goal === "board" && rampStage < 4) { await sleep(500); await tapTp(page, "board"); rampStage = 4; }
        } else if (goal === "board" && boardStage < 1) { await sleep(500); await tapTp(page, "board"); boardStage = 1; }
        await sleep(150);
        continue;
      }
      if (title === "roperescue") {
        if (mode === "skip") { await sleep(600); await tapPieceButton(page, "skip"); await sleep(300); continue; }
        const ps = await pieceApi(page, "a ? { ids: a.U.buttons.map((b) => b.id), card: a.U.card, phase: a.S.phase } : null");
        if (!ps) { await sleep(100); continue; }
        if (ps.card === "won" && ps.ids.includes("back")) { await sleep(700); await tapPieceButton(page, "back"); log.taps++; await sleep(400); continue; }
        if (ps.card && ps.ids.includes("again")) { await sleep(700); await tapPieceButton(page, "again"); log.ropeTries++; ropeBotOn = false; await sleep(400); continue; }
        if (ps.phase === "intro" && ps.ids.includes("go")) { await sleep(900); await tapPieceButton(page, "go"); log.taps++; await sleep(500); continue; }
        if (ps.phase === "play" && !ropeBotOn) { await pieceApi(page, "a.autoplay('careful')"); ropeBotOn = true; }
        await sleep(150);
        continue;
      }
      await sleep(100);
      continue;
    }
    // ---- the story's own screen ----
    if (s.cur && ["bub", "card", "panel", "fb", "wait", "cutaway"].includes(s.cur.k)) {
      const label = s.cur.k + ":" + (s.cur.text || s.cur.id);
      if (s.cur.k === "bub") say(s.mops ? "story(Mops)" : "story", s.cur.text);
      if (s.cur.k === "card" || s.cur.k === "panel") beat(s.cur.k + ":" + s.cur.id);
      if (label !== last) { last = label; }
      await holdThenTap(async () => { const x = await readState(page); return x.cur ? x.cur.k + ":" + (x.cur.text || x.cur.id) : ""; }, label, () => tapBigButton(page));
      await sleep(150);
      continue;
    }
    // Mops is in control at Zip's stand: walk there by tapping the pad, then ASK · Zip
    if (s.ctrl && s.scene === "P2" && s.phase === "p2") {
      beat("ask-zip");
      if (s.verb === "ASK") { await sleep(500); await tapBigButton(page); log.taps++; await sleep(600); continue; }
      const cv = await page.evaluate(() => { const c = document.querySelector("canvas").getBoundingClientRect(); return { l: c.left, t: c.top, w: c.width, h: c.height }; });
      await tapPage(page, cv.l + (230 / 960) * cv.w, cv.t + (440 / 640) * cv.h);
      await sleep(1500);
      continue;
    }
    await sleep(100); // a walk or an animation with nothing to tap: the story runs by itself, no tap is given
  }
  // what was drawn
  const drawn = await page.evaluate(() => window.__drawn || []);
  for (const k of drawn) {
    const [file, t] = k.split("\u0001");
    if (!t.trim() || /^[\d\s:+★/·.,!?%-]+$/.test(t)) continue;
    const title = file.replace(/\.html$/, "");
    const ok = LABELS.includes(t) || CHROME.includes(t) || fragmentOf(TEMPLE_LINES, t) || fragmentOf(RAMP_LINES, t) || fragmentOf(ENGINE_LINES, t) || /^Points: \d+$/.test(t) || pieceLiteral(file, t) || pieceLineOk(title, t);
    ok || log.odd.push(file + ": " + t);
  }
  // How many times each of the four repeated lines was put on screen in this whole play: the story's own bubbles, plus each piece
  // page that drew it (the riddles' win card carries "My star map's locked in the old temple." inside a longer line).
  const docs = await page.evaluate(() => (window.__docs || []).map((d) => ({ file: d.file, items: d.items })));
  const REPEATS = ["My star map's locked in the old temple.", "You sing, I turn.", "Whoa. Low gravity.", "MOPS?!"];
  log.repeats = {};
  for (const L of REPEATS) {
    const tail = /star map/.test(L) ? /star map's\s+locked\s+in\s+the\s+old\s+temple/ : null; // (a long line is drawn in wrapped pieces: join them)
    const story = log.shown.filter((x) => /^story/.test(x) && x.replace(/^story(\(Mops\))?: /, "") === L).length;
    const inDocs = docs.filter((d) => (tail ? tail.test(d.items.join(" ")) : d.items.includes(L))).length;
    log.repeats[L] = { story, pieces: inDocs, total: story + inDocs };
  }
  log.phases = await page.evaluate(() => window.__phases || []);
  log.end = await page.evaluate(() => { const n = window.__ss.op; return { ghost3: n.found.has("ghost3"), sneak: n.found.has("sneak-p4"), caught: window.__ss.ch3.caught, stars: n.stars }; });
  log.odd.push(...log.shown.filter((l) => !/^story/.test(l) ? false : !engineOk(l.replace(/^story(\(Mops\))?: /, ""))));
  console.log(`  [${mode}] beats: ${log.beats.join(" > ")}; phases: ${JSON.stringify(log.phases)}; lines shown: ${log.shown.length}`);
  await ctx.close();
  return log;
}

// ---------- run 1: every piece played ----------
const ORDER = ["card:ch3", "ch3-found", "ask-zip", "zipriddles", "temple", "ramp", "roperescue", "ramp:board", "panel:tally3", "leg3"];
const subOrder = (beats, want) => { let i = 0; for (const b of beats) if (b === want[i]) i++; return i === want.length; };
{
  const t0 = Date.now();
  const r = await run("play");
  const beats = r.beats.filter((b) => ORDER.includes(b));
  g.check(`Chapter 3 played for real runs the beats in order (${((Date.now() - t0) / 1000).toFixed(0)} s)`, subOrder(beats, ORDER) && beats.length === ORDER.length, r.beats);
  g.check("nothing moved on without a tap: every line, card, panel and piece screen was still up 700 ms later", r.heldFails.length === 0 && r.taps > 25, { fails: r.heldFails, taps: r.taps });
  g.check("every line shown is an approved line (story lines, the temple's and ramp's old lines) or a word in the piece's own file", r.odd.length === 0, r.odd);
  const real = r.phases.filter((p) => p);
  g.check("the pad's old hide phase (p1) is never entered: the phases are p2, p3, p4 in order", JSON.stringify(real) === JSON.stringify(["p2", "p3", "p4"]) , r.phases);
  g.check("a clean run keeps the never-caught star and the sneaky star, no catches", r.end.ghost3 && r.end.sneak && r.end.caught === 0, r.end);
  g.check("each of the four repeated lines is on screen once in a full play (the second copy of each is cut)", Object.values(r.repeats).every((c) => c.total === 1), r.repeats);
  g.check("the riddles were answered by touch (about ten right answers)", r.riddleTaps >= 8, r.riddleTaps);
  g.check("the tally showed its rows on the way out", !!r.tallyRows && r.tallyRows.some((t) => t.includes(TALLY_WORDS.never)) && r.tallyRows.some((t) => t.includes("Total")), r.tallyRows);
  g.check("Leg 3 opens at the end (ship/leg3.html)", /leg3\.html/.test(r.leg || ""), r.leg);
  g.check("play run: no page errors", r.errors.length === 0, r.errors);
  console.log(`  (rope tries: ${r.ropeTries + 1}, riddles asked: ${r.riddles}, lines shown: ${r.shown.length})`);
}

// ---------- run 2: SKIP on every piece ----------
{
  const t0 = Date.now();
  const r = await run("skip");
  const want = ["card:ch3", "ch3-found", "ask-zip", "zipriddles", "temple", "ramp", "roperescue", "panel:tally3", "leg3"];
  const beats = r.beats.filter((b) => want.concat("ramp:board").includes(b));
  g.check(`SKIP on every piece still finishes the chapter in order (${((Date.now() - t0) / 1000).toFixed(0)} s)`, subOrder(beats, want), r.beats);
  g.check("skip run: nothing moved on without a tap, and every line is approved", r.heldFails.length === 0 && r.odd.length === 0, { fails: r.heldFails, odd: r.odd });
  g.check("skip run: none of the four repeated lines shows twice", Object.values(r.repeats).every((c) => c.total <= 1), r.repeats);
  g.check("skip run: p1 is never entered", !r.phases.includes("p1"), r.phases);
  g.check("skip run: Leg 3 opens at the end", /leg3\.html/.test(r.leg || ""), r.leg);
  g.check("skip run: no page errors", r.errors.length === 0, r.errors);
}
await g.finish("ch3-playthrough");
