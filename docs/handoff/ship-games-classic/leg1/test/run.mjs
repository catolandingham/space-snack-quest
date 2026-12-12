import { chromium } from "playwright";
const FILE = "file:///workspace/ship-trip/leg1/leg1.html";
const SHOTS = "/workspace/ship-trip/leg1/shots/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function check(name, ok, extra) { results.push({ name, ok: !!ok, extra }); if (!ok) console.log("FAIL", name, extra ?? ""); }

async function run(tag, vp, touch) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !m.text().includes("willReadFrequently")) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  const tap = async (x, y) => { touch ? await page.touchscreen.tap(x, y) : await page.mouse.click(x, y); await sleep(60); };
  const dbg = () => page.evaluate(() => window.__shipLeg.debug());
  const shot = (n) => page.screenshot({ path: SHOTS + tag + "-" + n + ".png" });
  const btn = async (id) => (await dbg()).buttons.find((b) => b.id === id);
  const tapBtn = async (id) => { const b = await btn(id); if (!b) throw new Error("no button " + id); await tap(b.x + b.w / 2, b.y + b.h / 2); };
  const tapRect = async (r, fy = 0.5) => tap(r.x + r.w / 2, r.y + r.h * fy);
  // tap a thing at a spot that neither character is standing in front of (as a kid would)
  const tapFree = async (r) => {
    const d = await dbg(), inside = (q, x, y) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h;
    for (const fy of [0.5, 0.3, 0.7, 0.15, 0.85]) for (const fx of [0.5, 0.3, 0.7, 0.15, 0.85]) {
      const x = r.x + r.w * fx, y = r.y + r.h * fy;
      if (!inside(d.rects.mops, x, y) && !inside(d.rects.squatch, x, y)) return tap(x, y);
    }
    throw new Error("thing fully covered " + JSON.stringify({ r, m: d.rects.mops, s: d.rects.squatch }));
  };
  const waitPhase = async (p, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await dbg()).phase === p) return true; await sleep(80); } return false; };
  const waitIdle = async (ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const d = await dbg(); if (!d.sq.moving) return true; await sleep(80); } return false; };
  let minBtn = 999, minText = 999;
  const audit = async (label) => {
    const d = await dbg();
    for (const b of d.buttons) { minBtn = Math.min(minBtn, b.w, b.h); }
    minText = Math.min(minText, d.minTextPx);
    // yellow pixels with the cues hidden
    const y = await page.evaluate(async () => {
      window.__shipLegHideCues = true; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const c = document.getElementById("leg"), g = c.getContext("2d"), im = g.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < im.length; i += 4) {
        const r = im[i] / 255, gg = im[i + 1] / 255, b = im[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), s = mx ? (mx - mn) / mx : 0;
        if (mx < 0.55 || s < 0.45 || mx === mn) continue;
        let h; if (mx === r) h = ((gg - b) / (mx - mn)) * 60; else if (mx === gg) h = (2 + (b - r) / (mx - mn)) * 60; else h = (4 + (r - gg) / (mx - mn)) * 60;
        h = (h + 360) % 360; if (h >= 45 && h <= 70) n++;
      }
      window.__shipLegHideCues = false;
      return n;
    });
    check(tag + " no yellow (cues hidden) at " + label, y < 40, y + " yellow px");
  };

  await page.goto(FILE);
  await sleep(1200);
  check(tag + " starts with takeoff", (await dbg()).phase === "takeoff");
  await shot("01-takeoff");
  await audit("takeoff");
  check(tag + " card after takeoff", await waitPhase("card"));
  await sleep(300); await shot("02-card"); await audit("card");
  // Space / Enter must not move a card on
  await page.keyboard.press("Space"); await page.keyboard.press("Enter"); await sleep(200);
  check(tag + " space/enter do not close card", (await dbg()).phase === "card");
  await tapBtn("ok");
  check(tag + " card closes on OK", (await dbg()).phase === "cabin");
  await sleep(300); await shot("03-cabin"); await audit("cabin");
  // walk on the floor
  let d = await dbg();
  await tap(d.W * 0.2, d.H * 0.8); await waitIdle(); await sleep(200);
  d = await dbg(); check(tag + " tap floor walks Squatch", Math.abs(d.sq.nx - 0.2) < 0.03, d.sq.nx);
  // talk to Mops
  await tapRect(d.rects.mops, 0.5); await waitIdle();
  await sleep(500);
  const lines = [];
  for (let i = 0; i < 8; i++) {
    d = await dbg(); if (!d.bubble) break;
    lines.push(d.bubble); await shot("04-talk-" + (i + 1)); if (i === 0) await audit("talk");
    await sleep(450); await tap(d.W * 0.5, d.H * 0.75); await sleep(150);
  }
  d = await dbg();
  check(tag + " talk ran all 6 lines", lines.length === 6 && d.talked, lines);
  // tappable things
  for (const [k, n] of [["sign", "05-sign"], ["crate", "06-crate"], ["panel", "07-panel"]]) {
    d = await dbg(); await tapFree(d.rects[k]); await waitIdle(); await sleep(400);
    d = await dbg(); check(tag + " " + k + " gives a Mops line", !!d.bubble, d.bubble); await shot(n);
  }
  d = await dbg(); const had = d.sq.beard; await tapRect(d.rects.squatch, 0.5); await sleep(1500); d = await dbg(); check(tag + " tapping Squatch moves his beard (lap <-> chin)", d.sq.beard === !had); await shot(had ? "08-beard-lap" : "08-beard-on");
  if (had === false) { await tapRect(d.rects.squatch, 0.5); await sleep(1500); d = await dbg(); check(tag + " tapping again puts it back in his lap", d.sq.beard === false); await shot("08-beard-lap"); }
  d = await dbg(); await tapRect(d.rects.mops, 0.5); await waitIdle(); await sleep(400); d = await dbg(); check(tag + " Mops bleats after the talk", d.bubble === "Weeee-eenn-nnttt!", d.bubble); await shot("09-bleat");
  await sleep(3000);
  // the ostrich: a wrong star first (no change), then in order
  d = await dbg();
  const pts = d.ostrichPts;
  await tap(pts[3][0], pts[3][1]); d = await dbg(); check(tag + " a middle star doesn't start the ostrich", d.ostrich.got.length === 0);
  for (let i = 0; i < pts.length; i++) { await tap(pts[i][0], pts[i][1]); await sleep(120); if (i === 4) await shot("10-ostrich-dots"); }
  await sleep(900); d = await dbg(); check(tag + " ostrich completes and runs", d.ostrich.done && d.ostrich.runT > 0, d.ostrich); await shot("11-ostrich-run"); await audit("ostrich run");
  await sleep(3000);
  check(tag + " onSecret called once", (await page.evaluate(() => window.__shipLegSecret)) === 1);
  // the shelf
  await waitIdle(); await sleep(3000);
  d = await dbg(); await tapFree(d.rects.shelf); await waitIdle(); await sleep(300);
  check(tag + " shelf opens", (await dbg()).phase === "shelf"); await shot("12-shelf"); await audit("shelf");
  await tapBtn("walkaway"); check(tag + " walk away closes shelf", (await dbg()).phase === "cabin");
  d = await dbg(); await tapFree(d.rects.shelf); await waitIdle(); await sleep(300);
  await tapBtn("game2"); await sleep(300); d = await dbg(); check(tag + " stub game shows", d.phase === "game"); await shot("13-stub-mancala"); await audit("stub");
  await tapBtn("done"); await sleep(400); d = await dbg(); check(tag + " DONE returns to cabin with a Mops line", d.phase === "cabin" && !!d.bubble, d.bubble); await shot("14-after-game");
  await sleep(3000);
  d = await dbg(); await tapFree(d.rects.shelf); await waitIdle(); await sleep(300); d = await dbg(); check(tag + " shelf opens again (no one-game limit)", d.phase === "shelf", d.phase);
  await tapBtn("game1"); await sleep(300); d = await dbg(); check(tag + " a second game starts", d.phase === "game", d.phase); await tapBtn("done"); await sleep(400); d = await dbg(); check(tag + " second DONE returns to cabin", d.phase === "cabin", d.phase); check(tag + " two games counted", d.gamesPlayed === 2, d.gamesPlayed);
  await sleep(3000);
  // buckle up
  d = await dbg(); await tapFree(d.rects.bench); await waitIdle(); await sleep(500); d = await dbg(); check(tag + " bench starts seating", d.phase === "seating" || d.phase === "landing", d.phase); await shot("15-seated");
  check(tag + " cutscene after seating", await waitPhase("cut", 5000)); await sleep(3000); check(tag + " cutscene waits for a tap", (await dbg()).phase === "cut" && (await dbg()).cut.i === 0); await shot("15b-cutscene");
  await sleep(500); await tapBtn("skip"); await sleep(200); check(tag + " SKIP in the cutscene goes to the landing (not the end)", (await dbg()).phase === "landing" && !(await page.evaluate(() => window.__shipLegEnded)));
  check(tag + " landing", await waitPhase("landing", 4000)); await sleep(1500); await shot("16-landing");
  check(tag + " arrived", await waitPhase("arrived", 6000)); await sleep(1500); await shot("17-arrived"); await audit("arrived");
  await sleep(1500); check(tag + " arrival waits for a tap", (await dbg()).phase === "arrived" && !(await page.evaluate(() => window.__shipLegEnded)));
  await page.keyboard.press("Enter"); await sleep(200); check(tag + " Enter does not end the arrival", !(await page.evaluate(() => window.__shipLegEnded)));
  await tapBtn("next"); await sleep(300); check(tag + " NEXT calls onEnd once", (await page.evaluate(() => window.__shipLegEnded)) === 1); await shot("18-standalone-end");
  // play again from standalone
  const eb = await page.evaluate(() => window.__shipLegEndButton); await tap(eb.x + eb.w / 2, eb.y + eb.h / 2); await sleep(300); check(tag + " PLAY AGAIN restarts", (await dbg()).phase === "takeoff");
  // SKIP during takeoff
  check(tag + " SKIP not up in the first 3 s of the take-off (skip.js rule)", !(await dbg()).buttons.some((b) => b.id === "skip"));
  await sleep(3050); { const sk = (await dbg()).buttons.find((b) => b.id === "skip"); check(tag + " SKIP up 3 s in, top right, 44 high", sk && sk.h === 44 && sk.y === 6 && Math.abs(sk.x + sk.w - (await dbg()).W + 6) < 1, sk); }
  await tapBtn("skip"); await sleep(200); check(tag + " SKIP after 3 s ends", (await page.evaluate(() => window.__shipLegEnded)) === 2);
  // SKIP in the cabin, on the shelf and in the stub game
  for (const where of ["cabin", "shelf", "stub", "card"]) {
    await page.reload(); await sleep(300);
    if (where !== "card" || true) { await waitPhase("card"); }
    if (where !== "card") { await tapBtn("ok"); await sleep(200); }
    if (where === "shelf" || where === "stub") { d = await dbg(); await tapFree(d.rects.shelf); await waitIdle(); await sleep(300); }
    if (where === "stub") { await tapBtn("game0"); await sleep(200); }
    await tapBtn("skip"); await sleep(200); check(tag + " SKIP works in " + where, (await page.evaluate(() => window.__shipLegEnded)) === 1);
  }
  check(tag + " buttons >= 44px", minBtn >= 44, minBtn);
  check(tag + " text >= 14px", minText >= 14, minText);
  check(tag + " no console errors", errors.length === 0, errors);
  await browser.close();
}
await run("phone", { width: 390, height: 844 }, true);
await run("ipad", { width: 1024, height: 768 }, false);
const bad = results.filter((r) => !r.ok);
console.log(results.length + " checks, " + bad.length + " failed");
