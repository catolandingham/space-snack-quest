/**
 * Every word Chapter 3 may put on screen (outline version 2, approved by Brian 2026-12-13), and every line that left it.
 * Other suites import the lists. Run on its own, it checks the files:
 *   - each page's lines, in order, are the approved ones, and the story's SKIP lists (ch3-game.js LINES) say the same,
 *   - no removed line, chip or label is left in any file the chapter uses,
 *   - no Chapter 3 file draws or names a rover (the robots took its place), but for one approved line of Zip's,
 *   - the MISSING poster's words are Chapter 4's.
 *   node tests/ch3-lines.mjs
 */
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FAMILY } from "../src/modules/snack-name.js";

/** [who, line] in play order; ["panel", id] is a picture held up to the screen. */
export const SCENES = {
  found: [
    ["zip", "Whoa! A Squatch! ...Pretzel?"],
    ["sq", `Which way to the ${FAMILY.name} stand?`],
    ["panel", "brochure"],
    ["mops", "The address is under the coffee."],
    ["zip", `${FAMILY.name} stand? That's my Tuesday run. Three dozen.`],
    ["zip", "One drop first. Rover garage. Two dozen."],
    ["panel", "poster"],
    ["zip", "They hang one at every stop. Years now."],
    ["mops", "..."],
  ],
  depot: [["mops", "...Those are for my job."], ["sq", "...I did that."], ["sq", "Fur clogs them."]],
  song: [
    ["sq", "A whole family. Like ME. Singing out loud!"],
    ["mops", "Will you still sing our song there?"],
    ["sq", "Maybe. They'll have their own songs."],
    ["mops", "..."],
    ["mops", "Go on. Sing it. ...It's still our song. For now."],
    ["mops", "I'll... get some air."],
    ["mops", "Whoa. Low gravity."],
    ["mops", "I'm goating in space."],
    ["sq", "MOPS?!"],
  ],
  caught: [["sq", "I'll always come get you."], ["mops", "...I know, kiddo."]],
  board: [["zip", "Ship leaves at sunset."]],
};
/** The depot's catch line, said only when a robot sees him. */
export const CATCH_LINES = ["Loose rug! ROLL IT UP!"];
export const LINES_OK = [...Object.values(SCENES).flat().filter(([who]) => who !== "panel").map(([, t]) => t), ...CATCH_LINES];
export const SIGNS = [
  "ZIP'S PRETZELS", "Mars deliveries daily!", "PRETZELS", "EDGE", "Z",
  "MISSING", "HARRY", "our baby HARRY", "Lost in a", `${FAMILY.name} crate.`, "Please bring him home.", `\u2014 ${FAMILY.name}, Crater Row`,
  `${FAMILY.NAME}!`, "Big. Furry. Friendly.",
  "JANITOR BOTS", "SHIP TO:", "STORMTOP", "FUR TEST:", "FAILED",
];
export const CHIPS = ["Mops: read the poster on the stand", "Squatch: sing the song", "Squatch: get on board", "Squatch: sneak past the new robots"];
export const LABELS = ["READ \u00b7 poster", "SING \u00b7 song", "BOARD \u00b7 ship", "GRAB \u00b7 rope", "HIDE \u00b7 barrel", "HIDE \u00b7 crate", "GO \u00b7 door", "SHAKE \u00b7 fur"];
export const CHROME = ["NEXT", "SKIP", "Squatch", "Mops", "Zip", "!", "?", "\u266a", "\u2665"];
export const TALLY_WORDS = { never: "Never caught!" };

