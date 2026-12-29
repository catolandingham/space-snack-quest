/**
 * Plays all of Chapter 3 on a phone (390x844), from its card to the sunset pad and on to Leg 3, with real touches:
 *   the card -> found -> the depot -> the song and the float -> Rope Rescue -> boarding -> Leg 3 opens, with no score card (there is nothing to count).
 * Run 1 plays every page. Run 2 taps SKIP on every page, and the story says the lines that were not heard. Runs 3 and 4 tap SKIP
 * partway through every page: the depot while he sneaks ("mid"), and after the first robot choked on his fur ("late").
 * What is not a plain tap: in Rope Rescue the page's own kid bot ("careful") swings and leaps (it has no scripted route), and
 * in the depot, where he has to walk, the test taps the floor by the door. Nothing is forced: no end state is written.
 * Checks: the order; nothing moves on without a tap (each line, picture and card is still up 700 ms later); every word drawn in
 * the chapter is in the approved lists (tests/ch3-lines.mjs) and none is a removed one; every story line is said once; no score card, and the Total carries on.
 *   node tests/ch3-playthrough.mjs            SSQ_SHOTS=<absolute folder> saves one picture per line and per step of run 1
 *   (SSQ_SHOT_MODE=skip|mid|late: of that run)
 */
import { mkdirSync } from "node:fs";
import { startGame, sleep } from "./game-page.mjs";
import { SCENES, LINES_OK, CATCH_LINES, SIGNS, CHIPS, LABELS, CHROME, REMOVED } from "./ch3-lines.mjs";

const g = await startGame({ port: 9190, name: "ch3-playthrough" });
const PHONE = { width: 390, height: 844 };
const touch = (page) => page.setViewport({ ...PHONE, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const SHOTS = process.env.SSQ_SHOTS || "", SHOT_MODE = process.env.SSQ_SHOT_MODE || "play";
SHOTS && mkdirSync(SHOTS, { recursive: true });

// Every string a page of the chapter draws, with the page it came from.
const spyText = (page) =>
  page.evaluateOnNewDocument(() => {
    if (!/\/pieces\//.test(location.pathname)) return;
    const seen = (window.top.__drawn = window.top.__drawn || []), file = location.pathname.split("/").pop();
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      try { const k = file + "\u0001" + String(t); if (!seen.includes(k)) seen.push(k); } catch (e) {}
      return orig.call(this, t, ...r);
    };
  });
// Words the rope rescue already had on screen (its own game, not story lines).
const ROPE_WORDS = ["GO", "LET GO \u00b7 rope", "Touch where you want to go", "SPACE", "GOT HIM!", "LEAP CATCH!", "PLAY AGAIN", "BACK TO THE STORY", "TRY AGAIN", "MOPS FLOATED OFF!", "Weeee-eenn-nnttt!", "Weeee-eenn-nnttt...", "Weeee-eenn-nnttt...?"];
const ALL_OK = [...LINES_OK, ...SIGNS, ...CHIPS, ...LABELS, ...CHROME];
const wordOk = (file, t) => ALL_OK.some((a) => a === t || ` ${a} `.includes(` ${t} `)) || (file === "roperescue.html" && (ROPE_WORDS.some((a) => a === t || a.includes(t)) || /^(Points: |\+)?\d+$/.test(t)));

const readState = (page) =>
  page.evaluate(() => {
    const ss = window.__ss, n = ss.op, f = document.getElementById("ssq-piece"), a = f && f.contentWindow && f.contentWindow.__tp, board = document.getElementById("ss-chapter-tally"), leg = document.getElementById("ssq-ship-leg");
    return { piece: f ? f.title + (f.title === "ch3-pad" && a ? ":" + a.part : "") : "", ready: !!a, cur: n.cur ? n.cur.k + ":" + (n.cur.b ? n.cur.b.text : n.cur.id) : "", who: n.cur && n.cur.b ? n.cur.b.who : "", phase: ss.ch3.phase,
      leg: leg ? leg.getAttribute("src") || "" : "", board: !!(board && getComputedStyle(board).display !== "none") };
  });
const tp = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const a = f && f.contentWindow && f.contentWindow.__tp; try { return a ? (${expr}) : null; } catch (e) { return null; }`));
const rope = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const c = f && f.contentDocument && f.contentDocument.querySelector("canvas"); const a = c && c.__pieceApi; try { return a ? (${expr}) : null; } catch (e) { return null; }`));

