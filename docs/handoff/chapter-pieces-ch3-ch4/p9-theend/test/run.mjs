// THE END's checks.  node test/run.mjs  -> test/results.txt
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import fs from 'fs';
const FILE = 'file://' + new URL('../theend.html', import.meta.url).pathname;
const SRC = new URL('../src/', import.meta.url).pathname;
const out = []; let pass = 0, fail = 0;
const ok = (c, name, extra) => { c ? pass++ : fail++; const l = `${c ? 'PASS' : 'FAIL'}  ${name}${extra != null ? '  (' + extra + ')' : ''}`; out.push(l); console.log(l); };
const b = await chromium.launch();
async function open(vp) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 1, hasTouch: true }); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
  await p.addInitScript(() => { window.__ac = 0; const A = window.AudioContext || window.webkitAudioContext; if (A) { const W = function () { window.__ac++; return new A(); }; W.prototype = A.prototype; window.AudioContext = W; } });
  await p.goto(FILE); await p.waitForTimeout(250);
  // test-only: remember where the approved guest sprites are drawn (their own mustard shirt, robot screen and crown are approved art)
  await p.evaluate(() => { window.__gr = []; const o = window.drawGuest; window.drawGuest = function () { const m = arguments[0].getTransform(), h = arguments[4], x = arguments[2], y = arguments[3]; window.__gr.push({ x: m.e + (x - h * 0.7) * m.a, y: m.f + (y - h - 4) * m.d, w: h * 1.4 * m.a, h: (h + 12) * m.d }); return o.apply(this, arguments); }; });
  return p;
}
const btn = (p, id) => p.evaluate((id) => __te.U.buttons.find(b => b.id === id) || null, id);
const tapBtn = async (p, id) => { const r = await btn(p, id); if (!r) throw new Error('no button ' + id); await p.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2); await p.waitForTimeout(90); };
const results = (p) => p.evaluate(() => window.__results || []);
const adv = (p, s) => p.evaluate((s) => { __te.fast(1 / 60, Math.round(s * 60)); __te.step(0, 1); }, s);
const phase = (p) => p.evaluate(() => [__te.S.phase, __te.S.i]);
const strayYellow = (p) => p.evaluate(() => {
  window.__gr.length = 0; __te.step(0, 1);
  const c = document.getElementById('game') || document.querySelector('canvas'), x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, k = c.width / c.getBoundingClientRect().width;
  const allow = window.__gr.map(g => ({ x: g.x, y: g.y, w: g.w, h: g.h })); for (const bt of __te.U.buttons) if (['next', 'credits', 'again'].includes(bt.id)) allow.push({ x: bt.x - 18, y: bt.y - 18, w: bt.w + 36, h: bt.h + 36 });
  let bad = 0, where = null;
  for (let i = 0; i < d.length; i += 4 * 3) { const r = d[i], g = d[i + 1], bl = d[i + 2]; if (r > 220 && g > 176 && g < 235 && bl < 120) { const px = (i / 4) % c.width / k, py = Math.floor(i / 4 / c.width) / k; if (!allow.some(a => px >= a.x && px <= a.x + a.w && py >= a.y && py <= a.y + a.h)) { bad++; where = where || [Math.round(px), Math.round(py)]; } } }
  return { bad, where };
});
const overlap = (a, c) => a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h;

