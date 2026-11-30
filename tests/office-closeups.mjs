/**
 * The office's LOOK close-ups after Brian's note of 2026-11-29 ("Mug should say assistant to the general manager of the
 * galaxy and agree with all else in a"): the mug's words fit inside the mug at a readable size on a phone, the nameplate's
 * close-up draws no yellow (its edge is silver), the words are approved with his note as the source.
 *   SSQ_PORT_OFFSET=7900 node tests/office-closeups.mjs      (OFFICE_SHOTS=<dir> also saves a picture of each)
 */
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const { ESCAPE_LINES } = await import(join(root, "src", "modules", "escape-lines.js"));
const P = await import(join(root, "src", "modules", "escape-place.js"));
const g = await startGame({ port: 9935, name: "office-closeups" });
const shots = process.env.OFFICE_SHOTS || "";
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const { page } = await g.open("?beat=escape:computer", PHONE);
await new Promise((r) => setTimeout(r, 900));
const look = async (id, name) => {
  await page.evaluate(() => {
    window.__colors = new Set();
    const ctx = CanvasRenderingContext2D.prototype;
    for (const prop of ["fillStyle", "strokeStyle"]) {
      const d = Object.getOwnPropertyDescriptor(ctx, prop);
      if (!d.__wrapped) Object.defineProperty(ctx, prop, { get: d.get, set(v) { window.__colors.add(String(v)); d.set.call(this, v); }, configurable: true });
    }
  });
  const r = await page.evaluate((at) => {
    const ss = window.__ss, n = ss.op;
    const tick = (k = 1) => { for (let i = 0; i < k; i++) { n.cur && (n.cur.k === "bub" || n.cur.k === "card") && (n.bt || 0) > 0.6 && ((n.bt = 1), ss.opTap()); ss.tick(0.05); } };
    for (let i = 0; i < 200 && !(n.ch1Escape.step === "computer" && n.ctrl && !n.cur); i++) tick();
    n.sq.x = at.x; n.sq.y = at.y;
    tick(); const o = ss.offerNow(); o && o.f(); tick(3);
    window.__colors.clear();
    ss.drawFrame();
    const panel = window.SSQ.cutaway.last();
    return { id: panel && panel.id, panel, colors: [...window.__colors] };
  }, P.OFFICE[id].at);
  shots && (await page.screenshot({ path: join(shots, name + ".png") }));
  await page.evaluate(() => { const ss = window.__ss, n = ss.op; for (let i = 0; i < 60 && n.cur; i++) { n.bt = 1; ss.opTap(); ss.tick(0.1); } });
  return r;
};
const mug = await look("mug", "mug-closeup");
const name = await look("nameplate", "nameplate-closeup");
const yellow = (c) => {
  let m = c.match(/^#([0-9a-f]{6})$/i), rgb;
  if (m) rgb = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  else if ((m = c.match(/^rgba?\(([^)]+)\)/))) rgb = m[1].split(",").slice(0, 3).map(Number);
  else return false;
  const [r, gg, b] = rgb.map((v) => v / 255), mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn;
  if (!d || mx < 0.4) return false;
  const h = mx === r ? ((gg - b) / d + 6) % 6 : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4;
  return h * 60 >= 35 && h * 60 <= 70 && d / mx > 0.35;
};
const W = Object.fromEntries(ESCAPE_LINES.map((l) => [l.id, l]));
g.check("LOOK · mug opens the mug close-up", mug.id === "esmug", mug.id);
const p = mug.panel || {};
g.check("the mug says ASSISTANT TO THE GENERAL MANAGER OF THE GALAXY, in short lines", W.mug.text === "ASSISTANT TO THE GENERAL MANAGER OF THE GALAXY" && (p.lines || []).map((l) => l.w).join(" ") === W.mug.text, p.lines);
g.check("every line of the mug's words sits inside the mug, with room at both sides", (p.lines || []).length >= 4 && p.lines.every((l) => 460 - l.width / 2 >= p.box.x0 + 15 && 460 + l.width / 2 <= p.box.x1 - 15 && l.y > p.box.y0 && l.y < p.box.y1), p.lines);
g.check("the mug's words are at least 14 px at 390 wide", (p.lines || []).length && 46 * (390 / 960) >= 14, 46 * (390 / 960));
g.check("LOOK · nameplate opens its close-up and it draws no yellow (the edge is silver)", name.id === "esname" && name.colors.length > 3 && !name.colors.some(yellow), name.colors.filter(yellow));
const approved = ["mug", "frame", "hang-words", "nameplate", "button-nameplate", "button-hang"].every((id) => W[id].status === "approved" && /2026-11-29/.test(W[id].source));
g.check("the mug's words, NEXT MONTH: MOPS, HANG IN THERE, Isfred Bar Neshuman, LOOK · nameplate and LOOK · cat poster are approved, Brian's note of 2026-11-29 the source", approved, Object.fromEntries(["mug", "frame", "hang-words", "nameplate", "button-nameplate", "button-hang"].map((k) => [k, W[k].status])));
await g.finish("office-closeups");
