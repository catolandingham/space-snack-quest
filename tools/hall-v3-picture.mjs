/**
 * The party hall v3, locked on Brian's yes 2026-11-29 ("Yes to office and hall v3"; round 9, fix 37, 2026-11-28: the speaker's sound waves "))"
 * are painted into the locked hall picture v2, so they show even when no music plays). Made the way office v3 was: by
 * editing a copy of the locked docs/locked-rooms/hall-room-empty-v2.png (hall_room.py needs a speaker sprite that is in
 * no repository). Only the waves go: the wall right of the speaker is painted in the wall's own colour, and the
 * speaker's right mounting stub is drawn back as a mirror of its left one. Nothing else in the picture changes.
 *   node tools/hall-v3-picture.mjs     writes docs/picture-candidates/hall-room-empty-v3.png and hall-v2-vs-v3.jpg
 * The locked copy is docs/locked-rooms/hall-room-empty-v3.png (manifest.json, README.md); this tool never writes
 * there. Rerunning it only makes a candidate to compare, and a changed hall needs Brian's yes as a new version.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { chromePath } from "../tests/chrome-path.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "docs/locked-rooms/hall-room-empty-v2.png");
const out = join(root, "docs/picture-candidates/hall-room-empty-v3.png");
const cmp = join(root, "docs/picture-candidates/hall-v2-vs-v3.jpg");
// Picture pixels (1280 x 830): the waves right of the speaker, the speaker's left stub, and where its right stub goes.
export const HALL_V3 = { waves: { x0: 934, x1: 962, y0: 134, y1: 182 }, leftStub: { x0: 876, x1: 888, y0: 154, y1: 172 }, rightStub: { x0: 932 }, wallAt: { x: 975, y: 158 } };

const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox"] });
const page = await browser.newPage();
const data = "data:image/png;base64," + readFileSync(src).toString("base64");
const res = await page.evaluate(
  async (data, H) => {
    const img = new Image();
    img.src = data;
    await img.decode();
    const cv = document.createElement("canvas");
    cv.width = img.naturalWidth;
    cv.height = img.naturalHeight;
    const ctx = cv.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const before = cv.toDataURL("image/png");
    const px = (x, y) => ctx.getImageData(x, y, 1, 1).data;
    // the wall's colour, an average of a small patch clear of everything
    const patch = ctx.getImageData(H.wallAt.x - 4, H.wallAt.y - 4, 8, 8).data;
    const wall = [0, 1, 2].map((c) => {
      let s = 0;
      for (let i = c; i < patch.length; i += 4) s += patch[i];
      return Math.round(s / (patch.length / 4));
    });
    // the left stub, as it is drawn (its dark pixels), to mirror on the right
    const W = H.waves,
      L = H.leftStub,
      stub = ctx.getImageData(L.x0, L.y0, L.x1 - L.x0, L.y1 - L.y0);
    // where the speaker's box ends on the right: the first wall-coloured column right of its middle, on the stub's row
    ctx.fillStyle = `rgb(${wall.join(",")})`;
    ctx.fillRect(W.x0, W.y0, W.x1 - W.x0, W.y1 - W.y0);
    // the stub: the left one's dark pixels, mirrored, starting at the box's right edge
    const w = L.x1 - L.x0,
      h = L.y1 - L.y0,
      sd = stub.data,
      dark = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        sd[i] + sd[i + 1] + sd[i + 2] < 300 && dark.push({ x, y, c: [sd[i], sd[i + 1], sd[i + 2]] });
      }
    const minX = Math.min(...dark.map((d) => d.x)),
      maxX = Math.max(...dark.map((d) => d.x));
    for (const d of dark) {
      ctx.fillStyle = `rgb(${d.c.join(",")})`;
      ctx.fillRect(H.rightStub.x0 + (maxX - d.x), L.y0 + d.y, 1, 1);
    }
    // left over: any dark pixel in the waves' box after the stub (there must be only the stub's)
    const left = ctx.getImageData(W.x0, W.y0, W.x1 - W.x0, W.y1 - W.y0).data;
    let darkLeft = 0;
    for (let i = 0; i < left.length; i += 4) left[i] + left[i + 1] + left[i + 2] < 300 && darkLeft++;
    // the comparison: v2 and v3 side by side, the speaker corner zoomed
    const cmpCv = document.createElement("canvas");
    cmpCv.width = 1200;
    cmpCv.height = 330;
    const c2 = cmpCv.getContext("2d");
    c2.fillStyle = "#fff";
    c2.fillRect(0, 0, 1200, 330);
    const b = new Image();
    b.src = before;
    await b.decode();
    for (const [i, im] of [b, cv].entries()) {
      c2.drawImage(im, 0, 0, 1280, 830, i * 600 + 5, 5, 300, 195);
      c2.drawImage(im, 840, 110, 160, 90, i * 600 + 310, 5, 285, 160);
      c2.fillStyle = "#1e2430";
      c2.font = "bold 22px sans-serif";
      c2.fillText(i ? "v3 (proposed): no waves" : "v2 (locked): waves painted in", i * 600 + 10, 240);
    }
    return { png: cv.toDataURL("image/png"), jpg: cmpCv.toDataURL("image/jpeg", 0.85), wall, stubPixels: dark.length, stubSpan: [minX, maxX], darkLeft, px: Array.from(px(940, 150)) };
  },
  data,
  HALL_V3,
);
await browser.close();
writeFileSync(out, Buffer.from(res.png.split(",")[1], "base64"));
writeFileSync(cmp, Buffer.from(res.jpg.split(",")[1], "base64"));
console.log(JSON.stringify({ wall: res.wall, stubPixels: res.stubPixels, stubSpan: res.stubSpan, darkLeft: res.darkLeft }));
