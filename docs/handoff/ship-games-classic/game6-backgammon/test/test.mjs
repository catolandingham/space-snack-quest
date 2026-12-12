// Full tap-driven test in headless Chromium: phone upright 390x844 and iPad sideways 1024x768.
// run from the game6-backgammon folder: node test/test.mjs
import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
const file = 'file://' + path.resolve('backgammon.html');
const out = [];
const log = (...a) => { console.log(...a); out.push(a.join(' ')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();
let fails = 0; const check = (ok, what) => { if (!ok) fails++; log(ok ? 'PASS' : 'FAIL', what); };

async function setup(vp, opts = {}) {
  const page = await browser.newPage({ viewport: vp, hasTouch: true, deviceScaleFactor: 2 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => {
    window.__minFont = 999; window.__texts = new Set();
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (s) {
      const m = /(\d+(?:\.\d+)?)px/.exec(this.font); if (m) window.__minFont = Math.min(window.__minFont, +m[1]);
      window.__texts.add(String(s)); return orig.apply(this, arguments);
    };
  });
  await page.goto(file);
  await sleep(400);
  if (opts.fast) await page.evaluate(() => { for (const k of ['rollMs', 'mopsThinkMs', 'mopsAfterRollMs', 'mopsMoveGapMs', 'slideMs', 'hitFlyMs', 'turnEndMs', 'passMs']) TUNING[k] = Math.round(TUNING[k] * 0.3); });
  return { page, errors };
}
const G = (page, fn, arg) => page.evaluate(({ fn, arg }) => { const g = document.getElementById('game').__bg; return new Function('g', 'arg', 'return (' + fn + ')(g, arg)')(g, arg); }, { fn: fn.toString(), arg });
async function tapXY(page, x, y) { await page.touchscreen.tap(x, y); await sleep(30); }
async function tapSpot(page, spot) { const c = await G(page, (g, s) => g._spot(s), spot); await tapXY(page, c.x, c.y); }
async function tapButton(page, id) {
  const b = await G(page, (g, id) => g._S.buttons.find(b => b.id === id), id);
  if (!b) throw new Error('no button ' + id);
  await tapXY(page, b.x + b.w / 2, b.y + b.h / 2);
}
const yellowCount = page => page.evaluate(() => {
  const c = document.getElementById('game'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (r > 170 && g > 130 && b < 100 && r - b > 110 && g - b > 60) n++; } // yellow at any point of its gentle pulse
  return n;
});
const st = page => G(page, g => ({ scr: g._S.screen, phase: g._S.phase, busy: g._S.busy, anim: g._S.anims.length, turn: g._S.turn, mode: g._S.mode, sel: g._S.sel }));
async function waitHuman(page, timeout = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const s = await st(page);
    if (s.scr !== 'play') return s;
    if (!s.busy && !s.anim && (s.mode === 'two' || s.turn === 1) && ['roll', 'move', 'nomove'].includes(s.phase)) return s;
    await sleep(40);
  }
  const dump = await G(page, g => { const S = g._S; return { phase: S.phase, busy: S.busy, anims: S.anims.length, timers: S.timers.length, rolling: !!S.rolling, turn: S.turn, mode: S.mode, sel: S.sel, legal: S.legal, rem: S.rem, dice: S.dice, pos: S.pos, screen: S.screen }; });
  console.log('STUCK', JSON.stringify(dump));
  throw new Error('timeout waiting for a human turn');
}
// plays a whole game by taps; returns stats
async function playGame(page, tag, shots) {
  const stats = { rolls: 0, moves: 0, hitsSeen: 0, passes: 0, bearOffs: 0, doubles: 0, yellowDuringMops: 0, yellowNoSel: 0, yellowSel: 0, yellowRoll: 0 };
  const t0 = Date.now();
  for (let n = 0; n < 3000; n++) {
    const s = await waitHuman(page);
    if (s.scr !== 'play') break;
    if (s.phase === 'roll' || s.phase === 'nomove') {
      if (s.phase === 'nomove') stats.passes++; else stats.rolls++;
      if (stats.rolls === 3 && s.phase === 'roll') stats.yellowRoll = await yellowCount(page);
      if (shots && stats.rolls === 2 && s.phase === 'roll') await page.screenshot({ path: `shots/${tag}-roll.png` });
      await tapSpot(page, 'dice');
      await sleep(60);
      continue;
    }
    // pick a legal move the way a kid might (prefer hits and going home), then tap the piece and its spot
    const mv = await G(page, g => {
      // home first; sometimes a hit; otherwise mostly move the piece furthest back (so games end in a normal number of turns)
      const L = g._S.legal, off = L.filter(m => m.to === 0), hits = L.filter(m => m.hit), r = Math.random();
      const back = Math.max(...L.map(m => m.from)), backs = L.filter(m => m.from === back);
      const P = off.length ? off : hits.length && r < 0.35 ? hits : r < 0.75 ? backs : L;
      const m = P[Math.floor(Math.random() * P.length)];
      return { from: g._spotFor(g._S.turn, m.from), to: g._spotFor(g._S.turn, m.to), hit: m.hit, off: m.to === 0, dice: g._S.dice.length, sel: g._S.sel, fk: m.from };
    });
    if (mv.dice === 4) stats.doubles++;
    if (mv.sel === null && stats.moves > 3 && stats.yellowNoSel === 0) stats.yellowNoSel = await yellowCount(page) || -0;
    if (mv.sel !== mv.fk) await tapSpot(page, mv.from);
    if (stats.moves === 6) { stats.yellowSel = await yellowCount(page); if (shots) await page.screenshot({ path: `shots/${tag}-picked.png` }); }
    await tapSpot(page, mv.to);
    stats.moves++; if (mv.hit) stats.hitsSeen++; if (mv.off) stats.bearOffs++;
    if (shots && mv.hit && !stats.shotHit) { stats.shotHit = 1; await sleep(120); await page.screenshot({ path: `shots/${tag}-hit.png` }); }
    if (mv.off && stats.bearOffs === 3 && shots) { await sleep(150); await page.screenshot({ path: `shots/${tag}-bearing-off.png` }); }
    // sample yellow while Mops (the computer) is playing: must be none
    const s2 = await st(page);
    if (s2.mode === 'mops' && s2.turn === -1 && s2.phase === 'mops') stats.yellowDuringMops += await yellowCount(page);
  }
  for (let i = 0; i < 80; i++) { if ((await st(page)).scr === 'end') break; await sleep(100); }
  stats.secs = ((Date.now() - t0) / 1000).toFixed(1);
  return stats;
}

for (const [vp, tag] of [[{ width: 390, height: 844 }, 'phone'], [{ width: 1024, height: 768 }, 'ipad']]) {
  log(`===== ${tag} ${vp.width}x${vp.height} =====`);
  const { page, errors } = await setup(vp, { fast: true });
  await page.screenshot({ path: `shots/${tag}-1-start.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the start screen`);
  const startBtns = await G(page, g => g._S.buttons.map(b => ({ id: b.id, w: Math.round(b.w), h: Math.round(b.h) })));
  check(startBtns.every(b => b.w >= 44 && b.h >= 44), `${tag}: start buttons >= 44px ${JSON.stringify(startBtns)}`);
  // spot sizes on the board
  const Lb = await G(page, g => { const L = g._L(); return { ph: L.ph, colW: Math.round(L.colW), bar: [Math.round(L.barS.w), L.barH], dice: [Math.round(L.diceR.w), L.barH], tray: [Math.round(L.trayS.w), L.trayH], d: Math.round(L.d) }; });
  log(`${tag}: tap areas: each spot ${Lb.colW}x${Lb.ph}px, bar ${Lb.bar.join('x')}, dice ${Lb.dice.join('x')}, home tray ${Lb.tray.join('x')}, piece ${Lb.d}px`);
  check(Lb.ph >= 44 && Lb.colW >= 44 && Lb.bar[0] >= 44 && Lb.bar[1] >= 44 && Lb.tray[1] >= 44, `${tag}: every board tap area >= 44px`);

  // ---- vs Mops, a whole game by taps ----
  await tapButton(page, 'mode-mops'); await sleep(250);
  check((await G(page, g => g._S.bubble && g._S.bubble.text)) === "Roll 'em, kiddo. Weeee-eenn-nnttt!", `${tag}: Mops's opening line`);
  const r1 = await playGame(page, tag + '-2', true);
  const res1 = await G(page, g => g._S.result);
  log(`${tag}: vs Mops: ${JSON.stringify(r1)} result ${JSON.stringify(res1)}`);
  check((await st(page)).scr === 'end', `${tag}: vs Mops game reached the end card`);
  check(r1.yellowDuringMops === 0, `${tag}: no yellow while Mops plays`);
  check(r1.yellowRoll > 0, `${tag}: yellow line round the dice when it's time to roll (${r1.yellowRoll} px)`);
  check(r1.yellowSel > 0, `${tag}: yellow line round the spots a picked piece can go (${r1.yellowSel} px)`);
  check(!(r1.yellowNoSel > 0), `${tag}: no yellow when nothing is picked (${r1.yellowNoSel})`);
  await sleep(600);
  await page.screenshot({ path: `shots/${tag}-3-endcard-mops.png` });
  check((await yellowCount(page)) === 0, `${tag}: no yellow on the end card`);
  const endBtns = await G(page, g => g._S.buttons.map(b => ({ id: b.id, w: Math.round(b.w), h: Math.round(b.h) })));
  check(['again', 'switch', 'back'].every(id => endBtns.some(b => b.id === id)) && !endBtns.some(b => b.id === 'skip') && endBtns.every(b => b.w >= 44 && b.h >= 44), `${tag}: end card has PLAY AGAIN, switch, BACK TO SHIP, no SKIP, all >= 44px`);
  await page.keyboard.press('Enter'); await page.keyboard.press(' '); await sleep(3000);
  check((await st(page)).scr === 'end', `${tag}: end card still waits after Enter, Space and 3 s`);

  // ---- switch to two players, a whole game by taps ----
  await tapButton(page, 'switch'); await sleep(250);
  check((await st(page)).mode === 'two', `${tag}: switch -> two players`);
  await page.screenshot({ path: `shots/${tag}-4-two-player.png` });
  const r2 = await playGame(page, tag + '-5-two', true);
  const res2 = await G(page, g => g._S.result);
  log(`${tag}: two players: ${JSON.stringify(r2)} result ${JSON.stringify(res2)}`);
  check((await st(page)).scr === 'end', `${tag}: two-player game reached the end card`);
  await sleep(600);
  await page.screenshot({ path: `shots/${tag}-6-endcard-two.png` });
  await tapButton(page, 'again'); await sleep(200);
  const pa = await st(page);
  check(pa.mode === 'two' && pa.turn === -res2.winner, `${tag}: PLAY AGAIN keeps two players and the loser goes first (turn ${pa.turn})`);

  // ---- bar: a knocked-off piece must come back in first; it is picked for you ----
  const E = () => ({ s: new Array(26).fill(0), m: new Array(26).fill(0) });
  let P = E(); P.s[25] = 1; P.s[13] = 5; P.s[6] = 9; P.m[6] = 5; P.m[13] = 5; P.m[8] = 5;
  await G(page, (g, P) => { g._S.mode = 'mops'; g._setPos(P, 1); }, P);
  await G(page, g => g._forceRoll(4, 2)); await tapSpot(page, 'dice'); await sleep(450);
  const bar = await G(page, g => ({ sel: g._S.sel, legal: g._S.legal.map(m => m.from + '>' + m.to) }));
  check(bar.sel === 25 && bar.legal.every(x => x.startsWith('25>')), `${tag}: on the bar: only the bar piece can move, and it is picked (${JSON.stringify(bar)})`);
  await page.screenshot({ path: `shots/${tag}-7-bar.png` });
  await tapSpot(page, 'p21'); await sleep(450);
  check((await G(page, g => g._S.pos.s[25])) === 0 && (await G(page, g => g._S.pos.s[21])) === 1, `${tag}: bar piece came in on spot 21`);

  // ---- blocked: Mops's whole home closed, Squatch on the bar -> can't move, tap the dice to pass ----
  P = E(); P.s[25] = 1; P.s[6] = 14; for (let k = 1; k <= 6; k++) P.m[k] = 2; P.m[13] = 3;
  await G(page, (g, P) => g._setPos(P, 1), P);
  await G(page, g => g._forceRoll(3, 5)); await tapSpot(page, 'dice'); await sleep(450);
  const nm = await G(page, g => ({ phase: g._S.phase, bubble: g._S.bubble && g._S.bubble.text }));
  check(nm.phase === 'nomove' && nm.bubble === 'Stuck? Baaa-ha-ha!', `${tag}: blocked roll waits for a tap on the dice (${JSON.stringify(nm)})`);
  check((await yellowCount(page)) > 0, `${tag}: blocked: the dice get the yellow line`);
  await page.screenshot({ path: `shots/${tag}-8-blocked.png` });
  await sleep(1500);
  check((await G(page, g => g._S.phase)) === 'nomove', `${tag}: blocked: still waiting after 1.5 s (nothing moves on by itself)`);
  await tapSpot(page, 'dice'); await sleep(250);
  check((await G(page, g => g._S.turn)) === -1, `${tag}: tap on the dice passes the turn to Mops`);

  // ---- doubles: four moves ----
  P = BGinit();
  await G(page, (g, P) => g._setPos(P, 1), P);
  await G(page, g => g._forceRoll(3, 3)); await tapSpot(page, 'dice'); await sleep(450);
  check((await G(page, g => g._S.dice.length)) === 4, `${tag}: doubles give four dice`);
  await page.screenshot({ path: `shots/${tag}-9-doubles.png` });
  let used = 0;
  for (let i = 0; i < 4; i++) {
    const mv = await G(page, g => { const m = g._S.legal[0]; return m && { from: g._spotFor(1, m.from), to: g._spotFor(1, m.to), fk: m.from, sel: g._S.sel }; });
    if (!mv) break;
    if (mv.sel !== mv.fk) await tapSpot(page, mv.from);
    await tapSpot(page, mv.to); await sleep(350); used++;
  }
  check(used === 4, `${tag}: played all four moves of a double`);

  // ---- bearing off: all home -> tap a piece, then the home tray ----
  P = E(); P.s[1] = 2; P.s[2] = 1; P.m[18] = 3; P.m[20] = 12;
  await G(page, (g, P) => g._setPos(P, 1), P);
  await G(page, g => g._forceRoll(6, 1)); await tapSpot(page, 'dice'); await sleep(450);
  await tapSpot(page, 'p2'); await sleep(80);
  const tg = await G(page, g => g._S.legal.filter(m => m.from === 2).map(m => m.to));
  await page.screenshot({ path: `shots/${tag}-10-bear-off-target.png` });
  check(tg.includes(0), `${tag}: piece on spot 2 can go home with a 6 (${JSON.stringify(tg)})`);
  await tapSpot(page, 'offS'); await sleep(450);
  check((await G(page, g => g._S.pos.s[0])) === 1, `${tag}: piece went into the home tray`);
  await tapSpot(page, 'p1'); await sleep(60); await tapSpot(page, 'offS'); await sleep(450);
  // last piece: roll and bear off -> win
  await waitHuman(page);
  // Mops then plays; on Squatch's next turn finish
  for (let i = 0; i < 6; i++) {
    const s = await waitHuman(page);
    if (s.scr !== 'play') break;
    if (s.phase !== 'move') { await G(page, g => g._forceRoll(2, 1)); await tapSpot(page, 'dice'); await sleep(450); continue; }
    const mv = await G(page, g => { const m = g._S.legal.find(m => m.to === 0) || g._S.legal[0]; return { from: g._spotFor(1, m.from), to: g._spotFor(1, m.to), fk: m.from, sel: g._S.sel }; });
    if (mv.sel !== mv.fk) await tapSpot(page, mv.from);
    await tapSpot(page, mv.to); await sleep(450);
  }
  await sleep(1200);
  const rw = await G(page, g => g._S.result);
  check(rw && rw.winner === 1 && rw.gammon && rw.points >= 150, `${tag}: last piece home wins; Mops had none home -> big win ${JSON.stringify(rw)}`);
  await page.screenshot({ path: `shots/${tag}-11-endcard-youwin.png` });
  await sleep(500);
  await tapButton(page, 'back'); await sleep(200);
  const lr = await page.evaluate(() => window.__lastResult);
  check(lr && lr.won === true && lr.passed === true && lr.points === rw.points, `${tag}: BACK TO SHIP -> onEnd ${JSON.stringify(lr)}`);

  // ---- SKIP mid-game ----
  await page.mouse.click(vp.width / 2, vp.height / 2 + 10); await sleep(300); // standalone "PLAY BACKGAMMON" button (mouse)
  await tapButton(page, 'mode-mops'); await sleep(300);
  await tapSpot(page, 'dice'); await sleep(200);
  await tapButton(page, 'skip'); await sleep(200);
  const sk = await page.evaluate(() => window.__lastResult);
  check(sk && sk.won === false && sk.passed === true && sk.points === 0, `${tag}: SKIP mid-roll -> onEnd ${JSON.stringify(sk)}`);
  await page.screenshot({ path: `shots/${tag}-12-after-skip.png` });

  const minFont = await page.evaluate(() => window.__minFont);
  check(minFont >= 14, `${tag}: smallest text drawn ${minFont}px (>= 14)`);
  const texts = await page.evaluate(() => [...window.__texts]);
  log(`${tag}: every text drawn: ${JSON.stringify(texts)}`);
  check(errors.length === 0, `${tag}: no console errors ${JSON.stringify(errors)}`);
  await page.close();
}
function BGinit() { const s = new Array(26).fill(0), m = new Array(26).fill(0); for (const [k, n] of [[24, 2], [13, 5], [8, 3], [6, 5]]) { s[k] += n; m[k] += n; } return { s, m }; }

// ---- mouse on a desktop window (no touch) ----
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(file); await sleep(300);
  const b = await G(page, g => g._S.buttons.find(b => b.id === 'mode-two'));
  await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await sleep(250);
  const c = await G(page, g => g._spot('dice')); await page.mouse.click(c.x, c.y); await sleep(800);
  const m = await G(page, g => { const m = g._S.legal[0]; return { from: g._spotFor(1, m.from), to: g._spotFor(1, m.to), fk: m.from, sel: g._S.sel }; });
  if (m.sel !== m.fk) { const p = await G(page, (g, s) => g._spot(s), m.from); await page.mouse.click(p.x, p.y); await sleep(80); }
  const q = await G(page, (g, s) => g._spot(s), m.to); await page.mouse.click(q.x, q.y); await sleep(500);
  const moved = await G(page, g => g._S.dice.filter(d => d.used).length);
  check(moved >= 1 && errors.length === 0, `mouse 1280x800: roll and move by clicking (dice used ${moved}) errors ${JSON.stringify(errors)}`);
  await page.screenshot({ path: 'shots/desktop-mouse.png' });
  await page.close();
}

// ---- embedded the way the leg file runs it: a canvas sized by attributes, SSQ_EMBEDDED, our onEnd ----
{
  const html = fs.readFileSync('backgammon.html', 'utf8');
  const js = html.split('<script>')[1].split('</script>')[0];
  fs.writeFileSync('/tmp/bg-embed.html', `<!doctype html><html><body style="margin:0"><script>window.SSQ_EMBEDDED=true;</script><canvas id="host" width="390" height="700"></canvas><script>${js}
window.got=null; startShipGame(document.getElementById('host'), { onEnd: r => { window.got = r; } });</script></body></html>`);
  const page = await browser.newPage({ viewport: { width: 500, height: 900 }, deviceScaleFactor: 2 });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto('file:///tmp/bg-embed.html'); await sleep(600);
  const sz = await page.evaluate(() => { const c = document.getElementById('host'), r = c.getBoundingClientRect(); return [r.width, r.height, c.width, c.height]; });
  await page.screenshot({ path: 'shots/embedded-start.png' });
  const sk = await page.evaluate(() => document.getElementById('host').__bg._S.buttons.find(b => b.id === 'skip'));
  await page.mouse.click(sk.x + 20, sk.y + 20); await sleep(200);
  const got = await page.evaluate(() => window.got);
  check(sz[0] === 390 && sz[1] === 700 && got && got.passed && got.points === 0 && errors.length === 0, `embedded: canvas stays 390x700 (${sz}), SKIP -> ${JSON.stringify(got)}, errors ${JSON.stringify(errors)}`);
  await page.close();
}
await browser.close();
log(fails ? `${fails} FAILED` : 'ALL PASSED');
fs.writeFileSync('test/test-log.txt', out.join('\n') + '\n');
