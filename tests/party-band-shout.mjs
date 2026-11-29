/**
 * Brian 2026-11-28: the band's "Stormtop-vania 1-2-3-4-5!" line shows only while Stormtop-Sylvania plays, never
 * over Funky Chunk. Plays each track's made-up stand-in (no recording loaded) past its first break.
 *   node tests/party-band-shout.mjs
 */
import { join } from "node:path";
import { root } from "./game-page.mjs";
const { createPartySound } = await import(join(root, "src", "modules", "party-sound.js"));
const { listFor } = await import(join(root, "src", "modules", "music-picks.js"));
let failed = 0;
const check = (n, ok) => (console.log(`${ok ? "PASS" : "FAIL"} ${n}`), ok || failed++);
function ctx() {
  const p = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = (x = {}) => ({ connect: (t) => t, disconnect() {}, start() {}, stop() {}, ...x });
  return {
    sampleRate: 8000, currentTime: 0,
    createOscillator: () => node({ frequency: p(), type: "sine" }),
    createGain: () => node({ gain: p() }),
    createBiquadFilter: () => node({ frequency: p(), Q: p(), type: "lowpass" }),
    createBufferSource: () => node({ buffer: null }),
    createBuffer: (ch, len, rate) => ({ sampleRate: rate, duration: len / rate, getChannelData: () => new Float32Array(len) }),
  };
}
function shouts(name) {
  const c = ctx(), master = c.createGain();
  const s = createPartySound(() => ({ soundState: () => "on", audioCtx: () => c, masterGain: () => master }));
  s.song(listFor("band").indexOf(name));
  let n = 0;
  for (let t = 0; t < 60; t += 0.1) ((c.currentTime = t), s.tick(), s.takeBreak() && n++);
  return n;
}
check("Funky Chunk playing: no Stormtop-Sylvania shout", shouts("funkySong") === 0);
check("Stormtop-Sylvania playing: its shout still shows", shouts("bandSong") > 0);
process.exit(failed ? 1 : 0);
