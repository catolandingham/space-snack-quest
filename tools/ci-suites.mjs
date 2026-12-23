/**
 * Picks the test suites a change needs, and splits them into pieces that fit
 * under the check's time limit.
 *
 *   node tools/ci-suites.mjs --files src/modules/scanner-alarm.js
 *   node tools/ci-suites.mjs --full
 *
 * GitHub Actions sets EVENT_NAME, INPUT_FULL, BASE_SHA and --github-output.
 * A shared or core file runs every suite. A module runs the suites that name it.
 * Docs and the check itself run a short suite. A source file no suite names
 * runs every suite, so a new file is not skipped by accident.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const testsDir = join(root, "tests");

// Helpers and this runner are not suites. Same list run-all used to keep.
export const NOT_SUITES = new Set([
  "run-all.mjs",
  "chrome-path.mjs",
  "game-page.mjs",
  "look-measure.mjs",
  "route-player.mjs",
  "chapter-states.mjs",
  "ch4-walk.mjs",
  "party-sneak.mjs",
  "party-talk-helpers.mjs",
  "otis-bot.mjs",
  // The whole Chapter 1 robot play is four suites (ch1-kid-play-day1.mjs and the rest).
  // This file still plays all four when you run it yourself. It is not one suite:
  // together they took about 20 minutes, right at the cap (pull request 224).
  "ch1-kid-play.mjs",
  // The same for the short screen check: about 26 minutes, so it is two suites (short-screen-fit-shelf.mjs and short-screen-fit-story.mjs).
  "short-screen-fit.mjs",
  "short-screen-fit-pages.mjs",
  "short-screen-fit-piece.mjs",
]);

// Files every chapter uses. A change here runs every suite.
export const CORE_FILES = new Set([
  "package.json",
  "package-lock.json",
  "tools/build.mjs",
  "docs/TUNING-PINS.json",
  "src/vendor-react.js",
  "src/game/00-core.js",
  "src/game/25-capture.js",
  "src/game/25-capture.js",
  "src/game/50-story-frame.js",
  "src/game/60-frame-draw.js",
  "src/game/80-hud.js",
  "src/game/90-input-shell.js",
  "src/modules/bridge.js",
  "src/modules/outline.js",
  "src/modules/named-glow.js",
  "src/modules/room-scale.js",
  "src/modules/room-sizes.js",
  "src/modules/drawn-bounds.js",
  "src/modules/menu-screen.js",
  "src/modules/skip.js",
  "src/modules/goal-targets.js",
  "src/modules/sound-out.js",
  "src/modules/tap-path.js",
  "tests/game-page.mjs",
  "tests/chrome-path.mjs",
  "tests/route-player.mjs",
  "tests/chapter-states.mjs",
]);

// The long docs whose index the section-index suite checks.
const SECTION_DOCS = new Set([
  "docs/DECISIONS.md",
  "docs/CH1-LINES-FOR-BRIAN.md",
  "docs/MASTER-BACKLOG.md",
  "docs/STATE.md",
  "docs/CH1-STORY-WALKTHROUGH.md",
]);

// Changes that do not need the game's suites. The short suite checks this picker.
const SHORT_FILES = new Set([
  "CONTRIBUTING.md",
  "README.md",
  "tests/run-all.mjs",
  "tests/ci-suites.mjs",
  "tools/ci-suites.mjs",
  "tools/ci-suite-weights.json",
]);

// Seconds of test time to pack into one piece. The job limit is 20 minutes,
// which leaves room for setup.
export const SHARD_BUDGET_SEC = 14 * 60;

// A suite is stopped after 20 minutes, even if it is still going. Same cap as the job.
export const SUITE_TIMEOUT_CAP_SEC = 20 * 60;

const weights = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "ci-suite-weights.json"), "utf8"));

export function suiteNames(dir = testsDir) {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".mjs") && !NOT_SUITES.has(f))
    .sort();
}

// A suite with no measured time used to be guessed at 90 seconds and stopped after 3 minutes,
// so a new slow suite failed its first run. It now gets its own piece and the full 20 minute cap
// until someone writes down a real time.
export const DEFAULT_WEIGHT_SEC = SHARD_BUDGET_SEC + 60;

export function weightSec(name) {
  const w = weights[name];
  if (w == null) return DEFAULT_WEIGHT_SEC;
  if (w < 1) return 1;
  return w;
}

export function timeoutSecFor(name) {
  // 1.5 times the measured run, at least 3 minutes, at most the cap.
  // An unmeasured suite weighs more than one piece can share, so this is the full cap.
  return Math.min(SUITE_TIMEOUT_CAP_SEC, Math.max(3 * 60, Math.ceil(weightSec(name) * 1.5)));
}

function textsOf(names, dir) {
  const out = new Map();
  for (const name of names) out.set(name, readFileSync(join(dir, name), "utf8"));
  return out;
}

const IMPORT_RE = /(?:from\s+|import\s*\(\s*|import\s+)["'](\.[^"']+)["']/g;

function walkSources(dir, out) {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name);
    let kids = null;
    try {
      kids = readdirSync(abs);
    } catch {
      kids = null;
    }
    if (kids && !name.endsWith(".js")) walkSources(abs, out);
    else if (name.endsWith(".js")) out.push(relative(root, abs).split("\\").join("/"));
  }
}

function resolveSpec(fromFile, spec) {
  const abs = resolve(root, dirname(fromFile), spec);
  const candidates = [abs, `${abs}.js`, `${abs}.mjs`];
  for (const c of candidates) {
    if (existsSync(c)) return relative(root, c).split("\\").join("/");
  }
  return null;
}

function specsIn(text) {
  const specs = [];
  IMPORT_RE.lastIndex = 0;
  let m;
  while ((m = IMPORT_RE.exec(text))) specs.push(m[1]);
  return specs;
}

let cachedImporters = null;

// file -> modules that import it, directly.
export function directImporters() {
  if (cachedImporters) return cachedImporters;
  const files = [];
  walkSources(join(root, "src"), files);
  const graph = new Map();
  for (const file of files) {
    const text = readFileSync(join(root, file), "utf8");
    for (const spec of specsIn(text)) {
      const target = resolveSpec(file, spec);
      if (!target) continue;
      if (!graph.has(target)) graph.set(target, []);
      graph.get(target).push(file);
    }
  }
  cachedImporters = graph;
  return graph;
}

// The changed file, then every module that imports it, then every module that imports those, and so on.
export function relatedSources(file) {
  const graph = directImporters();
  const seen = new Set([file]);
  const queue = [file];
  while (queue.length) {
    const cur = queue.pop();
    for (const importer of graph.get(cur) || []) {
      if (seen.has(importer)) continue;
      seen.add(importer);
      queue.push(importer);
    }
  }
  return [...seen];
}

function mentioning(file, texts) {
  const base = file.split("/").pop();
  // The name has to stand on its own. "glow.js" must not match "named-glow.js".
  const token = base ? new RegExp(`(?:^|[^\\w.-])${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:[^\\w.-]|$)`) : null;
  const hits = [];
  for (const [name, text] of texts) {
    if (text.includes(file) || (token && token.test(text))) hits.push(name);
  }
  return hits;
}

/**
 * @param {string[]} files repo-relative paths
 * @param {{ names?: string[], texts?: Map<string, string> }} [opt]
 * @returns {{ all: boolean, names: string[], why: string }}
 */
