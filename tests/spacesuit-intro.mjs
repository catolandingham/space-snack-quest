/**
 * The Spacesuit Parkour opening (Brian, Dec 7 2026: "You made them super large at the beginning? We fixed that before
 * many times."): every character is drawn at the party's own size in every frame, and the camera never comes in closer
 * than the whole hall fitted to the screen. Also: one story of 20 to 30 seconds in Brian's order, no new words, and
 * nothing yellow.
 *   SSQ_PORT_OFFSET=7400 node tests/spacesuit-intro.mjs
 * The pixel check paints Squatch alone and the octopus alone (no rooms) through the whole opening on several screens
 * and counts their solid pixels; each must stay within a little of the same character drawn by the party's own
 * functions at the hall's sizes (room-scale.js ROOM_SCALE.hall, room-sizes.js adultPxFor("hall")).
 * Brian, Dec 7 2026: "the octopus must NEVER shrink in the opening". It squeezes through the surprise door, the
 * chute's mouth and the airlock's crack by pouring through at full size. So, never smaller either: wherever its body
 * is out in the open it is drawn at its full party height (real pixels), the scale it is drawn at is never below its
 * party scale (the real canvas transform), and only the strips inside an opening (and a short taper) are pressed.
 */
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root } from "./game-page.mjs";

const port = 8983 + PORT_OFFSET;
// The octopus's clear ball and its arm poses add a few pixels over the party's standing pose.
const OCT_ROOM = 1.2;
const TYPES = { html: "text/html", js: "text/javascript", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg" };
const fails = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail === undefined || ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(label);
};

const I = await import("../src/modules/spacesuit-intro.js");
const { ROOM_SCALE } = await import("../src/modules/room-scale.js");
const { adultPxFor } = await import("../src/modules/room-sizes.js");
const introSrc = readFileSync(join(root, "src/modules/spacesuit-intro.js"), "utf8");
const deckSrc = readFileSync(join(root, "src/modules/spacesuit-intro-deck.js"), "utf8");

