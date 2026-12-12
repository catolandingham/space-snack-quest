// Builds roperescue.html (one self-contained file) from src/ plus the shared, approved blocks copied from the ship-trip files.
//   node build.mjs
import fs from 'fs';
const rd = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const lines = (f) => fs.readFileSync(f, 'utf8').split('\n');
const between = (arr, startRe, endRe) => { const a = arr.findIndex((l) => startRe.test(l)), b = arr.findIndex((l, i) => i > a && endRe.test(l)); if (a < 0 || b < 0) throw new Error('block not found ' + startRe); return arr.slice(a, b + 1).join('\n'); };
const rv = lines('/workspace/ship-trip/game10-reversi/reversi.html');
const l3 = lines('/workspace/ship-trip/leg3/leg3.html');
const yellow = between(rv, /===== APPROVED YELLOW START/, /===== APPROVED YELLOW END/);
const shipui = between(rv, /===== SHIP UI START/, /===== SHIP UI END/);
const art = between(rv, /===== APPROVED ART START/, /===== APPROVED ART END/);
const helpers = between(l3, /^const INK = "#1e2430";/, /^function clamp\(/);
const fnBlock = (arr, name) => { const a = arr.findIndex((l) => l.startsWith('function ' + name + '(')); let b = a; while (!/^}/.test(arr[b])) b++; return arr.slice(a, b + 1).join('\n'); };
const planet = fnBlock(l3, 'drawBandedPlanet');
const zip = between(l3, /^\/\* ---- Leg 3 scenery/, /^function drawZipShip/).split('\n').slice(0, -1).join('\n') + '\n' + (() => { const a = l3.findIndex((l) => /^function drawZipShip/.test(l)); let b = a; while (!/^}/.test(l3[b])) b++; return l3.slice(a, b + 1).join('\n'); })();
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Rope Rescue - Space Snack Quest</title>
<style>
  html,body{margin:0;height:100%;background:#151a2c;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
  #game{display:block;width:100vw;height:100vh;height:100dvh;touch-action:none}
</style>
</head>
<body>
<canvas id="game"></canvas>
<script>
${rd('./src/tuning.js')}
${rd('./src/words.js')}
${yellow}
${shipui}
/* ===== SHARED DRAWING HELPERS (from the ship-trip files) ===== */
${helpers}
const SC_INK = INK;
${art}
${fs.readFileSync('/workspace/chapter-pieces/shared/piece-common.js','utf8')}
/* ===== ZIP'S SHIP (from the ship trip, Leg 3) ===== */
${zip}
/* ===== THE REPO'S PLANET (the title screen's Mars, from the ship trip) ===== */
${planet}
${rd('./src/core.js')}
${rd('./src/art.js')}
${rd('./src/kid.js')}
${rd('./src/audio.js')}
${rd('./src/game.js')}
/* ---------- opened on its own: play the piece; our own onEnd shows a small card ---------- */
(function standalone() {
  const canvas = document.getElementById('game');
  if (!canvas || window.SSQ_EMBEDDED) return;
  function run() { startPiece(canvas, { onEnd: function (result) { window.__lastResult = result; (window.__results = window.__results || []).push(result); showDone(); } }); }
  function showDone() {
    const ctx = canvas.getContext('2d'), r = canvas.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1), W = r.width, H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#1b2140'; ctx.fillRect(0, 0, W, H);
    ctx.font = '900 24px ' + SS_FONT; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(WORDS.standaloneEnd, W / 2, H / 2 - 70);
    const bw = Math.min(300, W - 40), bh = 56, bx = (W - bw) / 2, by = H / 2 - 10;
    ssDrawBtn(ctx, { x: bx, y: by, w: bw, h: bh }, WORDS.playAgain, { kind: 'go', px: 20 });
    function tap(e) { const p = canvas.getBoundingClientRect(), x = e.clientX - p.left, y = e.clientY - p.top; if (x >= bx && x <= bx + bw && y >= by && y <= by + bh) { canvas.removeEventListener('pointerdown', tap); run(); } }
    canvas.addEventListener('pointerdown', tap);
  }
  run();
})();
</script>
</body>
</html>
`;
fs.writeFileSync(new URL('./roperescue.html', import.meta.url), html);
console.log('roperescue.html', html.length, 'bytes');
