import fs from 'fs';
const html = fs.readFileSync('checkers.html', 'utf8');
const js = html.split('<script>')[1].split('function startShipGame')[0];
const { TUNING, CK } = new Function(js + '; return { TUNING, CK };')();
const N = +process.argv[2] || 400;
const level = process.argv[3] || 'normal';
const mistake = process.argv[4] !== undefined ? +process.argv[4] : null;
const look = process.argv[5] !== undefined ? +process.argv[5] : null;
const L = { ...TUNING.mops[level] };
if (mistake !== null) L.mistakeChance = mistake;
if (look !== null) L.lookAhead = look;
const careful = +(process.env.CAREFUL || 0.6);
// kid-like player: grabs the biggest capture, likes crowning, usually (not always) avoids leaving a piece hanging, otherwise random
function kid(b) {
  const moves = CK.legal(b, 1, TUNING.mustJump);
  if (!moves.length) return null;
  const maxCap = Math.max(...moves.map(m => m.caps.length));
  let pool = moves.filter(m => m.caps.length === maxCap);
  if (Math.random() < careful) {
    const safe = pool.filter(m => { const nb = CK.apply(b, m).board; return !CK.legal(nb, -1, TUNING.mustJump).some(x => x.caps.length); });
    if (safe.length) pool = safe;
    const crown = pool.filter(m => CK.apply(b, m).crowned);
    if (crown.length && Math.random() < 0.7) pool = crown;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}
let w = 0, l = 0, t = 0, plies = 0;
for (let g = 0; g < N; g++) {
  let b = CK.initial(), side = 1, quiet = 0, n = 0, res = null;
  while (true) {
    const m = side === 1 ? kid(b) : CK.choose(b, -1, L, TUNING.mustJump);
    if (!m) { res = -side; break; }
    b = CK.apply(b, m).board; n++;
    quiet = m.caps.length ? 0 : quiet + 1;
    if (quiet >= TUNING.tieAfterQuietMoves) { res = 0; break; }
    side = -side;
  }
  plies += n;
  if (res === 1) w++; else if (res === -1) l++; else t++;
}
console.log(JSON.stringify({ level, L, careful, N, kidWin: (w / N).toFixed(3), mopsWin: (l / N).toFixed(3), tie: (t / N).toFixed(3), avgPlies: (plies / N).toFixed(1) }));
