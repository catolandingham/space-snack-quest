/**
 * Baby Squatch's own voice (Brian 2026-11-28, Snack Quest Chat: "Let's do both recommended placements"): two short
 * recordings, sounds/baby-babble.mp3 (little-kid grunts and babbling, about 9 s) and sounds/baby-singing.mp3
 * (singing, about 12 s); credits in sounds/CREDITS.txt. The babble plays in the bedtime story's flashback as the crate
 * opens on baby Squatch (bedtime-story.js); the singing plays from the old toy tape recorder on Mops's desk in the vent room (moved from the TOYS box, 2026-12-04;
 * pickup.js, fix 76). Through the effects level, so nothing plays while the sound button is off; the music dips
 * under it (BABY_DUCK) and comes back when it ends or is stopped. One at a time.
 */
import { buses, MIX } from "./sound-mix.js";

export const BABY_SOUNDS = Object.freeze({
  // Measured 2026-11-30, ffmpeg loudnorm: the file is -28.18 LUFS, true peak -5.31 dBTP. The effects bus is 1
  // and the master is 0.5, so played LUFS is the file plus 20*log10(level * 0.5), and the output true peak is
  // -5.31 plus that same gain. Measured with that chain (ffmpeg loudnorm on the gained file): -27.36 LUFS,
  // true peak -4.48 dBTP, just over 4 dB of headroom. (2.86 was level with the theme and peaked near -2.2 dBTP.)
  // Singing is unchanged.
  babble: Object.freeze({ url: "sounds/baby-babble.mp3", level: 2.2 }),
  singing: Object.freeze({ url: "sounds/baby-singing.mp3", level: 0.9 }),
});
/** The music's level under a baby recording, as a share of its own level (MIX.music). A PLACEHOLDER. */
export const BABY_DUCK = 0.3;

const babyBuffers = new WeakMap();
const babyAsked = [];
let babyNow = null;

function babyBuffer(c, name) {
  let m = babyBuffers.get(c);
  m || babyBuffers.set(c, (m = {}));
  return (m[name] =
    m[name] ||
    fetch(BABY_SOUNDS[name].url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(name + " " + r.status))))
      .then((b) => c.decodeAudioData(b))
      .catch((e) => {
        delete m[name];
        throw e;
      }));
}
function babyMusic(b, k) {
  if (!b || b.music === b.fx || !b.music.gain) return;
  const t = b.ctx.currentTime;
  b.music.gain.cancelScheduledValues(t);
  b.music.gain.setTargetAtTime(MIX.music * k, t, 0.15);
}
/** Plays one recording (stopping any other), the music dipped under it. True when it was asked for (always recorded). */
export function playBabyVoice(engine, name) {
  if (!BABY_SOUNDS[name]) return false;
  stopBabyVoice();
  const rec = { name, started: false, stopped: false };
  babyAsked.push(rec);
  babyAsked.length > 20 && babyAsked.shift();
  const b = buses(engine);
  babyNow = { name, rec, b, src: null };
  if (!b || typeof fetch !== "function") return true;
  const me = babyNow;
  babyMusic(b, BABY_DUCK);
  babyBuffer(b.ctx, name)
    .then((buf) => {
      if (babyNow !== me) return;
      const src = b.ctx.createBufferSource(),
        g = b.ctx.createGain();
      src.buffer = buf;
      g.gain.value = BABY_SOUNDS[name].level;
      src.connect(g);
      g.connect(b.fx);
      src.onended = () => babyNow === me && ((babyNow = null), babyMusic(b, 1));
      src.start();
      me.src = src;
      rec.started = true;
    })
    .catch(() => babyNow === me && ((babyNow = null), babyMusic(b, 1)));
  return true;
}
/** Stops the recording that is playing (if any) and brings the music back. */
export function stopBabyVoice() {
  const n = babyNow;
  babyNow = null;
  if (!n) return false;
  n.rec.stopped = true;
  try {
    n.src && n.src.stop();
  } catch (e) {}
  babyMusic(n.b, 1);
  return true;
}
/** The name of the recording playing now, or "". */
export function babyVoiceNow() {
  return babyNow ? babyNow.name : "";
}
/** Tests: every recording asked for ({ name, started, stopped }). */
export function babyVoicesAsked() {
  return babyAsked.map((r) => ({ ...r }));
}
