/**
 * Which pages of tests/short-screen-fit/ each of its two suites opens (a helper, not a suite). The shelf games are listed; the story suite
 * takes every other page, so a new page is always in one of them. A listed game with no recipe left stops the run.
 */
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const ALL = readdirSync(join(here, "short-screen-fit")).filter((n) => n.endsWith(".mjs")).map((n) => n.replace(/\.mjs$/, "")).sort();
export const SHELF = ["backgammon", "checkers", "codebreaker", "connect4", "crazyeights", "dots", "hidesnacks", "mancala", "morris", "reversi", "riddles", "tictactoe", "yacht"];
export const STORY = ALL.filter((n) => !SHELF.includes(n));

export function runPages(names) {
  const lost = SHELF.filter((n) => !ALL.includes(n));
  if (lost.length || !names.length) {
    console.log(`FAIL a listed page has no recipe in tests/short-screen-fit/: ${lost.join(", ")}`);
    process.exit(1);
  }
  const run = spawnSync(process.execPath, [join(here, "short-screen-fit.mjs"), ...names], { stdio: "inherit" });
  process.exit(run.status === 0 ? 0 : 1);
}
