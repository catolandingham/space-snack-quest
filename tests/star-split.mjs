/**
 * The star split (Brian, 2026-12-01: "Yeah, I'm good with the 42-star split you suggested."; Ranger Pip, the ninth secret, Brian
 * 2026-12-08, pays 2 like the others, so 44 in all, a question for Brian). One data table
 * (src/modules/star-split.js) holds it; this checks the table, the board built from it, and that each place that pays
 * a star pays the table's number.
 *   Party 10 (snacks 2, dancing 3, group photo 2, cleaning up the whole party 3), Sneaking 10 (5 walks at 1, never
 *   caught 5), Mop-Off 5, Secrets 18 (9 at 2), Other 1 (singing on time) = 44.
 *   SSQ_PORT_OFFSET=6000 node tests/star-split.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "./game-page.mjs";
import { STAR_SPLIT, ROW_MAX, CHAPTER_MAX, wholeStars } from "../src/modules/star-split.js";
import { migrateLedger, boardRows, SKILL_ROWS, SECRET_STARS, SNEAK_WALKS, SNEAK_EACH, MOPOFF_MAX, NEVER_CAUGHT_STARS, NEVER_CAUGHT_WORDS, OTHER_MAX } from "../src/modules/scoreboard.js";
import { EGG_ORDER, EGG_TOTAL } from "../src/modules/egg-lines.js";
import { SING } from "../src/modules/morning-dance.js";
import { CLEAN } from "../src/modules/party-cleanup.js";
import { PHOTO_BONUS } from "../src/modules/party-photo.js";
import { snackStarsFor, SNACK_STARS } from "../src/modules/party-snacks.js";
import { SNACK_COUNT } from "../src/modules/party-snacks-stack.js";
import { DANCE_CAP, dancePays } from "../src/modules/party-dance.js";

let fails = 0;
const check = (name, ok, info) => (console.log(`${ok ? "ok  " : "FAIL"}  ${name}${ok || info == null ? "" : "\n      " + JSON.stringify(info)}`), ok || fails++);

check("Party max is 10 (snacks 2, dancing 3, photo 2, cleaning up 3)", ROW_MAX.party === 10 && STAR_SPLIT.party.snacks === 2 && STAR_SPLIT.party.dance === 3 && STAR_SPLIT.party.photo === 2 && STAR_SPLIT.party.clean === 3, ROW_MAX);
check("Sneaking max is 10 (5 walks at 1, never caught 5)", ROW_MAX.sneaking === 10 && SNEAK_WALKS.length === 5 && SNEAK_EACH === 1 && NEVER_CAUGHT_STARS === 5, ROW_MAX);
check("Mop-Off max is 5 (1 for each fifth of a perfect mop)", ROW_MAX.mopoff === 5 && MOPOFF_MAX === 5, ROW_MAX);
check("Secrets max is 18 (the 9 real secrets at 2 each, Ranger Pip the ninth)", ROW_MAX.secrets === 18 && EGG_TOTAL === 9 && EGG_ORDER.length === 9 && STAR_SPLIT.secrets.count === EGG_TOTAL && SECRET_STARS === 2, { EGG_TOTAL });
check("Other max is 1 and singing on time pays 1", ROW_MAX.other === 1 && OTHER_MAX === 1 && SING.stars === 1, { OTHER_MAX, sing: SING.stars });
check("the chapter total is 44 (the approved 42, plus Ranger Pip's 2)", CHAPTER_MAX === 44, CHAPTER_MAX);

// each paying place reads the table
check("Spotless! (cleaning up the whole party) pays 3", CLEAN.bonus === 3, CLEAN.bonus);
check("the group photo pays 2", PHOTO_BONUS === 2, PHOTO_BONUS);
check("snacks pay 2 in all: none early, 1 at half the bar, 2 at the tenth, never more", SNACK_STARS === 2 && snackStarsFor(1) === 0 && snackStarsFor(SNACK_COUNT / 2) === 1 && snackStarsFor(SNACK_COUNT) === 2 && snackStarsFor(SNACK_COUNT + 5) === 2, [SNACK_COUNT]);
const pay = {};
let paid = 0;
for (let song = 0; song < 6; song++) for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 40; i++) dancePays(pay, song, i < 39 ? "hit" : "perfect", lv);
paid = pay.paid || 0;
check("the dance's points stop at its cap and that cap pays exactly 3 stars", paid === DANCE_CAP && wholeStars(paid, DANCE_CAP, STAR_SPLIT.party.dance) === 3 && wholeStars(DANCE_CAP / 3 - 1, DANCE_CAP, 3) === 0, { paid, DANCE_CAP });
const ng = readFileSync(join(root, "src", "game", "14-ch1-day2.js"), "utf8");
check("never caught pays the table's 5 where the chapter ends", ng.includes('n.found.add("ghost1"), (n.stars += ' + NEVER_CAUGHT_STARS + "))") && NEVER_CAUGHT_WORDS.todo.endsWith("+" + NEVER_CAUGHT_STARS), NEVER_CAUGHT_WORDS.todo);

// the board, full and empty
const full = { led: { snacks: 2, dance: 3, photo: 2, clean: 3, mopoff: 5, sneak: 5, sing: 1 }, caught: 0, honor: "", found: { count: 9, ids: [...EGG_ORDER], all: true } };
const b = boardRows(full);
const grp = (id) => b.groups.find((x) => x.id === id);
check("a perfect chapter reads 44 of 44, each row at its max", b.score === 44 && b.max === 44 && grp("party").max === 10 && grp("sneaking").max === 10 && grp("mopoff").max === 5 && grp("secrets").max === 18 && grp("other").max === 1 && /of 44$/.test(b.scoreLine), b.scoreLine);
check("a perfect chapter fills every row", grp("party").got === 10 && grp("sneaking").got === 10 && grp("mopoff").got === 5 && grp("secrets").got === 18 && grp("other").got === 1, b.groups.map((x) => [x.id, x.got, x.max]));
const e = boardRows({ led: {}, caught: 1, honor: "", found: { count: 0, ids: [], all: false } });
check("an empty chapter that was caught reads 0 of 44", e.score === 0 && e.max === 44, e.scoreLine);
check("no part of a row can pay past its max", boardRows({ ...full, led: { snacks: 99, dance: 99, photo: 99, clean: 99, mopoff: 99, sneak: 99, sing: 99 } }).score === 44);
check("the skill rows add to Party 10, Sneaking 5 walks, Mop-Off 5", SKILL_ROWS.reduce((a, r) => a + r.max, 0) === 10 + 5 + 5, SKILL_ROWS.map((r) => [r.id, r.max]));

const mig = migrateLedger({ snacks: 60, dance: 250, mopoff: 72, sneak: 100, photo: 25, clean: 20, sing: 10 }, { nighthall: true });
check("an old save's ledger is scaled to the new split (snacks 60 is 2, dance 250 is 3, Mop-Off 72 is 3, sneak is the walks done, photo 2, clean 3, sing 1)", mig.snacks === 2 && mig.dance === 3 && mig.mopoff === 3 && mig.sneak === 1 && mig.photo === 2 && mig.clean === 3 && mig.sing === 1, mig);
check("a half-done old row stays half done: dance 125 of 250 is 1 of 3", migrateLedger({ dance: 125 }, {}).dance === 1);

console.log(fails ? `\n${fails} FAILED` : "\nall passed");
process.exit(fails ? 1 : 0);