// ---- Numbers, without a browser.
check("Squatch's size in the opening is the party hall's, from the room table", I.INTRO_SIZE.squatch === ROOM_SCALE.hall, I.INTRO_SIZE);
check("the octopus's size in the opening is the hall's grown-up height", I.INTRO_SIZE.adult === adultPxFor("hall"), I.INTRO_SIZE);
check("no size of its own is typed into the opening (the design stills' 3.15 came in that way)", !/\b(SCALE|ADULT|SQ)\s*=\s*\d/.test(introSrc) && !introSrc.includes("3.15") && !introSrc.includes("fitAdult"));
{
  // Brian, Dec 7 2026: the surprise door is the snack bar's cabinet door in the updated hall (art/snack-bar-cabinet).
  const py = readFileSync(join(root, "docs/locked-rooms/hall_room_v4.py"), "utf8");
  const tuple = (name) => (py.match(new RegExp("^" + name + " = \\(([^)]*)\\)", "m")) || [, ""])[1].split(",").map(Number);
  const rgb = (n) => "rgb(" + n.join(",") + ")";
  const manifest = JSON.parse(readFileSync(join(root, "docs/locked-rooms/manifest.json"), "utf8"));
  const pic = I.INTRO_HALL_PICTURE.replace("docs/locked-rooms/", "");
  check("the opening's hall is the locked hall picture v4, the one with the cabinet door", pic === "hall-room-empty-v4.png" && !!manifest.files[pic] && existsSync(join(root, I.INTRO_HALL_PICTURE)), I.INTRO_HALL_PICTURE);
  check("the surprise door is the picture's cabinet door: same place and size (hall_room_v4.py DOOR)", I.HALL_CABINET.door.join() === tuple("DOOR").join(), { got: I.HALL_CABINET.door, want: tuple("DOOR") });
  check("its handle is the picture's handle (hall_room_v4.py HANDLE)", I.HALL_CABINET.handle.join() === tuple("HANDLE").join(), { got: I.HALL_CABINET.handle, want: tuple("HANDLE") });
  check("its colours are the picture's: light gray door, dark handle and edge (PANEL, DARK)", I.HALL_CABINET.panel === rgb(tuple("PANEL")) && I.HALL_CABINET.ink === rgb(tuple("DARK")), I.HALL_CABINET);
  const d = I.INTRO_DOOR, k = I.HALL_CABINET.door;
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  check("in the game's 960 by 640 hall the door sits where the 1280 by 830 picture draws it", near(d.x, k[0] * 0.75) && near(d.y, (k[1] * 640) / 830) && near(d.w, (k[2] - k[0]) * 0.75) && near(d.h, ((k[3] - k[1]) * 640) / 830), d);
  check("feel.js draws the opening's hall from that picture", readFileSync(join(root, "src/modules/spacesuit-feel.js"), "utf8").includes("src: INTRO_HALL_PICTURE"));
}
{
  const screens = [[375, 812], [812, 375], [390, 844], [844, 390], [1100, 800], [1440, 900], [768, 1024]];
  const over = screens.filter(([w, h]) => I.introCameraScale(w, h) > Math.min(w / 960, h / 640) + 1e-9);
  check("the camera never comes in closer than the whole 960 by 640 hall fitted to the screen", over.length === 0, over);
}
check("the opening is 20 to 30 seconds", I.INTRO_LEN >= 20 && I.INTRO_LEN <= 30, I.INTRO_LEN);
{
  const ids = I.INTRO_BEATS.map((b) => b[0]);
  const want = ["hug", "line", "door", "chute", "hallway", "inner", "suit", "outer", "squeeze", "lunge"];
  const at = want.map((id) => ids.indexOf(id));
  check("the beats come in Brian's order: the party, the surprise door, the chute, the hallway, the airlock (inner door, suit, outer hatch), the octopus squeezing in, the lunge", at.every((i, k) => i >= 0 && (k === 0 || i > at[k - 1])), ids);
  check("no beat is too quick to see (1.2 seconds or more)", I.INTRO_BEATS.every((b) => b[1] >= 1.2), I.INTRO_BEATS);
  check("introBeatAt walks the beats and ends on done", I.introBeatAt(0).id === "hug" && I.introBeatAt(I.INTRO_LEN + 1).id === "done");
}
{
  const text = (src) => (src.match(/fillText\(([^,]+),/g) || []).map((m) => m.slice(9, -1).trim());
  check("the only words the opening draws are its one approved line", text(introSrc).every((a) => a === "INTRO_LINE") && text(deckSrc).length === 0, { intro: text(introSrc), deck: text(deckSrc) });
  check("the line is Brian's, word for word", I.INTRO_LINE === "I gotta juke this fool");
  {
    // Brian, Dec 7 2026: "I gotta juke this fool", with the L, everywhere it appears.
    const { readdirSync } = await import("node:fs");
    const files = ["src/modules", "tests", "docs/spacesuit-parkour"].flatMap((d) => readdirSync(join(root, d)).filter((f) => /\.(js|mjs|md|html)$/.test(f)).map((f) => join(d, f))).concat(["README.md", "docs/MASTER-BACKLOG.md", "side-games/spacesuit-parkour.html", "side-games/spacesuit-parkour-feel.html"]);
    // Built from pieces so this file does not match itself.
    const without = new RegExp("juke this f" + "oo(?!l)");
    const old = files.filter((f) => without.test(readFileSync(join(root, f), "utf8")));
    check("no file still has the line without its L", old.length === 0, old);
  }
  const hexes = [...new Set([...(introSrc.match(/#[0-9a-fA-F]{6}\b/g) || []), ...(deckSrc.match(/#[0-9a-fA-F]{6}\b/g) || [])])];
  const yellowish = hexes.filter((h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn < 0.25) return false;
    let hue = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
    hue = (hue * 60 + 360) % 360;
    return hue > 40 && hue < 75;
  });
  check("nothing the opening adds is yellow", yellowish.length === 0, yellowish);
}
{
  const p = { x0: 100, x1: 130, top: 426, bottom: 450 };
  const full = 88;
  let ok = true;
  for (let x = 0; x <= 230; x += 0.25) {
    const f = I.pourHeight(x, p, full);
    const inside = x >= p.x0 - I.POUR_TAPER && x <= p.x1 + I.POUR_TAPER;
    if (f < (p.bottom - p.top) / full - 1e-9 || f > 1 || (!inside && f !== 1)) ok = false;
  }
  check("pouring presses the octopus only inside an opening and its short taper; everywhere else it is full height", ok && I.pourHeight(115, p, full) === 24 / 88);
}
{
  // A whole opening painted on a stand-in canvas: it must not throw, and its camera's scale must be the tested one.
  const scales = [];
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === "measureText" ? () => ({ width: 100 }) : k === "getTransform" ? () => ({ a: 1, d: 1, e: 0, f: 0 }) : k === "scale" ? (a, b) => scales.push([a, b]) : () => {}), set: (o, k, v) => ((o[k] = v), true) });
  const guests = new Proxy({}, { get: (o, k) => (k === "height" ? (id, a) => a * 1.2 : () => true) });
  let bad = null;
  for (let t = 0; t < I.INTRO_LEN && !bad; t += 0.05) {
    scales.length = 0;
    try {
      I.paintSpacesuitIntro(ctx, 375, 812, t, { guests, bare: true });
    } catch (e) {
      bad = { t, error: String(e) };
      break;
    }
    if (!scales.length || scales[0][0] !== I.introCameraScale(375, 812)) bad = { t, first: scales[0] };
  }
  check("the opening paints every frame, and its camera's first scale is introCameraScale (the one tested above)", !bad, bad);
}

// ---- Pixels, in Chrome.
const server = http.createServer((req, res) => {
  const file = normalize(join(root, decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404), res.end();
  res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(port, "127.0.0.1", ok));
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", protocolTimeout: 1200000, args: ["--no-sandbox", "--disable-gpu"] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?test=1`, { waitUntil: "domcontentloaded" });
  const result = await page.evaluate(async () => {
    const I = await import("/src/modules/spacesuit-intro.js");
    const { createGuestArt } = await import("/src/modules/guests.js");
    const { drawOctopusArmsOut } = await import("/src/modules/party-octopus-art.js");
    const { drawSquatchArt } = await import("/src/modules/squatch-art.js");
    const { drawOutfit } = await import("/src/modules/party-art.js");
    const { drawSuitedSquatch, drawOctopusBall } = await import("/src/modules/spacesuit-suits.js");
    const { ROOM_SCALE } = await import("/src/modules/room-scale.js");
    const { adultPxFor } = await import("/src/modules/room-sizes.js");
    const { PARTY_DEFAULT_OUTFIT } = await import("/src/modules/party-outfit-save.js");
    const guests = createGuestArt({});
    const c = document.createElement("canvas");
    const x = c.getContext("2d", { willReadFrequently: true });
    for (let i = 0; i < 100; i++) {
      c.width = 200;
      c.height = 200;
      if (x.drawImage && guests.drawId(x, "octopus-guest", 100, 180, 60, 0, 0, 0) !== false) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    const ink = () => {
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++;
      return n;
    };
    const outfit = PARTY_DEFAULT_OUTFIT;
    const out = [];
    for (const [w, h] of [[375, 812], [844, 390], [1100, 800]]) {
      const s = Math.min(w / 960, h / 640);
      c.width = w;
      c.height = h;
      // The party's own drawings at the hall's sizes, under the same fitted-room scale.
      const ref = (draw) => {
        x.clearRect(0, 0, w, h);
        x.save();
        x.translate(w / 2, h * 0.7);
        x.scale(s, s);
        draw();
        x.restore();
        return ink();
      };
      const refSq = Math.max(
        ref(() => {
          drawSquatchArt(x, 0, 0, ROOM_SCALE.hall, {});
          drawOutfit(x, 0, 0, ROOM_SCALE.hall, outfit, 1, {});
        }),
        ref(() => drawSuitedSquatch(x, 0, 0, ROOM_SCALE.hall, outfit, { suit: true }))
      );
      const refOct = ref(() => drawOctopusArmsOut(x, guests, { id: "octopus-guest", x: 0, y: 0, arms: { k: 1, toward: 1 } }, adultPxFor("hall"), 0));
      // A bigger drawing must show up: the same Squatch at 1.5 times.
      const big = ref(() => drawSuitedSquatch(x, 0, 0, ROOM_SCALE.hall * 1.5, outfit, { suit: true }));
      const bigOct = ref(() => drawOctopusArmsOut(x, guests, { id: "octopus-guest", x: 0, y: 0, arms: { k: 1, toward: 1 } }, adultPxFor("hall") * 1.2, 0));
      let sq = { n: 0, t: 0 },
        oc = { n: 0, t: 0 };
      // Never smaller: at three times the pixels (an iPhone screen), its height in real pixels and its real drawn scale.
      const D = 3;
      c.width = w * D;
      c.height = h * D;
      // Each column's solid-pixel height, read once per drawing; tall(x0, x1) is the tallest column in that range.
      const top = new Int32Array(w * D), bot = new Int32Array(w * D);
      const read = () => {
        const d = x.getImageData(0, 0, c.width, c.height).data;
        top.fill(-1);
        for (let row = 0, i = 3; row < c.height; row++)
          for (let col = 0; col < c.width; col++, i += 4)
            if (d[i] > 200) {
              if (top[col] < 0) top[col] = row;
              bot[col] = row;
            }
      };
      const tall = (x0, x1) => {
        let best = 0;
        for (let col = Math.max(0, Math.floor(x0)); col < Math.min(c.width, Math.ceil(x1)); col++) if (top[col] >= 0) best = Math.max(best, bot[col] - top[col] + 1);
        return best;
      };
      const refAt = (adult) => {
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.clearRect(0, 0, c.width, c.height);
        x.setTransform(D * s, 0, 0, D * s, (w / 2) * D, h * 0.7 * D);
        drawOctopusArmsOut(x, guests, { id: "octopus-guest", x: 0, y: 0, arms: { k: 1, toward: 1 } }, adult, 0);
        x.setTransform(1, 0, 0, 1, 0, 0);
        read();
        return tall(0, c.width);
      };
      const refTall = refAt(adultPxFor("hall"));
      const smallTall = refAt(adultPxFor("hall") * 0.95);
      const probe = { min: Infinity, base: D };
      let low = { k: Infinity, t: 0 },
        worst = { over: -Infinity },
        seen = 0;
      for (let t = 0; t < I.INTRO_LEN; t += 0.05) {
        if (!I.introOctopusAt(t, w, h).show) continue;
        // The octopus as the opening draws it.
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.clearRect(0, 0, c.width, c.height);
        x.setTransform(D, 0, 0, D, 0, 0);
        I.paintSpacesuitIntro(x, w, h, t, { guests, outfit, bare: true, only: "octopus-body", probe });
        x.setTransform(1, 0, 0, 1, 0, 0);
        const o = I.introOctopusAt(t, w, h);
        // Out in the open: away from the opening it pours through (and not on the side inside something).
        const z0 = (o.camX + (o.x0 - I.POUR_TAPER) * o.camS) * D;
        const z1 = (o.camX + (o.x1 + I.POUR_TAPER) * o.camS) * D;
        const cols = () => (o.pour ? Math.max(o.hide === "left" ? 0 : tall(0, z0), o.hide === "right" ? 0 : tall(z1, c.width)) : tall(0, c.width));
        read();
        const got = cols();
        // The same octopus in the same pose and place, drawn by the party at its party size, nothing pressed.
        x.clearRect(0, 0, c.width, c.height);
        x.save();
        x.setTransform(D * o.camS, 0, 0, D * o.camS, D * o.camX, D * o.camY);
        if (o.hall) {
          x.beginPath();
          x.rect(0, 0, 960, 640);
          x.clip();
        }
        drawOctopusArmsOut(x, guests, o.pose, adultPxFor("hall"), t);
        if (o.ball) drawOctopusBall(x, guests, o.pose.x, o.pose.y, adultPxFor("hall"), o.ballUp, true);
        x.restore();
        x.setTransform(1, 0, 0, 1, 0, 0);
        read();
        const want = cols();
        if (want < 4) continue;
        seen++;
        // Allowed: 3 percent, or 1.5 pixels (half a screen point) where only an arm's tip is out in the open (pixel rounding).
        const over = want - got - Math.max(1.5, 0.03 * want);
        if (got / want < low.k) low = { k: got / want, got, want, t: +t.toFixed(2) };
        if (over > worst.over) worst = { over, got, want, t: +t.toFixed(2) };
      }
      c.width = w;
      c.height = h;
      for (let t = 0; t < I.INTRO_LEN; t += 0.1) {
        x.clearRect(0, 0, w, h);
        I.paintSpacesuitIntro(x, w, h, t, { guests, outfit, bare: true, only: "squatch" });
        const a = ink();
        if (a > sq.n) sq = { n: a, t: +t.toFixed(1) };
        x.clearRect(0, 0, w, h);
        I.paintSpacesuitIntro(x, w, h, t, { guests, outfit, bare: true, only: "octopus-body" });
        const b = ink();
        if (b > oc.n) oc = { n: b, t: +t.toFixed(1) };
      }
      out.push({ w, h, refSq, refOct, big, bigOct, sq, oc, refTall, smallTall, low, worst, seen, minScale: probe.min });
    }
    return out;
  });
  for (const r of result) {
    console.log(`  ${r.w}x${r.h}: Squatch ${(r.sq.n / r.refSq).toFixed(2)} of the party's pixels (at ${r.sq.t} s), octopus ${(r.oc.n / r.refOct).toFixed(2)} (at ${r.oc.t} s)`);
    check(`${r.w}x${r.h}: the check can see a bigger Squatch (1.5 times the party size)`, r.big > r.refSq * 1.6, r);
    check(`${r.w}x${r.h}: the check can see a bigger octopus (1.2 times the party size)`, r.bigOct > r.refOct * OCT_ROOM, r);
    check(`${r.w}x${r.h}: Squatch is never drawn bigger than the party draws him (solid pixels, the biggest frame)`, r.sq.n > 0 && r.sq.n <= r.refSq * 1.15, r);
    console.log(`  ${r.w}x${r.h}: out in the open the octopus is at least ${r.low.k.toFixed(3)} of its party height in the same pose (at ${r.low.t} s, ${r.seen} frames); its smallest drawn scale ${r.minScale.toFixed(3)}`);
    check(`${r.w}x${r.h}: the check can see a smaller octopus (0.95 times the party size)`, r.smallTall < r.refTall * 0.97, r);
    check(`${r.w}x${r.h}: the octopus never shrinks: away from an opening it is always as tall as the party's own drawing of it in the same pose (real pixels, every frame)`, r.seen > 100 && r.worst.over <= 0, r);
    check(`${r.w}x${r.h}: the octopus is never drawn at less than its party scale (the real canvas transform, every frame)`, r.minScale >= 0.999 && r.minScale < 1.2, r);
    check(`${r.w}x${r.h}: the octopus is never drawn bigger than the party draws it (solid pixels without its reaching arms, the biggest frame)`, r.oc.n > 0 && r.oc.n <= r.refOct * OCT_ROOM, r);
  }
  check("no page errors", errors.length === 0, errors);
} finally {
  await browser.close();
  server.close();
}
console.log(fails.length ? `\n${fails.length} FAILED` : "\nALL PASS");
process.exit(fails.length ? 1 : 0);
