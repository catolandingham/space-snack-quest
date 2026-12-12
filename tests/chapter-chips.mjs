/**
 * The goal chip names who acts and what to do in Chapters 1, 3 and 4 (task T18).
 *   node tests/chapter-chips.mjs
 *
 * Every chip in CH1_CHIPS, CH3_CHIPS and CH4_CHIPS starts with "Squatch: " or "Mops: " and is word for
 * word the row with its key in docs/PHASE-2-LINES-FOR-BRIAN.md, and every row has a chip. Then, in every
 * Chapter 1, 3 and 4 state from tests/chapter-states.mjs, the chip the game sets is the table's line for
 * the state's key, and a few states show the line they should (the right step for who is playing).
 * Last, moving from a scene with a chip to one without leaves no chip on screen.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, readLines, root } from "./game-page.mjs";
import { STATES, setState } from "./chapter-states.mjs";

const ROWS = readLines({ where: true });
const chipRows = {};
for (const [row, r] of Object.entries(ROWS)) {
  const m = r.where.match(/^Chapter ([134]), `([^`]+)`/);
  if (row.startsWith("18.") && m) chipRows[`${m[1]}:${m[2]}`] = { row, words: r.words };
}

const g = await startGame({ port: 8793, name: "chapter-chips" });
const { ctx, page, errors } = await g.open("?ch=2");
const tables = await page.evaluate(() => ({ 1: window.__ss.CH1_CHIPS, 3: window.__ss.CH3_CHIPS, 4: window.__ss.CH4_CHIPS }));
for (const ch of [1, 3, 4])
  for (const [key, words] of Object.entries(tables[ch])) {
    const r = chipRows[`${ch}:${key}`];
    g.check(`chapter ${ch} chip ${key} names who acts`, /^(Squatch|Mops): \S/.test(words), words);
    g.check(`chapter ${ch} chip ${key} is line ${r ? r.row : "?"} word for word`, !!r && r.words === words, { words, row: r });
  }
// (2026-12-12) Chapter 4's dock chips (m1, m1:*) live in its piece, pieces/searchlight.html, not in CH4_CHIPS.
const dockSrc = readFileSync(join(root, "pieces", "searchlight.html"), "utf8");
const standSrc = readFileSync(join(root, "pieces", "ch4-stand.html"), "utf8");
const vanHouseSrc = ["ch4-slip.html", "ch4-house.html"].map((f) => readFileSync(join(root, "pieces", f), "utf8")).join("");
const reunionSrc = readFileSync(join(root, "pieces", "reunion.html"), "utf8");
// (2026-12-11) Chapter 3's temple chips (p3, p3:*, p3x) live in its piece, pieces/temple.html, not in CH3_CHIPS; the ramp's
// (p4a, p4a:*) in pieces/ramp.html.
const templeSrc = readFileSync(join(root, "pieces", "temple.html"), "utf8");
const rampSrc = readFileSync(join(root, "pieces", "ramp.html"), "utf8");
for (const [k, r] of Object.entries(chipRows)) {
  const [ch, key] = k.split(":", 2);
  const rest = k.slice(ch.length + 1);
  if (ch === "3" && rest === "p1") {
    // (2026-12-12) the pad's first phase, hide in a barrel, is out of the engine: no story path reached it (tests/ch3-playthrough.mjs).
    g.check(`line ${r.row} (chapter 3, p1) is gone with the pad's old hide: no chip in the game`, tables[3].p1 === undefined, tables[3].p1);
    continue;
  }
  if (ch === "3" && /^p4a(:|$)/.test(rest)) {
    g.check(`line ${r.row} (chapter 3, ${rest}) is a chip in the ramp piece, word for word`, rampSrc.includes(JSON.stringify(r.words)), r);
    continue;
  }
  if (ch === "3" && /^p3(:|x|$)/.test(rest)) {
    // "let Mops turn the mirrors" was the switch hint; the piece has no switch (Mops turns the mirror you tap), so it is not offered.
    if (rest === "p3:sing") { g.check(`line ${r.row} (chapter 3, ${rest}) is not needed in the temple piece (no switch there)`, !templeSrc.includes(r.words)); continue; }
    g.check(`line ${r.row} (chapter 3, ${rest}) is a chip in the temple piece, word for word`, templeSrc.includes(JSON.stringify(r.words)), r);
    continue;
  }
  if (ch === "4" && /^m1(:|$)/.test(rest)) {
    g.check(`line ${r.row} (chapter 4, ${rest}) is a chip in the dock piece, word for word`, dockSrc.includes(JSON.stringify(r.words)), r);
    continue;
  }
  // (2026-12-12) Chapter 4's stand chips (m2, m2:knock, m2h) live in its piece, pieces/ch4-stand.html.
  if (ch === "4" && /^m2(:|h|$)/.test(rest)) {
    g.check(`line ${r.row} (chapter 4, ${rest}) is a chip in the stand piece, word for word`, standSrc.includes(JSON.stringify(r.words)), r);
    continue;
  }
  // (2026-12-12) Chapter 4's van and house chips (m3, m3:seat, m4a, m4b, m4v) live in their pieces,
  // pieces/ch4-slip.html and pieces/ch4-house.html.
  if (ch === "4" && /^m(3|4a|4b|4v)(:|$)/.test(rest)) {
    // (2026-12-12) the three old chips that said van or searchlight are off screen: the van is Zip's ship now and the light is a
    // ship's headlights, and a chip with new words is PROPOSED (not on screen until Brian says yes). Those goals show no chip.
    if (["Mops: mop the van floor", "Squatch: hide from the searchlight", "Squatch: go out to the van"].includes(r.words)) {
      g.check(`line ${r.row} (chapter 4, ${rest}) is off screen: its goal shows no chip, and its old words are not in the van or house piece`, !vanHouseSrc.includes(JSON.stringify(r.words)), r);
      continue;
    }
    g.check(`line ${r.row} (chapter 4, ${rest}) is a chip in the van or house piece, word for word`, vanHouseSrc.includes(JSON.stringify(r.words)), r);
    continue;
  }
  // (2026-12-12) Chapter 4's port chips (m5, m5d) live in its piece, pieces/reunion.html.
  if (ch === "4" && /^m5d?(:|$)/.test(rest)) {
    g.check(`line ${r.row} (chapter 4, ${rest}) is a chip in the reunion piece, word for word`, reunionSrc.includes(JSON.stringify(r.words)), r);
    continue;
  }
  g.check(`line ${r.row} (chapter ${ch}, ${rest}) is a chip in the game`, tables[ch][rest] === r.words, { row: r, game: tables[ch][rest] });
}

// What a few states must show.
const WANT = {
  "S1 lunch on the shelf": "S1",
  "S9 Mops": "S9:mops",
  "S9 singing": "S9:sing",
  "S11 keypad (Mops)": "S11:mops",
  "S11 door open": "S11:costume",
  "S12 hangar, all snacks": "S12:ship",
  "pad p2 (Mops)": "p2",
  // (2026-12-12) the old port, stand, van and house states and the temple and ramp states are in pieces now; their chips are checked above in the pieces.
};
for (const [chapter, label, setup] of STATES) {
  if (chapter === 2) continue;
  const got = await page.evaluate(
    (setStateSrc, setup) => {
      (0, eval)("(" + setStateSrc + ")")(setup);
      const ss = window.__ss;
      return { key: ss.chipKeyNow(), chip: ss.chipNow() };
    },
    setState.toString(),
    setup,
  );
  const table = tables[chapter];
  const want = table[got.key];
  g.check(`chapter ${chapter} ${label}: the chip is the table's line for ${got.key || "(no key)"}`, want === undefined ? true : got.chip === want, got);
  if (WANT[label]) g.check(`chapter ${chapter} ${label}: shows ${WANT[label]}`, got.key === WANT[label] && got.chip === table[WANT[label]], got);
}
// An earlier scene's chip never stays on screen: S1 has a chip, S3 (a cutscene) has none.
{
  const got = await page.evaluate(
    (setStateSrc, setup) => {
      (0, eval)("(" + setStateSrc + ")")(setup);
      const ss = window.__ss, n = ss.op;
      // Past the first 3.5 seconds of the star counter, when the chip waits its turn.
      n.T = 1e6;
      ss.chipNow();
      ss.drawFrame();
      const before = ss.chipDrawn();
      n.scene = "S3";
      ss.chipNow();
      ss.drawFrame();
      return { before, after: ss.chipDrawn(), chip: n.chip };
    },
    setState.toString(),
    STATES.find((s) => s[1] === "S1 lunch on the shelf")[2],
  );
  g.check("S1 shows its chip", got.before === tables[1].S1, got);
  g.check("after moving on to S3, which has no chip, no chip is drawn", got.after === "" && got.chip === "", got);
}
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("chapter-chips");
