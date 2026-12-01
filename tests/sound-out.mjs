/**
 * The game's output level (Brian, 2026-11-30: fine on the iPad's speakers, barely heard over AirPlay to a TV).
 * Real page, sound turned on by a tap on the speaker:
 *   - the master gain is 1.0 times the sound setting (0 when off);
 *   - the master feeds a DynamicsCompressor (threshold -10, knee 6, ratio 12, attack 0.003, release 0.25),
 *     which feeds the destination, and nothing else audible reaches the destination (the one-sample prime
 *     aside); the music file's chain passes through it;
 *   - music, effects and voices keep their ratios (0.8, 1, 0.35);
 *   - audioSession.type is set to "playback" before the AudioContext is constructed;
 *   - with sound off nothing is made and nothing is set.
 *   - an offline render of a very loud moment stays under 0 dBFS through the limiter.
 *   SSQ_PORT_OFFSET=4400 node tests/sound-out.mjs
 */
import { startGame, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9981, name: "sound-out" });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true };

// Before the page's own scripts: record the order of audioSession.type and the AudioContext constructor, and every
// connection between audio nodes.
const spy = async (page) =>
  page.evaluateOnNewDocument(() => {
    const log = (window.__so = { order: [], edges: [], nodes: new Map() });
    let type = "auto";
    Object.defineProperty(navigator, "audioSession", {
      configurable: true,
      value: {
        get type() {
          return type;
        },
        set type(v) {
          type = v;
          log.order.push("type:" + v);
        },
      },
    });
    const Orig = window.AudioContext;
    window.AudioContext = class extends Orig {
      constructor(...a) {
        log.order.push("ctor");
        super(...a);
      }
    };
    const c = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (d, ...r) {
      log.edges.push([this, d]);
      return c.call(this, d, ...r);
    };
  });

// Sound off: nothing made, nothing set.
{
  const { page, errors } = await g.open("?ch=1", PHONE, spy);
  await sleep(500);
  const off = await page.evaluate(() => ({ order: window.__so.order, edges: window.__so.edges.length, ctx: window.SSQ.engine().audioCtx() }));
  g.check("sound off: no AudioContext, no audioSession change, no audio connections", off.order.length === 0 && off.edges === 0 && !off.ctx, off);
  g.check("sound off: no page errors", errors.length === 0, errors);
}

