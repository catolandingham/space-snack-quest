/**
 * The lockup jingle (Brian 2026-11-29, the music fixes from Dos's review, item 4: "the lockup jingle up from 0.15 to sit
 * level with the other stings"). It moved out of the older program (src/game/00-core.js ji, gain 0.15) into
 * party-board-sounds.js BOARD.caught at CAUGHT_GAIN 0.46, with the same four notes and timing. No browser: a stand-in audio
 * context records what it plays. (capture-rule.mjs checks that every LOCKUP asks for it once.)
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./game-page.mjs";

const { BOARD, CAUGHT_GAIN } = await import(pathToFileURL(join(root, "src", "modules", "party-board-sounds.js")).href);
let failed = 0;
const check = (name, ok, info) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : " " + JSON.stringify(info)}`);
  ok || failed++;
};

const oscs = [];
const param = (rec) => ({
  value: 0,
  setValueAtTime(v, t) { rec.push(["set", v, t]); },
  exponentialRampToValueAtTime(v, t) { rec.push(["exp", v, t]); },
  linearRampToValueAtTime(v, t) { rec.push(["lin", v, t]); },
});
const ctx = {
  createOscillator() {
    const o = { type: "", freq: [], frequency: null, connect() {}, start(t) { o.start = t; }, stop(t) { o.stop = t; } };
    o.frequency = param(o.freq);
    oscs.push(o);
    return o;
  },
  createGain() {
    const g = { ramps: [], connect() {} };
    g.gain = param(g.ramps);
    (ctx.gains = ctx.gains || []).push(g);
    return g;
  },
};
BOARD.caught({ c: ctx, o: {} }, 10);
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const peaks = (ctx.gains || []).map((g) => Math.max(...g.ramps.map((r) => r[1])));
check("four square notes: G, E flat, C, low G (the older program's notes)", oscs.length === 4 && oscs.every((o) => o.type === "square") && [67, 63, 60, 55].every((n, i) => Math.abs(oscs[i].freq[0][1] - midi(n)) < 0.01), oscs.map((o) => [o.type, o.freq[0]]));
check("a new note every 0.14 s, from the time asked", oscs.every((o, i) => Math.abs(o.start - (10 + i * 0.14)) < 1e-9), oscs.map((o) => o.start));
check("each note peaks at CAUGHT_GAIN 0.46 (was 0.15)", CAUGHT_GAIN === 0.46 && peaks.length === 4 && peaks.every((p) => p === 0.46), peaks);
const core = readFileSync(join(root, "src", "game", "00-core.js"), "utf8");
check("the older program plays the jingle through the bridge (boardSound \"caught\"), not its own ji at 0.15", /caught: \(\) => window\.SSQ && window\.SSQ\.boardSound\("caught"\)/.test(core) && !/ji\(\[67, 63, 60, 55\]/.test(core));
console.log(failed ? `${failed} failed` : "lockup-jingle checks passed");
process.exit(failed ? 1 : 0);
