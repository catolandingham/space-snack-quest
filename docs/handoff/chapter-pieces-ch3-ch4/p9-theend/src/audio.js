// AUDIT 2026-12-10: the game's sound button rules. startPiece(canvas, { onEnd, sound }): sound false (or a function that
// returns false) keeps the piece silent, as the game's speaker button says; left out (opened on its own) it plays after the first tap.
function ssSoundAllowed(o) { const v = o && o.sound; try { return typeof v === "function" ? !!v() : v !== false; } catch (e) { return false; } }
/* ---------- sound: all made here with the Web Audio API, started by the first tap ---------- */
function teMakeAudio(opts) {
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
    latency() { return ac && TUNING.useAudioLatency ? (ac.outputLatency || ac.baseLatency || 0) : 0; },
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
  // a music-box tune (original), a few sound effects for the pictures
  const TUNE = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 880, 784, 659, 587];
  A.note = (i, when) => { const f = TUNE[i % TUNE.length]; tone("sine", f, when, 0.9, 0.12); tone("triangle", f * 2, when, 0.3, 0.04); if (i % 4 === 0) tone("sine", f / 4, when, 1.4, 0.1); };
  A.sing = (n) => { const t = A.now(), f = [523, 587, 659, 784, 880][n % 5]; tone("triangle", f, t, 0.4, 0.14, f * 1.02); tone("sine", f * 2, t, 0.3, 0.05); };
  A.slip = () => { const t = A.now(); tone("sine", 1400, t, 0.5, 0.1, 200); hiss(t + 0.45, 0.12, 0.2, 300, 1); };
  A.thud = () => tone("sine", 130, A.now(), 0.2, 0.3, 55);
  A.baa = () => { const t = A.now(); tone("sawtooth", 360, t, 0.5, 0.07, 300, 0.03); tone("sawtooth", 372, t + 0.01, 0.5, 0.05, 290, 0.03); };
  A.scribble = () => { const t = A.now(); for (let i = 0; i < 5; i++) hiss(t + i * 0.05, 0.06, 0.12, 2400 + (i % 2) * 900, 2); };
  A.pop = () => tone("sine", 600, A.now(), 0.12, 0.14, 1200);
  A.horn = () => { const t = A.now(); tone("square", 392, t, 0.22, 0.07); tone("square", 523, t + 0.2, 0.3, 0.07); };
  A.chime = () => { const t = A.now(); [1319, 1760, 2093].forEach((f, i) => tone("sine", f, t + i * 0.12, 0.8, 0.09)); };
  A.star = () => hiss(A.now(), 0.5, 0.1, 5000, 3, 1800);
  A.heart = () => { const t = A.now(); tone("sine", 880, t, 0.12, 0.1); tone("sine", 1175, t + 0.08, 0.2, 0.1); };
  A.win = () => { const t = A.now(); [523, 659, 784, 1047, 1319].forEach((f, i) => tone("triangle", f, t + i * 0.1, 0.34, 0.16)); setTimeout(A.baa, 650); };
  A.tap = () => tone("triangle", 660, A.now(), 0.06, 0.1);
  return A;
}
