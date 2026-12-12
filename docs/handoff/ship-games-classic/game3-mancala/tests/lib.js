const { chromium } = require('/workspace/ref/rec/node_modules/playwright');
const path = require('path');
const URL = 'file://' + path.join(__dirname, '..', 'mancala.html');
const fs = require('fs');
function loadCore() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'mancala.html'), 'utf8');
  const tuning = html.match(/const TUNING = \{[\s\S]*?\n\};/)[0];
  const core = html.match(/\/\*CORE-START\*\/([\s\S]*?)\/\*CORE-END\*\//)[1];
  return new Function(tuning + core + ';return {TUNING,playMove,legalMoves,mopsChoose,sideEmpty,storeOf,pitList,newBoard}')();
}
async function open(w, h, opts = {}) {
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: opts.dpr || 1, hasTouch: !!opts.touch, isMobile: !!opts.touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.addInitScript(() => {
    window.__fonts = [];
    const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font');
    Object.defineProperty(CanvasRenderingContext2D.prototype, 'font', { set(v) { const m = /(\d+(?:\.\d+)?)px/.exec(v); if (m) window.__fonts.push(+m[1]); d.set.call(this, v); }, get() { return d.get.call(this); } });
    if (window.__MANUAL) window.__SSQ_NO_AUTOSTART = true;
  });
  if (opts.manual) await page.addInitScript(() => { window.__SSQ_NO_AUTOSTART = true; });
  await page.goto(URL);
  if (opts.manual) {
    await page.evaluate(() => { window.__ends = []; const cv = document.getElementById('game'); cv.style.width = '100vw'; cv.style.height = '100dvh'; window.__game = startShipGame(cv, { onEnd: r => window.__ends.push(r) }); });
  }
  await page.waitForFunction(() => window.__game);
  return { browser, page, errors };
}
const st = (page) => page.evaluate(() => { const g = window.__game._g; return { screen: g.screen, phase: g.phase, turn: g.turn, mode: g.mode, hint: g.hintShown, stats: g.stats, result: g.result, counts: g.pits.map(p => p.length), bubble: g.bubble && g.bubble.text, sq: g.sqMood, mo: g.moMood }; });
const lay = (page) => page.evaluate(() => { const l = window.__game._layout(); return { R: l.R, W: l.W, H: l.H, buttons: l.buttons.map(b => ({ x: b.x, y: b.y, w: b.w, h: b.h, label: b.label })), skip: l.L.skip, L: { portrait: l.L.portrait } }; });
async function clickAt(page, x, y) { await page.mouse.click(x, y); }
async function clickBtn(page, label) {
  const l = await lay(page); const b = l.buttons.find(b => b.label === label);
  if (!b) throw new Error('no button ' + label + ' have ' + l.buttons.map(b => b.label));
  await clickAt(page, b.x + b.w / 2, b.y + b.h / 2);
}
async function clickPit(page, i) { const l = await lay(page); const r = l.R[i]; await clickAt(page, r.x + r.w / 2, r.y + r.h / 2); }
async function waitPhase(page, ph, to = 60000) { await page.waitForFunction(p => window.__game._g.phase === p, ph, { timeout: to }); }
module.exports = { loadCore, open, st, lay, clickAt, clickBtn, clickPit, waitPhase, URL };
