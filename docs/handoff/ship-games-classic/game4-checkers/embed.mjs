import { chromium } from 'playwright';
import fs from 'fs';
const html = fs.readFileSync('checkers.html', 'utf8');
const js = html.split('<script>')[1].split('</script>')[0];
fs.writeFileSync('/tmp/embed.html', `<!doctype html><html><body style="margin:0"><script>window.SSQ_EMBEDDED=true;</script><canvas id="host" width="390" height="700"></canvas><script>${js}
window.got=null; startShipGame(document.getElementById('host'), { onEnd: r => { window.got = r; } });</script></body></html>`);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 500, height: 900 }, deviceScaleFactor: 2 });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto('file:///tmp/embed.html'); await new Promise(r => setTimeout(r, 800));
const r = await p.evaluate(() => { const c = document.getElementById('host'); const rc = c.getBoundingClientRect(); return { css: [rc.width, rc.height], px: [c.width, c.height] }; });
console.log('embedded canvas size', JSON.stringify(r));
await p.screenshot({ path: 'shots/embedded-start.png' });
const sk = await p.evaluate(() => document.getElementById('host').__checkers._S.buttons.find(b => b.id === 'skip'));
await p.mouse.click(sk.x + 20, sk.y + 20); await new Promise(r => setTimeout(r, 200));
console.log('embedded skip onEnd ->', JSON.stringify(await p.evaluate(() => window.got)), 'errors', JSON.stringify(errs));
await b.close();
