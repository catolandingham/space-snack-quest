/**
 * One Squatch look everywhere (round 9, 2026-11-28, the coordinator's list from Brian's notes): the small pictures that
 * drew him as a plain brown disc with ears and two dots (the gallery photos, the plan's pictures, the old-age picture)
 * draw his own head from squatch-art.js (ears, furry head, face mask, eyes, smile).
 *   node tests/squatch-look.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const src = (f) => readFileSync(join(root, "src", "modules", f), "utf8");
const fails = [];
const check = (l, ok, d) => (console.log(`${ok ? "PASS" : "FAIL"} ${l}${ok || d === undefined ? "" : " " + JSON.stringify(d)}`), ok || fails.push(l));
const art = src("evening-art.js"),
  pics = src("evening-pictures.js"),
  sq = src("squatch-art.js");
check("squatch-art.js has his head alone, drawn by drawSquatchArt", /export function drawSquatchHead\(/.test(sq) && /drawSquatchHead[\s\S]*drawSquatchArt\(ctx, x, y \+ P \* scale/.test(sq));
check("the gallery photos' Squatch face is his own head", /const squatchHead = \(ctx, x, y, r\) => drawSquatchHead\(ctx, x, y, r\)/.test(art) && !/function squatchHead\(/.test(art));
check("the plan's pictures' Squatch face is his own head", /const sqFace = \(fx, fy, r\) => drawSquatchHead\(ctx, fx, fy, r\)/.test(pics));
check("the old-age picture's Squatch is his own head, greying", /drawSquatchHead\(ctx, fx, fy, r, \{ grey: true \}\)/.test(pics) && !/ctx\.fillStyle = "#b9b4ad"/.test(pics));
check("his small head is clipped just under the chin (no shoulders' curve; the art audit)", /ctx\.ellipse\(x, y - r \* 0\.1, r \* 1\.5, r \* 1\.08/.test(sq));
check("the plan's pictures' robots are the game's own robot, small (loading-bay-art.js drawRobot)", /const smallRobot = \(rx, ry\) => \{\s*drawRobot\(ctx, rx, ry - 2, 0, 30 \/ ROBOT_SIZE\.h\)/.test(pics) && !/"#2d4f8a"/.test(pics));
const mo = src("mopoff-game.js");
check("the Mop-Off robots' raised arms are thick, white with ink round them, with a round hand (the art audit)", /\[\[7 \* k, INK\], \[4 \* k, "#ffffff"\]\]/.test(mo) && /ctx\.arc\(hx, hy, 3\.6 \* k/.test(mo));
if (fails.length) (console.log(`Failed: ${fails.join("; ")}`), process.exit(1));
console.log("squatch-look checks passed");
