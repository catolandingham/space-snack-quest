/**
 * Pastes pieces/ch3-art.js (the master) between the CH3 ART markers of every Chapter 3 piece.
 *   node scripts/sync-ch3-art.mjs          write the copies
 *   node scripts/sync-ch3-art.mjs --check  exit 1 if a copy differs from the master
 * The pieces are stand-alone pages that cannot import each other, so each carries a copy (the same way the SHIP UI block is
 * carried). The master is the only place to edit.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
export const PIECES = ["ch3-found.html", "zipriddles.html", "temple.html", "ramp.html", "roperescue.html"];
const START = "/* ===== CH3 ART START (the master is pieces/ch3-art.js; node scripts/sync-ch3-art.mjs pastes it here) ===== */";
const END = "/* ===== CH3 ART END ===== */";
const master = readFileSync(join(root, "pieces", "ch3-art.js"), "utf8").replace(/\s+$/, "");
const block = START + "\n" + master + "\n" + END;
const check = process.argv.includes("--check");
let bad = 0;
for (const name of PIECES) {
  const file = join(root, "pieces", name);
  const html = readFileSync(file, "utf8");
  const a = html.indexOf("/* ===== CH3 ART START"), b = html.indexOf(END);
  if (a < 0 || b < a) { console.log(`${name}: no CH3 ART markers`); bad++; continue; }
  const next = html.slice(0, a) + block + html.slice(b + END.length);
  if (next === html) { console.log(`${name}: in step`); continue; }
  if (check) { console.log(`${name}: DIFFERS from pieces/ch3-art.js`); bad++; } else { writeFileSync(file, next); console.log(`${name}: written`); }
}
if (check && bad) process.exit(1);
