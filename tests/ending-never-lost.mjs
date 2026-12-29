/**
 * A scene page that cannot open never costs the player the ending, the story or the score (2026-12-23).
 *
 * The eight scene pages (pieces/ch3-pad.html, ch3-depot.html, searchlight.html, ch4-stand.html, ch4-slip.html, ch4-house.html,
 * reunion.html, theend.html) are opened by the host (src/modules/piece-host.js), which gives up on a page that has not opened
 * after 8 seconds. Each page is made to fail here in three ways: "missing" (the server answers 404), "offline" (the request is
 * cut, as with no network) and "silent" (never answered, so the host's 8 seconds run out).
 *
 *   1. The ending (theend.html). The story shows what the page did not: the Chapter 4 score card, THE END, and the final score
 *      with its rating and the best score, each waiting for NEXT, then the title. The words are the ending page's own
 *      (src/modules/ch4-end-cards.js), the numbers are the game's, and every row is on the screen, upright and sideways.
 *   2. When the ending page opens, the story shows no score card of its own (nothing twice).
 *   3. Each of the other seven pages: the chapter still reaches its end (no dead end), the story says that scene's lines itself,
 *      exactly as after a SKIP with nothing heard, and the score at the end is the same as after that SKIP (nothing lost).
 *      The lines "TABLE ..." this prints are the short table.
 *
 *   SSQ_PORT_OFFSET=7300 node tests/ending-never-lost.mjs
 *   SHOTS=<folder> saves the three fallback cards at 390x844, and the first line the story says after each page that could not open.
 *   PART=ending runs only the ending's checks (1 and 2); PART=pages only the other seven pages (3).
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";
import { END_WORDS, END_TALLY, END_FINAL, missedEndCards, finalScoreCard } from "../src/modules/ch4-end-cards.js";
import { ratingOf } from "../src/modules/ch4-game.js";

const g = await startGame({ port: 9288, name: "ending-never-lost" });
const PHONE = { width: 390, height: 844 }, SIDE = { width: 844, height: 390 };
const SHOTS = process.env.SHOTS || "", PART = process.env.PART || "";
SHOTS && mkdirSync(SHOTS, { recursive: true });
const HOOKS = { "ch3-pad": "__tp", "ch3-depot": "__tp", searchlight: "__sl", "ch4-stand": "__st", "ch4-slip": "__vn", "ch4-house": "__hs", "ch4-reunion": "__ru", "ch4-end": "__te" };

// ---------- 0. The words and the rule, without a browser ----------
{
  const page = readFileSync(join(root, "pieces", "theend.html"), "utf8");
  const has = (s) => page.includes(JSON.stringify(s));
  g.check("the game's own ending cards use the ending page's words, no others", has(END_WORDS.tallyTitle) && has(END_WORDS.end) && has(END_WORDS.finalTitle) && END_WORDS.rating.every(has) && has(END_WORDS.best) && Object.keys(END_WORDS).length === 5, END_WORDS);
  const all = missedEndCards({ won: false, passed: true, points: 0 }), none = missedEndCards({ played: true, seen: ["pic0", "pic1", "pic2", "pic3", "tally", "end", "credits", "postcard", "final"] });
  g.check("a page that never opened: the story owes the Chapter 4 score card, THE END and the final score, in that order", JSON.stringify(all) === JSON.stringify([{ k: "panel", id: END_TALLY }, { k: "card", id: "end", text: "THE END" }, { k: "panel", id: END_FINAL }]) && JSON.stringify(missedEndCards(null)) === JSON.stringify(all), all);
  g.check("a page that showed them all: the story owes nothing", none.length === 0, none);
  g.check("a page that closed after its score card: the story owes THE END and the final score", JSON.stringify(missedEndCards({ seen: ["pic0", "tally"] }).map((q) => q.id)) === JSON.stringify(["end", END_FINAL]));
  const c = finalScoreCard({ stars: 812, rating: 2, best: 1300 });
  g.check("the final score card's words come from the numbers", c.title === "FINAL SCORE" && c.score === "\u2605 812" && c.stars === 2 && c.rating === "Very sneaky!" && c.best === "Best on this device: \u2605 1300", c);
}

// Every scene page the game opens, noted in the game's own page the moment it opens and closes (a page that cannot open may be gone in a few ms):
// its id, its file, how many lines the story had said by then, and how long it was up.
const notePieces = (page) => page.evaluateOnNewDocument(() => {
  if (window.top !== window) return;
  window.__pieces = [];
  const start = () => new MutationObserver((list) => {
    for (const m of list) {
      for (const el of m.addedNodes) if (el.id === "ssq-piece") window.__pieces.push({ id: el.title, src: el.getAttribute("src") || "", at: window.__ss ? window.__ss.op.log.length : 0, t0: performance.now(), t1: 0 });
      for (const el of m.removedNodes) if (el.id === "ssq-piece") { const p = window.__pieces[window.__pieces.length - 1]; if (p && !p.t1) p.t1 = performance.now(); }
    }
  }).observe(document.body, { childList: true });
  document.body ? start() : document.addEventListener("DOMContentLoaded", start);
});
// One page file fails for this browser page: "missing", "offline" or "silent".
async function failPage(page, file, how) {
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    if (!file || !req.url().includes("/pieces/" + file)) return req.continue();
    if (how === "missing") return req.respond({ status: 404, contentType: "text/html", body: "Not found" });
    if (how === "offline") return req.abort("internetdisconnected");
    // "silent": never answered
  });
}
const touch = (page, vp) => page.setViewport({ ...vp, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const read = (page) => page.evaluate((HOOKS) => {
  const ss = window.__ss, n = ss.op, f = document.getElementById("ssq-piece"), board = document.getElementById("ss-chapter-tally"), leg = document.getElementById("ssq-ship-leg");
  let hook = null, rope = null;
  try { const w = f && f.contentWindow; hook = (w && HOOKS[f.title] && w[HOOKS[f.title]]) || null; const c = w && w.document.querySelector("canvas"); rope = f && f.title === "roperescue" && c && c.__pieceApi ? (c.__pieceApi.U.buttons.find((q) => q.id === "skip") || null) : null; } catch (e) {}
  return { piece: f ? f.title : "", src: f ? f.getAttribute("src") || "" : "", ready: !!hook, rope: rope && { x: rope.x, y: rope.y, w: rope.w, h: rope.h },
    cur: n.cur ? n.cur.k : "", board: !!(board && getComputedStyle(board).display !== "none"), leg: leg ? leg.getAttribute("src") || "" : "",
    title: !f && ss.op.state !== "op" && !n.on, stars: n.stars, log: n.log.length };
}, HOOKS);
const tapBig = async (page) => {
  const r = await page.evaluate(() => { const b = document.querySelector('[data-pad][role="button"]') || document.querySelector('[role="button"]'); if (!b) return null; const q = b.getBoundingClientRect(); return q.width > 0 ? { x: q.x + q.width / 2, y: q.y + q.height / 2 } : null; });
  if (r) await page.touchscreen.tap(r.x, r.y);
  return !!r;
};
const tapBoardNext = async (page) => {
  const r = await page.evaluate(() => { const b = document.getElementById("ss-tally-next"); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2, w: q.width, h: q.height }; });
  if (r) await page.touchscreen.tap(r.x, r.y);
  return r;
};
// A healthy page is left by its own SKIP with nothing counted as heard, so the story says the whole scene (the same as a page that never opened).
const leave = (page) => page.evaluate((HOOKS) => {
  const f = document.getElementById("ssq-piece"), a = f && f.contentWindow[HOOKS[f.title]];
  if (!a) return false;
  if (f.title === "ch4-end") { a.S.stepAt = a.S.t - 1; return a.click("next"); } // (the ending is read to its end: it has the score cards)
  if ("heard" in a.S) a.S.heard = 0;
  if (Array.isArray(a.S.said)) a.S.said.length = 0;
  a.S.t = Math.max(a.S.t, 3);
  return a.click("skip");
}, HOOKS);

// What the board shows now: its words, and whether each is on the screen and big enough to read.
const board = (page) => page.evaluate(() => {
  const b = document.getElementById("ss-chapter-tally");
  if (!b || getComputedStyle(b).display === "none") return null;
  const box = (e) => { const q = e.getBoundingClientRect(), cs = getComputedStyle(e); return { t: e.textContent, x: q.x, y: q.y, w: q.width, h: q.height, px: parseFloat(cs.fontSize), ink: cs.color }; };
  const by = (id) => { const e = document.getElementById(id); return e ? box(e) : null; };
  const all = [...b.querySelectorAll("#ss-tally-title, [data-tally-row], #ss-final-score, #ss-final-stars, #ss-final-rating, #ss-final-best, #ss-tally-next")].map(box);
  return { title: by("ss-tally-title"), rows: [...b.querySelectorAll("[data-tally-row]")].map((r) => [...r.children].map((c) => c.textContent).join(" ")), score: by("ss-final-score"), rating: by("ss-final-rating"), best: by("ss-final-best"), next: by("ss-tally-next"),
    stars: [...b.querySelectorAll("#ss-final-stars span")].map((s) => ({ t: s.textContent, on: s.getAttribute("data-earned") === "1", ink: getComputedStyle(s).color })),
    off: all.filter((q) => q.x < -0.5 || q.y < -0.5 || q.x + q.w > innerWidth + 0.5 || q.y + q.h > innerHeight + 0.5).map((q) => q.t), small: all.filter((q) => q.px < 14).map((q) => q.t),
    pad: [...document.querySelectorAll("[data-pad]")].filter((e) => { const q = e.getBoundingClientRect(), cs = getComputedStyle(e); return q.width > 1 && cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0.05; }).length };
});
const waitFor = async (fn, ms = 12000) => { for (let t = 0; t < ms; t += 100) { const v = await fn(); if (v) return v; await sleep(100); } return null; };
const blue = "rgb(143, 220, 255)", grey = "rgb(59, 65, 74)", white = "rgb(255, 255, 255)";

// Chapter 4 at the port, after the song: the ending opens next. `stars` and `caught` set the score.
async function openAtEnding(vp, how, score) {
  const run = await g.open("?ch=4", vp, async (page) => { await touch(page, vp); await failPage(page, how ? "theend.html" : "", how); });
  const { page } = run;
  await sleep(1500);
  await page.evaluate((score) => {
    const ss = window.__ss, n = ss.op;
    ss.op.q = []; ss.op.cur = null;
    ss.ch4Start(); score.found.forEach((k) => n.found.add(k)); n.stars += score.add; ss.ch4.caught = score.caught;
    ss.sceneM5();
  }, score);
  await waitFor(async () => { const s = await read(page); return s.piece === "ch4-reunion" && s.ready; });
  await sleep(300);
  await page.evaluate(() => { const w = document.getElementById("ssq-piece").contentWindow; w.__ru.S.heard = 14; w.__ru.S.t = Math.max(w.__ru.S.t, 3); w.__ru.click("skip"); }); // (every line heard: the story goes straight to the ending)
  return run;
}

// ---------- 1. The ending page cannot open: the story shows the score cards itself ----------
for (const [how, vp, score] of PART === "pages" ? [] : [
  ["missing", PHONE, { add: 900, caught: 0, found: ["sneak-m1", "photo"] }],
  ["offline", PHONE, { add: 0, caught: 2, found: [] }],
  ["silent", PHONE, { add: 420, caught: 1, found: ["photo"] }],
  ["missing", SIDE, { add: 900, caught: 0, found: ["sneak-m1", "photo", "pine"] }],
]) {
  const at = `ending ${how}, ${vp.width}x${vp.height}`;
  const { ctx, page, errors } = await openAtEnding(vp, how, score);
  const t0 = Date.now();
  const card = await waitFor(async () => { const b = await board(page); return b && b.title && b.title.t === END_WORDS.tallyTitle ? b : null; }, 14000);
  const secs = (Date.now() - t0) / 1000;
  const want = await page.evaluate(() => ({ rows: window.__ss.ch4Tally(), stars: window.__ss.op.stars, best: window.__ss.ch4.best, saved: (() => { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/best/.test(k)) return Number(localStorage.getItem(k)); } return null; })() }));
  g.check(`${at}: the Chapter 4 score card comes up by itself (${secs.toFixed(1)} s${how === "silent" ? ", after the host's 8 second wait" : ""})`, !!card && (how !== "silent" || secs >= 6), { secs });
  if (!card) { g.check(`${at}: the cards can be read`, false, { errors, state: await read(page) }); await ctx.close(); continue; }
  g.check(`${at}: its rows are the chapter's own tally, ending with the chapter score and the Total`, JSON.stringify(card.rows) === JSON.stringify(want.rows) && /^Chapter score \u2605 \d+$/.test(card.rows[card.rows.length - 2]) && card.rows[card.rows.length - 1] === "Total \u2605 " + want.stars, { rows: card.rows, want: want.rows });
  g.check(`${at}: every row and NEXT are on the screen, 14 px or more, NEXT at least 44 px, and the joystick and big NEXT are hidden`, card.off.length === 0 && card.small.length === 0 && card.next.w >= 44 && card.next.h >= 44 && card.pad === 0, { off: card.off, small: card.small, next: card.next, pad: card.pad });
  SHOTS && vp === PHONE && how === "missing" && (await page.screenshot({ path: join(SHOTS, "ending-fallback-1-score-card-390x844.png") }));
  await sleep(1200);
  g.check(`${at}: the score card waits for NEXT`, !!(await board(page)) && (await board(page)).title.t === END_WORDS.tallyTitle);
  await tapBoardNext(page);
  const end = await waitFor(async () => ((await page.evaluate(() => { const c = window.__ss.op.cur; return !!c && c.k === "card" && c.text === "THE END"; })) && !(await board(page)) ? true : null), 4000);
  g.check(`${at}: NEXT, then THE END, and the score card is gone`, !!end, { cur: await page.evaluate(() => window.__ss.op.cur && window.__ss.op.cur.text), board: !!(await board(page)) });
  SHOTS && vp === PHONE && how === "missing" && (await sleep(400), await page.screenshot({ path: join(SHOTS, "ending-fallback-2-the-end-390x844.png") }));
  await sleep(1000);
  g.check(`${at}: THE END waits for NEXT`, await page.evaluate(() => { const c = window.__ss.op.cur; return !!c && c.text === "THE END"; }));
  await tapBig(page);
  const fin = await waitFor(async () => { const b = await board(page); return b && b.title && b.title.t === END_WORDS.finalTitle ? b : null; }, 4000);
  g.check(`${at}: NEXT, then the final score`, !!fin);
  if (fin) {
    const rating = ratingOf(want.stars);
    g.check(`${at}: FINAL SCORE shows the Total (\u2605 ${want.stars}), white`, fin.score && fin.score.t === "\u2605 " + want.stars && fin.score.ink === white && fin.title.ink === blue, fin.score);
    g.check(`${at}: ${rating} of the three stars are earned, light blue (never yellow), the rest grey`, fin.stars.length === 3 && fin.stars.every((s, i) => s.t === "\u2605" && s.on === i < rating && s.ink === (i < rating ? blue : grey)), fin.stars);
    g.check(`${at}: the rating is "${END_WORDS.rating[rating - 1]}"`, fin.rating && fin.rating.t === END_WORDS.rating[rating - 1], fin.rating);
    g.check(`${at}: the best score is shown and is the one saved on this device`, fin.best && fin.best.t === END_WORDS.best + want.best && want.best === want.saved && want.best >= want.stars, { best: fin.best, want });
    g.check(`${at}: all of it and NEXT are on the screen, 14 px or more, and the joystick and big NEXT are hidden`, fin.off.length === 0 && fin.small.length === 0 && fin.next.w >= 44 && fin.next.h >= 44 && fin.pad === 0, { off: fin.off, small: fin.small, pad: fin.pad });
    SHOTS && vp === PHONE && how === "missing" && (await page.screenshot({ path: join(SHOTS, "ending-fallback-3-final-score-390x844.png") }));
    await sleep(1200);
    g.check(`${at}: the final score waits for NEXT`, !!(await board(page)) && (await board(page)).title.t === END_WORDS.finalTitle);
    await tapBoardNext(page);
    const title = await waitFor(async () => ((await read(page)).title && !(await board(page)) ? true : null), 5000);
    await sleep(600);
    g.check(`${at}: the last NEXT goes to the title, and the board is gone and stays gone`, !!title && !(await board(page)) && (await read(page)).title, await read(page));
  }
  g.check(`${at}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2. The ending page opens: its own score cards are the only ones ----------
if (PART !== "pages") {
  const { ctx, page, errors } = await openAtEnding(PHONE, "", { add: 900, caught: 0, found: ["sneak-m1", "photo"] });
  const up = await waitFor(async () => { const s = await read(page); return s.piece === "ch4-end" && s.ready ? true : null; });
  let boards = 0, steps = [], title = false;
  for (let i = 0; i < 80 && up && !title; i++) {
    const s = await read(page);
    if (s.board) boards++;
    if (s.piece === "ch4-end") { const st = await page.evaluate(() => { const a = document.getElementById("ssq-piece").contentWindow.__te; const now = a.step(); a.S.stepAt = a.S.t - 1; a.click("next"); return now; }); steps[steps.length - 1] === st || steps.push(st); }
    title = s.title;
    await sleep(120);
  }
  g.check("the ending page opens and is read to its end: four pictures, its score card, THE END, the credits, the postcard, its final score", !!up && JSON.stringify(steps) === JSON.stringify(["pic0", "pic1", "pic2", "pic3", "tally", "end", "credits", "postcard", "final"]), steps);
  g.check("then the title, and the story showed no score card of its own (nothing twice)", title && boards === 0 && !(await board(page)), { title, boards });
  g.check("no page errors when the ending opens", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 3. Each other page failing: no dead end, the story tells the scene, the score is kept ----------
// Plays a chapter to its end with real taps. Healthy pages are left by SKIP with nothing heard; the failing one is left alone.
async function playChapter(ch, file, how) {
  const { ctx, page, errors } = await g.open("?ch=" + ch, PHONE, async (p) => { await touch(p, PHONE); await notePieces(p); await failPage(p, file, how); });
  await sleep(1500);
  const start = (await read(page)).stars, end = Date.now() + 150000;
  let done = "", stuck = 0, shot = !SHOTS || !file;
  while (Date.now() < end && !done) {
    const s = await read(page);
    if (!shot && !s.piece && s.cur === "bub" && (await page.evaluate((file) => window.__pieces.some((p) => p.src.includes(file) && p.t1), file))) { shot = true; await sleep(500); await page.screenshot({ path: join(SHOTS, `page-failed-${file.replace(".html", "")}-${how}-390x844.png`) }); }
    if (s.leg) { done = "the ship ride"; break; }
    if (s.title && (await page.evaluate(() => window.__pieces.length)) > 0) { done = "the title"; break; }
    if (s.piece) {
      if (file && s.src.includes(file)) { // the page that cannot open: nothing to tap
        stuck = stuck || Date.now();
        if (Date.now() - stuck > 20000) { done = "A DEAD END: the page that could not open is still up after 20 s"; break; }
        await sleep(100); continue;
      }
      stuck = 0;
      if (s.rope) await page.touchscreen.tap(s.rope.x + s.rope.w / 2, s.rope.y + s.rope.h / 2);
      else if (s.ready) await leave(page);
      await sleep(120); continue;
    }
    stuck = 0;
    if (s.board) { await tapBoardNext(page); await sleep(200); continue; }
    if (s.cur) { await tapBig(page); await sleep(130); continue; }
    await sleep(80);
  }
  // the story's lines, cut into scenes at the place each page opened (or failed to)
  const out = await page.evaluate(() => { const n = window.__ss.op; return { stars: n.stars, found: [...n.found].sort(), pieces: window.__pieces.map((p) => ({ ...p, up: (p.t1 || performance.now()) - p.t0 })),
    log: n.log.map((l) => (l.k === "bub" || l.k === "card" || l.k === "panel" ? [l.k, l.who || "", l.text] : null)) }; });
  const scenes = out.pieces.map((m, i) => ({ id: m.id, failed: !!file && m.src.includes(file), up: m.up, told: out.log.slice(m.at, i + 1 < out.pieces.length ? out.pieces[i + 1].at : out.log.length).filter(Boolean) }));
  await ctx.close();
  return { done, start, stars: out.stars, found: out.found, scenes, errors, waited: Math.max(0, ...scenes.filter((q) => q.failed).map((q) => q.up)) };
}
const NAMES = { "ch3-pad.html": "Phobos pad (Zip finds them, the song, boarding)", "ch3-depot.html": "the depot", "searchlight.html": "the Mars dock", "ch4-stand.html": "the stand", "ch4-slip.html": "the van", "ch4-house.html": "the house", "reunion.html": "the port" };
const control = {};
for (const ch of PART === "ending" ? [] : [3, 4]) {
  const c = (control[ch] = await playChapter(ch, "", ""));
  g.check(`Chapter ${ch}, every page opening and left by SKIP with nothing heard: it reaches ${ch === 3 ? "the ship ride" : "the title"}`, c.done === (ch === 3 ? "the ship ride" : "the title") && c.errors.length === 0, { done: c.done, errors: c.errors, scenes: c.scenes.map((q) => q.id) });
}
const said = (r) => r.scenes.map((q) => [q.id, q.told]);
for (const [ch, file, how] of PART === "ending" ? [] : [
  [3, "ch3-pad.html", "missing"], [3, "ch3-depot.html", "missing"], [4, "searchlight.html", "missing"], [4, "ch4-stand.html", "missing"], [4, "ch4-slip.html", "missing"], [4, "ch4-house.html", "missing"], [4, "reunion.html", "missing"],
  [3, "ch3-depot.html", "offline"], [4, "ch4-stand.html", "offline"], [4, "ch4-house.html", "silent"],
]) {
  const r = await playChapter(ch, file, how), c = control[ch], at = `${file} ${how}`;
  const failed = r.scenes.filter((q) => q.failed), lines = failed.reduce((n, q) => n + q.told.filter((l) => l[0] === "bub").length, 0);
  g.check(`${at}: no dead end, the chapter reaches ${c.done}`, r.done === c.done && failed.length > 0, { done: r.done, scenes: r.scenes.map((q) => q.id + (q.failed ? " (failed)" : "")) });
  g.check(`${at}: the story says the scene itself, every line, the same as after a SKIP with nothing heard (${lines} lines)`, lines > 0 && JSON.stringify(said(r)) === JSON.stringify(said(c)), { got: said(r).filter((q, i) => JSON.stringify(q) !== JSON.stringify(said(c)[i])).slice(0, 2), want: said(c).filter((q, i) => JSON.stringify(q) !== JSON.stringify(said(r)[i])).slice(0, 2) });
  g.check(`${at}: the score is not lost: \u2605 ${r.stars} at the end, the same as after that SKIP, and never less than at the start`, r.stars === c.stars && r.stars >= r.start && JSON.stringify(r.found) === JSON.stringify(c.found), { stars: r.stars, control: c.stars, start: r.start, found: r.found, want: c.found });
  g.check(`${at}: the wait is ${how === "silent" ? "the host's 8 seconds, no longer" : "short"} (${(r.waited / 1000).toFixed(1)} s) and there are no page errors`, (how === "silent" ? r.waited >= 6000 && r.waited < 10000 : r.waited < 3000) && r.errors.length === 0, { waited: r.waited, errors: r.errors });
  console.log(`TABLE ${NAMES[file]} | ${how} | waits ${(r.waited / 1000).toFixed(1)} s, then the story says the scene's ${lines} lines itself and goes on to ${c.done} | score kept (\u2605 ${r.stars}, as after SKIP)`);
}
await g.finish("ending-never-lost");
