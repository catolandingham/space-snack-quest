/**
 * The check picks suites from the files that changed, stops a stuck suite,
 * and does not let a job run for an hour and a half.
 *   node tests/ci-suites.mjs
 */
import { existsSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  CORE_FILES,
  SHARD_BUDGET_SEC,
  SUITE_TIMEOUT_CAP_SEC,
  chooseSuites,
  shardSuites,
  suiteNames,
  timeoutSecFor,
  weightSec,
  relatedSources,
  DEFAULT_WEIGHT_SEC,
} from "../tools/ci-suites.mjs";
import { descendantsFromPpidText, runOne } from "./run-all.mjs";

let failed = 0;
function check(name, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) {
    failed++;
    if (detail !== undefined) console.log(JSON.stringify(detail));
  }
}

const all = suiteNames();
check("there are suites to pick from", all.length > 200, all.length);

for (const file of CORE_FILES) check(`${file} is a real file`, existsSync(file), file);

const scanner = chooseSuites(["src/modules/scanner-alarm.js"]);
check("the scanner file runs the scanner suite", scanner.names.includes("scanner-alarm.mjs"), scanner);
check("the scanner file does not run every suite", !scanner.all && scanner.names.length < all.length / 2, { n: scanner.names.length });

const shared = chooseSuites(["src/game/25-capture.js"]);
check("a shared file runs every suite", shared.all && shared.names.length === all.length, shared.why);
check("an older chapter file runs every suite", chooseSuites(["src/game/14-ch1-day1.js"]).all);

const readme = chooseSuites(["README.md"]);
check("a readme change stays short", !readme.all && readme.names.includes("ci-suites.mjs") && !readme.names.includes("ch1-kid-play.mjs"), readme);

const pageOnly = chooseSuites(["index.html"]);
check("the built page on its own runs every suite", pageOnly.all, pageOnly.why);

const pageAndOne = chooseSuites(["index.html", "src/modules/scanner-alarm.js"]);
check("a rebuilt page follows the source file", !pageAndOne.all && pageAndOne.names.includes("scanner-alarm.mjs"), pageAndOne.why);

const unknownBase = ["no", "such", "widget", "qq"].join("-") + ".js";
const unknown = chooseSuites(["src/modules/" + unknownBase]);
check("a source file no suite names runs every suite", unknown.all, unknown.why);
const glowBase = ["gl", "ow"].join("") + ".js";
const glowFake = chooseSuites(["src/modules/" + glowBase], {
  names: ["two-lights.mjs", "only-this.mjs"],
  texts: new Map([
    ["two-lights.mjs", "named-" + glowBase + " is longer"],
    ["only-this.mjs", "see src/modules/" + glowBase],
  ]),
});
check(
  "a short module name is not swallowed by a longer one",
  !glowFake.all && glowFake.names.includes("only-this.mjs") && !glowFake.names.includes("two-lights.mjs"),
  glowFake,
);
const glow = chooseSuites(["src/modules/" + glowBase]);
check("named-glow does not stand in for a shorter name", glow.all || !glow.names.includes("two-lights.mjs"), glow.why);

const kitchen = chooseSuites(["tests/kitchen.mjs"]);
check("a changed suite runs itself", !kitchen.all && kitchen.names.includes("kitchen.mjs"), kitchen);

const ours = [
  ".github/workflows/pr.yml",
  "CONTRIBUTING.md",
  "README.md",
  "docs/MASTER-BACKLOG.md",
  "docs/START-HERE.md",
  "tests/ci-suites.mjs",
  "tests/run-all.mjs",
  "tools/ci-suites.mjs",
  "tools/ci-suite-weights.json",
];
const oursPick = chooseSuites(ours);
check(
  "this change runs the short suites only",
  !oursPick.all && oursPick.names.includes("ci-suites.mjs") && oursPick.names.includes("section-index.mjs") && !oursPick.names.includes("ch1-kid-play.mjs"),
  oursPick,
);

const pr224 = [
  "README.md",
  "docs/DECISIONS.md",
  "docs/MASTER-BACKLOG.md",
  "docs/STYLE-GUIDE.md",
  "index.html",
  "src/game/25-capture.js",
  "src/modules/bridge.js",
  "src/modules/party-watch.js",
  "tests/ch2-cone-look.mjs",
  "tests/cone-match.mjs",
  "tests/kitchen.mjs",
];
check("pull request 224 changed shared files, so every suite runs", chooseSuites(pr224).all);

