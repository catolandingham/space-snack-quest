/* Sound effects for the ship board and card games (Brian, 2026-12-12: "we should be able to have sound effects for all the
   games. Think about what sound effects would look like. Probably no music necessary.").
   ONE shared file. Every game loads it with <script src="sounds.js"></script> and calls window.SFX.<name>().
   No audio files: every sound is made with Web Audio, is short (under about 0.4 s, win and lose a little longer),
   gentle, and its pitch moves a little each time so repeats do not grate.

   Mute: the main game has one speaker button (saved as ssq-sound, off until the player taps it). A game that the main game
   hosts in a frame is given window.SHIP_SOUND_ALLOWED() (src/modules/ship-trip.js prepPiece), which says whether that button
   is on. This file asks it before every sound, so a muted player hears nothing, and turning the speaker off stops the
   next sound at once. Every AudioContext made here is listed in window.__shipOpenAudio, so the host can suspend or close
   it, as it does for the other pieces. Opened on its own (no host) the sounds start with the first tap.
   Nothing plays before the first tap or key press (phones refuse it), and nothing here ever throws: with no AudioContext
   every call just does nothing.

   Test hook: SFX.log is an array of the last 50 sound names that were allowed to play (not muted, after the first tap).
   SFX.clear() empties it. SFX.names lists every sound in the order the owner's listening file plays them.
   SFX.synth[name](ctx, out, t, ...args) draws one sound into any AudioContext (the offline renderer in tools/render-sfx.mjs
   uses it to write the listening files). */
