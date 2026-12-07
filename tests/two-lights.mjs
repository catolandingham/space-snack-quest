/**
 * Two kinds of light (Brian, 2026-11-28: "I'm fine with your pick for having two kinds of light... a soft white glow
 * for things"). Yellow (the goal outline, outline.js OUTLINE) means only "the player must go here and act". A thing a
 * line names, while that line is on screen, gets the soft white glow of src/modules/named-glow.js. Checked here: none
 * of these is drawn in the goal yellow, and each gets the white glow:
 *   - in node, with a recording canvas: the party banner (party-art.js drawBanner), DELIVERY on the week calendar
 *     (escape-home-art.js drawWeek), the office code on the pink sheet (escape-art.js drawPinkSheet), the form's box
 *     in the evening's thought picture (evening-pictures.js drawIdeaPicture);
 *   - in the game at phone size: the banner and the flyer in Isfred's hand in P3, and the camera in the loading bay
 *     while Isfred talks about it; and the flyer stops glowing once "I better grab that flyer and save it for Mops." is gone.
 *   node tests/two-lights.mjs
 */
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const mod = (f) => import(join(root, "src", "modules", f));
const { OUTLINE } = await mod("outline.js");
const { NAMED_GLOW } = await mod("named-glow.js");
const GOLD = new Set([OUTLINE.color, "#ffd23f"]);

// A canvas that does nothing but note the colour of every stroke.
function recorder() {
  const log = [];
  const state = { strokeStyle: "#000", fillStyle: "#000", lineWidth: 1, globalAlpha: 1, font: "", textAlign: "", textBaseline: "", lineCap: "", lineJoin: "", shadowBlur: 0, shadowColor: "", filter: "", globalCompositeOperation: "", imageSmoothingEnabled: true };
  const gradient = { addColorStop() {} };
  const note = () => log.push(String(state.strokeStyle).toLowerCase());
  const fns = { stroke: note, strokeRect: note, measureText: (s) => ({ width: String(s).length * 8 }), createLinearGradient: () => gradient, createRadialGradient: () => gradient, createPattern: () => null, getLineDash: () => [], getTransform: () => ({ a: 1, d: 1, e: 0, f: 0 }) };
  const ctx = new Proxy(state, {
    get: (o, k) => (k in fns ? fns[k] : k in o ? o[k] : () => {}),
    set: (o, k, v) => ((o[k] = v), true),
  });
  return { ctx, log };
}
const verdict = (log) => ({ gold: log.filter((c) => GOLD.has(c)).length, white: log.filter((c) => c === NAMED_GLOW.color).length });

const g = await startGame({ port: 9905, name: "two-lights" });
g.check("the named glow is white, not the goal's yellow", NAMED_GLOW.color === "#ffffff" && !GOLD.has(NAMED_GLOW.color), NAMED_GLOW);

{
  const { drawBanner } = await mod("party-art.js");
  const box = { x0: 300, x1: 660, y0: 40, y1: 120 };
  const off = recorder();
  drawBanner(off.ctx, box, 0, 1);
  const on = recorder();
  drawBanner(on.ctx, box, 1, 1);
  const a = verdict(off.log),
    b = verdict(on.log);
  g.check("the party banner, while a line names it, glows soft white and has no yellow line", b.gold === 0 && b.white > a.white, { off: a, on: b });
}
{
  const { drawWeek } = await mod("escape-home-art.js");
  const r = recorder();
  const drew = drawWeek(r.ctx, 60, 1);
  const v = verdict(r.log);
  g.check("DELIVERY on the week calendar glows soft white, not yellow (it is to see, not a place to act)", drew.delivery && v.gold === 0 && v.white > 0, v);
}
{
  const { drawPinkSheet } = await mod("escape-art.js");
  const r = recorder();
  drawPinkSheet(r.ctx, 260, 30, 440, { glowCode: true, t: 1 });
  const v = verdict(r.log);
  g.check("the office code on the pink sheet (Mops's line names it) glows soft white, not yellow", v.gold === 0 && v.white > 0, v);
}
{
  const { drawIdeaPicture } = await mod("evening-pictures.js");
  const r = recorder();
  drawIdeaPicture(r.ctx, "form", 480, 300, 100, () => {}, 1, 1);
  const v = verdict(r.log);
  g.check("the form's box in the evening's thought picture is white, not yellow", v.gold === 0 && v.white > 0, v);
}

