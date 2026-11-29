/**
 * Round 9, fix 39 (Brian 2026-11-28): "the family coming in with the cones, the line of sight, doesn't really seem
 * necessary because they're far off, but they still have cones. And I would say when he's in a ball or hidden, maybe
 * they don't need cones at all, just to reduce down confusion there, except of course for security, who can see him no
 * matter what." and "the robots should still only show them when in proximity, of course."
 *   (a) the nearness rule (whole within 40, gone past 120) for everyone but guards, the peek's teaching cone and the
 *       flyer sneak; (b) hidden or rolled up: no ordinary person's cone; guards always; robots by the nearness rule.
 *   node tests/cone-nearness.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const M = (f) => join(root, "src", "modules", f);
const W = await import(pathToFileURL(M("party-watch.js")).href);
const fails = [];
const check = (l, ok, d) => (console.log(`${ok ? "PASS" : "FAIL"} ${l}${ok || d === undefined ? "" : " " + JSON.stringify(d)}`), ok || fails.push(l));
const F = W.coneShowFor;
const person = { id: "dad", always: true },
  robot = { id: "r", robot: true, always: true },
  robot2 = { id: "r2", who: "robot", always: true },
  guard = { id: "g", beam: true, always: true },
  teach = { id: "glancer", teach: true, always: true };
check("(a) a person far off (200 past the cone) shows no cone, even marked always", F(person, 200, false, false) === 0);
check("(a) a person 80 off shows half; within 40 whole", F(person, 80, false, false) === 0.5 && F(person, 30, false, false) === 1);
check("(a) a robot far off shows none; near, whole", F(robot, 200, false, false) === 0 && F(robot2, 200, false, false) === 0 && F(robot, 0, false, false) === 1);
check("(a) a guard's beam always shows", F(guard, 500, false, false) === 1 && F(guard, 500, false, true) === 1);
check("(a) the peek's teaching cone and the flyer sneak show whole", F(teach, 500, false, false) === 1 && F(person, 500, true, false) === 1);
check("(b) hidden or rolled up: an ordinary person shows no cone, even on him", F(person, 0, false, true) === 0);
check("(b) hidden or rolled up: a robot keeps the nearness rule", F(robot, 0, false, true) === 1 && F(robot, 200, false, true) === 0);
const watch = readFileSync(M("party-watch.js"), "utf8"),
  ev = readFileSync(M("evening.js"), "utf8"),
  view = readFileSync(M("party-view.js"), "utf8");
check("drawCones asks coneShowFor for every cone", /show = coneShowFor\(c, edge, all, tucked\)/.test(watch));
check("the evening draws by the nearness rule (no `all`), tucked while hidden or rolled up", (ev.match(/drawCones\([^;]*, false, \(c\) => e\.noteCone\(c\), false, hiddenNow\(s\)\)/g) || []).length === 2);
check("the peek's glancer cone is the teaching cone", /peeking \? \{ \.\.\.c, always: true, teach: true \}/.test(view));
if (fails.length) (console.log(`Failed: ${fails.join("; ")}`), process.exit(1));
console.log("cone-nearness checks passed");
