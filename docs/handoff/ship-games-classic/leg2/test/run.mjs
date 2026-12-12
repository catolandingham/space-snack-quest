// Leg 2 test: headless Chromium, phone upright 390x844 with touch, iPad sideways 1024x768 with a mouse.
import { chromium } from "/workspace/ship-trip/leg1/test/node_modules/playwright/index.mjs";
const FILE = "file:///workspace/ship-trip/leg2/leg2.html";
const SHOTS = "/workspace/ship-trip/leg2/shots/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function check(name, ok, extra) { results.push({ name, ok: !!ok, extra }); console.log((ok ? "ok   " : "FAIL ") + name + (ok || extra === undefined ? "" : "  " + JSON.stringify(extra))); }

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
  const tapFree = async (r) => {
    const d = await dbg(), inside = (q, x, y) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h;
    for (const fy of [0.5, 0.3, 0.7, 0.15, 0.85]) for (const fx of [0.5, 0.3, 0.7, 0.15, 0.85]) {
      const x = r.x + r.w * fx, y = r.y + r.h * fy;
      if (!inside(d.rects.mops, x, y) && !inside(d.rects.squatch, x, y)) return tap(x, y);
    }
    throw new Error("thing fully covered " + JSON.stringify({ r, m: d.rects.mops, s: d.rects.squatch }));
  };
  const waitPhase = async (p, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await dbg()).phase === p) return true; await sleep(80); } return false; };
  const waitIdle = async (ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const d = await dbg(); if (!d.sq.moving && !d.mo.moving) return true; await sleep(80); } return false; };
  const ended = () => page.evaluate(() => window.__shipLegEnded || 0);
  let minBtn = 999, minText = 999;
  const audit = async (label) => {
    const d = await dbg();
    for (const b of d.buttons) minBtn = Math.min(minBtn, b.w, b.h);
    minText = Math.min(minText, d.minTextPx);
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
  await sleep(700);
  check(tag + " starts with the take-off from the gas stop", (await dbg()).phase === "takeoff" && (await dbg()).leg === 2);
  await shot("01-takeoff"); await audit("takeoff");
  await sleep(1300); await shot("01b-takeoff-lift"); await audit("takeoff lift");
  check(tag + " card after take-off", await waitPhase("card"));
  await sleep(300); await shot("02-card"); await audit("card");
  await page.keyboard.press("Space"); await page.keyboard.press("Enter"); await sleep(200);
  check(tag + " Space/Enter do not close the card", (await dbg()).phase === "card");
  await tapBtn("ok");
  check(tag + " card closes on OK", (await dbg()).phase === "cabin");
  await sleep(300); await shot("03-cabin"); await audit("cabin");
  check(tag + " no DONE PLAYING before the talk", !(await btn("doneplaying")));
  // walk
  let d = await dbg();
  await tap(d.W * 0.2, d.H * 0.72); await waitIdle(); await sleep(200);
  d = await dbg(); check(tag + " tap on the floor walks Squatch there", Math.abs(d.sq.nx - 0.2) < 0.03, d.sq.nx);
  // bench before the talk only bounces
  // talk
  await tapRect(d.rects.mops, 0.5); await waitIdle(); await sleep(500);
  const lines = [];
  for (let i = 0; i < 8; i++) {
    d = await dbg(); if (!d.bubble) break;
    lines.push(d.bubble); await shot("04-talk-" + (i + 1)); if (i === 0) await audit("talk");
    await sleep(450); await tap(d.W * 0.5, d.H * 0.66); await sleep(150);
  }
  d = await dbg();
  check(tag + " the talk runs all 6 lines, each waiting for a tap", lines.length === 6 && d.talked, lines);
  check(tag + " no beard comes off during the talk (Squatch is plain, no disguise)", d.sq.beard === true);
  check(tag + " DONE PLAYING shows after the talk", !!(await btn("doneplaying")));
  // things to tap
  for (const [k, n, want] of [["board", "05-board", "The board says Phobos. Then Mars."], ["gauge", "06-gauge", "We filled the tank. That's our ticket."]]) {
    d = await dbg(); await tapFree(d.rects[k]); await waitIdle(); await sleep(400);
    d = await dbg(); check(tag + " " + k + " gives Mops's line", d.bubble === want, d.bubble); await shot(n);
    await sleep(3000);
  }
  // the soup spill: Mops scrubs it with his beard
  d = await dbg(); await tapFree(d.rects.spot); await sleep(700);
  d = await dbg(); check(tag + " tapping the spill sends Mops to scrub it", d.spot.t >= 0 || d.mo.moving || d.mo.mood === "headbutt", d.spot);
  await sleep(600); await shot("07-spill-scrub");
  await waitIdle(); await sleep(1800);
  d = await dbg(); check(tag + " the spill is cleaned, Mops: 'Old habits, kiddo.'", d.spot.clean && d.bubble === "Old habits, kiddo.", { spot: d.spot, b: d.bubble }); await shot("07b-spill-clean");
  await sleep(3000);
  // Squatch (plain): a tap gives a happy wave
  d = await dbg(); const had = d.sq.beard; await tapRect(d.rects.squatch, 0.5); await sleep(1500); d = await dbg(); check(tag + " tapping Squatch just makes him wave happily (no beard to move any more)", d.sq.beard === had); await shot("08-beard");
  const tapMops = async () => { const d = await dbg(), m = d.rects.mops, q = d.rects.squatch, inside = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    for (const fy of [0.5, 0.35, 0.7]) for (const fx of [0.5, 0.25, 0.75, 0.1, 0.9]) { const x = m.x + m.w * fx, y = m.y + m.h * fy; if (!inside(q, x, y)) return tap(x, y); } return tapRect(m, 0.5); };
  await tapMops(); await waitIdle(); await sleep(400); d = await dbg(); check(tag + " Mops bleats after the talk", d.bubble === "Weeee-eenn-nnttt!", d.bubble); await shot("09-bleat");
  await sleep(3000);
  // the ostrich
  d = await dbg(); const pts = d.ostrichPts;
  await tap(pts[3][0], pts[3][1]); d = await dbg(); check(tag + " a middle star doesn't start the ostrich", d.ostrich.got.length === 0);
  for (let i = 0; i < pts.length; i++) { await tap(pts[i][0], pts[i][1]); await sleep(120); if (i === 4) await shot("10-ostrich-dots"); }
  await sleep(900); d = await dbg(); check(tag + " the ostrich completes and runs", d.ostrich.done && d.ostrich.runT > 0, d.ostrich); await shot("11-ostrich-run"); await audit("ostrich run");
  await sleep(3000);
  check(tag + " onSecret called once", (await page.evaluate(() => window.__shipLegSecret)) === 1);
  // the ostrich's stars lie inside the window and away from the planets' discs
  { const w = d.rects.win; check(tag + " the ostrich's stars are inside the window", pts.every(([x, y]) => x > w.x + 8 && x < w.x + w.w - 8 && y > w.y + 8 && y < w.y + w.h - 8)); }
  // the shelf
  await waitIdle(); await sleep(500);
  d = await dbg(); await tapFree(d.rects.shelf); await waitIdle(); await sleep(300);
  check(tag + " the shelf opens", (await dbg()).phase === "shelf"); await shot("12-shelf"); await audit("shelf");
  d = await dbg();
  const gameBtns = d.buttons.filter((b) => /^game\d$/.test(b.id));
  check(tag + " the shelf lists nine games and WALK AWAY, all on screen", gameBtns.length === 9 && d.buttons.some((b) => b.id === "walkaway") && d.buttons.every((b) => b.y >= 0 && b.y + b.h <= d.H && b.x >= 0 && b.x + b.w <= d.W), d.buttons);
  await tapBtn("walkaway"); check(tag + " WALK AWAY closes the shelf", (await dbg()).phase === "cabin");
  // every game slot starts (stubs in leg2.html), DONE brings back the cabin with a Mops line
  const names = await page.evaluate(() => SHIP_GAME_SLOTS.map((g) => g.name));
  check(tag + " newest games first", names.slice(0, 3).join("|") === "CRAZY EIGHTS|CODE BREAKER|HIDE THE SNACKS", names);
  for (let i = 0; i < 9; i++) {
    d = await dbg(); await tapFree(d.rects.shelf); await waitIdle(); await sleep(250);
    if ((await dbg()).phase !== "shelf") { check(tag + " shelf reopens for game " + (i + 1), false); continue; }
    await tapBtn("game" + i); await sleep(250); d = await dbg();
    const okStart = d.phase === "game";
    if (i === 0 || i === 2) { await shot("13-stub-" + names[i].toLowerCase().replace(/ /g, "-")); await audit("stub " + names[i]); }
    await tapBtn("done"); await sleep(350); d = await dbg();
    check(tag + " game " + (i + 1) + " (" + names[i] + ") starts and DONE returns with a Mops line", okStart && d.phase === "cabin" && !!d.bubble, { okStart, phase: d.phase, b: d.bubble });
    await sleep(2900);
  }
  d = await dbg(); check(tag + " nine games counted (no limit)", d.gamesPlayed === 9, d.gamesPlayed);
  await shot("14-after-game");
  // DONE PLAYING -> seating -> landing
  await tapBtn("doneplaying"); await waitIdle(); await sleep(500); d = await dbg();
  check(tag + " DONE PLAYING sits them down", d.phase === "seating" || d.phase === "landing", d.phase); await shot("15-seated");
  check(tag + " the landing plays", await waitPhase("landing", 5000)); await sleep(800); await shot("16-landing"); await audit("landing");
  check(tag + " SKIP not up in the first 3 s of the landing", !(await btn("skip")) || (await dbg()).phase !== "landing");
  await sleep(1300); await shot("16b-landing-touch");
  check(tag + " arrived", await waitPhase("arrived", 6000)); await sleep(1500); await shot("17-arrived"); await audit("arrived");
  await sleep(1500); check(tag + " the arrival waits for a tap", (await dbg()).phase === "arrived" && !(await ended()));
  await page.keyboard.press("Enter"); await page.keyboard.press("Space"); await sleep(200); check(tag + " Enter/Space do not end the arrival", !(await ended()));
  await tapBtn("next"); await sleep(300); check(tag + " NEXT calls onEnd once", (await ended()) === 1); await shot("18-standalone-end");
  const eb = await page.evaluate(() => window.__shipLegEndButton); await tap(eb.x + eb.w / 2, eb.y + eb.h / 2); await sleep(300); check(tag + " PLAY AGAIN restarts", (await dbg()).phase === "takeoff");
  check(tag + " SKIP not up in the first 3 s of the take-off (skip.js rule)", !(await btn("skip")));
  await sleep(3050); { const sk = await btn("skip"), dd = await dbg(); check(tag + " SKIP up 3 s in, top right, 44 high", sk && sk.h === 44 && sk.y === 6 && Math.abs(sk.x + sk.w - dd.W + 6) < 1, sk); }
  await tapBtn("skip"); await sleep(200); check(tag + " SKIP during the take-off ends the leg", (await ended()) === 2);
  // SKIP in the cabin, on the shelf, in the stub game and on the card; the bench works the same as DONE PLAYING
  for (const where of ["card", "cabin", "shelf", "stub", "bench"]) {
    await page.reload(); await sleep(300); await waitPhase("card");
    if (where !== "card") { await tapBtn("ok"); await sleep(200); }
    if (where === "shelf" || where === "stub") { d = await dbg(); await tapFree(d.rects.shelf); await waitIdle(); await sleep(300); }
    if (where === "stub") { await tapBtn("game4"); await sleep(200); }
    if (where === "bench") {
      d = await dbg(); await tapFree(d.rects.bench); await waitIdle(); await sleep(400); d = await dbg();
      check(tag + " before the talk the bench doesn't end the trip", d.phase === "cabin", d.phase);
      continue;
    }
    { const sk = await btn("skip"); check(tag + " SKIP is up in " + where + " (not yellow, top right)", !!sk && sk.y === 6); }
    await tapBtn("skip"); await sleep(200); check(tag + " SKIP works in " + where, (await ended()) === 1);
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
process.exit(bad.length ? 1 : 0);
