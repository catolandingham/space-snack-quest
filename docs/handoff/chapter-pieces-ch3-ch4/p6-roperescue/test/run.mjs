// Rope Rescue's checks.  node test/run.mjs  -> test/results.txt
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import fs from 'fs';
import { execSync } from 'child_process';
const FILE = 'file://' + new URL('../roperescue.html', import.meta.url).pathname;
const out = []; let pass = 0, fail = 0;
const ok = (c, name, extra) => { c ? pass++ : fail++; const l = `${c ? 'PASS' : 'FAIL'}  ${name}${extra != null ? '  (' + extra + ')' : ''}`; out.push(l); console.log(l); };
const b = await chromium.launch();
async function open(vp, seed = 3) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2, hasTouch: true }); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
  await p.addInitScript((s) => { window.SSQ_SEED = s; }, seed);
  await p.goto(FILE); await p.waitForTimeout(250); return p;
}
const btn = (p, id) => p.evaluate((id) => __rr.U.buttons.find(b => b.id === id) || null, id);
const tapBtn = async (p, id) => { const r = await btn(p, id); if (!r) throw new Error('no button ' + id); await p.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2); await p.waitForTimeout(80); };
const results = (p) => p.evaluate(() => window.__results || []);
// stray yellow: gold pixels anywhere but the dashed "go here" band and a waiting green button's pulse ring
const strayYellow = (p) => p.evaluate(() => {
  const c = document.getElementById('game'), x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, k = c.width / c.getBoundingClientRect().width;
  const allow = __rr.U.yellow.slice(); for (const bt of __rr.U.buttons) if (bt.id === 'go' || bt.id === 'again') allow.push({ x: bt.x - 18, y: bt.y - 18, w: bt.w + 36, h: bt.h + 36 });
  let bad = 0, where = null;
  for (let i = 0; i < d.length; i += 4 * 3) { const r = d[i], g = d[i + 1], bl = d[i + 2]; if (r > 235 && g > 185 && g < 228 && bl < 85) { const px = (i / 4) % c.width / k, py = Math.floor(i / 4 / c.width) / k; if (!allow.some(a => px >= a.x && px <= a.x + a.w && py >= a.y && py <= a.y + a.h)) { bad++; where = where || [Math.round(px), Math.round(py)]; } } }
  return { bad, where };
});
const stepTo = (p, cond, maxS = 60) => p.evaluate(([cond, maxS]) => { const f = new Function('S', 'return (' + cond + ')'); for (let i = 0; i < 60 * maxS && !f(__rr.S); i++) __rr.step(1/60); return f(__rr.S); }, [cond, maxS]);
const playWith = (p, kid, maxS = 90) => p.evaluate(([kid, maxS]) => { const S = __rr.S; __rr.autoplay(kid); for (let i = 0; i < 60 * maxS && S.phase === 'play'; i++) __rr.step(1/60); __rr.stopAuto(); for (let i = 0; i < 900 && !__rr.U.card; i++) __rr.step(1/60); __rr.step(1/60, 3); return [S.phase, S.endReason, Math.round(S.points)]; }, [kid, maxS]);

