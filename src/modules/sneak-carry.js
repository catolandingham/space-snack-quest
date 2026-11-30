/**
 * Sneaky Snitch through the lunch hand-over (Brian 2026-11-29, the sound review).
 *
 * The hallway is not the hall and the player has no control while he walks in, so the older program's sneak cue
 * goes quiet and the file would stop dead at GIVE · lunch. This keeps the same file going on the music bus from
 * where it left off, then fades it out (it does not cut) once the hand-over is over.
 * Nothing plays while sound is off. A failed load stays silent.
 */
import { buses } from "./sound-mix.js";
import { spanFor, fileFor, matchFor, SPAN_FADE, sneakPlayhead } from "./music-picks.js";

// The lunch beat's own tick is not the only clock: a catch, a restart, a skip, or a jump can leave that
// tick, and a fade that only counted there would keep looping. The morning's music tick runs every frame
// (home-music.js), including off the play screen, and calls tickSneakCarry.
let carryMind = null;
let onPlayScreen = false;
/** The lunch beat registers the one mind: (dt) => void, and halt() stops the track at once. */
export function setSneakCarryMind(mind) {
  carryMind = mind;
}
/** A frame of the play screen happened (the lunch beat's tick). Off that screen, the track must not keep going. */
export function notePlayScreen() {
  onPlayScreen = true;
}
/** Every frame, from the music tick: finish a fade, or stop if the hand-over is no longer what is playing. */
export function tickSneakCarry(dt) {
  if (!onPlayScreen) return carryMind && carryMind.halt();
  onPlayScreen = false;
  carryMind && carryMind(dt);
}
/** Left the play screen (the music tick's stop when the game is not running): cut the track now. */
export function haltSneakCarry() {
  onPlayScreen = false;
  carryMind && carryMind.halt();
}

export function createSneakCarry(getEngine) {
  let buffer = null,
    loading = false,
    failed = false,
    src = null,
    gain = null,
    ctxUsed = null,
    held = false,
    fading = false,
    fadeLeft = 0,
    fromAt = 0,
    pending = null;

  const engine = () => getEngine();
  function audio() {
    const e = engine();
    return e ? e.audioCtx() : null;
  }
  function soundOn() {
    const e = engine();
    return !!e && e.soundState() === "on";
  }
  function load() {
    const ctx = audio();
    if (!ctx || buffer || loading || failed) return;
    loading = true;
    try {
      fetch(fileFor("sneak"))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("sneak " + r.status))))
        .then((data) => new Promise((ok, bad) => ctx.decodeAudioData(data, ok, bad)))
        .then((b) => ((buffer = b), (loading = false)))
        .catch(() => ((failed = true), (loading = false)));
    } catch {
      failed = true;
      loading = false;
    }
  }
  function silence() {
    try {
      src && src.stop();
    } catch {}
    try {
      gain && gain.disconnect();
    } catch {}
    src = null;
    gain = null;
    fading = false;
    fadeLeft = 0;
  }
  function play(from, fadeIn) {
    const ctx = audio(),
      b = buses(engine());
    if (!ctx || !b || !buffer || !soundOn()) return ((pending = { from, fadeIn }), load());
    silence();
    const span = spanFor("sneak"),
      end = Math.min(buffer.duration, span.to),
      at = Math.max(span.from, Math.min(from == null ? span.from : from, end - 1));
    try {
      gain = ctx.createGain();
      const full = matchFor("sneak"),
        now = ctx.currentTime;
      fadeIn > 0 ? (gain.gain.setValueAtTime(0.0001, now), gain.gain.linearRampToValueAtTime(full, now + fadeIn)) : (gain.gain.value = full);
      gain.connect(b.music);
      src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.loopStart = span.from;
      src.loopEnd = end;
      src.connect(gain);
      src.start(0, at);
      ctxUsed = ctx;
      fromAt = at;
      pending = null;
      held = true;
      fading = false;
    } catch {
      silence();
    }
  }
  return {
    /** Keep Sneaky Snitch going (from where the music element left it, fading in under that fade; from the top if it was not playing). */
    hold() {
      held = true;
      if (src && !fading) return;
      if (src && fading) {
        fading = false;
        fadeLeft = 0;
        try {
          gain.gain.cancelScheduledValues(ctxUsed.currentTime);
          gain.gain.setTargetAtTime(matchFor("sneak"), ctxUsed.currentTime, 0.12);
        } catch {}
        return;
      }
      const head = sneakPlayhead(),
        carry = head > 0.25;
      play(carry ? head : spanFor("sneak").from, carry ? 0.45 : 0);
    },
    /** The hand-over is over: fade out over the usual quiet fade. A second call does not cut it. */
    release() {
      held = false;
      if (!src || fading) return;
      fading = true;
      fadeLeft = SPAN_FADE.quiet;
      try {
        const now = ctxUsed.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.linearRampToValueAtTime(0.0001, now + SPAN_FADE.quiet);
      } catch {}
    },
    /** Stop at once (the beat ended, or an alarm in this hallway). */
    stop() {
      held = false;
      pending = null;
      silence();
    },
    tick(dt) {
      if (pending && !buffer && !failed) load();
      if (pending && buffer && soundOn()) play(pending.from, pending.fadeIn);
      if (!fading) return;
      fadeLeft -= dt || 0;
      if (fadeLeft <= 0) silence();
    },
    /** Tests: whether it is playing, fading, and how loud, and which file. */
    debug() {
      return { held, playing: !!src, fading, from: fromAt, gain: gain ? gain.gain.value : 0, file: fileFor("sneak"), loaded: !!buffer };
    },
  };
}
