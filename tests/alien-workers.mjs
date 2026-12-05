/**
 * The alien workers (Brian 2026-11-28: "some of them have characters that I had previously approved ... but got dropped
 * somewhere", then "Yes, let's do that"): Dot, Bob and Lou from his Employee of the Month photos 07, 15 and 17, drawn
 * in the game's style (src/modules/alien-workers.js; their look is pending his yes).
 *   - the three match the photos: a green one with one eye, a tall thin blue one, a round orange one, two antennae
 *     each, grey work jumpsuits; colours sampled from photo 07
 *   - in the loading bay (beat 30) Dot, Bob and Lou are these three, not the older program's grey worker with a
 *     bucket, and Lou's fuzzy hat sits on his head
 *   - they stay out of the party (Brian 2026-11-28: "I think new janitors should stay out of party entirely")
 */
import { join } from "node:path";
import { build } from "esbuild";
import { startGame, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const AW = await import(M("alien-workers.js"));
const { CAST } = await import(M("party-hall.js"));
const g = await startGame({ port: 9963, name: "alien-workers" });

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const near = (a, b, d = 24) => a.every((v, i) => Math.abs(v - b[i]) <= d);
const W = AW.ALIEN_WORKERS;
g.check("Dot, Bob and Lou: green, blue and orange, as photo 07 (#7ccbb5, #53a5df, #ec883c)", near(hex(W.dot.skin), [124, 203, 181]) && near(hex(W.bob.skin), [83, 165, 223]) && near(hex(W.lou.skin), [236, 136, 60]), W);
g.check("Dot has one big eye, Bob and Lou two; Bob is the tall thin one, Lou the short round one", W.dot.eyes === 1 && W.bob.eyes === 2 && W.lou.eyes === 2 && W.bob.tall > W.dot.tall && W.lou.tall < W.dot.tall && W.bob.head.ry > W.bob.head.rx && W.lou.head.rx >= W.lou.head.ry && W.bob.body < W.lou.body);

// the drawing itself, in a page: each worker shows his skin colour (head, hands, feet), the grey jumpsuit and the ink
const bundle = (await build({ stdin: { contents: `import * as A from ${JSON.stringify(M("alien-workers.js"))}; window.__AW = A;`, resolveDir: root }, bundle: true, write: false, format: "iife" })).outputFiles[0].text;
const { page, errors } = await g.open("?beat=bay:talk", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
await page.evaluate(bundle);
const drawn = await page.evaluate(() => {
  const out = {};
  for (const who of ["dot", "bob", "lou"]) {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 200;
    const ctx = c.getContext("2d");
    window.__AW.drawAlienWorker(ctx, who, 80, 190, 150, {});
    const d = ctx.getImageData(0, 0, 160, 200).data,
      skin = window.__AW.ALIEN_WORKERS[who].skin,
      sk = [1, 3, 5].map((i) => parseInt(skin.slice(i, i + 2), 16)),
      count = (rgb, tol = 8) => {
        let n = 0;
        for (let i = 0; i < d.length; i += 4) d[i + 3] > 250 && Math.abs(d[i] - rgb[0]) <= tol && Math.abs(d[i + 1] - rgb[1]) <= tol && Math.abs(d[i + 2] - rgb[2]) <= tol && n++;
        return n;
      };
    // the top of what is drawn (antenna balls) and of the head
    let top = 200;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { top = Math.floor(i / 4 / 160); break; }
    out[who] = { skin: count(sk), suit: count([138, 140, 152]), ink: count([29, 33, 41], 12), top };
  }
  return out;
});
g.check("each worker is drawn: skin, grey jumpsuit and a thick ink outline", Object.values(drawn).every((d) => d.skin > 600 && d.suit > 600 && d.ink > 500), drawn);
g.check("their antennae rise above their heads", Object.entries(drawn).every(([w, d]) => d.top < 190 - 150 * W[w].tall - 6), drawn);

// ---------- the loading bay ----------
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => new Promise((r) => setTimeout(r, 500)));
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
const bay = await page.evaluate(() => {
  const ss = window.__ss,
    b = ss.op.ch1Bay,
    cv = document.querySelector("canvas"),
    ctx = cv.getContext("2d");
  const colours = { dot: [124, 203, 181], bob: [83, 165, 223], lou: [236, 136, 60], bucket: [255, 207, 51] };
  const count = () => {
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data,
      n = { dot: 0, bob: 0, lou: 0, bucket: 0 };
    for (let i = 0; i < d.length; i += 4) for (const [k, c] of Object.entries(colours)) Math.abs(d[i] - c[0]) <= 6 && Math.abs(d[i + 1] - c[1]) <= 6 && Math.abs(d[i + 2] - c[2]) <= 6 && n[k]++;
    return n;
  };
  ss.tick(0.05);
  ss.drawFrame();
  const room = ss.op.room,
    before = count();
  b.workers.forEach((w, i) => Object.assign(w, { show: true, a: 1, x: 420 + i * 70, y: 560, f: 1, hat: i === 2 }));
  ss.drawFrame();
  const after = count();
  b.workers.forEach((w) => (w.show = false));
  return { room, before, after };
});
const grew = (k) => bay.after[k] - bay.before[k];
g.check("30: in the bay, Dot, Bob and Lou are the green, blue and orange workers", bay.room === "hangar" && grew("dot") > 40 && grew("bob") > 40 && grew("lou") > 40, bay);
g.check("30: the older program's grey worker with the yellow bucket is gone from the bay", grew("bucket") < 20, bay);

// ---------- not in beat 29's hallway walk (Brian 2026-11-30, after "Why are they in the hallway?": "yes, let's take them
// from the hallway"). The bay (beat 30) keeps them (checked above). ----------
const { page: hp0, errors: hErr0 } = await g.open("?beat=bay:hallway", { width: 1280, height: 800, deviceScaleFactor: 1 });
await hp0.evaluate(() => window.__ss.lockedReady);
await hp0.evaluate(() => new Promise((r) => setTimeout(r, 600)));
await hp0.evaluate(() => (window.requestAnimationFrame = () => 0));
const at29 = await hp0.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    beat = window.SSQ.beat("ch1-bay"),
    cv = document.querySelector("canvas"),
    ctx = cv.getContext("2d");
  ss.tick(0.05);
  ss.drawFrame();
  const d = beat.debug(),
    res = { step: d.state.step, room: n.room, drawnWorkers: !!(d.drew && "atWork" in d.drew), cones: [], seen: false };
  // Dot's green and Bob's blue where they used to stand (Bob 250,540; Dot 690,548), head to feet
  const count = (x, y, c) => {
    const im = ctx.getImageData(Math.max(0, x - 50), Math.max(0, y - 150), 100, 160).data;
    let k = 0;
    for (let i = 0; i < im.length; i += 4) Math.abs(im[i] - c[0]) <= 6 && Math.abs(im[i + 1] - c[1]) <= 6 && Math.abs(im[i + 2] - c[2]) <= 6 && k++;
    return k;
  };
  const scale = cv.width / 1024;
  res.bobPx = count(250 * scale, 540 * scale, [83, 165, 223]);
  res.dotPx = count(690 * scale, 548 * scale, [124, 203, 181]);
  // walk along the back and the front of the hallway: nobody's cone, nobody sees him, no alarm
  for (const y of [345, 540]) {
    for (let x = 90; x <= 860; x += 40) {
      n.sq.x = x;
      n.sq.y = y;
      for (let k = 0; k < 3; k++) ss.tick(0.05);
      ss.drawFrame();
      res.seen = res.seen || beat.seenNow();
      res.cones.push(...(beat.debug().drew.cones || []).filter((c) => /^(worker|atwork)/.test(c.id)).map((c) => c.id));
    }
  }
  res.alarm = !!beat.debug().state.alarm;
  res.solids = beat.solids().length;
  res.size = [cv.width, cv.height];
  return res;
});
g.check("29: in the hallway walk he does himself, no alien worker is drawn (no green or blue where Dot and Bob stood), none watches (no cone, nobody sees him, no alarm) and none is solid", at29.step === "hallway" && at29.room === "passage" && !at29.drawnWorkers && at29.bobPx < 20 && at29.dotPx < 20 && at29.cones.length === 0 && !at29.seen && !at29.alarm && at29.solids === 0, at29);
{
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(M("loading-bay.js"), "utf8") + readFileSync(M("loading-bay-place.js"), "utf8");
  g.check("29: nothing in the bay's code places or watches an alien worker in the hallway (no AT_WORK, atWork or atwork)", !/AT_WORK|atWork|atwork/.test(src));
}
errors.push(...hErr0);