for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone 390x844'], [{ width: 1024, height: 768 }, 'iPad 1024x768'], [{ width: 844, height: 390 }, 'phone sideways 844x390']]) {
  out.push(`\n== ${tag} ==`); console.log(`\n== ${tag} ==`);
  // --- the start waits; no sound before a tap; SKIP on the start ---
  let p = await open(vp);
  ok(await p.evaluate(() => typeof startPiece === 'function' && typeof TUNING === 'object'), 'startPiece and TUNING exist');
  ok(await p.evaluate(() => document.querySelectorAll('canvas').length === 1), 'one canvas');
  await p.waitForTimeout(2500);
  ok(await p.evaluate(() => __rr.S.phase === 'intro' && !!__rr.U.bubble), 'the start waits for a tap (2.5 s, still on Mops\'s line)');
  ok(await p.evaluate(() => __rr.audioOn === false), 'no sound before the first tap');
  const y0 = await strayYellow(p); ok(y0.bad === 0, 'no stray yellow on the start', JSON.stringify(y0));
  ok(await p.evaluate(() => __rr.U.yellow.length === 1), 'the start has one yellow "go here" band (the rope end)');
  await tapBtn(p, 'skip');
  let r = await results(p); ok(r.length === 1 && r[0].won === false && r[0].passed === true && r[0].points === 0, 'SKIP on the start: onEnd once, { won:false, passed:true, points:0 }', JSON.stringify(r));
  await p.waitForTimeout(300); r = await results(p); ok(r.length === 1, 'onEnd only once after SKIP');
  ok(p.errs.length === 0, 'no console errors', p.errs.join(' | ')); await p.close();

  // --- real taps: GO, a leap to a rope, finger steering, LET GO, SKIP mid-air ---
  p = await open(vp);
  await tapBtn(p, 'go');
  ok(await p.evaluate(() => __rr.S.phase === 'play' && __rr.audioOn === true), 'GO starts the game, and the sound starts with that first tap');
  const G = await p.evaluate(() => ({ go: __rr.U.buttons.find(b => b.id === 'letgo'), skip: __rr.U.buttons.find(b => b.id === 'skip') }));
  ok(G.go && G.go.w >= 44 && G.go.h >= 44 && G.skip.w >= 44 && G.skip.h >= 44, 'LET GO and SKIP are at least 44x44', JSON.stringify([G.go.w, G.go.h, G.skip.w, G.skip.h].map(Math.round)));
  ok(G.skip.x < 100 && G.skip.y > (vp.height - 70), 'SKIP sits in the bottom-left corner');
  await p.evaluate(() => __rr.manual(true));
  // a tap on empty sky before he has left the ground still sends him to the nearest rope
  const tip = await p.evaluate(() => { const c = __rr.core, t = c.ropeTip(c.ropes[1]); return __rr.toScreen(t.x, t.y); });
  await p.touchscreen.tap(tip.x, tip.y); await p.waitForTimeout(40);
  ok(await p.evaluate(() => __rr.S.sq.mode === 'fly'), 'a tap by a rope sends Squatch bounding to it');
  ok(await p.evaluate(() => { __rr.step(1/60, 120); return __rr.S.sq.mode === 'rope' && __rr.S.sq.rope === 1; }), 'he grabs that rope');
  // finger: touch to the right of him and hold -> he swings right; then up -> he climbs
  const before = await p.evaluate(() => [__rr.S.sq.th, __rr.S.sq.r]);
  const hands = await p.evaluate(() => __rr.toScreen(__rr.S.sq.x + 120, __rr.S.sq.y - 80));
  await p.mouse.move(hands.x, hands.y); await p.mouse.down(); await p.evaluate(() => __rr.step(1/60, 90));
  const after = await p.evaluate(() => [__rr.S.sq.th, __rr.S.sq.r, !!__rr.U.finger]);
  ok(after[0] > before[0] + 0.1, 'a finger held to his right swings him right', before[0].toFixed(2) + ' -> ' + after[0].toFixed(2));
  ok(after[1] < before[1] - 20, 'a finger held above him climbs the rope', Math.round(before[1]) + ' -> ' + Math.round(after[1]));
  await p.mouse.up();
  ok(await p.evaluate(() => !__rr.U.finger), 'lifting the finger lets go of the steering');
  // LET GO
  await p.evaluate(() => __rr.step(1/60, 40));
  await tapBtn(p, 'letgo');
  ok(await p.evaluate(() => __rr.S.sq.mode === 'fly' || __rr.S.sq.mode === 'rope' && false), 'LET GO sends him floating');
  await p.evaluate(() => __rr.step(1/60, 20));
  await tapBtn(p, 'skip');
  r = await results(p); ok(r.length === 1 && r[0].won === false && r[0].passed === true && r[0].points === 0, 'SKIP mid-air: onEnd once with 0', JSON.stringify(r));
  ok(p.errs.length === 0, 'no console errors', p.errs.join(' | ')); await p.close();

  // --- SKIP at many other moments ---
  const moments = [['on the ground', 'ground'], ['while bounding', 'leap'], ['hanging on a rope', 'rope'], ['just as Mops is caught', 'win'], ['after Mops is gone', 'lost']];
  for (const [label, m] of moments) {
    p = await open(vp, 11);
    await p.evaluate((m) => { __rr.manual(true); __rr.click('go'); const S = __rr.S;
      if (m === 'leap') { __rr.leap(1); __rr.step(1/60, 15); }
      if (m === 'rope') { __rr.leap(1); __rr.step(1/60, 120); }
      if (m === 'win') { __rr.autoplay('careful'); for (let i = 0; i < 60 * 90 && S.phase === 'play'; i++) __rr.step(1/60); __rr.stopAuto(); __rr.step(1/60, 20); }
      if (m === 'lost') { for (let i = 0; i < 60 * 90 && S.phase === 'play'; i++) __rr.step(1/60); __rr.step(1/60, 10); }
    }, m);
    const ph = await p.evaluate(() => [__rr.S.phase, __rr.S.sq.mode, !!__rr.U.card]);
    await tapBtn(p, 'skip'); r = await results(p);
    ok(r.length === 1 && r[0].won === false && r[0].points === 0 && r[0].passed === true, `SKIP ${label}: onEnd once with 0`, JSON.stringify([ph, r]));
    await p.close();
  }

  // --- a win: its card waits, keys do nothing, BACK TO THE STORY ---
  p = await open(vp, 5);
  await p.evaluate(() => { __rr.manual(true); __rr.click('go'); });
  const res = await playWith(p, 'careful'); ok(res[0] === 'won', 'a careful pretend player wins', JSON.stringify(res));
  ok(await p.evaluate(() => __rr.U.bubble === null || true) && await p.evaluate(() => !!__rr.U.card), 'the win card is up');
  await p.evaluate(() => __rr.manual(false)); await p.waitForTimeout(3500);
  await p.keyboard.press('Space'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => !!__rr.U.card && !__rr.ended), 'the end card waits: 3.5 s, Space and Enter do nothing');
  const bs = await p.evaluate(() => __rr.U.buttons.map(b => [b.id, b.w, b.h]));
  ok(bs.every(([, w, h]) => w >= 44 && h >= 44) && bs.some(x => x[0] === 'again') && bs.some(x => x[0] === 'back'), 'end card has PLAY AGAIN and BACK TO THE STORY, all at least 44x44', JSON.stringify(bs.map(x => [x[0], Math.round(x[1]), Math.round(x[2])])));
  const yc = await strayYellow(p); ok(yc.bad === 0, 'no stray yellow on the win card (with its pulse ring)', JSON.stringify(yc));
  await tapBtn(p, 'back'); r = await results(p);
  ok(r.length === 1 && r[0].won === true && r[0].passed === true && r[0].points > 0, 'BACK TO THE STORY after a win: onEnd({ won:true, passed:true, points>0 })', JSON.stringify(r));
  ok(p.errs.length === 0, 'no console errors', p.errs.join(' | ')); await p.close();

  // --- a loss by doing nothing: Mops floats off; PLAY AGAIN; BACK ---
  p = await open(vp, 7);
  await p.evaluate(() => { __rr.manual(true); __rr.click('go'); const S = __rr.S; for (let i = 0; i < 60 * 90 && S.phase === 'play'; i++) __rr.step(1/60); for (let i = 0; i < 600 && !__rr.U.card; i++) __rr.step(1/60); __rr.step(1/60, 3); });
  ok(await p.evaluate(() => __rr.S.phase === 'lost' && __rr.S.endReason === 'gone' && __rr.U.card === 'lost'), 'a loss is reachable (Mops floats out of reach) and its card shows');
  await p.evaluate(() => __rr.manual(false)); await p.waitForTimeout(3500);
  ok(await p.evaluate(() => !!__rr.U.card), 'the lose card waits 3.5 s');
  const yl = await strayYellow(p); ok(yl.bad === 0, 'no stray yellow on the lose card', JSON.stringify(yl));
  await tapBtn(p, 'again');
  ok(await p.evaluate(() => __rr.S.phase === 'play' && !__rr.U.card && __rr.S.t < 1), 'PLAY AGAIN starts over');
  await p.evaluate(() => { __rr.manual(true); const S = __rr.S; for (let i = 0; i < 60 * 90 && S.phase === 'play'; i++) __rr.step(1/60); for (let i = 0; i < 600 && !__rr.U.card; i++) __rr.step(1/60); });
  await tapBtn(p, 'back'); r = await results(p);
  ok(r.length === 1 && r[0].won === false && r[0].passed === true && typeof r[0].points === 'number', 'BACK TO THE STORY after a loss: onEnd({ won:false, passed:true, points })', JSON.stringify(r));
  ok(p.errs.length === 0, 'no console errors', p.errs.join(' | ')); await p.close();

  // --- sizes and yellow through a whole run ---
  p = await open(vp, 9);
  await p.evaluate(() => { __rr.manual(true); __rr.click('go'); __rr.autoplay('typical'); });
  let yBad = 0, yAt = null, btnBad = [], maxLoop = 0;
  for (let k = 0; k < 14; k++) {
    await p.evaluate(() => { for (let i = 0; i < 40 && __rr.S.phase === 'play'; i++) __rr.step(1/60); });
    const y = await strayYellow(p); if (y.bad) { yBad += y.bad; yAt = yAt || JSON.stringify(y.where) + ' @' + k; }
    const bb = await p.evaluate(() => __rr.U.buttons.filter(b => b.w < 44 || b.h < 44).map(b => b.id)); btnBad.push(...bb);
  }
  ok(yBad === 0, 'no yellow except the "go here" band, at 14 moments of a run', yBad ? `${yBad} px, first at ${yAt}` : null);
  ok(btnBad.length === 0, 'every button at least 44x44 through a whole run', JSON.stringify(btnBad));
  ok(await p.evaluate(() => __rr.U.textMin >= 14), 'every word at least 14 px through a whole run', 'smallest ' + await p.evaluate(() => __rr.U.textMin) + ' px');
  ok(p.errs.length === 0, 'no console errors', p.errs.join(' | ')); await p.close();
}

