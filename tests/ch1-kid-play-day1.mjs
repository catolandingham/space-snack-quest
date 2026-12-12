/**
 * Chapter 1 robot, day 1: from the start until Day 2's morning.
 * The play and the checks are in ch1-kid-play.mjs. This file is one piece of that run,
 * so the check stops well under 20 minutes (about 5 minutes on the pull request 224 run).
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const run = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "ch1-kid-play.mjs")], {
  stdio: "inherit",
  env: { ...process.env, KID_PART: "day1" },
});
process.exit(run.status === 0 ? 0 : 1);
