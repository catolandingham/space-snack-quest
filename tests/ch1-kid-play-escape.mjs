/**
 * Chapter 1 robot, the escape night: from the escape until pickup day.
 * The play and the checks are in ch1-kid-play.mjs. About 4 minutes on the pull request 224 run.
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const run = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "ch1-kid-play.mjs")], {
  stdio: "inherit",
  env: { ...process.env, KID_PART: "escape" },
});
process.exit(run.status === 0 ? 0 : 1);