// ---- the code itself: who draws Squatch and Mops ----
{
  const all = ['tuning', 'words', 'audio', 'art', 'scenes', 'game'].map(f => fs.readFileSync(SRC + f + '.js', 'utf8')).join('\n');
  ok(!/function\s+drawSquatch|function\s+drawMops/.test(all), 'src/ never defines its own Squatch or Mops (only the approved drawSquatch / drawMops are used)');
  ok(/drawSquatch\(/.test(all) && /drawMops\(/.test(all), 'Squatch and Mops are drawn through drawSquatch / drawMops');
  ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|importScripts|<script[^>]+src|\.src\s*=\s*["']https?/.test(all), 'no network calls in the code (the licence web address in the credits is only text)');
}

for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone 390x844'], [{ width: 1024, height: 768 }, 'iPad 1024x768'], [{ width: 844, height: 390 }, 'phone sideways 844x390']]) {
  out.push(`\n== ${tag} ==`); console.log(`\n== ${tag} ==`);
  let p = await open(vp);
  ok(await p.evaluate(() => typeof startPiece === 'function' && typeof TUNING === 'object'), 'startPiece and TUNING exist');
  ok(await p.evaluate(() => document.querySelectorAll('canvas').length === 1), 'one canvas');
  ok(await p.evaluate(() => window.__ac === 0), 'no sound before the first tap');
  await p.waitForTimeout(2500);
  ok((await phase(p))[0] === 'scene' && (await phase(p))[1] === 0, 'nothing moves on by itself (2.5 s later, still picture 1)');
  ok((await strayYellow(p)).bad === 0, 'no stray yellow on picture 1', JSON.stringify(await strayYellow(p)));
  const sk = await btn(p, 'skip'); ok(sk && sk.h >= 44 && sk.w >= 44 && sk.x < vp.width / 2 && sk.y > vp.height / 2, 'SKIP is 44 px or more, in a bottom corner', JSON.stringify(sk && [sk.w, sk.h, sk.x, sk.y]));
  const nx = await btn(p, 'next'); ok(nx && nx.h >= 44 && nx.w >= 44, 'NEXT is 44 px or more', JSON.stringify(nx && [nx.w, nx.h]));
  ok(!overlap(sk, nx), 'SKIP and NEXT do not overlap');
  await p.keyboard.press('Space'); await p.keyboard.press('Enter'); ok((await phase(p))[1] === 0 && (await results(p)).length === 0, 'Space and Enter do nothing');
  await tapBtn(p, 'skip');
  let rs = await results(p); ok(rs.length === 1 && rs[0].won === false && rs[0].passed === true && rs[0].points === 0, 'SKIP on picture 1: onEnd once, { won:false, passed:true, points:0 }', JSON.stringify(rs));
  await p.waitForTimeout(300); await p.touchscreen.tap(5, 5); rs = await results(p); ok(rs.length === 1, 'onEnd only once after SKIP'); ok(p.errs.length === 0, 'no console errors', p.errs.join('|')); await p.close();

  // ---- the real clock, a real tap on NEXT: sound starts ----
  p = await open(vp);
  await tapBtn(p, 'next');
  ok(await p.evaluate(() => window.__ac >= 1), 'sound starts after the first tap');
  ok((await phase(p))[1] === 1, 'NEXT goes to picture 2');
  ok(await p.evaluate(() => __te.S.phase === 'scene'), 'still a picture (wordless: no bubbles, no text on the picture)');
  await p.close();

  // ---- every picture, with its tap reactions ----
  p = await open(vp); await p.evaluate(() => __te.manual(true));
  const tapAt = (id) => p.evaluate((id) => { const sc = TE_SCENES[__te.S.i], st = __te.U.st[__te.S.i]; const h = sc.hot(__te.U.sceneT, st).find(h => h.id === id); if (!h) return null; const before = __te.U.taps; __te.stageTap(h.x, h.y); return __te.U.taps - before; }, id);
  const hotIds = () => p.evaluate(() => TE_SCENES[__te.S.i].hot(__te.U.sceneT, __te.U.st[__te.S.i]).map(h => h.id));
  const names = ['Crater Row sing-along', 'Mops mops', 'crayon menu', 'Zip lands', 'night note'];
  for (let i = 0; i < 5; i++) {
    ok((await phase(p))[1] === i, `picture ${i + 1} (${names[i]}) is showing`);
    await adv(p, 4.2);
    const ids = await hotIds();
    ok(ids.length >= 1, `picture ${i + 1} has something to tap`, ids.join(','));
    const ev0 = await p.evaluate(() => JSON.stringify(__te.U.st[__te.S.i]).length);
    let reacted = 0; for (const id of ids) { reacted += (await tapAt(id)) || 0; await adv(p, 0.4); }
    ok(reacted >= 1, `picture ${i + 1}: tapping the hot spots reacts`, reacted);
    ok((await strayYellow(p)).bad === 0, `no stray yellow on picture ${i + 1}`, JSON.stringify(await strayYellow(p)));
    await adv(p, 8);
    ok((await phase(p))[1] === i && p.errs.length === 0, `picture ${i + 1} loops and waits (12 s later, nothing moved on)`, p.errs.join('|'));
    if (i < 4) await p.evaluate(() => __te.click('next'));
  }
  // THE END
  await p.evaluate(() => __te.click('next')); await adv(p, 1);
  ok((await phase(p))[0] === 'end', 'after picture 5, NEXT shows THE END');
  ok(!!(await btn(p, 'credits')), 'THE END has a CREDITS button');
  await adv(p, 20); ok((await phase(p))[0] === 'end', 'THE END waits for a tap (20 s)');
  await p.keyboard.press('Space'); await p.keyboard.press('Enter'); ok((await phase(p))[0] === 'end', 'Space and Enter do not skip THE END');
  ok((await strayYellow(p)).bad === 0, 'no stray yellow on THE END');
  // credits
  await p.evaluate(() => __te.click('credits')); await adv(p, 1);
  ok((await phase(p))[0] === 'credits', 'CREDITS starts the roll');
  const s0 = await p.evaluate(() => __te.S.scroll); await adv(p, 5); const s1 = await p.evaluate(() => __te.S.scroll);
  ok(s1 > s0 + 150, 'the credits roll upward by themselves', Math.round(s1 - s0) + ' px in 5 s');
  const pb = await btn(p, 'pause'); ok(pb && pb.h >= 44 && pb.w >= 44 && pb.x > vp.width / 2 && pb.y > vp.height / 2, 'PAUSE is 44 px or more, bottom right', JSON.stringify(pb && [pb.w, pb.h]));
  const sk2 = await btn(p, 'skip'); ok(sk2 && sk2.h >= 44 && sk2.x < vp.width / 2 && sk2.y > vp.height / 2 && !overlap(sk2, pb), 'SKIP stays in the bottom-left corner during the credits');
  await p.evaluate(() => __te.click('pause')); const s2 = await p.evaluate(() => __te.S.scroll); await adv(p, 3); const s3 = await p.evaluate(() => __te.S.scroll);
  ok(s3 === s2, 'PAUSE holds the credits still'); await p.evaluate(() => __te.click('pause')); await adv(p, 1);
  ok(await p.evaluate(() => __te.S.scroll) > s3, 'PLAY lets them roll again');
  // drag
  await p.evaluate(() => { __te.manual(false); });
  const before = await p.evaluate(() => __te.S.scroll);
  await p.mouse.move(vp.width / 2, vp.height * 0.5); await p.mouse.down(); await p.mouse.move(vp.width / 2, vp.height * 0.5 - 120, { steps: 5 }); const mid = await p.evaluate(() => __te.S.scroll); await p.mouse.up();
  ok(mid > before + 60, 'dragging up scrolls the credits forward', Math.round(mid - before) + ' px');
  await p.evaluate(() => __te.manual(true));
  ok((await strayYellow(p)).bad === 0, 'no stray yellow in the credits');
  const hasCast = await p.evaluate(() => CREDITS.some(c => c.t === 'cast' && c.who === 'guests') && CREDITS.some(c => c.t === 'cast' && c.who === 'zipship'));
  ok(hasCast, 'the cast list shows the guests and Zip\'s pretzel ship (Zip himself is never shown)');
  ok(await p.evaluate(() => CREDITS.some(c => /\[.*\]/.test(c.text || ''))), 'the credits have [BRACKET] placeholders Brian can fill in');
  // to the end
  await p.evaluate(() => { __te.fast(1 / 60, 60 * 400); __te.step(0, 1); });
  const ph = await phase(p); ok(ph[0] === 'final', 'when the credits finish the final card appears and waits', ph[0]);
  ok(!!(await btn(p, 'again')) && !!(await btn(p, 'back')), 'the final card has PLAY AGAIN and BACK TO THE STORY');
  const ag = await btn(p, 'again'), bk = await btn(p, 'back'); ok(ag.h >= 44 && bk.h >= 44 && !overlap(ag, bk), 'card buttons are 44 px or more and do not overlap', JSON.stringify([ag.h, bk.h]));
  await adv(p, 30); await p.keyboard.press('Space'); await p.keyboard.press('Enter'); ok((await phase(p))[0] === 'final' && (await results(p)).length === 0, 'the final card waits; Space and Enter do not skip it');
  ok(!(await btn(p, 'skip')), 'SKIP is replaced by the card buttons on the final card');
  await p.evaluate(() => __te.click('again')); await adv(p, 0.5);
  ok((await phase(p)).join() === 'scene,0', 'PLAY AGAIN goes back to picture 1');
  ok(p.errs.length === 0, 'no console errors in the whole run', p.errs.join('|'));
  await p.evaluate(() => { __te.click('next'); __te.click('next'); __te.click('next'); __te.click('next'); __te.click('next'); __te.click('credits'); __te.fast(1 / 60, 60 * 400); __te.step(0, 1); });
  await p.evaluate(() => __te.click('back')); rs = await results(p);
  ok(rs.length === 1 && rs[0].won === true && rs[0].passed === true && rs[0].points === 0, 'BACK TO THE STORY: onEnd once, { won:true, passed:true, points }', JSON.stringify(rs));
  await p.close();

  // ---- SKIP at every phase ----
  for (const [name, setup] of [['picture 3', () => { __te.click('next'); __te.click('next'); }], ['THE END', () => { for (let i = 0; i < 5; i++) __te.click('next'); }], ['the credits', () => { for (let i = 0; i < 5; i++) __te.click('next'); __te.click('credits'); }]]) {
    p = await open(vp); await p.evaluate(() => __te.manual(true)); await p.evaluate(setup); await adv(p, 1);
    await tapBtn(p, 'skip'); rs = await results(p);
    ok(rs.length === 1 && rs[0].won === false && rs[0].passed === true && rs[0].points === 0, `SKIP during ${name}: onEnd once, { won:false, passed:true, points:0 }`, JSON.stringify(rs)); await p.close();
  }

  // ---- text size ----
  p = await open(vp); await p.evaluate(() => __te.manual(true));
  let mn = 99; for (const act of [() => 0, () => __te.click('next'), () => __te.click('next'), () => __te.click('next'), () => __te.click('next'), () => __te.click('next'), () => __te.click('credits'), () => __te.fast(1 / 60, 60 * 400)]) { await p.evaluate(act); await adv(p, 0.3); mn = Math.min(mn, await p.evaluate(() => __te.U.textMin)); }
  ok(mn >= 14, 'all text is 14 px or bigger', mn); await p.close();

  // ---- the real clock: credits really roll and the card really arrives ----
  p = await open(vp); await p.evaluate(() => { for (let i = 0; i < 5; i++) __te.click('next'); __te.click('credits'); });
  await p.waitForTimeout(1500); const rr = await p.evaluate(() => __te.S.scroll); await p.waitForTimeout(1000);
  ok(await p.evaluate((a) => __te.S.scroll > a + 20, rr), 'on the real clock the credits roll at a readable speed');
  await p.close();
}

// ---- layout: portrait fills, landscape has a side panel ----
{
  const p = await open({ width: 390, height: 844 }); const L = await p.evaluate(() => ({ fa: __te.L.fa, next: __te.L.next }));
  ok(L.fa.h > 600 && L.fa.w === 390, 'portrait: the picture fills the screen above the controls', JSON.stringify(L.fa)); await p.close();
  const q = await open({ width: 844, height: 390 }); const L2 = await q.evaluate(() => ({ fa: __te.L.fa, next: __te.L.next }));
  ok(L2.next.x > L2.fa.w, 'sideways: NEXT sits in the side panel, not on the picture', JSON.stringify([L2.fa.w, L2.next.x])); await q.close();
}
await b.close();
const sum = `\n${pass} passed, ${fail} failed`; console.log(sum); out.push(sum); fs.writeFileSync(new URL('./results.txt', import.meta.url), out.join('\n') + '\n');
process.exit(fail ? 1 : 0);
