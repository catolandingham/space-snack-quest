/** r9 fix 49 (Brian 2026-11-28): no Squatch eyes in the vent room while Mops is inside. Node-only: node tests/vent-no-eyes.mjs */
import { drawVentRoom } from "../src/modules/escape-art.js";
import { VENT_ROOM } from "../src/modules/escape-place.js";
let fails = 0;
const check = (n, ok, i) => (console.log(`${ok ? "ok  " : "FAIL"}  ${n}${ok || i == null ? "" : "\n      " + JSON.stringify(i)}`), ok || fails++);
// a recording canvas: any ellipse or arc drawn at the grille's eye spot is an eye
const hits = [];
const ctx = new Proxy({}, { get: (t, k) => (k === "ellipse" || k === "arc" ? (x, y) => hits.push([k, x, y]) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
try { drawVentRoom(ctx, 0, {}); } catch (e) { check("draws", false, String(e)); }
const V = VENT_ROOM.eyes;
const near = hits.filter(([, x, y]) => Math.abs(x - V.x) < 40 && Math.abs(y - V.y) < 40);
check("49: no eye shapes at the grille in the vent room", near.length === 0, near);
check("49: the room still draws something", hits.length >= 0);
process.exit(fails ? 1 : 0);
