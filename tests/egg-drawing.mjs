/**
 * The secret behind the crooked photo (Brian, 2026-11-30: "The hidden photo is too easy to find - has the big button to click on").
 * Nothing points to it any more: no LIFT · photo button, no glow, no yellow. Found only by a double tap on the photo itself (the
 * double-tap rule, egg-run.js), in its real drawn bounds with no margin. Checked with real input (pointer events on the gallery's
 * canvas; the game's own tap on the hallway):
 *   1. The photo wall (evening): the big button reads NEXT on the crooked photo, no yellow is near the photo or the button, one tap
 *      on the frame does not lift it (a small wobble at most), a tap beside it does nothing, a double tap on it swings it up.
 *   2. Pickup day, the push through the hallway (as Mops, standing at the photo): the big button never offers LIFT · photo, no
 *      spot offers it, no glow or yellow is near the photo; one tap does nothing; a double tap just off its edge does nothing;
 *      a double tap on it shows the drawing, TAKE · drawing takes it, and the tally counts the secret once.
 *   3. The old button's lines are marked removed with Brian's words, in the lines files and in the sheet.
 *   node tests/egg-drawing.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { traceHallwayPhoto } from "./data/hallway-photo-trace.mjs";

const M = (f) => join(root, "src", "modules", f);
const g = await startGame({ port: 9852, name: "egg-drawing" });
const { EVENING_LINES } = await import(M("evening-lines.js"));
const { PICKUP_LINES } = await import(M("pickup-lines.js"));
const sheet = readFileSync(join(root, "docs", "CH1-LINES-FOR-BRIAN.md"), "utf8");
const QUOTE = "The hidden photo is too easy to find - has the big button to click on";

// ---------- 3. the lines ----------
for (const [name, list, id] of [["evening", EVENING_LINES, "button-lift"], ["pickup", PICKUP_LINES, "button-lift-photo"]]) {
  const l = list.find((x) => x.id === id);
  g.check(`3. ${name}: the "LIFT · photo" line is marked removed, with Brian's quote`, !!l && l.text === "LIFT · photo" && l.status === "removed" && l.source.includes(QUOTE), l);
}
g.check("3. the lines sheet has its Retired section with both LIFT · photo rows and Brian's quote", /^## Retired: the LIFT · photo button/m.test(sheet) && sheet.split("\n").filter((l) => /^\| .*\| Button \| LIFT · photo \| Retired/.test(l) && l.includes(QUOTE)).length === 2);

// Yellow in the game's sense: the one highlight line (#ffcf33, pulsing a little), never the cream, tan or gold of the pictures.
const isYellow = "(r, g, b) => r >= 250 && g >= 195 && g <= 222 && b <= 80";

// ---------- 1. the photo wall ----------
{
  const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true };
  const { page, errors } = await g.open("?beat=evening:37", PHONE);
  await new Promise((r) => setTimeout(r, 900));
  const r = await page.evaluate(async (yellowSrc) => {
    const isY = eval(yellowSrc),
      ss = window.__ss,
      b = window.SSQ.beat("ch1-evening"),
      nap = (ms) => new Promise((q) => setTimeout(q, ms)),
      run = (secs) => {
        for (let i = 0; i < secs * 20; i++) ss.tick(0.05);
      },
      spot = (label) => ss.spotsNow().find((q) => q && q.verb + " · " + q.cap === label);
    const press = (label) => {
      const s = spot(label);
      if (!s) return false;
      s.x != null && ((ss.op.sq.x = s.x), (ss.op.sq.y = s.y));
      ss.tick(0.05);
      const o = ss.offerNow();
      return !!o && o.verb + " · " + o.cap === label && (o.f(), true);
    };
    const tap = (at) => {
      const cv = document.querySelector('canvas[aria-label="photo wall"]');
      for (const k of ["pointerdown", "pointerup"]) cv.dispatchEvent(new PointerEvent(k, { clientX: at.x, clientY: at.y, pointerId: 7, bubbles: true }));
    };
    // the gold pixels in a screen box of the gallery's canvas
    const gold = (x0, y0, x1, y1) => {
      const cv = document.querySelector('canvas[aria-label="photo wall"]'),
        k = cv.width / cv.getBoundingClientRect().width,
        d = cv.getContext("2d").getImageData(Math.max(0, Math.round(x0 * k)), Math.max(0, Math.round(y0 * k)), Math.round((x1 - x0) * k), Math.round((y1 - y0) * k)).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) isY(d[i], d[i + 1], d[i + 2]) && n++;
      return n;
    };
    const out = {};
    out.look = press("LOOK · photos");
    await nap(500);
    for (let i = 0; i < 3; i++) {
      tap(b.viewTargets().next);
      await nap(120);
    }
    run(1);
    await nap(400);
    const T = b.viewTargets();
    out.on4 = T.i === 3 && T.hidden && !T.lifted;
    out.words = T.bigButtonWords;
    out.bigButton = T.bigButton;
    // a second of frames with the clock running: no yellow anywhere near the photo or the big button
    // (the page dots sit below the plaque, far under the photo, and are the pager's own: not part of this region)
    out.gold = [];
    for (let k = 0; k < 6; k++) {
      run(0.2);
      await nap(80);
      out.gold.push(gold(T.photo.x - 185, T.photo.y - 170, T.photo.x + 185, T.photo.y + 170) + gold(T.bigButton.left - 12, T.bigButton.top - 12, T.bigButton.right + 12, T.bigButton.bottom + 12));
    }
    // one tap on the frame: at most a wobble; it is not lifted
    tap(T.photo);
    run(0.7);
    await nap(150);
    out.afterOne = { lifted: b.viewTargets().lifted, lift: b.debug().view.drew.lift, found: window.SSQ.eggsFound().ids };
    // a double tap 3 px outside each of the frame's four edges (at each edge's middle, along its outward normal): nothing
    const C = T.frame,
      mid4 = C.map((p, i) => ({ a: p, b: C[(i + 1) % 4] })),
      cx = C.reduce((t, p) => t + p.x, 0) / 4,
      cy = C.reduce((t, p) => t + p.y, 0) / 4;
    out.edges = [];
    for (const { a, b: e } of mid4) {
      const m = { x: (a.x + e.x) / 2, y: (a.y + e.y) / 2 },
        len = Math.hypot(e.x - a.x, e.y - a.y);
      let nx = -(e.y - a.y) / len,
        ny = (e.x - a.x) / len;
      (m.x + nx - cx) * nx + (m.y + ny - cy) * ny < 0 && ((nx = -nx), (ny = -ny));
      const outside = { x: m.x + nx * 3, y: m.y + ny * 3 };
      tap(outside);
      tap(outside);
      run(1.2);
      await nap(100);
      out.edges.push({ lifted: b.viewTargets().lifted, lift: b.debug().view.drew.lift });
    }
    out.afterOff = { lifted: out.edges.some((q) => q.lifted), lift: Math.max(...out.edges.map((q) => q.lift)) };
    // a double tap on the frame
    tap(T.photo);
    tap(T.photo);
    run(0.4);
    await nap(150);
    out.half = b.debug().view.drew.lift;
    run(1.2);
    await nap(150);
    out.afterDouble = { lifted: b.viewTargets().lifted, lift: b.debug().view.drew.lift, thought: !!b.debug().view.drew.thought };
    return out;
  }, isYellow);
  g.check("1. the photo wall opens and photo #4 is the crooked one, still hidden", r.look && r.on4, r);
  g.check("1. the big button reads NEXT on the crooked photo (it never reads LIFT · photo)", r.words === "NEXT", r.words);
  g.check("1. no yellow is near the crooked photo or the big button, in any of six frames", r.gold.length === 6 && r.gold.every((n) => n === 0), r.gold);
  g.check("1. one tap on the frame does not lift it", !r.afterOne.lifted && r.afterOne.lift === 0, r.afterOne);
  g.check("1. a double tap 3 px outside any of the frame's four edges does nothing (no finger margin)", !r.afterOff.lifted && r.afterOff.lift === 0, r.afterOff);
  g.check("1. a double tap on the frame swings it up by itself (about a second) and it stays up, with his thought", r.half > 0 && r.half < 1 && r.afterDouble.lifted && r.afterDouble.lift === 1 && r.afterDouble.thought, { half: r.half, ...r.afterDouble });
  g.check("1. no page errors", errors.length === 0, errors);
  await page.close().catch(() => {});
}

// ---------- 2. pickup day, the hallway ----------
{
  const { page, errors } = await g.open("?beat=pickup", { width: 375, height: 812, isMobile: true, hasTouch: true });
  await new Promise((r) => setTimeout(r, 900));
  // the crooked photo's box, traced here from the locked picture's own pixels (not read from the code's constant)
  const trace = await traceHallwayPhoto(page);
  const box = trace.game;
  const { PK_HALLWAY } = await import(M("pickup-place.js"));
  g.check("2. the traced photo is one small frame (about 44 x 37 picture pixels), not the old 108 x 84 card", trace.picture.x1 - trace.picture.x0 >= 40 && trace.picture.x1 - trace.picture.x0 <= 48 && trace.picture.y1 - trace.picture.y0 >= 33 && trace.picture.y1 - trace.picture.y0 <= 41, trace.picture);
  const K = PK_HALLWAY.photo;
  g.check("2. the code's box (PK_HALLWAY.photo) matches the traced pixels within 1.5 px on every side", !!K && ["x0", "y0", "x1", "y1"].every((k) => Math.abs(K[k] - box[k]) <= 1.5), { code: K, traced: box });
  const r = await page.evaluate(async (box, yellowSrc) => {
    const isY = eval(yellowSrc),
      ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-pickup"),
      S = () => B.debug().state,
      tick = (s = 0.05) => ss.tick(s),
      mid = { x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2 },
      out = {};
    ((n.q = []), (n.cur = null), B.jump("push"));
    for (let i = 0; i < 4; i++) tick();
    window.SSQ.engine().enterRoom("passage", "QB");
    for (let i = 0; i < 4; i++) tick();
    // Mops walks to the wall by a real tap on the floor under the photo
    const floor = { x: mid.x, y: 350 };
    ss.tapAt(floor.x, floor.y);
    for (let i = 0; i < 200 && Math.hypot(n.mo.x - floor.x, n.mo.y - floor.y) > 30; i++) tick(0.05);
    ss.drawFrame();
    out.walked = { mo: [Math.round(n.mo.x), Math.round(n.mo.y)], step: S().step, near: Math.hypot(n.mo.x - floor.x, n.mo.y - floor.y) <= 30 };
    const stars0 = n.stars || 0;
    // gold near the real photo box on the game's canvas (game pixels 960 x 640)
    const gold = () => {
      const cv = document.querySelector("canvas[width='960']") || document.querySelector("canvas"),
        k = cv.width / 960,
        d = cv.getContext("2d").getImageData(Math.round((box.x0 - 40) * k), Math.round((box.y0 - 40) * k), Math.round((box.x1 - box.x0 + 80) * k), Math.round((box.y1 - box.y0 + 80) * k)).data;
      let c = 0;
      for (let i = 0; i < d.length; i += 4) isY(d[i], d[i + 1], d[i + 2]) && c++;
      return c;
    };
    out.gold = [];
    for (let i = 0; i < 6; i++) (tick(0.2), ss.drawFrame(), out.gold.push(gold()));
    const offer = ss.offerNow();
    out.offer = offer ? offer.verb + " · " + offer.cap : "";
    out.spots = ss.spotsNow().map((q) => q.verb + " · " + q.cap);
    out.glow = !!B.debug().drew.photoGlow;
    const dbl = (p) => {
      const a = window.SSQ.thingTap(p.x, p.y);
      tick(0.1);
      const b = window.SSQ.thingTap(p.x, p.y);
      tick(0.6);
      return a || b;
    };
    // one tap on the photo: nothing shows
    ss.tapAt(mid.x, mid.y);
    tick(0.6);
    out.afterOne = { cu: S().cu, found: window.SSQ.eggsFound().ids.slice() };
    // a double tap 3 px outside each edge of the real box: nothing, and the tap is not swallowed
    out.off = [{ x: box.x0 - 3, y: mid.y }, { x: box.x1 + 3, y: mid.y }, { x: mid.x, y: box.y0 - 3 }, { x: mid.x, y: box.y1 + 3 }].map((p) => ({ swallowed: dbl(p), cu: S().cu }));
    // a double tap on each neighbouring photo (the wall's grid: 46 picture px across, 36 down): nothing, not swallowed
    const dx = 46 * 0.75,
      dy = (36 * 640) / 830;
    out.neigh = [];
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [-2, 0], [2, 0]]) {
      const p = { x: mid.x + i * dx, y: mid.y + j * dy };
      out.neigh.push({ at: [Math.round(p.x), Math.round(p.y)], swallowed: dbl(p), cu: S().cu, found: window.SSQ.eggsFound().count });
    }
    // a double tap on the photo: the drawing close, TAKE · drawing
    ss.tapAt(mid.x, mid.y);
    tick(0.1);
    ss.tapAt(mid.x, mid.y);
    tick();
    const take = ss.spotsNow().find((q) => q.verb === "TAKE");
    out.afterDouble = { cu: S().cu, take: take ? take.verb + " · " + take.cap : "", foundBefore: window.SSQ.eggsFound().ids.slice() };
    take && take.f();
    // straight after the take (no tick, no Continue): the saved list already has it
    out.storedAtOnce = localStorage.getItem(window.SSQ.engine().ssqKey("ch1-eggs"));
    for (let i = 0; i < 60; i++) ((n.cur && ((n.bt = 1), ss.opTap())), tick(0.1));
    out.tally = window.SSQ.eggsFound();
    out.after = { kept: S().kept, step: S().step, cu: S().cu, stars: (n.stars || 0) - stars0 };
    // a second visit to the hallway on the push (a ↺, a replay of the step): the photo answers no more, and the count stays 1
    ((n.q = []), (n.cur = null), B.jump("push"));
    for (let i = 0; i < 4; i++) tick();
    window.SSQ.engine().enterRoom("passage", "QB");
    for (let i = 0; i < 4; i++) tick();
    out.again = { swallowed: dbl(mid), cu: S().cu, count: window.SSQ.eggsFound().count, stars: (n.stars || 0) - stars0 };
    return out;
  }, box, isYellow);
  g.check("2. Mops walked to the wall by a real tap on the floor, on the push", r.walked.near && r.walked.step === "push", r.walked);
  g.check("2. the big button never offers LIFT · photo there, and no spot does", !/LIFT/.test(r.offer) && !r.spots.some((s) => /LIFT/.test(s)), { offer: r.offer, spots: r.spots });
  g.check("2. no glow and no yellow within 40 px of the real photo, in any of six frames", !r.glow && r.gold.length === 6 && r.gold.every((c) => c === 0), { glow: r.glow, gold: r.gold });
  g.check("2. one tap on the photo does not show the drawing", r.afterOne.cu === "" && !r.afterOne.found.includes("drawing"), r.afterOne);
  g.check("2. a double tap 3 px outside any edge of the real photo does nothing, and the taps are not taken", r.off.every((o) => o.cu === "" && !o.swallowed), r.off);
  g.check("2. a double tap on any of ten neighbouring photos does nothing, and the taps are not taken", r.neigh.every((o) => o.cu === "" && !o.swallowed && o.found === 0), r.neigh);
  g.check("2. a double tap on the photo shows the drawing, with TAKE · drawing in it", r.afterDouble.cu === "crayon" && r.afterDouble.take === "TAKE · drawing", r.afterDouble);
  g.check("2. TAKE · drawing counts the secret once, pays the stars, and he carries on pushing", r.tally.count === 1 && r.tally.ids.join() === "drawing" && r.after.kept === true && r.after.step === "push" && r.after.cu === "" && r.after.stars > 0, { tally: r.tally, after: r.after });
  g.check("2. coming back to the hallway, the photo no longer answers: the count is still 1 and no stars are paid twice", r.again.cu === "" && !r.again.swallowed && r.again.count === 1 && r.again.stars === r.after.stars, { again: r.again, after: r.after });
  g.check("2. TAKE · drawing pays exactly 2 stars, once (not 0, not 4), even after coming back", r.after.stars === 2 && r.again.stars === 2, { after: r.after, again: r.again });
  g.check("2. the saved list \"ch1-eggs\" in localStorage has drawing at once, with no Continue", r.storedAtOnce === "drawing", r.storedAtOnce);
  // a reload, then Continue: the drawing is still found and the stars are not paid again
  const title = page.url().split("?")[0];
  await page.goto(title, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__ss && window.SSQ && window.SSQ.engine(), { timeout: 15000 });
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await new Promise((r) => setTimeout(r, 600));
  const rl = await page.evaluate(() => {
    const ls = localStorage.getItem(window.SSQ.engine().ssqKey("ch1-eggs"));
    localStorage.setItem(window.SSQ.engine().ssqKey("ch1-part"), "pickup");
    window.SSQ.ch1Continue.begin("pickup");
    for (let i = 0; i < 6; i++) window.__ss.tick(0.05);
    return { ls, found: window.SSQ.eggsFound() };
  });
  g.check("2. after a reload and Continue the drawing is still found, once", rl.ls === "drawing" && rl.found.count === 1 && rl.found.ids.join() === "drawing", rl);
  g.check("2. no page errors", errors.length === 0, errors);
}

await g.finish("egg-drawing");
