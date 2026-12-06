/**
 * Draws the vent room's locked picture once (Brian, 2026-11-26, notes page question 56: a locked, cleaned-up vent
 * room): the room with no one in it, the lamp off, nothing on the desk, the grille empty (escape-art.js
 * drawVentRoomPicture), at the locked pictures' size, 1280 x 830 (the game paints it at 960 x 640).
 *   node tools/vent-room-picture.mjs vent-room-empty-vN.png   writes docs/locked-rooms/<that name>, a NEW version name
 * v1 was drawn with the reply letter stamped NO and its string from Mars. v2 (Brian's yes 2026-12-05, "B: remove NO
 * letter") is the same drawing with only that letter and string left out of escape-art.js; v1 stays as history.
 * The tool never overwrites a file that exists: a locked picture changes only with Brian's yes and a new version
 * (a new file name, v3 next), as docs/locked-rooms/README.md says. The file name is required.
 */
import { build } from "esbuild";
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { chromePath } from "../tests/chrome-path.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const name = process.argv[2];
if (!/^vent-room-empty-v\d+\.png$/.test(name || "")) {
  console.log("give the new version's file name, e.g. vent-room-empty-v3.png (a locked picture is never overwritten)");
  process.exit(1);
}
const out = join(root, "docs/locked-rooms", name);
const v1 = join(root, "docs/locked-rooms/vent-room-empty-v1.png");
// Picture pixels (1280 x 830): the pinned NO letter and the string from Mars to it. Chrome's canvas rounds a few
// faint pixels elsewhere (the board's note lines, 5 levels at most) differently once the letter is not drawn, so
// everything outside this box is taken from v1: v2 differs from v1 only here.
const LETTER_BOX = { x0: 1130, y0: 85, x1: 1245, y1: 195 };
if (existsSync(out)) {
  console.log(name + " exists and is locked; a change needs Brian's yes and a new version name");
  process.exit(1);
}
const bundle = await build({
  stdin: {
    contents: `import { drawVentRoomPicture } from "./src/modules/escape-art.js";
      const cv = document.createElement("canvas");
      cv.width = 1280; cv.height = 830;
      const ctx = cv.getContext("2d");
      ctx.scale(1280 / 960, 830 / 640);
      drawVentRoomPicture(ctx);
      window.picture = cv.toDataURL("image/png");`,
    resolveDir: root,
  },
  bundle: true,
  write: false,
  format: "iife",
});
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: true });
const page = await browser.newPage();
await page.setContent("<!doctype html><html><body></body></html>");
await page.addScriptTag({ content: bundle.outputFiles[0].text });
const url = await page.evaluate(
  async (v1data, B) => {
    const load = async (src) => ((im) => ((im.src = src), im.decode().then(() => im)))(new Image());
    const [a, b] = [await load(v1data), await load(window.picture)];
    const cv = document.createElement("canvas");
    cv.width = a.naturalWidth;
    cv.height = a.naturalHeight;
    const ctx = cv.getContext("2d");
    ctx.drawImage(a, 0, 0);
    ctx.drawImage(b, B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0, B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0);
    return cv.toDataURL("image/png");
  },
  "data:image/png;base64," + readFileSync(v1).toString("base64"),
  LETTER_BOX,
);
await browser.close();
writeFileSync(out, Buffer.from(url.split(",")[1], "base64"));
console.log("wrote", out);