/** Said or shown in Chapter 3 before outline version 2, and gone. */
export const REMOVED = [
  "Folks here jump at a Squatch. Keep your head down.", "Phobos! Mars is RIGHT next door!", "Could you take us to the",
  "My star map's locked in the old temple.", "Door only opens for sunlight. Rovers guard the mirrors.", "I'll sing to the rovers.", "You sing, I turn.",
  "My map! You two are something.", "Sasquatches on Mars? Sure, they buy all my pretzels.",
  "Echo spot's over there.", "HANDS OFF THE MIRRORS, GOAT.", "Just... dusting.", "Back. Out.", "WALTZING?!", "One-two-three, one-two-three.", "SINGING WELCOME?!",
  "...Huh. Look at that.", "Rover's on the ramp.", "...Back to the ramp.", "That's pretzel packing!", "Rovers, load up!", "Rovers, cargo hold!",
  "HIDE \u00b7 echo spot", "TURN \u00b7 mirror", "EXIT \u00b7 temple", "STOP \u00b7 singing", "NO SINGING",
  "Squatch: hide in the echo spot", "Mops: turn the first mirror", "Mops: go out the temple door", "Squatch: get the rover off the ramp",
];
export const CHAPTER_FILES = [
  "pieces/ch3-pad.html", "pieces/ch3-depot.html", "pieces/roperescue.html",
  "src/modules/ch3-game.js", "src/modules/ch3-pad.js", "src/modules/ch3-depot.js", "src/modules/ch3-rooms.js", "src/modules/ch3-rope.js", "src/game/25-capture.js",
];

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { startGame, root, sleep } = await import("./game-page.mjs");
  const { LINES } = await import(new URL("../src/modules/ch3-game.js", import.meta.url).href);
  const read = (f) => readFileSync(join(root, f), "utf8");
  const g = await startGame({ port: 9341, name: "ch3-lines" });
  // the story's SKIP lists
  for (const [part, want] of Object.entries(SCENES)) {
    const have = (LINES[part] || []).map(([who, t]) => [who, t.replace("{family}", `${FAMILY.name}`)]);
    g.check(`the story's SKIP list for "${part}" is the approved lines, in order`, JSON.stringify(have) === JSON.stringify(want), have);
  }
  // each part of the pad page, read from the page itself
  for (const part of ["found", "song", "board"]) {
    const { ctx, page, errors } = await g.open("?ch=2", { width: 390, height: 844 });
    await page.evaluate((p) => window.SSQ.startPiece("ch3-pad", { part: p, won: true }), part);
    let order = null;
    for (let i = 0; i < 80 && !order; i++) { await sleep(100); order = await page.evaluate(() => { const f = document.getElementById("ssq-piece"), a = f && f.contentWindow.__tp; return a ? a.core.order : null; }); }
    g.check(`the page's part "${part}" says the approved lines, in order`, JSON.stringify(order) === JSON.stringify(SCENES[part]), order);
    g.check(`part "${part}" opens with no page errors`, errors.length === 0, errors);
    await ctx.close();
  }
  // the lost rope: the boarding page says the two catch lines first
  {
    const { ctx, page } = await g.open("?ch=2", { width: 390, height: 844 });
    await page.evaluate(() => window.SSQ.startPiece("ch3-pad", { part: "board", won: false }));
    let order = null;
    for (let i = 0; i < 80 && !order; i++) { await sleep(100); order = await page.evaluate(() => { const f = document.getElementById("ssq-piece"), a = f && f.contentWindow.__tp; return a ? a.core.order : null; }); }
    g.check("after a skipped rope rescue the boarding page says the catch lines first", JSON.stringify(order) === JSON.stringify([...SCENES.caught, ...SCENES.board]), order);
    await ctx.close();
  }
  const rope = read("pieces/roperescue.html");
  g.check("the rope rescue says the two catch lines", SCENES.caught.every(([, t]) => rope.includes(t)));
  const depot = read("pieces/ch3-depot.html");
  g.check("the depot page has the three depot lines and the catch line", [...SCENES.depot.map(([, t]) => t), ...CATCH_LINES].every((t) => depot.includes(t)));
  // removed words
  for (const f of CHAPTER_FILES) { const src = read(f), left = REMOVED.filter((t) => src.includes(t)); g.check(`no removed line is left in ${f}`, left.length === 0, left); }
  const built = read("index.html"), left = REMOVED.filter((t) => built.includes(t));
  g.check("no removed line is left in the built game", left.length === 0, left);
  const gone = ["pieces/ch3-found.html", "pieces/temple.html", "pieces/ramp.html", "pieces/zipriddles.html", "src/modules/ch3-riddles.js", "src/modules/ch3-temple.js", "src/modules/ch3-ramp.js"].filter((f) => existsSync(join(root, f)));
  g.check("the old find, riddles, temple and ramp pages and their modules are gone", gone.length === 0, gone);
  // the robots took the rover's place (the shared art's comments and Zip's approved "Rover garage" line are all that is left)
  const roverIn = (f) => read(f).split("\n").filter((l) => /drawRover\(|["'`][^"'`]*\brover/i.test(l.replaceAll("One drop first. Rover garage. Two dozen.", "")));
  for (const f of [...CHAPTER_FILES.filter((x) => !x.startsWith("src/game")), "pieces/ch3-art.js", "src/modules/ch3-art-shared.js"]) { const l = roverIn(f); g.check(`no rover is drawn or named in ${f}`, l.length === 0, l.map((x) => x.trim().slice(0, 120))); }
  // Chapter 4's poster, wherever its stand is on this branch: the words match
  const ch4 = read("pieces/ch4-stand.html");
  if (/our baby/.test(ch4)) g.check("Chapter 4's MISSING poster has the same words", ["our baby HARRY", "Lost in a", "Please bring him home."].every((t) => ch4.includes(t)));
  await g.finish("ch3-lines");
}
