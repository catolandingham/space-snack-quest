/**
 * The three ship rides' look (the 2026-12-23 review pass): the tag beside the outlined thing, nobody hidden by a bubble after a
 * game, the sleeping robot clear of Mops's legs, one drawing of Zip's ship, plain landing pads, Isfred's office whole, the
 * landing sizes, and the sound button on every ride opened from the story.
 * Sizes and places are read from the drawings' own pixels (tests/look-measure.mjs).
 *   SSQ_SHOTS=<folder> node tests/ship-rides-look.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root, PORT_OFFSET } from "./game-page.mjs";
import { installMeasure, overlap, box } from "./look-measure.mjs";

const PORT = 9187;
const g = await startGame({ port: PORT, name: "ship-rides-look" });
const SHOTS = process.env.SSQ_SHOTS || "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const SIZES = [[390, 844], [390, 640], [844, 390]];
const errors = [];

for (const leg of [1, 2, 3]) for (const [W, H] of SIZES) {
  const at = `ride ${leg} at ${W}x${H}`, tall = H === 844;
  const ctx = await g.browser.createBrowserContext(), page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(at + ": " + e.message));
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.SHIP_DEBUG = true; });
  await page.goto(`http://127.0.0.1:${PORT + PORT_OFFSET}/ship/leg${leg}.html`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__shipLeg, { timeout: 10000 });
  await page.evaluate(`(${installMeasure})(window, ["drawSquatch", "drawMops", "drawZipShip"])`);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (n) => SHOTS && writeFileSync(join(SHOTS, `ride${leg}-${n}-${W}x${H}.png`), await page.screenshot());
  // what the ride reports, in real pixels
  const read = () => P(() => {
    const d = window.__shipLeg.debug(), k = FIT.last.k || 1, r = document.querySelector("canvas").getBoundingClientRect();
    const on = (b) => b && { x: r.left + b.x * k, y: r.top + b.y * k, w: b.w * k, h: b.h * k };
    return { tag: d.tag && { text: d.tag.text, ...on(d.tag) }, bubble: on(d.bubbleBox), mops: on(d.rects.mops), squatch: on(d.rects.squatch), sign: on(d.rects.sign || d.rects.board), spot: on(d.rects.spot), shelf: on(d.rects.shelf), buttons: (d.buttons || []).map((b) => ({ id: b.id, ...on(b) })), phase: d.phase, talkI: d.talkI };
  });
  const gold = (b) => P((b) => {
    const cv = document.querySelector("canvas"), r = cv.getBoundingClientRect(), q = cv.width / r.width, w = Math.round(b.w * q), h = Math.round(b.h * q);
    const d = cv.getContext("2d").getImageData(Math.round((b.x - r.left) * q), Math.round((b.y - r.top) * q), w, h).data;
    let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 245 && Math.abs(d[i + 1] - 207) < 8 && Math.abs(d[i + 2] - 51) < 12) n++;
    return n / (w * h);
  }, b);
  const tap = async (b) => { await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); };
  async function judgeTag(want, thing, name) {
    const r = await read(), t = r.tag;
    g.check(`${at}: the outlined ${name} has the tag "${want}"`, !!t && t.text === want, t);
    if (!t) return;
    const pix = await gold(t);
    g.check(`${at}: the ${name} tag is drawn there, gold, with words at least 14 px`, pix > 0.4 && t.h >= 43, { gold: pix, h: t.h });
    g.check(`${at}: the ${name} tag is whole on the screen`, t.x >= 0 && t.y >= 0 && t.x + t.w <= W && t.y + t.h <= H, t);
    const off = [["the thing itself", thing(r)], ["Mops", r.mops], ["Squatch", r.squatch], ["the sign", r.sign], ...r.buttons.map((b) => [b.id, b])].filter(([, b]) => b && overlap(box(t), box(b)) > 0.005).map(([n]) => n);
    g.check(`${at}: the ${name} tag covers no face, sign, button or the thing itself`, off.length === 0, { off, t });
    const T = thing(r), gapX = Math.max(T.x - t.x - t.w, t.x - T.x - T.w, 0), gapY = Math.max(T.y - t.y - t.h, t.y - T.y - T.h, 0);
    g.check(`${at}: the ${name} tag is right beside it`, Math.hypot(gapX, gapY) < 46, { gapX, gapY });
    await shot("14-" + name);
  }

  if (tall) { // take-off and card: the one drawing of the ship
    await sleep(500);
    const l = await P(() => window.__drawnNow());
    if (leg > 1) { g.check(`${at}: the ship taking off is Zip's one drawing`, l.filter((d) => d.fn === "drawZipShip").length === 1, l); await shot("02-takeoff"); }
    await P(() => { const s = document.querySelector("canvas").__leg; s.phase = "card"; });
    await sleep(200);
    if (leg > 1) { g.check(`${at}: the ship on the trip card is Zip's one drawing`, (await P(() => window.__drawnNow())).some((d) => d.fn === "drawZipShip")); await shot("02-card"); }
  }
  await P(() => { document.querySelector("canvas").__leg.phase = "cabin"; });
  await sleep(400);
  if (leg === 3) {
    const r = await read();
    g.check(`${at}: the sleeping robot is clear of Mops and Squatch`, overlap(box(r.spot), box(r.mops)) === 0 && overlap(box(r.spot), box(r.squatch)) === 0, r);
    await shot("28-robot");
  }
  await judgeTag("TALK · Mops", (r) => r.mops, "Mops");
  // tapping Mops does what it did: he talks, and the tag is gone while he does
  const m = (await read()).mops;
  await page.mouse.click(m.x + m.w / 2, m.y + m.h * 0.6);
  await page.waitForFunction(() => window.__shipLeg.debug().talkI >= 0 && !!window.__shipLeg.debug().bubbleBox, { timeout: 10000 });
  g.check(`${at}: no tag while Mops talks`, (await read()).tag === null);
  await P(() => { const s = document.querySelector("canvas").__leg; s.bubble = null; s.talkI = -1; s.talked = true; });
  await page.waitForFunction(() => { const s = document.querySelector("canvas").__leg; return !s.sq.moving && !s.mo.moving; }, { timeout: 8000 });
  await sleep(300);
  await judgeTag("LOOK · shelf", (r) => r.shelf, "shelf");
  // a game, through the shelf, and back: the bubble hides neither of them
  await tap((await read()).shelf);
  await page.waitForFunction(() => window.__shipLeg.debug().phase === "shelf", { timeout: 9000 });
  await sleep(200);
  await tap((await read()).buttons.find((b) => b.id === "game0"));
  await sleep(300);
  await tap((await read()).buttons.find((b) => b.id === "done"));
  await sleep(400);
  const after = await read(), drawn = await P(() => window.__drawnNow());
  const sq = drawn.find((d) => d.fn === "drawSquatch"), mo = drawn.find((d) => d.fn === "drawMops");
  if (leg < 3) g.check(`${at}: Mops speaks after the game`, !!after.bubble);
  if (after.bubble) {
    const face = { x0: sq.x0, x1: sq.x1, y0: sq.y0 + sq.h * 0.06, y1: sq.y1 }, bb = { ...box(after.bubble), y0: after.bubble.y - 20 };
    g.check(`${at}: Mops's bubble after a game does not cover Squatch`, overlap(bb, face) < 0.02, { bubble: after.bubble, sq });
  }
  g.check(`${at}: after a game they stand apart`, sq.x1 - 14 <= mo.x0 || mo.x1 - 14 <= sq.x0, { sq, mo });
  await shot("27-after-game");

  // the landing pads: nothing painted where the ring and the blank box were (the ship still high, nobody there yet)
  if (leg > 1) {
    await P(() => { const s = document.querySelector("canvas").__leg; s.bubble = null; s.phase = "landing"; s.t = 0.5; });
    await sleep(60);
    const odd = await P((leg) => {
      const cv = document.querySelector("canvas"), d = cv.getContext("2d").getImageData(0, Math.floor(cv.height * 0.6), cv.width, Math.floor(cv.height * 0.4)).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (leg === 2 ? d[i] > 165 && d[i + 1] > 165 && d[i + 2] > 160 : d[i + 2] > 200 && d[i] < 90) n++;
      return n;
    }, leg);
    g.check(`${at}: ${leg === 2 ? "no pale ring on the Phobos pad" : "no blank blue box on the Mars pad"}`, odd === 0, odd);
    await shot("37-pad");
  }
  await P(() => { const s = document.querySelector("canvas").__leg; s.bubble = null; s.phase = "arrived"; s.t = 2; });
  await sleep(300);
  const land = await P(() => window.__drawnNow());
  const big = land.filter((d) => ["drawSquatch", "drawMops"].includes(d.fn));
  g.check(`${at}: on the landing everyone is at least a tenth of the picture's height`, big.length === (leg === 1 ? 1 : 2) && big.every((d) => d.h >= H * 0.1), big);
  g.check(`${at}: on the landing everyone is whole on the screen and clear of NEXT`, big.every((d) => d.x0 >= 0 && d.x1 <= W && d.y1 <= H), big);
  const next = (await read()).buttons.find((b) => b.id === "next");
  g.check(`${at}: NEXT covers nobody`, big.every((d) => overlap(d, box(next)) === 0), { next, big });
  if (leg > 1) g.check(`${at}: the ship that landed is Zip's one drawing`, land.filter((d) => d.fn === "drawZipShip").length === 1);
  await shot("landing");

  if (leg === 1 && W < H) { // Isfred's office: the closet, the posters and the desk are whole
    await P(() => { window.__shipLeg.jumpCut(5); });
    await sleep(700);
    // the desk and the posters stop before the edge: the screen's last column is plain wall and floor
    const edge = await P(() => {
      const cv = document.querySelector("canvas"), x = Math.round(cv.width * 0.985), d = cv.getContext("2d").getImageData(x, 0, 1, cv.height).data, tones = new Set();
      let dark = 0; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; if (v < 190) dark++; tones.add(d[i] >> 4); }
      return { dark, h: cv.height };
    });
    g.check(`${at}: nothing in Isfred's office is cut off at the right`, edge.dark < edge.h * 0.02, edge);
    await shot("30-office");
  }
  await ctx.close();
}

// the Tic-Tac-Toe menu against another shelf game's: the same places, colours and lettering (it has one more row, CLASSIC / BIG)
for (const [W, H] of [[390, 844], [390, 640]]) {
  const menu = async (file, ids) => {
    const ctx = await g.browser.createBrowserContext(), page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(file + ": " + e.message));
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { window.SHIP_DEBUG = true; window.__words = {}; const own = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { window.__words[t] = { font: this.font, ink: this.fillStyle }; return own.call(this, t, ...a); }; });
    await page.goto(`http://127.0.0.1:${PORT + PORT_OFFSET}/ship/${file}.html`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => !!window.__game, { timeout: 10000 });
    await sleep(500);
    const r = await page.evaluate((ids) => {
      const cv = document.querySelector("canvas"), b = cv.getBoundingClientRect(), q = cv.width / b.width, x = cv.getContext("2d"), list = window.__game._controls().controls, o = {};
      for (const id of ids) { const c = list.find((c) => c.id === id); o[id] = c && { x: c.x, y: c.y, w: c.w, h: c.h, ink: [...x.getImageData(Math.round((c.x + c.w / 2 - b.left) * q), Math.round((c.y + 8 - b.top) * q), 1, 1).data].slice(0, 3).join() }; }
      return { o, words: window.__words };
    }, ids);
    if (SHOTS) writeFileSync(join(SHOTS, `38-menu-${file}-${W}x${H}.png`), await page.screenshot());
    await ctx.close();
    return r;
  };
  const mine = await menu("tictactoe", ["pickMops", "pickTwo", "lvl-normal", "lvl-hard", "rules", "skip", "varClassic", "varBig"]), ref = await menu("crazyeights", ["mode-mops", "mode-two", "lvl-normal", "lvl-hard", "rules", "skip"]);
  const at = `the Tic-Tac-Toe menu at ${W}x${H}`;
  for (const [a, b] of [["pickMops", "mode-mops"], ["pickTwo", "mode-two"], ["lvl-normal", "lvl-normal"], ["lvl-hard", "lvl-hard"], ["rules", "rules"], ["skip", "skip"]]) {
    const m = mine.o[a], r = ref.o[b];
    g.check(`${at}: ${a} has the other menus' colour`, !!m && !!r && m.ink === r.ink, { m, r });
    // (Tic-Tac-Toe is designed for a taller screen, so on a short phone the whole page is a little smaller; the places are judged at full size)
    if (H === 844) g.check(`${at}: ${a} stands where the other menus have it`, !!m && !!r && Math.abs(m.x - r.x) < 6 && Math.abs(m.y - r.y) < 24 && Math.abs(m.w - r.w) < 6, { m, r });
  }
  const family = (f) => f.replace(/^.*?px\s*/, "").toLowerCase().split(",")[0].trim();
  const t = mine.words["TIC-TAC-TOE"], c = ref.words["CRAZY EIGHTS"];
  g.check(`${at}: the title has the other menus' lettering`, !!t && !!c && t.ink === c.ink && /^900/.test(t.font) && family(t.font) === family(c.font), { t, c });
  g.check(`${at}: CLASSIC and BIG are buttons like the rest`, mine.o.varClassic.h >= 43 * (H === 844 ? 1 : 0.75) && mine.o.varClassic.ink === "255,255,255" && mine.o.varBig.ink === "52,120,246", mine.o);
}