// In the game: hook the canvas, run `setup`, draw one frame, and report the strokes near `box` by colour.
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const HOOK = () => {
  const P = CanvasRenderingContext2D.prototype,
    log = (window.__tl = []);
  for (const k of ["stroke", "strokeRect"]) {
    const f = P[k];
    P[k] = function () {
      const m = this.getTransform();
      log.push({ c: String(this.strokeStyle).toLowerCase(), m: [m.a, m.d, m.e, m.f] });
      return f.apply(this, arguments);
    };
  }
};
async function strokes(page, setup) {
  await page.evaluate(`window.__tlHooked || ((window.__tlHooked = true), (${HOOK})())`);
  return page.evaluate(`(() => { const ss = window.__ss, n = ss.op; (${setup})(ss, n); window.__tl.length = 0; ss.drawFrame(); return window.__tl.map((s) => s.c); })()`);
}
async function open(beat) {
  const o = await g.open("?beat=" + beat, PHONE);
  await sleep(1500);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  return o;
}
{
  const { page, errors } = await open("party:P3");
  const base = verdict(await strokes(page, "(ss, n) => { n.ch1PartyNow.glow = 0; n.ch1PartyNow.flyerGlow = false; }"));
  const banner = verdict(await strokes(page, "(ss, n) => { n.ch1PartyNow.glow = 1; }"));
  const flyer = verdict(await strokes(page, "(ss, n) => { n.ch1PartyNow.glow = 0; n.ch1PartyNow.flyerGlow = true; }"));
  g.check("in the game, P3: the banner while a line names it adds soft white strokes and no yellow ones", banner.white > base.white && banner.gold === base.gold, { base, banner });
  g.check("in the game, P3: the flyer in Isfred's hand while a line names it adds soft white strokes and no yellow ones", flyer.white > base.white && flyer.gold === base.gold, { base, flyer });
  g.check("no page errors (P3)", errors.length === 0, errors);
}
{
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(join(root, "src", "modules", "party.js"), "utf8");
  g.check("the flyer stops glowing right after \"I better grab that flyer and save it for Mops.\" (only while that line is on screen)", /say\("sq", "sq-grab-flyer", "whisper"\),\s*\n(\s*\/\/[^\n]*\n)*\s*e\.run\(\(\) => \(\(?P\(\)\.flyerGlow = false\)/.test(src) && /e\.run\(\(\) => \(P\(\)\.flyerGlow = true\)\),\s*\n(\s*\/\/[^\n]*\n)*\s*say\("sq", "sq-grab-flyer"/.test(src));
}
{
  // (the bay's sneak: round 9 fix 30 cut the cargo step this opened before)
  const { page, errors } = await open("bay:sneak");
  const room = await page.evaluate(() => window.__ss.op.room);
  const base = verdict(await strokes(page, "(ss, n) => { n.ch1Bay.camGlow = false; n.ctrl = false; }"));
  const cam = verdict(await strokes(page, "(ss, n) => { n.ch1Bay.camGlow = true; }"));
  g.check("in the loading bay, the camera Isfred talks about glows soft white, with no yellow line", room === "hangar" && cam.white > base.white && cam.gold <= base.gold, { room, base, cam });
  g.check("no page errors (bay)", errors.length === 0, errors);
}
{
  // Brian 2026-11-29, his pick "A": the robot order form's ORDER MORE ROBOTS box (loading-bay.js, "Tick the box to order
  // more robots.") gets the soft white glow, not the yellow outline: nobody can tick it in the bay
  const { drawFormCloseUp } = await mod("loading-bay-art.js");
  const r = recorder();
  drawFormCloseUp(r.ctx, { x0: 40, y0: 40, x1: 700, y1: 480 }, { pulse: 1, t: 1, words: "ORDER MORE ROBOTS" });
  const off = recorder();
  drawFormCloseUp(off.ctx, { x0: 40, y0: 40, x1: 700, y1: 480 }, { pulse: 0, t: 1, words: "ORDER MORE ROBOTS" });
  const v = verdict(r.log),
    v0 = verdict(off.log);
  g.check("the robot order form's box glows soft white while it matters, with no yellow line", v.gold === 0 && v.white > v0.white, { v, v0 });
  const { page, errors } = await open("bay:form");
  const at = await page.evaluate(() => {
    const ss = window.__ss;
    for (let i = 0; i < 1500; i++) {
      ss.drawFrame();
      const t = ss.op.cur && ss.op.cur.b ? ss.op.cur.b.text : "";
      if (/Tick the box/.test(t)) return { text: t, stage: window.SSQ.beat("ch1-bay").debug().state.formStage };
      if (ss.op.cur) ((ss.op.bt = 1), ss.opTap());
      ss.tick(0.1);
    }
    return null;
  });
  const during = verdict(await strokes(page, "(ss, n) => {}"));
  g.check("in the loading bay, while the robot says \"Tick the box to order more robots.\" the box has the soft white glow and no yellow outline is drawn", !!at && at.stage >= 1 && during.gold === 0 && during.white > 0, { at, during });
  g.check("no page errors (order form)", errors.length === 0, errors);
}
await g.finish("two-lights");
