// Yacht: full tap-driven test in headless Chromium, phone upright 390x844 and iPad sideways 1024x768 (+ a mouse check).
// run from the game12-yacht folder: node test/test.mjs   (log: test/test-log.txt, pictures: shots/)
// Dice luck is seeded (window.SSQ_SEED), so every run plays the same games.
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
import fs from 'fs';
const DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const file = 'file://' + path.join(DIR, 'yacht.html');
const SHOTS = path.join(DIR, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const out = [];
const log = (...a) => { console.log(...a); out.push(a.join(' ')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();
let fails = 0, passes = 0; const check = (ok, what) => { if (!ok) fails++; else passes++; log(ok ? 'PASS' : 'FAIL', what); };

async function setup(vp, opts = {}) {
  const page = await browser.newPage({ viewport: vp, hasTouch: opts.touch !== false, deviceScaleFactor: 2 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript((seed) => {
    window.SSQ_SEED = seed;
    window.__minFont = 999; window.__texts = new Set();
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (s) {
      if (this.canvas && this.canvas.id === 'game') { const m = /(\d+(?:\.\d+)?)px/.exec(this.font); if (m) window.__minFont = Math.min(window.__minFont, +m[1]); window.__texts.add(String(s)); }
      return orig.apply(this, arguments);
    };
  }, opts.seed == null ? 2026 : opts.seed);
  await page.goto(file);
  await sleep(400);
  if (opts.fast !== false) await page.evaluate(() => { Object.assign(TUNING, { rollMs: 120, mopsLookMs: 60, mopsKeepMs: 40, mopsPickMs: 80, afterScoreMs: 160, endCardDelayMs: 300 }); });
  return { page, errors };
}
const G = (page, fn, arg) => page.evaluate(({ fn, arg }) => { const g = document.getElementById('game').__ya; return new Function('g', 'arg', 'return (' + fn + ')(g, arg)')(g, arg); }, { fn: fn.toString(), arg });
let MOUSE = false;
async function tapXY(page, x, y) { if (MOUSE) await page.mouse.click(x, y); else await page.touchscreen.tap(x, y); await sleep(40); }
async function btn(page, id) { return G(page, (g, id) => g._S.buttons.find(b => b.id === id) || null, id); }
async function tap(page, id) {
  const b = await btn(page, id);
  if (!b) throw new Error('no button ' + id + ' on ' + JSON.stringify(await st(page)));
  await tapXY(page, b.x + b.w / 2, b.y + b.h / 2);
}
const st = page => G(page, g => { const S = g._S; return { scr: S.screen, mode: S.mode, turn: S.turn, first: S.first, busy: S.busy, rolling: !!S.rolling, rolled: S.rolled, rollsLeft: S.rollsLeft, dice: S.dice.slice(), held: S.held.slice(), done: { ...S.done }, sheet: JSON.parse(JSON.stringify(S.sheet)), result: S.result, bubble: S.bubble && S.bubble.text, preview: S.preview, ids: S.buttons.map(b => b.id) }; });
async function waitFor(page, pred, what, ms = 15000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await st(page); if (pred(s)) return s; await sleep(30); } throw new Error('timeout: ' + what + ' ' + JSON.stringify(await st(page))); }
const isYellow = 'R > 170 && g > 130 && b < 100 && R - b > 110 && g - b > 60';
const yellowCount = (page, r, except) => page.evaluate(({ r, except }) => {
  const c = document.getElementById('game'), k = c.width / c.clientWidth; r = r || { x: 0, y: 0, w: c.clientWidth, h: c.clientHeight };
  const X = Math.round(r.x * k), Y = Math.round(r.y * k), w = Math.round(r.w * k), h = Math.round(r.h * k);
  const d = c.getContext('2d').getImageData(X, Y, w, h).data; let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    const R = d[i], g = d[i + 1], b = d[i + 2];
    if (R > 170 && g > 130 && b < 100 && R - b > 110 && g - b > 60) {
      if (except) { const px = (X + (i / 4) % w) / k, py = (Y + Math.floor(i / 4 / w)) / k; if (px >= except.x && px <= except.x + except.w && py >= except.y && py <= except.y + except.h) continue; }
      n++;
    }
  }
  return n;
}, { r, except });
const allButtonsBig = page => G(page, g => g._S.buttons.filter(b => b.w < 44 || b.h < 44).map(b => `${b.id} ${Math.round(b.w)}x${Math.round(b.h)}`));
const YA_SCORE = (page, cat, dice) => page.evaluate(({ cat, dice }) => YA.score(cat, dice, TUNING), { cat, dice });
async function minFont(page) { return page.evaluate(() => window.__minFont); }
// rig the dice: f(turn) -> list of values in 0..1 to cycle through (the game's rng is replaced; real taps still drive everything)
async function rig(page, kind) {
  await G(page, (g, kind) => {
    const seq = { low: [0, 0, 0.2, 0.2, 0.4], six: [0.99], same: [0.99] };
    let i = 0;
    g._setRng(() => { const k = kind[g._S.turn === 1 ? 's' : 'm']; const a = seq[k]; return a[(i++) % a.length]; });
  }, kind);
}
// the most common face (ties: higher) — the simple keep a kid uses
const commonFace = d => { const c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(v => c[v]++); let f = 6; for (let x = 6; x >= 1; x--) if (c[x] > c[f]) f = x; return c[f] > 1 ? f : 0; };
// one human turn by taps. plan: 'kid' (roll, keep the most common face, up to 3 rolls, take the biggest blue number), 'once' (one roll, first open row)
async function humanTurn(page, plan, tag, checks) {
  let s = await waitFor(page, s => s.scr === 'play' && !s.busy && !s.rolling && !s.rolled, 'human turn ready');
  const k = s.turn === 1 ? 's' : 'm';
  if (checks) {
    check(!s.ids.some(i => i.startsWith('cat-')) && !s.ids.some(i => i.startsWith('die-')), `${tag}: before the first roll, no row or die can be tapped`);
    check(s.ids.includes('roll'), `${tag}: ROLL is there before the first roll`);
  }
  await tap(page, 'roll');
  s = await waitFor(page, s => s.rolled && !s.rolling, 'rolled');
  const rolls = plan === 'once' ? 1 : 3;
  for (let r = 1; r < rolls; r++) {
    const f = commonFace(s.dice);
    for (let i = 0; i < 5; i++) if ((s.dice[i] === f) !== s.held[i]) await tap(page, 'die-' + i);
    s = await st(page);
    if (checks && r === 1) check(s.held.every((h, i) => h === (s.dice[i] === f)), `${tag}: tapping dice keeps them (kept ${s.held.filter(Boolean).length})`);
    if (s.held.every(Boolean)) break;
    const before = s.dice.slice(), heldB = s.held.slice();
    await tap(page, 'roll'); s = await waitFor(page, s => !s.rolling && s.rollsLeft === 3 - r - 1, 'reroll');
    if (checks && r === 1) check(heldB.every((h, i) => !h || s.dice[i] === before[i]), `${tag}: kept dice stay put when you roll again`);
  }
  await sleep(60); s = await st(page);
  const open = await G(page, (g, k) => g._cats.filter(c => g._S.sheet[k][c] == null), k);
  if (checks) {
    let ok = true; for (const c of open) if (s.preview[c] !== await YA_SCORE(page, c, s.dice)) ok = false;
    check(ok && Object.keys(s.preview).length === open.length, `${tag}: every open row shows what it would score (${JSON.stringify(s.preview)} for ${s.dice})`);
  }
  let cat = open[0];
  if (plan === 'kid') { let best = -1; for (const c of open) if (s.preview[c] > best) { best = s.preview[c]; cat = c; } }
  const tot0 = await G(page, (g, k) => g._total(k), k);
  await tap(page, 'cat-' + cat);
  s = await st(page);
  const want = await YA_SCORE(page, cat, s.dice);
  if (checks) check(s.sheet[k][cat] === want && (await G(page, (g, k) => g._total(k), k)) === tot0 + want, `${tag}: tapping ${cat} scores ${want} and the total goes up`);
  return { cat, pts: want };
}
async function mopsTurnDone(page) { const s0 = await st(page); const n = s0.done.m; return waitFor(page, s => s.done.m > n || s.scr !== 'play', 'mops turn'); }
async function playVsMops(page, plan, tag, checksFirst) { // Squatch goes first in each round; play until the game ends
  for (let r = 0; ; r++) {
    let s = await waitFor(page, s => s.scr !== 'play' || (s.turn === 1 && !s.busy && !s.rolled && s.done.s === s.done.m), 'kid ready');
    if (s.scr !== 'play') return s;
    await humanTurn(page, plan, tag, checksFirst && r === 0);
    s = await waitFor(page, s => s.scr !== 'play' || s.done.m === s.done.s, 'mops turn');
    if (s.scr !== 'play') return s;
  }
}

/* ===================================================================== */
for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad'], [{ width: 844, height: 390 }, 'land']]) {
  log(`===== ${tag} ${vp.width}x${vp.height} =====`);
  // ---------- start screen ----------
  let { page, errors } = await setup(vp);
  await page.screenshot({ path: `${SHOTS}/${tag}-1-start.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the start screen`);
  check((await allButtonsBig(page)).length === 0, `${tag}: start-screen buttons >= 44px ${JSON.stringify(await allButtonsBig(page))}`);
  check(!!(await btn(page, 'rules')) && !!(await btn(page, 'skip')) && !!(await btn(page, 'mode-mops')) && !!(await btn(page, 'mode-two')), `${tag}: start screen has PLAY MOPS, 2 PLAYERS, HOW TO PLAY and SKIP`);
  const skR = await btn(page, 'skip');
  check(skR.x + skR.w > vp.width - 12 && skR.y < 12 && skR.h >= 44, `${tag}: SKIP is top right, 44 high`);

  // ---------- rules card ----------
  await tap(page, 'rules'); await sleep(150);
  let R = await page.evaluate(() => { const c = document.getElementById('game').__shipRules; return { open: c.R.open, paused: c.P.paused, close: c.R.closeRect, card: c.R.cardRect, lp: c.R.linePx, n: c.R.lines.length }; });
  check(R.open && R.paused, `${tag}: HOW TO PLAY opens the rules card and pauses`);
  check(R.close.w >= 44 && R.close.h >= 44 && R.lp >= 14, `${tag}: GOT IT ${Math.round(R.close.w)}x${R.close.h}, card words ${R.lp}px (${R.n} lines)`);
  check(R.card.y >= 0 && R.card.y + R.card.h <= vp.height, `${tag}: the rules card fits on the screen`);
  check((await yellowCount(page, R.card)) === 0, `${tag}: no yellow on the rules card`);
  await page.screenshot({ path: `${SHOTS}/${tag}-2-rules.png` });
  await tapXY(page, skR.x + skR.w / 2, skR.y + skR.h / 2);
  check((await st(page)).scr === 'start' && !(await page.evaluate(() => window.__lastResult)), `${tag}: SKIP does nothing while the rules card is open`);
  await tapXY(page, R.close.x + R.close.w / 2, R.close.y + R.close.h / 2); await sleep(100);
  check(!(await page.evaluate(() => document.getElementById('game').__shipRules.R.open)), `${tag}: GOT IT closes the card`);

  // ---------- vs Mops: a whole seeded game by taps ----------
  await tap(page, 'mode-mops');
  let s = await waitFor(page, s => s.scr === 'play', 'play');
  check(s.mode === 'mops' && s.turn === 1 && s.rollsLeft === 3 && /kiddo/.test(s.bubble || ''), `${tag}: vs Mops: Squatch rolls first, 3 rolls, Mops says "${s.bubble}"`);
  await sleep(150);
  await page.screenshot({ path: `${SHOTS}/${tag}-3-your-turn.png` });
  const sheetR = await G(page, g => g._L().sheet), rollR = await G(page, g => g._L().roll);
  check((await yellowCount(page)) === 0, `${tag}: before rolling nothing is yellow (ROLL is plain green)`);
  // the soft ring on ROLL after 3 s of waiting, and only there
  await sleep(3400);
  const ringIn = await yellowCount(page, { x: rollR.x - 20, y: rollR.y - 20, w: rollR.w + 40, h: rollR.h + 40 }), ringOut = await yellowCount(page, null, { x: rollR.x - 20, y: rollR.y - 20, w: rollR.w + 40, h: rollR.h + 40 });
  check(ringOut === 0, `${tag}: after 3 s waiting the only yellow is ROLL's soft ring (${ringIn} near ROLL, ${ringOut} elsewhere)`);
  await tap(page, 'roll'); await sleep(40);
  s = await st(page); check(s.rolling && s.rollsLeft === 2, `${tag}: ROLL rolls (2 rolls left)`);
  await page.evaluate(() => { TUNING.rollMs = 120; });
  s = await waitFor(page, s => s.rolled && !s.rolling, 'rolled');
  check(s.dice.every(v => v >= 1 && v <= 6), `${tag}: five dice land (${s.dice})`);
  check((await yellowCount(page)) === 0, `${tag}: rolls left: no band yet (the kid may roll or score)`);
  check((await allButtonsBig(page)).length === 0, `${tag}: dice, rows and ROLL are all >= 44px ${JSON.stringify(await allButtonsBig(page))}`);
  for (let i = 0; i < 2; i++) await tap(page, 'die-' + i);
  await sleep(100); await page.screenshot({ path: `${SHOTS}/${tag}-4-kept.png` });
  s = await st(page); check(s.held[0] && s.held[1], `${tag}: two dice kept (on their blue plates)`);
  await tap(page, 'die-1'); s = await st(page); check(s.held[0] && !s.held[1], `${tag}: tapping a kept die lets it go again`);
  const keepV = s.dice[0];
  await tap(page, 'roll'); s = await waitFor(page, s => !s.rolling && s.rollsLeft === 1, 'roll 2');
  check(s.dice[0] === keepV, `${tag}: the kept die stayed ${keepV}`);
  await tap(page, 'roll'); s = await waitFor(page, s => !s.rolling && s.rollsLeft === 0, 'roll 3');
  await sleep(150);
  check(!s.ids.includes('roll') && !s.ids.some(i => i.startsWith('die-')), `${tag}: after 3 rolls ROLL and the dice can't be tapped`);
  const colK = await G(page, g => { const L = g._L(), a = L.halves[0], z = L.halves[L.halves.length - 1]; return { x: a.s, w: z.s + z.w - a.s, y: L.sheet.y, h: L.sheet.h }; }); // (the S column of each half of the sheet)
  const bandIn = await yellowCount(page, { x: colK.x - 14, y: colK.y, w: colK.w + 28, h: colK.h }), bandOut = await yellowCount(page, null, { x: colK.x - 14, y: colK.y, w: colK.w + 28, h: colK.h });
  check(bandIn > 100 && bandOut === 0, `${tag}: rolling done: the yellow band goes round Squatch's open rows, nowhere else (${bandIn} in, ${bandOut} out)`);
  await page.screenshot({ path: `${SHOTS}/${tag}-5-score-now.png` });
  let open = await G(page, g => g._cats.filter(c => g._S.sheet.s[c] == null));
  let okPrev = true; for (const c of open) if (s.preview[c] !== await YA_SCORE(page, c, s.dice)) okPrev = false;
  check(okPrev, `${tag}: the blue numbers are what each row would score ${JSON.stringify(s.preview)}`);
  let best = open[0]; for (const c of open) if (s.preview[c] > s.preview[best]) best = c;
  await tap(page, 'cat-' + best); s = await st(page);
  check(s.sheet.s[best] === s.preview?.[best] || s.sheet.s[best] === (await YA_SCORE(page, best, s.dice)), `${tag}: tapping ${best} fills it with ${s.sheet.s[best]}`);
  check(s.busy && !s.ids.some(i => i.startsWith('cat-')), `${tag}: a row can't be filled twice in one turn`);
  // Mops's turn
  s = await waitFor(page, s => s.turn === -1 && s.rolling, 'mops rolls');
  check(!s.ids.includes('roll') && !s.ids.some(i => i.startsWith('die-') || i.startsWith('cat-')), `${tag}: on Mops's turn the kid can't roll, keep or score`);
  await sleep(60); await page.screenshot({ path: `${SHOTS}/${tag}-6-mops-turn.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on Mops's turn`);
  s = await mopsTurnDone(page);
  check(Object.keys(s.sheet.m).length === 1, `${tag}: Mops fills exactly one row (${JSON.stringify(s.sheet.m)})`);
  s = await playVsMops(page, 'kid', tag, true);
  s = await waitFor(page, s => s.scr === 'end', 'end card');
  const rounds = await G(page, g => g._rounds);
  check(s.done.s === rounds && s.done.m === rounds && Object.keys(s.sheet.s).length === rounds && Object.keys(s.sheet.m).length === rounds, `${tag}: a whole game: ${rounds} rounds each, every row filled once`);
  const tS = Object.values(s.sheet.s).reduce((a, b) => a + b, 0), tM = Object.values(s.sheet.m).reduce((a, b) => a + b, 0);
  check(s.result.s === tS && s.result.m === tM && s.result.won === (tS > tM) && s.result.points === (tS > tM ? tS : 0), `${tag}: result adds up: Squatch ${tS}, Mops ${tM}, ${JSON.stringify(s.result)}`);
  await sleep(600);
  await page.screenshot({ path: `${SHOTS}/${tag}-7-endcard-seeded.png` });
  let endIds = await G(page, g => g._S.buttons.map(b => b.id));
  check(['again', 'switch', 'back'].every(i => endIds.includes(i)) && !endIds.includes('skip'), `${tag}: end card: PLAY AGAIN, switch, BACK TO SHIP, no SKIP (${endIds})`);
  const helpE = await btn(page, 'help'); check(helpE && helpE.x + helpE.w > vp.width - 12 && helpE.y < 12, `${tag}: on the end card the "?" moves into SKIP's corner`);
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the end card`);
  check((await allButtonsBig(page)).length === 0, `${tag}: end-card buttons >= 44px`);
  await page.keyboard.press('Space'); await page.keyboard.press('Enter'); await sleep(2500);
  check((await st(page)).scr === 'end', `${tag}: Space and Enter don't skip the end card; it waits`);
  await tap(page, 'again'); s = await waitFor(page, s => s.scr === 'play', 'again');
  check(s.mode === 'mops' && Object.keys(s.sheet.s).length === 0 && s.turn === 1, `${tag}: PLAY AGAIN starts a fresh game vs Mops`);
  check(errors.length === 0, `${tag}: no page errors so far ${JSON.stringify(errors)}`);
  await page.close();

  // ---------- vs Mops: a rigged loss and a rigged win (real taps, dice loaded through the test hook) ----------
  ({ page, errors } = await setup(vp));
  await tap(page, 'mode-mops'); await rig(page, { s: 'low', m: 'six' });
  s = await playVsMops(page, 'once', tag, false); s = await waitFor(page, s => s.scr === 'end', 'end (lost)'); await sleep(600);
  check(!s.result.won && s.result.winner === -1 && s.result.points === 0 && /Goat dice rule/.test(s.bubble || ''), `${tag}: Mops rolls sixes: MOPS WINS, 0 points, "${s.bubble}" (${s.result.s} to ${s.result.m})`);
  check(s.sheet.m.yacht === 50, `${tag}: Mops scores YACHT! for five the same (50)`);
  await page.screenshot({ path: `${SHOTS}/${tag}-8-endcard-mopswins.png` });
  // the end card ignores a tap right when it shows (no accidental taps): start a new game, lose again quickly, tap at once
  await tap(page, 'again'); await rig(page, { s: 'six', m: 'low' });
  s = await playVsMops(page, 'once', tag, false); s = await waitFor(page, s => s.scr === 'end', 'end (won)');
  await tap(page, 'again'); check((await st(page)).scr === 'end', `${tag}: a tap the instant the end card shows does nothing`);
  await sleep(600);
  check(s.result.won && s.result.winner === 1 && s.result.points === s.result.s && /You won/.test(s.bubble || ''), `${tag}: Squatch rolls sixes: YOU WIN, points ${s.result.points} = his total, "${s.bubble}"`);
  await page.screenshot({ path: `${SHOTS}/${tag}-9-endcard-youwin.png` });
  await tap(page, 'back'); await sleep(200);
  let res = await page.evaluate(() => window.__lastResult);
  check(res && res.won === true && res.passed === true && res.points === s.result.s, `${tag}: BACK TO SHIP -> onEnd ${JSON.stringify(res)}`);
  check(errors.length === 0, `${tag}: no page errors ${JSON.stringify(errors)}`);
  await page.close();

  // ---------- two players: a whole game by taps ----------
  ({ page, errors } = await setup(vp));
  await tap(page, 'mode-two'); s = await waitFor(page, s => s.scr === 'play', 'two');
  check(s.mode === 'two' && s.turn === 1 && !s.bubble, `${tag}: 2 players: Squatch's player starts`);
  await page.screenshot({ path: `${SHOTS}/${tag}-10-two-start.png` });
  await rig(page, { s: 'six', m: 'low' });
  let sawMopsTalk = false;
  for (let r = 0; r < rounds; r++) {
    await humanTurn(page, r === 0 ? 'kid' : 'once', tag + ' 2p Squatch', r === 0);
    s = await st(page); if (/dice hate me|zero|Lucky|how\?!|Watch and learn/i.test(s.bubble || '')) sawMopsTalk = true;
    s = await waitFor(page, s => s.turn === -1 && !s.busy, 'mops player turn');
    if (r === 0) {
      check(s.ids.includes('roll'), `${tag}: 2 players: then Mops's player gets ROLL (turn marker moves to Mops)`);
      const dimS = await G(page, g => g._S.turn); check(dimS === -1, `${tag}: Mops's column is lit now`);
    }
    if (r === 0) { await tap(page, 'roll'); await waitFor(page, s => s.rolled && !s.rolling, 'm rolled'); await tap(page, 'die-2'); await sleep(80); await page.screenshot({ path: `${SHOTS}/${tag}-11-two-mops-player.png` }); s = await st(page); check(s.held[2], `${tag}: Mops's player keeps a die by tapping`);
      const o = await G(page, g => g._cats.filter(c => g._S.sheet.m[c] == null)); await tap(page, 'cat-' + o[0]); }
    else await humanTurn(page, 'once', tag + ' 2p Mops', false);
    s = await st(page); if (/dice hate me|zero|Lucky|how\?!|Watch and learn/i.test(s.bubble || '')) sawMopsTalk = true;
  }
  s = await waitFor(page, s => s.scr === 'end', 'end 2p'); await sleep(600);
  check(sawMopsTalk, `${tag}: in 2 players Mops still talks about the rolls`);
  check(s.result.winner === 1 && s.result.won && s.result.mode === 'two', `${tag}: SQUATCH WINS the 2-player game (${s.result.s} to ${s.result.m})`);
  await page.screenshot({ path: `${SHOTS}/${tag}-12-endcard-two.png` });
  check((await page.evaluate(() => [...window.__texts])).includes('SQUATCH WINS!'), `${tag}: the end card says SQUATCH WINS!`);
  await tap(page, 'again'); s = await waitFor(page, s => s.scr === 'play', 'again 2p');
  check(s.mode === 'two' && s.turn === -1 && s.first === -1, `${tag}: PLAY AGAIN keeps 2 players, and Mops (who lost) goes first`);
  // a tie: both roll the same and fill the same rows
  await rig(page, { s: 'same', m: 'same' });
  for (let r = 0; r < rounds; r++) { await humanTurn(page, 'once', tag, false); await humanTurn(page, 'once', tag, false); }
  s = await waitFor(page, s => s.scr === 'end', 'tie end'); await sleep(600);
  check(s.result.winner === 0 && !s.result.won && /tie/i.test(s.bubble || ''), `${tag}: same totals: TIE ("${s.bubble}", ${s.result.s} to ${s.result.m})`);
  await tap(page, 'again'); s = await waitFor(page, s => s.scr === 'play', 'after tie');
  check(s.turn === 1, `${tag}: after a tie the other player goes first`);
  await tap(page, 'skip'); await sleep(200);
  res = await page.evaluate(() => window.__lastResult);
  check(res && res.won === false && res.passed === true && res.points === 0, `${tag}: SKIP in a 2-player game -> onEnd ${JSON.stringify(res)}`);
  const mf = await minFont(page);
  check(mf >= 14, `${tag}: smallest words on any screen ${mf}px (>= 14)`);
  check(errors.length === 0, `${tag}: no page errors ${JSON.stringify(errors)}`);
  await page.close();

  // ---------- SKIP works at every moment ----------
  for (const where of ['start', 'before-roll', 'rolling', 'kept', 'band', 'after-score', 'mops-rolling', 'mops-keeping', 'mops-picking', 'two-mops-player', 'last-row', 'switch-from-end']) {
    ({ page, errors } = await setup(vp));
    if (where !== 'start') {
      if (where === 'two-mops-player') { await tap(page, 'mode-two'); await humanTurn(page, 'once', tag, false); await waitFor(page, s => s.turn === -1 && !s.busy, 'm'); }
      else if (where === 'switch-from-end') { await tap(page, 'mode-mops'); await rig(page, { s: 'six', m: 'low' }); await playVsMops(page, 'once', tag, false); await waitFor(page, s => s.scr === 'end', 'e'); await sleep(500); await tap(page, 'switch'); await waitFor(page, s => s.scr === 'play' && s.mode === 'two', 'sw'); }
      else {
        await tap(page, 'mode-mops'); await waitFor(page, s => s.scr === 'play', 'p');
        if (where === 'rolling') { await page.evaluate(() => { TUNING.rollMs = 3000; }); await tap(page, 'roll'); await sleep(200); }
        if (['kept', 'band'].includes(where)) { await tap(page, 'roll'); await waitFor(page, s => s.rolled && !s.rolling, 'r'); await tap(page, 'die-0'); }
        if (where === 'band') { await tap(page, 'roll'); await waitFor(page, s => !s.rolling && s.rollsLeft === 1, 'r2'); await tap(page, 'roll'); await waitFor(page, s => !s.rolling && s.rollsLeft === 0, 'r3'); }
        if (where === 'after-score') { await page.evaluate(() => { TUNING.afterScoreMs = 3000; }); await tap(page, 'roll'); await waitFor(page, s => s.rolled && !s.rolling, 'r'); const o = await G(page, g => g._cats[0]); await tap(page, 'cat-' + o); await sleep(150); }
        if (where.startsWith('mops-')) {
          await page.evaluate((w) => { if (w === 'mops-rolling') TUNING.rollMs = 3000; if (w === 'mops-keeping') { TUNING.mopsKeepMs = 2000; TUNING.mopsLookMs = 10; } if (w === 'mops-picking') TUNING.mopsPickMs = 4000; }, where);
          await tap(page, 'roll'); await waitFor(page, s => s.rolled && !s.rolling, 'r', 20000); const o = await G(page, g => g._cats[0]); await tap(page, 'cat-' + o);
          await waitFor(page, s => s.turn === -1, 'mops', 20000); await sleep(where === 'mops-rolling' ? 300 : where === 'mops-keeping' ? 3600 : 9000);
        }
        if (where === 'last-row') { await page.evaluate(() => { TUNING.endCardDelayMs = 4000; }); await rig(page, { s: 'six', m: 'low' }); await playVsMops(page, 'once', tag, false); await waitFor(page, s => s.scr === 'over', 'over'); }
      }
    }
    const s0 = await st(page);
    await tap(page, 'skip'); await sleep(200);
    res = await page.evaluate(() => window.__lastResult);
    check(res && res.won === false && res.passed === true && res.points === 0 && errors.length === 0, `${tag}: SKIP ${where} (screen ${s0.scr}, turn ${s0.turn}, rolling ${s0.rolling}) -> onEnd ${JSON.stringify(res)} ${errors.join(' ')}`);
    await page.close();
  }

  // ---------- "?" in the game opens the rules and the game stands still (even on Mops's turn) ----------
  ({ page, errors } = await setup(vp));
  await tap(page, 'mode-mops'); await waitFor(page, s => s.scr === 'play', 'p');
  await page.evaluate(() => { Object.assign(TUNING, { mopsLookMs: 600, mopsPickMs: 600 }); });
  await tap(page, 'roll'); await waitFor(page, s => s.rolled && !s.rolling, 'r'); { const o = await G(page, g => g._cats[0]); await tap(page, 'cat-' + o); }
  await waitFor(page, s => s.turn === -1 && s.rolled, 'mops rolled');
  await tap(page, 'help'); await sleep(100);
  const a = await st(page);
  R = await page.evaluate(() => { const c = document.getElementById('game').__shipRules; return { open: c.R.open, paused: c.P.paused, t: c.P.now(), close: c.R.closeRect }; });
  await sleep(1500); const b = await st(page); const t2 = await page.evaluate(() => document.getElementById('game').__shipRules.P.now());
  check(R.open && R.paused && Math.abs(t2 - R.t) < 1 && JSON.stringify(a.sheet) === JSON.stringify(b.sheet) && JSON.stringify(a.dice) === JSON.stringify(b.dice), `${tag}: "?" on Mops's turn opens the rules; Mops waits until GOT IT`);
  await tapXY(page, R.close.x + R.close.w / 2, R.close.y + R.close.h / 2);
  await mopsTurnDone(page); check(Object.keys((await st(page)).sheet.m).length === 1, `${tag}: after GOT IT Mops finishes his turn`);
  check(errors.length === 0, `${tag}: no page errors ${JSON.stringify(errors)}`);
  await page.close();
}

// ---------- mouse on a desktop-size window ----------
{
  MOUSE = true;
  const { page, errors } = await setup({ width: 1024, height: 768 }, { touch: false });
  await tap(page, 'mode-mops'); await waitFor(page, s => s.scr === 'play', 'p');
  await tap(page, 'roll'); let s = await waitFor(page, s => s.rolled && !s.rolling, 'r');
  await tap(page, 'die-3'); s = await st(page);
  const o = await G(page, g => g._cats[g._cats.length - 2]); await tap(page, 'cat-' + o); s = await st(page);
  check(s.held !== null && s.sheet.s[o] != null, `mouse: clicks roll, keep and score (${o} = ${s.sheet.s[o]})`);
  await waitFor(page, s => s.turn === -1 && s.rolled, 'mops'); await sleep(100);
  await page.screenshot({ path: `${SHOTS}/desktop-mouse.png` });
  check(errors.length === 0, `mouse: no page errors ${JSON.stringify(errors)}`);
  await page.close(); MOUSE = false;
}

// ---------- the seed replays the same dice ----------
{
  const firsts = [];
  for (let i = 0; i < 2; i++) { const { page } = await setup({ width: 390, height: 844 }, { seed: 99 }); await tap(page, 'mode-mops'); await tap(page, 'roll'); const s = await waitFor(page, s => s.rolled && !s.rolling, 'r'); firsts.push(s.dice.join('')); await page.close(); }
  check(firsts[0] === firsts[1], `seeded random: the same seed rolls the same dice (${firsts})`);
}

// ---------- the classic rules (Brian, Dec 11, 2026) and Mops's levels ----------
{
  const { page } = await setup({ width: 390, height: 844 });
  const R = await page.evaluate(() => ({ cats: TUNING.categories, rounds: TUNING.rounds, lv: TUNING.mops, snd: TUNING.sound }));
  check(JSON.stringify(R.cats) === JSON.stringify(['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'full', 'four', 'little', 'big', 'choice', 'yacht']) && R.rounds === 12, `the classic 12 rows, 12 rounds: ${R.cats.join(', ')}`);
  const cases = [['full', [3, 3, 3, 5, 5], 19], ['full', [4, 4, 4, 4, 4], 0], ['four', [6, 6, 6, 6, 2], 24], ['four', [2, 2, 2, 2, 2], 8], ['little', [5, 3, 1, 2, 4], 30], ['little', [2, 3, 4, 5, 6], 0],
    ['big', [6, 5, 4, 3, 2], 30], ['big', [1, 2, 3, 4, 5], 0], ['choice', [1, 2, 3, 6, 6], 18], ['yacht', [3, 3, 3, 3, 3], 50], ['yacht', [3, 3, 3, 3, 2], 0], ['threes', [3, 3, 1, 3, 6], 9]];
  const bad = []; for (const [c, d, want] of cases) { const got = await YA_SCORE(page, c, d); if (got !== want) bad.push([c, d, got, want]); }
  check(!bad.length, `classic scoring: full house adds all five, four of a kind adds the four, little straight 1-5 = 30, big straight 2-6 = 30, choice adds all, yacht = 50 ${JSON.stringify(bad)}`);
  check(R.lv.hard.ev === true && R.lv.hard.slip === 0 && R.lv.hard.smartKeep === 1, `hard Mops plays by expected value (looks 2 rolls ahead), no slips ${JSON.stringify(R.lv.hard)}`);
  const keep = await page.evaluate(() => [YA.smartKeep([6, 6, 6, 6, 2], ['yacht', 'sixes', 'choice'], TUNING, 2, true), YA.smartKeep([1, 2, 3, 4, 6], ['little'], TUNING, 1, true), YA.smartKeep([5, 5, 5, 5, 5], ['yacht', 'ones'], TUNING, 2, true)]);
  check(JSON.stringify(keep[0]) === JSON.stringify([true, true, true, true, false]) && JSON.stringify(keep[1]) === JSON.stringify([true, true, true, true, false]) && keep[2].every(Boolean),
    `hard Mops's keeps make sense: four 6s keeps the 6s, 1-2-3-4 (only 1 TO 5 open) keeps 1-2-3-4, a yacht keeps all ${JSON.stringify(keep)}`);
  check(R.snd === false, 'sound is off by default');
  await page.close();
}

// ---------- words and art ----------
{
  const html = fs.readFileSync(path.join(DIR, 'yacht.html'), 'utf8');
  const { page } = await setup({ width: 390, height: 844 });
  const W = await page.evaluate(() => Object.fromEntries(Object.entries(WORDS).filter(([k, v]) => typeof v === 'string')));
  const mops = Object.entries(W).filter(([k]) => /^m[A-Z0-9]/.test(k));
  check(mops.length >= 6 && mops.length <= 10, `Mops has ${mops.length} lines (6 to 10)`);
  check(mops.every(([, v]) => v.split(/\s+/).length < 8), `every Mops line under 8 words ${JSON.stringify(mops.map(([, v]) => v.split(/\s+/).length))}`);
  check(mops.filter(([, v]) => /kiddo/.test(v)).length >= 3, `Mops calls Squatch "kiddo"`);
  check(mops.some(([, v]) => /Weeee-eenn-nnttt/.test(v)), 'Mops says "Weeee-eenn-nnttt"');
  const allWords = JSON.stringify(await page.evaluate(() => [WORDS, SHIP_RULES]));
  check(!/\u2014/.test(allWords), 'no em dashes in any on-screen words');
  check(!/yahtzee|kniffel|generala/i.test(html), 'no trademarked dice-game names anywhere in the file');
  const yellowish = await page.evaluate(() => Object.values(DICE_LOOK).map(c => { const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return r > 170 && g > 130 && b < 100; }));
  check(!yellowish.some(Boolean), 'the dice and their plates are never yellow or gold');
  const art = s => { const a = s.indexOf('/* ===== APPROVED ART START'), b = s.indexOf('/* ===== APPROVED ART END'); return s.slice(s.indexOf('\n', a), b); };
  for (const f of ['game7-hidesnacks/hidesnacks.html', 'game8-codebreaker/codebreaker.html']) {
    const other = fs.readFileSync('/workspace/ship-trip/' + f, 'utf8');
    check(art(html) === art(other) && art(html).length > 1000, `drawSquatch and drawMops are byte-for-byte the same as in ${f}`);
  }
  check((html.match(/function drawSquatch\s*\(/g) || []).length === 1 && (html.match(/function drawMops\s*\(/g) || []).length === 1, 'drawSquatch and drawMops are each defined once');
  const ui = fs.readFileSync('/workspace/ship-trip/shipui/ship-ui.js', 'utf8').trim();
  check(html.includes(ui), 'the shared ship UI block (bubble, SKIP, buttons, ring, rules card) is the current shipui/ship-ui.js');
  const uiEnd = html.indexOf('/* ===== SHIP UI END'), golds = [...html.matchAll(/#ffcf33|255,\s*207,\s*51/gi)].map(m => m.index);
  check(golds.length >= 1 && golds.every(i => i < uiEnd) && !/#ffcf33|255,\s*207,\s*51|GO_YELLOW/i.test(html.slice(uiEnd)), `gold appears only in the shared approved code (the band and the soft ring), never in the game's own code (${golds.length} places, all shared)`);
  const own = html.slice(uiEnd);
  check(!/ctx\.(arc|ellipse)\([^)]*\)[^;]*;\s*\/\/\s*(tail|bubble)/i.test(own) && (own.match(/ssBubble\(/g) || []).length >= 2, 'speech bubbles come only from the shared ssBubble (in play and on the end card)');
  check(!/fetch\(|XMLHttpRequest|<link |@import|src=["']http|new Audio\(|\.mp3|\.wav/.test(html), 'nothing loaded from anywhere; sound is made in code');
  // embedded: the main game starts it on its own canvas
  const p2 = await browser.newPage({ viewport: { width: 390, height: 844 } }); const e2 = [];
  p2.on('pageerror', e => e2.push(String(e)));
  await p2.addInitScript(() => { window.SSQ_EMBEDDED = true; });
  await p2.goto(file); await sleep(300);
  const started = await p2.evaluate(() => { const c = document.createElement('canvas'); c.style.cssText = 'width:390px;height:844px;display:block'; document.body.innerHTML = ''; document.body.appendChild(c); const g = startShipGame(c, { onEnd: r => { window.__got = r; } }); return typeof g.stop === 'function'; });
  await sleep(300);
  check(started && e2.length === 0, 'embedded: startShipGame(canvas, { onEnd }) runs on the host\'s canvas, no errors');
  await page.close(); await p2.close();
}

await browser.close();
log(`YACHT TEST: ${passes} passed, ${fails} failed`);
fs.writeFileSync(path.join(DIR, 'test', 'test-log.txt'), out.join('\n') + '\n');
process.exit(fails ? 1 : 0);
