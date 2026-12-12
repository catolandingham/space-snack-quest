// Round 9 fixes 22 and 27 (Brian 2026-11-28): the tape close-up shows Mops's hoof, not Squatch's paw; the tourists peeking
// in at the doorway in the bedtime flashback draw over the door frame, not under it. Node only: draws on a recording canvas.
import { join } from "node:path";
import { root } from "./game-page.mjs";
const { drawTapeIn } = await import(join(root, "src", "modules", "tv-tape-art.js"));
const { PEEK } = await import(join(root, "src", "modules", "bedtime-story-art.js"));
let fails = 0;
const check = (name, ok, d) => (console.log((ok ? "ok   " : "FAIL ") + name, ok ? "" : JSON.stringify(d)), ok || fails++);
const rec = () => {
  const fills = [], ops = [];
  const c = new Proxy({ fillStyle: "", strokeStyle: "", lineWidth: 1 }, { get: (t, k) => (k in t ? t[k] : (...a) => (k === "fill" ? fills.push(String(t.fillStyle)) : ops.push(k), undefined)), set: (t, k, v) => ((t[k] = v), true) });
  return { c, fills, ops };
};
const r = rec();
drawTapeIn(r.c, 1.5);
check("tape close-up: no Squatch fur colour drawn", !r.fills.some((f) => ["#8b5a3c", "#6b4428", "#f4c39a"].includes(f)), r.fills);
check("tape close-up: Mops's grey hoof is drawn", r.fills.includes("#4a505c"), r.fills);
// Fix 22, turned round by Brian's D3 (2026-11-28, "the door frame is over their shoulder"; docs/DECISIONS.md, tests/audit-small-wins.mjs): the frame
// is stroked after the tourists are drawn (the function's own order), so it sits over their shoulders.
import { readFileSync } from "node:fs";
const src = readFileSync(join(root, "src", "modules", "bedtime-story-art.js"), "utf8");
const fn = src.slice(src.indexOf("function peekers("), src.indexOf("function peekScene("));
check("door frame drawn after the tourists, over their shoulders", fn.indexOf("guestArt.drawId(") > 0 && fn.indexOf("guestArt.drawId(") < fn.lastIndexOf("ctx.stroke()"), PEEK.door);
process.exit(fails ? 1 : 0);
