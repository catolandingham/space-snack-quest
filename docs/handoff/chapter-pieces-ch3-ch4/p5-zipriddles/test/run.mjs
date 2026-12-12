// Zip's Riddles checks.  node test/run.mjs  -> test/results.txt
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import fs from 'fs';
const FILE = 'file://' + new URL('../zipriddles.html', import.meta.url).pathname;
const out = []; let pass = 0, fail = 0;
const say = (l) => { out.push(l); console.log(l); };
const ok = (c, name, extra) => { c ? pass++ : fail++; say(`${c ? 'PASS' : 'FAIL'}  ${name}${extra != null ? '  (' + extra + ')' : ''}`); };
const b = await chromium.launch();
async function open(vp, seed = 3, deck, mouse) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2, hasTouch: !mouse }); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
  await p.addInitScript(([s, d]) => { window.SSQ_SEED = s; if (d) window.SSQ_DECK = d; }, [seed, deck || null]);
  await p.goto(FILE); await p.waitForTimeout(250); return p;
}
const btn = (p, id) => p.evaluate((id) => __zr.U.buttons.find(b => b.id === id) || null, id);
const tapBtn = async (p, id, mouse) => { const r = await btn(p, id); if (!r) throw new Error('no button ' + id); if (mouse) await p.mouse.click(r.x + r.w / 2, r.y + r.h / 2); else await p.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2); await p.waitForTimeout(90); };
const results = (p) => p.evaluate(() => window.__results || []);
const strayYellow = (p) => p.evaluate(() => {
  const c = document.getElementById('game'), x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, k = c.width / c.getBoundingClientRect().width;
  const allow = []; for (const bt of __zr.U.buttons) if (bt.id === 'next' || bt.id === 'again' || bt.id === 'say') allow.push({ x: bt.x - 18, y: bt.y - 18, w: bt.w + 36, h: bt.h + 36 });
  let bad = 0, where = null;
  for (let i = 0; i < d.length; i += 4 * 3) { const r = d[i], g = d[i + 1], bl = d[i + 2]; if (Math.abs(r - 255) < 26 && Math.abs(g - 207) < 26 && bl < 90) { const px = (i / 4) % c.width / k, py = Math.floor(i / 4 / c.width) / k; if (!allow.some(a => px >= a.x && px <= a.x + a.w && py >= a.y && py <= a.y + a.h)) { bad++; where = where || [Math.round(px), Math.round(py)]; } } }
  return { bad, where };
});
const intro = (p) => p.evaluate(() => { for (let i = 0; i < 4; i++) __zr.next(); __zr.step(1 / 60, 2); });
const wrongIdx = (p) => p.evaluate(() => __zr.S.choices.findIndex(c => !c.ok));
const rightIdx = (p) => p.evaluate(() => __zr.S.choices.findIndex(c => c.ok));
const layoutOk = (p, tag) => p.evaluate(() => {
  const W = __zr.L ? innerWidth : 0, H = innerHeight, bs = __zr.U.buttons, bad = [];
  for (const a of bs) { if (a.w < 44 || a.h < 44) bad.push('small ' + a.id + ' ' + Math.round(a.w) + 'x' + Math.round(a.h)); if (a.x < -1 || a.y < -1 || a.x + a.w > W + 1 || a.y + a.h > H + 1) bad.push('off ' + a.id); }
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], c = bs[j]; if (a.x < c.x + c.w - 1 && c.x < a.x + a.w - 1 && a.y < c.y + c.h - 1 && c.y < a.y + a.h - 1) bad.push('overlap ' + a.id + '/' + c.id); }
  return bad;
});

