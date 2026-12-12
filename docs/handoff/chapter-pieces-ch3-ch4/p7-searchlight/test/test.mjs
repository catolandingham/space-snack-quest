// Full test, headless Chromium: phone upright 390x844 (touch), iPad sideways 1024x768 (touch), phone sideways 844x390 (touch),
// desktop 1280x800 (mouse). Run from the p7-searchlight folder: node test/test.mjs [phone,ipad,land,mouse,skip,rules]
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path'; import fs from 'fs';
const file = 'file://' + path.resolve('searchlight.html');
const bot = fs.readFileSync(path.resolve('test/bot.js'), 'utf8');
const out = []; const log = (...a) => { console.log(...a); out.push(a.join(' ')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0, passes = 0; const check = (ok, what) => { ok ? passes++ : fails++; log(ok ? 'PASS' : 'FAIL', what); };
const browser = await chromium.launch();

async function setup(vp, touch = true) {
  const page = await browser.newPage({ viewport: vp, hasTouch: touch, deviceScaleFactor: 2 });
  page.on('crash', () => log('PAGE CRASHED'));
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    // smallest text as it really lands on screen (font size x the drawing's scale), and when sound starts
    window.__minFont = 999; window.__smallText = ''; window.__acMade = 0; window.__sqDraws = [];
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (s) {
      const m = /(\d+(?:\.\d+)?)px/.exec(this.font);
      if (m && this.canvas && this.canvas.id === 'game' && String(s).trim()) {
        const dpr = this.canvas.width / this.canvas.getBoundingClientRect().width, k = Math.hypot(this.getTransform().a, this.getTransform().b) / dpr;
        const px = +m[1] * k; if (px < window.__minFont) { window.__minFont = px; window.__smallText = String(s); }
      }
      return orig.apply(this, arguments);
    };
    const AC = window.AudioContext; window.AudioContext = function () { window.__acMade++; return new AC(); };
    window.__results = [];
  });
  await page.goto(file); await sleep(300);
  return { page, errors };
}
const G = (page, fn, arg) => page.evaluate(({ fn, arg }) => { const g = document.getElementById('game').__sl; return new Function('g', 'S', 'arg', 'return (' + fn + ')(g, S, arg)')(g, g._S, arg); }, { fn: fn.toString(), arg });
const st = (page) => G(page, (g, S) => ({ state: S.state, intro: S.introStep, cs: S.caughtStep, end: S.endStep, stretch: S.stretch, catches: S.catches, ended: S.ended, pose: S.sq.pose, x: S.sq.x, y: S.sq.y, can: S.sq.can }));
async function tap(page, x, y, touch) { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await sleep(60); }
async function tapBtn(page, id, touch) { const b = await G(page, (g, S, id) => S.buttons.find((b) => b.id === id), id); if (!b) throw new Error('no button ' + id + ' ' + JSON.stringify(await st(page))); await tap(page, b.x + b.w / 2, b.y + b.h / 2, touch); }
const results = (page) => page.evaluate(() => window.__results);
// yellow = hue 38..70 degrees, strong and bright (the gold #ffcf33 and its soft ring)
const yellowOutside = (page, boxes) => page.evaluate((boxes) => {
  const c = document.getElementById('game'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = c.width / c.getBoundingClientRect().width;
  let n = 0, inside = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 0.6 || mx - mn < 0.5 * mx) continue;
    let h = mx === r ? 60 * (((g - b) / (mx - mn)) % 6) : mx === g ? 60 * ((b - r) / (mx - mn) + 2) : 60 * ((r - g) / (mx - mn) + 4); if (h < 0) h += 360;
    if (h < 38 || h > 70) continue;
    const p = i / 4, x = (p % c.width) / s, y = Math.floor(p / c.width) / s;
    if (boxes.some((bx) => x >= bx.x && x <= bx.x + bx.w && y >= bx.y && y <= bx.y + bx.h)) inside++; else n++;
  }
  return { outside: n, inside };
}, boxes);
// the go-here boxes on screen right now: the gate patch, and (stretch 1, until he has hidden once) the patch in front of the first can
const goBoxes = (page) => G(page, (g, S) => {
  const D = LOT[S.stretch], L = g._L(), k = L.sc, B = [];
  const e = D.exit; B.push({ x: L.wx + (e.x - 8) * k, y: L.wy + (e.y - 8) * k, w: (e.w + 16) * k, h: (e.h + 16) * k });
  if (S.stretch === 0 && !S.hidOnce) { const c = D.cans[0]; B.push({ x: L.wx + (c.x - 50) * k, y: L.wy + (c.y - 2) * k, w: 100 * k, h: 52 * k }); }
  return B;
});
const btnBoxesPadded = (page) => G(page, (g, S) => S.buttons.map((b) => ({ x: b.x - 20, y: b.y - 20, w: b.w + 40, h: b.h + 40 })));
async function checkButtons(page, tag) { const bs = await G(page, (g, S) => S.buttons.map((b) => [b.id, Math.round(b.w), Math.round(b.h)])); const small = bs.filter((b) => b[1] < 44 || b[2] < 44); check(!small.length && bs.length > 0, `${tag}: every button at least 44x44 (${bs.map((b) => b.join(' ')).join(', ')})`); }
const toStretch = (page, n) => G(page, (g, S, n) => { g._start(); g._load(n); return true; }, n);
async function waitState(page, want, timeout = 8000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { const s = await st(page); if (s.state === want) return s; await sleep(30); } throw new Error('timeout waiting for ' + want + ' ' + JSON.stringify(await st(page))); }
// stand Squatch in the middle of a searchlight's patch (light i)
const standInLight = (page, i = 0) => G(page, (g, S, i) => { const c = g._lightPos(i, S.lt); S.sq.path = []; S.sq.pose = 'stand'; S.sq.x = c.x; S.sq.y = c.y + 8; return true; }, i);
const realtime = (page) => page.evaluate(() => { const g = document.getElementById('game').__sl; let last = performance.now(); (function f(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!g._S.ended) { g._step(dt); g._draw(); requestAnimationFrame(f); } })(performance.now()); });