// soundOut throws: the master still reaches the destination and a sound plays.
{
  const { page, errors } = await g.open("?ch=1", PHONE, spy);
  await sleep(500);
  await page.evaluate(() => {
    // window.SSQ cannot be replaced, so make the limiter's own node fail: SSQ.soundOut then throws.
    AudioContext.prototype.createDynamicsCompressor = () => {
      throw new Error("sound-out broken on purpose");
    };
  });
  const p = await page.evaluate(() => {
    const el = document.getElementById("ss-sound");
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.touchscreen.touchStart(p.x, p.y);
  await sleep(60);
  await page.touchscreen.touchEnd();
  await sleep(800);
  const f = await page.evaluate(() => {
    const e = window.SSQ.engine(),
      so = window.__so,
      kind = (n) => n && n.constructor && n.constructor.name;
    const master = e.masterGain(),
      dest = e.audioCtx().destination;
    return {
      state: e.soundState(),
      masterToDest: so.edges.some((x) => x[0] === master && x[1] === dest),
      masterOut: so.edges.filter((x) => x[0] === master).map((x) => kind(x[1])),
      oscillators: so.edges.filter((x) => kind(x[0]) === "OscillatorNode").length,
      running: e.audioCtx().state,
    };
  });
  g.check("soundOut throws: the master connects straight to the destination and the tap's beep plays", f.state === "on" && f.masterToDest && f.oscillators > 0 && f.running === "running", f);
  g.check("soundOut throws: no page errors", errors.length === 0, errors);
}

const { page, errors } = await g.open("?ch=1", PHONE, spy);
await sleep(500);
const tapSpeaker = async () => {
  const p = await page.evaluate(() => {
    const el = document.getElementById("ss-sound");
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.touchscreen.touchStart(p.x, p.y);
  await sleep(60);
  await page.touchscreen.touchEnd();
  await sleep(600);
};
await tapSpeaker();
// Let the music element be made (a tap makes it), then read the graph.
await page.evaluate(() => {
  window.__ss.game.state = "title";
});
await sleep(1500);

const r = await page.evaluate(() => {
  const so = window.__so,
    e = window.SSQ.engine(),
    ctx = e.audioCtx(),
    master = e.masterGain();
  const kind = (n) => n && n.constructor && n.constructor.name;
  const into = (n) => so.edges.filter((x) => x[0] === n).map((x) => x[1]);
  const lim = into(master).find((n) => kind(n) === "DynamicsCompressorNode");
  const dest = ctx.destination;
  const toDest = so.edges.filter((x) => x[1] === dest).map((x) => x[0]);
  // Everything reachable from every media element source: must pass through the limiter before the destination.
  const seen = new Set();
  const walk = (n, via) => {
    if (n === dest) return via;
    if (seen.has(n)) return null;
    seen.add(n);
    for (const d of into(n)) {
      const w = walk(d, via || d === lim);
      if (w !== null && w !== undefined) return w;
    }
    return null;
  };
  const media = so.edges.map((x) => x[0]).filter((n) => kind(n) === "MediaElementAudioSourceNode");
  return {
    order: so.order,
    master: master.gain.value,
    soundState: e.soundState(),
    music: e.musicGain().gain.value,
    fx: e.fxGain().gain.value,
    limiter: lim && { threshold: lim.threshold.value, knee: lim.knee.value, ratio: lim.ratio.value, attack: lim.attack.value, release: lim.release.value },
    limiterToDest: !!lim && into(lim).includes(dest),
    masterEdges: into(master).map(kind),
    destFeeders: toDest.map(kind),
    destFeederLens: toDest.filter((n) => kind(n) === "AudioBufferSourceNode").map((n) => n.buffer && n.buffer.length),
    mediaSources: media.length,
    mediaThroughLimiter: media.length > 0 && media.every((m) => { seen.clear(); return walk(m, false) === true; }),
    voices: window.SSQ.mix.voices,
    mixMusic: window.SSQ.mix.music,
    mixFx: window.SSQ.mix.effects,
  };
});
g.check("the master gain is 1.0 with sound on", r.master === 1 && r.soundState === "on", r);
g.check("the master feeds a DynamicsCompressor and nothing else", r.masterEdges.length === 1 && r.masterEdges[0] === "DynamicsCompressorNode", r.masterEdges);
g.check(
  "the limiter is threshold -10, knee 6, ratio 12, attack 0.003, release 0.25",
  r.limiter && r.limiter.threshold === -10 && r.limiter.knee === 6 && r.limiter.ratio === 12 && Math.abs(r.limiter.attack - 0.003) < 1e-6 && r.limiter.release === 0.25,
  r.limiter,
);
g.check("the limiter feeds the destination", r.limiterToDest, r);
g.check("only the limiter and the one-sample prime reach the destination", r.destFeeders.every((k, i) => k === "DynamicsCompressorNode" || (k === "AudioBufferSourceNode" && r.destFeederLens.every((n) => n === 1))) && r.destFeeders.filter((k) => k === "DynamicsCompressorNode").length === 1, r.destFeeders);
g.check("the music file's chain (media element source) passes through the limiter", r.mediaSources > 0 && r.mediaThroughLimiter, { sources: r.mediaSources });
g.check("music 0.8, effects 1, voices 0.35: the mix is as on main", Math.abs(r.music - 0.8) < 1e-6 && r.fx === 1 && r.mixMusic === 0.8 && r.mixFx === 1 && r.voices === 0.35, r);
g.check("audioSession.type is set to playback before the AudioContext is made", r.order[0] === "type:playback" && r.order[1] === "ctor" && r.order.length === 2, r.order);

// Sound off again: the master goes to zero.
await tapSpeaker();
const muted = await page.evaluate(() => window.SSQ.engine().masterGain().gain.value);
g.check("turned off, the master gain is 0", muted === 0, muted);
await tapSpeaker();
const back = await page.evaluate(() => window.SSQ.engine().masterGain().gain.value);
g.check("turned on again, the master gain is 1.0", back === 1, back);

// A very loud moment, offline, through the same limiter: peak under 0 dBFS. (A tone at 0.8 plus a second at 0.8,
// on the master at 1.0, would sum to 1.6 unlimited.)
const loud = await page.evaluate(async () => {
  const rate = 44100,
    peakOf = async (limited) => {
      const c = new OfflineAudioContext(1, rate, rate),
        m = c.createGain();
      m.gain.value = 1;
      m.connect(limited ? window.SSQ.soundOut(c) : c.destination);
      for (const f of [220, 330, 1000]) {
        const o = c.createOscillator(),
          a = c.createGain();
        o.frequency.value = f;
        a.gain.value = 0.55;
        o.connect(a).connect(m);
        o.start(0);
      }
      const d = (await c.startRendering()).getChannelData(0);
      let p = 0;
      for (let i = rate / 2; i < d.length; i++) p = Math.max(p, Math.abs(d[i]));
      return p;
    };
  return { raw: await peakOf(false), limited: await peakOf(true) };
});
g.check("a very loud moment (raw peak well over full scale) stays under 0 dBFS through the limiter", loud.raw > 1.3 && loud.limited < 1, loud);
// Real recordings through the limiter at master 1.0 (each at its in-game level under the effects level): the whole
// render's peak, first milliseconds included, stays under -1 dBFS. Burst: silence, then a loud step mid-render.
const FILES = [
  ["sounds/baby-babble.mp3", 2.2],
  ["sounds/baby-singing.mp3", 0.9],
  ["sounds/goat-bleat.mp3", 0.7],
  ["sounds/wookiee-roar.mp3", 0.55],
  ["sounds/impactMetal_light_000.mp3", 0.8],
  ["sounds/impactPlate_light_000.mp3", 1],
  ["sounds/impactGlass_light_001.mp3", 1],
  ["sounds/footstep_concrete_000.mp3", 1],
  ["sounds/party-crowd.mp3", 0.5],
  ["music/main-theme-from-brian.mp3", 0.8],
];
const real = await page.evaluate(async (files) => {
  const out = [];
  for (const [url, level] of files) {
    const buf = await (await fetch(url)).arrayBuffer();
    const dec = await new OfflineAudioContext(1, 44100, 44100).decodeAudioData(buf);
    const run = async (limited) => {
      const c = new OfflineAudioContext(1, Math.min(dec.length, 44100 * 12), dec.sampleRate),
        m = c.createGain();
      m.gain.value = 1;
      m.connect(limited ? window.SSQ.soundOut(c) : c.destination);
      const lv = c.createGain();
      lv.gain.value = level;
      const src = c.createBufferSource();
      src.buffer = dec;
      src.connect(lv).connect(m);
      src.start(0);
      const d = (await c.startRendering()).getChannelData(0);
      let p = 0;
      for (let i = 0; i < d.length; i++) p = Math.max(p, Math.abs(d[i]));
      return p;
    };
    out.push({ url, raw: await run(false), limited: await run(true) });
  }
  return out;
}, FILES);
for (const f of real) console.log("INFO", f.url, "raw peak", (20 * Math.log10(f.raw)).toFixed(2), "dBFS, limited", (20 * Math.log10(f.limited)).toFixed(2), "dBFS");
g.check("real recordings at master 1.0 through the limiter: whole-render peak under -1 dBFS", real.every((f) => f.limited < 0.891), real.map((f) => [f.url, +(20 * Math.log10(f.limited)).toFixed(2)]));
const burst = await page.evaluate(async () => {
  const rate = 44100,
    run = async (amp) => {
      const c = new OfflineAudioContext(1, rate, rate),
        m = c.createGain();
      m.gain.value = 1;
      m.connect(window.SSQ.soundOut(c));
      const o = c.createOscillator(),
        a = c.createGain();
      o.frequency.value = 200;
      a.gain.setValueAtTime(0, 0);
      a.gain.setValueAtTime(amp, 0.5);
      o.connect(a).connect(m);
      o.start(0);
      const d = (await c.startRendering()).getChannelData(0);
      let p = 0;
      for (let i = rate * 0.5; i < rate * 0.52; i++) p = Math.max(p, Math.abs(d[Math.floor(i)]));
      let all = 0;
      for (let i = 0; i < d.length; i++) all = Math.max(all, Math.abs(d[i]));
      return { first20ms: p, all };
    };
  return { loud: await run(1.6), veryLoud: await run(3) };
});
console.log("INFO burst (0 to loud mid-render), peaks in dBFS", JSON.stringify({ loud: 20 * Math.log10(burst.loud.first20ms), veryLoud: 20 * Math.log10(burst.veryLoud.first20ms) }));
g.check("a burst from silence to loud: the first 20 ms after it stay under 0 dBFS", burst.loud.first20ms < 1 && burst.veryLoud.first20ms < 1, burst);
const level = await page.evaluate(async () => {
  const rate = 44100,
    rms = async (master, limited) => {
      const c = new OfflineAudioContext(1, rate, rate),
        m = c.createGain();
      m.gain.value = master;
      m.connect(limited ? window.SSQ.soundOut(c) : c.destination);
      const o = c.createOscillator(),
        a = c.createGain();
      o.frequency.value = 440;
      a.gain.value = 0.1; // a quiet tone, about -23 dBFS rms
      o.connect(a).connect(m);
      o.start(0);
      const d = (await c.startRendering()).getChannelData(0);
      let t = 0;
      for (let i = rate / 2; i < d.length; i++) t += d[i] * d[i];
      return Math.sqrt(t / (d.length - rate / 2));
    };
  return { before: await rms(0.5, false), after: await rms(1, true) };
});
console.log("INFO quiet tone rms before (master 0.5, no limiter) and after (master 1.0, limiter)", JSON.stringify(level), "gain dB", (20 * Math.log10(level.after / level.before)).toFixed(1));
console.log("INFO loud-moment peaks", JSON.stringify(loud));
g.check("no page errors", errors.length === 0, errors);

// The party dance's mix (Brian, 2026-11-30: "we need to bring down the noise of the crowd and bring up the volume of the
// song there"). Offline, the real files at their in-game gains (the band: its level x its file match x the music level; the
// crowd: its level x the effects level), first in the hall's mix, then in the dance's: how far the song sits over the crowd
// (each part's own K-weighted loudness over the same 60 s, in dB), and the whole mix's peak through the limiter.
{
  const { PARTY_SOUND } = await import("../src/modules/party-sound.js");
  const { SOUND_PICKS, MUSIC_FILES } = await import("../src/modules/music-picks.js");
  const { MIX } = await import("../src/modules/sound-mix.js");
  const mixes = {
    hall: { band: PARTY_SOUND.band.level * MUSIC_FILES.band.match * MIX.music, crowd: SOUND_PICKS.crowd.level * MIX.effects },
    dance: { band: PARTY_SOUND.band.dance * MUSIC_FILES.band.match * MIX.music, crowd: SOUND_PICKS.crowd.dance * MIX.effects },
  };
  const m = await page.evaluate(async (mixes) => {
    const get = async (url) => new OfflineAudioContext(2, 44100, 44100).decodeAudioData(await (await fetch(url)).arrayBuffer());
    const band = await get("music/stormtop-sylvania.mp3"),
      crowd = await get("sounds/party-crowd.mp3");
    // 60 s in stereo. `k`: K-weighted as loudness meters weigh it (ITU BS.1770's two filters, as Web Audio biquads), so the
    // gap reads like the LUFS ffmpeg gives (the files: -15.1 and -20.7 LUFS), not like a plain RMS that bass inflates.
    const render = async (parts, limited, k) => {
      const c = new OfflineAudioContext(2, 44100 * 60, 44100),
        mst = c.createGain();
      let out = limited ? window.SSQ.soundOut(c) : c.destination;
      if (k) {
        const hp = c.createBiquadFilter(),
          sh = c.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 38;
        hp.Q.value = 0.5;
        sh.type = "highshelf";
        sh.frequency.value = 1681;
        sh.gain.value = 4;
        sh.connect(hp).connect(out);
        out = sh;
      }
      mst.connect(out);
      for (const [buf, level] of parts) {
        const src = c.createBufferSource(),
          lv = c.createGain();
        src.buffer = buf;
        src.loop = true;
        lv.gain.value = level;
        src.connect(lv).connect(mst);
        src.start(0);
      }
      const r = await c.startRendering();
      let p = 0,
        sq = 0;
      for (let ch = 0; ch < r.numberOfChannels; ch++) {
        const d = r.getChannelData(ch);
        for (let i = 0; i < d.length; i++) ((p = Math.max(p, Math.abs(d[i]))), (sq += d[i] * d[i]));
      }
      return { peak: p, ms: sq / r.length };
    };
    const out = {};
    for (const [k, v] of Object.entries(mixes)) {
      const b = await render([[band, v.band]], false, true),
        cr = await render([[crowd, v.crowd]], false, true),
        all = await render([[band, v.band], [crowd, v.crowd]], true, false);
      out[k] = { gap: 10 * Math.log10(b.ms / cr.ms), peak: 20 * Math.log10(all.peak), band: v.band, crowd: v.crowd };
    }
    return out;
  }, mixes);
  for (const [k, v] of Object.entries(m)) console.log("INFO", k, "mix: band gain", v.band.toFixed(3), "crowd gain", v.crowd.toFixed(3), "song over crowd", v.gap.toFixed(1), "dB (K-weighted, 60 s), peak through the limiter", v.peak.toFixed(2), "dBFS");
  g.check("the dance's mix: the song about 9 to 10 dB over the crowd (loudness), where the hall's mix is about 3", m.dance.gap >= 8.5 && m.dance.gap <= 10.5 && m.hall.gap < 5, m);
  g.check("the dance's mix stays under -1 dBFS through the limiter", m.dance.peak < -1, m.dance);
  g.check("only the dance moves: the hall's band level (also the chase's) is 0.6 and the crowd's 0.5, as on main", PARTY_SOUND.band.level === 0.6 && SOUND_PICKS.crowd.level === 0.5);
}
await g.finish("sound-out");
