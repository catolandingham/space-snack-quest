/**
 * Chapter 4 opens on the Mars dock, played as one piece (pieces/searchlight.html, src/modules/ch4-dock.js), with real
 * touch taps at 390x844, the way a phone plays it. Rebuilt 2026-12-13 to the approved outline (scenes 1 and 2):
 *   - the card "Chapter 4 · Mars" waits for NEXT, then the piece opens; Zip says "Mars. Nobody's swept since the robots choked."
 *     and Squatch "Trash cans. I'll use them on purpose."; nothing moves on by itself,
 *   - there are no Port robots, no gate bot, no capture cards, no catch lines, no "SECURITY!", no LOCKUP, no TRY AGAIN, no SING,
 *   - the dock is drifted with fur (Squatch's fur colour is drawn on it),
 *   - Mops wheels the crate to the gate; Squatch sneaks can to can; a light that lands on him costs nothing: a dock worker
 *     walks over and says "Stand's past the gate, hon."; if no light finds him, stepping out of the last can does the same
 *     (scripted), so the line is always said; it can never be failed,
 *   - he walks on in the open to the gate, which is jammed with fur; the player, as Mops, clears it with three beard sweeps,
 *     the gate opens and the worker says "A JANITOR! Look at that beard!", and the story goes on to the stand,
 *   - SKIP closes the piece; after a SKIP before the talk the story plays the talk itself,
 *   - every word the piece draws is in the approved outline or the old dock (read from the outline's list below),
 *   - every tap target is at least 44 px, and no yellow shows while there is nothing to tap,
 *   - the old dock code and the Port robots are gone from src/game and from the piece.
 *   node tests/ch4-dock.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9190, name: "ch4-dock" });
const PHONE = { width: 390, height: 844 };
const touch = async (page) => page.setViewport({ ...PHONE, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

const TALK = [["zip", "Mars. Nobody's swept since the robots choked."], ["sq", "Trash cans. I'll use them on purpose."]];
const WORKER = "Stand's past the gate, hon.", CHEER = "A JANITOR! Look at that beard!";
const ALLOWED = [TALK[0][1], TALK[1][1], WORKER, CHEER, "Squatch: sneak to the gate", "HIDE · trash can", "GO · gate", "MOP · fur", "GATE", "→ CRATER ROW", "ZIP", "NEXT", "SKIP · scene", "Squatch", "Mops", "Zip", "Z"];
const GONE = ["SECURITY!", "They lost you.", "WOOKIE?! IN THE LIGHT!", "Say CHEESE! Proof of a Wookiee!", "LOCKUP", "TRY AGAIN", "SING · song", "PORT", "Port Bot", "Port robots", "I'll walk on ahead", "Squatch: run to the gate"];

const spyText = (page) =>
  page.evaluateOnNewDocument(() => {
    if (!/\/pieces\/searchlight\.html/.test(location.pathname)) return;
    const seen = (window.top.__slText = window.top.__slText || []);
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      try { const s = String(t); if (!seen.includes(s)) seen.push(s); } catch (e) {}
      return orig.call(this, t, ...r);
    };
    // the Port Bot's cone is an arc of its length (230) drawn on the ground: count them
    const arc = CanvasRenderingContext2D.prototype.arc;
    CanvasRenderingContext2D.prototype.arc = function (x, y, rad, ...r) {
      if (Math.abs(rad - 230) < 0.01) window.top.__slCone = (window.top.__slCone || 0) + 1;
      return arc.call(this, x, y, rad, ...r);
    };
  });
const sl = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const a = f && f.title === "searchlight" && f.contentWindow && f.contentWindow.__sl; return (${expr});`));
const pieceNow = (page) => page.evaluate(() => { const f = document.getElementById("ssq-piece"); return f ? f.title : ""; });
async function waitFor(page, expr, ms = 8000) { for (let t = 0; t < ms; t += 50) { if (await sl(page, expr)) return true; await sleep(50); } return false; }
async function tap(page, id) {
  const r = await sl(page, `a && a.rects()[${JSON.stringify(id)}]`);
  if (!r) return false;
  await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2);
  await sleep(60);
  return true;
}
// A real touch on the game's own big button (the chapter card's NEXT).
async function tapBig(page) {
  const r = await page.evaluate(() => { const b = document.querySelector('[role="button"]'); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2, text: b.textContent.trim() }; });
  if (r) await page.touchscreen.tap(r.x, r.y);
  return r;
}
const yellowCount = (page) =>
  sl(page, `(() => { const c = f.contentDocument.querySelector("canvas"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - 255) < 14 && Math.abs(d[i + 1] - 207) < 18 && Math.abs(d[i + 2] - 51) < 30) n++; return n; })()`);
const labelHits = (page) => sl(page, `(() => { const L = a.labels(), K = a.keepClear(); let n = 0; for (const id in L) for (const b of K) { const l = L[id]; const w = Math.min(l.x + l.w, b.x + b.w) - Math.max(l.x, b.x), h = Math.min(l.y + l.h, b.y + b.h) - Math.max(l.y, b.y); if (w > 0 && h > 0) n++; } return { n, labels: Object.keys(L).length }; })()`);
async function readTalk(page, n) {
  const got = [];
  for (let i = 0; i < n; i++) {
    const l = await sl(page, "a.core.lineUp() && [a.core.lineUp().who, a.core.lineUp().text]");
    if (!l) break;
    await sleep(i === 0 ? 1500 : 600);
    const still = await sl(page, "a.core.lineUp() && a.core.lineUp().text");
    got.push(still === l[1] ? l : ["MOVED ON BY ITSELF", l[1]]);
    await tap(page, "next");
    await sleep(250);
  }
  return got;
}
async function openDock(beforeGoto) {
  const run = await g.open("?ch=4", PHONE, async (page) => { await touch(page); beforeGoto && (await beforeGoto(page)); });
  const { page } = run;
  await sleep(1200);
  const card = await page.evaluate(() => { const c = window.__ss.op.cur; return c && c.k === "card" ? c.text : ""; });
  await sleep(1200);
  const cardStill = await page.evaluate(() => { const c = window.__ss.op.cur; return c && c.k === "card" ? c.text : ""; });
  const noPieceYet = !(await pieceNow(page));
  for (let i = 0; i < 10 && !(await pieceNow(page)); i++) { await tapBig(page); await sleep(500); }
  const up = await (async () => { for (let i = 0; i < 100; i++) { if ((await pieceNow(page)) === "searchlight" && (await sl(page, "a && a.U.frame > 2"))) return true; await sleep(100); } return false; })();
  const snack = await page.evaluate(() => window.SSQ.snack("family"));
  return { ...run, up, card, cardStill, noPieceYet, snack };
}


const jamUp = (page) => sl(page, "a.S.step === 'jam'");
async function toGateJam(page) {
  // the three cans, then the last can's gate tap (the scripted sighting)
  for (let i = 0; i < 3; i++) { await tap(page, "can" + i); await waitFor(page, `a.S.sq.at === ${i} && !a.S.sq.walk || a.S.step === 'worker'`, 12000); if (await sl(page, "a.S.step === 'worker' || a.S.seen")) break; }
}

// ---------- 1. A clean run: the card, the talk, the crate, the cans, the worker, the walk, the fur, the cheer; the story goes on to the stand ----------
{
  const { ctx, page, errors, up, card, cardStill, noPieceYet } = await openDock(spyText);
  g.check("Chapter 4 starts with its card, and the card waits for NEXT (2.4 s later it is still up, no piece yet)", card === "Chapter 4 · Mars" && cardStill === card && noPieceYet, { card, cardStill });
  g.check("after NEXT the dock opens as a piece", up);
  g.check("no yellow while a line is up and there is nothing to tap", (await yellowCount(page)) === 0, await yellowCount(page));
  const r0 = await sl(page, "a.rects()");
  g.check("NEXT is at least 44 px, and SKIP is not up yet (the game's rule: 3 seconds in; tests/scene-skip.mjs)", r0.next && r0.next.w >= 44 && r0.next.h >= 44 && !r0.skip, r0);
  const talk = await readTalk(page, 2);
  g.check("the opening talk is Zip's new opener and Squatch's trash-can line, each waiting for NEXT, and nothing about robots from Mops", JSON.stringify(talk) === JSON.stringify(TALK), talk);
  g.check("then Mops wheels the crate up to the gate and waits there", await waitFor(page, "a.S.step === 'play' && Math.abs(a.S.mo.x - a.D.moGate.x) < 2 && Math.abs(a.S.mo.y - a.D.moGate.y) < 2", 9000));
  await sleep(600);
  g.check("Squatch does not move by himself: the first can is the goal, shown in yellow", (await sl(page, "a.S.sq.at === -1 && !a.S.sq.walk && a.core.goal() === 'can0'")) && (await yellowCount(page)) > 50);
  g.check("the gate cannot be tapped from the start", (await sl(page, "a.click('gate')")) === false);
  const fur = await sl(page, `(() => { const c = f.contentDocument.querySelector("canvas"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 0x6b) < 6 && Math.abs(d[i + 1] - 0x44) < 6 && Math.abs(d[i + 2] - 0x28) < 6) n++; return n; })()`);
  g.check("the dock is drifted with fur: Squatch's fur colour is drawn on it in quantity", fur > 3000, fur);
  g.check("there is no Port Bot, no guard, no card in the piece's state", (await sl(page, "a.S.bot === undefined && a.S.guard === undefined && a.S.card === undefined")));
  const r1 = await sl(page, "a.rects()");
  g.check("every tap target is at least 44 px", Object.values(r1).every((r) => r.w >= 44 && r.h >= 44), r1);
  const hits = [await labelHits(page)];
  // wait in each can for a light to pass, then go: the way a player would, but a sighting is fine too
  for (let i = 0; i < 3; i++) {
    await tap(page, "can" + i);
    await waitFor(page, `(a.S.sq.at === ${i} && !a.S.sq.walk && a.S.sq.hidden) || a.S.step === 'worker'`, 12000);
    hits.push(await labelHits(page));
    if (await sl(page, "a.S.step === 'worker'")) break;
  }
  g.check("the yellow label never covers Mops, the crate, the gate, the worker or Squatch", hits.every((h) => h && h.n === 0), hits);
  if (!(await sl(page, "a.S.step === 'worker'"))) { g.check("in the last can the gate is the goal (leaving it is the scripted sighting)", (await sl(page, "a.core.goal()")) === "gate"); await tap(page, "gate"); }
  g.check("a light lands on him and nothing bad happens: a dock worker walks in and says \"Stand's past the gate, hon.\"", await waitFor(page, `a.S.step === 'worker' && a.S.worker.on && a.core.lineUp() && a.core.lineUp().text === ${JSON.stringify(WORKER)} && a.core.lineUp().who === 'worker'`, 12000), await sl(page, "a.S.step"));
  await sleep(500);
  const sawWorker = await sl(page, "a.S.worker.arrived && !a.S.sq.hidden");
  g.check("the worker has walked up to him, and Squatch stands in the open (no card, no lockup)", sawWorker && !(await sl(page, "a.S.card")));
  const bub = await sl(page, "a.U.bubbleRect && a.core.lineUp().who");
  g.check("the worker's bubble has no name tag (the speaker is unnamed on screen)", bub === "worker");
  await tap(page, "next");
  g.check("after the line Squatch walks on in the open: the gate is the goal", await waitFor(page, "a.S.step === 'open' && a.core.goal() === 'gate'", 3000));
  await tap(page, "gate");
  g.check("he walks to the gate in the open, and it is jammed: three drifts of fur, Mops clears them", await waitFor(page, "a.S.step === 'jam' && !a.S.sq.walk", 15000) && (await sl(page, "a.core.goal() && a.core.goal().startsWith('fur') && a.S.fur.every((v) => v === 1)")));
  g.check("no yellow band is on the gate itself, only on a drift", (await sl(page, "a.core.goal()")) !== "gate");
  // THE GATE'S PICTURE (coordinator, 2026-12-13): Squatch parked to one side, the fur piles cleared away from Mops, one big jam with Mops side-on in front
  const hit = (A, B) => Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x) > 0 && Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y) > 0;
  const clearLog = [];
  const sampleGate = async () => { clearLog.push(await sl(page, "({ mo: a.mopsBox(), sq: a.sqBox(), h: (() => { const h = a.headOf('mops'); return { x: h.x0, y: h.y0, w: h.x1 - h.x0, h: h.y1 - h.y0 }; })(), drifts: a.drifts(), step: a.S.step, mopping: a.S.mo.mopping })")); };
  const sw = [];
  for (let i = 0; i < 3; i++) {
    const goal = await sl(page, "a.core.goal()");
    await tap(page, goal);
    sw.push(await waitFor(page, "a.S.mo.mopping >= 0", 6000));
    await sampleGate();
    const mood = await sl(page, "a.S.mo.mopping >= 0");
    await waitFor(page, `a.S.cleaned === ${i + 1}`, 4000);
    sw[sw.length - 1] = sw[sw.length - 1] && mood;
  }
  g.check("three sweeps, each: Mops walks to a drift, head down, and it goes", sw.length === 3 && sw.every(Boolean) && (await sl(page, "a.S.cleaned === 3 && a.S.fur.every((v) => v === 0)")), sw);
  g.check("while Mops clears the gate, his box and Squatch's box never touch (Squatch is parked to one side)", clearLog.length === 3 && clearLog.every((c) => !hit(c.mo, c.sq)), clearLog.map((c) => [c.mo, c.sq]));
  g.check("while Mops clears the gate, no pile of fur (the dock's drifts) touches Mops's head", clearLog.every((c) => c.drifts.every((d) => !hit(c.h, d))), clearLog.length);
  g.check("then the gate opens and the worker says \"A JANITOR! Look at that beard!\"", await waitFor(page, `a.core.lineUp() && a.core.lineUp().text === ${JSON.stringify(CHEER)} && a.S.gateOpen > 0`, 4000));
  await sleep(400); // (a frame or two, so the bubble measured is this line's and not the last one's)
  // the cheer bubble (coordinator, 2026-12-13: its tail covered the worker's face): the bubble and its tail keep off every face and body
  const chk = await sl(page, `(() => { const b = a.U.bubbleRect, hd = a.headOf("worker"), W = a.U.W;
    const hit = (p, q) => p.x < q.x + q.w && p.x + p.w > q.x && p.y < q.y + q.h && p.y + p.h > q.y;
    const hc = { x: (hd.x0 + hd.x1) / 2, y: (hd.y0 + hd.y1) / 2 }, P = { x: Math.max(b.x, Math.min(b.x + b.w, hc.x)), y: Math.max(b.y, Math.min(b.y + b.h, hc.y)) };
    const Q = { x: Math.max(hd.x0, Math.min(hd.x1, P.x)), y: Math.max(hd.y0, Math.min(hd.y1, P.y)) };
    const face = { x: hd.x0, y: hd.y0 + 0.3 * (hd.y1 - hd.y0), w: hd.x1 - hd.x0, h: 0.7 * (hd.y1 - hd.y0) }; // under the cap, where the tail points
    const seg = (A, B, r) => { let t0 = 0, t1 = 1; const dx = B.x - A.x, dy = B.y - A.y; for (const [p, q] of [[-dx, A.x - r.x], [dx, r.x + r.w - A.x], [-dy, A.y - r.y], [dy, r.y + r.h - A.y]]) { if (p === 0) { if (q < 0) return false; } else { const t = q / p; if (p < 0) { if (t > t1) return false; t0 = Math.max(t0, t); } else { if (t < t0) return false; t1 = Math.min(t1, t); } } } return t0 <= t1; };
    const others = a.faces().filter((o) => o.who !== "worker").map((o) => ({ name: o.who, x: o.x0, y: o.y0, w: o.x1 - o.x0, h: o.y1 - o.y0 }));
    return { bubbleOnFace: hit(b, face), tailOnFace: seg(P, Q, face), others: others.filter((o) => hit(b, o) || seg(P, Q, o)).map((o) => o.name), onScreen: b.x >= 0 && b.x + b.w <= W }; })()`);
  g.check("the worker's cheer bubble and its tail keep off his face, and off Mops's and Squatch's faces", !chk.bubbleOnFace && !chk.tailOnFace && chk.others.length === 0 && chk.onScreen, chk);
  await sleep(1300);
  g.check("the gate is open by the time the cheer is read, and bits fly", (await sl(page, "a.S.gateOpen >= 0.99 && a.S.cheerT > 0")));
  await tap(page, "next");
  g.check("then the piece closes", await (async () => { for (let i = 0; i < 120; i++) { if (!(await pieceNow(page))) return true; await sleep(100); } return false; })());
  g.check("the sneaky star is awarded (nothing was caught: nothing can be)", (await page.evaluate(() => window.__ss.op.found.has("sneak-m1"))) === true);
  await sleep(1500);
  const after = await page.evaluate(() => { const n = window.__ss.op; return { scene: n.scene, room: n.room }; });
  g.check("the story goes on to the stand (the next beat)", after.room === "stand" && /^M2/.test(after.scene), after);
  const drawn = await page.evaluate(() => window.top.__slText || []);
  const ok = (t) => ALLOWED.some((a) => a === t || (` ${a} `).includes(` ${t} `));
  g.check("every word the piece drew is in the approved list", drawn.length > 8 && drawn.every(ok), drawn.filter((t) => !ok(t)));
  g.check("none of the old dock's words is drawn (no Port robots, no capture lines, no SING, no PORT sign)", !drawn.some((t) => GONE.some((w) => t.includes(w))), drawn.filter((t) => GONE.some((w) => t.includes(w))));
  g.check("no page errors in a clean run", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2. A light finds him in the open: the worker comes, nothing else happens; the run cannot be failed ----------
{
  const { ctx, page, up } = await openDock();
  g.check("(rush) the dock opens", up);
  await readTalk(page, 2);
  await waitFor(page, "a.S.step === 'play'", 9000);
  // put him in the middle of the first light's lane, in the open, and let the light find him
  await sl(page, "(() => { const p = a.light(0); a.S.sq.x = p.x; a.S.sq.y = p.y; a.S.sq.hidden = false; return 1; })()");
  let seen = false;
  for (let i = 0; i < 160 && !seen; i++) { await sl(page, "(() => { const p = a.light(0); a.S.sq.x = p.x; a.S.sq.y = p.y; return 1; })()"); seen = await sl(page, "a.S.step === 'worker'"); await sleep(25); }
  g.check("standing in a light, he is found within a second or two, and the only thing that happens is the worker's line", seen && (await waitFor(page, `a.core.lineUp() && a.core.lineUp().text === ${JSON.stringify(WORKER)}`, 8000)));
  g.check("no capture, no lockup, no guard: nothing in the state can be failed", (await sl(page, "!a.S.card && !a.S.guard && !a.S.bot && a.S.catches === undefined")));
  await tap(page, "next");
  // a second light on him later changes nothing
  await sleep(300);
  await sl(page, "(() => { const p = a.light(1); a.S.sq.x = p.x; a.S.sq.y = p.y; return 1; })()");
  await sleep(900);
  g.check("a second light on him later changes nothing: no second worker line", (await sl(page, "!a.core.lineUp() && a.S.step === 'open'")));
  await ctx.close();
}

// ---------- 3. SKIP: closes the piece; before the talk is read the story plays the talk itself ----------
{
  const { ctx, page, up } = await openDock();
  g.check("(skip) the dock opens", up);
  g.check("(skip) SKIP comes up, at least 44 px", (await waitFor(page, "!!a.rects().skip", 6000)) && (await sl(page, "a.rects().skip.w >= 44 && a.rects().skip.h >= 44")));
  await tap(page, "skip");
  await sleep(800);
  g.check("SKIP closes the piece", !(await pieceNow(page)));
  for (let i = 0; i < 4; i++) { await tapBig(page); await sleep(400); }
  const said = await page.evaluate(() => { const o = window.__ss.op; return (o.log || []).map((l) => l.text).join("|"); });
  g.check("after a SKIP before the talk, the story says Zip's opener and Squatch's line itself", said.includes(TALK[0][1]) && said.includes(TALK[1][1]), said.slice(-300));
  await ctx.close();
}

// ---------- 4. The code: the old dock and the Port robots are gone ----------
{
  const piece = readFileSync(join(root, "pieces", "searchlight.html"), "utf8");
  const game = readFileSync(join(root, "src", "modules", "ch4-game.js"), "utf8");
  const src = game + readFileSync(join(root, "src", "modules", "ch4-rooms.js"), "utf8");
  const cap = readFileSync(join(root, "src", "game", "25-capture.js"), "utf8");
  const shell = readFileSync(join(root, "src", "game", "90-input-shell.js"), "utf8");
  g.check("no Port robots, no gate bot, no SECURITY!, no LOCKUP card, no sing-to-the-bot in the dock piece", !/Port robots|Port Bot|pbot|drawGateBot|SECURITY!|LOCKUP|TRY AGAIN|WORDS\.verbs\.sing|ssLockupCard|ssSecNew/.test(piece));
  g.check("the story's dock talk has no Port robots and no 'walk on ahead' line", !/Port robots|walk on ahead/.test(game));
  g.check("the old dock sneak is gone from the Chapter 4 modules (its tick, its light test, its cans, its chips)",
    !/function x6\(/.test(src) && !/function y2\(/.test(src) && !/sSec\("light4"\)|sSec\("gate4"\)/.test(src) && !/LOST\+FOUND/.test(src) && !/"m1:sing"/.test(src) && !/xf\.map/.test(src));
  g.check("the old dock captures are gone from 25-capture.js and inLight4 from the shell", !/light4:\s*\{/.test(cap) && !/gate4:\s*\{/.test(cap) && !/inLight4/.test(shell));
  g.check("the Chapter 4 modules open the beat with the fallback pattern", /window\.SSQ\.beat\("ch4-dock"\)/.test(game) && /if \(!\(b && b\.open\(done\)\)\)/.test(game));
}

await g.finish("ch4-dock");
