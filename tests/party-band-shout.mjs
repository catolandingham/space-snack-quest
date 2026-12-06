/**
 * Brian 2026-11-28: the band's "Stormtop-vania 1-2-3-4-5!" line shows only while Stormtop-Sylvania plays, never
 * over Funky Chunk. Plays each track's made-up stand-in (no recording loaded) past its first break.
 * Brian 2026-11-30: the dance view shows that line over the band as the dance starts (dance-band-line.js).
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

// Brian 2026-11-30: "when you start the dance, it should say Storm Stop Slovenia". The band's approved line, word for word,
// in the dance view (a full-screen view: the hall's bubble is under it) over the band, from the dance's start, one bubble.
{
  const { drawDanceBandLine, danceBandLineSeconds } = await import(join(root, "src", "modules", "dance-band-line.js"));
  const { partyLine, PARTY_LINES } = await import(join(root, "src", "modules", "party-lines.js"));
  const { danceBand } = await import(join(root, "src", "modules", "party-dance.js"));
  const fake = () => {
    const rec = { texts: [], rects: 0, font: "800 20px x" };
    const c = new Proxy(rec, {
      get: (t, k) => (k === "measureText" ? (str) => ({ width: String(str).length * (parseInt(String(t.font).match(/(\d+)px/)[1], 10) * 0.56) }) : k === "fillText" ? (str, x, y) => t.texts.push({ str: String(str), x, y }) : k === "roundRect" ? () => t.rects++ : k in t ? t[k] : () => {}),
      set: (t, k, v) => ((t[k] = v), true),
    });
    return { c, rec };
  };
  const line = PARTY_LINES.find((l) => l.id === "band-song");
  check("the line is the band's approved one, unchanged: \"Stormtop-vania 1-2-3-4-5!\"", line.text === "Stormtop-vania 1-2-3-4-5!" && line.status === "approved");
  for (const [w, h] of [[390, 844], [375, 812], [1100, 800]]) {
    const { c, rec } = fake();
    const at0 = drawDanceBandLine(c, w, h, { t: 0 });
    const words = rec.texts.filter((x) => !/[\u266A\u266B]/.test(x.str)).map((x) => x.str).join(" ");
    const B = danceBand(w, h);
    const marks = Math.max(86, h * 0.105);
    check(`${w}x${h}: at the dance's start one bubble shows the band's line, word for word`, !!at0 && rec.rects === 1 && words === partyLine("band-song"), { words, rects: rec.rects });
    check(`${w}x${h}: it sits by the band (its tail ends on a band member's head), on screen, below the row of marks`, at0 && at0.tail && at0.tail.end.y >= B.feet - B.tall - 2 && at0.tail.end.y <= B.feet && at0.box.x >= 0 && at0.box.x + at0.box.w <= w && at0.box.y > marks, at0 && { box: at0.box, tail: at0.tail.end, feet: B.feet, tall: B.tall });
    check(`${w}x${h}: it is off the speed word ("Dance!" at 43% down)`, at0 && at0.box.y + at0.box.h < h * 0.43 - 20, at0 && at0.box);
    const later = fake();
    check(`${w}x${h}: gone after the overheard-line time (${danceBandLineSeconds().toFixed(2)} s)`, drawDanceBandLine(later.c, w, h, { t: danceBandLineSeconds() + 0.01 }) === null && later.rec.rects === 0);
  }
}
process.exit(failed ? 1 : 0);
