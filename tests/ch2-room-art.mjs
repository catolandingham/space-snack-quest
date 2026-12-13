/**
 * Chapter 2's rooms: the diner floor is a warm tan tile, not white page, and every word on a sign, door or frame is
 * drawn fully inside the thing it labels, at a size a phone can read (Brian, 2026-12-13, review cards c2-floor and
 * c2-signs). Phone size 390x844 (the picture is about 374 px wide there, so one picture unit is 0.39 px).
 *   node tests/ch2-room-art.mjs
 * Text is measured with the page's own drawing context, the same font and metrics the draw code uses: fillText is
 * wrapped to record each word's box. A sign's box is checked against the picture too (the pixels just inside its
 * corners must be the sign's colour), so the table below cannot drift from what is really drawn.
 */
import { startGame, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9130, name: "ch2-room-art" });
const { ctx, page, errors } = await g.open("?ch=2", { width: 390, height: 844 });

await page.evaluate(() => {
  window.__rec = [];
  const orig = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, x, y, ...r) {
    if (window.__on) {
      const m = this.measureText(t);
      window.__rec.push({ t, x, y, font: this.font, w: m.width, asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent });
    }
    return orig.call(this, t, x, y, ...r);
  };
});

// One room in one state: draw it for a moment and return each word drawn (last time), plus the picture's pixel reader.
async function show(room, phase, flags) {
  await page.evaluate(
    (room, phase, flags) => {
      const ss = window.__ss;
      ss.resetTo(phase);
      Object.assign(ss.ch2, flags);
      if (flags.greasy) ss.ch.mops = true;
      const o = ss.op;
      o.room = room;
      o.cur = null;
      o.q && (o.q.length = 0);
      for (let i = 0; i < 6; i++) ss.tick(0.05);
      window.__rec.length = 0;
      window.__on = true;
    },
    room,
    phase,
    flags,
  );
  await sleep(250);
  return page.evaluate(() => {
    window.__on = false;
    const seen = new Map();
    for (const r of window.__rec) seen.set(r.t + "@" + Math.round(r.x) + "," + Math.round(r.y), r);
    const cv = document.querySelector("canvas");
    return { words: [...seen.values()], shown: cv.clientWidth / 960 };
  });
}
const pixel = (x, y) =>
  page.evaluate(
    (x, y) => {
      const d = document.querySelector("canvas").getContext("2d").getImageData(Math.round(x), Math.round(y), 1, 1).data;
      return [d[0], d[1], d[2]];
    },
    x,
    y,
  );
const near = (a, b, tol = 14) => a.every((v, i) => Math.abs(v - b[i]) <= tol);

// (1) The diner floor.
await show("diner", "g2", {});
const floorPts = [[700, 560], [900, 450], [820, 600], [600, 610], [60, 450], [420, 610], [300, 560], [940, 620]];
const floor = [];
for (const [x, y] of floorPts) floor.push(await pixel(x, y));
const nearWhite = (p) => p.every((v) => v >= 225);
const warmTan = (p) => p[0] > p[2] + 30 && p[0] < 235 && p[0] > 180;
g.check("the diner floor is not white or near white at any sample", floor.every((p) => !nearWhite(p)), floor);
g.check("the diner floor is a warm tan at every sample", floor.every(warmTan), floor);
const distinct = new Set(floor.map((p) => p.join(",")));
g.check("the diner floor is a two-colour tile, both colours tan and close to each other", distinct.size === 2 && [...distinct].every((s) => warmTan(s.split(",").map(Number))), [...distinct]);

