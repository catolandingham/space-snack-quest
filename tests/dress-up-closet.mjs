/**
 * The dress-up closet (Brian 2026-12-06 and 2026-12-07).
 *   - Seventeen pieces. The yellow boots are back (the one yellow thing). Scarf, tutu, shorts and Groucho glasses stay out.
 *   - Nothing is required. The meter is the share of his fur covered (party-fur.js; tests/fur-percent.mjs checks
 *     the edges). A stack on one spot adds up to the whole spot at most. The dress on the body or the legs covers
 *     both of those spots. On the head or the face it covers only that spot.
 *   - Pieces stack: the first one stays, the next one goes on top. Dragging a piece off takes the top one.
 *   - No yellow on the screen except the boots.
 *   - Portrait and landscape phones fit every piece, each one big enough to grab.
 *   - ?beat=party:P5&dress=1 opens the dress-up itself.
 *   node tests/dress-up-closet.mjs
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";
// pictures go to SSQ_SHOTS, or a temp folder (the Cursor machine used /opt/cursor/artifacts)
const SHOTS = process.env.SSQ_SHOTS || "/tmp/ssq-dress-up-shots";
mkdirSync(SHOTS, { recursive: true });

const art = await import(join(root, "src", "modules", "party-art.js"));
const dress = await import(join(root, "src", "modules", "dress-up.js"));
const outfitMod = await import(join(root, "src", "modules", "party-outfit.js"));

const IDS = ["beanie", "tophat", "frog", "stache", "shades", "snorkel", "patch", "bow", "shirt", "dress", "pants", "flippers", "slippers", "boots", "cape", "cone", "boxers"];
const g = await startGame({ port: 19177, name: "dress-up-closet" });
const OUT = join(root, "tests", "out", "dress-up");
mkdirSync(OUT, { recursive: true });

g.check("the closet is the 17 pieces, in order", art.PIECES.map((p) => p.id).join(",") === IDS.join(","));
g.check("scarf, tutu, shorts and Groucho glasses are not in the closet", ["scarf", "tutu", "shorts", "groucho"].every((id) => !art.PIECES.some((p) => p.id === id)));

// ---------- the meter and the stacking, with no browser ----------
{
  const none = dress.newOutfit();
  g.check("a bare Squatch is not disguised at all", dress.meter(none) === 0);
  const head = dress.wear(dress.newOutfit(), "beanie", "head");
  dress.wear(head, "tophat", "head");
  g.check("two pieces on one spot still fill only that spot's share (20%)", dress.meter(head) === 0.2 && head.head.join(",") === "beanie,tophat");
  const any = dress.newOutfit();
  dress.wear(any, "frog", "head");
  dress.wear(any, "patch", "face");
  dress.wear(any, "pants", "body");
  dress.wear(any, "slippers", "legs");
  g.check("four pieces and no shirt are disguised enough (frog, patch, pants on his body, slippers: 78%)", dress.meter(any) === 0.78 && dress.enough(any) && !dress.worn(any, "shirt"));
  const spanned = dress.newOutfit();
  dress.wear(spanned, "beanie", "head");
  dress.wear(spanned, "stache", "face");
  dress.wear(spanned, "dress", "body");
  g.check("the dress on his body also covers his legs, so three pieces are disguised enough (90%)", dress.meter(spanned) === 0.9 && dress.enough(spanned) && spanned.legs.length === 0 && art.spotCovered(spanned, "legs") && art.spotCovered(spanned, "body"));
  const silly = dress.newOutfit();
  dress.wear(silly, "dress", "head");
  g.check("the dress on his head covers only his head", dress.meter(silly) === 0.2 && !art.spotCovered(silly, "body") && !art.spotCovered(silly, "legs"));
  const face = art.squatchFace();
  const patchAt = art.wornSpot("patch", "face");
  const snorkAt = art.wornSpot("snorkel", "face");
  const stacheAt = art.wornSpot("stache", "face");
  g.check("the patch oval is centred on one eye, at the same height as both eyes", Math.abs(patchAt.x + patchAt.w * 0.16 - face.eyeX) < 0.05 && Math.abs(patchAt.y - face.eyeY) < 0.05);
  g.check("each snorkel lens is centred on an eye", Math.abs(snorkAt.y - face.eyeY) < 0.05 && Math.abs(snorkAt.w * 0.2 - face.eyeX) < 0.05);
  // The worn mustache is the option-4 cut-out, not a canvas path. An eye is 3 wide.
  const png = readFileSync(join(root, art.STACHE_SPRITE));
  const spriteW = png.readUInt32BE(16),
    spriteH = png.readUInt32BE(20),
    spriteColor = png[25];
  g.check(
    "the mustache sprite is a trimmed transparent png of the option-4 cut-out",
    png[0] === 0x89 && png.toString("ascii", 1, 4) === "PNG" && spriteColor === 6 && spriteW > 150 && spriteH > 40 && spriteH < spriteW * 0.6 && Math.abs(spriteH / spriteW - art.STACHE_ASPECT) < 0.02,
    { spriteW, spriteH, spriteColor },
  );
  const lay = art.stacheLayout(stacheAt.w);
  const stacheTop = stacheAt.y + lay.top;
  const stacheBar = stacheAt.y + lay.barY;
  const eyeWide = face.eyeR * 2;
  const eyeBottom = face.eyeY + face.eyeR;
  g.check(
    "the worn mustache sprite's tips sit just under his eyes at the peach edge, and its middle sits over the smile",
    lay.thick >= 1.5 &&
      lay.thick <= 3.5 &&
      stacheAt.w >= 16 &&
      stacheAt.w <= 20 &&
      stacheBar > face.mouthY - 0.2 &&
      stacheBar < face.mouthY + 2.4 &&
      stacheTop > eyeBottom + 0.2 &&
      stacheTop < eyeBottom + 0.7 &&
      stacheAt.w / 2 >= 8 &&
      stacheAt.w / 2 <= 10,
    { w: stacheAt.w, thick: lay.thick, eyeWide, top: stacheTop, bar: stacheBar, eyeBottom, mouth: face.mouthY },
  );
  const frogAt = art.wornSpot("frog", "face");
  const frogLay = art.frogLayout(frogAt.w);
  const frogEyeY = frogAt.y + frogLay.eyeY;
  g.check(
    "the frog mask's bulgy eyes sit just above his own",
    frogEyeY < face.eyeY && frogEyeY > face.eyeY - 1.6 && Math.abs(frogLay.eyeX - face.eyeX) < 0.4,
    { frogEyeY, his: face.eyeY, eyeX: frogLay.eyeX },
  );
  const capePiece = art.PIECES.find((q) => q.id === "cape");
  const conePiece = art.PIECES.find((q) => q.id === "cone");
  const boxPiece = art.PIECES.find((q) => q.id === "boxers");
  const capeAt = art.wornSpot("cape", "body");
  const coneAt = art.wornSpot("cone", "head");
  const boxAt = art.wornSpot("boxers", "head");
  const capeH = capeAt.w * capePiece.h;
  const coneH = coneAt.w * conePiece.h;
  const boxH = boxAt.w * boxPiece.h;
  g.check(
    "the cape on his body starts at the shoulders, hangs past his feet, and is wider than he is",
    capeAt.y - capeH / 2 < -20 && capeAt.y + capeH / 2 > 2 && capeAt.w > 30,
  );
  g.check(
    "the traffic cone sits point-up on his head, narrower than his head",
    coneAt.y + coneH / 2 > -48 && coneAt.y + coneH / 2 < -40 && coneAt.y - coneH / 2 < -58 && coneAt.w < 22,
  );
  g.check(
    "boxers flip upside down only on his head, legs above the crown and the waistband on the forehead",
    art.pieceTurn("boxers", "head") === Math.PI &&
      ["legs", "body", "face"].every((s) => art.pieceTurn("boxers", s) === 0) &&
      art.pieceTurn("cape", "head") === 0 &&
      boxAt.y - boxH / 2 < -49 &&
      boxAt.y + boxH / 2 < -34 &&
      boxAt.y + boxH / 2 > -42,
  );
  const layered = dress.newOutfit();
  dress.wear(layered, "shirt", "body");
  dress.wear(layered, "pants", "legs");
  dress.wear(layered, "dress", "body");
  dress.wear(layered, "flippers", "legs");
  g.check(
    "later pieces stay on top, and the first ones stay on him",
    layered.order.join(",") === "shirt,pants,dress,flippers" && layered.body.join(",") === "shirt,dress" && layered.legs.join(",") === "pants,flippers",
  );
  dress.wear(layered, "beanie", "head");
  dress.wear(layered, "stache", "face");
  // drag the top piece off his head and drop it back in the closet
  const L = dress.layout(375, 812);
  const st = { outfit: dress.newOutfit(), drag: null, pop: null };
  const put = (id, spot) => {
    const slot = L.slots.find((s) => s.id === id);
    dress.pointer(st, L, "down", slot.x, slot.y);
    dress.pointer(st, L, "move", dress.spotAt(L, spot).x, dress.spotAt(L, spot).y);
    return dress.pointer(st, L, "up", dress.spotAt(L, spot).x, dress.spotAt(L, spot).y);
  };
  put("beanie", "head");
  put("tophat", "head");
  const headAt = dress.spotAt(L, "head");
  dress.pointer(st, L, "down", headAt.x, headAt.y);
  const back = dress.pointer(st, L, "up", L.closet.x0 + 20, L.closet.y0 + 30);
  g.check("dragging the top piece back to the closet leaves the one underneath", back === "back" && st.outfit.head.join(",") === "beanie" && !dress.worn(st.outfit, "tophat"));
  const feet = { outfit: dress.newOutfit(), drag: null, pop: null };
  dress.wear(feet.outfit, "shirt", "body");
  dress.wear(feet.outfit, "flippers", "legs");
  const legsAt = dress.spotAt(L, "legs");
  dress.pointer(feet, L, "down", legsAt.x, legsAt.y);
  g.check("a tap on his feet lifts the feet piece, not the body piece", feet.drag && feet.drag.id === "flippers" && feet.outfit.body.join(",") === "shirt", feet.drag && feet.drag.id);
  const pk = { outfit: { head: ["beanie", "tophat"], face: "", body: "", legs: "", order: ["beanie", "tophat"] }, lostPieces: [], lostIds: [], flying: [], fallen: [] };
  outfitMod.knockOff(pk, "head", { x: 100, y: 200, f: 1 }, 3, "floor");
  g.check("knocking a stack flies the top piece and leaves the one under it", pk.flying[0].id === "tophat" && !pk.lostPieces.includes("head") && pk.lostIds.includes("tophat") && outfitMod.wornNow(pk).head === "beanie" && outfitMod.partyWornLayers(pk).head.join(",") === "beanie");
  outfitMod.knockOff(pk, "head", { x: 100, y: 200, f: 1 }, 3, "floor");
  g.check("the last piece on a spot still clears that spot", pk.lostPieces.includes("head") && outfitMod.wornNow(pk).head === "");
  // feet pieces and the dress still read as a whole disguise for the party (no fur)
  const party = { outfit: layered, lostPieces: [] };
  g.check("a stacked outfit with every spot covered does not show fur", outfitMod.furShows(party) === false && outfitMod.bootsOnFeet(outfitMod.partyWornLayers(party)));
  party.lostPieces = ["head"];
  const bareHead = dress.newOutfit();
  bareHead.head = ["beanie"];
  bareHead.face = ["stache"];
  bareHead.body = ["shirt"];
  bareHead.legs = ["pants"];
  // The disguise is a share of his fur (party-fur.js): this costume is 90%; its hat gone leaves 70% (still enough),
  // its shirt gone leaves 55% (fur shows). tests/fur-percent.mjs checks the edges.
  g.check("losing the hat from a 90% costume leaves him disguised enough", outfitMod.furShows({ outfit: bareHead, lostPieces: ["head"] }) === false);
  g.check("losing the shirt shows fur again", outfitMod.furShows({ outfit: bareHead, lostPieces: ["body"] }) === true);
}

// ---------- the shelves fit a phone, portrait and landscape ----------
const sizes = [
  [375, 812],
  [390, 844],
  [812, 375],
  [667, 375],
  [844, 390],
  [1100, 800],
];
const fit = sizes.map(([w, h]) => {
  const L = dress.layout(w, h);
  const grabs = L.slots.map((s) => ({ id: s.id, x: s.x, y: s.y, r: s.w * 0.6, w: s.w }));
  let overlap = "";
  for (let i = 0; i < grabs.length; i++)
    for (let j = i + 1; j < grabs.length; j++) {
      const a = grabs[i],
        b = grabs[j];
      if (Math.abs(a.x - b.x) < a.r + b.r - 1 && Math.abs(a.y - b.y) < a.r + b.r - 1) overlap = a.id + "+" + b.id;
    }
  const small = grabs.filter((s) => s.w * 1.2 < 44).map((s) => s.id);
  const outside = L.slots.filter((s) => s.x < L.closet.x0 || s.x > L.closet.x1 || s.y < L.closet.y0 || s.y > L.closet.y1).map((s) => s.id);
  return {
    w,
    h,
    cols: L.cols,
    rows: L.rows,
    n: L.slots.length,
    overlap,
    small,
    outside,
    squatchClear: L.sq.x > L.closet.x1,
    goOnScreen: L.go.y + L.go.h <= h && L.go.x >= 0,
  };
});
g.check(
  "portrait is 2 columns and landscape is 4, and all 17 pieces are on the shelves",
  fit.every((f) => f.n === 17 && f.cols === (f.h > f.w ? 2 : 4) && f.rows === Math.ceil(17 / f.cols)),
  fit.map((f) => [f.w, f.h, f.cols, f.rows]),
);
g.check(
  "every piece is a 44px grab, inside the closet, not on its neighbour, and Squatch and GO stay on screen",
  fit.every((f) => !f.overlap && !f.small.length && !f.outside.length && f.squatchClear && f.goOnScreen),
  fit.filter((f) => f.overlap || f.small.length || f.outside.length || !f.squatchClear || !f.goOnScreen),
);

// ---------- on the phone: no yellow, the link opens the dress-up, the new pieces are really drawn ----------
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const LAND = { width: 812, height: 375, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
async function yellowScan(page) {
  return page.evaluate(() => {
    const c = document.querySelector('canvas[aria-label="dress-up"]');
    if (!c) return { missing: true };
    const ctx = c.getContext("2d"),
      data = ctx.getImageData(0, 0, c.width, c.height).data,
      k = c.width / c.clientWidth,
      d = window.SSQ.beat("ch1-party").dressTargets(),
      boots = d && d.pieces.find((p) => p.id === "boots"),
      worn = d && Object.values(d.stacks).some((s) => s.includes("boots"));
    const onBoots = (px, py) => {
      const x = px / k,
        y = py / k;
      if (boots && Math.abs(x - boots.x) < boots.w * 0.7 && Math.abs(y - boots.y) < boots.w * 0.65) return true;
      if (worn) {
        for (const name of ["head", "face", "body", "legs"]) {
          if (!d.stacks[name].includes("boots")) continue;
          const s = d.spots[name];
          if (Math.abs(x - s.x) < 70 && Math.abs(y - s.y) < 80) return true;
        }
      }
      return false;
    };
    let inside = 0;
    const outside = [];
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2],
        a = data[i + 3];
      if (!(a > 180 && r > 200 && g > 160 && b < 140 && g > b + 60 && r > g * 0.85 && r - b > 80)) continue;
      const px = (i / 4) % c.width,
        py = Math.floor(i / 4 / c.width);
      if (onBoots(px, py)) inside++;
      else if (outside.length < 6) outside.push([Math.round(px), Math.round(py), r, g, b]);
    }
    return { inside, outside };
  });
}
async function openDress(viewport) {
  const o = await g.open("?beat=party:P5&dress=1", viewport);
  await sleep(900);
  await o.page.waitForFunction(() => document.querySelector('canvas[aria-label="dress-up"]'), { timeout: 8000 });
  return o;
}

{
  const { page, errors } = await openDress(PHONE);
  const sprite = await page.evaluate(
    (src) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
        img.onerror = () => reject(new Error("mustache sprite did not load"));
        img.src = src;
      }),
    art.STACHE_SPRITE,
  );
  g.check("the closet loads the mustache sprite", sprite.w > 150 && sprite.h > 40 && Math.abs(sprite.h / sprite.w - art.STACHE_ASPECT) < 0.02, sprite);
  await sleep(80);
  const d = await page.evaluate(() => window.SSQ.beat("ch1-party").dressTargets());
  g.check("?dress=1 opens the dress-up with all 17 pieces on the shelves", !!d && d.pieces.length === 17 && d.pieces.map((p) => p.id).join(",") === IDS.join(","), d && d.pieces.map((p) => p.id));
  const emptyYellow = await yellowScan(page);
  g.check("the only yellow in the closet is the boots", emptyYellow.inside > 40 && emptyYellow.outside.length === 0, emptyYellow);
  // each new piece puts its own colour on its shelf
  const colours = await page.evaluate((ids) => {
    const c = document.querySelector('canvas[aria-label="dress-up"]'),
      ctx = c.getContext("2d"),
      k = c.width / c.clientWidth,
      d = window.SSQ.beat("ch1-party").dressTargets();
    const count = (piece, want) => {
      let n = 0;
      const x0 = Math.max(0, Math.round((piece.x - piece.w * 0.5) * k)),
        y0 = Math.max(0, Math.round((piece.y - piece.w * 0.55) * k)),
        x1 = Math.min(c.width, Math.round((piece.x + piece.w * 0.5) * k)),
        y1 = Math.min(c.height, Math.round((piece.y + piece.w * 0.55) * k));
      const data = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i],
          g = data[i + 1],
          b = data[i + 2];
        want(r, g, b) && n++;
      }
      return n;
    };
    const piece = (id) => d.pieces.find((p) => p.id === id);
    return {
      bow: count(piece("bow"), (r, g, b) => r > 180 && g < 90 && b < 90),
      stache: count(piece("stache"), (r, g, b) => r > 50 && r < 130 && g > 25 && g < 90 && b < 55 && r > g && g > b),
      frog: count(piece("frog"), (r, g, b) => g > 150 && r < 140 && b < 160 && g > r + 40),
      pants: count(piece("pants"), (r, g, b) => b > 180 && r < 90 && g < 160),
      dress: count(piece("dress"), (r, g, b) => r > 200 && b > 120 && g < 140),
      beanie: count(piece("beanie"), (r, g, b) => b > 180 && r < 100),
      flippers: count(piece("flippers"), (r, g, b) => g > 150 && b > 150 && r < 120),
      slippers: count(piece("slippers"), (r, g, b) => r > 200 && b > 140 && g > 80 && g < 180),
      snorkel: count(piece("snorkel"), (r, g, b) => b > 150 && g > 80 && r < 90),
      patch: count(piece("patch"), (r, g, b) => r < 45 && g < 50 && b < 60),
      cape: count(piece("cape"), (r, g, b) => r > 180 && g < 90 && b < 100),
      cone: count(piece("cone"), (r, g, b) => r > 180 && g > 60 && g < 140 && b < 50),
      boxers: count(piece("boxers"), (r, g, b) => b > 180 && g > 140 && r > 80 && r < 180),
    };
  }, IDS);
  g.check(
    "the bow is red, the mustache is the brown cut-out, and each new piece is drawn in its own colour",
    Object.values(colours).every((n) => n > 12),
    colours,
  );
  await page.screenshot({ path: join(OUT, "phone-empty.png") });
  await page.screenshot({ path: SHOTS + "/dress-up-after-phone-empty.png" });
  const clipOf = async (box) => {
    const x = Math.max(0, Math.round(box.x)),
      y = Math.max(0, Math.round(box.y));
    const b = { x, y, width: Math.max(20, Math.min(Math.round(box.w), 375 - x)), height: Math.max(20, Math.min(Math.round(box.h), 812 - y)) };
    return page.screenshot({ path: box.path, clip: b });
  };
  const drag = async (a, b) => {
    await page.touchscreen.touchStart(a.x, a.y);
    for (let k = 1; k <= 6; k++) {
      await page.touchscreen.touchMove(a.x + ((b.x - a.x) * k) / 6, a.y + ((b.y - a.y) * k) / 6);
      await sleep(15);
    }
    await page.touchscreen.touchEnd();
    await sleep(200);
  };
  for (const id of ["boots", "patch", "frog", "snorkel", "stache", "cape", "cone", "boxers"]) {
    const slot = await page.evaluate((id) => {
      const p = window.SSQ.beat("ch1-party").dressTargets().pieces.find((q) => q.id === id);
      return { x: p.x - p.w * 0.65, y: p.y - p.w * 0.7, w: p.w * 1.3, h: p.w * 1.4 };
    }, id);
    await clipOf({ ...slot, path: `${SHOTS}/piece-${id}-closet.png` });
  }
  const faceAt = async () =>
    page.evaluate(() => {
      const c = document.querySelector('canvas[aria-label="dress-up"]'),
        ctx = c.getContext("2d"),
        k = c.width / c.clientWidth,
        d = window.SSQ.beat("ch1-party").dressTargets(),
        head = 15,
        P = -7 - 14 - head * 0.75,
        eyeX = head * 0.27,
        eyeY = P + head * 0.12,
        mouthY = P + head * 0.38,
        px = (ux, uy) => {
          const x = (d.sq.x + ux * d.sq.scale) * k,
            y = (d.sq.y + uy * d.sq.scale) * k,
            data = ctx.getImageData(Math.max(0, Math.round(x)), Math.max(0, Math.round(y)), 1, 1).data;
          return [data[0], data[1], data[2]];
        };
      return {
        cover: px(eyeX, eyeY + 2.2),
        clear: px(-eyeX, eyeY + 2.2),
        leftEye: px(-eyeX, eyeY),
        rightEye: px(eyeX, eyeY),
        strap: px(-10, eyeY),
        mouth: px(0, mouthY + 0.3),
        brow: px(0, eyeY + 1.5),
        tube: px(9.6, eyeY - 3.5),
      };
    });
  const dark = (c) => c[0] < 70 && c[1] < 80 && c[2] < 90;
  const peach = (c) => c[0] > 190 && c[1] > 140 && c[2] > 110;
  const lens = (c) => c[2] > 200 && c[1] > 190 && c[0] > 170;
  const blue = (c) => c[2] > 120 && c[0] < 80 && c[1] > 60;
  const squatchBox = () =>
    page.evaluate(() => {
      const d = window.SSQ.beat("ch1-party").dressTargets(),
        s = d.sq.scale;
      return { x: d.sq.x - 24 * s, y: d.sq.y - 56 * s, w: 48 * s, h: 64 * s };
    });
  // one piece at a time, on the spot where it should read, then back to the closet
  for (const [id, spot] of [
    ["patch", "face"],
    ["snorkel", "face"],
    ["stache", "face"],
    ["frog", "face"],
    ["boots", "legs"],
    ["cape", "body"],
    ["cone", "head"],
    ["boxers", "head"],
  ]) {
    let now = await page.evaluate(() => window.SSQ.beat("ch1-party").dressTargets());
    await drag(now.pieces.find((p) => p.id === id), now.spots[spot]);
    await sleep(150);
    const worn = await squatchBox();
    await clipOf({ ...worn, path: `${SHOTS}/piece-${id}-worn.png` });
    if (id === "patch" || id === "snorkel" || id === "stache") {
      const face = await faceAt();
      if (id === "patch") g.check("the eye patch covers one eye and the strap crosses the head; the other eye stays clear", dark(face.cover) && dark(face.strap) && peach(face.clear), face);
      if (id === "snorkel") g.check("the snorkel lenses cover both eyes and the tube is up one side", lens(face.leftEye) && lens(face.rightEye) && blue(face.tube), face);
      if (id === "stache") {
        const span = await page.evaluate(() => {
          const c = document.querySelector('canvas[aria-label="dress-up"]'),
            ctx = c.getContext("2d"),
            k = c.width / c.clientWidth,
            d = window.SSQ.beat("ch1-party").dressTargets(),
            head = 15,
            P = -7 - 14 - head * 0.75,
            mouthY = P + head * 0.38,
            at = (ux, uy) => {
              const x = Math.round((d.sq.x + ux * d.sq.scale) * k),
                y = Math.round((d.sq.y + uy * d.sq.scale) * k),
                p = ctx.getImageData(x, y, 1, 1).data;
              return [p[0], p[1], p[2]];
            },
            // The cut-out: brown fill or its dark outline. His fur is warmer (red well above green), so it does not count.
            stache = (p) => {
              const lum = (p[0] + p[1] + p[2]) / 3;
              return lum > 22 && lum < 110 && p[0] < 115 && Math.abs(p[0] - p[1]) < 30 && Math.abs(p[1] - p[2]) < 28 && p[0] + 8 >= p[1];
            },
            peachAt = (p) => p[0] > 190 && p[1] > 140 && p[2] > 110,
            measure = (() => {
              const lobe = (ux) => {
                let run = 0,
                  best = 0;
                for (let dy = -3.4; dy <= 3.6; dy += 0.12) {
                  if (stache(at(ux, mouthY + dy))) {
                    run += 0.12;
                    if (run > best) best = run;
                  } else run = 0;
                }
                return best;
              };
              const best = Math.max(lobe(-3.4), lobe(3.4));
              const curl = (ux) => {
                for (let dy = -2.8; dy <= 2.8; dy += 0.25) if (stache(at(ux, mouthY + dy))) return true;
                return false;
              };
              let peachUnder = false;
              // The smile shows through the centre notch, just under the join, not under the hanging lobes.
              for (const dy of [0.15, 0.45, 0.8, 1.15]) {
                if (peachAt(at(0, mouthY + dy))) peachUnder = true;
              }
              return { thick: best, leftCurl: curl(-8.2), rightCurl: curl(8.2), peachUnder };
            })();
          const underEye = (ux) => {
            const eyeY = P + head * 0.12;
            return at(ux, eyeY + 2.2);
          };
          return { ...measure, underLeft: underEye(-4), underRight: underEye(4), nose: underEye(0) };
        });
        g.check(
          "the mustache sprite is thick over the smile, the curls reach the peach edge, the smile still shows, and the eyes stay clear",
          span.thick > 2.4 && span.thick < 6.5 && span.leftCurl && span.rightCurl && span.peachUnder && peach(face.brow),
          { face, span },
        );
        const faceBox = await page.evaluate(() => {
          const d = window.SSQ.beat("ch1-party").dressTargets(),
            s = d.sq.scale;
          return { x: d.sq.x - 20 * s, y: d.sq.y - 52 * s, w: 40 * s, h: 30 * s };
        });
        await clipOf({ ...faceBox, path: SHOTS + "/piece-stache-face.png" });
      }
    }
    if (id === "frog") {
      const white = (c) => c && c[0] > 220 && c[1] > 220 && c[2] > 210;
      const green = (c) => c && c[1] > 140 && c[0] < 160 && c[2] < 170 && c[1] > c[0] + 30;
      const strapGreen = (c) => c && c[1] > 70 && c[1] > c[0] + 20 && c[2] < 120 && c[0] < 90;
      const frogAt = art.wornSpot("frog", "face");
      const lay = art.frogLayout(frogAt.w);
      const colours = await page.evaluate(({ ex, ey, cheekY }) => {
        const c = document.querySelector('canvas[aria-label="dress-up"]'),
          ctx = c.getContext("2d"),
          k = c.width / c.clientWidth,
          d = window.SSQ.beat("ch1-party").dressTargets(),
          px = (ux, uy) => {
            const hits = [];
            for (const dx of [-0.4, 0, 0.4])
              for (const dy of [-0.4, 0, 0.4]) {
                const x = Math.round((d.sq.x + (ux + dx) * d.sq.scale) * k),
                  y = Math.round((d.sq.y + (uy + dy) * d.sq.scale) * k),
                  p = ctx.getImageData(x, y, 1, 1).data;
                hits.push([p[0], p[1], p[2]]);
              }
            return hits;
          };
        return { white: px(ex + 1.4, ey), pupil: px(ex, ey), cheek: px(0, cheekY), strap: px(-8, ey) };
      }, { ex: lay.eyeX, ey: frogAt.y + lay.eyeY, cheekY: frogAt.y + lay.h * 0.16 });
      g.check(
        "the frog mask covers his face: white eyes, black pupils, a green cheek, and the strap out to the side",
        colours.white.some(white) && colours.pupil.some(dark) && colours.cheek.some(green) && colours.strap.some(strapGreen),
        colours,
      );
    }
    if (id === "boxers") {
        const purple = (c) => c && c[2] > 170 && c[0] < 160 && c[1] < 150 && c[2] > c[0] + 40;
        const cloth = (c) => c && c[2] > 190 && c[1] > 140 && c[0] > 60 && c[0] < 200;
        const hh = art.wornSpot("boxers", "head");
        const leg = art.wornSpot("boxers", "legs");
        const bh = hh.w * art.PIECES.find((q) => q.id === "boxers").h;
        const lh = leg.w * art.PIECES.find((q) => q.id === "boxers").h;
        const coloursAt = (points) =>
          page.evaluate((pts) => {
            const c = document.querySelector('canvas[aria-label="dress-up"]'),
              ctx = c.getContext("2d"),
              k = c.width / c.clientWidth,
              d = window.SSQ.beat("ch1-party").dressTargets(),
              px = (ux, uy) => {
                const hits = [];
                for (const dx of [-0.6, 0, 0.6])
                  for (const dy of [-0.6, 0, 0.6]) {
                    const x = Math.round((d.sq.x + (ux + dx) * d.sq.scale) * k),
                      y = Math.round((d.sq.y + (uy + dy) * d.sq.scale) * k),
                      p = ctx.getImageData(x, y, 1, 1).data;
                    hits.push([p[0], p[1], p[2]]);
                  }
                return hits;
              };
            const out = {};
            for (const [name, ux, uy] of pts) out[name] = px(ux, uy);
            return out;
          }, points);
        const onHead = await coloursAt([
          ["up", hh.w * 0.2, hh.y - bh * 0.32],
          ["down", 0, hh.y + bh * 0.38],
        ]);
        g.check(
          "on his head the boxers are upside down: the legs stick up and the waistband is on the forehead",
          onHead.up.some(cloth) && onHead.down.some(purple) && !onHead.up.some(purple),
          onHead,
        );
        const headBox = await page.evaluate(() => {
          const d = window.SSQ.beat("ch1-party").dressTargets(),
            s = d.sq.scale;
          return { x: d.sq.x - 22 * s, y: d.sq.y - 62 * s, w: 44 * s, h: 36 * s };
        });
        await clipOf({ ...headBox, path: SHOTS + "/piece-boxers-head.png" });
        const spots = await page.evaluate(() => window.SSQ.beat("ch1-party").dressTargets().spots);
        await drag(spots.head, spots.legs);
        const onLegs = await coloursAt([
          ["up", 0, leg.y - lh * 0.38],
          ["down", leg.w * 0.18, leg.y + lh * 0.28],
        ]);
        g.check("on his legs the boxers stay right side up, waistband above the legs", onLegs.up.some(purple) && onLegs.down.some(cloth), onLegs);
        await drag(spots.legs, spots.head);
    }
    now = await page.evaluate(() => window.SSQ.beat("ch1-party").dressTargets());
    const held = now.spots[spot];
    await drag(held, { x: 40, y: 280 });
    now = await page.evaluate(() => window.SSQ.beat("ch1-party").dressTargets());
    g.check(id + " comes back off him", !now.stacks[spot].includes(id) && now.pieces.some((p) => p.id === id), now.stacks);
  }
  // stack the bow on the face, then the mustache on top of it, and put the dress on the body
  let live = d;
  for (const [id, spot] of [
    ["bow", "face"],
    ["stache", "face"],
    ["beanie", "head"],
    ["dress", "body"],
  ]) {
    await drag(
      live.pieces.find((p) => p.id === id),
      live.spots[spot],
    );
    live = await page.evaluate(() => window.SSQ.beat("ch1-party").dressTargets());
  }
  g.check(
    "on the phone, the mustache stacks on the bow, and the dress fills body and legs",
    live.stacks.face.join(",") === "bow,stache" && live.outfit.body === "dress" && live.meter === 0.98 && !!live.go,
    live,
  );
  await sleep(300);
  const fullYellow = await yellowScan(page);
  g.check("a full disguise still has yellow only on the boots in the closet", fullYellow.inside > 40 && fullYellow.outside.length === 0, fullYellow);
  await page.screenshot({ path: join(OUT, "phone-full.png") });
  await page.screenshot({ path: SHOTS + "/dress-up-after-phone-full.png" });
  g.check("no script errors on the phone dress-up", errors.length === 0, errors.slice(0, 3));
  await page.close();
}

{
  const { page, errors } = await openDress(LAND);
  const d = await page.evaluate(() => window.SSQ.beat("ch1-party").dressTargets());
  const small = (d ? d.pieces : []).filter((p) => p.w * 1.2 < 44).map((p) => p.id);
  g.check("landscape shows all 17 pieces, each a 44px grab", !!d && d.pieces.length === 17 && small.length === 0, { n: d && d.pieces.length, small });
  const landYellow = await yellowScan(page);
  g.check("sideways, the only yellow is still the boots", landYellow.inside > 40 && landYellow.outside.length === 0, landYellow);
  await page.screenshot({ path: join(OUT, "land-empty.png") });
  await page.screenshot({ path: SHOTS + "/dress-up-after-land-empty.png" });
  g.check("no script errors on the landscape dress-up", errors.length === 0, errors.slice(0, 3));
  await page.close();
}

{
  const { page, errors } = await g.open("?beat=party:P6", PHONE);
  await sleep(1000);
  const face = art.squatchFace();
  const bootAt = art.wornSpot("boots", "legs");
  const box = art.wornSpot("boxers", "head");
  const boxH = box.w * art.PIECES.find((q) => q.id === "boxers").h;
  const walk = await page.evaluate(({ eyeX, eyeY, mouthY, bootY, boxUp, boxDown }) => {
    window.requestAnimationFrame = () => 0;
    const n = window.__ss.op,
      p = n.ch1PartyNow,
      e = window.SSQ.engine(),
      c = document.querySelector("canvas"),
      ctx = c.getContext("2d");
    const yellow = (rgb) => rgb[0] > 230 && rgb[1] > 180 && rgb[1] < 230 && rgb[2] < 90;
    const dark = (rgb) => rgb[0] < 70 && rgb[1] < 80 && rgb[2] < 90;
    const brown = (rgb) => rgb[0] > 50 && rgb[0] < 140 && rgb[1] > 20 && rgb[1] < 100 && rgb[2] < 60 && rgb[0] > rgb[1];
    const peach = (rgb) => rgb[0] > 200 && rgb[1] > 150 && rgb[2] > 110 && rgb[0] > rgb[2];
    const purple = (rgb) => rgb[2] > 170 && rgb[0] < 160 && rgb[1] < 150 && rgb[2] > rgb[0] + 40;
    const cloth = (rgb) => rgb[2] > 190 && rgb[1] > 140 && rgb[0] > 60 && rgb[0] < 200;
    const paint = (legs) => {
      p.outfit = { head: ["boxers"], face: ["patch", "stache"], body: [], legs, order: legs.length ? ["boxers", "patch", "stache", "boots"] : ["boxers", "patch", "stache"] };
      p.lostPieces = [];
      p.lostIds = [];
      p.pose = "stand";
      n.sqPose = "stand";
      n.sq.moving = true;
      n.sq.walk = 2.2;
      window.__ss.drawFrame();
      const k = c.width / 960,
        sc = e.hallSizes().squatch,
        f = n.sq.f || 1,
        sample = (ux, uy) => {
          const hits = [];
          for (const dx of [-0.8, 0, 0.8]) {
            for (const dy of [-0.8, 0, 0.8]) {
              const x = Math.round((n.sq.x + (ux + dx) * sc * f) * k),
                y = Math.round((n.sq.y + (uy + dy) * sc) * k);
              if (x < 0 || y < 0 || x >= c.width || y >= c.height) continue;
              const d = ctx.getImageData(x, y, 1, 1).data;
              hits.push([d[0], d[1], d[2]]);
            }
          }
          return hits;
        };
      const inkAt = (ux, uy) => {
        const x = Math.round((n.sq.x + ux * sc * f) * k),
          y = Math.round((n.sq.y + uy * sc) * k);
        if (x < 0 || y < 0 || x >= c.width || y >= c.height) return false;
        const p = ctx.getImageData(x, y, 1, 1).data,
          lum = (p[0] + p[1] + p[2]) / 3;
        // The brown fill only. The dark outline matches his head line, so counting it made the run jump out to the fur.
        return lum > 45 && lum < 100 && p[0] > 48 && p[0] < 110 && Math.abs(p[0] - p[1]) < 25 && Math.abs(p[1] - p[2]) < 22 && p[0] >= p[1];
      };
      const band = () => {
        const runs = [];
        let run = null;
        for (let u = -16; u <= 16; u += 0.35) {
          let ink = false;
          for (const dy of [-1.8, -0.8, 0.1, 0.9, 1.7, 2.4]) if (inkAt(u, mouthY + dy)) ink = true;
          if (ink) run = run ? { left: run.left, right: u } : { left: u, right: u };
          else if (run) ((runs.push(run)), (run = null));
        }
        if (run) runs.push(run);
        const hit = runs.find((r) => r.left <= 0.6 && r.right >= -0.6);
        return hit ? hit.right - hit.left : 0;
      };
      return {
        walk: e.walkPhase(),
        fur: sample(0, -16),
        boot: sample(5, bootY),
        cover: sample(eyeX, eyeY + 2.2),
        clear: sample(-eyeX, eyeY + 2.2),
        mouth: sample(0, mouthY + 1.1),
        nose: sample(0, (eyeY + mouthY) / 2),
        stacheW: band(),
        boxUp: sample(boxUp[0], boxUp[1]),
        boxDown: sample(boxDown[0], boxDown[1]),
      };
    };
    const bare = paint([]);
    const on = paint(["boots"]);
    return {
      walk: on.walk,
      fur: on.fur[4],
      bootOn: on.boot.some(yellow),
      bootOff: bare.boot.some(yellow),
      cover: on.cover.some(dark),
      clear: on.clear.some(peach),
      mouth: on.mouth.some(brown),
      nose: on.nose.some(peach),
      stacheW: on.stacheW,
      boxFlip: on.boxUp.some(cloth) && on.boxDown.some(purple),
      boxUpRgb: on.boxUp[4],
      boxDownRgb: on.boxDown[4],
      bootRgb: on.boot[4],
      coverRgb: on.cover[4],
      clearRgb: on.clear[4],
      mouthRgb: on.mouth[4],
      noseRgb: on.nose[4],
    };
  }, { eyeX: face.eyeX, eyeY: face.eyeY, mouthY: face.mouthY, bootY: bootAt.y, boxUp: [box.w * 0.2, box.y - boxH * 0.32], boxDown: [0, box.y + boxH * 0.38] });
  await page.screenshot({ path: SHOTS + "/piece-patch-walking.png" });
  g.check(
    "while he is walking the boots, the patch, the mustache and the upside-down boxers stay put",
    // On the hall he is small, so only the brown middle of the cut-out reads as a run. The phone check measures the real width.
    walk.walk > 0 && walk.bootOn && !walk.bootOff && walk.cover && walk.clear && walk.mouth && walk.nose && walk.stacheW > 3 && walk.stacheW < 22 && walk.boxFlip,
    walk,
  );
  const ball = await page.evaluate((mouthY) => {
    const n = window.__ss.op,
      c = document.querySelector("canvas"),
      ctx = c.getContext("2d"),
      count = () => {
        window.SSQ.takeBallWearLog();
        window.__ss.drawFrame();
        const log = window.SSQ.takeBallWearLog(),
          k = c.width / 960,
          sc = window.SSQ.engine().hallSizes().squatch;
        let nBrown = 0;
        for (let u = -10; u <= 10; u += 0.45)
          for (let dy = -2.6; dy <= 3.2; dy += 0.35) {
            const x = Math.round((n.sq.x + u * sc) * k),
              y = Math.round((n.sq.y + (mouthY + dy) * sc) * k);
            if (x < 0 || y < 0 || x >= c.width || y >= c.height) continue;
            const d = ctx.getImageData(x, y, 1, 1).data,
              lum = (d[0] + d[1] + d[2]) / 3;
            if (lum > 42 && lum < 100 && d[0] < 100 && d[0] > 40 && Math.abs(d[0] - d[1]) < 25 && Math.abs(d[1] - d[2]) < 22 && d[0] >= d[1]) nBrown++;
          }
        return { nBrown, left: log.filter((q) => !q.drew).map((q) => q.id), drew: log.filter((q) => q.drew).map((q) => q.id) };
      };
    n.sqPose = "stand";
    const stood = count();
    n.sqPose = "ball";
    const rolled = count();
    n.sqPose = "stand";
    return { stood, rolled };
  }, face.mouthY);
  g.check(
    "a ball hides the mustache sprite, and standing draws it again",
    ball.stood.nBrown > 40 && ball.stood.drew.includes("stache") && ball.rolled.nBrown < 12,
    ball,
  );
  const frogWalk = await page.evaluate(({ eyeX, eyeY }) => {
    const n = window.__ss.op,
      p = n.ch1PartyNow,
      e = window.SSQ.engine(),
      c = document.querySelector("canvas"),
      ctx = c.getContext("2d");
    p.outfit = { head: [], face: ["frog"], body: [], legs: ["boots"], order: ["frog", "boots"] };
    p.lostPieces = [];
    p.lostIds = [];
    n.sq.moving = true;
    n.sq.walk = 2.2;
    window.__ss.drawFrame();
    const k = c.width / 960,
      sc = e.hallSizes().squatch,
      f = n.sq.f || 1,
      px = (ux, uy) => {
        const hits = [];
        for (const dx of [-0.5, 0, 0.5])
          for (const dy of [-0.5, 0, 0.5]) {
            const x = Math.round((n.sq.x + (ux + dx) * sc * f) * k),
              y = Math.round((n.sq.y + (uy + dy) * sc) * k);
            if (x < 0 || y < 0 || x >= c.width || y >= c.height) continue;
            const d = ctx.getImageData(x, y, 1, 1).data;
            hits.push([d[0], d[1], d[2]]);
          }
        return hits;
      };
    // On the hall he is small, so one point can land on the outline. Look across each eye for its white and its pupil.
    const eye = (ux) => {
      const hits = [];
      for (let dx = -1.6; dx <= 1.6; dx += 0.4)
        for (let dy = -1.2; dy <= 1.2; dy += 0.4) hits.push(...px(ux + dx, eyeY + dy));
      return hits;
    };
    return { walk: e.walkPhase(), white: eye(eyeX), pupil: eye(eyeX), cheek: px(0, eyeY + 3.5) };
  }, { eyeX: art.frogLayout(17).eyeX, eyeY: art.wornSpot("frog", "face").y + art.frogLayout(17).eyeY });
  const frogWhite = (c) => c && c[0] > 190 && c[1] > 190 && c[2] > 180;
  const frogGreen = (c) => c && c[1] > 140 && c[0] < 160 && c[1] > c[0] + 30;
  const frogDark = (c) => c && c[0] < 70 && c[1] < 80 && c[2] < 90;
  g.check(
    "while he is walking the frog mask's eyes stay just above his and the green face stays on",
    frogWalk.walk > 0 && frogWalk.white.some(frogWhite) && frogWalk.pupil.some(frogDark) && frogWalk.cheek.some(frogGreen),
    { walk: frogWalk.walk, white: frogWalk.white[4], pupil: frogWalk.pupil[4], cheek: frogWalk.cheek[4] },
  );
  g.check("no script errors while he walks in the patch", errors.length === 0, errors.slice(0, 3));
  await page.close();
}

await g.finish("dress-up-closet");
