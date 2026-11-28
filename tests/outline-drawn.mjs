/**
 * Round 9, fixes 66, 67, 68 and the lunch sneak's GIVE · lunch line (src/modules/drawn-bounds.js). Brian 2026-11-28:
 * "outline doesn't seem correctly placed? We really need to fix this" (the line round Mops in the hallway cut across his
 * face), "Yellow half disappears as he gets closer" (the STAY IN HERE poster), "This isn't right ... try to make a
 * universal fix" (the bucket's line sat down and to the right of it), and the crate wipe: "I don't know why it just
 * doesn't outline the whole crate ... before he even cleans it, it changes to eat the stay in here poster."
 *   1. Lunch, GIVE · lunch: the line's box is Mops's real drawing this frame (his pixels, found by drawing the frame with
 *      and without him), within a few pixels each side, and it moves with him.
 *   2. Pickup morning, PACK · bucket: the box is the bucket painted in the locked picture (not the typed box), and the
 *      line round it holds the painted bucket's pixels.
 *   3. Pickup morning, EAT · poster: with Mops walking up to the poster, the only bits of its line that go missing are
 *      where Mops's own pixels are drawn (no box round him cuts it).
 *   4. Pickup morning, the wipe: the goal's box is the whole crate bed at every tuft; each wipe plays (his head down)
 *      before the next, and the goal stays the crate until the last wipe has played.
 *   SSQ_PORT_OFFSET=1700 node tests/outline-drawn.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9763, name: "outline-drawn" });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };

// (in the page) the box of pixels that differ between two grabs of the whole game canvas, in game positions
const DIFF = `(a, b, w, h) => {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) { x < x0 && (x0 = x); x > x1 && (x1 = x); y < y0 && (y0 = y); y > y1 && (y1 = y); }
  }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}`;

// ---------- 1. the lunch sneak: the line round Mops is his drawing ----------
{
  const { page, errors } = await g.open("?ch=1", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  const r = await page.evaluate(`(() => {
    const diff = ${DIFF};
    const ss = window.__ss, n = ss.op, beat = window.SSQ.beat("ch1-lunch"), E = window.SSQ.engine();
    const cv = document.querySelector("canvas"), c = cv.getContext("2d"), W = cv.width, H = cv.height;
    n.q = []; n.cur = null; ss.ch1JumpBeat(22); beat.jump("give");
    for (let i = 0; i < 160 && !(n.ctrl && !n.cur && !n.q.length); i++) ss.tick(0.05);
    const out = { scale: W / 960, at: [] };
    ss.tick(0.05); ss.drawFrame();
    for (const dx of [0, -120]) {
      const mo = E.pos("mops");
      n.mo.x = mo.x + dx;
      n.sq.x = 210; n.sq.y = 470;
      ss.tick(0.02);
      const give = ss.spotsNow().find((q) => q && q.id === "lu-give");
      // his real pixels: the frame without the line (no control), with and without him
      n.ctrl = false; ss.drawFrame();
      const a = c.getImageData(0, 0, W, H).data;
      const keep = n.mo.x; n.mo.x = -900; ss.drawFrame();
      const b = c.getImageData(0, 0, W, H).data;
      n.mo.x = keep; n.ctrl = true; ss.tick(0.02); ss.drawFrame();
      const real = diff(a, b, W, H), s = W / 960;
      out.at.push({ thing: give && give.thing, real: real && { x0: real.x0 / s, y0: real.y0 / s, x1: real.x1 / s, y1: real.y1 / s }, glow: !!(beat.debug().drew || {}).glow, mo: n.mo.x });
    }
    return out;
  })()`);
  const near = (a, b, k) => !!a && !!b && Math.abs(a.x0 - b.x0) <= k && Math.abs(a.x1 - b.x1) <= k && Math.abs(a.y0 - b.y0) <= k;
  for (const [i, q] of r.at.entries())
    g.check(`lunch GIVE · lunch (Mops ${i ? "moved 120 left" : "where he stands"}): the line's box is his drawing this frame, within 6 px each side`, q.glow && near(q.thing, q.real, 6), q);
  g.check("lunch: the line moved with him", r.at.length === 2 && r.at[0].thing && r.at[1].thing && Math.abs(r.at[0].thing.x0 - r.at[1].thing.x0 - 120) <= 3, r.at.map((q) => q.thing));
  g.check("lunch: no page errors", errors.length === 0, errors);
  await page.close();
}

// ---------- 2 to 4. pickup morning at home ----------
async function pickup(step) {
  const o = await g.open("?beat=pickup:" + step, PHONE);
  await o.page.waitForFunction(() => window.__ss.op.room === "closet" && window.__ss.lockedReady, { timeout: 15000 });
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await o.page.evaluate(() => {
    const n = window.__ss.op;
    for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length); i++) window.__ss.tick(0.05);
  });
  return o;
}
{
  const { page, errors } = await pickup("bucket");
  // (the picture is read once it has loaded: a frame or two)
  const r = await page.evaluate(async () => {
    const ss = window.__ss;
    for (let i = 0; i < 20; i++) (ss.tick(0.05), ss.drawFrame(), await new Promise((ok) => setTimeout(ok, 30)));
    const sp = ss.spotsNow().find((q) => q && q.thing && /bucket/.test(q.id || ""));
    return { id: sp && sp.id, thing: sp && sp.thing };
  });
  const typed = { x0: 536, y0: 500, x1: 596, y1: 571 };
  const t = r.thing;
  g.check("PACK · bucket: the box is the bucket painted in the locked picture, not the typed box", !!t && JSON.stringify(t) !== JSON.stringify(typed) && t.x1 - t.x0 > 40 && t.y1 - t.y0 > 40 && t.x0 > 500 && t.x1 < 620, r);
  g.check("PACK · bucket: no page errors", errors.length === 0, errors);
  await page.close();
}
{
  const { page, errors } = await pickup("poster");
  const r = await page.evaluate(async () => {
    const ss = window.__ss,
      n = ss.op,
      cv = document.querySelector("canvas"),
      c = cv.getContext("2d"),
      W = cv.width,
      H = cv.height,
      s = W / 960;
    for (let i = 0; i < 10; i++) (ss.tick(0.05), await new Promise((ok) => setTimeout(ok, 20)));
    const sp = ss.spotsNow().find((q) => q && q.id === "pk-poster");
    const b = sp.thing,
      R = { x: Math.floor((b.x0 - 20) * s), y: Math.floor((b.y0 - 20) * s), w: Math.ceil((b.x1 - b.x0 + 40) * s), h: Math.ceil((b.y1 - b.y0 + 40) * s) };
    const gold = (d, i) => d[i] > 220 && d[i + 1] > 180 && d[i + 1] < 230 && d[i + 2] < 110;
    const grab = () => c.getImageData(R.x, R.y, R.w, R.h).data;
    // the line with Mops far off, and with him right under the poster (where he stands to eat it)
    Object.assign(n.mo, { x: 300, y: 590, f: 1 });
    n.moPose = "stand";
    n.ctrl = true;
    ss.drawFrame();
    const far = grab();
    Object.assign(n.mo, { x: sp.x, y: sp.y, f: 1 });
    ss.drawFrame();
    const near = grab();
    // his own pixels there: the frame with no line (no control), with and without him
    n.ctrl = false;
    ss.drawFrame();
    const withHim = grab();
    n.moPose = "hidden";
    ss.drawFrame();
    const without = grab();
    n.moPose = "stand";
    n.ctrl = true;
    let line = 0,
      lost = 0,
      lostOffHim = 0;
    for (let i = 0; i < far.length; i += 4) {
      if (!gold(far, i)) continue;
      line++;
      if (gold(near, i)) continue;
      lost++;
      const his = Math.abs(withHim[i] - without[i]) + Math.abs(withHim[i + 1] - without[i + 1]) + Math.abs(withHim[i + 2] - without[i + 2]) > 30;
      his || lostOffHim++;
    }
    return { thing: b, line, lost, lostOffHim };
  });
  g.check("EAT · poster: its line is there with Mops far off", r.line > 200, r);
  g.check("EAT · poster: walking up to it, the line goes missing only where Mops's own pixels are drawn (no box cuts it)", r.lostOffHim <= Math.max(6, r.line * 0.01), r);
  g.check("EAT · poster: no page errors", errors.length === 0, errors);
  await page.close();
}
{
  const { page, errors } = await pickup("mop");
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      b = window.SSQ.beat("ch1-pickup") || null;
    const P = window.SSQ.beat(window.SSQ.beatIds().find((id) => /pickup/.test(id)));
    const st = () => P.debug().state;
    const out = { boxes: [], steps: [], poses: [] };
    for (let k = 0; k < 4; k++) {
      const sp = ss.spotsNow().find((q) => q && q.id === "pk-tuft");
      if (!sp) break;
      out.boxes.push(sp.thing);
      // he walks onto the tuft's place: the wipe starts there
      Object.assign(n.mo, { x: sp.x, y: sp.y });
      ss.tick(0.05);
      out.poses.push(n.moPose);
      out.steps.push(st().step);
      // the wipe plays out (0.8 s), the goal still the crate
      for (let i = 0; i < 10; i++) ss.tick(0.05);
      out.steps.push(st().step);
      for (let i = 0; i < 12; i++) ss.tick(0.05);
    }
    out.after = st().step;
    return out;
  });
  const same = r.boxes.length === 4 && r.boxes.every((q) => JSON.stringify(q) === JSON.stringify(r.boxes[0])) && r.boxes[0].x1 - r.boxes[0].x0 > 180;
  g.check("the wipe: the goal's box is the whole crate bed, the same at every tuft", same, r.boxes);
  g.check("the wipe: each tuft's wipe plays (his head down, beard sweeping)", r.poses.length === 4 && r.poses.every((p) => p === "mop"), r.poses);
  g.check("the wipe: the goal stays the crate while the last wipe plays, then moves on to the poster", r.steps.every((s) => s === "mop") && r.after === "poster", r);
  g.check("the wipe: no page errors", errors.length === 0, errors);
  await page.close();
}
await g.finish("outline-drawn");
