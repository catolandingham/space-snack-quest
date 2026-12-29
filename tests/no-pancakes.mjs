/**
 * No pancakes anywhere in the game (Brian, 2026-11-27, question 120; again 2026-12-13: "just get rid of pancakes entirely").
 * Fails if the word pancake (any case) or the old menu sign "Stack · 3" shows up in any file under pieces/, ship/ or src/,
 * except ids ("mops-pancake-go") and the comments that record decision 120. Also fails if the old stack-of-discs drawing
 * (four gold discs, butter, syrup) is back in a piece.
 *   node tests/no-pancakes.mjs
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let failed = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) { failed++; console.log(JSON.stringify(detail, null, 1)); }
};
const walk = (dir) => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = ["pieces", "ship", "src"].flatMap((d) => walk(join(root, d))).filter((f) => /\.(html|js|mjs|json|css)$/.test(f));

// the drawing check covers Chapter 4's files only: Chapters 1 and 2 keep their own drawings (Brian, 2026-12-13)
const CH4 = /^(pieces\/(ch4-[^/]*|reunion|theend)\.html|src\/modules\/ch4-[^/]*\.js)$/;
const hits = [], oldSign = [], oldArt = [];
for (const f of files) {
  readFileSync(f, "utf8").split("\n").forEach((line, i) => {
    const where = `${relative(root, f)}:${i + 1}`;
    if (/pancake/i.test(line) && !/question 120/.test(line.replace(/["'`][\w-]*pancake[\w-]*["'`]/gi, ""))) {
      const rest = line.replace(/["'`][\w-]*pancake[\w-]*["'`]/gi, ""); // an id such as "mops-pancake-go" is allowed
      if (/pancake/i.test(rest)) hits.push(where + ": " + line.trim().slice(0, 120));
    }
    if (/Stack\s*(·|\\u00b7|\\xb7)\s*3/i.test(line)) oldSign.push(where);
    if (CH4.test(relative(root, f)) && /e8a548/i.test(line) && /\* 7,\s*22,\s*6/.test(line)) oldArt.push(where);
  });
}
check("the word pancake does not appear under pieces/, ship/ or src/ (ids and the decision-120 comments excepted)", hits.length === 0, hits);
check('the old menu sign "Stack · 3" is gone from pieces/, ship/ and src/', oldSign.length === 0, oldSign);
check("the four-gold-discs stack drawing is gone from Chapter 4's files", oldArt.length === 0, oldArt);
// the ids stay (leave ids alone)
check("(the internal id mops-pancake-go is still there: ids are left alone)", /mops-pancake-go/.test(readFileSync(join(root, "src/modules/escape-lines.js"), "utf8")));
process.exit(failed ? 1 : 0);
