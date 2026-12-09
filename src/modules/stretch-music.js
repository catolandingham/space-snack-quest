/**
 * Music for the six quiet stretches of Chapter 1 (Brian 2026-12-08: asked whether to bring music options, "Bring me 2-3
 * tracks each"; then, for the picks, "your picks"). Which stretch is where, and its track: music-picks.js STRETCHES and
 * MUSIC_PICKS (office, vent, keypad, bayhide, photos, mopoff).
 *
 * In these stretches the older program's music element has no cue (src/game/ does not grow), so the track plays here,
 * as a decoded buffer through the game's music level under the master volume, like the lunch hand-over's Sneaky Snitch
 * (sneak-carry.js): it loops without a gap, it fades in, and when the stretch ends it fades out (or crossfades into the
 * next stretch's track). A stretch the player comes back to carries on where its track stopped.
 *
 * It never plays over another song: it stays quiet while the older program's music plays (a heart moment, the home
 * rotation; the bay's Sneaky Snitch gives way to the bay hide's track: bridge.js), while the morning's song, the party
 * (its band, the sing-along, the robot dance) or the toy tape plays, and while an alarm is on. After an alarm it stays
 * quiet in that stretch, as the rest of the music does (music-picks.js hushNow), until the part starts again.
 * Nothing plays while sound is off. A file that fails to load stays silent.
 */
import { buses } from "./sound-mix.js";
import { spanFor, MUSIC_FILES, SPAN_FADE, stretchFor, hushed } from "./music-picks.js";

// Seconds of fade: in when a stretch starts, out when it ends (the music element's quiet fade), and out at an alarm.
export const STRETCH_FADE = Object.freeze({ in: SPAN_FADE.quiet, out: SPAN_FADE.quiet, alarm: 0.1 });

// The one player, for the music tick (home-music.js), which runs every frame, on the play screen or not.
let mind = null;
let offScreen = false;
/** Every frame, from the music tick. */
export function tickStretchMusic(dt) {
  if (!mind) return;
  const off = offScreen;
  offScreen = false;
  off ? mind.halt() : mind.tick(dt);
}
/** The play screen is gone this frame (the music tick's stop with no beat named): cut the track now. */
export function haltStretchMusic() {
  offScreen = true;
}

/**
 * `getEngine()`: the bridge's engine. `blockedBy()`: why another sound has the room now ("alarm", or any other
 * non-empty reason), or "".
 */
