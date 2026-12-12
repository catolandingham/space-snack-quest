/**
 * Chapter 2 opens on the lot: they were put off, Dodge Rusty teaches roll-up before the sneak,
 * and the crate goes on to Mars. Phone size 390x844.
 *   node tests/ch2-lot.mjs
 */
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9110, name: "ch2-lot" });
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "ch2-lot");
mkdirSync(SHOTS, { recursive: true });

const cur = (page) => page.evaluate(() => {
  const c = window.__ss && window.__ss.op && window.__ss.op.cur;
  if (!c) return null;
  return { k: c.k, id: c.id, text: c.text || (c.b && c.b.text) || "", who: c.b && c.b.who };
});
const next = (page) => page.evaluate(() => {
  const ss = window.__ss;
  ss.op.bt = 1;
  ss.opTap();
  for (let i = 0; i < 4; i++) ss.tick(0.05);
});

const { ctx, page, errors } = await g.open("?ch=2", { width: 390, height: 844 });
for (let i = 0; i < 20 && !(await cur(page)); i++) await page.evaluate(() => window.__ss.tick(0.05));
const card = await cur(page);
g.check("Chapter 2 opens on the gas-stop card", !!card && card.k === "card" && card.text === "Chapter 2 · Gas Stop", card);
g.check("the goal is to cross the lot", await page.evaluate(() => window.__ss.op.chip === "Squatch: cross the lot to the crate"));
const queued = await page.evaluate(() => window.__ss.op.q.map((row) => (row.b && row.b.text) || row.text || "").join("|"));
g.check("the trooper line and the chili line are gone", !queued.includes("Troopers") && !queued.includes("chili"), queued);
await page.screenshot({ path: join(SHOTS, "arrival-390x844.png") });

await next(page);
const putOff = await cur(page);
g.check("Mops says they were put off here", !!putOff && putOff.who === "mops" && putOff.text === "They put us off here. This is the gas stop.", putOff);

await next(page);
let piece = null;
for (let i = 0; i < 40 && !piece; i++) {
  await sleep(100);
  await page.evaluate(() => window.__ss.tick(0.05));
  piece = await page.evaluate(() => {
    const f = document.getElementById("ssq-piece");
    const w = f && f.contentWindow;
    const canvas = w && w.document.querySelector("canvas");
    const dr = canvas && canvas.__dr;
    if (!dr || !dr._S || dr._S.state == null) return null;
    const s = dr._S;
    const d = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let fur = 0, magenta = 0;
    for (let p = 0; p < d.length; p += 16) {
      const r = d[p], g = d[p + 1], b = d[p + 2];
      if (r > 80 && r < 140 && g > 40 && g < 90 && b > 15 && b < 70) fur++;
      if (r > 200 && g < 40 && b > 200) magenta++;
    }
    return { state: s.state, step: s.introStep, fur, magenta, own: w.__pieceOwn || 0, log: (w.__pieceCastLog || []).slice(0, 4) };
  });
}
g.check("Dodge Rusty is up, and roll-up is taught before the sneak starts", !!piece && piece.state === "intro" && piece.step === 0, piece);
g.check("Squatch in the lot is the game's drawing", !!piece && piece.own === 0 && piece.fur > 10 && piece.magenta === 0 && piece.log.includes("squatch"), piece);
g.check("the pieces-site bar is not on the sneak", await page.evaluate(() => !document.getElementById("ssq-piece").contentDocument.getElementById("ssq-strip")));
await page.screenshot({ path: join(SHOTS, "dodge-rusty-390x844.png") });

const taught = piece && piece.state === "intro" ? await page.evaluate(() => {
  const s = document.getElementById("ssq-piece").contentWindow.document.querySelector("canvas").__dr._S;
  const nextBtn = s.buttons.find((b) => b.id === "next");
  nextBtn.fn();
  return { state: s.state, step: s.introStep };
}) : null;
g.check("the roll-up line waits, and the sneak has not started", !!taught && taught.state === "intro" && taught.step === 1, taught);

await page.evaluate(() => {
  const s = document.getElementById("ssq-piece").contentWindow.document.querySelector("canvas").__dr._S;
  const skip = s.buttons.find((b) => b.id === "skip");
  skip.fn();
});
let gone = null;
for (let i = 0; i < 30 && !(gone && gone.text === "It goes on without us."); i++) {
  await page.evaluate(() => window.__ss.tick(0.05));
  gone = await cur(page);
}
g.check("Mops says the crate goes on without them", !!gone && gone.who === "mops" && gone.text === "It goes on without us.", gone);
await page.screenshot({ path: join(SHOTS, "crate-line-390x844.png") });
g.check("the piece has closed", await page.evaluate(() => !document.getElementById("ssq-piece")));

await next(page);
await next(page);
const gloop = await cur(page);
g.check("then Gloop still calls Rusty, so the diner can follow", !!gloop && gloop.text === "Rusty! Customers want gas!", gloop);
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("ch2-lot");