check("a suite stops at 20 minutes", SUITE_TIMEOUT_CAP_SEC === 20 * 60);
check(
  "an unmeasured suite gets the full cap, not a 3 minute stop",
  DEFAULT_WEIGHT_SEC > SHARD_BUDGET_SEC && timeoutSecFor("no-such-suite-zz.mjs") === SUITE_TIMEOUT_CAP_SEC,
);
const cutawayImporters = relatedSources("src/modules/cutaway.js");
const cutaway = chooseSuites(["src/modules/cutaway.js"]);
check(
  "cutaway includes suites for modules that import it",
  cutawayImporters.length >= 15 && !cutaway.all && cutaway.names.length > 7,
  { importers: cutawayImporters.length, suites: cutaway.names.length },
);
const robotParts = ["day1", "day2", "escape", "pickup"];
check(
  "the robot play is four parts, not one long suite",
  !all.includes("ch1-kid-play.mjs") && robotParts.every((part) => all.includes(`ch1-kid-play-${part}.mjs`)),
);
for (const part of robotParts) {
  const t = timeoutSecFor(`ch1-kid-play-${part}.mjs`);
  const w = weightSec(`ch1-kid-play-${part}.mjs`);
  check(`robot ${part} stops well under 20 minutes`, t < 15 * 60 && w >= 240 && w <= 600, { t, w });
}

const shards = shardSuites(all);
const seen = new Map();
let packed = true;
for (const shard of shards) {
  const names = shard.list.split(" ").filter(Boolean);
  if (shard.weight > SHARD_BUDGET_SEC && names.length !== 1) packed = false;
  for (const name of names) seen.set(name, (seen.get(name) || 0) + 1);
}
check("no part is packed past the budget", packed, shards.filter((s) => s.weight > SHARD_BUDGET_SEC && s.list.includes(" ")).map((s) => s.weight));
check(
  "every suite is in one part",
  all.every((name) => seen.get(name) === 1) && seen.size === all.length,
  { seen: seen.size, all: all.length },
);

const yml = readFileSync(".github/workflows/pr.yml", "utf8");
check("GitHub's own skip words are not turned off", yml.includes("[skip ci]") && !yml.includes("pull_request_target") && !yml.includes("workflow_run"));
check("a hand run of every suite is there", yml.includes("workflow_dispatch:") && yml.includes("default: true"));
check("a draft pull request does not run the jobs", yml.includes("github.event.pull_request.draft == false"));
check("only the result job is forced to run", (yml.match(/^ {4}if: always\(\)/gm) || []).length === 1);
check(
  "a draft may skip, and any other run fails unless both pieces succeeded",
  /github.event.pull_request.draft == false/.test(yml) &&
    yml.includes('[ "${{ needs.plan.result }}" != "success" ]') &&
    yml.includes('[ "${{ needs.part.result }}" != "success" ]'),
);
const kids = descendantsFromPpidText(10, "10 1\n20 10\n30 20\n40 1\n");
check("a process list finds a child that left the group", kids.includes(20) && kids.includes(30) && !kids.includes(40), kids);
for (const name of ["plan", "part", "test"]) {
  const block = new RegExp(`^  ${name}:\\n(?:    .*\\n)*?    timeout-minutes: 20$`, "m");
  check(`${name} stops at 20 minutes`, block.test(yml));
}

const dir = tmpdir();
const quick = join(dir, `ssq-quick-${process.pid}.mjs`);
const hang = join(dir, `ssq-hang-${process.pid}.mjs`);
const pidfile = join(dir, `ssq-hang-${process.pid}.txt`);
writeFileSync(quick, "console.log('quick ok');\n");
writeFileSync(
  hang,
  `import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const child = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000);"], { detached: true, stdio: "ignore" });
child.unref();
writeFileSync(process.env.SSQ_HANG_PIDFILE, String(child.pid));
setInterval(() => {}, 1000);
`,
);

const quickRun = await runOne(quick, { timeoutMs: 5000 });
check("a short suite passes", quickRun.ok === true && quickRun.signal !== "TIMEOUT", quickRun);

process.env.SSQ_HANG_PIDFILE = pidfile;
let hangPid = 0;
try {
  const started = Date.now();
  const hung = await runOne(hang, { timeoutMs: 1500 });
  const elapsed = Date.now() - started;
  check("a suite that never ends is stopped", hung.signal === "TIMEOUT" && hung.ok === false && elapsed < 5000, { hung, elapsed });
  hangPid = existsSync(pidfile) ? Number(readFileSync(pidfile, "utf8")) : 0;
  await new Promise((r) => setTimeout(r, 400));
  let alive = true;
  try {
    process.kill(hangPid, 0);
  } catch {
    alive = false;
  }
  check("the process that suite started is stopped too", !alive && hangPid > 0, { hangPid, alive });
  if (alive) {
    try {
      process.kill(hangPid, "SIGKILL");
    } catch {
      /* already gone */
    }
  }
} finally {
  delete process.env.SSQ_HANG_PIDFILE;
  rmSync(quick, { force: true });
  rmSync(hang, { force: true });
  rmSync(pidfile, { force: true });
}

if (failed) {
  console.error(`Failed: ${failed}`);
  process.exit(1);
}
console.log("ci suite checks passed");