// (2) Every sign word sits inside its sign. `plate` is x, y, w, h in the frame the word is drawn in; `rot` puts
// that frame at a spot turned by an angle (the MARS card). `fill` is the sign's own colour, read back from the picture.
const WALL = [255, 233, 214];
const rooms = [
  { room: "gas", phase: "g1", flags: {}, signs: [
    { text: "GLOOP'S GAS & GRUB", plate: [46, 66, 308, 50], fill: [43, 58, 103], inset: 10 },
    { text: "OPEN", plate: [264, 290, 72, 90], fill: [229, 83, 61] },
    { text: "KITCHEN", plate: [31, 300, 108, 80], fill: [168, 116, 58] },
    { text: "FUEL", plate: [667, 230, 66, 54], fill: [89, 101, 125] },
    { text: "GAS", plate: [512, 314, 56, 30], fill: [255, 243, 214] },
    { text: "COINS ONLY", plate: [498, 300, 84, 120], fill: [229, 83, 61], inset: 9, need: 2 },
  ] },
  { room: "diner", phase: "g2", flags: { tv: true, flipFrame: true, flipCard: true, cloche: true }, signs: [
    { text: "EMPLOYEE OF THE MONTH", plate: [58, 92, 144, 134], fill: [255, 250, 240] },
    { text: "NEWS", plate: [810, 80, 110, 70], fill: [143, 220, 255] },
    { text: "KITCHEN", plate: [822, 240, 116, 140], fill: [207, 216, 227] },
    { text: "EXIT", plate: [18, 260, 64, 120], fill: [229, 83, 61] },
    { text: "Greetings from MARS!", plate: [-72, -22, 144, 44], fill: [255, 243, 214], rot: { ox: 750, oy: 190, a: -0.12 } },
    { text: "TIPS", plate: [330, 250, 60, 56], fill: [217, 234, 243], inset: 9, need: 2 },
  ] },
  { room: "diner", phase: "g2", flags: { tv: false, flipFrame: false, flipCard: false, cloche: false }, signs: [
    { text: "MARS", plate: [-38, -22, 76, 44], fill: [255, 138, 61], rot: { ox: 750, oy: 190, a: -0.12 } },
    { text: "TIPS", plate: [330, 250, 60, 56], fill: [217, 234, 243], inset: 9, need: 2 },
  ] },
  { room: "kitchen", phase: "wash1", flags: { greasy: true }, signs: [
    { text: "DINER", plate: [22, 124, 88, 150], fill: [201, 68, 50] },
    { text: "ORDERS", plate: [514, 58, 272, 180], fill: [255, 215, 160] },
    { text: "MOP", tag: true, fill: [143, 220, 255] },
  ] },
];

const MIN_PX = 8.8; // "about 9" CSS px: 23 units x 0.38 (the picture is about 367 px wide on a 390 phone) = 8.8
let signsChecked = 0;
for (const spec of rooms) {
  const { words, shown } = await show(spec.room, spec.phase, spec.flags);
  for (const s of spec.signs) {
    const parts = s.text.split(" ");
    // the word drawn as one line, or wrapped onto several (same letters, same order)
    const lines = [];
    let want = s.text;
    for (const w of words) {
      if (want.startsWith(w.t) && !(lines.length === 0 && w.t.length === 0)) {
        const rest = want.slice(w.t.length);
        if (rest === "" || rest.startsWith(" ")) {
          lines.push(w);
          want = rest.trim();
          if (want === "") break;
        }
      }
    }
    const label = `${spec.room}: ${s.text}`;
    const found = want === "" && lines.length > 0;
    g.check(`${label} is drawn, with the same words`, found, { want, drew: words.map((w) => w.t) });
    if (!found) continue;
    signsChecked++;
    const px = Number((lines[0].font.match(/(\d+(?:\.\d+)?)px/) || [])[1]);
    g.check(`${label} is at least ${MIN_PX} px on the phone screen`, px * shown >= MIN_PX, { units: px, cssPx: +(px * shown).toFixed(2) });
    const plate = s.tag ? [lines[0].x - 30, lines[0].y - 12, 60, 24] : s.plate;
    const [x, y, w, h] = plate;
    // the text's box in the frame it is drawn in (textAlign center, baseline middle)
    const bad = lines.filter((l) => !(l.x - l.w / 2 >= x && l.x + l.w / 2 <= x + w && l.y - l.asc >= y && l.y + l.desc <= y + h));
    g.check(`${label} sits fully inside its sign`, bad.length === 0, { plate, text: lines.map((l) => [l.t, +(l.x - l.w / 2).toFixed(1), +(l.x + l.w / 2).toFixed(1), +(l.y - l.asc).toFixed(1), +(l.y + l.desc).toFixed(1)]) });
    // the sign is really there: just inside its four corners (clear of the outline) is the sign's colour, at least three of the four (a letter may cover one; the pump has Rusty and his cone in front of it, so two)
    const toWorld = (lx, ly) => (s.rot ? [s.rot.ox + lx * Math.cos(s.rot.a) - ly * Math.sin(s.rot.a), s.rot.oy + lx * Math.sin(s.rot.a) + ly * Math.cos(s.rot.a)] : [lx, ly]);
    const k = s.inset || 4;
    const probes = [toWorld(x + k, y + k), toWorld(x + w - k, y + k), toWorld(x + k, y + h - k), toWorld(x + w - k, y + h - k)];
    const got = [];
    for (const [wx, wy] of probes) got.push(await pixel(wx, wy));
    g.check(`${label}: the sign is drawn where the test says, in its colour`, got.filter((p) => near(p, s.fill, 16)).length >= (s.need || 3), { got, want: s.fill });
  }
}
g.check("every sign in the table was found", signsChecked === rooms.reduce((n, r) => n + r.signs.length, 0), signsChecked);
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("ch2-room-art");
