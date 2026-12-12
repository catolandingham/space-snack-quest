/**
 * Renders every sound in ship/sounds.js to a WAV file, offline (no speakers), and joins them into one listening file with half
 * a second of quiet between each, in the order Brian's list gave them (the order is written to all-sounds.txt). It reports each
 * sound's peak level so a silent or clipping sound shows up. Nothing here is part of the game.
 *   node tools/render-sfx.mjs [outDir]      (default: ~/Claude/snack-quest-shots/ship-sfx)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { chromePath } from "../tests/chrome-path.mjs";

const out = process.argv[2] || join(homedir(), "Claude", "snack-quest-shots", "ship-sfx");
const dir = join(out, "sounds");
mkdirSync(dir, { recursive: true });
const SR = 44100, GAP = 0.5, TAIL = 0.35;
const soundsJs = fileURLToPath(new URL("../ship/sounds.js", import.meta.url));

// what to play for each entry of the listening file: calls are [name, args, start seconds]
const run = (name, n, step, mk) => Array.from({ length: n }, (_, i) => [name, mk(i), i * step]);
const entries = [
  { id: "01-tap", what: "tap: a soft short tick (every button and piece you pick)", calls: [["tap", [], 0]] },
  { id: "02-place", what: "place: a woody tok (a mark, a disc landing, a stone, a peg)", calls: [["place", [], 0]] },
  { id: "03-fall-then-place", what: "Stack Four disc: a falling pitch, then the tok as it lands", calls: [["fall", [], 0], ["place", [], 0.3]] },
  { id: "04-slide", what: "slide: a short soft swish ending in a tok (checkers, morris)", calls: [["slide", [], 0]] },
  { id: "05-capture", what: "capture: a pop (a jump, a take)", calls: [["capture", [0, 0], 0]] },
  { id: "06-capture-run", what: "reversi flips: six quick pops rising, one per disc", calls: run("capture", 6, 0.09, (i) => [i, 0]) },
  { id: "07-sow", what: "sow: one small plink per cake, rising (mancala; follow-up PR)", calls: run("sow", 8, 0.12, (i) => [i]) },
  { id: "08-dice", what: "dice: a rattle of quick clicks, then two clacks (yacht, backgammon)", calls: [["dice", [], 0]] },
  { id: "09-card-play", what: "card: a paper flick for a play or a deal", calls: [["card", [], 0]] },
  { id: "10-card-draw", what: "card, draw: the softer flick", calls: [["card", ["draw"], 0]] },
  { id: "11-draw-line", what: "draw: a pencil scratch (dots, a line)", calls: [["draw", [], 0]] },
  { id: "12-draw-box", what: "draw then ding: closing a box (dots)", calls: [["draw", [], 0], ["ding", [], 0.12]] },
  { id: "13-good", what: "good: a rising two-note chime (a king, a mill, a corner, a right peg)", calls: [["good", [], 0]] },
  { id: "14-nope", what: "nope: a very soft low blip (a tap that is not allowed)", calls: [["nope", [], 0]] },
  { id: "15-undo", what: "undo: the tick played downward (Code Breaker)", calls: [["undo", [], 0]] },
  { id: "16-win", what: "win: a bright four-note rise", calls: [["win", [], 0]] },
  { id: "17-lose", what: "lose: a gentle two-note fall", calls: [["lose", [], 0]] },
  { id: "18-tie", what: "tie: one neutral note", calls: [["tie", [], 0]] },
  { id: "19-turn", what: "turn: a very quiet blip, the other player's go (2 PLAYER)", calls: [["turn", [], 0]] },
  { id: "20-bleat", what: "bleat: Mops's goat voice, kept from the old games (not new)", calls: [["bleat", [], 0]] },
];

const puppeteer = (createRequire(import.meta.url)("puppeteer-core"));
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.goto("about:blank");
await page.addScriptTag({ path: soundsJs });

const rendered = [];
for (const e of entries) {
  const last = Math.max(...e.calls.map((c) => c[2]));
  const secs = last + 1.0 + TAIL;
  const data = await page.evaluate(async (calls, secs, SR) => {
    const oc = new OfflineAudioContext(1, Math.ceil(secs * SR), SR);
    const master = window.SFX.chain(oc);
    for (const [name, args, at] of calls) window.SFX.synth[name](oc, master, 0.01 + at, ...args);
    const buf = await oc.startRendering();
    const d = buf.getChannelData(0);
    // trim the silence at the end (below -70 dB) but keep 80 ms after the last audible sample
    let n = d.length; while (n > 0 && Math.abs(d[n - 1]) < 0.0003) n--;
    n = Math.min(d.length, n + Math.round(0.08 * SR));
    return Array.from(d.subarray(0, n));
  }, e.calls, secs, SR);
  rendered.push({ ...e, samples: Float32Array.from(data) });
}
await browser.close();

function wav(samples) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write("WAVE", 8); b.write("fmt ", 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  return b;
}
const peak = (s) => { let p = 0; for (let i = 0; i < s.length; i++) p = Math.max(p, Math.abs(s[i])); return p; };
const db = (p) => (p > 0 ? 20 * Math.log10(p) : -Infinity);

let t = 0;
const lines = [];
const parts = [];
const gap = new Float32Array(Math.round(GAP * SR));
let bad = 0;
for (const r of rendered) {
  const p = peak(r.samples);
  writeFileSync(join(dir, `${r.id}.wav`), wav(r.samples));
  const flag = p < 0.006 ? "SILENT" : p > 0.98 ? "CLIPS" : "ok";
  if (flag !== "ok") bad++;
  lines.push(`${String(t.toFixed(1)).padStart(5)} s  ${r.id}  ${(r.samples.length / SR).toFixed(2)} s long, peak ${db(p).toFixed(1)} dBFS (${flag})  ${r.what}`);
  parts.push(r.samples, gap);
  t += r.samples.length / SR + GAP;
}
const all = new Float32Array(parts.reduce((n, a) => n + a.length, 0));
let o = 0; for (const a of parts) { all.set(a, o); o += a.length; }
writeFileSync(join(out, "all-sounds.wav"), wav(all));
writeFileSync(join(out, "all-sounds.txt"), `All the ship game sounds, one after another with half a second of quiet between each (total ${(all.length / SR).toFixed(1)} s).\nStart time, file, length and level, then what it is for:\n\n${lines.join("\n")}\n`);
console.log(lines.join("\n"));
console.log(`total ${(all.length / SR).toFixed(1)} s, overall peak ${db(peak(all)).toFixed(1)} dBFS, ${bad} sound(s) flagged`);
if (bad) process.exit(1);