export function chooseSuites(files, opt = {}) {
  const names = opt.names || suiteNames();
  const texts = opt.texts || textsOf(names, testsDir);
  const nameSet = new Set(names);
  const picked = new Set();
  const coreHits = [];
  const unmapped = [];

  const add = (list) => {
    for (const n of list) if (nameSet.has(n)) picked.add(n);
  };

  for (const file of files) {
    if (file === "index.html") continue;
    // The older program in src/game/ is one bundle. Tests rarely name the file,
    // and pieces used by every chapter are filed in there, so a change runs every suite.
    if (CORE_FILES.has(file) || file.startsWith("src/game/")) {
      coreHits.push(file);
      continue;
    }
    if (file.startsWith(".github/") || SHORT_FILES.has(file)) {
      add(["ci-suites.mjs"]);
      continue;
    }
    if (SECTION_DOCS.has(file)) add(["section-index.mjs"]);
    if (file.endsWith(".md") && file.includes("LINES")) add(names.filter((n) => (texts.get(n) || "").includes("readLines")));
    if (file.startsWith("docs/locked-rooms/") || file.startsWith("docs/approved-art/")) {
      add(["locked-rooms.mjs", "locked-art.mjs"]);
      add(mentioning(file, texts));
      continue;
    }
    if (file.startsWith("tests/") && file.endsWith(".mjs")) {
      const base = file.split("/").pop();
      if (nameSet.has(base)) {
        add([base]);
        continue;
      }
      const hits = mentioning(file, texts);
      if (hits.length === 0) unmapped.push(file);
      else if (hits.length > names.length * 0.5) coreHits.push(file);
      else add(hits);
      continue;
    }
    const isSource =
      file.startsWith("src/") ||
      file.startsWith("music/") ||
      file.startsWith("sounds/") ||
      file.startsWith("tools/") ||
      file.endsWith(".html");
    if (!isSource) {
      if (file.endsWith(".md")) add(["ci-suites.mjs"]);
      continue;
    }
    // Suites that name this file, and suites that name any module that imports it,
    // following those imports outward. A change to cutaway.js is also a change to morning.js.
    const hits = [];
    const seenHit = new Set();
    for (const rel of relatedSources(file)) {
      for (const hit of mentioning(rel, texts)) {
        if (seenHit.has(hit)) continue;
        seenHit.add(hit);
        hits.push(hit);
      }
    }
    if (hits.length === 0) unmapped.push(file);
    else if (hits.length > names.length * 0.5) coreHits.push(file);
    else add(hits);
  }

  const onlyIndex = files.length > 0 && files.every((f) => f === "index.html");
  if (onlyIndex) {
    return { all: true, names: [...names], why: "The built page changed and nothing else did, so every suite runs." };
  }
  if (coreHits.length) {
    return {
      all: true,
      names: [...names],
      why: `Shared files changed (${coreHits.join(", ")}), so every suite runs.`,
    };
  }
  if (unmapped.length) {
    return {
      all: true,
      names: [...names],
      why: `No single suite covers ${unmapped.join(", ")}, so every suite runs.`,
    };
  }
  if (picked.size === 0) add(["ci-suites.mjs"]);
  const chosen = [...picked].sort();
  const why = chosen.length === 1 ? "1 suite matches the files that changed." : `${chosen.length} suites match the files that changed.`;
  return { all: false, names: chosen, why };
}

