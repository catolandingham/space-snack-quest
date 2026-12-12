// The Reunion Dance's checks.  node test/run.mjs  -> test/results.txt
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import fs from 'fs';
const FILE = 'file://' + new URL('../reunion.html', import.meta.url).pathname;
const out = []; let pass = 0, fail = 0;
const ok = (c, name, extra) => { c ? pass++ : fail++; const l = `${c ? 'PASS' : 'FAIL'}  ${name}${extra != null ? '  (' + extra + ')' : ''}`; out.push(l); console.log(l); };
const b = await chromium.launch();
async function open(vp, seed = 3) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 1, hasTouch: true }); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
  await p.addInitScript((s) => { window.SSQ_SEED = s; window.__ac = 0; const A = window.AudioContext || window.webkitAudioContext; if (A) { const W = function () { window.__ac++; return new A(); }; W.prototype = A.prototype; window.AudioContext = W; } }, seed);
  await p.goto(FILE); await p.waitForTimeout(250); return p;
}
const btn = (p, id) => p.evaluate((id) => __rd.U.buttons.find(b => b.id === id) || null, id);
const tapBtn = async (p, id) => { const r = await btn(p, id); if (!r) throw new Error('no button ' + id); await p.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2); await p.waitForTimeout(90); };
const results = (p) => p.evaluate(() => window.__results || []);
const strayYellow = (p) => p.evaluate(() => {
  __rd.step(0, 1);
  const c = document.getElementById('game'), x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, k = c.width / c.getBoundingClientRect().width;
  const allow = []; for (const bt of __rd.U.buttons) if (['go', 'next', 'again'].includes(bt.id)) allow.push({ x: bt.x - 18, y: bt.y - 18, w: bt.w + 36, h: bt.h + 36 });
  let bad = 0, where = null;
  for (let i = 0; i < d.length; i += 4 * 3) { const r = d[i], g = d[i + 1], bl = d[i + 2]; if (r > 220 && g > 170 && g < 235 && bl < 120) { const px = (i / 4) % c.width / k, py = Math.floor(i / 4 / c.width) / k; if (!allow.some(a => px >= a.x && px <= a.x + a.w && py >= a.y && py <= a.y + a.h)) { bad++; where = where || [Math.round(px), Math.round(py)]; } } }
  return { bad, where };
});
const play = (p, kid, maxS = 400) => p.evaluate(([kid, maxS]) => { const S = __rd.S; __rd.autoplay(kid); for (let i = 0; i < 60 * maxS; i++) { if (S.phase === 'between') __rd.click('next'); if (S.phase === 'won' || S.phase === 'lost') break; __rd.fast(1 / 60, 1); } __rd.stopAuto(); __rd.fast(1 / 60, 300); __rd.step(1 / 60, 1); return [S.phase, S.d, S.points]; }, [kid, maxS]);

