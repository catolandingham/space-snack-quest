/**
 * The party hall v4 (Brian, 2026-12-05) is the locked v3 plus one cabinet door on the lower front of the snack bar.
 * docs/locked-rooms/hall_room_v4.py. Nothing else in the picture changes, and the door is not yellow.
 *   SSQ_PORT_OFFSET=2000 node tests/hall-cabinet.mjs
 */
import { startGame } from "./game-page.mjs";

// The door's stroke, inclusive picture pixels (hall_room_v4.py DOOR, grown by 1).
const BOX = { x0: 1133, y0: 760, x1: 1207, y1: 779 };

const g = await startGame({ port: 9964, name: "hall-cabinet" });
const { page, errors } = await g.open("?ch=1", { width: 1100, height: 800 });
const pic = await page.evaluate(async (BOX) => {
  const load = async (src) => {
    const im = new Image();
    im.src = src;
    await im.decode();
    const cv = document.createElement("canvas");
    cv.width = im.naturalWidth;
    cv.height = im.naturalHeight;
    const ctx = cv.getContext("2d");
    ctx.drawImage(im, 0, 0);
    return ctx.getImageData(0, 0, cv.width, cv.height);
  };
  await window.__ss.lockedReady;
  const v3 = await load("docs/locked-rooms/hall-room-empty-v3.png");
  const v4 = await load("docs/locked-rooms/hall-room-empty-v4.png");
  const at = (d, x, y) => {
    const i = (y * d.width + x) * 4;
    return [d.data[i], d.data[i + 1], d.data[i + 2]];
  };
  const yellow = (p) => p[0] > 200 && p[1] > 150 && p[2] < 120;
  let outside = 0;
  let inside = 0;
  let yellowNew = 0;
  let dark = 0;
  for (let y = 0; y < v3.height; y++) {
    for (let x = 0; x < v3.width; x++) {
      const a = at(v3, x, y);
      const b = at(v4, x, y);
      const same = a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
      const inBox = x >= BOX.x0 && x <= BOX.x1 && y >= BOX.y0 && y <= BOX.y1;
      if (!same && !inBox) outside++;
      if (!same && inBox) inside++;
      if (!same && yellow(b)) yellowNew++;
      if (inBox && b[0] + b[1] + b[2] < 180) dark++;
    }
  }
  const fake = new Image();
  let used = window.SSQ.nightPicture("hall", fake);
  for (let k = 0; k < 40 && used === fake; k++) {
    await new Promise((r) => setTimeout(r, 50));
    used = window.SSQ.nightPicture("hall", fake);
  }
  window.__ss.paintLocked("hall");
  const canvas = document.querySelector("canvas");
  const w = canvas.width;
  const h = canvas.height;
  const game = canvas.getContext("2d").getImageData(0, 0, w, h).data;
  const ref = document.createElement("canvas");
  ref.width = w;
  ref.height = h;
  ref.getContext("2d").drawImage(await (async () => {
    const im = new Image();
    im.src = "docs/locked-rooms/hall-room-empty-v4.png";
    await im.decode();
    return im;
  })(), 0, 0, w, h);
  const want = ref.getContext("2d").getImageData(0, 0, w, h).data;
  let bad = 0;
  for (let i = 0; i < want.length; i += 4) {
    if (Math.abs(want[i] - game[i]) > 18 || Math.abs(want[i + 1] - game[i + 1]) > 18 || Math.abs(want[i + 2] - game[i + 2]) > 18) bad++;
  }
  return {
    size: [v4.width, v4.height],
    outside,
    inside,
    yellowNew,
    dark,
    swapped: used !== fake ? used.src.split("/").pop() : "",
    bad,
    total: want.length / 4,
  };
}, BOX);
g.check("v4 is the same size as the locked hall", pic.size.join("x") === "1280x830", pic.size);
g.check("v4 matches v3 everywhere outside the cabinet door", pic.outside === 0, pic.outside);
g.check("the cabinet door is painted on the lower front of the snack bar", pic.inside > 200 && pic.dark > 40, pic);
g.check("the cabinet door adds no yellow", pic.yellowNew === 0, pic.yellowNew);
g.check("the empty hall the game draws is the v4 picture", pic.swapped.startsWith("hall-room-empty-v4.png") && pic.bad / pic.total <= 0.02, pic);
g.check("no page errors", errors.length === 0, errors);
await g.finish("hall-cabinet");