// one drawing: no page keeps its own copy
for (const f of ["ship/leg1.html", "ship/leg2.html", "ship/leg3.html", "pieces/pumpbell.html", "pieces/zip-ride.html"]) {
  const s = readFileSync(join(root, f), "utf8");
  g.check(`${f} has no ship drawing of its own`, !/function (drawZipShip|drawRideShip)\b/.test(s));
}

// opened from the story, each ride has the sound button on top, where a finger can reach it
for (const leg of [{ n: 1, panel: "tally", start: "sceneG0" }, { n: 2, panel: "tally2", start: "sceneP0" }, { n: 3, panel: "tally3", start: "sceneM0" }]) {
  const { ctx, page } = await g.open("?ch=1", { width: 390, height: 844 });
  for (let i = 0; i < 15; i++) await page.evaluate(() => window.__ss && window.__ss.tick(0.05));
  await page.evaluate((leg) => {
    const n = window.__ss.op;
    n.scene = "Q9"; n.cur = { k: "panel", id: leg.panel }; n.q = [{ k: "do", f: () => window.__ss[leg.start]() }]; n.bt = 1; n.ctrl = false;
  }, leg);
  await page.evaluate(() => { window.__ss.tick(0.05); window.__ss.op.bt = 1; window.__ss.opTap(); });
  let sound = null;
  for (let i = 0; i < 60 && !(sound && sound.leg); i++) {
    await sleep(150);
    await page.evaluate(() => window.__ss.tick(0.05)).catch(() => {}); // (the ride's frame loading can end this call; the ride is still up)
    sound = await page.evaluate(() => {
      const b = document.getElementById("ss-sound"), r = b && b.getBoundingClientRect(), top = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { leg: !!document.getElementById("ssq-ship-leg"), there: !!b, w: r && r.width, h: r && r.height, onTop: !!top && (top === b || b.contains(top)) };
    });
  }
  await sleep(1200);
  g.check(`ride ${leg.n} opened from the story shows the sound button`, !!sound && sound.leg && sound.there && sound.onTop && sound.w >= 24, sound);
  if (SHOTS) writeFileSync(join(SHOTS, `ride${leg.n}-sound-in-story.png`), await page.screenshot());
  await ctx.close();
}
g.check("no page errors", errors.length === 0, errors);
await g.finish("ship-rides-look");
