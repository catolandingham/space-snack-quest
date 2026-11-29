/**
 * Round 9, fixes 42 and 45 (Brian 2026-11-28), node only:
 *  - 42: after "There are no other Sasquatches." Squatch asks "What about the Guardians?" and Mops answers "...The
 *    Guardians are different."; the fight ends on "Go to bed." and Mops's mutter replaces "Bed. The floors don't mop themselves."
 *  - 45: the put-back ending drops its three narration cards, and the room behind its picture is not drawn at all.
 *   node tests/evening-guardians-ending.mjs
 */
import { readFileSync } from "node:fs";
import { EVENING_LINES, eveningWords } from "../src/modules/evening-lines.js";
import { drawCutInBack } from "../src/modules/evening-art.js";

let bad = 0;
const check = (name, ok) => (ok ? console.log("ok   " + name) : (bad++, console.log("FAIL " + name)));
const line = (id) => EVENING_LINES.find((l) => l.id === id);
const src = readFileSync(new URL("../src/modules/evening.js", import.meta.url), "utf8");
const at = (id) => src.indexOf(`eveningWords("${id}")`);

check("the Guardians exchange is approved and in order after 'no other Sasquatches'", line("sq-guardians")?.status === "approved" && line("mops-guardians-different")?.text === "...The Guardians are different." && at("mops-no-others") < at("sq-guardians") && at("sq-guardians") < at("mops-guardians-different") && at("mops-guardians-different") < at("mops-one-kind"));
check("'Bed. The floors...' is removed; 'Go to bed.' then the mutter replace it", line("mops-bed")?.status === "removed" && at("mops-bed") < 0 && at("mops-go-to-bed") > 0 && at("mops-go-to-bed") < at("mops-floors-mutter") && eveningWords("mops-floors-mutter") === "These floors won't mop themselves.");
check("the three narration cards are removed, 'THE END?' stays", ["card-put-back", "card-kept", "card-happily"].every((i) => line(i).status === "removed") && line("card-end").status === "pending" && at("card-put-back") < 0);

let drawn = 0;
globalThis.document = { querySelectorAll: () => [{ style: {}, width: 100, height: 100 }] };
const ctx = new Proxy({}, { get: (_, k) => (k === "drawImage" ? () => drawn++ : /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
drawCutInBack(ctx, 375, 812, true);
check("a solid back never draws the room behind it", drawn === 0);
drawCutInBack(ctx, 375, 812);
check("the usual close-up back still shows the blurred room", drawn === 1);
process.exit(bad ? 1 : 0);
