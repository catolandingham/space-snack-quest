// Full tap-driven test in headless Chromium: phone upright 390x844 and iPad sideways 1024x768 (touch), plus a desktop with a mouse.
// run from the game8-crazyeights folder: node test/test.mjs
import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
const file = 'file://' + path.resolve('crazyeights.html');
const out = [];
const log = (...a) => { console.log(...a); out.push(a.join(' ')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();
let fails = 0, passes = 0; const check = (ok, what) => { if (!ok) fails++; else passes++; log(ok ? 'PASS' : 'FAIL', what); };
fs.mkdirSync('shots', { recursive: true });

async function setup(vp, opts = {}) {
  const page = await browser.newPage({ viewport: vp, hasTouch: !opts.mouse, deviceScaleFactor: 2 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => {
    window.__minFont = 999; window.__texts = new Set();
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (s) {
      const m = /(\d+(?:\.\d+)?)px/.exec(this.font); if (m && this.canvas && this.canvas.id === 'game') window.__minFont = Math.min(window.__minFont, +m[1]);
      window.__texts.add(String(s)); return orig.apply(this, arguments);
    };
  });
  await page.goto(file);
  await sleep(400);
  if (opts.fast !== false) await page.evaluate(() => { for (const k of ['dealGapMs', 'flyMs', 'mopsThinkMs', 'mopsAfterDrawMs', 'turnEndMs', 'passScreenDelayMs', 'endCardDelayMs']) TUNING[k] = Math.round(TUNING[k] * 0.3); });
  page.__mouse = !!opts.mouse;
  return { page, errors };
}
const G = (page, fn, arg) => page.evaluate(({ fn, arg }) => { const g = document.getElementById('game').__ce; return new Function('g', 'arg', 'return (' + fn + ')(g, arg)')(g, arg); }, { fn: fn.toString(), arg });
async function tapXY(page, x, y) { if (page.__mouse) await page.mouse.click(x, y); else await page.touchscreen.tap(x, y); await sleep(40); }
async function tapButton(page, id) {
  const b = await G(page, (g, id) => g._S.buttons.find(b => b.id === id), id);
  if (!b) throw new Error('no button ' + id);
  await tapXY(page, b.x + b.w / 2, b.y + b.h / 2);
}
const hasButton = (page, id) => G(page, (g, id) => !!g._S.buttons.find(b => b.id === id), id);
const yellowCount = page => page.evaluate(() => {
  const c = document.getElementById('game'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (r > 170 && g > 130 && b < 100 && r - b > 110 && g - b > 60) n++; }
  return n;
});
const st = page => G(page, g => { const S = g._S; return { scr: S.screen, phase: S.phase, busy: S.busy, anim: S.anims.length, turn: S.turn, mode: S.mode, faces: S.faces, n: { s: S.G.hands.s.length, m: S.G.hands.m.length }, pile: S.G.pile.length, suit: S.G.suit }; });
async function waitHuman(page, timeout = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const s = await st(page);
    if (s.scr === 'end') return s;
    if (s.scr === 'play' && !s.busy && !s.anim && ['turn', 'must', 'suit', 'pass'].includes(s.phase)) return s;
    await sleep(30);
  }
  console.log('STUCK', JSON.stringify(await st(page)));
  throw new Error('timeout waiting for a human turn');
}
// the middle of the part of a hand card you can see
const cardTapPoint = c => ({ x: c.x + Math.min(c.visW, c.w) / 2, y: c.y + Math.min(c.visH, c.h) / 2 });
async function tapCard(page, id) { const c = await G(page, (g, id) => g._S.cards.find(c => c.id === id), id); if (!c) throw new Error('card not on screen ' + id); const p = cardTapPoint(c); await tapXY(page, p.x, p.y); }
async function tapDeck(page) { const D = await G(page, g => g._L().deck); await tapXY(page, D.x + D.w / 2, D.y + D.h / 2); }
// one human move: play the first card that fits, pick a snack, pass the device, or draw
async function humanStep(page, s, stats) {
  if (s.phase === 'pass') { await tapButton(page, 'ready'); stats.passes++; return; }
  if (s.phase === 'suit') { await tapButton(page, 'suit-' + ['donut', 'cookie', 'icepop', 'pickle'][stats.moves % 4]); stats.suits++; return; }
  const ids = await G(page, g => g._playable());
  if (ids.length) { await tapCard(page, ids[0]); stats.plays++; }
  else { await tapDeck(page); stats.draws++; }
  stats.moves++;
}
async function playGame(page, tag, stats, max = 400) {
  for (let i = 0; i < max; i++) {
    const s = await waitHuman(page);
    if (s.scr === 'end') return s;
    if (s.mode === 'mops' && s.faces.m) stats.mopsShown++;
    if (s.phase === 'pass' && (s.faces.s || s.faces.m)) stats.passShown++;
    if (s.mode === 'two' && s.phase !== 'pass' && s.faces[s.turn === 's' ? 'm' : 's']) stats.otherShown++;
    await humanStep(page, s, stats);
  }
  throw new Error('game too long');
}
const newStats = () => ({ moves: 0, plays: 0, draws: 0, suits: 0, passes: 0, mopsShown: 0, passShown: 0, otherShown: 0 });

for (const [tag, vp] of [['phone', { width: 390, height: 844 }], ['ipad', { width: 1024, height: 768 }], ['land', { width: 844, height: 390 }]]) {
  log(`---- ${tag} ${vp.width}x${vp.height} ----`);
  const { page, errors } = await setup(vp);
  // 1. start screen
  await page.screenshot({ path: `shots/${tag}-1-start.png` });
  check(await yellowCount(page) === 0, `${tag}: start screen has no yellow`);
  check(await hasButton(page, 'mode-mops') && await hasButton(page, 'mode-two') && await hasButton(page, 'rules') && await hasButton(page, 'skip'), `${tag}: start has PLAY MOPS, 2 PLAYERS, HOW TO PLAY, SKIP`);
  await tapButton(page, 'rules'); await sleep(150);
  check(await page.evaluate(() => document.getElementById('game').__shipRules.R.open), `${tag}: HOW TO PLAY opens the rules card`);
  await page.screenshot({ path: `shots/${tag}-1b-rules.png` });
  const rb = await page.evaluate(() => document.getElementById('game').__shipRules.R.closeRect);
  await tapXY(page, rb.x + rb.w / 2, rb.y + rb.h / 2); await sleep(100);
  check(!(await page.evaluate(() => document.getElementById('game').__shipRules.R.open)), `${tag}: GOT IT closes it`);

  // 2. a whole game against Mops, by taps
  await tapButton(page, 'mode-mops');
  let s = await waitHuman(page);
  await sleep(60);
  await page.screenshot({ path: `shots/${tag}-2-hand.png` });
  const ids0 = await G(page, g => g._playable()), deck0 = await G(page, g => g._deckActive());
  check(s.n.s === 7 && s.n.m === 7 && s.pile === 1, `${tag}: dealt 7 cards each and one face up (${JSON.stringify(s.n)})`);
  check((ids0.length > 0) !== deck0, `${tag}: either cards that fit get the band, or the deck does (fit ${ids0.length}, deck ${deck0})`);
  check(await yellowCount(page) > 0, `${tag}: your turn shows the yellow band`);
  check(!s.faces.m && s.faces.s, `${tag}: your hand face up, Mops's face down`);
  // buttons and sizes
  const small = await G(page, g => g._S.buttons.filter(b => b.w < 44 || b.h < 44).map(b => b.id));
  check(small.length === 0, `${tag}: every button at least 44x44 (${small})`);
  const stats = newStats();
  // watch Mops's turn: no yellow
  {
    const ids = await G(page, g => g._playable());
    if (ids.length) await tapCard(page, ids[0]); else await tapDeck(page);
    stats.moves++;
    let saw = false, yel = -1;
    for (let k = 0; k < 100; k++) { const q = await st(page); if (q.phase === 'suit') { await tapButton(page, 'suit-donut'); continue; } if (q.phase === 'mops') { saw = true; yel = await yellowCount(page); break; } await sleep(15); }
    check(saw && yel === 0, `${tag}: Mops's turn has no yellow (${saw}, ${yel})`);
  }
  s = await playGame(page, tag, stats);
  check(s.scr === 'end', `${tag}: game vs Mops reached the end card after ${stats.moves} moves (${stats.plays} plays, ${stats.draws} draws, ${stats.suits} snack picks)`);
  check(stats.mopsShown === 0, `${tag}: Mops's cards were never face up during the game`);
  await sleep(500);
  await page.screenshot({ path: `shots/${tag}-3-endcard-mops.png` });
  check(!(await hasButton(page, 'skip')) && await hasButton(page, 'help'), `${tag}: end card has no SKIP, keeps the "?"`);
  check(await hasButton(page, 'again') && await hasButton(page, 'switch') && await hasButton(page, 'back'), `${tag}: end card has PLAY AGAIN, the mode switch, BACK TO SHIP`);
  check(await yellowCount(page) === 0, `${tag}: end card has no yellow`);
  await sleep(2000); await page.keyboard.press('Enter'); await page.keyboard.press('Space'); await sleep(200);
  check((await st(page)).scr === 'end', `${tag}: end card waits (2.5 s, Enter, Space)`);
  const res0 = await G(page, g => g._S.result);
  // PLAY AGAIN
  await tapButton(page, 'again'); s = await waitHuman(page);
  check(s.scr === 'play' && s.mode === 'mops' && s.n.s === 7, `${tag}: PLAY AGAIN starts a new game vs Mops`);

  // 3. an 8: pick the snack
  await G(page, g => g._setup({ mode: 'mops', s: [['pickle', 8], ['donut', 3], ['icepop', 9]], m: [['donut', 2], ['cookie', 3], ['pickle', 5], ['icepop', 1]], top: ['cookie', 5], draw: [['donut', 6], ['icepop', 6], ['cookie', 7]] }));
  await sleep(80);
  let ids = await G(page, g => g._playable());
  check(ids.length === 1, `${tag}: only the 8 fits a 5 of cookies (${ids.length})`);
  const before = await st(page);
  await tapCard(page, ids[0]); await sleep(50);
  s = await waitHuman(page);
  check(s.phase === 'suit' && s.n.s === before.n.s - 1, `${tag}: playing the 8 opens PICK A SNACK`);
  await sleep(60);
  await page.screenshot({ path: `shots/${tag}-4-pick-snack.png` });
  check(await yellowCount(page) === 0, `${tag}: the snack picker has no yellow (plain buttons)`);
  const sb = await G(page, g => g._S.buttons.filter(b => b.id.startsWith('suit-')).map(b => [b.w, b.h]));
  check(sb.length === 4 && sb.every(([w, h]) => w >= 44 && h >= 44), `${tag}: four snack buttons, each at least 44 px (${JSON.stringify(sb)})`);
  await tapButton(page, 'suit-icepop'); await sleep(60);
  s = await st(page);
  check(s.suit === 'icepop', `${tag}: picking ICE POP sets the snack to match (${s.suit})`);
  await sleep(100);
  await page.screenshot({ path: `shots/${tag}-4b-after-pick.png` });
  // Mops must follow ice pop: he has icepop 1
  s = await waitHuman(page);
  check(s.pile >= 3 || s.n.m >= 4, `${tag}: Mops took his turn after the pick`);

  // 4. a card that doesn't fit does nothing; draw when stuck
  await G(page, g => g._setup({ mode: 'mops', s: [['donut', 3], ['icepop', 9]], m: [['donut', 2], ['cookie', 3], ['pickle', 5]], top: ['cookie', 5], draw: [['cookie', 9], ['pickle', 6]] }));
  await sleep(80);
  check(await G(page, g => g._deckActive()) && (await G(page, g => g._playable())).length === 0, `${tag}: nothing fits, so the deck is where to go`);
  check(await yellowCount(page) > 0, `${tag}: the deck has the yellow band`);
  const cs = await G(page, g => g._S.cards.map(c => c.id));
  await tapCard(page, cs[0]); await sleep(100);
  s = await st(page);
  check(s.n.s === 2 && s.phase === 'turn', `${tag}: tapping a card that doesn't fit does nothing`);
  await tapDeck(page); await sleep(30);
  s = await waitHuman(page);
  check(s.n.s === 3 && s.turn === 's' && s.phase === 'turn' && await G(page, g => g._deckActive()), `${tag}: classic: drew a pickle 6 that doesn't fit, so you keep drawing (still your turn, the deck still lit)`);
  await tapDeck(page);
  s = await waitHuman(page);
  ids = await G(page, g => g._playable());
  check(s.phase === 'must' && ids.length === 1, `${tag}: drew a cookie 9 that fits: only it has the band`);
  await page.screenshot({ path: `shots/${tag}-5-drew-a-fit.png` });
  await tapCard(page, ids[0]); await sleep(300);
  s = await st(page);
  check(s.n.s === 3 && s.pile === 2, `${tag}: and tapping it plays it`);

  // 4b. classic: the deck is empty and nothing fits: PASS. Both pass: a blocked game, the fewer cards win
  await G(page, g => g._setup({ mode: 'mops', s: [['donut', 3], ['icepop', 9]], m: [['donut', 2], ['icepop', 3], ['pickle', 6]], top: ['cookie', 5], draw: [] }));
  await sleep(120);
  check(await G(page, g => g._deckActive()) && (await page.evaluate(() => [...window.__texts].includes('PASS'))), `${tag}: empty deck and nothing fits: the deck spot says PASS and is where to go`);
  await page.screenshot({ path: `shots/${tag}-5b-pass.png` });
  await tapDeck(page);
  for (let k = 0; k < 200; k++) { const q = await st(page); if (q.scr !== 'play') break; await sleep(20); }
  await sleep(1600); s = await st(page);
  const rb0 = await G(page, g => g._S.result);
  check(s.scr === 'end' && rb0 && rb0.winner === 1, `${tag}: you pass, Mops can't play or draw either: blocked game, you have fewer cards: you win (${JSON.stringify(rb0)})`);

  // 5. a big fanned hand: every card keeps a 44x44 bit you can tap, and taps go to the right card
  const big = [];
  for (const su of ['donut', 'cookie', 'icepop', 'pickle']) for (const n of [1, 2, 3, 4, 6]) big.push([su, n]);
  big.push(['donut', 8]);
  await G(page, (g, big) => g._setup({ mode: 'mops', s: big, m: [['donut', 5], ['cookie', 7]], top: ['pickle', 9] }), big);
  await sleep(100);
  await page.screenshot({ path: `shots/${tag}-6-big-hand.png` });
  const geo = await G(page, g => { const out = []; const W = g._L().hand; for (const c of g._S.cards) { const vw = Math.min(c.visW, c.w), vh = Math.min(c.visH, c.h); let ok = vw >= 44 && vh >= 44; if (ok) { const x0 = c.x + (vw - 44) / 2, y0 = c.y + (vh - 44) / 2; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const h = g._cardAt(x0 + 1 + i * 10.5, y0 + 1 + j * 10.5); if (!h || h.id !== c.id) ok = false; } } out.push({ id: c.id, ok, vw: Math.round(vw), vh: Math.round(vh), inside: c.x >= 0 && c.y >= 0 && c.x + c.w <= innerWidth && c.y + c.h <= innerHeight }); } return out; });
  check(geo.length === 21 && geo.every(c => c.ok), `${tag}: all 21 cards of a big hand keep 44x44 px uncovered and tappable (least ${Math.min(...geo.map(c => c.vw))}x${Math.min(...geo.map(c => c.vh))})`);
  check(geo.every(c => c.inside), `${tag}: the whole big hand is on screen`);
  ids = await G(page, g => g._playable());
  const pick = ids[Math.floor(ids.length / 2)];
  await tapCard(page, pick); await sleep(40);
  s = await st(page);
  const pileTop = await G(page, g => g._S.G.pile[g._S.G.pile.length - 1].id);
  check(pileTop === pick, `${tag}: tapping a card in the middle of the fan plays that card`);

  // 6. the rules card pauses the game (Mops waits)
  await G(page, g => g._setup({ mode: 'mops', s: [['donut', 3], ['icepop', 9]], m: [['cookie', 2], ['cookie', 3], ['pickle', 5]], top: ['cookie', 5], turn: 'm' }));
  await sleep(10);
  await tapButton(page, 'help'); await sleep(1500);
  const p1 = await st(page);
  check(p1.pile === 1 && p1.n.m === 3, `${tag}: with the rules card open Mops doesn't move`);
  const rb2 = await page.evaluate(() => document.getElementById('game').__shipRules.R.closeRect);
  await tapXY(page, rb2.x + rb2.w / 2, rb2.y + rb2.h / 2);
  s = await waitHuman(page);
  check(s.turn === 's' && (s.pile === 2 || s.n.m === 4), `${tag}: after GOT IT he plays on (${JSON.stringify(s)})`);

  // 7. a win: YOU WIN! and BACK TO SHIP reports it
  await G(page, g => g._setup({ mode: 'mops', s: [['cookie', 2]], m: [['donut', 5], ['pickle', 7], ['icepop', 1]], top: ['cookie', 5] }));
  await sleep(60);
  ids = await G(page, g => g._playable());
  await tapCard(page, ids[0]);
  s = await waitHuman(page);
  await sleep(500);
  await page.screenshot({ path: `shots/${tag}-7-endcard-youwin.png` });
  check(s.scr === 'end' && (await page.evaluate(() => [...window.__texts].includes('YOU WIN!'))), `${tag}: last card played: YOU WIN!`);
  await tapButton(page, 'back'); await sleep(200);
  const r1 = await page.evaluate(() => window.__lastResult);
  check(r1 && r1.won === true && r1.passed === true && r1.points === 115, `${tag}: BACK TO SHIP -> ${JSON.stringify(r1)} (100 + 5 for each of Mops's 3 cards)`);
  check(errors.length === 0, `${tag}: no console errors (${errors.join(' | ')})`);
  await page.close();

  // 8. two players: the pass screen hides both hands
  {
    const { page, errors } = await setup(vp);
    await tapButton(page, 'mode-two');
    let s = await waitHuman(page);
    check(s.phase === 'pass' && s.turn === 's' && !s.faces.s && !s.faces.m, `${tag} 2P: first a pass screen (PASS TO SQUATCH), no card faces drawn`);
    await page.screenshot({ path: `shots/${tag}-8-pass-to-squatch.png` });
    check(await page.evaluate(() => [...window.__texts].includes('PASS TO SQUATCH')), `${tag} 2P: it says PASS TO SQUATCH`);
    await tapButton(page, 'ready'); s = await waitHuman(page);
    check(s.phase !== 'pass' && s.faces.s && !s.faces.m, `${tag} 2P: READY shows Squatch's hand only`);
    await page.screenshot({ path: `shots/${tag}-8b-two-squatch-turn.png` });
    const stats = newStats(); await humanStep(page, s, stats);
    s = await waitHuman(page);
    if (s.phase === 'suit') { await humanStep(page, s, stats); s = await waitHuman(page); }
    check(s.phase === 'pass' && s.turn === 'm' && !s.faces.s && !s.faces.m, `${tag} 2P: after Squatch's turn, PASS TO MOPS with no card faces`);
    await page.screenshot({ path: `shots/${tag}-8c-pass-to-mops.png` });
    await tapButton(page, 'ready'); s = await waitHuman(page);
    check(s.faces.m && !s.faces.s, `${tag} 2P: READY shows Mops's hand only (at the bottom)`);
    await page.screenshot({ path: `shots/${tag}-8d-two-mops-turn.png` });
    s = await playGame(page, tag, stats, 600);
    check(s.scr === 'end' && stats.passShown === 0 && stats.otherShown === 0, `${tag} 2P: a whole game by taps (${stats.passes} passes); no hand ever shown on a pass screen or to the other player`);
    await sleep(500);
    await page.screenshot({ path: `shots/${tag}-9-endcard-two.png` });
    const res = await G(page, g => g._S.result);
    check(await page.evaluate(w => [...window.__texts].includes(w === 1 ? 'SQUATCH WINS!' : w === -1 ? 'MOPS WINS!' : "IT'S A TIE!"), res.winner), `${tag} 2P: end card names the winner (${res.winner})`);
    await tapButton(page, 'again'); s = await waitHuman(page);
    check(s.mode === 'two' && s.turn === (res.winner === 1 ? 'm' : 's'), `${tag} 2P: PLAY AGAIN keeps 2 players and whoever lost goes first (${s.turn})`);
    // SKIP at any moment
    await tapButton(page, 'skip'); await sleep(200);
    const r = await page.evaluate(() => window.__lastResult);
    check(r && r.won === false && r.passed === true && r.points === 0, `${tag}: SKIP on a pass screen -> ${JSON.stringify(r)}`);
    const minF = await page.evaluate(() => window.__minFont);
    check(minF >= 14, `${tag}: smallest text ${minF} px`);
    check(errors.length === 0, `${tag} 2P: no console errors (${errors.join(' | ')})`);
    await page.close();
  }
  // 9. SKIP during Mops's turn, during the deal, on the snack picker
  for (const when of ['deal', 'mops', 'suit']) {
    const { page, errors } = await setup(vp, { fast: false });
    await tapButton(page, 'mode-mops'); await sleep(100);
    if (when === 'mops') { await G(page, g => g._setup({ mode: 'mops', s: [['donut', 3]], m: [['cookie', 2], ['cookie', 3]], top: ['cookie', 5], turn: 'm' })); await sleep(50); }
    if (when === 'suit') { await G(page, g => g._setup({ mode: 'mops', s: [['donut', 8], ['donut', 3]], m: [['cookie', 2]], top: ['cookie', 5] })); await sleep(60); await tapCard(page, (await G(page, g => g._playable()))[0]); await sleep(500); }
    await tapButton(page, 'skip'); await sleep(200);
    const r = await page.evaluate(() => window.__lastResult);
    check(r && r.won === false && r.passed === true && r.points === 0 && errors.length === 0, `${tag}: SKIP during ${when} -> ${JSON.stringify(r)}`);
    if (when === 'deal') await page.screenshot({ path: `shots/${tag}-10-after-skip.png` });
    await page.close();
  }
}

// ---- desktop with a mouse ----
{
  const { page, errors } = await setup({ width: 1280, height: 800 }, { mouse: true });
  await tapButton(page, 'mode-mops');
  const stats = newStats();
  const s = await playGame(page, 'desktop', stats);
  check(s.scr === 'end' && errors.length === 0, `desktop mouse: a whole game by clicks (${stats.moves} moves), no errors`);
  await page.screenshot({ path: 'shots/desktop-mouse.png' });
  await page.close();
}

// ---- embedded the way the leg file runs it: a canvas sized by attributes, SSQ_EMBEDDED, our onEnd ----
{
  const html = fs.readFileSync('crazyeights.html', 'utf8');
  const js = html.split('<script>')[1].split('</script>')[0];
  fs.writeFileSync('/tmp/ce-embed.html', `<!doctype html><html><body style="margin:0"><script>window.SSQ_EMBEDDED=true;</script><canvas id="host" width="390" height="700"></canvas><script>${js}
window.got=null; startShipGame(document.getElementById('host'), { onEnd: r => { window.got = r; } });</script></body></html>`);
  const page = await browser.newPage({ viewport: { width: 500, height: 900 }, deviceScaleFactor: 2 });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto('file:///tmp/ce-embed.html'); await sleep(600);
  const sz = await page.evaluate(() => { const c = document.getElementById('host'), r = c.getBoundingClientRect(); return [r.width, r.height, c.width, c.height]; });
  await page.screenshot({ path: 'shots/embedded-start.png' });
  const sk = await page.evaluate(() => document.getElementById('host').__ce._S.buttons.find(b => b.id === 'skip'));
  await page.mouse.click(sk.x + 20, sk.y + 20); await sleep(200);
  const got = await page.evaluate(() => window.got);
  check(sz[0] === 390 && sz[1] === 700 && got && got.passed && got.points === 0 && errors.length === 0, `embedded: canvas stays 390x700 (${sz}), SKIP -> ${JSON.stringify(got)}, errors ${JSON.stringify(errors)}`);
  await page.close();
}
// ---- the file itself: one self-contained file, the words, the art ----
{
  const html = fs.readFileSync('crazyeights.html', 'utf8');
  check(!/<script[^>]+src=|<link[^>]+href=|@import|url\(|fetch\(|XMLHttpRequest|new Image\(/.test(html), 'file: nothing loaded from anywhere');
  check((html.match(/function drawSquatch\s*\(/g) || []).length === 1 && (html.match(/function drawMops\s*\(/g) || []).length === 1, 'file: drawSquatch and drawMops each defined once');
  const art = s => s.slice(s.indexOf('/* ===== APPROVED ART START'), s.indexOf('/* ===== APPROVED ART END'));
  const bg = fs.readFileSync('../game6-backgammon/backgammon.html', 'utf8');
  check(art(html) === art(bg) && art(html).length > 1000, 'file: the character art is byte for byte the same as backgammon.html');
  const ui = s => s.slice(s.indexOf('/* ===== SHIP UI START'), s.indexOf('/* ===== SHIP UI END'));
  check(ui(html) === ui(fs.readFileSync('../shipui/ship-ui.js', 'utf8')), 'file: the shared ship UI is the same as shipui/ship-ui.js');
  const yel = s => s.slice(s.indexOf('/* ===== APPROVED YELLOW START'), s.indexOf('/* ===== APPROVED YELLOW END'));
  check(yel(html) === yel(bg), 'file: the approved yellow block is the same as backgammon.html');
  const words = html.slice(html.indexOf('const WORDS'), html.indexOf('/* =====================================================================\n   CHARACTERS'));
  const lines = [...words.matchAll(/\bm[A-Z]\w*: ['"](.*)['"],/g)].map(m => m[1]);
  check(lines.length >= 6 && lines.length <= 10 && lines.every(l => l.split(/\s+/).length < 8), `file: ${lines.length} Mops lines, each under 8 words`);
  check(!/\u2014/.test(words) && !/\u2014/.test(html.slice(html.indexOf('const SHIP_RULES'), html.indexOf('const SHIP_RULES_DIAGRAM'))), 'file: no em dashes in the words');
  check(!/#ffcf33|#ffd|gold/i.test(html.slice(html.indexOf('const CE_INK'), html.indexOf('function startShipGame'))), 'file: no yellow or gold in the card art');
}
await browser.close();
log(fails ? `${fails} FAILED, ${passes} passed` : `ALL PASSED (${passes})`);
fs.writeFileSync('test/test-log.txt', out.join('\n') + '\n');