export function shardSuites(names, { budgetSec = SHARD_BUDGET_SEC } = {}) {
  const sorted = [...names].sort((a, b) => weightSec(b) - weightSec(a) || a.localeCompare(b));
  const bins = [];
  for (const name of sorted) {
    const w = weightSec(name);
    if (w > budgetSec) {
      bins.push({ names: [name], weight: w });
      continue;
    }
    let best = null;
    for (const bin of bins) {
      if (bin.weight + w <= budgetSec && (!best || bin.weight < best.weight)) best = bin;
    }
    if (!best) bins.push({ names: [name], weight: w });
    else {
      best.names.push(name);
      best.weight += w;
    }
  }
  return bins.map((bin, i) => ({
    id: String(i + 1),
    list: [...bin.names].sort().join(" "),
    weight: bin.weight,
  }));
}

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i === -1 ? "" : process.argv[i + 1] || "";
}

function safeGitError(err) {
  return String(err && err.stderr ? err.stderr : err && err.message ? err.message : err).replace(/https:\/\/[^@\s]+@/g, "https://");
}

function gitDiff(base) {
  execFileSync("git", ["fetch", "--no-tags", "--depth=1", "origin", base], { cwd: root, stdio: "pipe" });
  const out = execFileSync("git", ["diff", "--name-only", base, "HEAD"], { cwd: root, encoding: "utf8" });
  return out.split("\n").map((s) => s.trim()).filter(Boolean);
}

function filesFromGit() {
  const event = process.env.EVENT_NAME || "";
  const fullInput = process.env.INPUT_FULL || "";
  if (event === "workflow_dispatch" && fullInput !== "false") {
    return { full: true, files: [], why: "Every suite runs. This is the full check, started by hand." };
  }
  if (event === "workflow_dispatch" && fullInput === "false") {
    try {
      execFileSync("git", ["fetch", "--no-tags", "origin", "main"], { cwd: root, stdio: "pipe" });
      const out = execFileSync("git", ["diff", "--name-only", "origin/main...HEAD"], { cwd: root, encoding: "utf8" });
      return { full: false, files: out.split("\n").map((s) => s.trim()).filter(Boolean) };
    } catch (err) {
      console.error(safeGitError(err));
      return { full: true, files: [], why: "The file list could not be read, so every suite runs." };
    }
  }
  const base = process.env.BASE_SHA || "";
  if (!/^[0-9a-f]{40}$/.test(base) || /^0+$/.test(base)) {
    return { full: true, files: [], why: "There is no earlier commit to compare, so every suite runs." };
  }
  try {
    return { full: false, files: gitDiff(base) };
  } catch (err) {
    console.error(safeGitError(err));
    return { full: true, files: [], why: "The file list could not be read, so every suite runs." };
  }
}

function decide() {
  const listed = argValue("--files");
  if (process.argv.includes("--full")) {
    const names = suiteNames();
    return { names, why: "Every suite runs. This is the full check." };
  }
  if (listed) {
    const choice = chooseSuites(listed.split(",").map((s) => s.trim()).filter(Boolean));
    return { names: choice.names, why: choice.why };
  }
  const fromGit = filesFromGit();
  if (fromGit.full && fromGit.why) return { names: suiteNames(), why: fromGit.why };
  const choice = chooseSuites(fromGit.files);
  return { names: choice.names, why: choice.why, files: fromGit.files };
}

function writeGithubOutput(path, pairs) {
  let text = "";
  for (const [key, value] of Object.entries(pairs)) {
    const s = String(value);
    if (s.includes("\n")) text += `${key}<<EOF\n${s}\nEOF\n`;
    else text += `${key}=${s}\n`;
  }
  appendFileSync(path, text);
}

function main() {
  const decision = decide();
  const shards = shardSuites(decision.names).map(({ id, list }) => ({ id, list }));
  const outPath = argValue("--github-output");
  if (outPath) {
    writeGithubOutput(outPath, { shards: JSON.stringify(shards), why: decision.why });
    console.log(decision.why);
    console.log(`${decision.names.length} suites in ${shards.length} part${shards.length === 1 ? "" : "s"}.`);
    return;
  }
  console.log(JSON.stringify({ why: decision.why, files: decision.files || null, suites: decision.names, shards }, null, 2));
}

const entry = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : "";
if (import.meta.url === entry) main();
