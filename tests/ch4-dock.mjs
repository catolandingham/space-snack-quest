/**
 * Chapter 4 opens on the Mars dock, played as one piece (pieces/searchlight.html, src/modules/ch4-dock.js), with real
 * touch taps at 390x844, the way a phone plays it:
 *   - the card "Chapter 4 · Mars" waits for NEXT, then the piece opens,
 *   - nothing moves on by itself: each line of the opening talk, each can, SING and the gate wait for their tap,
 *   - Mops wheels the crate up to the gate and waits there,
 *   - a searchlight sees Squatch only when he is in its lit patch and out of his can; hidden in a can, never,
 *   - the Port Bot sees him in its cone; SECURITY! comes; hiding again sends security away ("They lost you."),
 *   - out in the open when security arrives: the Port Bot's old line, the LOCKUP card with the old cause, TRY AGAIN starts
 *     that stretch again from his last can, and then it can be won,
 *   - the wait is real (Brian, 2026-12-12): tapping the next can the moment he arrives in one is seen at every start time of the
 *     lights, waiting in the can for the light to pass and then going is never seen, the dark gap to go in is long enough,
 *     and the whole dock can be finished that way (singing and the gate included),
 *   - what hunts him on the dock is the port's robots (Mops: "Port robots. Same kind as Stormtop. Fur sets them off."), no
 *     troopers, no locals, no blue SEC guard,
 *   - SKIP closes the piece; after a SKIP before the talk the story plays the talk itself, so it is never lost,
 *   - the story goes on to the next beat (the stand) with the sneaky star when there was no catch,
 *   - every word the piece draws is a line the old dock already had, word for word (read from git),
 *   - every tap target is at least 44 px, and no yellow shows while there is nothing to tap,
 *   - the old dock code is gone from src/game.
 *   node tests/ch4-dock.mjs
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep, readLines } from "./game-page.mjs";

const g = await startGame({ port: 9190, name: "ch4-dock" });
const PHONE = { width: 390, height: 844 };
const touch = async (page) => page.setViewport({ ...PHONE, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

// The old dock, before the piece (main at 81560e86), read from git so the list cannot drift.
const OLD_REF = "81560e86";
const old = (f) => { try { return execFileSync("git", ["show", `${OLD_REF}:src/game/${f}`], { cwd: root, encoding: "utf8" }); } catch (e) { return ""; } };
const old4 = old("40-ch4.js"), oldCap = old("25-capture.js");
const oldHas = (t) => {
  const src = old4 + oldCap;
  if (src.includes(t) || src.includes(t.replace("\u2192", "\\u2192"))) return true; // (the old file writes the arrow as \u2192)
  const [verb, thing] = t.split(" · ");
  return !!thing && src.includes(`"${verb}"`) && src.includes(`"${thing}"`);
};
// The talk's first line names the snack stand; its name comes from the game (window.SSQ.snack), never spelled here.
const TALK_REST = [
  "Port robots. Same kind as Stormtop. Fur sets them off.", // Brian's approved line, 2026-12-12 (it replaces "Home doesn't mean safe. Locals are scared of a Squatch. Troopers and searchlights lock you up.")
  "I'll walk on ahead. Nobody looks twice at a goat.",
  "Trash cans. I'll use them on purpose.",
];
const OLD_TALK = TALK_REST.slice(1); // (the other two lines are the old dock's, read from git below)
const ZIP_HEAD = "Mars dock! The ", ZIP_TAIL = " stand's past the gate. Tuesdays. Three dozen.";
const lines = readLines();
const CAUSE = { light4: lines["19.13"], gate4: lines["19.14"] };
const SAID = ["SECURITY!", "They lost you.", "WOOKIE?! IN THE LIGHT!", "Say CHEESE! Proof of a Wookiee!", "Squatch: sneak to the gate", "Squatch: run to the gate"];
const LABELS = ["HIDE · trash can", "SING · song", "GATE", "→ CRATER ROW", "PORT", "ZIP"];
const CHROME = ["NEXT", "SKIP", "TRY AGAIN", "LOCKUP", "Squatch", "Mops", "Zip", "Port Bot", "?", "!", "♪", "Z"];
g.check("the old dock's own words are in the old files (read from git); the one new line is Brian's approved one", !!old4 && OLD_TALK.concat(SAID, LABELS, [ZIP_HEAD.trim(), ZIP_TAIL.trim()]).every(oldHas) && !oldHas(TALK_REST[0]), OLD_TALK.concat(SAID, LABELS).filter((t) => !oldHas(t)));
g.check("the causes are the lines file's rows 19.13 and 19.14, the same as the old capture table", !!CAUSE.light4 && !!CAUSE.gate4 && oldCap.includes(CAUSE.light4) && oldCap.includes(CAUSE.gate4));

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
// Is it a good moment to go? Walk the path in the lights' own sweep and add up how long each light would be on him: the game
// needs half a second of light on him to see him, so he is safe when every light touches him for well under that (a little
// bigger patch than the drawn one, for the time a tap takes). Brian, 2026-12-12: this is the waiting, in the can, until it is true.
const clear = (page, target) => sl(page, `(() => { const S = a.S, D = a.D; const to = ${target} === 3 ? D.gate.at : D.cans[${target}]; const x = S.sq.x, y = S.sq.y; const T = Math.hypot(to.x - x, to.y - y) / a.T.squatchWalkSpeed + 0.3; const ex = [0, 0, 0]; for (let t = 0; t <= T; t += 0.02) { const q = Math.min(1, t / Math.max(0.01, T - 0.3)), px = x + (to.x - x) * q, py = y + (to.y - y) * q; for (let i = 0; i < 3; i++) { const p = a.lightAt(i, S.lt + t); if (((px - p.x) / (p.rx + 6)) ** 2 + ((py - p.y) / (p.ry + 6)) ** 2 < 1) ex[i] += 0.02; } } return Math.max(...ex) < 0.3; })()`);
// the last hop, to the gate: the third light's lane runs through the last can, so the hop to the gate also waits for a dark gap
async function goGate(page) { for (let k = 0; k < 600 && !(await clear(page, 3)); k++) await sleep(30); return tap(page, "gate"); }
async function goCan(page, i) {
  for (let k = 0; k < 600 && !(await clear(page, i)); k++) await sleep(30);
  await tap(page, "can" + i);
  return waitFor(page, `a.S.sq.hidden && a.S.sq.at === ${i} && !a.S.sq.walk`, 8000);
}
// Does the goal's yellow label cover Mops, the crate, the gate, the Port Bot or Squatch? (0 = clear)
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

// ---------- 1. A clean run: the card, the talk, the crate, each can, SING, the gate; the story goes on to the stand ----------
{
  const { ctx, page, errors, up, card, cardStill, noPieceYet, snack } = await openDock(spyText);
  g.check("Chapter 4 starts with its card, and the card waits for NEXT (2.4 s later it is still up, no piece yet)", card === "Chapter 4 · Mars" && cardStill === card && noPieceYet, { card, cardStill });
  g.check("after NEXT the dock opens as a piece", up);
  g.check("no yellow while a line is up and there is nothing to tap", (await yellowCount(page)) === 0, await yellowCount(page));
  const r0 = await sl(page, "a.rects()");
  g.check("NEXT and SKIP are at least 44 px", ["next", "skip"].every((k) => r0[k] && r0[k].w >= 44 && r0[k].h >= 44), r0);
  const talk = await readTalk(page, 4);
  const want = [["zip", ZIP_HEAD + snack + ZIP_TAIL], ["mops", TALK_REST[0]], ["mops", TALK_REST[1]], ["sq", TALK_REST[2]]];
  g.check("the opening talk is the old four lines, word for word, each waiting for NEXT", JSON.stringify(talk) === JSON.stringify(want), talk);
  g.check("then Mops wheels the crate up to the gate and waits there", await waitFor(page, "a.S.step === 'play' && Math.abs(a.S.mo.x - a.D.moGate.x) < 2 && Math.abs(a.S.mo.y - a.D.moGate.y) < 2", 9000));
  await sleep(1200);
  g.check("Squatch does not move by himself: still at the start, the first can is the goal", (await sl(page, "a.S.sq.at === -1 && !a.S.sq.walk && a.core.goal() === 'can0'")));
  g.check("the goal shows yellow (its band and label)", (await yellowCount(page)) > 50);
  const cone = await page.evaluate(() => window.top.__slCone || 0);
  await sleep(300);
  g.check("the Port Bot's cone is drawn every frame while it guards the gate", cone > 0 && (await page.evaluate(() => window.top.__slCone || 0)) > cone, cone);
  g.check("the gate cannot be tapped from the start", (await sl(page, "a.click('gate')")) === false);
  const r1 = await sl(page, "a.rects()");
  g.check("every tap target is at least 44 px", Object.values(r1).every((r) => r.w >= 44 && r.h >= 44), r1);
  const hid = [], hits = [await labelHits(page)];
  for (let i = 0; i < 3; i++) { hid.push(await goCan(page, i)); await sleep(150); hits.push(await labelHits(page)); }
  g.check("the yellow label never covers Mops, the crate, the gate, the Port Bot or Squatch (start, each can, SING)", hits.every((h) => h && h.labels === 1 && h.n === 0), hits);
  g.check("HIDE · trash can, three times: he walks can to can and only his eyes show", hid.every(Boolean), hid);
  // hidden in a can, a light passing over him never sees him (a full sweep)
  let heatHidden = 0;
  for (let t = 0; t < 30; t++) { heatHidden = Math.max(heatHidden, await sl(page, "Math.max(...a.S.heat)")); await sleep(50); }
  g.check("in a can the lights never warm on him", heatHidden === 0 && !(await sl(page, "a.S.guard")), heatHidden);
  g.check("then SING is the goal, and the Port Bot stays at its post until he sings", (await sl(page, "a.core.goal() === 'sing' && a.S.bot.state === 'post'")));
  await tap(page, "sing");
  g.check("SING · song: the Port Bot leaves the gate to listen", await waitFor(page, "a.S.bot.state === 'listen'", 6000));
  g.check("while it listens, the gate is the goal", (await sl(page, "a.core.goal()")) === "gate");
  await goGate(page);
  g.check("tapping the gate: he walks to it, Mops is happy, and the piece closes", await (async () => { for (let i = 0; i < 120; i++) { if (!(await pieceNow(page))) return true; await sleep(100); } return false; })());
  g.check("no catch in a clean run", (await page.evaluate(() => window.__ss.op.found.has("sneak-m1"))) === true);
  await sleep(1500);
  const after = await page.evaluate(() => { const n = window.__ss.op; return { scene: n.scene, room: n.room, phase: window.__ss.ch4.phase }; });
  g.check("the story goes on to the stand (the next beat)", after.room === "stand" && /^M2/.test(after.scene), after);
  const drawn = await page.evaluate(() => window.top.__slText || []);
  const allowed = [want[0][1]].concat(TALK_REST, SAID, LABELS, CHROME, Object.values(CAUSE));
  const ok = (t) => allowed.some((a) => a === t || (` ${a} `).includes(` ${t} `));
  g.check("every word the piece drew is an old dock line, label or button, word for word", drawn.length > 10 && drawn.every(ok), drawn.filter((t) => !ok(t)));
  g.check("no page errors in a clean run", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2. Caught: the lights only see him out in the open; the Port Bot's cone; lost; caught; TRY AGAIN ----------
{
  const { ctx, page, errors, up } = await openDock(spyText);
  g.check("(caught run) the dock opens", up);
  await readTalk(page, 4);
  await waitFor(page, "a.S.step === 'play'", 9000);
  // a light: in its patch and out of a can, it sees him; hidden in the same place it does not (rules only, the clock held)
  const light = await sl(page, `(() => {
    const S = a.S, p = a.lightAt(0, S.lt), keep = { x: S.sq.x, y: S.sq.y, hidden: S.sq.hidden, at: S.sq.at };
    Object.assign(S.sq, { x: p.x, y: p.y, hidden: true, at: 0 });
    const lt = S.lt; for (let i = 0; i < 20; i++) { a.core.tick(0.05); S.lt = lt; }
    const hiddenSeen = !!S.guard, hiddenHeat = S.heat[0];
    Object.assign(S.sq, { hidden: false, at: -1 });
    for (let i = 0; i < 20 && !S.guard; i++) { a.core.tick(0.05); S.lt = lt; }
    const openSeen = !!S.guard && S.guard.by === "light4";
    return { hiddenSeen, hiddenHeat, openSeen, inLight: a.inLight(0, p.x, p.y), outside: a.inLight(0, p.x + p.rx + 6, p.y) };
  })()`);
  g.check("a searchlight: hidden in its patch it never warms; out in its patch it calls security; just past its drawn edge it does not count", !light.hiddenSeen && light.hiddenHeat === 0 && light.openSeen && light.inLight && !light.outside, light);
  g.check("the shout is the old SECURITY!", (await sl(page, "a.S.bark && a.S.bark.text")) === "SECURITY!");
  // that chase: put him back at the start out in the open and let security reach him
  await sl(page, "(() => { const S = a.S; Object.assign(S.sq, { x: a.D.start.x, y: a.D.start.y, hidden: false, at: -1, walk: false }); })()");
  g.check("out in the open when security arrives: the old searchlight line waits for NEXT", await waitFor(page, "a.core.lineUp() && a.core.lineUp().text === 'WOOKIE?! IN THE LIGHT!'", 12000));
  await sleep(800);
  g.check("(the line is still up 0.8 s later)", (await sl(page, "a.core.lineUp() && a.core.lineUp().text")) === "WOOKIE?! IN THE LIGHT!");
  await tap(page, "next");
  g.check("then the LOCKUP card names the searchlight", await waitFor(page, "a.S.card === 'light4'", 3000));
  const card = await sl(page, "a.rects().again");
  g.check("TRY AGAIN is at least 44 px", !!card && card.w >= 44 && card.h >= 44, card);
  await tap(page, "again");
  g.check("TRY AGAIN starts the stretch again: Squatch at the start, no guard, one catch counted", await waitFor(page, "!a.S.card && !a.S.guard && a.S.sq.at === -1 && a.S.catches === 1 && a.S.step === 'play'", 3000));
  // to the last can, then the gate without singing: the Port Bot's cone sees him
  for (let i = 0; i < 3; i++) await goCan(page, i);
  g.check("the Port Bot's cone does not reach the cans or the way between them", (await sl(page, "!a.S.guard && a.S.bot.heat === 0")));
  await goGate(page);
  g.check("the gate without singing: the Port Bot sees him in its cone and calls security", await waitFor(page, "a.S.guard && a.S.guard.by === 'gate4'", 6000));
  g.check("seen on the way, the gate does not count", (await sl(page, "a.S.step")) === "play");
  // back into the last can (the yellow one), straight away: they lose him
  g.check("during the chase the last can is the goal", (await sl(page, "a.core.goal()")) === "can2");
  const chaseHits = await labelHits(page);
  g.check("during the chase its label covers no one (Mops, the crate, the gate, the Port Bot, Squatch)", chaseHits.labels === 1 && chaseHits.n === 0, chaseHits);
  await tap(page, "can2");
  const lostOk = await waitFor(page, "!a.S.guard && a.S.lostT > 0", 12000);
  g.check("back into the can: \"They lost you.\" and security leaves", lostOk, await sl(page, "({ step: a.S.step, sq: a.S.sq, guard: a.S.guard && a.S.guard.state, lostT: a.S.lostT, card: a.S.card, line: a.core.lineUp() && a.core.lineUp().text, catches: a.S.catches })"));
  // the gate again without singing, and stay out: caught by the Port Bot
  await waitFor(page, "a.S.lostT === 0", 4000);
  await goGate(page);
  g.check("caught at the gate: the old Port Bot line, then the LOCKUP card names the gate bot", (await waitFor(page, "a.core.lineUp() && a.core.lineUp().text === 'Say CHEESE! Proof of a Wookiee!'", 15000)) && (await tap(page, "next")) && (await waitFor(page, "a.S.card === 'gate4'", 3000)));
  await tap(page, "again");
  g.check("TRY AGAIN: back in his last can, the Port Bot home, two catches", await waitFor(page, "!a.S.card && a.S.sq.at === 2 && a.S.sq.hidden && a.S.bot.state === 'post' && a.S.catches === 2", 3000));
  await tap(page, "sing");
  await waitFor(page, "a.S.bot.state === 'listen'", 6000);
  await goGate(page);
  const closed = await (async () => { for (let i = 0; i < 120; i++) { if (!(await pieceNow(page))) return true; await sleep(100); } return false; })();
  await sleep(1500);
  const after = await page.evaluate(() => { const n = window.__ss.op; return { room: n.room, sneaky: n.found.has("sneak-m1"), caught: window.__ss.ch4.caught, miss: window.__ss.ch4.miss }; });
  g.check("then it can be won, the story goes on to the stand, and with catches there is no sneaky star", closed && after.room === "stand" && !after.sneaky, after);
  const drawn = await page.evaluate(() => window.top.__slText || []);
  g.check("the LOCKUP cards drew both old causes", [CAUSE.light4, CAUSE.gate4].every((c) => drawn.some((t) => c.includes(t) && t.length > 8)), drawn);
  g.check("no page errors in the caught run", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2b. The wait is real: rushing from can to can is seen, waiting in the can and going in the dark gap is not ----------
{
  const { ctx, page, errors, up } = await openDock();
  g.check("(wait run) the dock opens", up);
  await readTalk(page, 4);
  await waitFor(page, "a.S.step === 'play'", 9000);
  // The real rules, the real core of the piece, run in the page with the clock under our control: a fresh core for every try,
  // the lights started at a different moment each time (they run all the time while the talk is up, so any moment can happen).
  const SIM = `(function () {
    const dt = 1 / 60, D = D_SPOT, P = 2 * ((D.lights[0].x1 - D.lights[0].x0) / D.lights[0].speed + D.lights[0].wait);
    const fresh = (T0) => { const c = dkMakeCore(TUNING, "Cakes"), S = c.S; S.lines.length = 0; S.secPeek.on = false; S.step = "play"; S.lt = T0; return c; };
    const seenNow = (S) => !!S.guard || S.step === "caught";
    // a hop is safe to start now when every light would be on him well under the half second it needs to see him (patch a little bigger than drawn)
    const clear = (c, target) => { const S = c.S, to = target === 3 ? D.gate.at : D.cans[target], x = S.sq.x, y = S.sq.y, T = Math.hypot(to.x - x, to.y - y) / TUNING.squatchWalkSpeed + 0.3, ex = D.lights.map(() => 0);
      for (let t = 0; t <= T; t += 0.02) { const q = Math.min(1, t / Math.max(0.01, T - 0.3)), px = x + (to.x - x) * q, py = y + (to.y - y) * q;
        for (let i = 0; i < D.lights.length; i++) { const p = dkLightAt(i, S.lt + t); if (((px - p.x) / (p.rx + 6)) ** 2 + ((py - p.y) / (p.ry + 6)) ** 2 < 1) ex[i] += 0.02; } } return Math.max(...ex) < 0.3; };
    const arrive = (c, i) => { const S = c.S; for (let t = 0; t < 12; t += dt) { c.tick(dt); if (seenNow(S)) return "seen"; if (!S.sq.walk && S.sq.hidden && S.sq.at === i) return "in"; } return "stuck"; };
    // 1. rushing: tap the next can the moment he is in one (plus a short pause of 0, 0.25 and 0.5 seconds)
    const rush = (T0, pause) => { const c = fresh(T0), S = c.S; c.tapCan(0); let r = arrive(c, 0); if (r !== "in") return r;
      for (let i = 1; i < 3; i++) { for (let w = 0; w < pause; w += dt) { c.tick(dt); if (seenNow(S)) return "seen"; } c.tapCan(i); r = arrive(c, i); if (r !== "in") return r; } return "finished"; };
    // 2. waiting: sit in the can until the way is clear, then go; at the last can sing, wait for the bot, go to the gate
    const waited = (T0) => { const c = fresh(T0), S = c.S;
      for (let i = 0; i < 3; i++) { let n = 0; while (!clear(c, i) && n++ < 60 * 40) { c.tick(dt); if (seenNow(S)) return "seen"; } if (!clear(c, i)) return "never clear"; c.tapCan(i); const r = arrive(c, i); if (r !== "in") return r; }
      if (!c.sing()) return "no sing"; for (let t = 0; t < 12 && S.bot.state !== "listen"; t += dt) { c.tick(dt); if (seenNow(S)) return "seen"; } if (S.bot.state !== "listen") return "bot never listened";
      if (!c.tapGate()) return "no gate"; for (let t = 0; t < 12; t += dt) { c.tick(dt); if (seenNow(S)) return "seen"; if (S.step === "arrive" || S.step === "done") return "finished"; } return "gate stuck"; };
    // 3. the dark gap: for each hop, how long can he wait and still go safely (the longest run of safe starting moments)
    const gap = (h) => { let best = 0, run = 0; const step = 0.05;
      for (let T0 = 0; T0 < P * 2; T0 += step) { const c = fresh(T0), S = c.S; if (h >= 0) { const cn = D.cans[h]; Object.assign(S.sq, { x: cn.x, y: cn.y, at: h, hidden: true }); }
        c.tapCan(h + 1); let ok = true; for (let t = 0; t < 8; t += dt) { c.tick(dt); if (S.guard) { ok = false; break; } if (!S.sq.walk) break; }
        if (ok) { run += step; best = Math.max(best, run); } else run = 0; }
      return +Math.min(best, P).toFixed(2); };
    const out = { P: +P.toFixed(2), rush: { n: 0, seen: 0, finished: 0 }, wait: { n: 0, seen: 0, finished: 0, other: [] }, gaps: [gap(-1), gap(0), gap(1)] };
    for (const pause of [0, 0.25, 0.5]) for (let T0 = 0; T0 < P; T0 += 0.1) { const r = rush(T0, pause); out.rush.n++; r === "seen" ? out.rush.seen++ : r === "finished" ? out.rush.finished++ : 0; }
    for (let T0 = 0; T0 < P; T0 += 0.5) { const r = waited(T0); out.wait.n++; r === "seen" ? out.wait.seen++ : r === "finished" ? out.wait.finished++ : out.wait.other.push(r); }
    return out; })()`;
  const sim = await page.evaluate((code) => document.getElementById("ssq-piece").contentWindow.eval(code), SIM);
  g.check("RUSHING: tapping the next can the moment he arrives (or a quarter or half second later) is seen at every start time of the lights, never finished", sim.rush.n > 100 && sim.rush.finished === 0 && sim.rush.seen === sim.rush.n, sim.rush);
  g.check("WAITING: sitting in the can until the way is clear and then going is never seen, and the whole dock is finished every time (cans, singing, the gate)", sim.wait.n > 15 && sim.wait.seen === 0 && sim.wait.finished === sim.wait.n, sim.wait);
  g.check("FAIR: on every hop the dark gap to go in lasts at least 2 seconds", sim.gaps.every((x) => x >= 2), sim.gaps);
  g.check("no page errors in the wait run", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2c. What hunts him is the port's robots: the Port Bot's own drawing, no blue SEC guard, no trooper or local words ----------
{
  const src = readFileSync(join(root, "pieces", "searchlight.html"), "utf8");
  g.check("the guard is drawn with the Port Bot's own drawing (drawGateBot), not the old blue SEC human", /function ssSecDraw[\s\S]{0,600}drawGateBot\(/.test(src) && !/"SEC"/.test(src) && !/#3478f6", ctx\.fill\(\);[^\n]*\n[^\n]*SEC/.test(src));
  g.check("no 'Locals are scared', troopers or searchlights-lock-you-up words are left on the dock", !/Locals are scared|Troopers and searchlights|Home doesn't mean safe/.test(src) && !/Locals are scared|Troopers and searchlights|Home doesn't mean safe/.test(readFileSync(join(root, "src", "modules", "ch4-game.js"), "utf8")));
}

// ---------- 3. SKIP before the talk: the story plays the talk itself, then the stand ----------
{
  const { ctx, page, errors, up, snack } = await openDock();
  g.check("(skip run) the dock opens", up);
  await tap(page, "skip");
  g.check("SKIP closes the piece", await (async () => { for (let i = 0; i < 40; i++) { if (!(await pieceNow(page))) return true; await sleep(100); } return false; })());
  const said = [];
  for (let i = 0; i < 12 && said.length < 4; i++) {
    const t = await page.evaluate(() => { const c = window.__ss.op.cur; return c && c.b ? c.b.text : ""; });
    if (t && !said.includes(t)) said.push(t);
    await tapBig(page);
    await sleep(500);
  }
  g.check("after a SKIP before the talk, the story says the four lines itself", JSON.stringify(said) === JSON.stringify([ZIP_HEAD + snack + ZIP_TAIL].concat(TALK_REST)), said);
  await sleep(1500);
  const after = await page.evaluate(() => ({ room: window.__ss.op.room, sneaky: window.__ss.op.found.has("sneak-m1") }));
  g.check("then the story goes on to the stand, with no sneaky star", after.room === "stand" && !after.sneaky, after);
  g.check("no page errors in the skip run", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 4. SKIP after the talk: straight to the stand, the talk is not said twice ----------
{
  const { ctx, page, errors, up } = await openDock();
  g.check("(late skip run) the dock opens", up);
  await readTalk(page, 4);
  await tap(page, "skip");
  await (async () => { for (let i = 0; i < 40; i++) { if (!(await pieceNow(page))) return; await sleep(100); } })();
  await sleep(1500);
  const after = await page.evaluate(() => { const n = window.__ss.op; return { room: n.room, text: n.cur && n.cur.b ? n.cur.b.text : "", log: (n.log || []).map((e) => e.text) }; });
  g.check("after the talk was read, SKIP goes straight to the stand without saying it again", after.room === "stand" && !after.log.includes(TALK_REST[1]), after);
  g.check("no page errors in the late skip run", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 5. The old dock code is gone ----------
{
  const src = ["ch4-game", "ch4-rooms", "ch4-pictures"].map((f) => readFileSync(join(root, "src", "modules", f + ".js"), "utf8")).join("\n");
  const cap = readFileSync(join(root, "src", "game", "25-capture.js"), "utf8");
  const shell = readFileSync(join(root, "src", "game", "90-input-shell.js"), "utf8");
  g.check("the old dock sneak is gone from the Chapter 4 modules (its tick, its light test, its cans, the sock, its chips)",
    !/function x6\(/.test(src) && !/function y2\(/.test(src) && !/sSec\("light4"\)|sSec\("gate4"\)/.test(src) && !/LOST\+FOUND/.test(src) && !/"m1:sing"/.test(src) && !/xf\.map/.test(src));
  g.check("the old dock captures are gone from 25-capture.js and inLight4 from the shell", !/light4:\s*\{/.test(cap) && !/gate4:\s*\{/.test(cap) && !/inLight4/.test(shell));
  g.check("the Chapter 4 modules open the beat with the fallback pattern", /window\.SSQ\.beat\("ch4-dock"\)/.test(src) && /if \(!\(b && b\.open\(done\)\)\)/.test(src));
}

// ---------- 6. The opening talk's bubbles keep off the trash cans, the searchlight lamps and towers, the gate and its sign, and every face (Brian, 2026-12-12) ----------
// (the recording: at the start Zip's bubble covered a trash can, a searchlight lamp and a light.) The boxes are measured from the dock's drawing code
// (cans: 64 by 84 at the can's feet; towers: x 22 or 378, the lamp head 48 wide and 28 high 134 above the foot, the post 28 wide below it; the gate and sign from D), not read from the fix.
{
  const { ctx, page, up } = await openDock();
  g.check("(the bubble sweep) the dock opens", up);
  const bad = [], seen = [], patchHits = [];
  for (let i = 0; i < 4; i++) {
    const l = await sl(page, "a.core.lineUp() && [a.core.lineUp().who, a.core.lineUp().text]");
    if (!l) break;
    await sleep(600);
    const h = await sl(page, `(() => { const who = ${JSON.stringify(l[0])}, b = a.U.bubbleRect, D = a.D, S = a.S, k = a.toScreen(1, 0).x - a.toScreen(0, 0).x, P = (x, y, w, h, name) => { const s = a.toScreen(x, y); return { name, x: s.x, y: s.y, w: w * k, h: h * k }; };
      const ko = [];
      D.cans.forEach((c, i) => ko.push(P(c.x - 32, c.y - 78, 64, 84, "can" + i)));
      D.lights.forEach((L, i) => { const tx = L.side < 0 ? 22 : 378, ty = L.y + 44; ko.push(P(tx - 24, ty - 134, 48, 28, "lamp" + i)); ko.push(P(tx - 14, ty - 106, 28, 108, "post" + i)); });
      ko.push(P(D.gate.x, D.gate.y, D.gate.w, D.gate.h + 14, "gate")); ko.push(P(D.sign.x, D.sign.y, D.sign.w, D.sign.h, "sign"));
      if (who !== "mops") ko.push(P(S.mo.x - 34, S.mo.y - 74, 68, 78, "mops"));
      if (who !== "sq" && !S.sq.hidden) ko.push(P(S.sq.x - 26, S.sq.y - 66, 52, 70, "squatch"));
      if (who !== "zip" && S.zip.on) ko.push(P(S.zip.x - 20, S.zip.y - 70, 40, 76, "zip"));
      ko.push(P(S.crate.x - 34, S.crate.y - 54, 68, 60, "crate"));
      const hit = (p, q) => p.x < q.x + q.w && p.x + p.w > q.x && p.y < q.y + q.h && p.y + p.h > q.y;
      const tag = { x: b.x + 16, y: b.y - 24, w: 110, h: 30 }, out = [];
      for (const q of ko) { if (hit(b, q)) out.push("bubble:" + q.name); if (hit(tag, q)) out.push("tag:" + q.name); }
      if (b.x < 0 || b.y - 24 < 0 || b.x + b.w > ${390} || b.y + b.h > ${844}) out.push("offscreen");
      const pt = []; D.lights.forEach((L, i) => { const p = a.light(i), q = P(p.x - p.rx, p.y - p.ry, 2 * p.rx, 2 * p.ry, "patch" + i); if (hit(b, q)) pt.push("patch" + i); });
      return { out, pt, rect: [b.x, b.y, b.w, b.h].map(Math.round) }; })()`);
    seen.push(l[1].slice(0, 20));
    h.out.length && bad.push({ who: l[0], text: l[1].slice(0, 24), hits: h.out, rect: h.rect });
    h.pt.length && patchHits.push(l[1].slice(0, 20) + ": " + h.pt.join(","));
    await tap(page, "next");
    await sleep(250);
  }
  g.check("the four opening lines: each bubble and its name tag keep off the trash cans, the searchlight towers and lamps, the gate and its sign, the crate and every face, and stay on screen", seen.length === 4 && bad.length === 0, bad);
  console.log("NOTE lit patches under the bubbles (the patches sweep, so they cannot all be avoided on this dock): " + (patchHits.join(" | ") || "none"));
  await ctx.close();
}

await g.finish("ch4-dock");
