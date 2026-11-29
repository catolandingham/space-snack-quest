/**
 * Round 9, fix 59 (Brian 2026-11-28): the office door is an opening in the hallway's front wall (locked hallway v7):
 * "make that an opening rather than have the whole door visible, and only when you walk up to the opening and try to
 * enter, then the keypad's there ... similar to the other two openings, but there's a line that closes it."
 *   - v7 is locked (manifest and README), v6 stays as history; the game draws v7;
 *   - the keypad shows only while Squatch is near the opening;
 *   - nobody walks into the opening or behind it (feet stay above its closing line);
 *   - the escape's office door opening slides the line aside.
 *   node tests/hallway-opening.mjs
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { startGame, root } from "./game-page.mjs";

const D = join(root, "docs", "locked-rooms");
const man = JSON.parse(readFileSync(join(D, "manifest.json"), "utf8")).files;
const sha = (f) => createHash("sha256").update(readFileSync(join(D, f))).digest("hex");
const g = await startGame({ port: 9928, name: "hallway-opening" });
g.check("hallway v7 is locked (its hash in manifest.json, its row in README.md with Brian's words); v6 stays", man["hallway-room-empty-v7.png"] === sha("hallway-room-empty-v7.png") && existsSync(join(D, "hallway-room-empty-v6.png")) && /hallway-room-empty-v7\.png` \| The hallway, v7 \(Brian, 2026-11-28/.test(readFileSync(join(D, "README.md"), "utf8")));
const { page } = await g.open("?beat=escape:tohall", { width: 960, height: 640, deviceScaleFactor: 1 });
await new Promise((r) => setTimeout(r, 1200));
const r = await page.evaluate(() => {
  const ss = window.__ss, n = ss.op, cv = document.querySelector("canvas");
  const k = cv.width / 960, c = cv.getContext("2d", { willReadFrequently: true });
  const px = (x, y) => Array.from(c.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data.slice(0, 3));
  // (at night the room and its keypad are under the night tint: the dot is told by how far it stands out from the
  // floor round it, bluer than it)
  const cyan = (p) => p[2] - p[0] >= 12 || p[2] > 200;
  // the keypad's top-left dot (office-opening.js: 0.3 across, 0.32 down the 543..569 x 567..601 box)
  const dot = [543 + 26 * 0.3, 567 + 34 * 0.32];
  // (the step begins in the bay: he walks through its left doorway into the hallway)
  n.room = "passage";
  const out = { room: n.room, step: (n.ch1Escape || {}).step };
  n.sq.x = 150; n.sq.y = 420; ss.tick(0.05); ss.drawFrame();
  out.far = cyan(px(...dot));
  out.farPx = px(...dot);
  n.sq.x = 630; n.sq.y = 548; ss.tick(0.05); ss.drawFrame(); // (where TYPE · code is: escape-place.js ES_HALLWAY.sq)
  out.near = cyan(px(...dot));
  out.nearPx = px(...dot);
  // try to walk into the opening and beyond it
  n.sq.x = 480; n.sq.y = 560;
  n.walkTo = { x: 480, y: 640 };
  for (let i = 0; i < 40; i++) ss.tick(0.05);
  out.feetY = Math.round(n.sq.y);
  out.pic = (document.querySelector('img[src*="hallway-room-empty-v7"]') || {}).src || [...performance.getEntriesByType("resource")].map((e) => e.name).find((u) => /hallway-room-empty-v7/.test(u)) || "";
  return out;
});
g.check("the hallway is drawn from v7", /hallway-room-empty-v7\.png/.test(r.pic), r);
g.check("the keypad shows only while he is near the opening", r.room === "passage" && !r.far && r.near, r);
g.check("nobody walks into the opening or behind it (his feet stay above its closing line, y 584)", r.feetY <= 584, r);
// (the round 9 combine: every hallway scene, the evening's gallery and the walks through it included, draws the one
// engine picture; no game or module file and no Continue tile names the old v6)
{
  const { readdirSync } = await import("node:fs");
  const files = ["game", "modules"].flatMap((d) => readdirSync(join(root, "src", d)).filter((f) => f.endsWith(".js")).map((f) => join(root, "src", d, f)));
  const old = files.filter((f) => /hallway-room-empty-v6\.png/.test(readFileSync(f, "utf8"))).map((f) => f.split("/src/")[1]);
  g.check("no game file draws hallway v6 (the engine's one hallway picture is v7; the Continue tile too)", old.length === 0 && /hallway: "docs\/locked-rooms\/hallway-room-empty-v7\.png"/.test(readFileSync(join(root, "src", "game", "12-ch1-redesign.js"), "utf8")), old);
}
const src = readFileSync(join(root, "src", "modules", "escape.js"), "utf8");
g.check("the escape's opened office slides the closing line aside (no door slab drawn)", /drawOpeningSlide\(ctx, 1, false\)/.test(src) && !/function drawDoorOpen/.test(readFileSync(join(root, "src", "modules", "escape-art.js"), "utf8")));
await g.finish("hallway-opening");
