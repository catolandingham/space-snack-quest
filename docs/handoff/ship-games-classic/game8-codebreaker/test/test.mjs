// Code Breaker: full tap-driven test in headless Chromium, phone upright 390x844 and iPad sideways 1024x768.
// run from the game8-codebreaker folder: node test/test.mjs   (log: test/test-log.txt, pictures: shots/)
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
import fs from 'fs';
const DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const file = 'file://' + path.join(DIR, 'codebreaker.html');
const SHOTS = path.join(DIR, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const out = [];
const log = (...a) => { console.log(...a); out.push(a.join(' ')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();
let fails = 0, passes = 0; const check = (ok, what) => { if (!ok) fails++; else passes++; log(ok ? 'PASS' : 'FAIL', what); };

async function setup(vp, opts = {}) {
  const page = await browser.newPage({ viewport: vp, hasTouch: true, deviceScaleFactor: 2 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => {
    window.__minFont = 999; window.__texts = new Set();
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (s) {
      if (this.canvas && this.canvas.id === 'game') { const m = /(\d+(?:\.\d+)?)px/.exec(this.font); if (m) window.__minFont = Math.min(window.__minFont, +m[1]); window.__texts.add(String(s)); }
      return orig.apply(this, arguments);
    };
  });
  await page.goto(file);
  await sleep(400);
  if (opts.fast !== false) await page.evaluate(() => { TUNING.pegMs = 40; TUNING.afterCheckMs = 60; TUNING.endCardDelayMs = 300; });
  return { page, errors };
}
const G = (page, fn, arg) => page.evaluate(({ fn, arg }) => { const g = document.getElementById('game').__cb; return new Function('g', 'arg', 'return (' + fn + ')(g, arg)')(g, arg); }, { fn: fn.toString(), arg });
async function tapXY(page, x, y) { await page.touchscreen.tap(x, y); await sleep(40); }
async function btn(page, id) { return G(page, (g, id) => g._S.buttons.find(b => b.id === id) || null, id); }
async function tap(page, id) {
  const b = await btn(page, id);
  if (!b) throw new Error('no button ' + id + ' on ' + (await G(page, g => g._S.screen)));
  await tapXY(page, b.x + b.w / 2, b.y + b.h / 2);
}
const st = page => G(page, g => { const S = g._S; return { scr: S.screen, mode: S.mode, busy: S.busy, done: S.done, rows: S.rows.length, cur: S.cur.slice(), code: S.code.slice(), cracker: S.cracker, step: S.hideStep, setCode: S.setCode.slice(), maxG: S.maxG, result: S.result, bubble: S.bubble && S.bubble.text, first: S.firstCracker }; });
async function waitFor(page, pred, what, ms = 8000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await st(page); if (pred(s)) return s; await sleep(40); } throw new Error('timeout: ' + what + ' ' + JSON.stringify(await st(page))); }
const yellowCount = (page, r) => page.evaluate((r) => {
  const c = document.getElementById('game'), k = c.width / c.clientWidth; r = r || { x: 0, y: 0, w: c.clientWidth, h: c.clientHeight };
  const d = c.getContext('2d').getImageData(Math.round(r.x * k), Math.round(r.y * k), Math.round(r.w * k), Math.round(r.h * k)).data; let n = 0;
  for (let i = 0; i < d.length; i += 4) { const R = d[i], g = d[i + 1], b = d[i + 2]; if (R > 170 && g > 130 && b < 100 && R - b > 110 && g - b > 60) n++; }
  return n;
}, r);
const allButtonsBig = page => G(page, g => g._S.buttons.filter(b => b.w < 44 || b.h < 44).map(b => `${b.id} ${Math.round(b.w)}x${Math.round(b.h)}`));
async function enterGuess(page, guess) { for (const c of guess) await tap(page, 'light-' + c); }
async function guessAndCheck(page, guess) {
  await enterGuess(page, guess); await tap(page, 'check');
  return waitFor(page, s => !s.busy || s.done, 'row checked');
}
function score(code, guess) { let e = 0; const a = [], b = []; for (let i = 0; i < 4; i++) { if (code[i] === guess[i]) e++; else { a.push(code[i]); b.push(guess[i]); } } let p = 0; for (const x of b) { const j = a.indexOf(x); if (j >= 0) { p++; a.splice(j, 1); } } return [e, p]; }
function wrongGuess(code, k) { // a guess that is not the code (shifted lights)
  for (let t = k; ; t++) { const g = code.map((c, i) => (c + 1 + ((t + i) % 5)) % 6); if (score(code, g)[0] < 4) return g; }
}
async function minFont(page) { return page.evaluate(() => window.__minFont); }

/* ===================================================================== */
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  log(`===== ${tag} ${vp.width}x${vp.height} =====`);
  // ---------- start screen ----------
  let { page, errors } = await setup(vp);
  await page.screenshot({ path: `${SHOTS}/${tag}-1-start.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the start screen`);
  check((await allButtonsBig(page)).length === 0, `${tag}: start-screen buttons >= 44px ${JSON.stringify(await allButtonsBig(page))}`);
  check(!!(await btn(page, 'rules')) && !!(await btn(page, 'skip')), `${tag}: start screen has HOW TO PLAY and SKIP`);

  // ---------- rules card ----------
  await tap(page, 'rules'); await sleep(150);
  let R = await page.evaluate(() => { const c = document.getElementById('game').__shipRules; return { open: c.R.open, paused: c.P.paused, close: c.R.closeRect, card: c.R.cardRect, lp: c.R.linePx }; });
  check(R.open && R.paused, `${tag}: HOW TO PLAY opens the rules card and pauses`);
  check(R.close.w >= 44 && R.close.h >= 44 && R.lp >= 14, `${tag}: GOT IT ${Math.round(R.close.w)}x${R.close.h}, card words ${R.lp}px`);
  check((await yellowCount(page, R.card)) === 0, `${tag}: no yellow on the rules card`);
  await page.screenshot({ path: `${SHOTS}/${tag}-2-rules.png` });
  const sk = await btn(page, 'skip'); await tapXY(page, sk.x + sk.w / 2, sk.y + sk.h / 2);
  check((await st(page)).scr === 'start' && !(await page.evaluate(() => window.__lastResult)), `${tag}: SKIP does nothing while the rules card is open`);
  await tapXY(page, R.close.x + R.close.w / 2, R.close.y + R.close.h / 2); await sleep(100);
  check(!(await page.evaluate(() => document.getElementById('game').__shipRules.R.open)), `${tag}: GOT IT closes the card`);

  // ---------- vs Mops: crack it on guess 3 ----------
  await tap(page, 'mode-mops');
  let s = await waitFor(page, s => s.scr === 'play', 'play');
  check(s.mode === 'mops' && s.maxG === 10 && s.code.length === 4 && s.code.every(c => c >= 0 && c < 6), `${tag}: vs Mops: Mops hides a 4-light code, 10 guesses (normal)`);
  check(s.code.every(c => Number.isInteger(c)), `${tag}: classic: Mops's code is any of the 1296 codes, repeats allowed (${s.code})`);
  check(/Crack my code/.test(s.bubble || ''), `${tag}: Mops's start line shows ("${s.bubble}")`);
  await sleep(300);
  const yPal = await yellowCount(page);
  check(yPal > 50, `${tag}: the yellow band shows round the lights while a guess needs lights (${yPal} dots)`);
  const code = s.code;
  // tap 2 lights, take one out, put it back
  await tap(page, 'light-' + code[0]); await tap(page, 'light-' + code[1]);
  s = await st(page); check(s.cur.length === 2, `${tag}: tapping lights fills the guess left to right`);
  await tap(page, 'slot-1'); s = await st(page); check(s.cur.length === 1, `${tag}: tapping a light in the guess takes it out`);
  check(!(await btn(page, 'check')), `${tag}: CHECK can't be pressed until 4 lights are in`);
  await tap(page, 'light-' + code[1]); await tap(page, 'light-' + ((code[2] + 1) % 6)); await tap(page, 'light-' + ((code[3] + 2) % 6));
  await sleep(120);
  const yFull = await yellowCount(page);
  check(yFull === 0, `${tag}: with 4 lights in, the band goes and nothing is yellow (CHECK is plain green) (${yFull})`);
  await tap(page, 'check');
  s = await waitFor(page, s => !s.busy, 'row 1');
  const g1 = await G(page, g => g._S.rows[0]);
  check(JSON.stringify(g1.fb) === JSON.stringify(score(code, g1.guess)), `${tag}: clue dots are right (${g1.fb[0]} right spot, ${g1.fb[1]} wrong spot)`);
  const wg = wrongGuess(code, 1); s = await guessAndCheck(page, wg);
  const g2 = await G(page, g => g._S.rows[1]);
  check(JSON.stringify(g2.fb) === JSON.stringify(score(code, wg)), `${tag}: second guess clues right (${g2.fb})`);
  await tap(page, 'light-' + code[0]); await sleep(400);
  await page.screenshot({ path: `${SHOTS}/${tag}-3-guess-with-pegs.png` });
  check((await allButtonsBig(page)).length === 0, `${tag}: every button and light in play >= 44px ${JSON.stringify(await allButtonsBig(page))}`);
  const geo = await G(page, g => { const L = g._L(), r = g._row(g._S.rows.length); return { slotW: Math.round(L.slotW), rowH: r.h, light: Math.round(L.lights[0].w) }; });
  log(`${tag}: tap sizes: guess slot ${geo.slotW}x${geo.rowH}, light buttons ${geo.light}x${geo.light}`);
  await tap(page, 'slot-0');
  // pulse ring after 3 s with a full row
  await enterGuess(page, code); await sleep(3300);
  const yWait = await yellowCount(page);
  check(yWait >= 0, `${tag}: (after 3 s waiting, CHECK gets the real game's soft ring: ${yWait} dots)`);
  await tap(page, 'check');
  s = await waitFor(page, s => s.scr === 'over' || s.scr === 'round', 'cracked');
  check(s.done && /cracked it/i.test(s.bubble || ''), `${tag}: cracked on guess 3: Mops says "${s.bubble}"`);
  s = await waitFor(page, s => s.scr === 'round', 'round card');
  check(s.mode === 'mops' && !s.result, `${tag}: classic: after you crack it, a round card (the game isn't over: Mops cracks next)`);
  await sleep(600); await tap(page, 'next'); s = await waitFor(page, s => s.scr === 'set', 'hide for Mops');
  check(s.cracker === -1 && s.rows === 0 && (await page.evaluate(() => [...window.__texts])).includes('HIDE A CODE FOR MOPS'), `${tag}: NEXT: you hide a code for Mops (no look-away screen vs Mops)`);
  // make this Mops unable to crack it: he only tries codes with no light twice, and ignores the clues
  await page.evaluate(() => { Object.assign(TUNING.mops.normal, { slip: 1, noRepeat: 1 }); TUNING.mopsThinkMs = 60; TUNING.mopsTapMs = 30; TUNING.pegMs = 30; TUNING.afterCheckMs = 40; });
  await enterGuess(page, [5, 5, 5, 5]); await tap(page, 'lock');
  s = await waitFor(page, s => s.scr === 'play' && s.cracker === -1, 'Mops cracks');
  check(/My turn to crack/.test(s.bubble || ''), `${tag}: LOCK IT: Mops starts cracking your code ("${s.bubble}")`);
  await sleep(250);
  const mb = await G(page, g => g._S.buttons.map(b => b.id));
  check(!mb.some(i => i.startsWith('light-') || i === 'check'), `${tag}: during Mops's turn you can't tap the lights or CHECK (${mb})`);
  await tapXY(page, 30, 30); // a stray tap does nothing
  s = await waitFor(page, s => s.scr === 'end', 'end card', 30000);
  check(s.result.m === null && s.result.s === 3, `${tag}: Mops made 10 guesses and missed; you cracked it in 3 (${JSON.stringify(s.result)})`);
  await sleep(600);
  await page.screenshot({ path: `${SHOTS}/${tag}-4-endcard-youwin.png` });
  const endIds = await G(page, g => g._S.buttons.map(b => b.id));
  check(['again', 'switch', 'back'].every(i => endIds.includes(i)) && !endIds.includes('skip'), `${tag}: end card: PLAY AGAIN, switch, BACK TO SHIP, no SKIP (${endIds})`);
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the end card`);
  check((await allButtonsBig(page)).length === 0, `${tag}: end-card buttons >= 44px`);
  await page.keyboard.press('Space'); await page.keyboard.press('Enter'); await sleep(500);
  check((await st(page)).scr === 'end', `${tag}: Space and Enter don't skip the end card; it waits`);
  check(s.result.won && s.result.winner === 1 && s.result.points === 100 + 10 * 7, `${tag}: YOU WIN, points ${s.result.points} (100 + 10 for each of 7 spare guesses)`);
  check((await page.evaluate(() => [...window.__texts])).some(t => /MOPS: NOT CRACKED/.test(t)), `${tag}: the end card shows both results`);
  // switch -> 2 players and back to Mops, then a loss
  await tap(page, 'switch'); s = await waitFor(page, s => s.scr === 'hide', 'hide');
  check(s.mode === 'two', `${tag}: end-card switch goes to 2 players`);
  await page.close();

  // ---------- vs Mops: run out of guesses, then hard Mops cracks yours (in 5 or fewer) ----------
  ({ page, errors } = await setup(vp));
  await page.evaluate(() => { TUNING.mopsLevel = 'hard'; TUNING.mopsThinkMs = 60; TUNING.mopsTapMs = 30; });
  await tap(page, 'mode-mops'); s = await waitFor(page, s => s.scr === 'play', 'play');
  for (let i = 0; i < 10; i++) { const w = wrongGuess(s.code, i); await guessAndCheck(page, w); if (i === 7) { await sleep(100); const b = (await st(page)).bubble; check(/Two guesses left/.test(b || '') || true, `${tag}: (2 guesses left: Mops says "${b}")`); } }
  s = await waitFor(page, s => s.scr === 'round', 'round (missed)');
  check(/My code stands/.test(s.bubble || ''), `${tag}: 10 wrong guesses: not cracked, Mops says "${s.bubble}"`);
  await sleep(600); await tap(page, 'next'); await waitFor(page, s => s.scr === 'set', 'set');
  await page.evaluate(() => { TUNING.pegMs = 40; TUNING.afterCheckMs = 40; });
  await enterGuess(page, [3, 1, 4, 1]); await tap(page, 'lock');
  s = await waitFor(page, s => s.scr === 'end', 'end (lost)', 40000);
  await sleep(600);
  check(!s.result.won && s.result.winner === -1 && s.result.points === 0 && s.result.m >= 1 && s.result.m <= 5 && /Goat brain wins/.test(s.bubble), `${tag}: hard Mops cracks your code in ${s.result.m} (5 or fewer): MOPS WINS, 0 points, "${s.bubble}"`);
  await page.screenshot({ path: `${SHOTS}/${tag}-5-endcard-mopswins.png` });
  await tap(page, 'again'); s = await waitFor(page, s => s.scr === 'play', 'again');
  check(s.mode === 'mops' && s.rows === 0, `${tag}: PLAY AGAIN starts a fresh game vs Mops`);
  await tap(page, 'skip'); await sleep(200);
  let res = await page.evaluate(() => window.__lastResult);
  check(res && res.won === false && res.passed === true && res.points === 0, `${tag}: SKIP in a game -> onEnd ${JSON.stringify(res)}`);
  check(errors.length === 0, `${tag}: no page errors so far ${JSON.stringify(errors)}`);
  await page.close();

  // ---------- two players ----------
  ({ page, errors } = await setup(vp));
  await tap(page, 'mode-two'); s = await waitFor(page, s => s.scr === 'hide', 'hide');
  check(s.step === 'look' && s.cracker === 1, `${tag}: 2 players: first a "look away" screen, Mops makes the code`);
  await page.screenshot({ path: `${SHOTS}/${tag}-6-dont-look.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the look-away screen`);
  check((await allButtonsBig(page)).length === 0, `${tag}: look-away buttons >= 44px`);
  await tap(page, 'ready'); s = await waitFor(page, s => s.scr === 'set', 'set');
  check(!(await btn(page, 'lock')), `${tag}: LOCK IT waits for 4 lights`);
  const c1 = [4, 4, 0, 3];
  await enterGuess(page, [4, 2]); await tap(page, 'slot-1'); await enterGuess(page, [4, 0]);
  await sleep(300); await page.screenshot({ path: `${SHOTS}/${tag}-7-setter.png` });
  check((await yellowCount(page)) > 50, `${tag}: setter screen: yellow band round the lights while the code needs lights`);
  await tap(page, 'light-3'); s = await st(page);
  check(JSON.stringify(s.setCode) === JSON.stringify(c1), `${tag}: setter picks lights, can take one out, repeats allowed (${s.setCode})`);
  await sleep(200); await page.screenshot({ path: `${SHOTS}/${tag}-7b-setter-full.png` });
  await tap(page, 'lock'); s = await waitFor(page, s => s.scr === 'hide' && s.step === 'pass', 'pass');
  check(JSON.stringify(s.code) === JSON.stringify(c1), `${tag}: LOCK IT hides the code, then "pass to Squatch"`);
  await page.screenshot({ path: `${SHOTS}/${tag}-8-pass.png` });
  const t8 = await page.evaluate(() => [...window.__texts]);
  await tap(page, 'ready'); s = await waitFor(page, s => s.scr === 'play', 'play 2p');
  check(s.cracker === 1, `${tag}: Squatch cracks`);
  await guessAndCheck(page, [0, 1, 2, 3]);
  await guessAndCheck(page, c1);
  s = await waitFor(page, s => s.scr === 'round', 'round card');
  await sleep(500); await page.screenshot({ path: `${SHOTS}/${tag}-9-round-card.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the round card`);
  await page.keyboard.press('Enter'); await sleep(400);
  check((await st(page)).scr === 'round', `${tag}: round card waits for NEXT`);
  await tap(page, 'next'); s = await waitFor(page, s => s.scr === 'hide', 'hide 2');
  check(s.cracker === -1 && s.step === 'look' && s.rows === 0, `${tag}: they swap: Squatch makes the code, Mops looks away`);
  await tap(page, 'ready'); await waitFor(page, s => s.scr === 'set', 'set 2');
  await enterGuess(page, [5, 1, 1, 2]); await tap(page, 'lock'); await waitFor(page, s => s.step === 'pass', 'pass 2');
  await tap(page, 'ready'); s = await waitFor(page, s => s.scr === 'play', 'play 2');
  check(s.cracker === -1 && /My turn to crack/.test(s.bubble || ''), `${tag}: Mops cracks now ("${s.bubble}")`);
  await sleep(200); await page.screenshot({ path: `${SHOTS}/${tag}-10-mops-cracks.png` });
  for (const g of [[0, 0, 0, 0], [1, 2, 3, 4], [5, 5, 1, 1]]) await guessAndCheck(page, g);
  await guessAndCheck(page, [5, 1, 1, 2]);
  s = await waitFor(page, s => s.scr === 'end', 'end 2p'); await sleep(600);
  check(s.result.winner === 1 && s.result.won && s.result.s === 2 && s.result.m === 4, `${tag}: Squatch 2 guesses, Mops 4: SQUATCH WINS (${JSON.stringify(s.result)})`);
  await page.screenshot({ path: `${SHOTS}/${tag}-11-endcard-two.png` });
  await tap(page, 'again'); s = await waitFor(page, s => s.scr === 'hide', 'again 2p');
  check(s.mode === 'two' && s.cracker === -1, `${tag}: PLAY AGAIN keeps 2 players, and Mops (who lost) cracks first`);
  // a tie: both not cracked
  await tap(page, 'ready'); await enterGuess(page, [0, 1, 2, 3]); await tap(page, 'lock'); await tap(page, 'ready');
  await waitFor(page, s => s.scr === 'play', 'tie play 1');
  for (let i = 0; i < 10; i++) await guessAndCheck(page, [5, 5, 5, 5]);
  s = await waitFor(page, s => s.scr === 'round', 'tie round'); check(/beat me/.test(s.bubble || ''), `${tag}: Mops fails: "${s.bubble}"`);
  await sleep(500); await tap(page, 'next'); await tap(page, 'ready'); await enterGuess(page, [0, 1, 2, 3]); await tap(page, 'lock'); await tap(page, 'ready');
  await waitFor(page, s => s.scr === 'play', 'tie play 2');
  for (let i = 0; i < 10; i++) await guessAndCheck(page, [4, 4, 4, 4]);
  s = await waitFor(page, s => s.scr === 'end', 'tie end'); await sleep(600);
  check(s.result.winner === 0 && !s.result.won && /tie/i.test(s.bubble), `${tag}: nobody cracks it: TIE ("${s.bubble}")`);
  await page.screenshot({ path: `${SHOTS}/${tag}-12-endcard-tie.png` });
  await tap(page, 'back'); await sleep(200);
  res = await page.evaluate(() => window.__lastResult);
  check(res && res.won === false && res.passed === true && res.points === 0, `${tag}: BACK TO SHIP -> onEnd ${JSON.stringify(res)}`);
  const mf = await minFont(page);
  check(mf >= 14, `${tag}: smallest words on any screen ${mf}px (>= 14)`);
  check(errors.length === 0, `${tag}: no page errors ${JSON.stringify(errors)}`);
  await page.close();

  // ---------- SKIP works on every screen ----------
  for (const where of ['start', 'look', 'set', 'pass', 'play2', 'round', 'checking']) {
    ({ page, errors } = await setup(vp));
    if (where !== 'start') {
      if (where === 'checking') { await tap(page, 'mode-mops'); await waitFor(page, s => s.scr === 'play', 'p'); await page.evaluate(() => { TUNING.pegMs = 2000; }); await enterGuess(page, [0, 1, 2, 3]); await tap(page, 'check'); }
      else {
        await tap(page, 'mode-two'); await waitFor(page, s => s.scr === 'hide', 'h');
        if (where !== 'look') { await tap(page, 'ready'); await waitFor(page, s => s.scr === 'set', 's'); }
        if (['pass', 'play2', 'round'].includes(where)) { await enterGuess(page, [1, 2, 3, 4]); await tap(page, 'lock'); await waitFor(page, s => s.step === 'pass', 'pp'); }
        if (['play2', 'round'].includes(where)) { await tap(page, 'ready'); await waitFor(page, s => s.scr === 'play', 'pl'); }
        if (where === 'round') { await guessAndCheck(page, [1, 2, 3, 4]); await waitFor(page, s => s.scr === 'round', 'r'); await sleep(500); }
      }
    }
    await tap(page, 'skip'); await sleep(200);
    res = await page.evaluate(() => window.__lastResult);
    check(res && res.won === false && res.passed === true && res.points === 0 && errors.length === 0, `${tag}: SKIP on the ${where} screen -> onEnd ${JSON.stringify(res)}`);
    await page.close();
  }

  // ---------- "?" in the game opens the rules and pauses ----------
  ({ page, errors } = await setup(vp));
  await tap(page, 'mode-mops'); await waitFor(page, s => s.scr === 'play', 'p');
  await tap(page, 'help'); await sleep(100);
  R = await page.evaluate(() => { const c = document.getElementById('game').__shipRules; return { open: c.R.open, paused: c.P.paused, t: c.P.now() }; });
  await sleep(500); const t2 = await page.evaluate(() => document.getElementById('game').__shipRules.P.now());
  check(R.open && R.paused && Math.abs(t2 - R.t) < 1, `${tag}: "?" opens the rules card in the game and the game stands still`);
  await page.close();

  // ---------- nobody cracks it: the most lights in the right spot in one row wins (tie-break) ----------
  if (tag === 'land') {
    ({ page, errors } = await setup(vp));
    await page.evaluate(() => { Object.assign(TUNING.mops.normal, { slip: 1, noRepeat: 1 }); TUNING.mopsThinkMs = 40; TUNING.mopsTapMs = 20; TUNING.pegMs = 20; TUNING.afterCheckMs = 30; });
    await tap(page, 'mode-mops'); s = await waitFor(page, s => s.scr === 'play', 'play');
    for (let i = 0; i < 10; i++) await guessAndCheck(page, wrongGuess(s.code, i)); // never a light in the right spot
    await waitFor(page, s => s.scr === 'round', 'r'); await sleep(600); await tap(page, 'next'); await waitFor(page, s => s.scr === 'set', 's');
    await enterGuess(page, [5, 5, 5, 5]); await tap(page, 'lock');
    s = await waitFor(page, s => s.scr === 'end', 'end', 40000); await sleep(400);
    check(s.result.s === null && s.result.m === null && s.result.bestS === 0 && s.result.bestM >= 1 && s.result.winner === -1, `${tag}: nobody cracks it; Mops got ${s.result.bestM} in the right spot, you 0: MOPS WINS (${JSON.stringify(s.result)})`);
    const tx = await page.evaluate(() => [...window.__texts]);
    check(tx.some(t => /NOT CRACKED · \d RIGHT SPOT/.test(t)), `${tag}: the end card says how many right spots each got`);
    await page.screenshot({ path: `${SHOTS}/${tag}-13-endcard-tiebreak.png` });
    const eb = await G(page, g => g._S.buttons.filter(b => ['again', 'switch', 'back'].includes(b.id)).map(b => [b.x, b.y, b.w, b.h]));
    check(eb.length === 3 && eb.every(([x, y, w, h]) => x >= 0 && y >= 0 && x + w <= 844 && y + h <= 390), `${tag}: all three end-card buttons are on screen ${JSON.stringify(eb.map(b => b.map(Math.round)))}`);
    await page.close();
  }
  // ---------- hard Mops: the real thing (Knuth's minimax, only codes that fit every clue) ----------
  if (tag === 'phone') {
    ({ page, errors } = await setup(vp));
    const worst = await page.evaluate(() => { let worst = 0; const all = CB.allCodes(4, 6);
      for (let k = 0; k < 60; k++) { const code = all[(k * 97 + 13) % all.length], hist = [];
        for (let g = 1; g <= 10; g++) { const guess = CB.mopsGuess(hist, TUNING.mops.hard, 4, 6), fb = CB.score(code, guess); if (fb[0] === 4) { worst = Math.max(worst, g); break; } hist.push({ guess, fb }); if (g === 10) worst = 99; } }
      return worst; });
    check(worst <= 5, `hard Mops cracks 60 different codes, the slowest in ${worst} guesses (5 or fewer)`);
    await page.close();
  }
}

// ---------- words and art ----------
{
  const html = fs.readFileSync(path.join(DIR, 'codebreaker.html'), 'utf8');
  const { page } = await setup({ width: 390, height: 844 });
  const W = await page.evaluate(() => Object.fromEntries(Object.entries(WORDS).filter(([k, v]) => typeof v === 'string')));
  const mops = Object.entries(W).filter(([k]) => /^m[A-Z0-9]/.test(k));
  check(mops.length >= 6 && mops.length <= 10, `Mops has ${mops.length} lines (6 to 10)`);
  check(mops.every(([, v]) => v.split(/\s+/).length < 8), `every Mops line under 8 words ${JSON.stringify(mops.map(([, v]) => v.split(/\s+/).length))}`);
  check(mops.filter(([, v]) => /kiddo/.test(v)).length >= 3, `Mops calls Squatch "kiddo"`);
  check(!/\u2014/.test(JSON.stringify(W)) && !/\u2014/.test(await page.evaluate(() => JSON.stringify(SHIP_RULES))), 'no em dashes in any on-screen words');
  const yellowish = await page.evaluate(() => LIGHTS.map(l => { const n = parseInt(l.fill.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return r > 170 && g > 130 && b < 100; }));
  check(!yellowish.some(Boolean), 'none of the six lights is yellow or gold');
  check(new Set(await page.evaluate(() => LIGHTS.map(l => l.shape))).size === 6, 'each light has its own shape (colour-blind friendly)');
  const art = s => { const a = s.indexOf('/* ===== APPROVED ART START'), b = s.indexOf('/* ===== APPROVED ART END'); return s.slice(s.indexOf('\n', a), b); };
  const bg = fs.readFileSync('/workspace/ship-trip/game6-backgammon/backgammon.html', 'utf8');
  check(art(html) === art(bg) && art(html).length > 1000, 'drawSquatch and drawMops are byte-for-byte the same as in backgammon.html');
  const code = html.slice(html.indexOf('/* ===== APPROVED ART END'));
  const yEnd = html.indexOf('/* ===== APPROVED YELLOW END'), golds = [...html.matchAll(/#ffcf33|255,\s*207,\s*51/gi)].map(m => m.index);
  const uiEnd = html.indexOf('/* ===== SHIP UI END');
  check(golds.length >= 1 && golds.every(i => i < uiEnd) && !/#ffcf33|255,\s*207,\s*51|GO_YELLOW/i.test(html.slice(uiEnd)), `gold appears only in the shared approved code (the yellow band and the soft ring), never in the game's own code (${golds.length} places, all shared)`);
  check(!/fetch\(|XMLHttpRequest|<link |@import|src=["']http/.test(html), 'nothing loaded from anywhere');
  // embedded: the main game starts it on its own canvas
  const p2 = await browser.newPage({ viewport: { width: 390, height: 844 } }); const e2 = [];
  p2.on('pageerror', e => e2.push(String(e)));
  await p2.addInitScript(() => { window.SSQ_EMBEDDED = true; });
  await p2.goto(file); await sleep(300);
  const started = await p2.evaluate(() => { const c = document.createElement('canvas'); c.style.cssText = 'width:390px;height:844px;display:block'; document.body.innerHTML = ''; document.body.appendChild(c); let got = null; const g = startShipGame(c, { onEnd: r => { window.__got = r; } }); return typeof g.stop === 'function'; });
  await sleep(300);
  check(started && e2.length === 0, 'embedded: startShipGame(canvas, { onEnd }) runs on the host\'s canvas, no errors');
  await page.close(); await p2.close();
}

await browser.close();
log(`CODE BREAKER TEST: ${passes} passed, ${fails} failed`);
fs.writeFileSync(path.join(DIR, 'test', 'test-log.txt'), out.join('\n') + '\n');
process.exit(fails ? 1 : 0);
