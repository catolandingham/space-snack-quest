/**
 * Two of the zoomed-out audit's small wins (2026-12-08), node only:
 *   D2 "pink slip" everywhere. Brian, 2026-11-29: "yes to all except make it say pink slip everywhere". The evening's
 *      goal chip, Squatch's whisper and the ending's button name the pink slip, not "the form", each approved with
 *      his quote.
 *   D3 the flashback's door frame. Brian, 2026-11-28: "the door frame is over their shoulder". The frame of the
 *      doorway the two tourists peek round is drawn after them, so it is in front of them.
 *   node tests/audit-small-wins.mjs
 */
import { EVENING_LINES } from "../src/modules/evening-lines.js";
import { BEDTIME_PANELS, BEDTIME_PICTURES } from "../src/modules/bedtime-story-art.js";

const fails = [];
const check = (label, ok, d) => (console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok || d === undefined ? "" : " " + JSON.stringify(d)}`), ok || fails.push(label));

// ---------- D2 ----------
const L = Object.fromEntries(EVENING_LINES.map((l) => [l.id, l]));
const WANT = { "chip-bin": "Squatch: get the pink slip from the bin", "sq-the-form": "The pink slip!", "button-go-back": "GO BACK · to the pink slip" };
for (const [id, text] of Object.entries(WANT)) {
  check(`${id} reads "${text}"`, L[id] && L[id].text === text, L[id] && L[id].text);
  check(`${id} is approved with his quote`, L[id] && L[id].status === "approved" && L[id].source.includes("make it say pink slip everywhere") && L[id].source.includes("2026-11-29"), L[id] && L[id].source);
}
check("no evening line says \"the form\" for the pink slip any more", EVENING_LINES.every((l) => !/\b(get|to) the form\b|^The form!$/.test(l.text)), EVENING_LINES.filter((l) => /\bthe form\b/.test(l.text)).map((l) => l.text));

// ---------- D3 ----------
// A recording canvas: which calls come in what order (the tourists are drawn with rotate, the frame with its brown stroke).
const calls = [];
const ctx = new Proxy({}, {
  get: (t, k) => (k in t ? t[k] : (...a) => (calls.push(String(k)), k === "measureText" ? { width: 10 } : k === "createLinearGradient" || k === "createRadialGradient" ? { addColorStop() {} } : undefined)),
  set: (t, k, v) => ((t[k] = v), k === "strokeStyle" && v === "#8a6a4a" && calls.push("FRAME"), true),
});
BEDTIME_PANELS[BEDTIME_PICTURES.indexOf("peek")](ctx, 1, { text() {}, drawMopsOn() {}, drawSquatch() {}, get: () => 0 });
const lastTourist = calls.lastIndexOf("rotate"),
  frame = calls.indexOf("FRAME");
check("the door frame is drawn", frame >= 0, frame);
check("the tourists are drawn", lastTourist >= 0, lastTourist);
check("the door frame is drawn after the tourists: over their shoulders", frame > lastTourist, { frame, lastTourist });

if (fails.length) (console.error("Failed:", fails.join(", ")), process.exit(1));
console.log("audit-small-wins checks passed");
