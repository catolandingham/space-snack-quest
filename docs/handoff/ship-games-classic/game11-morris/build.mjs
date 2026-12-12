// Builds morris.html from src/ and puts in the shared approved art (art-port/characters.js, the same in every ship file)
// and the shared ship UI (shipui/ship-ui.js, via shipui/insert.py).
import fs from 'fs';
import { execFileSync } from 'child_process';
const d = new URL('./src/', import.meta.url);
const art = fs.readFileSync('/workspace/ship-trip/art-port/characters.js', 'utf8').trim();
let html = ['part1-head.html', 'part1b-tuning.js', 'part2-engine.js', 'part3-game.js', 'part4-draw.js'].map(f => fs.existsSync(new URL(f, d)) ? fs.readFileSync(new URL(f, d), 'utf8') : '').join('');
html = html.replace('/* @@ART@@ */', '/* ===== APPROVED ART START (same in all ship files; from art-port/characters.js) ===== */\n' + art + '\n/* ===== APPROVED ART END ===== */');
if ((html.match(/function drawSquatch\s*\(/g) || []).length !== 1 || (html.match(/function drawMops\s*\(/g) || []).length !== 1) throw new Error('art count');
const out = new URL('./morris.html', import.meta.url);
fs.writeFileSync(out, html);
execFileSync('python3', ['/workspace/ship-trip/shipui/insert.py', out.pathname], { stdio: 'inherit' });
console.log('built morris.html', fs.statSync(out).size, 'bytes');
