/**
 * His eyes show in the plant he hides in, at every moment he is hidden in one (Brian, 2026-11-30, playing the live
 * game: "His eyes disappeared from plant during party (or maybe during robot arrival??) either way, heart breaking!!").
 * The eyes were drawn (a test that only watched for the ellipse calls passed) but the loading bay's plant was painted
 * over them: bay-depth.js (2bcc1605, 2026-11-28) paints the picture's plant back over whoever is behind it, after the
 * bay drew the eyes. So this suite reads REAL PIXELS of the canvas, where the eyes drawing (ga, 10-ch1.js) puts them:
 * two white ovals ("#ffffff", radius 6, 9 either side of the spot) with a dark pupil ("#1e2430", radius 2.4) in each.
 * It checks the party's hall (the middle plant stepping in from P2, watching in P3 through the band and the dance,
 * the flyer sneak P4, and the back plant) and the Day 2 loading bay (HIDE · plant, the robots coming in, the talk).
 * Eyes in crates and the mailbox slot are other drawings and stay.
 *   node tests/plant-eyes-show.mjs
 */
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const hall = await import(join(root, "src", "modules", "party-hall.js"));
const place = await import(join(root, "src", "modules", "loading-bay-place.js"));
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const g = await startGame({ port: 9690, name: "plant-eyes-show" });

// In the page: the eyes' pixels near (x, y). White = the eye ovals, dark = the pupils (the game's outline colour #1e2430).
const READ = `window.__eyePixels = (x, y) => {
  const cv = document.querySelector("canvas"), c = cv.getContext("2d"), k = cv.width / 960;
  const x0 = Math.round((x - 9 - 6 - 5) * k), y0 = Math.round((y - 9) * k), w = Math.round((18 + 12 + 10) * k), h = Math.round(18 * k);
  const d = c.getImageData(x0, y0, w, h).data;
  let white = 0, pupil = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] >= 250 && d[i + 1] >= 250 && d[i + 2] >= 250) white++;
    else if (Math.abs(d[i] - 0x1e) <= 8 && Math.abs(d[i + 1] - 0x24) <= 8 && Math.abs(d[i + 2] - 0x30) <= 8) pupil++;
  }
  return { white, pupil };
};`;
const showing = (r) => r.white >= 8 && r.pupil >= 6;
// He blinks now and then (ga: the ovals squash to a quarter for a third of a second, and for a few pixels' height no white
// shows), so a few misses in a row are a blink; four in a row, or one in five, are not.
const blinkOnly = (samples) => {
  let run = 0, worst = 0, miss = 0;
  for (const r of samples) showing(r) ? (run = 0) : (miss++, worst = Math.max(worst, ++run));
  return { ok: worst <= 3 && miss <= samples.length * 0.2, miss, worst };
};

// ---------- the party hall ----------
const mid = hall.HALL.plants[0].eyes, back = hall.HALL.plants[1].eyes;
async function party(label, url, o) {
  const { page, errors } = await g.open(url, PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await sleep(1400);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await page.evaluate(READ);
  const out = await page.evaluate(
    ({ frames, tap, back, mid, set }) => {
      const ss = window.__ss, n = ss.op, beat = window.SSQ.beat("ch1-party");
      const res = { samples: [], skipped: 0, scenes: [] };
      tap && ss.tapAt(tap[0], tap[1]);
      for (let f = 0; f < frames; f++) {
        ss.tick(0.05);
        n.act && /^HIDE/.test(n.act.verb) && (ss.actionDown(), ss.actionUp());
        if (n.cur && n.cur.b) ((n.bt = 1), ss.opTap());
        if (set && f === 2) Object.assign(n.ch1PartyNow, { hideAt: "back" }), Object.assign(n.sq, { x: 150, y: 384 });
        const p = n.ch1PartyNow;
        ss.drawFrame();
        if (!beat.now() || !p) continue;
        res.scenes[res.scenes.length - 1] !== p.scene && res.scenes.push(p.scene);
        if (p.pose !== "hidden" || n.room !== "hall") continue;
        if (n.cur && n.cur.k === "cutaway") { res.skipped++; continue; }
        if (f % 3) continue;
        const eyes = p.hideAt === "back" ? back : mid;
        // (his eyes drift up to 3 pixels as he follows the band's pairs: the pixel window around them is wide enough)
        res.samples.push(window.__eyePixels(eyes.x, eyes.y));
      }
      return res;
    },
    { frames: o.frames, tap: o.tap || null, back, mid, set: !!o.back }
  );
  const bad = out.samples.filter((s) => !showing(s)), bl = blinkOnly(out.samples);
  g.check(`${label}: eyes visible in ${out.samples.length} frames while hidden (scenes ${out.scenes.join(",")})`, out.samples.length >= (o.min || 20) && bl.ok, { frames: out.samples.length, notShowing: bad.length, worstRun: bl.worst, first: bad[0], skipped: out.skipped });
  g.check(`${label}: no page errors`, errors.length === 0, errors.slice(0, 3));
  await page.close();
}

// P2: he walks to the middle plant and steps in (the real tap; the hide takes him to P3, the welcome and the band, the
// dance of P4: a long run through the lights dimming, the band and the close-up).
await party("party: sneak to the plant, then watching from it (P2 to P3 to P4)", "?beat=party:P2", { tap: [396, 552], frames: 1500, min: 60 });
await party("party: the flyer sneak's start (P4, eyes in the plant, band playing)", "?beat=party:P4", { frames: 300 });
await party("party: the back plant (P4 free hide)", "?beat=party:P4", { frames: 120, back: true });

// ---------- the Day 2 loading bay ----------
{
  const { page, errors } = await g.open("?beat=bay:sneak", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await sleep(1400);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await page.evaluate(READ);
  const out = await page.evaluate(
    ({ eyes, stand }) => {
      const ss = window.__ss, n = ss.op, beat = window.SSQ.beat("ch1-bay");
      const res = { samples: [], skipped: 0, steps: [], hidAt: -1 };
      ss.tapAt(stand.x, stand.y);
      for (let f = 0; f < 2400; f++) {
        ss.tick(0.05);
        n.act && /^HIDE/.test(n.act.verb) && (ss.actionDown(), ss.actionUp());
        if (n.cur && n.cur.b) ((n.bt = 1), ss.opTap());
        ss.drawFrame();
        const st = beat.debug().state || {}, d = beat.debug().drew || {};
        if (n.sqPose !== "hidden" || n.room !== "hangar") continue;
        res.hidAt < 0 && (res.hidAt = f);
        res.steps[res.steps.length - 1] !== st.step && res.steps.push(st.step);
        if (st.step === "peek" || d.closeUp) { res.skipped++; continue; }
        f % 4 === 0 && res.samples.push(window.__eyePixels(eyes.x, eyes.y));
      }
      return res;
    },
    { eyes: place.BAY.plant.eyes, stand: place.BAY.plant.stand }
  );
  const bad = out.samples.filter((s) => !showing(s)), bl = blinkOnly(out.samples);
  g.check(`Day 2 bay: HIDE · plant, then the robots come in and Isfred talks: eyes visible in ${out.samples.length} frames (steps ${out.steps.join(",")})`, out.hidAt >= 0 && out.samples.length >= 60 && out.steps.includes("robots") && bl.ok, { frames: out.samples.length, notShowing: bad.length, worstRun: bl.worst, first: bad[0], hidAt: out.hidAt, skipped: out.skipped });
  g.check("Day 2 bay: no page errors", errors.length === 0, errors.slice(0, 3));
  await page.close();
}
await g.finish("plant-eyes-show");
