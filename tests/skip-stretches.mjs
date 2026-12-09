/**
 * SKIP on every long stretch where the player only watches (Brian 2026-12-04, "A": a SKIP on every stretch over 8 s where
 * the player only watches; 2026-11-29 "B": it comes up 3 seconds in, the first viewing too; 2026-12-08: the word is "SKIP",
 * the same everywhere). src/modules/skip-stretches.js; the button is the sing-along's (skip.js).
 * - the list: every stretch over 8 s, the word "SKIP" approved, one label everywhere;
 * - the kid robot plays each part of Chapter 1 (tests/ch1-kid-play.mjs with KID_SKIP=1) and presses SKIP once on each
 *   stretch it meets: the button is up about 3 s in, reads "SKIP", and the press lands at the stretch's own end (the line,
 *   card or control that follows it, with the story's state there), and the part still plays through to its end.
 * Every listed stretch must be met by the robot. KID_PARTS=day2,escape plays only those parts.
 *   node tests/skip-stretches.mjs
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mod = (f) => import(pathToFileURL(join(root, "src", "modules", f)).href);
const { SKIP_STRETCHES, watchOnly } = await mod("skip-stretches.js");
const { MORNING_LINES } = await mod("morning-lines.js");
const { SKIP } = await mod("skip.js");
const { bayWords } = await mod("loading-bay-lines.js");
const { eveningWords } = await mod("evening-lines.js");
const { pickupWords } = await mod("pickup-lines.js");
let fails = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || detail === undefined ? "" : "  " + JSON.stringify(detail).slice(0, 600)}`);
  ok || fails++;
};

// ---------- the list ----------
const word = MORNING_LINES.find((l) => l.id === "button-skip");
check("the word is SKIP, approved by Brian 2026-12-08", !!word && word.text === "SKIP" && word.status === "approved" && /2026-12-08/.test(word.source), word);
check("every listed stretch is over 8 s of watching", SKIP_STRETCHES.every((s) => s.len > 8), SKIP_STRETCHES.filter((s) => s.len <= 8).map((s) => s.id));
check("the ids are unique", new Set(SKIP_STRETCHES.map((s) => s.id)).size === SKIP_STRETCHES.length);
check("the button comes up 3 s in (skip.js, the sing-along's rule)", SKIP.after === 3);
// watching only: no control and nothing waiting for a tap
const fake = (ctrl, cur) => ({ get: (k) => (k === "ctrl" ? ctrl : k === "cur" ? cur : null) });
check(
  "watching only means no control and no step waiting for NEXT",
  watchOnly(fake(false, null)) && watchOnly(fake(false, { k: "until" })) && watchOnly(fake(false, { k: "bub", auto: 2 })) && !watchOnly(fake(false, { k: "bub" })) && !watchOnly(fake(false, { k: "card" })) && !watchOnly(fake(false, { k: "cutaway" })) && !watchOnly(fake(true, null)),
);

// ---------- where each press must land ----------
// end: the state just after the press (ch1-kid-play.mjs KID_SKIP record). Each test names the stretch's own end.
const said = (r, text) => r.end.cur === "bub" && r.end.text === text;
const card = (r) => r.end.cur === "card";
const END = {
  "mops-leaves": (r) => r.end.morning !== "butt" && r.end.morning !== "leave",
  "band-plays": (r) => r.end.cur === "bub" || r.end.ctrl,
  "first-wring": (r) => r.end.cur === "bub" || r.end.ctrl,
  "bucket-home": (r) => said(r, "Squatch."),
  "gift-sleep": (r) => card(r) && r.end.gift === "done",
  "workers-come-in": (r) => said(r, bayWords("isfred-names")),
  "workers-board": (r) => said(r, bayWords("lou-made-of-hair")),
  "ship-leaves": (r) => card(r) && r.end.bay && r.end.bay.ship === 0 && r.end.bay.papers === "office",
  "family-to-window": (r) => said(r, eveningWords("kid-red")) && r.end.ev === "window",
  "family-leaves": (r) => card(r),
  "lights-out": (r) => said(r, eveningWords("sq-floors")) && r.end.ev === "idea",
  "robot-docks": (r) => card(r) && r.end.es && r.end.es.step === "inside" && r.end.room === "duct",
  "robot-checks": (r) => r.end.ctrl && r.end.pk && r.end.pk.step === "spill",
  "crate-sent": (r) => r.end.cur === "bub",
  "beard-off": (r) => said(r, pickupWords("mops-take-beard")) && r.end.pk && r.end.pk.snipped,
};
check("every stretch has its end named here", SKIP_STRETCHES.every((s) => END[s.id]), SKIP_STRETCHES.filter((s) => !END[s.id]).map((s) => s.id));

// ---------- the kid robot, pressing SKIP ----------
const PARTS = (process.env.KID_PARTS || "day1,day2,escape,pickup").split(",");
const OUT = join(process.env.SSQ_SHOTS || tmpdir(), "skip-stretches");
const met = new Map();
for (const part of PARTS) {
  const out = join(OUT, part);
  mkdirSync(out, { recursive: true });
  console.log(`\n--- the kid robot, part ${part}, pressing SKIP ---`);
  const r = spawnSync(process.execPath, [join(root, "tests", "ch1-kid-play.mjs")], { stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, KID_PART: part, KID_SKIP: "1", KID_OUT: out }, maxBuffer: 1 << 28 });
  const tail = String(r.stdout || "").trim().split("\n").slice(-3).join("\n  ");
  check(`part ${part}: the kid still plays it through with SKIP pressed`, r.status === 0, tail);
  const file = join(out, "skips.json");
  const recs = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
  check(`part ${part}: no error in the press`, !recs.some((q) => q.id === "error"), recs.filter((q) => q.id === "error"));
  for (const q of recs) q.id !== "error" && !met.has(q.id) && met.set(q.id, { ...q, part });
}
for (const s of SKIP_STRETCHES) {
  const q = met.get(s.id);
  if (!q) {
    PARTS.length === 4 ? check(`${s.id}: the robot met it`, false) : console.log(`skip   ${s.id}: not in the parts played`);
    continue;
  }
  check(`${s.id} (${s.what}, ${s.len} s): SKIP is up about 3 s in and reads "SKIP"`, q.label === "SKIP" && q.text === "SKIP" && q.shownBtn && q.el >= 3 && q.el < 3.6, q);
  check(`${s.id}: the press lands at the stretch's end`, END[s.id](q) && !q.after, q.end);
}
// the sing-along keeps its own words
const song = met.get("singalong");
song && check("the sing-along's button still reads SKIP · song", song.label === "SKIP · song", song);
console.log(fails ? `\nskip-stretches: ${fails} failed` : "\nskip-stretches: ALL PASS");
process.exit(fails ? 1 : 0);
