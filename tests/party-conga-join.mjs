/**
 * The conga (Brian 2026-11-28, "Conga, yes"): while the line is formed, the empty spot behind the last dancer is boxed
 * for the yellow goal line and moves with the line; the JOIN · conga button (c.press) joins from where he stands; and a
 * first song that ended early on his dance (p.congaOwed) gets its conga two seconds into the next song.
 *   node tests/party-conga-join.mjs
 */
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const toys = await import(pathToFileURL(join(root, "src", "modules", "party-toys.js")).href);
const { PARTY_LINES } = await import(pathToFileURL(join(root, "src", "modules", "party-lines.js")).href);
const fails = [];
const check = (l, ok, d) => (console.log(`${ok ? "PASS" : "FAIL"} ${l}${ok || d === undefined ? "" : " " + JSON.stringify(d)}`), ok || fails.push(l));
const mk = () => ({ song: 1, closing: false, people: Object.fromEntries(toys.CONGA_DANCERS.map((id) => [id, { x: 300, y: 450 }])) });
const api = (steer = false) => ({ canJoin: true, steering: steer, tow: () => {} });
const run = (p, songT, s, a, sec) => { let out = ""; for (let t = 0; t < sec * 30; t++) out = toys.tickConga(p, 1 / 30, songT + t / 30, s, a) || out; return out; };

// a formed line, Squatch far away: nothing joins by itself; the box is where the tail is, and it moves
const p = mk(), far = { x: 800, y: 150 };
run(p, 12, far, api(), 8);
check("the line is formed and he is not in it", p.conga.on && p.conga.formed && !p.conga.joined);
const b1 = toys.congaBox(toys.congaTail(p.conga), 1);
run(p, 20, far, api(), 2);
const b2 = toys.congaBox(toys.congaTail(p.conga), 1);
check("the outlined spot moves with the line", Math.hypot(b1.x0 - b2.x0, b1.y0 - b2.y0) > 30, [b1, b2]);
check("the box sits on the tail and is big enough for him", b2.x1 - b2.x0 >= 40 && b2.y1 - b2.y0 >= 50);
// the button
p.conga.press = true;
const out = toys.tickConga(p, 1 / 30, 22, far, api());
check("pressing JOIN · conga joins from where he stands", out === "join" && p.conga.joined);
check("the press is used up", p.conga.press === false);
// not formed yet: a press does nothing
const q = mk();
q.conga = { on: false, d: 0, formed: false, joined: false, jt: 0, press: true };
toys.tickConga(q, 1 / 30, 12, far, api());
check("a press before the line is formed does nothing", !q.conga.joined && q.conga.press === false);
// the owed conga
const o = mk();
o.congaOwed = true;
toys.tickConga(o, 1 / 30, 3, far, api());
check("an owed conga forms 2 s into song 1", o.conga.on);
// (it stays on: 3 s of ticks after it forms, it is still there; the debt is paid only when it ends)
for (let t = 3; t < 6; t += 1 / 30) toys.tickConga(o, 1 / 30, t, far, api());
check("the owed conga stays on for more than a frame", o.conga.on);
for (let t = 6; t < 40; t += 1 / 30) toys.tickConga(o, 1 / 30, t, far, api());
check("the owed conga ends after its length and does not start again in song 1", !o.conga.on);
o.song = 2;
toys.tickConga(o, 1 / 30, 1, far, api());
check("the debt is paid once song 1 is over", o.congaOwed === false);
const n = mk();
toys.tickConga(n, 1 / 30, 3, far, api());
check("without it, the conga waits for CONGA.start", !n.conga.on);
check("the line JOIN · conga is approved with its source", (PARTY_LINES.find((l) => l.id === "button-join-conga") || {}).status === "approved");
console.log(fails.length ? `FAILED ${fails.length}` : "party-conga-join OK");
process.exit(fails.length ? 1 : 0);