(function () {
  'use strict';
  if (window.SFX && window.SFX.isShipSfx) return;

  var LOG_MAX = 50, log = [];
  var ac = null, master = null, unlocked = false, tried = false;
  var noiseBufs = typeof WeakMap === 'function' ? new WeakMap() : null;
  var MASTER = 0.4; // overall level: gentle (the loudest sound, the tok, peaks near -12 dBFS)

  function allowed() {
    try { if (typeof window.SHIP_SOUND_ALLOWED === 'function') return !!window.SHIP_SOUND_ALLOWED(); } catch (e) { return false; }
    // in a frame of the main game, before the host has handed over its switch: ask the speaker button directly
    try {
      if (window.parent && window.parent !== window && window.parent.__ss && window.parent.__ss.audio) {
        var a = window.parent.__ss.audio();
        return !!(a && !a.muted && Number(a.vol) > 0);
      }
    } catch (e) { /* another site: no host */ }
    return true;
  }

  // the one level every sound goes through (also used by tools/render-sfx.mjs for the listening files). Each sound peaks at
  // about 0.3 to 0.6 before this, so two at once cannot clip.
  function chain(c) {
    var g = c.createGain(); g.gain.value = MASTER;
    g.connect(c.destination);
    return g;
  }

  function context() {
    try {
      if (ac && ac.state === 'closed') { ac = null; master = null; }
      if (!ac) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        ac = new C();
        master = chain(ac);
        try { (window.__shipOpenAudio = window.__shipOpenAudio || []); if (window.__shipOpenAudio.indexOf(ac) < 0) window.__shipOpenAudio.push(ac); } catch (e) { /* list is optional */ }
      }
      if (ac.state === 'suspended') { var p = ac.resume(); if (p && p.catch) p.catch(function () {}); }
      return ac;
    } catch (e) { ac = null; master = null; return null; }
  }

  /* ---------- first tap: unlock (phones only start audio inside a tap) ---------- */
  function onGesture() {
    unlocked = true;
    if (allowed()) context();
  }
  ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach(function (n) {
    try { window.addEventListener(n, onGesture, { capture: true, passive: true }); } catch (e) { /* no listeners: stays silent */ }
  });

  /* ---------- building blocks ---------- */
  var jit = function (k) { return 1 + (Math.random() - 0.5) * (k || 0.08); }; // pitch moves a little each time
  function noiseBuf(c) {
    var b = noiseBufs && noiseBufs.get(c);
    if (b) return b;
    var n = Math.floor(c.sampleRate), d;
    b = c.createBuffer(1, n, c.sampleRate); d = b.getChannelData(0);
    var seed = 12345; for (var i = 0; i < n; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; d[i] = seed / 2147483648 - 1; }
    if (noiseBufs) noiseBufs.set(c, b);
    return b;
  }
  // a tone: o = { f, f2 (slide to), dur, type, vol, atk, delay }
  function tone(c, out, t, o) {
    var s = t + (o.delay || 0), d = o.dur, a = o.atk || 0.004, os = c.createOscillator(), g = c.createGain();
    os.type = o.type || 'sine';
    os.frequency.setValueAtTime(o.f, s);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, s + d);
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol), s + a);
    g.gain.exponentialRampToValueAtTime(0.0001, s + d);
    os.connect(g); g.connect(out); os.start(s); os.stop(s + d + 0.03);
  }
  // a burst of filtered noise: o = { f, f2, q, filter, dur, vol, atk, delay }
  function hiss(c, out, t, o) {
    var s = t + (o.delay || 0), d = o.dur, a = o.atk || 0.004, src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noiseBuf(c);
    fl.type = o.filter || 'bandpass'; fl.Q.value = o.q || 1;
    fl.frequency.setValueAtTime(o.f, s);
    if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, s + d);
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol), s + a);
    g.gain.exponentialRampToValueAtTime(0.0001, s + d);
    src.connect(fl); fl.connect(g); g.connect(out);
    src.start(s, Math.random() * 0.5); src.stop(s + d + 0.03);
  }
  // the woody "tok": a quick falling thump with a tiny knock on top
  function tok(c, out, t, vol, delay, k) {
    k = k || jit(0.1);
    tone(c, out, t, { f: 430 * k, f2: 170 * k, dur: 0.1, vol: 0.62 * vol, delay: delay });
    tone(c, out, t, { f: 980 * k, f2: 560 * k, dur: 0.045, type: 'triangle', vol: 0.14 * vol, delay: delay });
    hiss(c, out, t, { f: 1700 * k, q: 3, dur: 0.028, vol: 0.2 * vol, delay: delay });
  }
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

  /* ---------- the sounds: synth[name](ctx, out, t, ...args) ---------- */
  var synth = {
    // a soft short tick
    tap: function (c, o, t) {
      var k = jit(0.1);
      tone(c, o, t, { f: 1500 * k, f2: 1150 * k, dur: 0.035, type: 'triangle', vol: 0.32 });
      hiss(c, o, t, { f: 4500, filter: 'highpass', dur: 0.012, vol: 0.05 });
    },
    // a woody tok
    place: function (c, o, t) { tok(c, o, t, 1, 0); },
    // a Stack Four disc falling: the pitch drops (the tok comes from place() on landing)
    fall: function (c, o, t) {
      var k = jit(0.06);
      tone(c, o, t, { f: 1000 * k, f2: 330 * k, dur: 0.24, vol: 0.3 });
    },
    // a short soft swish ending in a tok
    slide: function (c, o, t) {
      hiss(c, o, t, { f: 700, f2: 2300, q: 1.1, dur: 0.14, vol: 0.2, atk: 0.04 });
      tok(c, o, t, 0.85, 0.13);
    },
    // a pop; i = 0, 1, 2 ... climbs a little with each one (reversi flips), delay in seconds
    capture: function (c, o, t, i, delay) {
      var k = jit(0.06) * Math.pow(2, Math.min(i || 0, 5) * 2 / 12);
      tone(c, o, t, { f: 820 * k, f2: 230 * k, dur: 0.085, vol: 0.5, delay: delay });
      hiss(c, o, t, { f: 2600 * k, q: 2, dur: 0.02, vol: 0.12, delay: delay });
    },
    // one small plink per cake, rising along the sow: i = 0, 1, 2 ...
    sow: function (c, o, t, i) {
      var f = 523 * Math.pow(2, PENTA[Math.min(Math.max(i || 0, 0), PENTA.length - 1)] / 12) * jit(0.02);
      tone(c, o, t, { f: f, dur: 0.12, vol: 0.36 });
      tone(c, o, t, { f: f * 2, dur: 0.06, type: 'triangle', vol: 0.09 });
    },
    // a rattle of quick clicks, then two clacks as the dice land
    dice: function (c, o, t) {
      for (var n = 0; n < 5; n++) {
        var at = n * 0.043 + Math.random() * 0.01;
        hiss(c, o, t, { f: 1700 + Math.random() * 1800, q: 4, dur: 0.02, vol: 0.2, delay: at });
        tone(c, o, t, { f: 520 + Math.random() * 380, dur: 0.02, type: 'triangle', vol: 0.06, delay: at });
      }
      [0.26, 0.33].forEach(function (at, n) {
        var k = jit(0.1) * (n ? 0.92 : 1);
        tone(c, o, t, { f: 760 * k, f2: 420 * k, dur: 0.07, type: 'triangle', vol: 0.4, delay: at });
        hiss(c, o, t, { f: 2400 * k, q: 3, dur: 0.018, vol: 0.22, delay: at });
      });
    },
    // a paper flick; kind 'draw' is the softer one
    card: function (c, o, t, kind) {
      var soft = kind === 'draw';
      hiss(c, o, t, { f: soft ? 1800 : 2600, f2: soft ? 3600 : 6200, q: 0.9, dur: soft ? 0.1 : 0.085, vol: soft ? 0.45 : 0.8, atk: 0.012 });
      if (!soft) tone(c, o, t, { f: 300 * jit(0.1), f2: 200, dur: 0.04, vol: 0.1, delay: 0.07 });
    },
    // a pencil scratch
    draw: function (c, o, t) {
      var k = jit(0.1);
      hiss(c, o, t, { f: 3300 * k, f2: 4600 * k, q: 5, dur: 0.045, vol: 0.8, atk: 0.006 });
      hiss(c, o, t, { f: 4200 * k, f2: 3000 * k, q: 5, dur: 0.04, vol: 0.6, atk: 0.006, delay: 0.04 });
    },
    // a bright ding (a box closed)
    ding: function (c, o, t) {
      var k = jit(0.02);
      tone(c, o, t, { f: 1568 * k, dur: 0.32, vol: 0.26, atk: 0.003 });
      tone(c, o, t, { f: 2349 * k, dur: 0.2, vol: 0.09, atk: 0.003 });
    },
    // a rising two-note chime
    good: function (c, o, t) {
      var k = jit(0.03);
      tone(c, o, t, { f: 659 * k, dur: 0.2, vol: 0.3 });
      tone(c, o, t, { f: 1318 * k, dur: 0.1, vol: 0.06 });
      tone(c, o, t, { f: 880 * k, dur: 0.26, vol: 0.3, delay: 0.11 });
      tone(c, o, t, { f: 1760 * k, dur: 0.12, vol: 0.06, delay: 0.11 });
    },
    // a very soft low blip, never harsh
    nope: function (c, o, t) { tone(c, o, t, { f: 175 * jit(0.05), f2: 130, dur: 0.12, vol: 0.2, atk: 0.01 }); },
    // the tick played downward
    undo: function (c, o, t) {
      var k = jit(0.08);
      tone(c, o, t, { f: 1500 * k, f2: 640 * k, dur: 0.07, type: 'triangle', vol: 0.32 });
      hiss(c, o, t, { f: 3200, filter: 'highpass', dur: 0.012, vol: 0.04 });
    },
    // a bright four-note rise (about 0.8 s)
    win: function (c, o, t) {
      [523, 659, 784, 1047].forEach(function (f, n) {
        var last = n === 3;
        tone(c, o, t, { f: f, dur: last ? 0.4 : 0.22, type: 'triangle', vol: 0.34, delay: n * 0.14 });
        tone(c, o, t, { f: f * 2, dur: last ? 0.3 : 0.14, vol: 0.07, delay: n * 0.14 });
      });
    },
    // a gentle two-note fall
    lose: function (c, o, t) {
      tone(c, o, t, { f: 392, f2: 370, dur: 0.3, type: 'triangle', vol: 0.3 });
      tone(c, o, t, { f: 294, f2: 262, dur: 0.42, type: 'triangle', vol: 0.3, delay: 0.27 });
    },
    // one neutral note
    tie: function (c, o, t) {
      tone(c, o, t, { f: 440, dur: 0.38, type: 'triangle', vol: 0.28 });
      tone(c, o, t, { f: 880, dur: 0.2, vol: 0.05 });
    },
    // a very quiet soft blip: it is the other person's go (2 PLAYER)
    turn: function (c, o, t) { tone(c, o, t, { f: 560, dur: 0.07, vol: 0.11, atk: 0.008 }); },
    // Mops's goat bleat, kept as the games already had it
    bleat: function (c, o, t) {
      tone(c, o, t, { f: 420, f2: 380, dur: 0.12, type: 'sawtooth', vol: 0.16 });
      tone(c, o, t, { f: 400, f2: 440, dur: 0.12, type: 'sawtooth', vol: 0.16, delay: 0.11 });
      tone(c, o, t, { f: 430, f2: 300, dur: 0.18, type: 'sawtooth', vol: 0.16, delay: 0.22 });
    }
  };

  // the order the owner's listening file plays them in
  var names = ['tap', 'place', 'fall', 'slide', 'capture', 'sow', 'dice', 'card', 'draw', 'ding', 'good', 'nope', 'undo', 'win', 'lose', 'tie', 'turn', 'bleat'];

  function fire(name, args) {
    if (!unlocked) return false;           // never before a tap
    if (!allowed()) return false;          // the speaker is off
    log.push(name); if (log.length > LOG_MAX) log.shift();
    try {
      var c = context();
      if (c && master && c.state !== 'closed') synth[name].apply(null, [c, master, c.currentTime + 0.005].concat(args));
    } catch (e) { /* a sound never breaks a game */ }
    return true;
  }

  var SFX = { isShipSfx: true, log: log, names: names, synth: synth, chain: chain, jit: jit };
  names.forEach(function (n) { SFX[n] = function () { return fire(n, Array.prototype.slice.call(arguments)); }; });
  SFX.clear = function () { log.length = 0; };
  SFX.unlocked = function () { return unlocked; };
  window.SFX = SFX;
})();