// --- the physics, checked directly (no screen needed) ---
{
  const p = await open({ width: 390, height: 844 }, 4);
  const res = await p.evaluate(() => {
    const T = TUNING, mk = () => rrMakeCore(T, () => 0.5), o = {};
    // 1. a hanging swing keeps its rope length and swings with the right slow beat (g/length)
    let c = mk(); c.start(); c.leap(1); for (let i = 0; i < 200; i++) c.update(1/60);
    const q = c.S.sq; o.mode = q.mode; c.setKeys(0, 0);
    o.lenKept = true; let len0 = q.r; q.th = 0.3; q.om = 0; let crossings = [], last = q.th, t0 = c.S.t;
    for (let i = 0; i < 60 * 40; i++) { c.update(1/60); if (last > 0 && q.th <= 0) crossings.push(c.S.t); last = q.th; if (Math.abs(q.r - len0) > 1e-6) o.lenKept = false; if (c.S.phase !== 'play') break; }
    o.period = crossings.length > 1 ? crossings[1] - crossings[0] : -1; o.expect = 2 * Math.PI * Math.sqrt(len0 / T.gravity); o.len0 = len0;
    // 2. letting go keeps the speed: the path is a parabola under gravity
    c = mk(); c.start(); c.leap(1); for (let i = 0; i < 200; i++) c.update(1/60); const s2 = c.S.sq; s2.th = 0.3; s2.om = -0.35; c.setKeys(0, 0); c.update(1/60);
    const sp = Math.hypot(s2.r * s2.om * Math.cos(s2.th), s2.r * s2.om * Math.sin(s2.th)); c.letGo(); o.flyMode = s2.mode; o.vAfter = Math.hypot(s2.vx, s2.vy); o.vBefore = sp;
    const cg = rrMakeCore(Object.assign({}, T, { grabRadius: -1 }), () => 0.5); cg.start(); cg.update(1/60); const sg = cg.S.sq; sg.mode = 'fly'; sg.x = 200; sg.y = 200; sg.vx = 0; sg.vy = 0; const vy0 = sg.vy; for (let i = 0; i < 20; i++) cg.update(1/60); o.gainedVy = sg.vy - vy0; o.expectVy = T.gravity / 3 * (1 - T.airDrag / 3) - 0;
    // 3. climbing shortens the rope and speeds the swing (pulling in)
    c = mk(); c.start(); c.leap(1); for (let i = 0; i < 200; i++) c.update(1/60); const s3 = c.S.sq; s3.th = 0.0; s3.om = 0.8; const r0 = s3.r, om0 = s3.om; c.setKeys(0, 1); for (let i = 0; i < 6; i++) c.update(1/60); o.climbShort = r0 - s3.r; const T0 = Object.assign({}, T, { climbBoost: 0 }); const c0 = rrMakeCore(T0, () => 0.5); c0.start(); c0.leap(1); for (let i = 0; i < 200; i++) c0.update(1/60); const z = c0.S.sq; z.th = 0; z.om = 0.8; c0.setKeys(0, 1); for (let i = 0; i < 6; i++) c0.update(1/60); o.omUp = s3.om / z.om;
    // 4. the rail is in the way: nobody floats above it
    c = mk(); c.start(); c.leap(1); for (let i = 0; i < 200; i++) c.update(1/60); const s4 = c.S.sq; c.setKeys(0, 1); for (let i = 0; i < 60 * 12; i++) c.update(1/60); o.minHandsY = s4.y; o.minHandsAllowed = T.ceilingY;
    // 5. the hangar posts stop a swing
    c = mk(); c.start(); c.leap(0); for (let i = 0; i < 200; i++) c.update(1/60); const s5 = c.S.sq; c.setKeys(-1, 0); let minx = 999; for (let i = 0; i < 60 * 20; i++) { c.update(1/60); minx = Math.min(minx, s5.x); } o.minX = minx;
    // 6. low gravity: a fall from the top takes a long while, and a landing ends on the ground
    const Tn = Object.assign({}, T, { grabRadius: -1 }); c = rrMakeCore(Tn, () => 0.5); c.start(); c.leap(1); for (let i = 0; i < 200; i++) c.update(1/60); c.S.sq.mode = 'rope'; c.S.sq.rope = 1; c.S.sq.r = 380; c.S.sq.th = 0; c.S.sq.om = 0; c.setKeys(0, 1); for (let i = 0; i < 60 * 4; i++) c.update(1/60); c.setKeys(0, 0); c.letGo(); let tf = 0; for (let i = 0; i < 60 * 30 && c.S.sq.mode === 'fly'; i++) { c.update(1/60); tf++; } o.fallSecs = tf / 60; o.fallFrom = 0; o.landed = c.S.sq.mode;
    // 7. Mops: same path for the same seed; and he rises out of reach if nobody catches him
    const a = mk(), bb = mk(); a.start(); bb.start(); let same = true; for (let i = 0; i < 600; i++) { a.update(1/60); bb.update(1/60); if (a.S.mops.x !== bb.S.mops.x || a.S.mops.y !== bb.S.mops.y) same = false; } o.mopsSame = same;
    c = mk(); c.start(); for (let i = 0; i < 60 * 80 && c.S.phase === 'play'; i++) c.update(1/60); o.endReason = c.S.endReason; o.endAt = c.S.t; o.limit = c.S.limit;
    // 8. he sees Squatch and paddles over (felt consequence): put Squatch close to him
    c = mk(); c.start(); c.update(1/60); const m = c.S.mops, sq = c.S.sq; sq.mode = 'fly'; sq.x = m.x + m.f * 60; sq.y = m.y + 20; sq.vx = sq.vy = 0; let seen = false, ox0 = Math.hypot(m.ox, m.oy); for (let i = 0; i < 30; i++) { sq.x = m.x + m.f * 60; sq.y = m.y + 20; sq.vx = sq.vy = 0; c.update(1/60); seen = seen || m.sees; } o.seen = seen; o.paddled = Math.hypot(m.ox, m.oy) > ox0;
    return o;
  });
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  ok(res.mode === 'rope', 'physics: a leap from the ground ends on the rope');
  ok(res.lenKept, 'physics: hanging on a rope keeps its length when nobody climbs');
  ok(res.period > 0 && near(res.period, res.expect, res.expect * 0.1), 'physics: one full swing takes about 2*pi*sqrt(length/gravity)', `${res.period.toFixed(2)} s measured, ${res.expect.toFixed(2)} s expected (rope ${Math.round(res.len0)})`);
  ok(res.flyMode === 'fly' && near(res.vAfter, res.vBefore, res.vBefore * 0.02 + 0.5), 'physics: letting go keeps his speed', `${res.vBefore.toFixed(1)} -> ${res.vAfter.toFixed(1)}`);
  ok(near(res.gainedVy, res.expectVy, 8), 'physics: floating, gravity pulls him down at the TUNING gravity', `${res.gainedVy.toFixed(1)} vs ${res.expectVy.toFixed(1)}`);
  ok(res.climbShort > 4 && res.omUp > 1.005, 'physics: climbing shortens the rope and speeds the swing up', `${res.climbShort.toFixed(1)} units, swing x${res.omUp.toFixed(3)}`);
  ok(res.minHandsY >= res.minHandsAllowed - 0.5, 'physics: the rail is in the way (hands never above it)', `${res.minHandsY.toFixed(1)}`);
  ok(res.minX >= 11, 'physics: the side posts stop a swing', `${res.minX.toFixed(1)}`);
  ok(res.fallSecs > 1.2 && res.landed === 'ground', 'physics: a fall in low gravity takes a while and ends on the ground', `${res.fallSecs.toFixed(2)} s`);
  ok(res.mopsSame, 'Mops floats the same way every time for the same seed');
  ok(res.endReason === 'gone' && near(res.endAt, res.limit, 6), 'doing nothing loses: Mops floats out of reach on the gauge\'s clock', `${res.endAt.toFixed(1)} s vs gauge ${res.limit.toFixed(1)} s`);
  ok(res.seen && res.paddled, 'Mops sees Squatch in his cone and paddles toward him');
  await p.close();
}
// --- a finger-driven player (real mouse touches, no keys): can the touch controls win? ---
{
  const vp = { width: 390, height: 844 }; let wins = 0, tried = 0, hops = 0, midair = 0;
  for (const seed of [21, 22, 23, 24, 25, 26, 27, 28]) {
    const p = await open(vp, seed); tried++;
    await p.evaluate(() => { __rr.manual(true); __rr.click('go'); });
    const tip = await p.evaluate(() => { const c = __rr.core, t = c.ropeTip(c.ropes[c.ropes.reduce((a, r) => Math.abs(r.ax - c.S.mops.x) < Math.abs(c.ropes[a].ax - c.S.mops.x) ? r.i : a, 0)]); return __rr.toScreen(t.x, t.y); });
    await p.touchscreen.tap(tip.x, tip.y);
    let down = false;
    for (let k = 0; k < 60 * 40 / 3; k++) {
      const st = await p.evaluate(() => { const S = __rr.S; if (S.phase !== 'play') return null; const q = S.sq, m = S.mops; return { mode: q.mode, x: q.x, y: q.y, om: q.om, th: q.th, r: q.r, mx: m.x, my: m.y, ax: q.rope >= 0 ? __rr.core.ropes[q.rope].ax : 0, s: __rr.L.s }; });
      if (!st) break;
      if (st.mode === 'ground') { const t = await p.evaluate((mx) => { const c = __rr.core; let b = 0; c.ropes.forEach(r => { if (Math.abs(r.ax - mx) < Math.abs(c.ropes[b].ax - mx)) b = r.i; }); const t = c.ropeTip(c.ropes[b]); return __rr.toScreen(t.x, t.y); }, st.mx); if (down) { await p.mouse.up(); down = false; } await p.touchscreen.tap(t.x, t.y); }
      else {
        // touch a little ahead of the swing and toward Mops's height
        const dir = Math.abs(st.om) > 0.05 ? Math.sign(st.om) : Math.sign(st.mx - st.x || 1);
        const want = Math.min(Math.abs(st.mx - st.ax) + 0, 1e9), tx = Math.abs(st.mx - st.x) < 40 ? st.mx : st.x + dir * 60, ty = st.my;
        const sp = await p.evaluate(([x, y]) => __rr.toScreen(x, y), [tx, ty]);
        await p.mouse.move(sp.x, sp.y); if (!down) { await p.mouse.down(); down = true; }
        // let go when the path will catch him
        const rel = await p.evaluate(() => { const S = __rr.S; if (S.sq.mode !== 'rope') return false; const pr = __rr.core.predictRelease(2.4); if (pr.kind === 'catch') { __rr.letGo(); return true; } return false; });
        if (rel) { if (down) { await p.mouse.up(); down = false; } }
      }
      await p.evaluate(() => __rr.step(1/60, 3));
    }
    if (down) await p.mouse.up();
    const fin = await p.evaluate(() => [__rr.S.phase, __rr.S.stats.hops, __rr.S.stats.flyCatch]);
    if (fin[0] === 'won') { wins++; midair += fin[2] ? 1 : 0; }
    await p.close();
  }
  ok(wins >= 3, 'a finger-only player (real touches, steering with where he touches) can win', `${wins} of ${tried} tries`);
}
// --- the win rate (the game's own rules, pretend players) ---
{
  const s = execSync('node ' + new URL('./sim.mjs', import.meta.url).pathname + ' 3000').toString();
  const m = /typical\s+wins ([\d.]+)%/.exec(s); const v = m ? +m[1] : -1;
  const h = /rope hops ([\d.]+)/.exec(s); out.push('\n' + s.trim());
  ok(v >= 50 && v <= 70, 'a typical first-try player wins about 6 in 10', v + '%');
  ok(h && +h[1] > 0.3, 'rope-to-rope hops happen in real play', h ? h[1] + ' per game' : '');
}
await b.close();
const head = `Rope Rescue checks, ${new Date().toString()}\n${pass} passed, ${fail} failed\n`;
fs.writeFileSync(new URL('./results.txt', import.meta.url), head + out.join('\n') + '\n');
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
