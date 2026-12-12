// AUDIT 2026-12-10: the game's sound button rules. startPiece(canvas, { onEnd, sound }): sound false (or a function that
// returns false) keeps the piece silent, as the game's speaker button says; left out (opened on its own) it plays after the first tap.
function ssSoundAllowed(o) { const v = o && o.sound; try { return typeof v === "function" ? !!v() : v !== false; } catch (e) { return false; } }
/* ---------- sound: all made here with the Web Audio API, started by the first tap ---------- */
function zrMakeAudio(opts) {
  let ac = null, out = null, noise = null;
  const A = {
    get on() { return !!ac; },
    init() {
      if (!ssSoundAllowed(opts)) return;
      if (ac) { if (ac.state === "suspended") ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { ac = new AC(); } catch (e) { ac = null; return; }
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination);
      out = ac.createGain(); out.gain.value = TUNING.volume; out.connect(comp);
      noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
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
    const g = ac.createGain(); g.gain.setValueAtTime(gain, when); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(bp); bp.connect(g); g.connect(out); s.start(when); s.stop(when + dur + 0.02);
  }
  const T0 = () => (ac ? ac.currentTime : 0);
  A.tap = () => tone("triangle", 660, T0(), 0.06, 0.1);
  A.tile = () => { tone("triangle", 520 + Math.random() * 120, T0(), 0.05, 0.12); hiss(T0(), 0.02, 0.1, 3000, 3); };
  A.del = () => tone("triangle", 330, T0(), 0.07, 0.1, 240);
  // Zip's chatter: a few quick squeaks that go up and down, like a raccoon talking
  A.zip = () => { const t = T0(); const n = 3 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) tone("square", 520 + Math.random() * 480, t + i * 0.075, 0.06, 0.05, 700 + Math.random() * 300); };
  A.mops = () => { const t = T0(); tone("sawtooth", 300, t, 0.5, 0.08, 270); tone("sawtooth", 312, t, 0.5, 0.05, 282); };
  A.ask = () => { const t = T0(); tone("triangle", 880, t, 0.12, 0.12); tone("triangle", 1175, t + 0.1, 0.18, 0.12); };
  A.right = (typed) => { const t = T0(); [659, 784, 988, 1319].slice(0, typed ? 4 : 3).forEach((f, i) => tone("triangle", f, t + i * 0.07, 0.2, 0.17)); hiss(t + 0.02, 0.06, 0.18, 4200, 2); };
  A.wrong = () => { const t = T0(); tone("sawtooth", 196, t, 0.28, 0.1, 150); tone("square", 147, t + 0.12, 0.34, 0.08, 110); };
  A.warn = (k) => { const t = T0(); tone("triangle", 600 + k * 120, t, 0.14, 0.12, 900 + k * 140); };
  A.alarm = () => { const t = T0(); for (let i = 0; i < 3; i++) tone("sawtooth", 520, t + i * 0.3, 0.28, 0.12, 980); hiss(t, 0.4, 0.2, 400, 0.7, 1800); };
  A.tick = () => hiss(T0(), 0.03, 0.16, 1800, 6);
  A.pretzel = () => { hiss(T0(), 0.05, 0.22, 2600, 2); hiss(T0() + 0.07, 0.04, 0.16, 2000, 2); };
  A.win = () => { const t = T0(); [784, 988, 1175, 1568, 1976].forEach((f, i) => tone("triangle", f, t + i * 0.1, 0.32, 0.16)); };
  A.lose = () => { const t = T0(); [392, 370, 349, 262].forEach((f, i) => tone("triangle", f, t + i * 0.22, i === 3 ? 0.6 : 0.24, 0.14)); };
  A.gasp = () => { hiss(T0(), 0.18, 0.2, 900, 1.2, 1800); tone("triangle", 700, T0(), 0.14, 0.1, 1200); };
  return A;
}