async function suite(vp, tag, touch) {
  log(`\n=== ${tag} ${vp.width}x${vp.height} ${touch ? 'touch' : 'mouse'} ===`);
  let { page, errors } = await setup(vp, touch);
  // ---- the opening waits ----
  await sleep(2500);
  let s = await st(page); check(s.state === 'intro' && s.intro === 0, `${tag}: the first bubble waits (still there after 2.5 s)`);
  await page.keyboard.press('Space'); await page.keyboard.press('Enter'); await sleep(200);
  s = await st(page); check(s.state === 'intro' && s.intro === 0, `${tag}: Space and Enter do not skip the first bubble`);
  check(await page.evaluate(() => window.__acMade) === 0, `${tag}: no sound before the first tap`);
  await checkButtons(page, tag + ' opening');
  let y = await yellowOutside(page, await goBoxes(page));
  check(y.outside === 0 && y.inside > 0, `${tag}: opening: yellow only on the go-here patches (outside ${y.outside}, on them ${y.inside})`);
  await tapBtn(page, 'next', touch); s = await st(page); check(s.state === 'intro' && s.intro === 1, `${tag}: NEXT shows Mops's second line`);
  check(await page.evaluate(() => window.__acMade) === 1, `${tag}: sound starts on the first tap`);
  await sleep(3400); y = await yellowOutside(page, (await goBoxes(page)).concat(await btnBoxesPadded(page)));
  check(y.outside === 0, `${tag}: after 3 s the only new yellow is the soft ring round GO (outside ${y.outside})`);
  await tapBtn(page, 'go', touch); s = await st(page); check(s.state === 'play', `${tag}: GO starts the crossing`);
  // ---- moving by touch / mouse ----
  const before = await st(page);
  const tgt = await G(page, (g, S) => g._toScreen(S.sq.x + 30, S.sq.y - 90));
  await tap(page, tgt.x, tgt.y, touch); await sleep(500);
  s = await st(page); check(s.y < before.y - 20, `${tag}: a ${touch ? 'tap' : 'click'} on the dock walks Squatch there (${Math.round(before.y)} -> ${Math.round(s.y)})`);
  if (touch) {
    const a = await G(page, (g, S) => g._toScreen(S.sq.x, S.sq.y - 40)), b2 = await G(page, (g, S) => g._toScreen(S.sq.x - 40, S.sq.y - 40));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y }] });
    for (let k = 1; k <= 8; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (b2.x - a.x) * k / 8, y: a.y }] }); await sleep(40); }
    const x0 = (await st(page)).x; await sleep(400); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    s = await st(page); check(s.x < x0 - 5 || s.x < before.x - 5, `${tag}: dragging leads him along`);
  }
  await checkButtons(page, tag + ' play');
  y = await yellowOutside(page, await goBoxes(page)); check(y.outside === 0, `${tag}: play: no yellow except the go-here patches (outside ${y.outside})`);
  // ---- hiding: a tap on a can, the HIDE button, COME OUT ----
  await G(page, (g, S) => { g._pause(); S.lt = 0; S.sq.path = []; S.sq.pose = 'stand'; const c = S.cans[1]; S.sq.x = c.x - 60; S.sq.y = c.y + 70; });
  await realtime(page);
  const ct = await G(page, (g, S) => { const c = S.cans[1]; return g._toScreen(c.x, c.y - 30); });
  await tap(page, ct.x, ct.y, touch); await sleep(1900);
  s = await st(page); check(s.pose === 'hidden' && s.can === 1, `${tag}: a ${touch ? 'tap' : 'click'} on a can walks him there and he hops in (${s.pose})`);
  const drawn = await G(page, (g, S) => { const orig = window.drawSquatch; let n = 0; window.drawSquatch = function () { n++; return orig.apply(this, arguments); }; g._draw(); window.drawSquatch = orig; return n; });
  check(drawn === 0, `${tag}: a hidden Squatch is not drawn at all (nobody peeks out of the can): ${drawn} draws`);
  const lab = await G(page, (g, S) => S.buttons.map((b) => b.id)); check(lab.includes('hide'), `${tag}: the big HIDE / COME OUT button is there`);
  await tapBtn(page, 'hide', touch); await sleep(500); s = await st(page); check(s.pose === 'stand', `${tag}: COME OUT climbs him out`);
  await tapBtn(page, 'hide', touch); await sleep(2500); s = await st(page); check(s.pose === 'hidden', `${tag}: HIDE sends him to the nearest can and in`);
  // a light parked right on his can for 3 s does nothing
  await G(page, (g, S) => { g._pause(); const c = S.cans[S.sq.can], L0 = LOT[S.stretch].lights[0]; L0.route = { pts: [[c.x, c.y - 10], [c.x + 1, c.y - 10]], speed: 1, wait: 99 }; L0.route._legs = null; L0.t0 = 0; S.lt = 0; });
  await G(page, (g, S) => { for (let k = 0; k < 100; k++) g._step(1 / 30); return 1; });
  s = await st(page); check(s.state === 'play' && s.catches === 0, `${tag}: a hidden Squatch sits under a searchlight for 3.3 s and is never seen`);
  await page.close(); ({ page, errors } = await setup(vp, touch)); await G(page, (g) => g._pause());
  await toStretch(page, 0);
  // ---- seen: the light reacts the instant it touches him, then he's caught ----
  await G(page, (g, S) => { g._pause(); });
  await standInLight(page, 0);
  const react = await G(page, (g, S) => { g._step(1 / 30); return { m: S.meters[0], mark: S.lightMark }; });
  check(react.m > 0 && react.mark === 0, `${tag}: the light reacts the moment it touches him (warning meter ${react.m.toFixed(2)}, the "?" starts)`);
  await G(page, (g, S) => { for (let k = 0; k < 40; k++) g._step(1 / 30); g._draw(); });
  s = await st(page); const sec1 = await G(page, (g, S) => !!S.sec);
  check(s.state === 'play' && sec1 && s.catches === 0, `${tag}: standing in a light is a sighting: security comes (Chapter 2: sighting, then security), not yet a lockup`);
  await G(page, (g, S) => { for (let k = 0; k < 400 && S.state === 'play'; k++) g._step(1 / 30); g._draw(); });
  s = await st(page); check(s.state === 'caught' && s.catches === 1, `${tag}: security reaches him: the LOCKUP card`);
  await G(page, (g, S) => { for (let k = 0; k < 30; k++) g._step(1 / 30); g._draw(); });
  await realtime(page);
  await sleep(3500); await page.keyboard.press('Space'); await page.keyboard.press('Enter'); await sleep(200);
  s = await st(page); check(s.state === 'caught' && s.cs === 1, `${tag}: the LOCKUP card waits 3.5 s and Space/Enter do not move it on`);
  await checkButtons(page, tag + ' caught card');
  y = await yellowOutside(page, await btnBoxesPadded(page)); check(y.outside === 0, `${tag}: caught card: no yellow but the soft ring round TRY AGAIN (outside ${y.outside})`);
  await tapBtn(page, 'again', touch); s = await st(page); check(s.state === 'play' && s.stretch === 0, `${tag}: TRY AGAIN goes back to the start of the stretch`);
  const back = await G(page, (g, S) => [S.sq.x, S.sq.y, LOT[S.stretch].start, S.lt]); check(Math.abs(back[0] - back[2][0]) < 1 && Math.abs(back[1] - back[2][1]) < 1 && back[3] < 0.2, `${tag}: ...with Squatch back at the start and the lights starting over`);
  // ---- no chances any more (Brian 2026-12-10: exactly Chapter 1): a lockup restarts the stretch, never ends the run; hidden, security leaves ----
  await G(page, (g) => g._pause());
  for (let c = 0; c < 3; c++) {
    await standInLight(page, 0); await G(page, (g, S) => { for (let k = 0; k < 500 && S.state !== 'caught'; k++) g._step(1 / 30); for (let k = 0; k < 30; k++) g._step(1 / 30); g._draw(); });
    await G(page, (g, S) => { S.buttons.find((b) => b.id === 'again').fn(); });
  }
  s = await st(page); check(s.catches === 4 && s.state === 'play', `${tag}: four lockups in a row and he is still playing (no three-chance rule; ${s.catches})`);
  await standInLight(page, 0); await G(page, (g, S) => { for (let k = 0; k < 40; k++) g._step(1 / 30); S.sq.pose = 'hidden'; S.sq.can = 0; for (let k = 0; k < 500; k++) g._step(1 / 30); });
  s = await st(page); const lost = await G(page, (g, S) => !!S.sec);
  check(s.state === 'play' && s.catches === 4 && !lost, `${tag}: hidden in a can, security walks off ("They lost you.") and no lockup`);
  await G(page, (g, S) => { S.sq.pose = 'stand'; });
  // ---- stretch 3: the gate bot, the song ----
  await G(page, (g) => g._pause()); await toStretch(page, 2);
  await G(page, (g, S) => { const ids = S.buttons; return 1; });
  await G(page, (g) => g._draw());
  const ids3 = await G(page, (g, S) => S.buttons.map((b) => b.id)); check(ids3.includes('sing') && ids3.includes('hide'), `${tag}: stretch 3 has SING next to HIDE (${ids3.join(', ')})`);
  await checkButtons(page, tag + ' stretch 3');
  y = await yellowOutside(page, await goBoxes(page)); check(y.outside === 0, `${tag}: stretch 3: no yellow except the gate patch (outside ${y.outside})`);
  // ---- win, through the real gates, by the pretend player ----
  await page.close(); ({ page, errors } = await setup(vp, touch));
  await page.addScriptTag({ content: bot });
  const r = await page.evaluate(() => window.__runBot({ rt: 0.3, blunder: 0, look: 1.0, err: 0, margin: 8, patience: 99, singProb: 1, pnoise: 0, seed: 5 }, 300));
  check(r.won, `${tag}: winning is reachable (careful pretend player: won=${r.won}, ${r.time}s, caught ${r.catches})`);
  await G(page, (g) => g._draw());
  check((await st(page)).state === 'won', `${tag}: reaching the gate shows the win`);
  await realtime(page); await sleep(1200);
  await checkButtons(page, tag + ' win bubble');
  await page.keyboard.press('Enter'); await page.keyboard.press('Space'); s = await st(page); check(s.state === 'won' && s.end === 0, `${tag}: Mops's bubble waits; Space/Enter do not skip it`);
  await tapBtn(page, 'next', touch); s = await st(page); check(s.state === 'won' && s.end === 1, `${tag}: NEXT shows the MADE IT end card`);
  await tapBtn(page, 'back', touch); let res = await results(page);
  check(res.length === 1 && res[0].won === true && res[0].passed === true && res[0].points > 0, `${tag}: BACK TO THE STORY ends once with ${JSON.stringify(res[0])}`);
  await sleep(200); await tap(page, 30, vp.height - 30, touch); res = await results(page); check(res.length === 1, `${tag}: nothing calls onEnd a second time`);
  check(await page.evaluate(() => window.__minFont) >= 14, `${tag}: smallest text on screen ${(await page.evaluate(() => window.__minFont)).toFixed(1)} px ("${await page.evaluate(() => window.__smallText)}")`);
  check(errors.length === 0, `${tag}: no console errors ${errors.length ? JSON.stringify(errors) : ''}`);
  await page.close();
}

