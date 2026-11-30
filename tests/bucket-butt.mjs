/**
 * Mops takes his bucket to work (Brian 2026-11-29: "Shouldn't he take the bucket when he goes ... to work?" Then: "A but he
 * should butt it with his head like a goat."). At the goodbye he walks to the bucket's left, lowers his head, and butts it
 * along the floor, again and again, until it is out of the door; then he walks out after it. Until he is back the bucket is not in
 * the room (the picture has none painted in it: bare floor); back home it is where it was. The home picture is
 * the locked v7 (docs/locked-rooms), the painted bucket painted out.
 *   SSQ_PORT_OFFSET=7600 node tests/bucket-butt.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const g = await startGame({ port: 9797, name: "bucket-butt" });
async function run(query) {
  const { page, errors } = await g.open(query, { width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, beat = window.SSQ.beat("ch1-morning"), out = { phases: [], dx: [], drops: [], away: [], steps: [] };
    for (let i = 0; i < 600 && !(n.ch1Morning && n.room === "closet" && n.scene && n.scene[0] === "Q"); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
    n.q = []; n.cur = null; n.ctrl = false;
    n.ch1Morning = { step: "butt", t: 0, butt: { phase: "to", n: 0, t: 0, dx: 0, from: 0, drop: 0, mopsX: 485, done: false } };
    n.moPose = "stand"; n.sqPose = "stand"; n.mo.x = 690; n.mo.y = 560; n.sq.x = 300; n.sq.y = 560;
    ss.drawFrame();
    out.before = window.SSQ.homeBucketDrawn();
    let last = "";
    for (let i = 0; i < 500; i++) {
      beat.tick(0.05); ss.tick(0.05); ss.drawFrame();
      const m = n.ch1Morning, b = m && m.butt;
      m && m.step !== last && (out.steps.push(m.step), (last = m.step));
      if (b) { b.phase !== out.phases[out.phases.length - 1] && out.phases.push(b.phase); out.dx.push(b.dx); out.drops.push(b.drop); }
      const d = window.SSQ.homeBucketDrawn();
      out.away.push(!!(d && d.away));
      if (m && m.step === "home") break;
    }
    // the look the engine asks for while he butts
    n.ch1Morning = { step: "butt", t: 0, butt: { phase: "dip", n: 1, t: 0.2, dx: 70, from: 0, drop: 9, mopsX: 600, done: false } };
    out.look = beat.mopsLook();
    // he is back (the morning is over): the bucket is where it was
    n.ch1Morning = null;
    beat.tick(0.05); ss.drawFrame();
    out.after = window.SSQ.homeBucketDrawn();
    out.v7 = performance.getEntriesByType("resource").some((x) => /home-room-empty-closed-v7/.test(x.name));
    return out;
  });
  return { r, errors };
}
const a = await run("?ch=1");
const butts = a.r.phases.filter((p) => p === "roll").length;
g.check("he butts the bucket along, again and again (four rolls), head down for each, then it is out of the room", butts >= 3 && a.r.phases.includes("out") && a.r.steps.includes("leave") && Math.max(...a.r.drops) >= 8 && Math.min(...a.r.dx.slice(5)) >= 0 && Math.max(...a.r.dx) > 280, { phases: a.r.phases, steps: a.r.steps, maxdx: Math.max(...a.r.dx), maxdrop: Math.max(...a.r.drops) });
g.check("the bucket only ever rolls ahead (toward the door), never back", a.r.dx.every((x, i) => i === 0 || x >= a.r.dx[i - 1] - 0.001), a.r.dx.length);
g.check("his head is dropped while he butts (the engine's headDrop, his own drawing: no new pose)", a.r.look && a.r.look.headDrop === 9, a.r.look);
g.check("while he is out the bucket is not in the room (the painted one is covered), and it was in the room before", !(a.r.before && a.r.before.away) && a.r.away.slice(-1)[0] === true, { before: a.r.before });
g.check("back home the bucket is where it was (not away)", a.r.after && !a.r.after.away, a.r.after);
g.check("no page errors", a.errors.length === 0, a.errors.slice(0, 3));
g.check("the home picture is the locked v7 (the painted bucket painted out, Brian 2026-11-29): the loader points at it, and there is no ?homev7 switch or covered floor strip", /home-room-empty-closed-v7\.png/.test(readFileSync(join(root, "src", "game", "12-ch1-redesign.js"), "utf8")) && !/homev7|picture-candidates|\.cover\b|cover:/.test(readFileSync(join(root, "src", "modules", "mop-bucket.js"), "utf8")));

// Brian 2026-11-29 and the reviewer of PR #123: exactly one bucket is drawn, wherever the butt has rolled it, every frame (the egg's wobble
// resets its own wiggle every frame and must not put a second bucket at the old spot); and once Mops has taken it, the room acts as if it
// is gone: three taps where it was play nothing, and Squatch walks straight through that spot (no wall, no avoid box).
{
  const { page, errors } = await g.open("?ch=1", { width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, beat = window.SSQ.beat("ch1-morning"), e = window.SSQ.engine(), cv = document.querySelector("canvas"), c = cv.getContext("2d", { willReadFrequently: true });
    for (let i = 0; i < 600 && !(n.ch1Morning && n.room === "closet" && n.scene && n.scene[0] === "Q"); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
    n.q = []; n.cur = null; n.ctrl = false;
    n.ch1Morning = { step: "butt", t: 0, butt: { phase: "to", n: 0, t: 0, dx: 0, from: 0, drop: 0, mopsX: 485, done: false } };
    n.moPose = "stand"; n.sqPose = "stand"; n.mo.x = 690; n.mo.y = 560; n.sq.x = 300; n.sq.y = 330;
    const s = cv.width / 960, frames = [];
    for (let i = 0; i < 400; i++) {
      beat.tick(0.05); ss.tick(0.05); ss.drawFrame();
      const m = n.ch1Morning, b = m && m.butt;
      if (!b || b.done || m.step !== "butt") break;
      // the bucket's yellow (#ffcf33) in the floor band where it rolls, as columns
      const x0 = Math.round(430 * s), y0 = Math.round(500 * s), w = Math.round(500 * s), h = Math.round(70 * s);
      const d = c.getImageData(x0, y0, w, h).data, cols = new Array(w).fill(0);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4; d[k] > 240 && Math.abs(d[k + 1] - 0xcf) < 12 && d[k + 2] < 80 && cols[x]++; }
      const xs = cols.map((v, x) => (v > 3 ? x : -1)).filter((x) => x >= 0);
      if (!xs.length) { frames.push({ none: true, dx: b.dx }); continue; }
      const lo = xs[0] / s + 430, hi = xs[xs.length - 1] / s + 430;
      frames.push({ dx: b.dx, mid: (lo + hi) / 2, hi, width: hi - lo });
    }
    // he has gone: three taps where the bucket was, then Squatch walks through that spot
    for (let i = 0; i < 200 && !(n.ch1Morning && n.ch1Morning.step === "home"); i++) { beat.tick(0.05); ss.tick(0.05); ss.drawFrame(); }
    n.ctrl = true; n.cur = null; n.q = []; n.sqPose = "stand"; n.sq.x = 480; n.sq.y = 540;
    ss.drawFrame();
    const yel = (x0, y0, x1, y1) => { const d = c.getImageData(Math.round(x0 * s), Math.round(y0 * s), Math.round((x1 - x0) * s), Math.round((y1 - y0) * s)).data; let k = 0; for (let i = 0; i < d.length; i += 4) d[i] > 240 && Math.abs(d[i + 1] - 0xcf) < 12 && d[i + 2] < 80 && k++; return k; };
    const bareFloor = yel(524, 492, 601, 577);
    const away = window.SSQ.homeBucketAway();
    let flashback = false;
    for (let k = 0; k < 3; k++) { ss.tapAt(559, 540, true); ss.tick(0.05); flashback = flashback || !!(window.SSQ.eggRunning && window.SSQ.eggRunning()) || !!(n.cur && n.cur.k === "cutaway"); }
    n.cur = null; n.q = []; n.ctrl = true; n.walkTo = null; n.sq.x = 480; n.sq.y = 540;
    ss.tapAt(640, 540, true);
    let through = false;
    for (let i = 0; i < 80; i++) (ss.tick(0.05), (through = through || (n.sq.x > 540 && n.sq.x < 592 && n.sq.y > 504 && n.sq.y < 568)));
    return { frames, away, bareFloor, flashback, through, ended: n.sq.x, spots: (ss.spotsNow() || []).map((q) => q.id) };
  });
  const ok = r.frames.filter((f) => !f.none);
  g.check("while he butts, exactly one bucket is drawn every frame: one block of bucket yellow no wider than a bucket", ok.length > 40 && ok.every((f) => f.width < 90), { n: ok.length, widest: Math.max(...ok.map((f) => f.width)) });
  g.check("the drawn bucket follows the butt every frame (its right edge is the butt's offset from its place, within 12 px; Mops's head hides a little of its left), and nothing is left at the old spot", ok.filter((f) => f.dx > 100).every((f) => Math.abs(f.hi - (559 + f.dx + 36)) < 12), ok.filter((f) => f.dx > 100).slice(0, 4));
  g.check("while he is out the bucket's place is bare floor (no yellow there: the picture has no painted bucket)", r.bareFloor === 0, { bareFloor: r.bareFloor });
g.check("after he is gone the bucket is away: three taps where it was play no bucket-bath flashback", r.away === true && r.flashback === false, { away: r.away, flashback: r.flashback });
  g.check("after he is gone Squatch walks straight through where the bucket stood (no invisible wall at x 536 to 596)", r.ended > 600 && r.through, { ended: r.ended, through: r.through });
  g.check("no page errors (bucket gone)", errors.length === 0, errors.slice(0, 3));
}
// PR #123 review: the bucket's state follows the game state, so the chapter reset and ↺ put it back (CLAUDE.md: a beat's state is
// cleared by ↺ and ch1ResetState), and it is back when Day 2's morning is over. Back means: in its spot, its wall in the room's
// solids, and three taps on it start the egg. And the way is clear for it: Squatch standing in its path steps out of it first.
{
  const { page, errors } = await g.open("?ch=1", { width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, beat = window.SSQ.beat("ch1-morning"), e = window.SSQ.engine();
    const wall = () => e.roomSolids().some((b) => b.x0 === 536 && b.x1 === 596 && b.y0 === 500 && b.y1 === 571);
    const toMorning = () => { for (let i = 0; i < 600 && !(n.ch1Morning && n.room === "closet" && n.scene && n.scene[0] === "Q"); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1)); n.q = []; n.cur = null; n.ctrl = false; };
    const mid = (sq) => { n.ch1Morning = { step: "butt", t: 0, butt: { phase: "to", n: 0, t: 0, dx: 0, from: 0, drop: 0, mopsX: 485, done: false } }; n.moPose = "stand"; n.sqPose = "stand"; n.mo.x = 690; n.mo.y = 560; n.sq.x = sq.x; n.sq.y = sq.y; };
    const spotNow = () => { ss.drawFrame(); return window.SSQ.homeBucketDrawn(); };
    const egg = () => { n.cur = null; n.q = []; n.ctrl = true; n.sqPose = "stand"; n.sq.x = 300; n.sq.y = 330; let on = false; for (let k = 0; k < 3; k++) { ss.tapAt(559, 540, true); ss.tick(0.05); on = on || !!(window.SSQ.eggRunning && window.SSQ.eggRunning()) || !!(n.cur && n.cur.k === "cutaway"); } return on; };
    const out = {};
    toMorning();
    ss.drawFrame();
    const home = window.SSQ.homeBucketDrawn();
    // carried part-way
    const carryTo = () => { for (let i = 0; i < 400 && !(n.ch1Morning && n.ch1Morning.butt && n.ch1Morning.butt.dx > 120); i++) (beat.tick(0.05), ss.tick(0.05), ss.drawFrame()); return n.ch1Morning && n.ch1Morning.butt && n.ch1Morning.butt.dx; };
    mid({ x: 300, y: 330 }); out.carried1 = carryTo(); out.movedCarry = window.SSQ.homeBucketCarry();
    // (the merge of main into art/egg-tally, 2026-11-30) mid-carry the bucket is not in its spot: a double tap where it stood, and one on
    // the rolling bucket, start no flashback and mark no secret found, even with control on
    {
      const dx = out.movedCarry, was = { ctrl: n.ctrl, x: n.sq.x, y: n.sq.y };
      n.ctrl = true; n.cur = null; n.q = [];
      let on = false;
      for (const x of [559, 559 + dx]) for (let k = 0; k < 2; k++) { ss.tapAt(x, 540, true); on = on || !!(window.SSQ.eggRunning && window.SSQ.eggRunning()) || !!(n.cur && n.cur.k === "cutaway"); }
      out.midCarry = { on, found: window.SSQ.eggsFound().ids || window.SSQ.eggsFound(), carry: window.SSQ.homeBucketCarry() };
      n.ctrl = was.ctrl; n.cur = null; n.q = []; n.walkTo = null; n.sq.x = was.x; n.sq.y = was.y;
    }
    // 1. the chapter reset, mid-carry
    e.resetChapter(); n.scene = "Q1"; n.room = "closet";
    for (let i = 0; i < 4; i++) (beat.tick(0.05), ss.tick(0.05)); const a = spotNow();
    out.reset = { box: a, same: a && home && a.x0 === home.x0 && a.x1 === home.x1, away: window.SSQ.homeBucketAway(), carry: window.SSQ.homeBucketCarry(), wall: wall(), egg: egg() };
    // 2. ↺, mid-carry
    toMorning(); mid({ x: 300, y: 330 }); out.carried2 = carryTo();
    ss.sectionReset();
    for (let i = 0; i < 6; i++) (beat.tick(0.05), ss.tick(0.05)); const b2 = spotNow();
    out.restart = { step: n.ch1Morning && n.ch1Morning.step, box: b2, same: b2 && home && b2.x0 === home.x0 && b2.x1 === home.x1, away: window.SSQ.homeBucketAway(), carry: window.SSQ.homeBucketCarry(), wall: wall(), egg: egg() };
    // 3. Day 2's morning ends: the bucket Mops took is back
    n.ch1Morning = null; n.ch1Day2 = true; n.ch1HomeMorning = { step: "wake", t: 0, phase: "", out: "gone" };
    beat.tick(0.05); out.day2Away = window.SSQ.homeBucketAway(); out.day2Wall = wall();
    n.ch1HomeMorning.step = "done"; beat.tick(0.05); const c = spotNow();
    out.day2Back = { away: window.SSQ.homeBucketAway(), same: c && home && c.x0 === home.x0 && c.x1 === home.x1, carry: window.SSQ.homeBucketCarry(), wall: wall() };
    n.ch1Day2 = false; n.ch1HomeMorning = null;
    // 4. Squatch stands in the bucket's path while Mops starts to butt it
    toMorning(); mid({ x: 700, y: 540 });
    const trail = []; let start = null;
    for (let i = 0; i < 400; i++) {
      beat.tick(0.05); ss.tick(0.05); ss.drawFrame();
      const b = n.ch1Morning && n.ch1Morning.butt;
      if (!b) break;
      trail.push({ ph: b.phase, dx: b.dx, sqx: n.sq.x, sqy: n.sq.y, mox: n.mo.x, moy: n.mo.y });
      start = start || (b.dx > 0 ? { sqy: n.sq.y } : null);
      if (b.done) break;
    }
    const rolling = trail.filter((f) => f.dx > 0);
    out.path = { startSqY: start && start.sqy, n: rolling.length, endX: n.sq.x, minGap: Math.min(...rolling.map((f) => (f.sqy > 500 ? Math.abs(f.sqx - (559 + f.dx)) : 999))), moveX: Math.max(...trail.map((f) => Math.abs(f.sqx - 700))), moDrift: Math.max(...trail.filter((f) => f.ph !== "to").map((f) => Math.abs(f.moy - 566))) };
    return out;
  });
  g.check("the bucket was carried part-way before each reset (setup)", r.carried1 > 120 && r.carried2 > 120 && r.movedCarry > 120, { c1: r.carried1, c2: r.carried2, carry: r.movedCarry });
  g.check("mid-carry the bucket is out of its spot: a double tap where it stood, or on it as it rolls, plays no flashback and finds no secret", r.midCarry.carry > 120 && r.midCarry.on === false && !JSON.stringify(r.midCarry.found).includes("bucket"), r.midCarry);
  g.check("after the chapter reset mid-carry the bucket is back in its spot, with its wall, and three taps start the egg", r.reset.same && r.reset.carry === 0 && !r.reset.away && r.reset.wall && r.reset.egg, r.reset);
  g.check("after ↺ mid-carry the bucket is back in its spot, with its wall, and three taps start the egg", r.restart.same && r.restart.carry === 0 && !r.restart.away && r.restart.wall && r.restart.egg, r.restart);
  g.check("on Day 2, while Mops is out the bucket is away and has no wall; once the morning is over it is back in its spot with its wall", r.day2Away === true && r.day2Wall === false && r.day2Back.same && r.day2Back.carry === 0 && !r.day2Back.away && r.day2Back.wall, { away: r.day2Away, wall: r.day2Wall, back: r.day2Back });
  g.check("Squatch standing in the bucket's path steps up out of it before the first butt (the way is clear), sideways he never moves, and the bucket never rolls through him", r.path.n > 20 && r.path.startSqY <= 470 && r.path.moveX < 3 && r.path.minGap > 50 && r.path.moDrift < 6, r.path);
  g.check("no page errors (state checks)", errors.length === 0, errors.slice(0, 3));
}
// Brian 2026-11-30: "first evening the bucket is back but ganitor hasn't returned": on Day 1's evening the bucket stays at
// work with Mops (the peek, the costume, going out) and is home again once he walks home after the party
{
  const at = [];
  for (const b of ["party:P1", "party:P5", "party:P8b", "party:P9b"]) {
    const o = await g.open("?beat=" + b, { width: 960, height: 640 });
    await new Promise((r) => setTimeout(r, 1200));
    at.push(await o.page.evaluate((b) => {
      const ss = window.__ss;
      for (let i = 0; i < 6; i++) ss.tick(0.05);
      return { b, day2: !!ss.op.ch1Day2, away: window.SSQ.homeBucketAway() };
    }, b));
    await o.page.close();
  }
  g.check("Day 1's evening: the bucket is away while Mops is at work (P1, P5) and home once he walks home (P8b, P9b)", at.every((r) => !r.day2) && at[0].away && at[1].away && !at[2].away && !at[3].away, at);
}
await g.finish("bucket-butt");
