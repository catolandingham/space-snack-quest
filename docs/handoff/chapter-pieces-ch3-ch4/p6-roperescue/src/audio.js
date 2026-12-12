// AUDIT 2026-12-10: the game's sound button rules. startPiece(canvas, { onEnd, sound }): sound false (or a function that
// returns false) keeps the piece silent, as the game's speaker button says; left out (opened on its own) it plays after the first tap.
function ssSoundAllowed(o) { const v = o && o.sound; try { return typeof v === "function" ? !!v() : v !== false; } catch (e) { return false; } }
/* ---------- sound: all made here with the Web Audio API, started by the first tap ---------- */
function rrMakeAudio(opts) {
  let ac = null, out = null, noise = null, lastSwish = 0, lastCreak = 0;
  const A = {
    get on() { return !!ac; },
    init() {
      if (!ssSoundAllowed(opts)) return;
      if (ac) { if (ac.state === "suspended") ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { ac = new AC(); } catch (e) { ac = null; return; }
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination);
      out = ac.createGain(); out.gain.value = TUNING.volume; out.connect(comp);
      noise = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      if (ac.state === "suspended") ac.resume();
    },
    now() { return ac ? ac.currentTime : 0; },
    close() { if (ac) { try { ac.close(); } catch (e) {} ac = null; } },
  };
  function tone(type, f, when, dur, gain, f2, attack) {
    if (!ac || !ssSoundAllowed(opts)) return; when = Math.max(when, ac.currentTime);
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, when);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, when + dur);
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(gain, when + (attack || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(out); o.start(when); o.stop(when + dur + 0.05);
  }
  function hiss(when, dur, gain, freq, q, f2) {
    if (!ac || !ssSoundAllowed(opts)) return; when = Math.max(when, ac.currentTime);
    const s = ac.createBufferSource(); s.buffer = noise; const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.setValueAtTime(freq, when); bp.Q.value = q || 1;
    if (f2) bp.frequency.exponentialRampToValueAtTime(f2, when + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(gain, when + Math.min(0.05, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(bp); bp.connect(g); g.connect(out); s.start(when); s.stop(when + dur + 0.02);
  }
  const t0 = () => A.now();
  A.grab = (speed) => { const k = Math.min(1, (speed || 0) / 160); tone("sine", 150, t0(), 0.14, 0.2 + 0.2 * k, 70); hiss(t0(), 0.09, 0.12 + 0.1 * k, 900, 2); };
  A.leap = () => { tone("sine", 260, t0(), 0.34, 0.16, 640); hiss(t0(), 0.3, 0.1, 500, 0.8, 1800); };
  A.release = (speed) => { const k = Math.min(1, (speed || 0) / 200); hiss(t0(), 0.5, 0.12 + 0.14 * k, 400, 0.7, 2600); tone("triangle", 330, t0(), 0.3, 0.08, 720); };
  A.land = (speed) => { const k = Math.min(1, (speed || 0) / 260); tone("sine", 120, t0(), 0.22, 0.18 + 0.2 * k, 48); hiss(t0(), 0.18, 0.07 + 0.06 * k, 300, 1); };
  A.bonk = () => { tone("square", 170, t0(), 0.12, 0.12, 80); hiss(t0(), 0.07, 0.1, 1500, 3); };
  A.swish = (speed) => { const n = performance.now(); if (n - lastSwish < 380) return; lastSwish = n; const k = Math.min(1, speed / 180); hiss(t0(), 0.42, 0.04 + 0.09 * k, 600 + 500 * k, 0.8, 1400 + 800 * k); };
  A.creak = () => { const n = performance.now(); if (n - lastCreak < 600) return; lastCreak = n; tone("sawtooth", 190, t0(), 0.18, 0.02, 150); };
  A.climb = () => { tone("triangle", 520 + Math.random() * 80, t0(), 0.05, 0.05); };
  A.heart = () => { tone("sine", 1319, t0(), 0.22, 0.12); tone("sine", 1760, t0() + 0.08, 0.3, 0.1); };
  A.bleat = () => { tone("sawtooth", 360, t0(), 0.42, 0.06, 300); tone("sawtooth", 362, t0() + 0.01, 0.42, 0.05, 296); };
  A.win = () => { const t = t0(); [523, 659, 784, 1047, 1319].forEach((f, i) => tone("triangle", f, t + i * 0.09, 0.34, 0.15)); tone("sine", 1568, t + 0.5, 0.7, 0.1); };
  A.lose = () => { const t = t0(); [392, 349, 311, 233].forEach((f, i) => tone("triangle", f, t + i * 0.24, i === 3 ? 0.7 : 0.26, 0.13, i === 3 ? f * 0.85 : 0)); };
  A.tap = () => tone("triangle", 660, t0(), 0.06, 0.1);
  return A;
}
