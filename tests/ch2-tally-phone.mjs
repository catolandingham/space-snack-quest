/**
 * The end-of-Chapter-2 tally on a phone (390x844): its text rows must not overlap each other, the card's edge, the
 * on-screen buttons or the screen edge. The card is canvas text; on a phone the game raises the type to 14 CSS px
 * (textFloor), so row spacing worked out for 24 px type can collide (2026-12-12: the two-line "never caught" reason
 * overlapped itself and "Total" ran past the bottom of the card, shot docs in snack-quest-shots/ch2-tally).
 * The test records every fillText the tally draws (box from measureText, through the canvas transform).
 *   node tests/ch2-tally-phone.mjs
 */
import { startGame, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9480, name: "ch2-tally-phone" });
const { page, errors } = await g.open("?ch=2", { width: 390, height: 844 });
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await sleep(400);
await page.evaluate(() => {
  window.__rec = [];
  const c = CanvasRenderingContext2D.prototype,
    ft = c.fillText;
  c.fillText = function (t, x, y, ...r) {
    const tm = this.measureText(t),
      tr = this.getTransform();
    window.__rec.push({ t, x, y, align: this.textAlign, w: tm.width, asc: tm.actualBoundingBoxAscent, desc: tm.actualBoundingBoxDescent, m: [tr.a, tr.d, tr.e, tr.f] });
    return ft.call(this, t, x, y, ...r);
  };
});

async function measure(caught) {
  await page.evaluate((caught) => {
    const ss = window.__ss;
    ss.ch2.caught = caught;
    ss.op.cur = { k: "panel", id: "tally2" };
    ss.op.panelT = 1;
    ss.op.bt = 1;
  }, caught);
  await sleep(700);
  await page.evaluate(() => (window.__rec.length = 0));
  await sleep(300);
  return page.evaluate(() => {
    const ss = window.__ss;
    const cv = document.querySelector("canvas"),
      r = cv.getBoundingClientRect(),
      sx = r.width / cv.width,
      sy = r.height / cv.height;
    // only the tally's own words: its title, its lines, and the pieces of the wrapped reason
    const words = ["CHAPTER 2 \u00b7 GAS STOP", ...ss.ch2Tally()];
    const mine = (t) => words.some((w) => w === t || (w.includes(t) && t.length > 8));
    const last = new Map();
    for (const e of window.__rec) mine(e.t) && last.set(e.t, e);
    const rows = [...last.values()].map((e) => {
      const [a, d, tx, ty] = e.m,
        left = e.align === "center" ? e.x - e.w / 2 : e.x;
      return { t: e.t, L: r.left + (tx + a * left) * sx, R: r.left + (tx + a * (left + e.w)) * sx, T: r.top + (ty + d * (e.y - e.asc)) * sy, B: r.top + (ty + d * (e.y + e.desc)) * sy, cx: e };
    });
    const title = rows.find((q) => q.t.startsWith("CHAPTER 2"));
    const tm = title ? last.get(title.t).m : null;
    // the card is m(-260,-230,520,460) after translate(480,320): its box in screen pixels
    const card = tm ? { L: r.left + (tm[2] - 260 * tm[0]) * sx, R: r.left + (tm[2] + 260 * tm[0]) * sx, T: r.top + (tm[3] - 230 * tm[1]) * sy, B: r.top + (tm[3] + 230 * tm[1]) * sy } : null;
    const buttons = [...document.querySelectorAll("button,[role=button]")]
      .filter((b) => b.offsetParent && b.getBoundingClientRect().width > 0)
      .map((b) => {
        const q = b.getBoundingClientRect();
        return { id: b.id || b.textContent.slice(0, 12), L: q.left, R: q.right, T: q.top, B: q.bottom };
      });
    return { rows: rows.map(({ cx, ...q }) => q), card, buttons, vw: innerWidth, vh: innerHeight };
  });
}
const hit = (a, b) => a.L < b.R && b.L < a.R && a.T < b.B && b.T < a.B;
const mark = (s) => `${s.t} [${s.T.toFixed(1)}..${s.B.toFixed(1)}]`;

for (const [caught, label] of [[0, "never caught (two-line reason)"], [2, "caught twice"]]) {
  const m = await measure(caught);
  g.check(`${label}: the tally's rows were drawn`, m.rows.length >= 7 && !!m.card, m.rows.length);
  const overlaps = [];
  for (let i = 0; i < m.rows.length; i++) for (let j = i + 1; j < m.rows.length; j++) hit(m.rows[i], m.rows[j]) && overlaps.push(mark(m.rows[i]) + " x " + mark(m.rows[j]));
  g.check(`${label}: no text row overlaps another`, overlaps.length === 0, overlaps);
  g.check(
    `${label}: every row sits inside the card`,
    !!m.card && m.rows.every((q) => q.L >= m.card.L && q.R <= m.card.R && q.T >= m.card.T && q.B <= m.card.B),
    m.rows.filter((q) => m.card && (q.L < m.card.L || q.R > m.card.R || q.T < m.card.T || q.B > m.card.B)).map(mark).concat(["card " + JSON.stringify(m.card)]),
  );
  g.check(`${label}: no row runs off the screen`, m.rows.every((q) => q.L >= 0 && q.R <= m.vw && q.T >= 0 && q.B <= m.vh), m.rows.map(mark));
  const under = m.rows.flatMap((q) => m.buttons.filter((b) => hit(q, b)).map((b) => q.t + " under " + b.id));
  g.check(`${label}: no row sits under a button`, under.length === 0, under);
}
g.check("no page errors", errors.length === 0, errors);
await g.finish("ch2-tally-phone");