// ---- the rules, no page: exact timing and the joy bar ----
{
  const p = await open({ width: 390, height: 844 });
  const r = await p.evaluate(() => {
    const T = Object.assign({}, TUNING), core = rdMakeCore(T, () => 0.5); core.begin(); const S = core.S, R = S.rounds[0], st = R.steps[0];
    const o = {};
    o.rounds = S.rounds.length; o.called = false;
    while (S.t < st.callAt + 0.01) core.update(1 / 60); o.callEvent = S.events.some(e => e.type === 'call');
    while (S.t < R.ansStart) core.update(1 / 60);
    const m0 = S.meter; while (S.t < st.at - 0.001) core.update(1 / 60);
    o.perfect = core.tap(st.move, st.at + 0.01).kind; o.gain = S.meter - m0;
    const st2 = R.steps[1], m1 = S.meter; while (S.t < st2.at - 0.001) core.update(1 / 60);
    const wrongMove = RD_MOVES.find(m => m !== st2.move); o.wrong = core.tap(wrongMove, st2.at).kind; o.loss = m1 - S.meter;
    const st3 = R.steps[2], m2 = S.meter; while (S.t < st3.at + T.goodWindowMs / 1000 + 0.05) core.update(1 / 60); o.missed = st3.res; o.missLoss = m2 - S.meter;
    // a tap in the middle of nowhere during YOUR TURN
    const m3 = S.meter; const r2 = S.rounds[1]; while (S.t < r2.ansStart + r2.slotLen * 0.5 - 0.0) core.update(1 / 60); const ex = core.tap('left', S.t); o.extra = ex.kind; o.extraLoss = m3 - S.meter;
    // a tap during WATCH is free
    const r1 = S.rounds[1]; const c0 = S.meter;
    const core2 = rdMakeCore(T, () => 0.5); core2.begin(); while (core2.S.t < core2.S.rounds[0].callStart + 0.02) core2.update(1 / 60); const fr = core2.tap('left', core2.S.t); o.free = fr.kind; o.freeLoss = T.meterStart - core2.S.meter;
    return o;
  });
  ok(r.rounds === 3, 'a dance has 3 rounds', r.rounds);
  ok(r.callEvent, 'the leader\'s move is announced when it is danced');
  ok(r.perfect === 'perfect' && r.gain > 0, 'a tap dead on the beat is PERFECT and raises the joy bar', JSON.stringify([r.perfect, r.gain]));
  ok(r.wrong === 'wrong' && r.loss > 0, 'the wrong move at the right time lowers the joy bar', JSON.stringify([r.wrong, r.loss]));
  ok(r.missed === 'miss' && r.missLoss > 0, 'a move you never played is a miss and lowers the joy bar', JSON.stringify([r.missed, r.missLoss]));
  ok(r.extra === 'extra' && r.extraLoss > 0, 'a stray tap during YOUR TURN costs a little', JSON.stringify([r.extra, r.extraLoss]));
  ok(r.free === 'free' && r.freeLoss === 0, 'a tap while WATCHing is free (dancing along)', JSON.stringify([r.free, r.freeLoss]));
  const d = await p.evaluate(() => TUNING.dances.map(x => [x.bpm, x.steps[1], x.moves.length, x.slots, x.show]));
  ok(d.every((x, i) => i === 0 || (x[0] > d[i - 1][0] && x[1] >= d[i - 1][1])) && d[3][1] > d[0][1], 'each dance is harder: faster and longer', JSON.stringify(d));
  ok(d[0][2] === 3 && d[1][2] === 4 && d[3][4] === 'none' && d[0][4] === 'guide', 'dance 1 has 3 moves and a picture guide, dance 4 has 4 moves and no pictures', JSON.stringify(d));
  await p.close();
}

