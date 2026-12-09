/**
 * The vent room v3, for pickup day (Brian, 2026-12-08, Snack Quest Chat: "before squatch comes into this room, ganitor would
 * need to hide all stuff about guardians, right?"; Mops head-butts the IDEAS FOR GUARDIANS board off the wall and into a heap
 * before Squatch comes in). v3 is a copy of the locked v2 with only that board taken off the wall: every pixel in the board's
 * box is filled with the wall from the same picture, the wall's own rows straight above the board (picture y 2 to 54), so
 * its seams carry on down. The detective wall (HAVE YOU SEEN?, the crossed-out planets, MARS, the baby photo), the grille,
 * the mirror, the TOYS bin, the desk and the lamp are v2's pixels. Nothing is drawn; pixels are copied, not resampled.
 *   node tools/vent-room-v3-picture.mjs     writes docs/locked-rooms/vent-room-empty-v3.png (never over a file that exists)
 * The game paints v3 only on pickup day, after the board is down (pickup-guardian-board.js); the escape night keeps v2.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { chromePath } from "../tests/chrome-path.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "docs/locked-rooms/vent-room-empty-v2.png");
const out = join(root, "docs/locked-rooms/vent-room-empty-v3.png");
// Picture pixels (1280 x 830). BOARD: the board's box with its ink edge and a margin of plain wall (escape-art.js ideasBoard at
// VENT_ROOM.board, game x 210 to 520, y 50 to 250, its edge 4 wide). WALL: the plain wall rows above it, tiled down over it.
export const VENT_V3 = Object.freeze({ board: Object.freeze({ x0: 270, y0: 56, x1: 702, y1: 334 }), wall: Object.freeze({ y0: 2, y1: 54 }) });

if (existsSync(out)) {
  console.log("vent-room-empty-v3.png exists and is locked; a change needs Brian's yes and a new version name");
  process.exit(1);
}
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox"] });
const page = await browser.newPage();
const url = await page.evaluate(
  async (data, V) => {
    const img = new Image();
    img.src = data;
    await img.decode();
    const cv = document.createElement("canvas");
    cv.width = img.naturalWidth;
    cv.height = img.naturalHeight;
    const ctx = cv.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const B = V.board,
      w = B.x1 - B.x0,
      wall = ctx.getImageData(B.x0, V.wall.y0, w, V.wall.y1 - V.wall.y0);
    for (let y = B.y0; y < B.y1; y += wall.height) {
      const h = Math.min(wall.height, B.y1 - y);
      ctx.putImageData(wall, B.x0, y, 0, 0, w, h);
    }
    return cv.toDataURL("image/png");
  },
  "data:image/png;base64," + readFileSync(src).toString("base64"),
  VENT_V3,
);
await browser.close();
writeFileSync(out, Buffer.from(url.split(",")[1], "base64"));
console.log("wrote", out);