// ---------- not at the party (Brian 2026-11-28: "I think new janitors should stay out of party entirely") ----------
const partyAt = async (scene) => {
  const { page: hp, errors: hErr } = await g.open("?beat=party:" + scene, { width: 1280, height: 800, deviceScaleFactor: 1 });
  await hp.evaluate(() => new Promise((r) => setTimeout(r, 1500)));
  const out = await hp.evaluate(() => {
    const p = window.__ss.op.ch1PartyNow,
      beat = window.SSQ.beat("ch1-party");
    return { scene: p && p.scene, ids: [...beat.cones().map((c) => c.id), ...(p && p.people ? Object.keys(p.people) : [])] };
  });
  return { ...out, errors: hErr };
};
const sneak = await partyAt("P2"),
  free = await partyAt("P6"),
  worker = (id) => /^(worker|dot|bob|lou)/.test(id);
g.check("the alien workers stay out of the party: no guest, person or cone of theirs in the sneak (P2) or the party in disguise (P6)", !CAST.guests.some((q) => worker(q.id)) && sneak.scene === "P2" && free.scene === "P6" && !sneak.ids.some(worker) && !free.ids.some(worker), { sneak, free });
errors.push(...sneak.errors, ...free.errors);
// Brian 2026-11-29 on Lou: "the hat on Lou doesn't really work because the fuzzy part reads like the [robot] underneath
// him." He picked a brown furry trapper hat with ear flaps: furry (the arch's "FUR. STOP." joke), clearly not white.
{
  const { drawFuzzyHat, FUZZY_HAT } = await import(M("loading-bay-art.js"));
  const log = { fills: [], strokes: [], lines: 0, arcs: 0 };
  const st = { fillStyle: "#000", strokeStyle: "#000", lineWidth: 1 };
  const ctx = new Proxy(st, {
    get: (o, k) => (k in o ? o[k] : k === "fill" ? () => log.fills.push(String(o.fillStyle).toLowerCase()) : k === "stroke" ? () => log.strokes.push({ c: String(o.strokeStyle).toLowerCase(), w: o.lineWidth }) : k === "lineTo" ? () => log.lines++ : k === "arc" ? () => log.arcs++ : () => {}),
    set: (o, k, v) => ((o[k] = v), true),
  });
  drawFuzzyHat(ctx, 0, 0, 1.25);
  const lum = (h) => (parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11) / 255;
  const furs = log.fills.filter((c) => /^#[0-9a-f]{6}$/.test(c) && c !== FUZZY_HAT.snap);
  g.check("Lou's hat is dark brown-black fur, not white: every fur colour is dark (brightness under 0.3, brown not grey); only the strap snaps are silver", furs.length >= 4 && furs.every((c) => lum(c) < 0.3 && parseInt(c.slice(1, 3), 16) >= parseInt(c.slice(5, 7), 16)) && !log.fills.includes("#ffffff") && !log.fills.includes("#f3e6d0"), [...new Set(log.fills)]);
  const thin = log.strokes.filter((x) => x.w <= 0.8).length;
  g.check("Lou's hat has fur strands (short tufts: 16 or more, thin strokes) on the dome, brim and flap edges, so it still reads as fur", thin >= 2 && FUZZY_HAT.strands >= 16, { thin, lines: log.lines, strands: FUZZY_HAT.strands });
  // the trapper hat's ear flaps hang loose below his eye line (and past his jaw), each with a dangling strap and snaps
  const { adultPxFor } = await import(M("room-sizes.js"));
  const kHead = (adultPxFor("hangar") * W.lou.tall) / 100,
    eyeLine = (W.lou.head.ry - 3) * kHead, // px below the head top (his eyes sit 3 units above his middle)
    jaw = 2 * W.lou.head.ry * kHead,
    flapPx = FUZZY_HAT.flapBottom * 1.25 + 3;
  g.check("Lou's ear flaps hang straight down below his eye line to about his jaw, with a strap and snaps on each (two straps, two snaps each)", flapPx > eyeLine + 6 && flapPx >= jaw - 3 && flapPx <= jaw + 12 && FUZZY_HAT.strapEnd > FUZZY_HAT.flapBottom && FUZZY_HAT.snaps === 2 && log.arcs >= 4, { flapPx, eyeLine, jaw, arcs: log.arcs });
}
// Brian 2026-11-29: the three robots stood right behind Dot, Bob and Lou, a robot's wheels on each head and an arm hooked
// beside Dot's. At "Dot. Bob. Lou." no robot's drawn box (its wheels to its antenna light, its arm out to the side)
// overlaps an alien's head, antennae or hat.
{
  const { ROBOT_SIZE } = await import(M("loading-bay-place.js"));
  const { adultPxFor } = await import(M("room-sizes.js"));
  const bp = await g.open("?beat=bay:talk", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await bp.page.evaluate(() => window.__ss.lockedReady);
  const at = await bp.page.evaluate(() => {
    const ss = window.__ss;
    for (let i = 0; i < 900; i++) {
      ss.drawFrame();
      const t = ss.op.cur && ss.op.cur.b ? ss.op.cur.b.text : "";
      if (/^Dot\. Bob\. Lou/.test(t)) {
        const b = window.SSQ.beat("ch1-bay").debug().state;
        return { workers: b.workers.map((w) => ({ x: w.x, y: w.y, show: w.show })), robots: b.robots.map((r) => ({ x: r.x, y: r.y, show: r.show })) };
      }
      if (ss.op.cur) ((ss.op.bt = 1), ss.opTap());
      ss.tick(0.1);
    }
    return null;
  });
  const px = adultPxFor("hangar");
  const headBox = (who, w) => {
    const D = W[who], k = (px * D.tall) / 100, hat = who === "lou" ? 22 : 0;
    return { x0: w.x - D.head.rx * k - 3, x1: w.x + D.head.rx * k + 3, y0: w.y - 114 * k - hat * 0.5, y1: w.y - 100 * k + 2 * D.head.ry * k };
  };
  const robotBox = (r) => ({ x0: r.x - ROBOT_SIZE.w / 2 - 4, x1: r.x + ROBOT_SIZE.w / 2 + 30, y0: r.y - ROBOT_SIZE.h, y1: r.y + 6 });
  const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const bad = [];
  if (at) at.workers.forEach((w, i) => at.robots.forEach((r, j) => w.show && r.show && hit(headBox(["dot", "bob", "lou"][i], w), robotBox(r)) && bad.push([i, j])));
  g.check("at \"Dot. Bob. Lou.\" all three workers and robots show, and no robot's drawn box overlaps any alien's head, antennae or hat", !!at && at.workers.every((w) => w.show) && at.robots.every((r) => r.show) && bad.length === 0, { at, bad });
  errors.push(...bp.errors);
}
g.check("no page errors", errors.length === 0, errors);
await g.finish("alien-workers");
