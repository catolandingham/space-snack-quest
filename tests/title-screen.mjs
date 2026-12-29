/**
 * Round 9, outside play review of main (2026-11-28), the title screen:
 *   R1. No speaker is painted in the title picture's top right (it was drawn "on" while the real sound button, beside
 *       ↺ since fix 13, could be muted, and tapping it started Chapter 1): no white box or dark speaker shape there.
 *   R2. "♪ I'm floating in space! ♪" is one line at phone size (375 px wide), so the last ♪ never wraps alone.
 *   SSQ_PORT_OFFSET=1700 node tests/title-screen.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9779, name: "title-screen" });
for (const [name, vp] of [
  ["phone", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }],
  ["computer", { width: 1100, height: 800 }],
]) {
  const { page, ctx, errors } = await g.open("", vp);
  const r = await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const ss = window.__ss,
      cv = document.querySelector("canvas"),
      c = cv.getContext("2d"),
      s = cv.width / 960,
      said = [];
    const fill = c.fillText;
    c.fillText = function (t, ...a) {
      said.push(String(t));
      return fill.call(this, t, ...a);
    };
    // (the song bubble shows while he sings: sin(0.8 t) > 0.3)
    ss.game.t = 1;
    ss.drawFrame();
    c.fillText = fill;
    const d = c.getImageData(Math.round((960 - 58) * s), Math.round(10 * s), Math.round(46 * s), Math.round(40 * s)).data;
    let off = 0;
    // (the painted speaker was a white box with a dark speaker shape; Jupiter fills that corner otherwise)
    for (let i = 0; i < d.length; i += 4) ((d[i] > 248 && d[i + 1] > 248 && d[i + 2] > 248) || (d[i] < 50 && d[i + 1] < 50 && d[i + 2] < 60)) && off++;
    return { state: ss.game.state, said, off };
  });
  g.check(`${name}: the title screen is up`, r.state === "title", r.state);
  g.check(`R1 ${name}: no speaker painted in the top right corner`, r.off < 300, r.off); // (Jupiter's dark outline there is about 100; with the speaker it was about 1470)
  g.check(`R2 ${name}: the song line is drawn on one line`, r.said.includes("♪ I'm floating in space! ♪"), r.said.filter((t) => /floating|♪/.test(t)));
  g.check(`${name}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}

// R3 (Brian, 2026-12-12): on an upright phone (390x844) the title card sits at the top and nothing white shows below it, on a normal start
// and after the Chapter 4 ending sends the player back to the title.
{
  const { page, ctx } = await g.open("", { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await new Promise((r) => setTimeout(r, 1500));
  const white = async () => {
    const b64 = await page.screenshot({ encoding: "base64", type: "png" });
    return page.evaluate(async (d) => {
      const im = new Image(); im.src = "data:image/png;base64," + d; await im.decode();
      const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0);
      let n = 0, tot = 0; const px = x.getImageData(0, Math.round(im.height * 0.6), im.width, im.height - Math.round(im.height * 0.6)).data;
      for (let i = 0; i < px.length; i += 4) { tot++; if (px[i] > 240 && px[i + 1] > 240 && px[i + 2] > 240) n++; }
      return n / tot;
    }, b64);
  };
  const st = await page.evaluate(() => window.__ss.game.state);
  g.check("R3 phone 390x844: the title is up", st === "title", st);
  const w = await white();
  g.check("R3 phone 390x844: no white pixels at the bottom of the title", w < 0.01, w);
  await ctx.close();
}
await g.finish("title-screen");