for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone 390x844'], [{ width: 1024, height: 768 }, 'iPad 1024x768'], [{ width: 844, height: 390 }, 'phone sideways 844x390']]) {
  out.push(`\n== ${tag} ==`); console.log(`\n== ${tag} ==`);
  let p = await open(vp);
  ok(await p.evaluate(() => typeof startPiece === 'function' && typeof TUNING === 'object'), 'startPiece and TUNING exist');
  ok(await p.evaluate(() => document.querySelectorAll('canvas').length === 1), 'one canvas');
  ok(await p.evaluate(() => window.__ac === 0), 'no sound before the first tap');
  await p.waitForTimeout(2600);
  ok(await p.evaluate(() => __rd.S.phase === 'intro' && !!__rd.U.bubble), 'the start waits for a tap (2.6 s, still on Mom\'s line)');
  ok((await strayYellow(p)).bad === 0, 'no stray yellow on the start', JSON.stringify(await strayYellow(p)));
  const sk = await btn(p, 'skip'); ok(sk && sk.h >= 44 && sk.w >= 44 && sk.x < vp.width / 2 && sk.y > vp.height / 2, 'SKIP is 44 px or more, in a bottom corner', JSON.stringify(sk && [sk.w, sk.h, sk.x, sk.y]));
  await tapBtn(p, 'skip');
  let rs = await results(p); ok(rs.length === 1 && rs[0].won === false && rs[0].passed === true && rs[0].points === 0, 'SKIP on the start: onEnd once, { won:false, passed:true, points:0 }', JSON.stringify(rs));
  await p.waitForTimeout(300); await p.touchscreen.tap(5, 5); rs = await results(p); ok(rs.length === 1, 'onEnd only once after SKIP'); ok(p.errs.length === 0, 'no console errors', p.errs.join('|')); await p.close();

  // ---- the real clock: GO, the beat, a real tap ----
  p = await open(vp);
  await tapBtn(p, 'go');
  ok(await p.evaluate(() => window.__ac >= 1), 'sound starts after the first tap (GO)');
  ok(await p.evaluate(() => __rd.S.phase === 'play'), 'GO starts the first dance');
  const mb = await p.evaluate(() => __rd.U.buttons.filter(b => b.id.startsWith('mv:')).map(b => [b.id, Math.round(b.w), Math.round(b.h)]));
  ok(mb.length === 3 && mb.every(m => m[1] >= 44 && m[2] >= 44), 'the move buttons (3 in dance 1) are at least 44 px', JSON.stringify(mb));
  await p.waitForTimeout(2000);
  const t2 = await p.evaluate(() => __rd.S.t); ok(t2 > 1.7 && t2 < 2.4, 'the beat runs in real time', t2.toFixed(2));
  ok(await p.evaluate(() => __rd.U.textMin >= 14), 'no text under 14 px', await p.evaluate(() => __rd.U.textMin));
  // wait to a real step of the first answer bar and tap its true button by touch
  const st = await p.evaluate(() => { const r = __rd.S.rounds[0], s = r.steps[0]; return { at: s.at, move: s.move }; });
  await p.waitForFunction((a) => __rd.S.t > a - 0.03, st.at, { timeout: 12000, polling: 8 });
  await tapBtn(p, 'mv:' + st.move);
  const hit1 = await p.evaluate(() => ({ h: __rd.S.stats.hits + __rd.S.stats.wrongs + __rd.S.stats.misses, tapped: __rd.U.tapped }));
  ok(hit1.tapped === 1 && hit1.h >= 1, 'a real touch on a move button counts as a tap on that move', JSON.stringify(hit1));
  await tapBtn(p, 'skip'); rs = await results(p); ok(rs.length === 1 && rs[0].won === false && rs[0].points === 0, 'SKIP mid-dance: onEnd once with 0', JSON.stringify(rs)); await p.close();

  // ---- SKIP in the count-in, between dances, in the win scene ----
  p = await open(vp); await p.evaluate(() => { __rd.manual(true); __rd.click('go'); __rd.fast(1 / 60, 30); });
  await tapBtn(p, 'skip'); rs = await results(p); ok(rs.length === 1 && rs[0].passed === true, 'SKIP in the count-in'); await p.close();
  p = await open(vp); await p.evaluate(() => { __rd.manual(true); __rd.autoplay('sharp'); __rd.click('go'); const S = __rd.S; for (let i = 0; i < 60 * 80 && S.phase === 'play'; i++) __rd.fast(1 / 60, 1); __rd.stopAuto(); __rd.step(1 / 60, 5); });
  ok(await p.evaluate(() => __rd.S.phase === 'between'), 'the first dance ends on a screen that waits (between dances)');
  await p.waitForTimeout(3200); ok(await p.evaluate(() => __rd.S.phase === 'between' && !!__rd.U.bubble), 'it waits for NEXT DANCE (3 s later, still there)');
  ok((await strayYellow(p)).bad === 0, 'no stray yellow between dances', JSON.stringify(await strayYellow(p)));
  const nb = await btn(p, 'next'); ok(nb && nb.h >= 44 && nb.w >= 44, 'NEXT DANCE is at least 44 px');
  await tapBtn(p, 'skip'); rs = await results(p); ok(rs.length === 1 && rs[0].points === 0 && rs[0].won === false, 'SKIP between dances'); await p.close();

  // ---- a whole run with a sharp kid: four dances, the win scene, the card ----
  p = await open(vp); await p.evaluate(() => { __rd.manual(true); __rd.click('go'); });
  let r4 = await play(p, 'sharp');
  ok(r4[0] === 'won' && r4[1] === 3, 'a sharp kid dances all four dances and wins', JSON.stringify(r4));
  const shown = await p.evaluate(() => __rd.U.card); ok(shown === 'won', 'the win card is up');
  ok((await strayYellow(p)).bad === 0, 'no stray yellow on the win card', JSON.stringify(await strayYellow(p)));
  await p.keyboard.press('Space'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  ok((await results(p)).length === 0 && await p.evaluate(() => __rd.U.card === 'won'), 'Space and Enter do not skip the end card');
  await p.evaluate(() => { __rd.manual(false); }); await p.waitForTimeout(3000); ok(await p.evaluate(() => __rd.U.card === 'won'), 'the end card waits for a tap (3 s later still there)');
  const bt = await p.evaluate(() => __rd.U.buttons.map(b => [b.id, b.w, b.h]));
  ok(bt.some(b => b[0] === 'again' && b[2] >= 44) && bt.some(b => b[0] === 'back' && b[2] >= 44) && !bt.some(b => b[0] === 'skip'), 'the end card has PLAY AGAIN and BACK TO THE STORY (and no SKIP)', JSON.stringify(bt.map(b => b[0])));
  await tapBtn(p, 'again'); ok(await p.evaluate(() => __rd.S.phase === 'play' && __rd.S.d === 0 && !__rd.U.card), 'PLAY AGAIN after a win starts again at dance 1');
  await p.evaluate(() => { __rd.manual(true); }); r4 = await play(p, 'sharp'); await p.evaluate(() => __rd.manual(false));
  await tapBtn(p, 'back'); rs = await results(p); ok(rs.length === 1 && rs[0].won === true && rs[0].passed === true && rs[0].points > 0, 'BACK TO THE STORY after a win: { won:true, passed:true, points>0 }', JSON.stringify(rs));
  ok(p.errs.length === 0, 'no console errors', p.errs.join('|')); await p.close();

  // ---- a flop: nobody dances ----
  p = await open(vp); await p.evaluate(() => { __rd.manual(true); __rd.click('go'); });
  r4 = await play(p, 'idle', 120); ok(r4[0] === 'lost' && r4[1] === 0, 'not dancing flops dance 1', JSON.stringify(r4));
  ok(await p.evaluate(() => __rd.U.card === 'lost'), 'the flop card is up');
  ok((await strayYellow(p)).bad === 0, 'no stray yellow on the flop card', JSON.stringify(await strayYellow(p)));
  await tapBtn(p, 'again'); ok(await p.evaluate(() => __rd.S.phase === 'play' && !__rd.U.card), 'PLAY AGAIN after a flop starts the dance again');
  await p.evaluate(() => { __rd.manual(true); __rd.stopAuto(); __rd.autoplay('idle'); const S = __rd.S; for (let i = 0; i < 60 * 120 && S.phase === 'play'; i++) __rd.fast(1 / 60, 1); __rd.fast(1 / 60, 200); __rd.step(1 / 60, 1); });
  await tapBtn(p, 'back'); rs = await results(p); ok(rs.length === 1 && rs[0].won === false && rs[0].passed === true && rs[0].points >= 0, 'BACK TO THE STORY after a flop: { won:false, passed:true }', JSON.stringify(rs)); await p.close();

  // ---- the family reacts every time (felt consequence) ----
  p = await open(vp); await p.evaluate(() => { __rd.manual(true); __rd.click('go'); });
  const fx = await p.evaluate(() => { const S = __rd.S, R = S.rounds[0]; __rd.runTo(R.ansStart + 0.05); const m0 = S.meter, h0 = __rd.U.hearts.length; const st = R.steps[0]; __rd.runTo(st.at - 0.01); __rd.tap(st.move, st.at); __rd.fast(1 / 60, 2); const afterHit = { dm: S.meter - m0, hearts: __rd.U.hearts.length - h0 };
    const st2 = R.steps[1]; __rd.runTo(st2.at - 0.01); const m1 = S.meter; __rd.tap(RD_MOVES.find(x => x !== st2.move), st2.at); __rd.fast(1 / 60, 2); return { afterHit, worry: __rd.U.worry, dm2: m1 - S.meter, flash: __rd.U.flash }; });
  ok(fx.afterHit.dm > 0 && fx.afterHit.hearts > 0, 'a good move makes the family pop hearts and the joy bar rise', JSON.stringify(fx.afterHit));
  ok(fx.worry > 0 && fx.dm2 > 0 && fx.flash > 0, 'a wrong move makes them wince (the heart-eyes flatten), a flash, and the joy bar fall', JSON.stringify([fx.worry, fx.dm2, fx.flash]));
  ok(await p.evaluate(() => { __rd.step(1 / 60, 1); const c = document.getElementById('game').getContext('2d'); return true; }), 'frames draw');
  const lay = await p.evaluate(() => { const bs = __rd.U.buttons, W = innerWidth, H = innerHeight; const inside = bs.every(b => b.x >= 0 && b.y >= 0 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5); let overlap = false; for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], c = bs[j]; if (a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h) overlap = true; } return { inside, overlap, n: bs.length, min: Math.min(...bs.map(b => Math.min(b.w, b.h))) }; });
  ok(lay.inside && !lay.overlap && lay.min >= 44, 'every button is on screen, none overlap, all at least 44 px', JSON.stringify(lay));
  ok((await strayYellow(p)).bad === 0, 'no stray yellow during play', JSON.stringify(await strayYellow(p)));
  await p.close();
}
// ---- a real-time keyboard / mouse check on the desktop size ----
{
  const p = await open({ width: 1280, height: 800 }); await p.mouse.click(10, 10);
  const r = await btn(p, 'go'); await p.mouse.click(r.x + r.w / 2, r.y + r.h / 2); await p.waitForTimeout(200);
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(60);
  ok(await p.evaluate(() => __rd.U.tapped === 1), 'mouse clicks GO and the arrow keys dance (desktop)');
  ok(p.errs.length === 0, 'no console errors (desktop)', p.errs.join('|')); await p.close();
}
await b.close();
const txt = `The Reunion Dance checks, ${new Date().toString().slice(0, 33)}\n${pass} passed, ${fail} failed\n\n` + out.join('\n') + '\n';
fs.writeFileSync(new URL('./results.txt', import.meta.url), txt);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
