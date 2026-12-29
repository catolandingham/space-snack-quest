/**
 * The swipe-to-clean Mop-Off (round 10, Brian 2026-11-29; src/modules/mopoff2*.js). The default everywhere since Brian
 * 2026-11-30 ("We redid the whole mopping game but you still show the old one"); ?mopoff=1 on a local page opens the old one.
 *   Rules, without a browser: a swipe cleans exactly under the path (a fat finger wide) and nothing outside it; the
 *   robots' half does nothing; mud comes off in one pass, slime needs three (rubbing counts too) and thins each pass; a
 *   tile of his half that is all clean flashes and dings once; the robots finish in about 6 s, leave the slime, and clean
 *   all four of their corners (Brian 2026-11-28 and 2026-12-08, "Robots clean corners too"); the clock ends it at 0 (ticking the last 5) or the moment his half is clean; the score adds up as
 *   written (percent, +2 a splat, +2 a second left if he finished early); the best is kept and NEW BEST! only when beaten.
 *   In the game (390 x 844 and 1100 x 800, real mouse events, the game's clock held and stepped 1/15 s): it is the
 *   default, ?mopoff=1 is the old one; the board waits for the first swipe; the clock is page
 *   text and red in the last 5; the end board names the robots' time, SCORE and BEST, with PLAY AGAIN and GO ON; PLAY
 *   AGAIN is fresh grime with the best kept (across a reload too); GO ON goes on to the buzzer lines as before; the
 *   replay (the Continue tile's) opens it straight away and returns; ↺ gives a fresh round and a chapter reset closes
 *   it, the best staying; nothing yellow is drawn.
 *   SSQ_PORT_OFFSET=8100 node tests/mopoff-v2.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const R = await import(join(root, "src", "modules", "mopoff2-rules.js"));
const { ESCAPE_LINES } = await import(join(root, "src", "modules", "escape-lines.js"));
const W = Object.fromEntries(ESCAPE_LINES.map((l) => [l.id, l.text]));
const G = R.WASH;
const g = await startGame({ port: 9972, name: "mopoff-v2" });
let mem = null;
R.washStore({ read: () => mem, write: (v) => (mem = v || null) });

// ---------- the rules ----------
{
  // a swipe cleans exactly under the path
  const S = R.newWash(1),
    p0 = [250, 300],
    p1 = [330, 340];
  const n = R.washSwipe(S, ...p0, ...p1, true);
  let inside = 0,
    badIn = 0,
    badOut = 0;
  for (let j = 0; j < G.H; j++)
    for (let i = G.line; i < G.W; i++) {
      const px = i + 0.5,
        py = j + 0.5,
        dx = p1[0] - p0[0],
        dy = p1[1] - p0[1];
      const t = Math.max(0, Math.min(1, ((px - p0[0]) * dx + (py - p0[1]) * dy) / (dx * dx + dy * dy))),
        d = Math.hypot(p0[0] + t * dx - px, p0[1] + t * dy - py),
        mud = R.washDirtAt(S, i, j) === 0;
      if (d <= G.brush - 0.01) (inside++, !mud && R.washDirtAt(S, i, j) !== 2 && R.washDirtAt(S, i, j) !== 1 && badIn++);
      if (d > G.brush + 0.01 && mud) badOut++;
    }
  g.check("a swipe cleans the mud exactly under the path, a fat finger wide (36 units across), and nothing outside it", n > 3000 && badOut === 0 && inside >= n, { n, badOut, inside });
  // (the path runs (250,300) to (330,340); its direction is (.894, .447), so the sideways step is (-.447, .894))
  const side = (d) => [Math.round(290 - 0.447 * d), Math.round(320 + 0.894 * d)];
  g.check("the edge is hard: 17 units from the path is clean, 21 is not", R.washDirtAt(S, ...side(17)) === 0 && R.washDirtAt(S, ...side(21)) > 0 && R.washDirtAt(S, ...side(-17)) === 0 && R.washDirtAt(S, ...side(-21)) > 0, [side(17), side(21)]);
  g.check("the robots' half does nothing", R.washPct(S, 0) === 0 && R.washSwipe(S, 20, 100, 150, 100, true) === 0 && R.washPct(S, 0) === 0);
  const T = R.newWash(2);
  R.washSwipe(T, 150, 400, 250, 400, true);
  g.check("a swipe that crosses the painted line cleans only his side of it", R.washDirtAt(T, 190, 400) > 0 && R.washDirtAt(T, 200, 400) === 0 && R.washDirtAt(T, 240, 400) === 0, [R.washDirtAt(T, 190, 400), R.washDirtAt(T, 200, 400)]);
}
{
  // the messes: grape soda puddles and bubble gum blobs, the same places on both sides, none of it green or yellow
  const S = R.newWash(30),
    B = R.washBuf(S),
    kinds = (h) => R.washSplats().filter((x) => x.half === h).map((x) => (x.gum ? "gum" : "soda")).join();
  let soda = 0,
    gum = 0;
  for (let u = 0; u < B.kind.length; u++) (B.kind[u] === 2 && soda++, B.kind[u] === 3 && gum++);
  g.check("the stubborn messes are 6 grape soda puddles and 2 bubble gum blobs on each side, in the same places", kinds(0) === kinds(1) && kinds(0).split(",").filter((k) => k === "gum").length === 2 && soda > 0 && gum > 0 && R.washSplats().every((x, i, a) => i < 8 || (x.y === a[i - 8].y && x.x - R.WASH.line === a[i - 8].x)), kinds(0));
  const GU = R.washSplats().find((x) => x.half === 1 && x.gum),
    gl = [];
  for (let n = 0; n < 3; n++) (R.washSwipe(S, GU.x - 40, GU.y, GU.x - 40, GU.y, true), R.washSwipe(S, GU.x - 40, GU.y, GU.x + 40, GU.y, false), R.washLift(S), gl.push(R.washDirtAt(S, GU.x, GU.y)));
  g.check("bubble gum is stubborn too: three swipes", gl.join() === "2,1,0", gl);
}
{
  // slime: three passes, thinning each time
  const S = R.newWash(3),
    sp = R.washSplats().find((s) => s.half === 1),
    layers = [];
  const pass = () => {
    // three straight swipes (rows 20 apart) that between them cover the whole splat, which is wider than the finger
    for (const dy of [-20, 0, 20]) {
      R.washSwipe(S, sp.x - 45, sp.y + dy, sp.x - 45, sp.y + dy, true);
      R.washSwipe(S, sp.x - 45, sp.y + dy, sp.x + 45, sp.y + dy, false);
      R.washLift(S);
    }
    layers.push(R.washDirtAt(S, sp.x, sp.y));
  };
  g.check("slime starts three layers thick", R.washDirtAt(S, sp.x, sp.y) === 3);
  pass();
  pass();
  const si = S.spots.findIndex((s) => s.half === 1 && s.x === sp.x && s.y === sp.y);
  const twoLeft = !S.spots[si].done;
  const ev = [];
  pass();
  ev.push(...R.washStep(S, 1 / 15));
  g.check("slime thins a layer each swipe (3, 2, 1) and is gone after the third", layers.join() === "2,1,0" && twoLeft && S.spots[si].done, layers);
  g.check("a gone slime splat pops +2", S.pops.length >= 1 && ev.includes("plus2"), ev);
  // rubbing back and forth in one stroke takes the layers too
  const U = R.newWash(4);
  R.washSwipe(U, sp.x - 20, sp.y, sp.x - 20, sp.y, true);
  for (let c = 0; c < 4; c++) {
    R.washSwipe(U, sp.x - 20, sp.y, sp.x + 20, sp.y, false);
    R.washSwipe(U, sp.x + 20, sp.y, sp.x - 20, sp.y, false);
  }
  g.check("rubbing a splat back and forth takes it off too", R.washDirtAt(U, sp.x, sp.y) === 0, R.washDirtAt(U, sp.x, sp.y));
  // one straight swipe over mud takes it, over slime takes one layer
  const V = R.newWash(5);
  const sp1 = R.washSplats().filter((x) => x.half === 1)[1];
  R.washSwipe(V, 200, sp1.y, 380, sp1.y, true);
  g.check("one straight swipe takes mud off but only one layer of a sticky spot", R.washDirtAt(V, 250, sp1.y) === 0 && R.washDirtAt(V, sp1.x, sp1.y) === 2, [R.washDirtAt(V, 250, sp1.y), R.washDirtAt(V, sp1.x, sp1.y)]);
}
{
  // a tile that is all clean flashes and dings once
  const S = R.newWash(6),
    dings = [];
  const run = () => dings.push(...R.washStep(S, 1 / 15).filter((e) => e === "ding"));
  for (let pass = 0; pass < 3; pass++)
    for (let y = 12; y < 250; y += 30) {
      R.washSwipe(S, 198, y, 198, y, true);
      for (let x = 198; x <= 290; x += 12) R.washSwipe(S, x, y, x + 12, y, false);
      R.washLift(S);
    }
  run();
  const t6 = S.tiles[6];
  g.check("a tile of his side that is all clean flashes white once, with one ding", t6.done && t6.flash >= 0 && dings.length === 1, { t6, dings });
  for (let i = 0; i < 20; i++) R.washStep(S, 1 / 15);
  g.check("the flash is over after half a second and does not ring again", S.tiles[6].flash === -1 && S.tiles[6].done);
  const T = R.newWash(7);
  g.check("tiles of the robots' side never ding for him", T.tiles.slice(0, 6).every((t) => !t.done));
}
{
  // the robots: about 6 seconds, then the slime stays; they clean their corners, the outer two too (Brian, 2026-12-08)
  const S = R.newWash(8);
  R.washSwipe(S, 300, 300, 301, 300, true);
  let done = null;
  const evs = [];
  for (let i = 0; i < 15 * 12 && S.phase === "play"; i++) {
    evs.push(...R.washStep(S, 1 / 15));
    S.robotsDoneAt != null && done == null && (done = S.t);
  }
  const B = R.washBuf(S);
  const slimeLeft = S.spots.filter((s) => s.half === 0 && s.left > 0).length,
    // (each corner's dust under a lane: the outer corners at the left lane, the ones by the line at the right lane)
    outer = [[G.robotLanes[0], 14], [G.robotLanes[0], G.H - 14]].map(([x, y]) => R.washDirtAt(S, x, y)),
    inner = [[G.robotLanes[2], 14], [G.robotLanes[2], G.H - 14]].map(([x, y]) => R.washDirtAt(S, x, y)),
    // and a fresh field's corners (the same spots) have the two layers of dust, so a 0 above is the robots' work
    before = [[G.robotLanes[0], 14], [G.robotLanes[0], G.H - 14], [G.robotLanes[2], 14], [G.robotLanes[2], G.H - 14]].map(([x, y]) => R.washDirtAt(R.newWash(9), x, y));
  g.check("the robots finish in about 6 seconds", done > 5.5 && done < 6.5 && evs.includes("robots-done"), done);
  g.check("their one pass leaves every slime splat on their side (thinner, 8 of them), and mud in the lanes' gaps", slimeLeft === 8 && R.washDirtAt(S, G.robotLanes[0] + 40, 330) === 1 && R.washPct(S, 0) < 75, { slimeLeft, pct: R.washPct(S, 0) });
  g.check("the robots clean all four of their corners: the two outer ones as well as the two by the line (no corner skipped)", before.every((d) => d === G.dustPasses) && outer.every((d) => d === 0) && inner.every((d) => d === 0), { before, outer, inner });
  g.check("the robots never touch his half", R.washPct(S, 1) <= 1 && B.half[1] > 0);
}
{
  // the clock: ends at 0 (ticking the last 5), or the moment his half is clean
  const S = R.newWash(9);
  R.washSwipe(S, 300, 300, 301, 300, true);
  const evs = [];
  for (let i = 0; i < 15 * 32 && S.phase === "play"; i++) evs.push(...R.washStep(S, 1 / 15));
  g.check("the clock ends it at 30 seconds, ticking each of the last 5, with the buzzer", S.phase === "over" && Math.abs(S.result.at - 30) < 0.1 && evs.filter((e) => e === "tick").length === 5 && evs.includes("buzzer"), { at: S.result && S.result.at, ticks: evs.filter((e) => e === "tick").length });
  g.check("the clock does not run before the first swipe", (() => { const T = R.newWash(10); for (let i = 0; i < 30; i++) R.washStep(T, 1 / 15); return T.t === 0 && T.phase === "ready" && T.robots.every((r) => r.y === G.robotStart); })());
  const mudOnly = R.newWash(11);
  R.washSwipe(mudOnly, 300, 300, 301, 300, true);
  // clean all of it by really swiping: three serpentines
  const full = R.newWash(12);
  let fev = [];
  for (let pass = 0; pass < 3 && full.phase !== "over"; pass++) {
    for (let y = 10; y < G.H + 30 && full.phase !== "over"; y += 30) {
      R.washSwipe(full, 198, y, 198, y, true);
      for (let x = 198; x < G.W + 20; x += 20) R.washSwipe(full, x, y, x + 20, y, false);
      R.washLift(full);
      fev.push(...R.washStep(full, 1 / 15));
    }
  }
  g.check("all of his half clean ends it at once, early, with the buzzer", full.phase === "over" && full.result.mops === 100 && full.result.finished && full.result.at < 25 && fev.includes("buzzer"), full.result);
  // the score adds up: percent, +2 a splat, +2 a second left if he finished early
  const left = Math.floor(G.time - full.result.at);
  g.check("the score is the percent plus 2 for each splat plus 2 for each second left", full.result.score === 100 + 2 * full.result.spots + 2 * left && full.result.spots === 8, { score: full.result.score, left });
  const part = R.newWash(13);
  R.washSwipe(part, 198, 100, 380, 100, true);
  R.washSwipe(part, 380, 100, 380, 100, false);
  for (let i = 0; i < 15 * 32 && part.phase === "play"; i++) R.washStep(part, 1 / 15);
  g.check("out of time the score is the percent plus 2 for each splat only", part.result.score === part.result.mops + 2 * part.result.spots && !part.result.finished, part.result);
  g.check("every overview line is approved, as Brian worded it", [["wash-how", "SWIPE TO CLEAN"], ["wash-dirt", "DIRT: 1 SWIPE"], ["wash-sticky", "GRAPE SODA, GUM: 3 SWIPES, BONUS"], ["wash-early", "FINISH EARLY: BONUS"], ["wash-start", "START \u00b7 Mop-Off"]].every(([id, t]) => ESCAPE_LINES.find((l) => l.id === id).status === "approved" && W[id] === t) && !ESCAPE_LINES.some((l) => ["wash-soda", "wash-gum", "wash-win", "wash-extra"].includes(l.id)));
  g.check("every end-board line is approved as Brian worded it (the out-of-time line is MOPS: {n}% CLEAN.)", W["robot-time-w"] === "ROBOTS: 6 SECONDS." && ESCAPE_LINES.find((l) => l.id === "robot-time-w").status === "approved" && W["mops-clean"] === "MOPS: {n}% CLEAN." && ["robot-time-w", "mops-time", "mops-clean", "wash-score", "wash-best", "wash-new-best", "wash-beat", "wash-robots-won", "wash-again", "wash-go-on", "wash-plus2", "robot-done"].every((id) => ESCAPE_LINES.find((l) => l.id === id).status === "approved") && W["wash-again"] === "PLAY AGAIN · Mop-Off" && W["wash-go-on"] === "GO ON" && W["wash-beat"] === "You beat the robots!" && W["wash-robots-won"] === "The robots won this time.");
}
{
  // real pace: the clock steps 1/60 s, the finger moves at a fixed speed, 0.15 s between lifting and the next swipe.
  // The route: a serpentine over his half, a scrub on each of his six sticky spots, the four corners, and one more sweep.
  const route = [];
  {
    const pts = [],
      row = 2 * G.brush - 4;
    for (let r = 0; r < Math.ceil(G.H / row); r++) {
      const y = Math.min(G.H - 4, G.brush - 2 + r * row);
      pts.push(r % 2 ? [G.W - 4, y] : [G.line + 4, y], r % 2 ? [G.line + 4, y] : [G.W - 4, y]);
    }
    route.push(pts);
    for (const sp of R.washSplats().filter((x) => x.half === 1)) {
      const w = [[sp.x - 32, sp.y]];
      for (let c = 0; c < Math.ceil((2 * G.rub) / 64) + 1; c++) w.push([sp.x + 32, sp.y + 14], [sp.x - 32, sp.y - 14]);
      route.push(w);
    }
    for (const [x, y] of [[G.line + 4, 6], [G.W - 4, 6], [G.line + 4, G.H - 6], [G.W - 4, G.H - 6]]) {
      const dx = x < 300 ? 1 : -1,
        dy = y < 300 ? 1 : -1;
      for (let rep = 0; rep < G.dustPasses; rep++) {
        const q = [];
        for (let yy = 0; yy <= 60; yy += row) q.push([x, y + dy * yy], [x + dx * 70, y + dy * yy]);
        route.push(q);
      }
    }
    route.push(pts);
  }
  const play = (speed) => {
    const S = R.newWash(1),
      dt = 1 / 60,
      per = speed * dt,
      step = () => R.washStep(S, dt);
    R.washSwipe(S, 300, 300, 300, 300, true);
    for (const stroke of route) {
      if (S.phase === "over") break;
      let cur = stroke[0];
      R.washSwipe(S, cur[0], cur[1], cur[0], cur[1], true);
      step();
      for (let i = 1; i < stroke.length && S.phase !== "over"; i++) {
        const to = stroke[i];
        let d = Math.hypot(to[0] - cur[0], to[1] - cur[1]);
        while (d > 1e-6 && S.phase !== "over") {
          const m = Math.min(per, d),
            nx = cur[0] + ((to[0] - cur[0]) * m) / d,
            ny = cur[1] + ((to[1] - cur[1]) * m) / d;
          R.washSwipe(S, cur[0], cur[1], nx, ny, false);
          cur = [nx, ny];
          d -= m;
          step();
        }
      }
      R.washLift(S);
      for (let i = 0; i < 9 && S.phase !== "over"; i++) step();
    }
    return S.result;
  };
  const k = Math.min(390 / G.W, (844 - 124 - 112) / G.H),
    rows = [900, 600, 400].map((v) => ({ v, px: Math.round(v * k), r: play(v) }));
  console.log("real pace to 100% (units/s, screen px/s at 390x844, seconds):", rows.map((x) => `${x.v} u/s = ${x.px} px/s: ${x.r.finished ? x.r.at.toFixed(1) + " s" : "not 100% (" + x.r.mops + "% vs the robots' " + x.r.robots + "%)"}`).join("; "));
  g.check("at 900 units/s (a quick adult) he reaches 100% at about 18 to 21 s", rows[0].r.finished && rows[0].r.at >= 18 && rows[0].r.at <= 21, rows[0].r);
  g.check("at 600 units/s (a 10-year-old) he reaches 100% at about 25 to 27 s, before the buzzer", rows[1].r.finished && rows[1].r.at >= 25 && rows[1].r.at <= 27, rows[1].r);
  g.check("at 400 units/s (slow) he does not finish, but still ends cleaner than the robots", !rows[2].r.finished && rows[2].r.mops > rows[2].r.robots, rows[2].r);
}
{
  // the best: kept; NEW BEST! only when beaten
  mem = null;
  const play = (rows) => {
    const S = R.newWash(20);
    R.washSwipe(S, 198, 100, 198, 100, true);
    for (let r = 0; r < rows; r++) {
      const y = 40 + r * 55;
      R.washSwipe(S, 198, y, 198, y, true);
      for (let x = 198; x < 380; x += 20) R.washSwipe(S, x, y, x + 20, y, false);
      R.washLift(S);
    }
    for (let i = 0; i < 15 * 32 && S.phase === "play"; i++) R.washStep(S, 1 / 15);
    return S.result;
  };
  const a = play(4),
    b = play(2),
    c = play(8);
  g.check("the first score sets the best without NEW BEST!", a.best === a.score && !a.newBest && R.washBestRead().score === c.best && c.best === c.score, { a, b, c });
  g.check("a worse score keeps the best and says no NEW BEST!", b.score < a.score && b.best === a.score && !b.newBest, { a: a.score, b: b.score, best: b.best });
  g.check("a better score is NEW BEST!", c.score > a.score && c.newBest && c.best === c.score, { a: a.score, c: c.score });
  g.check("his best percent is the best percent of his half ever cleaned (the scoreboard row reads it)", R.washBestPercent() === Math.max(a.mops, b.mops, c.mops), R.washBestPercent());
  R.washClearBest();
  g.check("Start over can forget the best", R.washBestPercent() === 0 && R.washBestRead().score === 0);
}
{
  // no yellow anywhere in the new files
  const src = ["mopoff2-rules.js", "mopoff2-art.js", "mopoff2.js"].map((f) => readFileSync(join(root, "src", "modules", f), "utf8")).join("\n");
  g.check("no yellow in the new files (no gold hex, no GOLD, no 'yellow' colour)", !/#ffcf33|#ff[cd][0-9a-f]{3}\b|GOLD|rgba?\(255,\s*2\d\d,\s*[0-9]{1,2}\b|\byellow\b/i.test(src.replace(/Nothing here is yellow\./, "")), src.match(/#ff[cd][0-9a-f]{3}\b|GOLD|yellow/i));
}

// ---------- in the game ----------
const FREEZE = () => {
  const q = [];
  let ts = performance.now();
  window.requestAnimationFrame = (cb) => (q.push(cb), q.length);
  performance.now = () => ts;
  window.__step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      ts += 1000 / 15;
      q.splice(0).forEach((cb) => cb(ts));
    }
  };
};
for (const [name, vp, q] of [
  ["390x844", { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, "?ch=1"],
  ["1100x800", { width: 1100, height: 800 }, "?ch=1"],
]) {
  const { page, ctx, errors } = await g.open(q, vp);
  await page.evaluate(() => window.__ss.lockedReady);
  const begin = () =>
    page.evaluate(() => {
      const ss = window.__ss,
        n = ss.op,
        B = window.SSQ.beat("ch1-escape");
      ((n.q = []), (n.cur = null), (n.ch1Day2 = true), B.jump("mopoff"));
      ss.tick(1 / 30);
    });
  await begin();
  await page.evaluate(FREEZE);
  const step = (n = 1) => page.evaluate((n) => window.__step(n), n);
  await step(2);
  const S = () => page.evaluate(() => {
    const s = window.SSQ.beat("ch1-escape").debug().state;
    return s && s.game ? { phase: s.game.phase, t: +s.game.t.toFixed(2), res: s.game.result, id: s.game.id, step: s.step, overAt: s.game.overAt } : { step: s && s.step };
  });
  const lay = () => page.evaluate(() => window.__mopoff2Drew.layout);
  const L = await lay();
  const scr = (x, y) => [L.x + x * L.k, L.y + y * L.k];
  const swipe = async (pts, per = 1) => {
    await page.mouse.move(...scr(...pts[0]));
    await page.mouse.down();
    for (const p of pts.slice(1)) (await page.mouse.move(...scr(...p)), await step(per));
    await page.mouse.up();
  };
  const dom = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? { text: e.textContent, color: getComputedStyle(e).color, display: getComputedStyle(e).display, r: e.getBoundingClientRect().toJSON() } : null; }, sel);
  const yellowIn = () =>
    page.evaluate(() => {
      const cv = document.querySelector('canvas[aria-label="Mop-Off"]'),
        c = cv.getContext("2d"),
        d = c.getImageData(0, 0, cv.width, cv.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), v = mx, s = mx ? (mx - mn) / mx : 0;
        let h = 0;
        if (mx !== mn) h = mx === r ? ((gg - b) / (mx - mn)) * 60 : mx === gg ? (2 + (b - r) / (mx - mn)) * 60 : (4 + (r - gg) / (mx - mn)) * 60;
        h < 0 && (h += 360);
        h >= 38 && h <= 68 && s > 0.5 && v > 0.62 && n++;
      }
      return n;
    });
  // the whole page as the player sees it (the canvas and the page's own text and buttons): a screenshot, scanned the same way
  const yellowShot = async () => {
    const b64 = await page.screenshot({ encoding: "base64", type: "png" });
    return page.evaluate(async (b64) => {
      const img = await new Promise((ok, no) => Object.assign(new Image(), { onload() { ok(this); }, onerror: no, src: "data:image/png;base64," + b64 }));
      const cv = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height }),
        c = cv.getContext("2d");
      c.drawImage(img, 0, 0);
      const d = c.getImageData(0, 0, cv.width, cv.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, gg = d[i + 1] / 255, bb = d[i + 2] / 255, mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb), s = mx ? (mx - mn) / mx : 0;
        let h = 0;
        if (mx !== mn) h = mx === r ? ((gg - bb) / (mx - mn)) * 60 : mx === gg ? (2 + (bb - r) / (mx - mn)) * 60 : (4 + (r - gg) / (mx - mn)) * 60;
        h < 0 && (h += 360);
        h >= 38 && h <= 68 && s > 0.5 && mx > 0.62 && n++;
      }
      return n;
    }, b64);
  };
  const yellow = [];
  // the rules overview shows first: the three messes by name, how to clean, how to win, a start button; nothing runs under it
  const iv0 = await dom("#mopoff2-intro"),
    c0 = await dom("#mopoff2-clock");
  await step(30);
  const wantWords = ["wash-how", "wash-dirt", "wash-sticky", "wash-early", "wash-start"].map((id) => W[id]);
  await swipe([[230, 100], [330, 100], [330, 160]]);
  const sIntro = await S();
  g.check(`${name}: the rules overview shows before the timer: ${wantWords.join(" / ")}`, iv0 && iv0.display === "block" && wantWords.every((x) => iv0.text.includes(x)) && c0.text === "30" && sIntro.phase === "intro", { iv0: iv0 && iv0.text, phase: sIntro.phase });
  g.check(`${name}: the timer does not run, and a swipe does nothing, while the overview shows`, sIntro.t === 0 && (await dom("#mopoff2-clock")).text === "30");
  // the crew sits below the board, fully outside it, with a gap, drawn (the game's own drawing)
  const crew = await page.evaluate(() => {
    const o = window.__mopoff2Drew,
      cv = document.querySelector('canvas[aria-label="Mop-Off"]'),
      c = cv.getContext("2d"),
      dpr = cv.width / cv.clientWidth,
      inkAt = (x, y, w, h) => {
        const d = c.getImageData(Math.round((x - w / 2) * dpr), Math.round((y - h) * dpr), Math.round(w * dpr), Math.round(h * dpr)).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) !(Math.abs(d[i] - 29) < 6 && Math.abs(d[i + 1] - 39) < 6 && Math.abs(d[i + 2] - 64) < 6) && n++;
        return n;
      };
    // the gap between the board and the crew is empty (no tether, even while it is played)
    const gy0 = Math.ceil(o.layout.bottom + 4),
      gh = Math.floor(o.crew.top - 2 - gy0),
      gd = gh > 0 ? c.getImageData(0, Math.round(gy0 * dpr), cv.width, Math.round(gh * dpr)).data : [];
    let gapInk = 0;
    for (let i = 0; i < gd.length; i += 4) !(Math.abs(gd[i] - 29) < 6 && Math.abs(gd[i + 1] - 39) < 6 && Math.abs(gd[i + 2] - 64) < 6) && gapInk++;
    return { gapInk, gh, boardBottom: o.layout.bottom, top: o.crew.top, feet: o.crew.feet, mops: inkAt(o.crew.mops.x, o.crew.feet, 60, 56), robots: o.crew.robots.map((r) => inkAt(r.x, o.crew.feet, 40, 50)), h: window.innerHeight };
  });
  g.check(`${name}: Mops and the three robots are drawn below the board, fully outside it, with a gap of 8 or more`, crew.top - crew.boardBottom >= 8 && crew.gh > 0 && crew.gapInk === 0 && crew.feet > crew.top && crew.feet <= crew.h && crew.mops > 300 && crew.robots.length === 3 && crew.robots.every((n) => n > 200), crew);
  yellow.push(await yellowShot()); // (the overview card as seen)
  await page.click("#mopoff2-start");
  await step(2);
  const d0 = await page.evaluate(() => window.__mopoff2Drew);
  g.check(`${name}: one tap on START closes the overview; the board waits (30)`, (await dom("#mopoff2-intro")).display === "none" && d0.hint === undefined && (await dom("#mopoff2-clock")).text === "30" && (await S()).phase === "ready" && (await S()).t === 0, d0);
  yellow.push(await yellowIn(), await yellowShot());
  // (the check itself works: a gold square drawn on top is found, and the next frame draws over it)
  await page.evaluate(() => { const c = document.querySelector('canvas[aria-label="Mop-Off"]').getContext("2d"); c.fillStyle = "#ffcf33"; c.fillRect(0, 300, 40, 40); });
  g.check(`${name}: the yellow check finds a gold square`, (await yellowIn()) > 100);
  await step(1);
  // two fingers: only the first is followed; a second one down, moving and lifting changes nothing
  {
    const L0 = await lay(),
      at = (x, y) => ({ clientX: L0.x + x * L0.k, clientY: L0.y + y * L0.k });
    const fire = (type, id, x, y) =>
      page.evaluate(([type, id, pt]) => document.querySelector('canvas[aria-label="Mop-Off"]').dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: "touch", isPrimary: id === 1, bubbles: true, cancelable: true, ...pt })), [type, id, at(x, y)]);
    await fire("pointerdown", 1, 230, 100);
    await fire("pointermove", 1, 300, 100);
    await fire("pointerdown", 2, 330, 600);
    await fire("pointermove", 2, 340, 610);
    await fire("pointerup", 2, 340, 610);
    await fire("pointermove", 1, 300, 140);
    await fire("pointerup", 1, 300, 140);
    const tr = await page.evaluate(() => window.SSQ.beat("ch1-escape").debug().state.game.travel);
    g.check(`${name}: a second finger is ignored (the brush never jumps; the first finger's swipe goes on after it lifts)`, Math.abs(tr - (G.rub + 70 + 40)) < 1.5, { tr, want: G.rub + 110 });
    await page.evaluate(() => window.SSQ.beat("ch1-escape").jump("mopoff"));
    await page.evaluate(() => window.__ss.tick(1 / 30));
    await step(3);
    await page.click("#mopoff2-start");
    await step(2);
  }
  // a swipe on the robots' half does nothing and does not start it
  await swipe([[40, 200], [150, 200], [150, 260]]);
  g.check(`${name}: swiping on the robots' half does nothing (the clock stays)`, (await S()).phase === "ready");
  // the first swipe on his half: it starts, the clean path appears at once
  await swipe([[230, 100], [330, 100], [330, 160], [230, 160]]);
  const s1 = await S();
  const px = (x, y) => page.evaluate(([x, y]) => window.SSQ.beat("ch1-escape").debug().state && 0, [x, y]);
  void px;
  await step(60);
  const mid = await page.evaluate(() => {
    const o = window.__mopoff2Drew, cv = document.querySelector('canvas[aria-label="Mop-Off"]'), c = cv.getContext("2d"), dpr = cv.width / cv.clientWidth;
    const y0 = Math.ceil(o.layout.bottom + 4), h = Math.floor(o.crew.top - 2 - y0), d = c.getImageData(0, Math.round(y0 * dpr), cv.width, Math.round(h * dpr)).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) !(Math.abs(d[i] - 29) < 6 && Math.abs(d[i + 1] - 39) < 6 && Math.abs(d[i + 2] - 64) < 6) && n++;
    return { n, brush: !!o.brush };
  });
  g.check(`${name}: while it is played nothing joins the crew to the board (the gap stays empty)`, mid.n === 0, mid);
  g.check(`${name}: his first swipe starts the clock`, s1.phase === "play" && s1.t > 0, s1);
  await step(30);
  yellow.push(await yellowIn(), await yellowShot());
  const clock = await dom("#mopoff2-clock");
  g.check(`${name}: the clock is page text, big, counting down`, clock && +clock.text < 30 && clock.r.height >= 50 && clock.display !== "none", clock);
  // run to the last 5 seconds: red
  await page.evaluate(() => { const D = window.__ss.SFX, f = D.bzzt; window.__sfx = []; D.bzzt = (...a) => (window.__sfx.push("bzzt"), f && f.apply(D, a)); });
  await step(15 * 20);
  const late = await dom("#mopoff2-clock"),
    sl = await S();
  g.check(`${name}: the clock is red in the last 5 seconds`, sl.t >= 24 && sl.t < 30 && +late.text <= 6 && /255,\s*74,\s*61/.test(late.color), { late, t: sl.t });
  yellow.push(await yellowIn(), await yellowShot());
  // one frame at a time until the clock runs out, then one paint: the score card is already up
  let frames = 0;
  while (frames++ < 200 && (await S()).phase !== "over") await step(1);
  await step(1);
  const over = await S();
  const board = await dom("#mopoff2-board");
  const clock0 = await dom("#mopoff2-clock");
  g.check(`${name}: the end buzzer is the game's own low bzzt`, (await page.evaluate(() => window.__sfx)).includes("bzzt"), await page.evaluate(() => window.__sfx));
  g.check(`${name}: the score card is up the moment the clock shows 0`, over.phase === "over" && clock0 && clock0.text === "0" && board && board.display === "block" && over.overAt < 0.3, { overAt: over.overAt, clock: clock0 && clock0.text, display: board && board.display });
  const res = over.res;
  const loseAt = board ? board.text.indexOf(W["wash-robots-won"]) : -1,
    scoreAt = board ? board.text.indexOf(`${W["wash-score"]} ${res.score}`) : -1;
  g.check(`${name}: at 0 the end board names ROBOTS: 6 SECONDS., MOPS: <n>% CLEAN., SCORE and BEST, and not THE BOSSES ONLY COUNT FAST.`, over.phase === "over" && board && board.display === "block" && board.text.includes(W["robot-time-w"]) && board.text.includes(W["mops-clean"].replace("{n}", String(res.mops))) && !board.text.includes(W["robot-hq"]) && board.text.includes(`${W["wash-score"]} ${res.score}`) && board.text.includes(`${W["wash-best"]} ${res.best}`) && !board.text.includes(W["wash-new-best"]), { text: board && board.text, res });
  g.check(`${name}: under the score, a loss says The robots won this time.`, !res.win && scoreAt >= 0 && loseAt > scoreAt && !board.text.includes(W["wash-beat"]) && !board.text.includes(W["robot-hq"]), { scoreAt, loseAt, text: board && board.text });
  g.check(`${name}: PLAY AGAIN · Mop-Off and GO ON are two buttons`, (await dom("#mopoff2-again")).text === W["wash-again"] && (await dom("#mopoff2-goon")).text === "GO ON");
  const ends = await page.evaluate(() => ["#mopoff2-goon", "#mopoff2-again"].map((q) => { const e = document.querySelector(q), r = e.getBoundingClientRect(); return { x: r.x, bg: getComputedStyle(e).backgroundColor }; }));
  g.check(`${name}: GO ON is the green button and comes first, PLAY AGAIN is white (the one rule for every end card)`, ends[0].bg === "rgb(43, 196, 138)" && ends[1].bg === "rgb(255, 255, 255)" && ends[0].x < ends[1].x, ends);
  yellow.push(await yellowIn(), await yellowShot());
  // the best is on the device
  const best1 = await page.evaluate(() => window.SSQ.beat("ch1-escape").mopoff2().bestPercent());
  g.check(`${name}: his best percent is kept for the scoreboard row`, best1 === res.mops && best1 > 0, best1);
  // PLAY AGAIN: fresh grime, the clock back to 30, the robots again, the best kept
  await page.click("#mopoff2-again");
  await step(2);
  const s2 = await S();
  g.check(`${name}: PLAY AGAIN is a fresh round (30 s, grime back, robots at the start) with the same state, the best kept`, s2.phase === "ready" && s2.t === 0 && s2.id !== sl.id && (await dom("#mopoff2-clock")).text === "30" && (await dom("#mopoff2-board")).display === "none" && (await page.evaluate(() => window.SSQ.beat("ch1-escape").mopoff2().bestPercent())) === best1, s2);
  // a better round: NEW BEST!
  const L2 = await lay();
  const s2c = (x, y) => [L2.x + x * L2.k, L2.y + y * L2.k];
  await page.mouse.move(...s2c(205, 10));
  await page.mouse.down();
  for (let pass = 0; pass < 3; pass++)
    for (let y = 10; y < 740; y += 30) {
      await page.mouse.move(...s2c(pass % 2 ? 385 : 205, y));
      await step(1);
      await page.mouse.move(...s2c(pass % 2 ? 205 : 385, y));
      await step(1);
      if ((await S()).phase === "over") break;
    }
  await page.mouse.up();
  await step(25);
  const s3 = await S(),
    board2 = await dom("#mopoff2-board");
  const winAt = board2 ? board2.text.indexOf(W["wash-beat"]) : -1,
    scoreAt2 = board2 ? board2.text.indexOf(`${W["wash-score"]} ${s3.res.score}`) : -1;
  g.check(`${name}: finishing the whole half ends it at once; MOPS: <n> SECONDS., and NEW BEST! when it beats the last`, s3.phase === "over" && s3.res.finished && s3.res.newBest && s3.res.win && board2.text.includes(W["wash-new-best"]) && board2.text.includes(W["mops-time"].replace("{n}", String(s3.res.secs))) && !board2.text.includes("CLEAN.") && scoreAt2 >= 0 && winAt > scoreAt2 && !board2.text.includes(W["wash-robots-won"]) && !board2.text.includes(W["robot-hq"]), { res: s3.res, text: board2 && board2.text });
  yellow.push(await yellowIn(), await yellowShot());
  // the best survives a page reload
  const keep = await page.evaluate(() => window.SSQ.beat("ch1-escape").mopoff2().bestPercent());
  await page.reload();
  await page.waitForFunction(() => window.__ss && window.__ss.lockedReady);
  await page.evaluate(() => window.__ss.lockedReady);
  const after = await page.evaluate(() => window.SSQ.beat("ch1-escape").mopoff2().bestPercent());
  g.check(`${name}: the best is still there after a reload`, keep === 100 && after === 100, { keep, after });
  await begin();
  await page.evaluate(FREEZE);
  await step(2);
  // ↺ gives a fresh round and keeps the best; a chapter reset closes it
  await swipe([[230, 100], [330, 100]]);
  await page.evaluate(() => (window.SSQ.beat("ch1-escape").jump("mopoff"), window.__ss.tick(1 / 30)));
  await step(3);
  const s4 = await S();
  g.check(`${name}: ↺ gives a fresh round that waits for the first swipe, the best kept`, s4.phase === "intro" && s4.t === 0 && (await page.evaluate(() => window.SSQ.beat("ch1-escape").mopoff2().bestPercent())) === 100);
  await page.evaluate(() => window.SSQ.engine().resetChapter());
  await step(3);
  g.check(`${name}: a chapter reset closes it, the best kept`, !(await page.$('canvas[aria-label="Mop-Off"]')) && !(await page.$("#mopoff2-clock")) && (await page.evaluate(() => window.SSQ.beat("ch1-escape").mopoff2().bestPercent())) === 100);
  g.check(`${name}: nothing yellow is drawn (ready, playing, red clock, end board, finished)`, yellow.every((n) => n === 0), yellow);
  g.check(`${name}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}

// GO ON: the story goes on to the buzzer lines exactly as before, and the room's floor shows his side
{
  const { page, ctx, errors } = await g.open("?ch=1", { width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(({ W }) => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-escape"),
      S = () => n.ch1Escape,
      say = () => (n.cur && n.cur.k === "bub" ? n.cur.b.text : (n.cur && n.cur.text) || "");
    const out = {};
    ((n.q = []), (n.cur = null), (n.ch1Day2 = true), B.jump("mop"));
    S().floor.calm = S().floor.calm.map(() => 1);
    for (let i = 0; i < 300 && say() !== W["robot-sides"]; i++) ss.tick(1 / 30);
    for (let i = 0; i < 200 && S().step !== "mopoff"; i++) (ss.tick(1 / 30), n.cur && ((n.bt = 1), ss.opTap()));
    ss.tick(1 / 30);
    out.open = !!document.querySelector('canvas[aria-label="Mop-Off"]') && !!document.querySelector("#mopoff2-clock") && !!S().game.wash;
    // (the story under it: Mops's goal is the Mop-Off, the clock waits)
    out.waits = S().game.phase === "intro" && S().game.t === 0;
    return out;
  }, { W });
  g.check("in the story, after ROBOT SIDE. GOAT SIDE. the new Mop-Off opens and waits for a swipe", r.open && r.waits, r);
  await page.evaluate(FREEZE);
  await page.click("#mopoff2-start");
  await page.evaluate(() => window.__step(2));
  const L = await page.evaluate(() => window.__mopoff2Drew.layout);
  const scr = (x, y) => [L.x + x * L.k, L.y + y * L.k];
  await page.mouse.move(...scr(205, 10));
  await page.mouse.down();
  for (let pass = 0; pass < 3; pass++)
    for (let y = 10; y < 740; y += 30) {
      await page.mouse.move(...scr(pass % 2 ? 385 : 205, y));
      await page.evaluate(() => window.__step());
      await page.mouse.move(...scr(pass % 2 ? 205 : 385, y));
      await page.evaluate(() => window.__step());
    }
  await page.mouse.up();
  await page.evaluate(() => window.__step(40));
  const r2 = await page.evaluate(() => ({ phase: window.SSQ.beat("ch1-escape").debug().state.game.phase, board: document.querySelector("#mopoff2-board").style.display }));
  await page.click("#mopoff2-goon");
  const r3 = await page.evaluate(({ W }) => {
    const ss = window.__ss,
      n = ss.op,
      S = () => n.ch1Escape,
      say = () => (n.cur && n.cur.k === "bub" ? n.cur.b.text : (n.cur && n.cur.text) || "");
    const out = { closed: !document.querySelector('canvas[aria-label="Mop-Off"]') && !document.querySelector("#mopoff2-board"), step: S().step };
    const said = [];
    for (let i = 0; i < 900 && S().step === "buzzer"; i++) (ss.tick(1 / 30), say() && said[said.length - 1] !== say() && said.push(say()), i % 10 === 0 && n.cur && ((n.bt = 1), ss.opTap()));
    out.said = said.slice(0, 2);
    out.roomClean = Object.values(S().floor.dirt).every((d) => d === 0);
    out.next = S().step;
    return out;
  }, { W });
  g.check("GO ON closes it and the story goes on to the buzzer: ROBOTS: 6 SECONDS., then THE BOSSES ONLY COUNT FAST. (his side was all clean)", r2.phase === "over" && r3.closed && r3.said[0] === W["robot-time-w"] && r3.said[1] === W["robot-hq"] && r3.next !== "buzzer", { r2, r3 });
  g.check("the room's floor shows his side clean after a clean round", r3.roomClean, r3);
  // the Continue tile's replay: opens it straight away, outside the story, and returns on GO ON
  const rp = await page.evaluate(() => {
    window.__exited = 0;
    const h = window.SSQ.beat("ch1-escape").mopoff2().replay({ onExit: () => (window.__exited = 1) });
    return { open: !!document.querySelector('canvas[aria-label="Mop-Off"]'), clock: document.querySelector("#mopoff2-clock").textContent, own: !!h };
  });
  g.check("the replay (the Continue tile's) opens it straight away with a fresh 30 seconds", rp.open && rp.clock === "30", rp);
  await page.evaluate(() => document.querySelector("#mopoff2-goon").click());
  const ex = await page.evaluate(() => ({ exited: window.__exited, open: !!document.querySelector('canvas[aria-label="Mop-Off"]') }));
  g.check("GO ON does nothing until the round is over, so a tap cannot skip it", ex.exited === 0 && ex.open, ex);
  await page.click("#mopoff2-start");
  await page.evaluate(() => window.__step(2));
  const L2 = await page.evaluate(() => window.__mopoff2Drew.layout);
  const sc2 = (x, y) => [L2.x + x * L2.k, L2.y + y * L2.k];
  await page.mouse.move(...sc2(205, 10));
  await page.mouse.down();
  for (let pass = 0; pass < 3; pass++)
    for (let y = 10; y < 740; y += 30) {
      await page.mouse.move(...sc2(pass % 2 ? 385 : 205, y));
      await page.evaluate(() => window.__step());
      await page.mouse.move(...sc2(pass % 2 ? 205 : 385, y));
      await page.evaluate(() => window.__step());
    }
  await page.mouse.up();
  await page.evaluate(() => window.__step(40));
  await page.click("#mopoff2-goon");
  const ex2 = await page.evaluate(() => ({ exited: window.__exited, open: !!document.querySelector('canvas[aria-label="Mop-Off"]'), hud: !!document.querySelector("#mopoff2-clock") }));
  g.check("in the replay the round runs on its own clock, and GO ON returns to where it was opened from", ex2.exited === 1 && !ex2.open && !ex2.hud, ex2);
  g.check("no page errors in the story run", errors.length === 0, errors);
  await ctx.close();
}
// Continue's "Start over" forgets the saved best (and only that: a replay and ↺ keep it)
{
  const { page, ctx } = await g.open("", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const click = async (gx, gy) => {
    const pt = await page.evaluate(({ gx, gy }) => { const r = document.querySelector("canvas").getBoundingClientRect(); return { x: r.left + (gx / 960) * r.width, y: r.top + (gy / 640) * r.height }; }, { gx, gy });
    await page.mouse.click(pt.x, pt.y);
  };
  await frame();
  await click(142.5, 541);
  await frame();
  await page.evaluate(() => {
    window.SSQ.ch1Continue.begin("lunch");
    window.__ss.tick(0.05);
    localStorage.setItem(window.SSQ.engine().ssqKey("mopoff-best"), JSON.stringify({ score: 77, pct: 66 }));
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__ss && window.SSQ && window.SSQ.engine(), { timeout: 15000 });
  await frame();
  const before = await page.evaluate(() => window.SSQ.beat("ch1-escape").mopoff2().bestPercent());
  await click(142.5, 541);
  await frame();
  // the Continue screen is page text (PR #118): Start over, then its "yes" (it asks first)
  await page.waitForSelector("#ss-continue-over", { timeout: 5000 });
  await page.evaluate(() => document.getElementById("ss-continue-over").click());
  await page.waitForSelector("#ss-continue-over-yes", { timeout: 5000 });
  await page.evaluate(() => document.getElementById("ss-continue-over-yes").click());
  await frame();
  const after = await page.evaluate(() => ({ pct: window.SSQ.beat("ch1-escape").mopoff2().bestPercent(), raw: localStorage.getItem(window.SSQ.engine().ssqKey("mopoff-best")) }));
  g.check("Start over on the Continue screen forgets the saved Mop-Off best", before === 66 && after.pct === 0 && !after.raw, { before, after });
  await ctx.close();
}
// Brian 2026-11-30: "We redid the whole mopping game but you still show the old one". The new one is the default (no switch
// on the address, as on the live site); only ?mopoff=1 on a local page opens the retired old one.
for (const [q, wantNew] of [["?ch=1", true], ["?ch=1&mopoff=1", false]]) {
  const { page, ctx } = await g.open(q, { width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-escape");
    ((n.q = []), (n.cur = null), (n.ch1Day2 = true), B.jump("mopoff"));
    ss.tick(1 / 30);
    return { old: !!B.mopoff(), wash: !!document.querySelector("#mopoff2-clock"), hook: !!B.mopoffWash() };
  });
  g.check(wantNew ? "with no switch on the address the new Mop-Off is the one that runs (the default)" : "?mopoff=1 on a local page opens the retired old one", wantNew ? r.wash && r.hook && !r.old : r.old && !r.wash, r);
  await ctx.close();
}
await g.finish("mopoff-v2");
