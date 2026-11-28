/**
 * The alien workers (Brian 2026-11-28: "some of them have characters that I had previously approved ... but got dropped
 * somewhere", then "Yes, let's do that"): Dot, Bob and Lou from his Employee of the Month photos 07, 15 and 17, drawn
 * in the game's style (src/modules/alien-workers.js; their look is pending his yes).
 *   - the three match the photos: a green one with one eye, a tall thin blue one, a round orange one, two antennae
 *     each, grey work jumpsuits; colours sampled from photo 07
 *   - in the loading bay (beat 30) Dot, Bob and Lou are these three, not the older program's grey worker with a
 *     bucket, and Lou's fuzzy hat sits on his head
 *   - at the party they are three more guests from the party in disguise on (P6) under the same guest rules: drawn by
 *     the guest art, a cone each (shown only as he comes near, party-watch.js), the stare's lean and squint, and the
 *     capture rule's witness
 */
import { join } from "node:path";
import { build } from "esbuild";
import { startGame, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const AW = await import(M("alien-workers.js"));
const { CAST } = await import(M("party-hall.js"));
const { WORKER_GUESTS } = await import(M("guests.js"));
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

// ---------- the party ----------
const ids = Object.keys(WORKER_GUESTS);
g.check("the three are the party's late guests, each standing apart from everyone (a step, 56 or more)", ids.every((id) => CAST.lateGuests.some((q) => q.id === id)) && ids.every((id) => {
  const a = CAST.lateGuests.find((q) => q.id === id);
  return [...CAST.guests, ...CAST.lateGuests].every((q) => q.id === id || Math.hypot(q.x - a.x, q.y - a.y) >= 56);
}));
const partyAt = async (scene) => {
  const { page: hp, errors: hErr } = await g.open("?beat=party:" + scene, { width: 1280, height: 800, deviceScaleFactor: 1 });
  await hp.evaluate(() => new Promise((r) => setTimeout(r, 1500)));
  const out = await hp.evaluate(() => {
    const p = window.__ss.op.ch1PartyNow,
      beat = window.SSQ.beat("ch1-party");
    return { scene: p && p.scene, cones: beat.cones().map((c) => c.id), people: p && p.people ? Object.keys(p.people) : null };
  });
  return { ...out, errors: hErr };
};
const sneak = await partyAt("P2"),
  free = await partyAt("P6");
g.check("they come late, after their shift: not in the sneak (P2), so its tuned cones are unchanged", sneak.scene === "P2" && ids.every((id) => !sneak.people.includes(id) && !sneak.cones.includes(id)), sneak);
g.check("at the party in disguise (P6) each is one of the party's people with a cone like every guest (shown only as he comes near)", free.scene === "P6" && ids.every((id) => free.people.includes(id) && free.cones.includes(id)), free);
errors.push(...sneak.errors, ...free.errors);
g.check("no page errors", errors.length === 0, errors);
await g.finish("alien-workers");
