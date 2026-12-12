/**
 * Runs test suites in tests/, one at a time, and prints one PASS or FAIL line per suite.
 * Exits non-zero if any suite failed or ran too long.
 *   npm test
 *   node tests/run-all.mjs kitchen.mjs
 * A suite that is still going when its time is up is stopped, and so is the browser it opened,
 * so one stuck suite cannot run until the whole check is killed (pull request 224, 2026-12-11).
 */
import { execFileSync, spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { suiteNames, timeoutSecFor } from "../tools/ci-suites.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

export function listSuites() {
  return suiteNames(here);
}

// pid/ppid lines, one process per line, into the processes that pid started.
// A detached browser is not in the suite's process group, but its parent is still the suite.
export function descendantsFromPpidText(rootPid, text) {
  const ppidOf = new Map();
  for (const line of String(text).split("\n")) {
    const m = line.trim().match(/^(\d+)\s+(\d+)$/);
    if (m) ppidOf.set(Number(m[1]), Number(m[2]));
  }
  const want = new Set([rootPid]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [pid, ppid] of ppidOf) {
      if (want.has(ppid) && !want.has(pid)) {
        want.add(pid);
        grew = true;
      }
    }
  }
  want.delete(rootPid);
  return [...want];
}

function ppidTextFromProc() {
  let names;
  try {
    names = readdirSync("/proc");
  } catch {
    return null;
  }
  const lines = [];
  for (const name of names) {
    if (!/^\d+$/.test(name)) continue;
    try {
      const stat = readFileSync(`/proc/${name}/stat`, "utf8");
      const rest = stat.slice(stat.lastIndexOf(")") + 1).trim().split(/\s+/);
      const ppid = Number(rest[1]);
      if (ppid) lines.push(`${name} ${ppid}`);
    } catch {
      /* the process ended as we read it */
    }
  }
  return lines.join("\n");
}

function ppidTextFromPs() {
  // Linux ps and the Mac ps both take this. /proc is missing on a Mac.
  try {
    return execFileSync("ps", ["-eo", "pid=,ppid="], { encoding: "utf8" });
  } catch {
    try {
      return execFileSync("ps", ["-ax", "-o", "pid=,ppid="], { encoding: "utf8" });
    } catch {
      return "";
    }
  }
}

// Processes started by pid, including a browser Chrome starts in its own session.
// Puppeteer detaches Chrome, so killing the suite's process group leaves the browser running.
function descendantPids(rootPid) {
  const text = ppidTextFromProc() ?? ppidTextFromPs();
  return descendantsFromPpidText(rootPid, text);
}

// Stops the suite and every process it started (the browser included).
export function stopTree(child) {
  if (!child || !child.pid) return;
  const extra = descendantPids(child.pid);
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    try {
      child.kill("SIGKILL");
    } catch {
      /* already gone */
    }
  }
  for (const pid of extra) {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      /* already gone */
    }
  }
}

/**
 * Runs one file. timeoutMs stops it and the processes it started.
 * Returns { ok, status, signal, secs }.
 */
export function runOne(file, { timeoutMs = 20 * 60 * 1000, cwd = root, args = [] } = {}) {
  return new Promise((resolveOne) => {
    const child = spawn(process.execPath, [file, ...args], {
      cwd,
      stdio: "inherit",
      detached: true,
    });
    const started = Date.now();
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolveOne({ ...result, secs: (Date.now() - started) / 1000 });
    };
    const timer = setTimeout(() => {
      stopTree(child);
      finish({ ok: false, status: null, signal: "TIMEOUT" });
    }, timeoutMs);
    child.on("error", (err) => finish({ ok: false, status: 1, signal: String(err && err.message ? err.message : err) }));
    child.on("exit", (status, signal) => finish({ ok: status === 0, status, signal: signal || null }));
  });
}

export async function runSuites(names) {
  const results = [];
  for (const suite of names) {
    console.log(`\n=== ${suite} ===`);
    const override = Number(process.env.SSQ_SUITE_TIMEOUT_SEC);
    const timeoutMs = (override > 0 ? override : timeoutSecFor(suite)) * 1000;
    const run = await runOne(join(here, suite), { timeoutMs });
    const secs = run.secs.toFixed(1);
    if (run.signal === "TIMEOUT") {
      console.log(`FAIL  ${suite}  timed out after ${secs}s`);
    }
    results.push({ suite, ok: run.ok, secs, status: run.status, signal: run.signal });
  }
  console.log("\n=== Summary ===");
  for (const r of results) {
    const why = r.ok ? "" : r.signal === "TIMEOUT" ? " (timed out)" : ` (exit ${r.status ?? r.signal})`;
    console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.suite}  ${r.secs}s${why}`);
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(failed ? `${failed} of ${results.length} suites failed.` : `All ${results.length} suites passed.`);
  return failed ? 1 : 0;
}

async function main() {
  const wanted = process.argv.slice(2).filter((a) => a.endsWith(".mjs")).map((a) => a.split("/").pop());
  const known = listSuites();
  const knownSet = new Set(known);
  if (wanted.length === 0) {
    process.exit(await runSuites(known));
  }
  const missing = wanted.filter((name) => !knownSet.has(name));
  if (missing.length) {
    console.error(`Unknown suite: ${missing.join(", ")}`);
    process.exit(1);
  }
  process.exit(await runSuites(wanted));
}

const entry = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : "";
if (import.meta.url === entry) main();
