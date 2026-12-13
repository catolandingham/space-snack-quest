/**
 * A side piece draws Squatch and Mops with the game's own drawers, and Chapter 1 is unchanged.
 * Phone size 390x844, the same size the kid robot uses.
 *   node tests/piece-host.mjs
 */
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { startGame, root } from "./game-page.mjs";

const g = await startGame({ port: 9104, name: "piece-host" });
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "piece-host");
mkdirSync(SHOTS, { recursive: true });

const WORDS = "On Stormtop Station, fur clogs the air scrubbers. So fur is not allowed. Not even a little.";
const cur = (page) => page.evaluate(() => {
  const c = window.__ss && window.__ss.op && window.__ss.op.cur;
  return c ? { k: c.k, id: c.id, text: c.text } : null;
});
const next = (page) => page.evaluate(() => {
  const ss = window.__ss;
  ss.op.bt = 1;
  ss.opTap();
  for (let i = 0; i < 3; i++) ss.tick(0.05);
});

{
  const { ctx, page, errors } = await g.open("?ch=1", { width: 390, height: 844 });
  for (let i = 0; i < 8 && !(await cur(page)); i++) await page.evaluate(() => window.__ss.tick(0.05));
  const first = await cur(page);
  g.check("Chapter 1 still opens on the fur card", !!first && first.text === WORDS, first && first.text);
  g.check("no piece is up during Chapter 1", await page.evaluate(() => !document.getElementById("ssq-piece") && window.SSQ.pieceUp() === ""));
  g.check("startPiece is on the bridge", await page.evaluate(() => typeof window.SSQ.startPiece === "function"));

  const opened = await page.evaluate(() => window.SSQ.startPiece("cast-check", {}));
  g.check("the cast check opens", opened === true);
  const fr = await page.evaluate(() => { const r = document.getElementById("ssq-piece").getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), iw: innerWidth, ih: innerHeight }; });
  g.check("the piece's frame fills the screen (not an iframe's default 150 px)", fr.w >= fr.iw - 1 && fr.h >= fr.ih - 1, fr);
  let drew = false;
  for (let i = 0; i < 40 && !drew; i++) {
    await page.evaluate(() => window.__ss.tick(0.05));
    drew = await page.evaluate(() => {
      const f = document.getElementById("ssq-piece");
      return !!(f && f.contentWindow && f.contentWindow.__pieceCastLog && f.contentWindow.__pieceCastLog.length >= 2);
    });
  }
  const px = await page.evaluate(() => {
    const f = document.getElementById("ssq-piece");
    const w = f && f.contentWindow;
    const canvas = w && w.document.querySelector("canvas");
    if (!canvas) return null;
    const d = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let fur = 0, white = 0, magenta = 0, yellow = 0;
    for (let i = 0; i < d.length; i += 16) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (r > 80 && r < 140 && g > 40 && g < 90 && b > 15 && b < 70) fur++;
      if (r > 220 && g > 220 && b > 220) white++;
      if (r > 200 && g < 40 && b > 200) magenta++;
      if (r > 220 && g > 180 && b < 80) yellow++;
    }
    const back = w.document.getElementById("back");
    const box = back.getBoundingClientRect();
    const font = parseFloat(getComputedStyle(back).fontSize);
    return {
      fur, white, magenta, yellow,
      own: w.__pieceOwn || 0,
      log: (w.__pieceCastLog || []).slice(),
      box: { w: box.width, h: box.height },
      font,
      label: back.textContent,
    };
  });
  g.check("the game's drawers ran, and the piece's own drawers did not", !!px && px.own === 0 && px.log.join() === "squatch,mops" && px.magenta === 0, px);
  g.check("Squatch's fur is on the picture", !!px && px.fur > 20, px && px.fur);
  g.check("Mops's light coat is on the picture", !!px && px.white > 20, px && px.white);
  g.check("no yellow go-here paint on the proof screen", !!px && px.yellow === 0, px && px.yellow);
  g.check("BACK · story is at least 44 px, and the words are at least 14 px", !!px && px.box.w >= 44 && px.box.h >= 44 && px.font >= 14 && px.label === "BACK · story", px);
  await page.screenshot({ path: join(SHOTS, "cast-check-390x844.png") });

  await page.evaluate(() => document.getElementById("ssq-piece").contentDocument.getElementById("back").click());
  for (let i = 0; i < 5; i++) await page.evaluate(() => window.__ss.tick(0.05));
  g.check("BACK leaves the piece and Chapter 1's card is still the fur card", await page.evaluate(() => !document.getElementById("ssq-piece")) && (await cur(page)).text === WORDS);

  await next(page);
  const second = await cur(page);
  g.check("NEXT still continues to the resort card", !!second && second.k === "card" && second.id === "jupiter", second);
  g.check("no page errors", errors.length === 0, errors);
  await ctx.close();
}

{
  const { ctx, page, errors } = await g.open("?piece=cast-check", { width: 390, height: 844 });
  let up = false;
  for (let i = 0; i < 40 && !up; i++) {
    await page.evaluate(() => window.__ss && window.__ss.tick(0.05));
    up = await page.evaluate(() => {
      const f = document.getElementById("ssq-piece");
      return !!(f && f.contentWindow && f.contentWindow.__pieceCastLog && f.contentWindow.__pieceCastLog.length >= 2);
    });
  }
  g.check("?piece=cast-check opens the proof on its own", up === true);
  g.check("the preview open has no page errors", errors.length === 0, errors);
  await ctx.close();
}

await g.finish("piece-host");
