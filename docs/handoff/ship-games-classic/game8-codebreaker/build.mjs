// Builds codebreaker.html from src/ and puts in the shared approved art (art-port/characters.js, the same in every ship file).
import fs from 'fs';
const d = new URL('./src/', import.meta.url);
const art = fs.readFileSync('/workspace/ship-trip/art-port/characters.js', 'utf8').trim();
let html = ['part1-head.html', 'part1b-tuning.js', 'part1c-words.js', 'part2-engine.js', 'part3-game.js', 'part4-draw.js'].map(f => fs.readFileSync(new URL(f, d), 'utf8')).join('');
html = html.replace('/* @@ART@@ */', '/* ===== APPROVED ART START (same in all the ship files; from art-port/characters.js) ===== */\n' + art + '\n/* ===== APPROVED ART END ===== */');
if ((html.match(/function drawSquatch\s*\(/g) || []).length !== 1 || (html.match(/function drawMops\s*\(/g) || []).length !== 1) throw new Error('art count');
fs.writeFileSync(new URL('./codebreaker.html', import.meta.url), html);
console.log('built codebreaker.html', html.length, 'bytes');
