/**
 * The goodbye sayings (Brian, 2026-11-30): each time Mops leaves for work, at the door, Mops says the first half and
 * Squatch answers with the second, a different pair each time. The pairs live in one small table
 * (src/modules/goodbyes.js); the three places that play them read it. This suite checks the table, and that no other
 * module types the words. What each day's goodbye shows, in order, is checked where each day is played:
 *   Day 1   tests/morning-order.mjs (after "Stay in here.", the sung and the TALK · Mops routes)
 *   Day 2   tests/home-morning.mjs (at the door, the joke first, Squatch answers asleep)
 *   pickup  tests/pickup.mjs (after "In you go.", before "Not a sound.")
 *   node tests/goodbyes.mjs
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { root } from "./game-page.mjs";

const { GOODBYES, GOODBYE_JOKE, goodbyeFor, goodbyeBubbles } = await import(join(root, "src", "modules", "goodbyes.js"));
let fails = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) (fails++, detail !== undefined && console.log("  ", JSON.stringify(detail)));
};

const WORDS = [
  ["day1", "Stay hidden...", "...stay well."],
  ["day2", "Be a good sir...", "...hide your fur!"],
  ["pickup", "Out of sight...", "...till you're home tonight."],
];
check("the table has exactly Brian's three pairs, in order (Day 1, Day 2, pickup day), word for word", JSON.stringify(GOODBYES.map((g) => [g.day, g.mops, g.sq])) === JSON.stringify(WORDS), GOODBYES);
check("each day's goodbye is Mops's half, then Squatch's (Day 1 and pickup day: just the pair)", ["day1", "pickup"].every((d) => JSON.stringify(goodbyeBubbles(d)) === JSON.stringify([["mops", goodbyeFor(d).mops], ["sq", goodbyeFor(d).sq]])));
check("Day 2 starts with the catch/Squatch joke, both halves Mops's, then the pair", JSON.stringify(goodbyeBubbles("day2")) === JSON.stringify([["mops", "Be smart, Squatch, don't let him catch."], ["mops", "Wait, hey, that doesn't rhyme."], ["mops", "Be a good sir..."], ["sq", "...hide your fur!"]]) && GOODBYE_JOKE.day === "day2");
check("an unknown day throws instead of showing empty words", (() => { try { goodbyeFor("day9"); return false; } catch { return true; } })());

const mods = readdirSync(join(root, "src", "modules")).filter((f) => f.endsWith(".js") && f !== "goodbyes.js");
const typed = mods.filter((f) => {
  const src = readFileSync(join(root, "src", "modules", f), "utf8");
  return ["Stay hidden...", "Be a good sir", "Out of sight...", "doesn't rhyme"].some((w) => src.includes(w));
});
check("the words are typed only in goodbyes.js", typed.length === 0, typed);
const users = ["morning.js", "home-morning.js", "pickup.js"].filter((f) => /goodbyeBubbles\("(day1|day2|pickup)"\)/.test(readFileSync(join(root, "src", "modules", f), "utf8")));
check("the morning, the home morning and pickup day each play their day's goodbye from the table", users.length === 3, users);
const game = readdirSync(join(root, "src", "game")).map((f) => readFileSync(join(root, "src", "game", f), "utf8")).join("\n");
check("nothing in src/game says them", !/Stay hidden\.\.\.|hide your fur|Out of sight\.\.\./.test(game));

console.log(fails ? `goodbyes: ${fails} FAILED` : "goodbyes checks passed");
process.exit(fails ? 1 : 0);