async function run(mode) {
  const { ctx, page, errors } = await g.open("?ch=3&debug=1", PHONE, async (p) => { await touch(p); await spyText(p); });
  const log = { beats: [], said: [], moved: [], taps: 0, tally: null, leg: "", errors };
  // a Total from Chapters 1 and 2 to carry, and a watcher so a score card up for one frame is not missed
  log.start = await page.evaluate(() => { const n = window.__ss.op; n.stars = 542; window.__card = false; const look = () => { (n.cur && n.cur.id === "tally3") && (window.__card = true); requestAnimationFrame(look); }; look(); return n.stars; });
  let shots = 0;
  const beat = (b) => log.beats[log.beats.length - 1] === b || log.beats.push(b);
  const shot = async (name) => { if (!SHOTS || mode !== SHOT_MODE) return; await page.screenshot({ path: `${SHOTS}/${String(++shots).padStart(2, "0")}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60)}.png` }); };
  const tap = async (x, y) => { await page.touchscreen.tap(x, y); log.taps++; await sleep(90); };
  const tapRect = async (r) => { if (r) await tap(r.x + r.w / 2, r.y + r.h / 2); return !!r; };
  const tapBig = async () => tapRect(await page.evaluate(() => { const e = [...document.querySelectorAll("[data-pad]")].find((q) => q.getAttribute("role") === "button"); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }));
  // a line, picture or card waits for its tap
  const hold = async (now, was) => { await sleep(700); const still = await now(); if (still !== was) log.moved.push({ was, then: still }); };
  let botOn = false, goalShot = "", step = "", ropeAt = 0;
  const partway = mode === "mid" || mode === "late"; // SKIP comes in the middle of a page, not at its start
  const end = Date.now() + 6 * 60 * 1000;
  while (Date.now() < end) {
    const s = await readState(page);
    if (s.leg) { beat("leg3"); log.leg = s.leg; break; }
    if (s.board) {
      beat("tally"); await hold(async () => (await readState(page)).board, true); await shot("tally");
      log.tally = await page.evaluate(() => [...document.querySelectorAll("#ss-chapter-tally [data-tally-row]")].map((r) => r.textContent));
      await tapRect(await page.evaluate(() => { const r = document.getElementById("ss-tally-next").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }));
      await sleep(300); continue;
    }
    if (s.piece) {
      beat(s.piece);
      if (s.piece === "roperescue") {
        const r = await rope(page, "({ b: a.U.buttons.map((q) => ({ id: q.id, x: q.x, y: q.y, w: q.w, h: q.h })), card: a.U.card, phase: a.S.phase })");
        const btn = (id) => r && r.b.find((q) => q.id === id);
        if (!r) { await sleep(100); continue; }
        if (mode === "skip") { await sleep(500); await tapRect(btn("skip")); await sleep(300); continue; }
        if (r.phase === "intro" && btn("go")) { await sleep(700); await shot("rope-start"); await tapRect(btn("go")); await sleep(350); await shot("rope-grab"); continue; }
        if (partway && r.phase === "play" && (ropeAt = ropeAt || Date.now()) < Date.now() - 1500) { await tapRect(btn("skip")); await sleep(300); continue; }
        if (r.phase === "play" && !botOn) { await rope(page, "a.autoplay('careful')"); botOn = true; await sleep(2500); await shot("rope-swing"); continue; }
        if (r.card && btn("back") && r.card === "won") { await sleep(700); await shot("rope-got-him"); await tapRect(btn("back")); await sleep(300); continue; }
        if (r.card && btn("again")) { await sleep(700); await tapRect(btn("again")); botOn = false; await sleep(300); continue; }
        if (r.phase === "won" && SHOTS && step !== "won") { step = "won"; for (let i = 0; i < 4; i++) { await sleep(900); if (!(await rope(page, "a.U.card"))) await shot("rope-line-" + (i + 1)); } }
        await sleep(120); continue;
      }
      if (!s.ready) { await sleep(100); continue; }
      const rects = (await tp(page, "a.rects()")) || {};
      if (mode === "skip") {
        if (!rects.skip) { await sleep(100); continue; } // (the game's SKIP comes up 3 seconds into a scene: the test waits for it, as a player must)
        await sleep(400);
        const l = await tp(page, s.piece === "ch3-depot" ? "a.S.lines[0]" : "a.core.line()"); // (a line already up when SKIP is tapped has been said: the story goes on from the next one)
        l && log.said.push([l.who, l.text]);
        await tapRect(rects.skip); await sleep(400); continue;
      }
      if (s.piece.startsWith("ch3-pad")) {
        const st = await tp(page, "({ i: a.S.i, l: a.core.line(), p: a.core.panel(), g: a.core.goal() })");
        if (!st) { await sleep(60); continue; }
        if (partway && rects.skip && st.l && (st.i >= 4 || s.piece.endsWith("board"))) { await sleep(400); log.said.push([st.l.who, st.l.text]); await tapRect(rects.skip); await sleep(400); continue; }
        if (st.l || st.p) {
          await hold(() => tp(page, "a.S.i"), st.i);
          st.l && log.said.push([st.l.who, st.l.text]); await shot(st.l ? `${st.l.who} ${st.l.text}` : "picture-" + st.p);
          await tapRect((await tp(page, "a.rects()")).next);
        } else if (st.g) { await sleep(500); await shot("do-" + st.g); await tapRect((await tp(page, "a.rects()"))[st.g]); await sleep(700); await shot("after-" + st.g); }
        else if (step !== s.piece + st.i) { step = s.piece + st.i; await sleep(450); await shot("moment"); }
        await sleep(60); continue;
      }
      // the depot: do what the yellow label says, and SHAKE whenever a robot is in reach. (Where the page has no label for the
      // way to the door, the test taps the floor there.) HIDE is tapped at once: the first robot looks his way soon.
      const d = await tp(page, "({ l: a.S.lines[0] && [a.S.lines[0].who, a.S.lines[0].text], step: a.S.step, g: a.core.goal() && !a.core.goal().going && a.core.goal().id, ready: a.core.shakeReady() && !(a.core.inReach && !a.core.inReach()), walk: a.S.sq.walk, out: a.S.step === 'shake' || (a.S.step === 'sneak' && !!a.S.sung && a.S.sung.every(Boolean)), k: a.U.k, ox: a.U.ox, oy: a.U.oy })");
      if (!d) { await sleep(100); continue; }
      const once = async (name) => { if (goalShot !== name) { goalShot = name; await shot("depot-" + name); } };
      if (d.l) {
        await hold(() => tp(page, "a.S.lines[0] && a.S.lines[0].text"), d.l[1]);
        CATCH_LINES.includes(d.l[1]) || log.said.push(d.l); await shot("depot " + d.l[1]); await tapRect((await tp(page, "a.rects()")).next);
        await sleep(90); continue;
      }
      if (partway && rects.skip && d.step === (mode === "mid" ? "sneak" : "shake")) { await sleep(400); await shot("depot-before-skip"); await tapRect(rects.skip); await sleep(400); continue; }
      if (d.ready && rects.shake) { if (goalShot !== "shake") { await sleep(300); await once("shake"); } await tapRect(rects.shake); }
      if (d.g && rects[d.g] && !(d.walk && d.g === "go")) {
        if (d.g === "sing") await sleep(700);
        await tapRect(((await tp(page, "a.rects()")) || {})[d.g]); await once(d.g);
        if (d.g === "sing") await sleep(1300);
      } else if (!d.g && d.out && !d.walk) { const to = d.step === "shake" ? [340, 214] : [300, 360]; await tap(d.ox + to[0] * d.k, d.oy + to[1] * d.k); }
      await sleep(150); continue;
    }
    // the story's own screen: the card, and the lines after a SKIP
    if (s.cur && /^(bub|card|panel):/.test(s.cur)) {
      if (s.cur.startsWith("card:")) beat(s.cur);
      await hold(async () => (await readState(page)).cur, s.cur);
      s.cur.startsWith("bub:") && log.said.push([s.who, s.cur.slice(4)]);
      await shot("card-chapter-3"); await tapBig(); await sleep(150); continue;
    }
    await sleep(80);
  }
  log.odd = (await page.evaluate(() => window.__drawn || [])).map((k) => k.split("\u0001")).filter(([f, t]) => t.trim() && !/^[\d\s:+\u2605/\u00b7.,!?%-]+$/.test(t) && !wordOk(f, t.trim())).map((x) => x.join(": "));
  log.removed = (await page.evaluate(() => window.__drawn || [])).filter((k) => REMOVED.some((t) => k.includes(t)));
  log.panel = await page.evaluate(() => window.__card);
  log.end = await page.evaluate(() => { const n = window.__ss.op; return { ghost3: n.found.has("ghost3"), sneak: n.found.has("sneak-p3"), caught: window.__ss.ch3.caught, stars: n.stars }; });
  console.log(`  [${mode}] ${log.beats.join(" > ")}; lines said: ${log.said.length}; taps: ${log.taps}; ${JSON.stringify(log.end)}`);
  await ctx.close();
  return log;
}

