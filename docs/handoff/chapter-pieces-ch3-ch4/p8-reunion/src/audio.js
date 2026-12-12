// AUDIT 2026-12-10: the game's sound button rules. startPiece(canvas, { onEnd, sound }): sound false (or a function that
// returns false) keeps the piece silent, as the game's speaker button says; left out (opened on its own) it plays after the first tap.
function ssSoundAllowed(o) { const v = o && o.sound; try { return typeof v === "function" ? !!v() : v !== false; } catch (e) { return false; } }
/* ---------- sound: all made here with the Web Audio API, started by the first tap ---------- */
function rdMakeAudio(opts) {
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
  // each move has its own note, so a dance is also a little tune you can hum back
  const NOTE = { left: 392, right: 494, up: 659, spin: 523 };
  const BASS = [110, 110, 147, 131];
  A.move = (m, when, soft) => {
    const f = NOTE[m] || 440, g = soft ? 0.09 : 0.18;
    if (m === "spin") { tone("triangle", f, when, 0.3, g, f * 2); tone("sine", f * 2, when + 0.02, 0.2, g * 0.4); }
    else { tone("triangle", f, when, 0.22, g); tone("sine", f * 2, when, 0.12, g * 0.35); }
  };
  // the groove: a kick on the beat, a hat on the off-beat, a bass line
  A.music = (kind, bi, when) => {
    if (kind === "count") { tone("square", bi % 8 === 0 ? 1300 : 900, when, 0.05, 0.12); return; }
    if (kind === "off") { hiss(when, 0.04, 0.13, 7000, 3); return; }
    tone("sine", 120, when, 0.16, kind === "down" ? 0.5 : 0.36, 48);
    const bar = Math.floor(bi / 8) % BASS.length;
    tone("triangle", BASS[bar] * (kind === "down" ? 1 : 2), when, 0.2, 0.16);
  };
  A.perfect = () => { const t = A.now(); tone("sine", 1568, t, 0.22, 0.12); tone("sine", 2093, t + 0.04, 0.2, 0.08); };
  A.good = () => { tone("sine", 1319, A.now(), 0.12, 0.08); };
  A.wrong = () => { const t = A.now(); tone("square", 220, t, 0.18, 0.08, 150); };
  A.extra = () => { tone("triangle", 180, A.now(), 0.1, 0.12, 120); };
  A.miss = () => { tone("sawtooth", 140, A.now(), 0.16, 0.07, 90); };
  A.baa = () => { const t = A.now(); tone("sawtooth", 360, t, 0.5, 0.07, 300, 0.03); tone("sawtooth", 372, t + 0.01, 0.5, 0.05, 290, 0.03); tone("square", 700, t, 0.4, 0.015, 600); };
  A.heart = () => { const t = A.now(); tone("sine", 880, t, 0.12, 0.1); tone("sine", 1175, t + 0.08, 0.2, 0.1); };
  A.win = () => { const t = A.now(); [523, 659, 784, 1047, 1319].forEach((f, i) => tone("triangle", f, t + i * 0.1, 0.34, 0.16)); setTimeout(A.baa, 650); };
  A.lose = () => { const t = A.now(); [392, 349, 311, 233].forEach((f, i) => tone("triangle", f, t + i * 0.2, i === 3 ? 0.6 : 0.22, 0.13)); };
  A.tap = () => tone("triangle", 660, A.now(), 0.06, 0.1);
  return A;
}
