/**
 * One Squatch look everywhere (round 9, 2026-11-28, the coordinator's list from Brian's notes): the small pictures that
 * drew him as a plain brown disc with ears and two dots (the gallery photos, the plan's pictures, the old-age picture)
 * draw his own head from squatch-art.js (ears, furry head, face mask, eyes, smile). The gallery shows Brian's approved
 * Employee of the Month photos instead (an approved exception: never redrawn): it draws exactly those files.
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
// (fixer 2 (k), 2026-11-28: the gallery shows Brian's approved Employee of the Month photos, an approved exception to the
// rule that only the game's code draws Squatch: "never redraw" them; so the gallery draws exactly those files and no
// Squatch of its own)
{
  const { existsSync } = await import("node:fs");
  const eo = src("eotm-photos.js"),
    ev = src("evening.js");
  const list = (eo.match(/export const EOTM_PHOTOS = Object\.freeze\(\[([^\]]*)\]\)/) || [])[1] || "";
  const ids = [...list.matchAll(/"(\d+)"/g)].map((m) => m[1]);
  const brian = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "14", "15", "16", "17", "18"];
  const dir = (eo.match(/export const EOTM_DIR = "([^"]+)"/) || [])[1] || "";
  const gallery = ev.slice(ev.indexOf("// the frame: hanging"), ev.indexOf("drawPlaque(ctx, GALLERY.plaque.x"));
  check("the gallery's photos are exactly Brian's approved Employee of the Month files (EOTM_PHOTOS, each file there)", JSON.stringify(ids) === JSON.stringify(brian) && !!dir && ids.every((n) => existsSync(join(root, dir, `photo-${n}.png`))), { ids, dir });
  check("the gallery draws each photo from its file (eotm.draw) and no Squatch of its own", gallery.length > 0 && /eotm\.draw\(ctx, id,/.test(gallery) && !/drawSquatch|squatchHead|drawSquatchHead/.test(gallery) && /photos\(s\)|EOTM_PHOTOS\[/.test(ev));
}
check("the plan's pictures' Squatch face is his own head", /const sqFace = \(fx, fy, r\) => drawSquatchHead\(ctx, fx, fy, r\)/.test(pics));
check("the old-age picture's Squatch is his own head, greying", /drawSquatchHead\(ctx, fx, fy, r, \{ grey: true \}\)/.test(pics) && !/ctx\.fillStyle = "#b9b4ad"/.test(pics));
check("his small head is clipped just under the chin (no shoulders' curve; the art audit)", /ctx\.ellipse\(x, y - r \* 0\.1, r \* 1\.5, r \* 1\.08/.test(sq));
check("the plan's pictures' robots are the game's own robot, small (loading-bay-art.js drawRobot)", /const smallRobot = \(rx, ry\) => \{\s*drawRobot\(ctx, rx, ry - 2, 0, 30 \/ ROBOT_SIZE\.h\)/.test(pics) && !/"#2d4f8a"/.test(pics));
const mo = src("mopoff-game.js");
check("the Mop-Off robots' raised arms are thick, white with ink round them, with a round hand (the art audit)", /\[\[7 \* k, INK\], \[4 \* k, "#ffffff"\]\]/.test(mo) && /ctx\.arc\(hx, hy, 3\.6 \* k/.test(mo));
if (fails.length) (console.log(`Failed: ${fails.join("; ")}`), process.exit(1));
console.log("squatch-look checks passed");