const ORDER = ["card:ch3", "ch3-pad:found", "ch3-depot", "ch3-pad:song", "roperescue", "ch3-pad:board", "leg3"];
const said = (...parts) => parts.flatMap((p) => SCENES[p]).filter(([who]) => who !== "panel").map(([, t]) => t);
for (const mode of process.env.SSQ_SHOTS ? [SHOT_MODE] : ["play", "skip", "mid", "late"]) {
  const r = await run(mode);
  g.check(`${mode}: the chapter runs in the outline's order, each scene once`, JSON.stringify(r.beats) === JSON.stringify(ORDER), r.beats);
  g.check(`${mode}: nothing moved on without a tap`, r.moved.length === 0, r.moved);
  // (played, the rope rescue says its two lines itself; skipped, the story says them)
  const want = [...said("found"), ...said("depot"), ...said("song"), ...(mode === "play" ? [] : said("caught")), ...said("board")];
  g.check(`${mode}: every story line is said once, in order, by the right one`, JSON.stringify(r.said.map((x) => x[1])) === JSON.stringify(want), r.said);
  g.check(`${mode}: every word the chapter's pages drew is an approved one`, r.odd.length === 0, r.odd);
  g.check(`${mode}: none of the removed lines was drawn`, r.removed.length === 0, r.removed);
  g.check(`${mode}: no score card is shown between the pad and the ship (nothing to count), and the Total carries on unchanged`, r.tally === null && !r.panel && r.end.stars === r.start && r.end.ghost3 === false && r.end.sneak === false, { tally: r.tally, panel: r.panel, start: r.start, end: r.end });
  g.check(`${mode}: Leg 3 opens at the end`, /leg3\.html/.test(r.leg), r.leg);
  g.check(`${mode}: no page errors`, r.errors.length === 0, r.errors);
}
await g.finish("ch3-playthrough");
