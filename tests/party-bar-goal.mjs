/**
 * Fix 16 (round 9, Brian 2026-11-28: "I'm okay with yellow outlines during party."): after the dance and the group
 * photo, while the snack bar is still to do, the bar gets the yellow goal outline and the goal chip "Squatch: grab a
 * snack at the bar" (approved 2026-11-28). Not before both, not after the snacks, not in a close-up, an alarm or closing.
 *   node tests/party-bar-goal.mjs
 */
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const hall = await import(pathToFileURL(join(root, "src", "modules", "party-hall.js")).href);
const { PARTY_LINES } = await import(pathToFileURL(join(root, "src", "modules", "party-lines.js")).href);
const fails = [];
const check = (l, ok, d) => (console.log(`${ok ? "PASS" : "FAIL"} ${l}${ok || d === undefined ? "" : " " + JSON.stringify(d)}`), ok || fails.push(l));
const P = (o) => ({ scene: "P6", closing: false, alarm: null, snack: null, done: { dance: true, photo: true }, ...o });
check("after the dance and the photo, the bar is next", hall.barIsNext(P({})));
check("not before the dance", !hall.barIsNext(P({ done: { photo: true } })));
check("not before the photo", !hall.barIsNext(P({ done: { dance: true } })));
check("not once the snacks are done", !hall.barIsNext(P({ done: { dance: true, photo: true, snacks: true } })));
check("not in the snack close-up, an alarm, or closing time", !hall.barIsNext(P({ snack: {} })) && !hall.barIsNext(P({ alarm: {} })) && !hall.barIsNext(P({ closing: true })));
check("not outside P6", !hall.barIsNext(P({ scene: "P7" })));
const line = PARTY_LINES.find((l) => l.id === "chip-bar-snack");
check("the chip's words are there, approved (Brian 2026-11-28: \"Good with the goal line for party\")", line && line.text === "Squatch: grab a snack at the bar" && line.status === "approved", line);
const view = readFileSync(join(root, "src", "modules", "party-view.js"), "utf8"),
  free = readFileSync(join(root, "src", "modules", "party-free.js"), "utf8");
check("the view outlines the bar (HALL.bar) with the goal outline when it is next", /barIsNext\(p\) && highlightBox\(ctx, HALL\.bar/.test(view));
check("free play sets the chip while it is next and clears it after", /barNext && !E\(\)\.get\("ch1Chip"\) \? h\.chip\("chip-bar-snack"\)/.test(free));
const hallSrc = readFileSync(join(root, "src", "modules", "party-hall.js"), "utf8");
check("the dance ring is not drawn while the bar is next, so only the bar is yellow (every-goal-has-target found a yellow circle at the dance spot)", /danceRing: [^\n]*danceRingShown\(p/.test(view) && /export function danceRingShown[^]*?!barIsNext\(p\)/.test(hallSrc) && !hall.danceRingShown(P({}), true));
if (fails.length) (console.log("Failed: " + fails.join(", ")), process.exit(1));
console.log("party-bar-goal checks passed");