export function createStretchMusic(getEngine, blockedBy) {
  const buffers = {}, // file name -> decoded buffer, "loading" or "failed"
    heads = {}; // cue -> seconds into its file where it last stopped
  let ctxUsed = null,
    now = null, // { cue, file, src, gain, startedAt, fromAt }
    going = [], // tracks fading out
    want = "",
    why = "",
    hushIn = "", // the stretch an alarm went off in (quiet there until the part starts again)
    starts = 0;
  const engine = () => getEngine();
  function soundOn() {
    const e = engine();
    return !!e && e.soundState() === "on";
  }
  function load(file) {
    const b = buses(engine());
    if (!b || buffers[file]) return;
    if (ctxUsed && ctxUsed !== b.ctx) for (const k of Object.keys(buffers)) delete buffers[k];
    ctxUsed = b.ctx;
    buffers[file] = "loading";
    try {
      fetch(MUSIC_FILES[file].url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("stretch " + r.status))))
        .then((data) => new Promise((ok, bad) => b.ctx.decodeAudioData(data, ok, bad)))
        .then((buf) => (buffers[file] = buf))
        .catch(() => (buffers[file] = "failed"));
    } catch {
      buffers[file] = "failed";
    }
  }
  const loopLen = (t) => Math.max(0.5, Math.min(t.src.buffer.duration, spanFor(t.cue).to) - spanFor(t.cue).from);
  // Where in its file a track is now.
  function headOf(t) {
    const s = spanFor(t.cue),
      ran = t.gain.context.currentTime - t.startedAt + (t.fromAt - s.from);
    return s.from + (((ran % loopLen(t)) + loopLen(t)) % loopLen(t));
  }
  function fadeOut(t, sec) {
    try {
      heads[t.cue] = headOf(t);
      const c = t.gain.context,
        at = c.currentTime;
      t.gain.gain.cancelScheduledValues(at);
      t.gain.gain.setValueAtTime(Math.max(0.0001, t.gain.gain.value), at);
      t.gain.gain.linearRampToValueAtTime(0.0001, at + sec);
      t.endAt = at + sec;
      going.push(t);
    } catch {
      cut(t);
    }
  }
  function cut(t) {
    try {
      t.src.stop();
    } catch {}
    try {
      t.gain.disconnect();
    } catch {}
  }
  function play(cue) {
    const b = buses(engine()),
      s = spanFor(cue),
      buf = s && buffers[s.file];
    if (!b || !buf || typeof buf === "string") return null;
    try {
      const gain = b.ctx.createGain(),
        full = MUSIC_FILES[s.file].match,
        at = b.ctx.currentTime,
        end = Math.min(buf.duration, s.to),
        from = Math.max(s.from, Math.min(heads[cue] == null ? s.from : heads[cue], end - 0.5));
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(full, at + STRETCH_FADE.in);
      gain.connect(b.music);
      const src = b.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.loopStart = s.from;
      src.loopEnd = end;
      src.connect(gain);
      src.start(0, from);
      starts++;
      return { cue, file: s.file, src, gain, startedAt: at, fromAt: from, via: b.music === engine().masterGain() ? "master" : "music" };
    } catch {
      return null;
    }
  }
  function halt() {
    now && ((heads[now.cue] = headOf(now)), cut(now));
    now = null;
    for (const t of going) cut(t);
    going = [];
  }
  function tick() {
    // the tracks fading out: gone once their fade is over
    going = going.filter((t) => (t.gain.context.currentTime >= t.endAt ? (cut(t), false) : true));
    if (!soundOn()) return void (halt(), (want = ""), (why = "off"));
    const e = engine(),
      here = e ? stretchFor(e.get) : "";
    why = here ? blockedBy() || "" : "";
    why === "alarm" && (hushIn = here);
    !hushed() && (hushIn = "");
    here && !why && hushIn === here && (why = "hushed");
    want = here && !why ? here : "";
    if (now && now.cue !== want) {
      fadeOut(now, why === "alarm" ? STRETCH_FADE.alarm : STRETCH_FADE.out);
      now = null;
    }
    if (!want || now) return;
    // the same track still fading out (a moment's block, such as the toy tape): it comes back up, from where it is
    const back = going.find((t) => t.cue === want);
    if (back) {
      going = going.filter((t) => t !== back);
      try {
        const at = back.gain.context.currentTime;
        back.gain.gain.cancelScheduledValues(at);
        back.gain.gain.setValueAtTime(Math.max(0.0001, back.gain.gain.value), at);
        back.gain.gain.linearRampToValueAtTime(MUSIC_FILES[back.file].match, at + STRETCH_FADE.in);
        return void (now = back);
      } catch {
        cut(back);
      }
    }
    const file = spanFor(want).file;
    load(file);
    now = play(want);
  }
  const me = { tick, halt };
  mind = me;
  return {
    tick,
    halt,
    /** Tests: the stretch, why it is quiet ("" when nothing stops it), and what is playing. */
    debug() {
      const e = engine();
      return {
        stretch: e ? stretchFor(e.get) : "",
        want,
        why,
        playing: !!now,
        cue: now ? now.cue : "",
        file: now ? MUSIC_FILES[now.file].url : "",
        gain: now ? +now.gain.gain.value.toFixed(3) : 0,
        head: now ? +headOf(now).toFixed(2) : null,
        loop: now ? { on: now.src.loop, from: now.src.loopStart, to: now.src.loopEnd, length: +now.src.buffer.duration.toFixed(2) } : null,
        via: now ? now.via : "",
        fading: going.length,
        starts,
      };
    },
  };
}
