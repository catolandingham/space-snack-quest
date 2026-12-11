/**
 * Chapter 1 robot, day 2: from Day 2's morning until the escape.
 * The play and the checks are in ch1-kid-play.mjs. About 7 minutes on the pull request 224 run.
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const run = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "ch1-kid-play.mjs")], {
  stdio: "inherit",
  env: { ...process.env, KID_PART: "day2" },
});
process.exit(run.status === 0 ? 0 : 1);