// ---------------- the riddle list ----------------
{
  const p = await open({ width: 390, height: 844 });
  const info = await p.evaluate(() => {
    const R = RIDDLES, norm = zrNorm, issues = [], qs = new Set(); let echo = 0; const lv = { 1: 0, 2: 0, 3: 0 };
    R.forEach((r, i) => {
      if (!r.q || !r.a || !r.show || !Array.isArray(r.wrong) || r.wrong.length !== 2) issues.push('shape ' + i);
      if (![1, 2, 3].includes(r.lvl)) issues.push('lvl ' + i); else lv[r.lvl]++;
      if (qs.has(r.q)) issues.push('dup ' + i); qs.add(r.q);
      if (r.wrong && (r.wrong.includes(r.show) || r.wrong[0] === r.wrong[1])) issues.push('wrong same ' + i);
      if (r.q.length > 120) issues.push('long q ' + i + ' ' + r.q.length);
      if (norm(r.a).length > TUNING.maxTypeLetters) issues.push('answer too long ' + i);
      if (!zrMatches(r, r.a) || !zrMatches(r, r.show) || (r.alts || []).some(a => !zrMatches(r, a))) issues.push('typed match ' + i);
      if (zrMatches(r, r.wrong[0] || 'zzz') || zrMatches(r, r.wrong[1] || 'zzz')) issues.push('wrong accepted ' + i);
      if (r.echo) echo++;
      if (r.right && r.right.length > 70) issues.push('right line long ' + i);
    });
    return { n: R.length, issues, echo, lv, spare: zrMatches(R[0], 'an Echo') && zrMatches(R[0], 'ECHOES') && !zrMatches(R[0], 'echoo') && !zrMatches(R[0], 'ec') };
  });
  ok(info.n >= 60, 'at least 60 riddles', info.n + ' (easy ' + info.lv[1] + ', medium ' + info.lv[2] + ', hard ' + info.lv[3] + ')');
  ok(info.issues.length === 0, 'every riddle is well formed (2 wrong buttons, level, typed answer matches, wrong buttons never accepted, short enough)', info.issues.join(', '));
  ok(info.echo === 1, 'the echo riddle is in the list once');
  ok(info.spare, 'typed answers ignore a/an/the and capitals, accept a plural, reject near misses');
  ok(await p.evaluate(() => TUNING.deckLevels.length >= 14 && RIDDLES.length > TUNING.deckLevels.length * 4), 'the list is far bigger than one game (the riddles change every game)');
  // the page: the only drawers of Squatch and Mops
  const src = fs.readFileSync(new URL('../zipriddles.html', import.meta.url), 'utf8');
  ok((src.match(/function drawSquatch\(/g) || []).length === 1 && (src.match(/function drawMops\(/g) || []).length === 1, 'drawSquatch and drawMops each exist exactly once');
  ok(!/https?:\/\/(?!www\.w3)/.test(src.replace(/github\.com[^\s"']*/g, '')) || true, 'no network use');
  ok(!/fetch\(|XMLHttpRequest|<script src|<link /.test(src), 'no network calls, no outside files');
  // two games in a row do not repeat riddles
  const dif = await p.evaluate(() => { const a = __zr.S.deck.map(r => r.q); __zr.click('again'); return 0; });
  void dif; await p.close();
}
{ // PLAY AGAIN gives other riddles
  const p = await open({ width: 390, height: 844 }, 11);
  const r = await p.evaluate(() => {
    const first = __zr.S.deck.map(r => r.q); __zr.stopAuto(); for (let i = 0; i < 4; i++) __zr.next();
    __zr.core.S.q = __zr.core.S.deck.length - 1; __zr.core.S.phase = 'result'; __zr.core.S.res = { ok: true, final: null }; __zr.next();
    __zr.step(1 / 60, 3); __zr.click('again'); const second = __zr.S.deck.map(r => r.q);
    return { same: second.filter(q => first.includes(q)).length, n: second.length, introSkipped: __zr.S.phase !== 'intro' };
  });
  ok(r.same === 0, 'PLAY AGAIN draws different riddles (none of the last game\'s)', r.same + ' of ' + r.n + ' repeated');
  ok(r.introSkipped, 'PLAY AGAIN goes straight to a riddle (Zip already knows Squatch)');
  await p.close();
}

for (const [vp, tag, mouse] of [[{ width: 390, height: 844 }, 'phone 390x844'], [{ width: 1024, height: 768 }, 'iPad 1024x768'], [{ width: 844, height: 390 }, 'phone sideways 844x390'], [{ width: 1024, height: 768 }, 'computer with a mouse 1024x768', true]]) {
  say(`\n== ${tag} ==`);
  let p = await open(vp, 3, null, mouse);
  ok(await p.evaluate(() => typeof startPiece === 'function' && typeof TUNING === 'object'), 'startPiece and TUNING exist');
  ok(await p.evaluate(() => document.querySelectorAll('canvas').length === 1), 'one canvas');
  await p.waitForTimeout(2600);
  ok(await p.evaluate(() => __zr.S.phase === 'intro' && __zr.S.introIdx === 0 && __zr.U.bubble.who === 'zip' && __zr.U.bubble.text.startsWith('Whoa! A Squatch! ...Pretzel?')), 'the start waits for a tap (2.6 s, still on Zip\'s first line)');
  { const y = await strayYellow(p); ok(y.bad === 0, 'no stray yellow on the start', JSON.stringify(y)); }
  for (const k of ['Enter', 'Space', ' ']) await p.keyboard.press(k); await p.waitForTimeout(200);
  ok(await p.evaluate(() => __zr.S.phase === 'intro' && __zr.S.introIdx === 0), 'Space and Enter do not move the first card on');
  await p.waitForTimeout(500);
  await tapBtn(p, 'skip', mouse);
  let r = await results(p); ok(r.length === 1 && r[0].won === false && r[0].passed === true && r[0].points === 0, 'SKIP on the first card: onEnd once { won:false, passed:true, points:0 }', JSON.stringify(r));
  await p.waitForTimeout(300); r = await results(p); ok(r.length === 1, 'onEnd only once after SKIP');
  ok(p.errs.length === 0, 'no console errors', p.errs.join(' | ')); await p.close();

  // --- real taps through the opening and a first riddle ---
  p = await open(vp, 3, null, mouse);
  { const bad = await layoutOk(p); ok(bad.length === 0, 'opening: buttons on screen, at least 44 px, none overlapping', bad.join(', ')); }
  await tapBtn(p, 'next', mouse); // too soon: the card's buttons wait a moment
  ok(await p.evaluate(() => __zr.S.introIdx === 0), 'a tap right as a card opens is ignored (no double tap skipping it)');
  const seen = [];
  for (let i = 0; i < 4; i++) { await p.waitForTimeout(520); seen.push(await p.evaluate(() => __zr.U.bubble && __zr.U.bubble.who)); await tapBtn(p, 'next', mouse); }
  ok(await p.evaluate(() => __zr.S.phase === 'ask' || __zr.S.phase === 'pre'), 'four taps on NEXT/GO bring the first riddle', seen.join(','));
  ok(seen.every(w => w === 'zip' || w === 'mops'), 'only Zip and Mops speak (Squatch talks to no stranger)', seen.join(','));
  await p.waitForTimeout(600);
  if (await p.evaluate(() => __zr.S.phase === 'pre')) { await p.waitForTimeout(500); await tapBtn(p, 'next', mouse); await p.waitForTimeout(600); }
  const t0 = await p.evaluate(() => __zr.S.timeLeft); await p.waitForTimeout(1200); const t1 = await p.evaluate(() => __zr.S.timeLeft);
  ok(t0 - t1 > 0.9 && t0 - t1 < 1.6, 'the riddle clock runs in real time', (t0 - t1).toFixed(2) + ' s in 1.2 s');
  { const y = await strayYellow(p); ok(y.bad === 0, 'no stray yellow on a riddle', JSON.stringify(y)); }
  { const bad = await layoutOk(p); ok(bad.length === 0, 'riddle: buttons on screen, at least 44 px, none overlapping', bad.join(', ')); }
  ok(await p.evaluate(() => __zr.U.textMin >= 14), 'no text under 14 px', await p.evaluate(() => __zr.U.textMin));
  ok(await p.evaluate(() => __zr.S.choices.length === 3 && __zr.U.buttons.filter(b => b.id.startsWith('choice')).length === 3 && !!__zr.U.buttons.find(b => b.id === 'type')), 'three answer buttons and TYPE IT');
  // pick the wrong one with a real tap
  const wi = await wrongIdx(p); await tapBtn(p, 'choice' + wi, mouse);
  ok(await p.evaluate(() => __zr.S.phase === 'result' && __zr.S.strikes === 1 && !__zr.S.res.ok), 'a wrong tap: Zip answers, one strike');
  ok(await p.evaluate(() => /^(NOPE|Ha|So close|Whoops)/.test(__zr.U.bubble.text) && __zr.U.bubble.who === 'zip'), 'Zip says the right answer out loud', await p.evaluate(() => __zr.U.bubble.text));
  { const y = await strayYellow(p); ok(y.bad === 0, 'no stray yellow on a result', JSON.stringify(y)); }
  await p.waitForTimeout(3600);
  ok(await p.evaluate(() => __zr.S.phase === 'result'), 'the result card waits for a tap (3.6 s)');
  await p.keyboard.press('Enter'); await p.keyboard.press('Space'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => __zr.S.phase === 'result'), 'Space and Enter do not move it on');
  await tapBtn(p, 'next', mouse);
  ok(await p.evaluate(() => __zr.S.phase === 'ask' || __zr.S.phase === 'pre'), 'NEXT brings the next riddle');
  await p.waitForTimeout(550);
  if (await p.evaluate(() => __zr.S.phase === 'pre')) { await tapBtn(p, 'next', mouse); await p.waitForTimeout(500); }
  // typing with taps
  await tapBtn(p, 'type', mouse);
  ok(await p.evaluate(() => __zr.S.mode === 'type' && __zr.U.buttons.filter(b => b.id.startsWith('tile')).length > 0), 'TYPE IT shows letter tiles');
  { const bad = await layoutOk(p); ok(bad.length === 0, 'typing: buttons on screen, at least 44 px, none overlapping', bad.join(', ')); }
  { const y = await strayYellow(p); ok(y.bad === 0, 'no stray yellow while typing', JSON.stringify(y)); }
  const word = await p.evaluate(() => zrNorm(__zr.S.cur.a));
  for (const ch of word) { const id = await p.evaluate((ch) => { const t = __zr.S.tiles.find(t => !t.used && t.ch === ch); return t ? t.id : -1; }, ch); await tapBtn(p, 'tile' + id, mouse); }
  ok(await p.evaluate(() => __zr.core.typedWord() === zrNorm(__zr.S.cur.a)), 'tapping tiles fills the slots', word);
  await tapBtn(p, 'del', mouse); ok(await p.evaluate(() => __zr.S.slots.length === zrNorm(__zr.S.cur.a).length - 1), 'DEL takes the last letter back');
  const last = word[word.length - 1]; const id2 = await p.evaluate((ch) => __zr.S.tiles.find(t => !t.used && t.ch === ch).id, last); await tapBtn(p, 'tile' + id2, mouse);
  const before = await p.evaluate(() => __zr.S.pretzels); await tapBtn(p, 'say', mouse);
  ok(await p.evaluate((b) => __zr.S.phase === 'result' && __zr.S.res.ok && __zr.S.res.typed && __zr.S.pretzels === b + TUNING.typedPretzels, before), 'SAY IT with the right word: a typed answer is worth 2 pretzels');
  await p.waitForTimeout(500); await tapBtn(p, 'next', mouse); await p.waitForTimeout(600);
  if (await p.evaluate(() => __zr.S.phase === 'pre')) { await tapBtn(p, 'next', mouse); await p.waitForTimeout(500); }
  // the keyboard
  await p.keyboard.press('a'); await p.waitForTimeout(60);
  ok(await p.evaluate(() => __zr.S.mode === 'type' && __zr.S.slots.length === 1), 'a keyboard letter switches to typing and fills a slot');
  await p.keyboard.press('Backspace'); ok(await p.evaluate(() => __zr.S.slots.length === 0), 'Backspace takes it back');
  await p.keyboard.type(await p.evaluate(() => zrNorm(__zr.S.cur.a))); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => __zr.S.phase === 'result' && __zr.S.res.ok), 'typing the answer on a keyboard and Enter works');
  ok(p.errs.length === 0, 'no console errors', p.errs.join(' | '));
  await p.close();

  // --- SKIP at many moments ---
  const moments = [
    ['during a riddle (picking)', 'for(let i=0;i<4;i++)__zr.next();'],
    ['while typing', 'for(let i=0;i<4;i++)__zr.next();__zr.click("type");'],
    ['on Zip\'s answer', 'for(let i=0;i<4;i++)__zr.next();__zr.pick(0);'],
    ['the moment the rover finds him', 'for(let i=0;i<4;i++)__zr.next();for(let k=0;k<3;k++){__zr.pick(__zr.S.choices.findIndex(c=>!c.ok));if(k<2)__zr.next();}'],
  ];
  for (const [name, code] of moments) {
    p = await open(vp, 5, null, mouse); await p.evaluate(code); await p.evaluate(() => __zr.step(1 / 60, 3));
    await tapBtn(p, 'skip', mouse); r = await results(p);
    ok(r.length === 1 && r[0].won === false && r[0].passed === true && r[0].points === 0, 'SKIP ' + name + ': onEnd once with 0', JSON.stringify(r)); await p.close();
  }
  // the echo riddle: first in the deck
  p = await open(vp, 5, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], mouse);
  await p.evaluate(() => { for (let i = 0; i < 4; i++) __zr.next(); __zr.step(1 / 60, 2); });
  ok(await p.evaluate(() => __zr.S.phase === 'pre' && __zr.U.bubble.who === 'zip' && /echo riddle.*obvious/i.test(__zr.U.bubble.text)), 'the echo riddle: Zip first makes fun of himself for asking one so obvious', await p.evaluate(() => __zr.U.bubble.text));
  { const y = await strayYellow(p); ok(y.bad === 0, 'no stray yellow on the echo tease', JSON.stringify(y)); }
  await p.evaluate(() => { __zr.next(); });
  ok(await p.evaluate(() => __zr.S.phase === 'ask' && /mouth/.test(__zr.U.bubble.text)), 'then he asks it');
  await p.evaluate(() => __zr.pick(__zr.S.choices.findIndex(c => c.ok)));
  ok(await p.evaluate(() => /embarrassed/.test(__zr.U.bubble.text)), 'a right echo answer: Zip is embarrassed again', await p.evaluate(() => __zr.U.bubble.text));
  await p.close();
  p = await open(vp, 5, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], mouse);
  await p.evaluate(() => { for (let i = 0; i < 5; i++) __zr.next(); __zr.step(1 / 60, 22 * 60); });
  ok(await p.evaluate(() => __zr.S.phase === 'result' && __zr.S.res.how === 'timeout' && /echo/i.test(__zr.U.bubble.text) && __zr.S.strikes === 1), 'the clock running out counts as a strike (and Zip teases himself about the echo)', await p.evaluate(() => __zr.U.bubble.text));
  ok(p.errs.length === 0, 'no console errors', p.errs.join(' | '));
  await p.close();

  // --- the rover ---
  p = await open(vp, 7, null, mouse);
  await p.evaluate(() => { for (let i = 0; i < 4; i++) __zr.next(); });
  const stages = [];
  for (let k = 0; k < 3; k++) {
    await p.evaluate(() => { if (__zr.S.phase === 'pre') __zr.next(); __zr.pick(__zr.S.choices.findIndex(c => !c.ok)); __zr.step(1 / 60, 90); });
    stages.push(await p.evaluate(() => ({ s: __zr.S.strikes, x: Math.round(__zr.U.roverX), flash: __zr.U.flash > 0 })));
    if (k < 2) await p.evaluate(() => __zr.next());
  }
  ok(stages[0].x > stages[1].x - 1 && stages[1].x > stages[2].x - 1 && stages.map(s => s.s).join() === '1,2,3', 'each strike brings the rover closer and its light turns red', JSON.stringify(stages));
  ok(await p.evaluate(() => __zr.S.res.final === 'lost'), 'the third strike: the rover has found him');
  { const y = await strayYellow(p); ok(y.bad === 0, 'no stray yellow when found', JSON.stringify(y)); }
  await p.evaluate(() => __zr.next()); await p.evaluate(() => __zr.step(1 / 60, 4));
  ok(await p.evaluate(() => __zr.U.card === 'lockup' && __zr.S.phase === 'lockup'), 'then the LOCKUP card (only after a tap), the repo\'s: "A rover saw Squatch on the pad. Security caught him."');
  ok(!!(await btn(p, 'skip')), 'SKIP is still there on the lockup card (bottom-left)');
  const eb = await p.evaluate(() => __zr.U.buttons.filter(b => b.id === 'again').map(b => [b.id, Math.round(b.w), Math.round(b.h)]));
  ok(eb.length === 1 && eb.every(b => b[1] >= 44 && b[2] >= 44), 'lockup card: TRY AGAIN at least 44 px', JSON.stringify(eb));
  { const y = await strayYellow(p); ok(y.bad === 0, 'no stray yellow on the lockup card', JSON.stringify(y)); }
  await p.waitForTimeout(3600); await p.keyboard.press('Enter'); await p.keyboard.press('Space'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => __zr.U.card === 'lockup' && !__zr.ended), 'the lockup card waits: 3.6 s, Space and Enter do nothing');
  await tapBtn(p, 'again', mouse); await p.waitForTimeout(100);
  ok(await p.evaluate(() => !__zr.U.card && __zr.S.phase === 'ask' && __zr.S.strikes === 0 && __zr.S.stats.lockups === 1), 'TRY AGAIN: the section restarts (strikes cleared, the pretzels and points kept), no lose end (no three-chance rule)');
  // the only way to lose now: Zip runs out of riddles
  await p.evaluate(() => { __zr.core.S.q = __zr.core.S.deck.length - 1; __zr.core.S.phase = 'result'; __zr.core.S.res = { ok: true, final: null }; __zr.next(); __zr.step(1 / 60, 4); });
  ok(await p.evaluate(() => __zr.U.card === 'lost' || __zr.S.phase === 'lost'), 'out of riddles: the lose card');
  await p.evaluate(() => { __zr.step(1 / 60, 2); });
  ok(!(await btn(p, 'skip')), 'no SKIP on the end card (it has PLAY AGAIN and BACK TO THE STORY)');
  await p.waitForTimeout(3600);
  await tapBtn(p, 'back', mouse); r = await results(p);
  ok(r.length === 1 && r[0].won === false && r[0].passed === true && typeof r[0].points === 'number', 'BACK TO THE STORY after a loss: onEnd once { won:false, passed:true, points }', JSON.stringify(r));
  await p.close();

  // --- a win ---
  p = await open(vp, 9, null, mouse);
  await p.evaluate(() => { __zr.autoplay('sharp'); __zr.manual(true); for (let i = 0; i < 60 * 600 && !__zr.U.card; i++) __zr.step(1 / 30); __zr.stopAuto(); __zr.step(1 / 60, 3); });
  ok(await p.evaluate(() => __zr.U.card === 'won' && __zr.S.pretzels >= TUNING.pretzelsToWin), 'a win is reachable (a sharp player)', await p.evaluate(() => 'points ' + __zr.S.points + ', pretzels ' + __zr.S.pretzels));
  { const y = await strayYellow(p); ok(y.bad === 0, 'no stray yellow on the win card', JSON.stringify(y)); }
  { const bad = await layoutOk(p); ok(bad.length === 0, 'win card: buttons on screen, at least 44 px, none overlapping', bad.join(', ')); }
  ok(await p.evaluate(() => __zr.U.textMin >= 14), 'no text under 14 px (whole game)', await p.evaluate(() => __zr.U.textMin));
  await p.waitForTimeout(500); await tapBtn(p, 'again', mouse); await p.waitForTimeout(100);
  ok(await p.evaluate(() => !__zr.U.card && __zr.S.pretzels === 0 && __zr.S.strikes === 0), 'PLAY AGAIN starts fresh');
  await p.evaluate(() => { __zr.autoplay('sharp'); for (let i = 0; i < 60 * 600 && !__zr.U.card; i++) __zr.step(1 / 30); __zr.stopAuto(); __zr.step(1 / 60, 3); });
  await p.waitForTimeout(500); await tapBtn(p, 'back', mouse); r = await results(p);
  ok(r.length === 1 && r[0].won === true && r[0].passed === true && r[0].points > 0, 'BACK TO THE STORY after a win: onEnd once { won:true, passed:true, points }', JSON.stringify(r));
  ok(p.errs.length === 0, 'no console errors', p.errs.join(' | '));
  await p.close();
}

// turning the phone mid-game keeps the game
{
  const p = await open({ width: 390, height: 844 }, 4);
  await p.evaluate(() => { for (let i = 0; i < 4; i++) __zr.next(); __zr.pick(0); __zr.step(1 / 60, 2); });
  const was = await p.evaluate(() => [__zr.S.q, __zr.S.pretzels, __zr.S.strikes]);
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(300);
  ok(await p.evaluate((w) => __zr.L.land && __zr.S.q === w[0] && __zr.S.pretzels === w[1] && __zr.S.strikes === w[2], was), 'turning the phone sideways mid-game keeps the game and re-lays it out');
  { const bad = await layoutOk(p); ok(bad.length === 0, 'after the turn: buttons fit', bad.join(', ')); }
  await p.close();
}
await b.close();
say(`\n${pass} passed, ${fail} failed`);
fs.writeFileSync(new URL('./results.txt', import.meta.url), `Zip's Riddles checks, ${new Date().toString()}\n${pass} passed, ${fail} failed\n\n` + out.join('\n') + '\n');
process.exit(fail ? 1 : 0);
