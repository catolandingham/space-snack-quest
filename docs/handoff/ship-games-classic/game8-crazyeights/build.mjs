// Builds crazyeights.html from src/ and puts in the shared approved art (art-port/characters.js, the same in every ship file).
import fs from 'fs';
const d = new URL('./src/', import.meta.url);
const art = fs.readFileSync('/workspace/ship-trip/art-port/characters.js', 'utf8').trim();
let html = ['part1-head.html', 'part2-engine.js', 'part3-game.js', 'part4-draw.js'].map(f => fs.readFileSync(new URL(f, d), 'utf8')).join('');
html = html.replace('/* @@ART@@ */', '/* ===== APPROVED ART START (same in all six ship files; from art-port/characters.js) ===== */\n' + art + '\n/* ===== APPROVED ART END ===== */');
if ((html.match(/function drawSquatch\s*\(/g) || []).length !== 1 || (html.match(/function drawMops\s*\(/g) || []).length !== 1) throw new Error('art count');
fs.writeFileSync(new URL('./crazyeights.html', import.meta.url), html);
console.log('built crazyeights.html', html.length, 'bytes');
// then the shared ship UI (bubble, SKIP, buttons, rules card) from shipui/ship-ui.js, as in the other games
import { execFileSync } from 'child_process';
execFileSync('python3', ['/workspace/ship-trip/shipui/insert.py', new URL('./crazyeights.html', import.meta.url).pathname]);