// ---- SKIP at every moment: onEnd once with { won: false, passed: true, points: 0 } ----
async function skipSuite(vp, tag, touch) {
  log(`\n=== SKIP at every moment, ${tag} ===`);
  const moments = {
    'first bubble': async (p) => {},
    'second bubble': async (p) => { await tapBtn(p, 'next', touch); },
    'walking, stretch 1': async (p) => { await toStretch(p, 0); const t = await G(p, (g, S) => g._toScreen(S.sq.x + 40, S.sq.y - 150)); await tap(p, t.x, t.y, touch); await sleep(300); },
    'hopping into a can': async (p) => { await toStretch(p, 0); await G(p, (g, S) => { const c = S.cans[0]; S.sq.x = c.x; S.sq.y = c.y + 24; g._goHide(0); }); await sleep(120); },
    'hidden in a can': async (p) => { await toStretch(p, 0); await G(p, (g, S) => { const c = S.cans[0]; S.sq.x = c.x; S.sq.y = c.y + 24; g._goHide(0); }); await sleep(900); },
    'being spotted': async (p) => { await toStretch(p, 0); await G(p, (g) => g._pause()); await standInLight(p, 0); await G(p, (g) => { for (let k = 0; k < 5; k++) g._step(1 / 30); g._draw(); }); },
    'caught, before the card': async (p) => { await toStretch(p, 0); await standInLight(p, 0); await waitState(p, 'caught', 12000); },
    'caught card': async (p) => { await toStretch(p, 0); await standInLight(p, 0); await waitState(p, 'caught', 12000); await sleep(900); },
    'between stretches': async (p) => { await toStretch(p, 0); await G(p, (g, S) => { const e = LOT[0].exit; S.sq.x = e.x + e.w / 2; S.sq.y = e.y + e.h / 2; }); await waitState(p, 'clear'); await sleep(100); },
    'stretch 3 with the gate bot': async (p) => { await toStretch(p, 2); await sleep(400); },
    'singing in a can': async (p) => { await toStretch(p, 2); await G(p, (g, S) => { const c = S.cans[2]; S.sq.x = c.x; S.sq.y = c.y + 24; g._goHide(2); }); await sleep(800); await G(p, (g) => g._sing()); await sleep(300); },
    'Mops at the gate': async (p) => { await toStretch(p, 2); await G(p, (g, S) => { const e = LOT[2].exit; S.sq.x = e.x + e.w / 2; S.sq.y = e.y + e.h - 10; S.bot.mode = 'listen'; S.bot.listenT = 9; }); await waitState(p, 'won'); await sleep(900); },
    'security on the way': async (p) => { await toStretch(p, 0); await G(p, (g) => g._pause()); await standInLight(p, 0); await G(p, (g) => { for (let k = 0; k < 40; k++) g._step(1 / 30); g._draw(); }); },
  };
  for (const [name, setupFn] of Object.entries(moments)) {
    const { page, errors } = await setup(vp, touch);
    try {
      await setupFn(page); await sleep(80);
      const has = await G(page, (g, S) => S.buttons.find((b) => b.id === 'skip'));
      const r0 = has ? { x: has.x, y: has.y, w: has.w, h: has.h } : null;
      const L = await G(page, (g) => g._L());
      const corner = r0 && r0.y + r0.h > L.H - 30 && (r0.x < 30 || r0.x + r0.w > L.W - 30);
      await tapBtn(page, 'skip', touch); await sleep(150); await tap(page, 40, L.H - 36, touch); await tap(page, L.W / 2, L.H / 2, touch);
      const res = await results(page);
      check(res.length === 1 && res[0].won === false && res[0].passed === true && res[0].points === 0 && corner && r0.w >= 44 && r0.h >= 44 && !errors.length,
        `${tag}: SKIP during "${name}" ends once with ${JSON.stringify(res)} (bottom corner, ${r0 && Math.round(r0.w)}x${r0 && Math.round(r0.h)})`);
    } catch (e) { check(false, `${tag}: SKIP during "${name}" threw ${e.message}`); }
    await page.close();
  }
}

