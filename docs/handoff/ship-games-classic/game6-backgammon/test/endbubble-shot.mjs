// Close-up of the end-card bubble (phone 390x844 + iPad). usage: node test/endbubble-shot.mjs <file> <tag>
import { chromium } from '/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs';
import path from 'path';
const file = 'file://' + path.resolve(process.argv[2]); const tag = process.argv[3];
const b = await chromium.launch();
for (const [w, h, dev] of [[390, 844, 'phone'], [1024, 768, 'ipad']]) {
  for (const win of [-1, 1]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true });
    const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(file); await p.waitForTimeout(400);
    await p.evaluate((win) => { const g = document.getElementById('game').__bg; g._newGame('mops', 1); const S = g._S; S.timers = []; S.anims = [];
      S.result = { winner: win, gammon: false, mode: 'mops', points: 0 }; S.bubble = { text: win === 1 ? WORDS.mLose : WORDS.mWin, until: Infinity, at: 0, prio: 9 };
      S.mMood = win === 1 ? 'lose' : 'win'; S.sMood = win === 1 ? 'cheer' : 'facepalm'; S.mMoodUntil = Infinity; S.sMoodUntil = Infinity; S.screen = 'end'; S.endShownAt = -1e9; }, win);
    await p.waitForTimeout(500);
    const nm = `shots/bubblefix/${tag}-${dev}-${win === 1 ? 'youwin' : 'mopswins'}`;
    await p.screenshot({ path: nm + '-full.png' });
    const cw = Math.min(w - 24, 460), x = (w - cw) / 2;
    await p.screenshot({ path: nm + '-closeup.png', clip: { x, y: 0, width: cw, height: Math.min(h, 360) } });
    console.log(nm, errs.length ? errs : 'ok');
  }
}
await b.close();
