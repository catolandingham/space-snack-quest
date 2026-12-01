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
await g.finish("sound-out");