// ---- the rules the game is built on ----
async function rulesSuite() {
  log(`\n=== the sight rules ===`);
  const { page } = await setup({ width: 390, height: 844 });
  await toStretch(page, 2);
  const agree = await G(page, (g, S) => { // the drawn cone (its outline) and the sight test agree, at every moment over a whole round
    g._pause(); let tot = 0, ok = 0;
    const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
    for (let f = 0; f < 40; f++) { for (let k = 0; k < 10; k++) g._step(1 / 30); S.sq.x = -500; S.sq.pose = 'stand'; const P = g._cone();
      for (let k = 0; k < 400; k++) { const x = Math.random() * 420, y = Math.random() * 720; const a = g._botSees(x, y), b = inPoly(P, x, y); tot++; if (a === b) ok++; } }
    return ok / tot;
  });
  check(agree > 0.995, `the drawn cone is where the gate bot sees (agree on ${(agree * 100).toFixed(2)}% of 16,000 points; the rest sit on its edge)`);
  const blocked = await G(page, (g, S) => { // a spot right behind a can or crate (from the bot's eye) is never seen
    g._pause(); let seen = 0, tried = 0; const B = S.bot, e = { x: B.x, y: B.y - 2 };
    for (const th of S.things.concat(S.cans)) { const a = Math.atan2(th.y - e.y, th.x - e.x), d = Math.hypot(th.x - e.x, th.y - e.y) + 30; B.face = a; B.mode = 'watch'; tried++; if (g._botSees(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d)) seen++; }
    return [seen, tried];
  });
  check(blocked[0] === 0, `right behind each can and crate (from the bot's eye) it can't see (${blocked[0]} of ${blocked[1]} seen)`);
  // the lit patch drawn on screen is where he is seen: inside the rim he is seen, just outside he is not
  const edge = await G(page, (g, S) => {
    g._pause(); g._load(0); const lt = LOT[0].lights[0], c = g._lightPos(0, S.lt); let inside = 0, outside = 0, tot = 0;
    for (let k = 0; k < 360; k += 6) { const a = k * Math.PI / 180;
      const pin = [c.x + Math.cos(a) * (lt.rx - TUNING.lightPad - 2), c.y + 8 + Math.sin(a) * (lt.ry - TUNING.lightPad - 2)], pout = [c.x + Math.cos(a) * (lt.rx + 3), c.y + 8 + Math.sin(a) * (lt.ry + 3)];
      tot++; if (g._inPool(0, c, pin[0], pin[1])) inside++; if (!g._inPool(0, c, pout[0], pout[1])) outside++; }
    return [inside, outside, tot];
  });
  check(edge[0] === edge[2] && edge[1] === edge[2], `the lit patch: all ${edge[2]} points just inside its rim are seen, all just outside are not`);
  // the bot's song: it walks to the can, is blind there, and returns
  const song = await G(page, (g, S) => {
    g._pause(); g._load(2); const c = S.cans[2]; S.sq.x = c.x; S.sq.y = c.y + 24; g._goHide(2); for (let k = 0; k < 20; k++) g._step(1 / 30);
    const was = S.sq.pose; const ok = g._sing(); const seq = []; let seenWhileBlind = 0;
    for (let k = 0; k < 30 * 14; k++) { g._step(1 / 30); const m = S.bot.mode; if (!seq.length || seq[seq.length - 1] !== m) seq.push(m);
      if (m === 'toCan' || m === 'listen') { const B = S.bot; if (g._botSeesAs({ face: Math.atan2(S.sq.y - B.y, S.sq.x - B.x) }, S.sq.x + 10, S.sq.y + 30)) seenWhileBlind++; } }
    return { was, ok, seq, seenWhileBlind, state: S.state };
  });
  check(song.was === 'hidden' && song.ok && song.seq.join('>') === 'watch>toCan>listen>return>watch' && song.seenWhileBlind === 0 && song.state === 'play', `SING from a can: the bot goes ${song.seq.join(' > ')}, is blind while it listens, and Squatch is not caught (${song.state})`);
  const cool = await G(page, (g, S) => { g._load(2); const c = S.cans[2]; S.sq.x = c.x; S.sq.y = c.y + 24; g._goHide(2); for (let k = 0; k < 20; k++) g._step(1 / 30); const a = g._sing(), b = g._sing(); return [a, b]; });
  check(cool[0] === true && cool[1] === false, `a second song straight away is refused (the cool-down)`);
  const open = await G(page, (g, S) => { g._load(2); return g._sing(); });
  check(open === false, `SING does nothing when he is not in a can`);
  await page.close();
}

const only = process.argv[2] || 'all', want = (k) => only === 'all' || only.split(',').includes(k);
if (want('phone')) await suite({ width: 390, height: 844 }, 'phone', true);
if (want('ipad')) await suite({ width: 1024, height: 768 }, 'iPad sideways', true);
if (want('land')) await suite({ width: 844, height: 390 }, 'phone sideways', true);
if (want('mouse')) await suite({ width: 1280, height: 800 }, 'desktop mouse', false);
if (want('skip')) { await skipSuite({ width: 390, height: 844 }, 'phone', true); await skipSuite({ width: 1024, height: 768 }, 'iPad', true); }
if (want('rules')) await rulesSuite();
log(`\n${passes} passed, ${fails} failed`);
if (only === 'all') fs.writeFileSync('test/test-log.txt', out.join('\n') + '\n');
await browser.close();
process.exit(fails ? 1 : 0);
