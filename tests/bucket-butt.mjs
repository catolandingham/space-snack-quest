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
await g.finish("bucket-butt");
