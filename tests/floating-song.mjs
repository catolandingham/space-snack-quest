/**
 * Brian's final recording of Floating in Space (2026-11-28, Snack Quest Chat), in music/goating-in-space.mp3 (the file
 * name stays). The morning plays it once (src/modules/music-picks.js SPANS.floatingOnce):
 *   1. The file is the new one: an mp3, about 1:52 long (ffprobe when it is on this Mac; otherwise its size).
 *   2. The span ends where the last sung word ends (110.9 s), inside the file, after its two bleats.
 *   3. The bleats sit where no line is sung (40.9, just after the second chorus, Brian 2026-11-29; and 105.5 s), none before the singing starts.
 *   4. The credit stays "Floating in Space ... Brian's song made with Suno" (credits-lines.js), dated 2026-11-28 in the
 *      table's notes.
 *   node tests/floating-song.mjs
 */
import { readFileSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = join(import.meta.dirname, "..");
const picks = await import(pathToFileURL(join(root, "src", "modules", "music-picks.js")).href);
let failed = 0;
const check = (name, ok, detail) => (console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : " " + JSON.stringify(detail)}`), ok || failed++);
const file = join(root, picks.MUSIC_FILES.floating.url);
const head = readFileSync(file).subarray(0, 3);
const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
const secs = probe.status === 0 ? +probe.stdout.trim() : null;
check("1. the morning song is an mp3", (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0), [...head]);
check("1. it is the 2026-11-28 recording (about 1:52)", secs != null ? Math.abs(secs - 112) < 1 : statSync(file).size === 2241872, { secs, bytes: statSync(file).size });
const s = picks.SPANS.floatingOnce;
check("2. the span ends where the last sung word ends, inside the file", s.to === 110.9 && (secs == null || s.to < secs), { to: s.to, secs });
check("3. its bleats are off the sung lines (40.9 after the second chorus, 105.5), before the end", JSON.stringify(s.bleats) === "[40.9,105.5]" && s.bleats.every((b) => b > 4.6 && b < s.to), s.bleats);
const credits = readFileSync(join(root, "src", "modules", "credits-lines.js"), "utf8"),
  table = readFileSync(join(root, "src", "modules", "music-picks.js"), "utf8");
check("4. the credit stays, and the table dates the recording 2026-11-28", /Floating in Space[^"]*Brian's songs, made with Suno/.test(credits) && table.includes(`"Floating in Space, Brian's song made with Suno, 2026-11-28"`), null);
console.log(failed ? `floating-song: ${failed} failed` : "floating-song checks passed");
process.exit(failed ? 1 : 0);
