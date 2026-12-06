/**
 * Traces the crooked photo on the hallway's photo wall from the locked picture's own pixels (docs/locked-rooms/hallway-room-empty-v7.png,
 * 1280 x 830): the dark frame line of the one tilted frame, found by flood fill from a seed on it, inside a search box round the spot
 * where it hangs. Returns its box in game positions (960 x 640: x * 0.75, y * 830/640 scaled the other way, 640 / 830).
 * Not a suite (tests/data/ is not run). Used by tests/egg-drawing.mjs, which taps this box and not the code's constant.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "../game-page.mjs";

export async function traceHallwayPhoto(page) {
  const b64 = readFileSync(join(root, "docs", "locked-rooms", "hallway-room-empty-v7.png")).toString("base64");
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();
    const W = img.naturalWidth,
      H = img.naturalHeight,
      c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const x = c.getContext("2d");
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, W, H).data;
    const dark = (px, py) => {
      const i = (py * W + px) * 4;
      return d[i] < 90 && d[i + 1] < 90 && d[i + 2] < 110;
    };
    // search box round the crooked frame (picture pixels); its neighbours' straight frames are fenced off by a gap of cream wall
    const SX0 = 822, SX1 = 872, SY0 = 171, SY1 = 212;
    // the frame's own dark pixels: the connected dark region that is not axis-aligned: seed from the most tilted point, the top-left corner area
    const seen = new Set(),
      pts = [];
    let seed = null;
    for (let py = SY0; py < SY1 && !seed; py++) for (let px = SX0; px < SX1; px++) if (dark(px, py)) { seed = [px, py]; break; }
    if (!seed) return null;
    const st = [seed];
    while (st.length) {
      const [px, py] = st.pop(),
        k = py * W + px;
      if (seen.has(k) || px < SX0 || px >= SX1 || py < SY0 || py >= SY1 || !dark(px, py)) continue;
      seen.add(k);
      pts.push([px, py]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) st.push([px + dx, py + dy]);
    }
    const xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    const px0 = Math.min(...xs), px1 = Math.max(...xs) + 1, py0 = Math.min(...ys), py1 = Math.max(...ys) + 1;
    return { picture: { x0: px0, y0: py0, x1: px1, y1: py1, n: pts.length }, game: { x0: px0 * 0.75, x1: px1 * 0.75, y0: (py0 * 640) / H, y1: (py1 * 640) / H } };
  }, b64);
}
