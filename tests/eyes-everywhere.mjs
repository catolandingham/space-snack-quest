/**
 * His eyes show wherever he hides in a crate or the mailbox slot, for as long as he is hidden (audit PR 152,
 * 2026-12-04; Brian's rule: DECISIONS C8 and C21, the crate-eyes decision (lunch note 0:13, as logged in DECISIONS.md), #118 B "his eyes in its slot").
 * Reads REAL PIXELS of the canvas where the eyes should be. Blink-tolerant (a few misses in a row are a blink).
 *   1. Lunch sneak (Day 2 hall): hidden in the stack of crates: eyes on the big crate's plain front, off the seam and the lid line, no ball behind it.
 *   2. Pickup day: hidden in the mailbox: eyes in the slot through the watch AND while Mops leads the robots away.
 *   3. Night bay plant (an alarm going): checked by drawing order (evening.js draws the eyes after the plant's cutout).
 *   4. Pickup day, walking in the big vent: no eyes picture at the grille.
 *   node tests/eyes-everywhere.mjs
 */
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { startGame, sleep, root } from "./game-page.mjs";

const lunch = await import(join(root, "src", "modules", "lunch-sneak-place.js"));
const pk = await import(join(root, "src", "modules", "pickup-place.js"));
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const g = await startGame({ port: 9692, name: "eyes-everywhere" });

const READ = `window.__px = (x, y, hw, hh) => {
  const cv = document.querySelector("canvas"), c = cv.getContext("2d"), k = cv.width / 960;
  const d = c.getImageData(Math.round((x - hw) * k), Math.round((y - hh) * k), Math.round(2 * hw * k), Math.round(2 * hh * k)).data;
  let white = 0, pupil = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] >= 250 && d[i + 1] >= 250 && d[i + 2] >= 250) white++;
    else if (Math.abs(d[i] - 0x1e) <= 8 && Math.abs(d[i + 1] - 0x24) <= 8 && Math.abs(d[i + 2] - 0x30) <= 8) pupil++;
  }
  return { white, pupil };
};`;
const showing = (r) => r.white >= 6 && r.pupil >= 3;
const blinkOnly = (s) => {
  let run = 0, worst = 0, miss = 0;
  for (const r of s) showing(r) ? (run = 0) : (miss++, worst = Math.max(worst, ++run));
  return { ok: worst <= 3 && miss <= s.length * 0.2, miss, worst };
};

// ---------- 1. the lunch sneak's crates ----------
{
  const { page, errors } = await g.open("?beat=day2", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await sleep(1200);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await page.evaluate(READ);
  const eyes = lunch.LUNCH_PLACES.crate.eyes;
  {
    // off the seam (Brian 2026-12-04, card 13): drawCrates puts the seam at 44% of the stack and the big crate's lid line
    // min(10, 22% of its height) under that; the eyes (about 5 px tall each side of their middle) clear both and the floor
    const b = lunch.LUNCH_PLACES.crate.box, h = b.y1 - b.y0, seam = b.y0 + h * 0.44, lid = seam + Math.min(10, h * 0.56 * 0.22);
    g.check("lunch crates: eyes sit clear of the seam and the lid line, inside the big crate's front", eyes.y - 6 > lid && eyes.y + 6 < b.y1 && eyes.x > b.x0 && eyes.x < b.x1, { eyes, seam, lid, bottom: b.y1 });
  }
  const out = await page.evaluate(({ eyes }) => {
    const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-lunch");
    window.SSQ.beat("ch1-home-morning").jump("lunch");
    for (let i = 0; i < 5; i++) ss.tick(0.05);
    B.jump("door"); // hidden in the crates (the jump steps into the plant, then the crates)
    const res = { samples: [], hideAt: "", pose: "" };
    for (let f = 0; f < 400; f++) {
      ss.tick(0.05);
      ss.drawFrame();
      const l = n.ch1Lunch;
      if (!l || l.pose !== "hidden" || l.hideAt !== "crate") continue;
      res.hideAt = l.hideAt;
      f % 3 === 0 && res.samples.push(window.__px(eyes.x, eyes.y, 24, 9));
    }
    return res;
  }, { eyes });
  const bl = blinkOnly(out.samples);
  g.check(`lunch crates: eyes off the seam, showing in ${out.samples.length} frames while hidden`, out.hideAt === "crate" && out.samples.length >= 60 && bl.ok, { n: out.samples.length, worst: bl.worst, miss: bl.miss, first: out.samples[0] });
  g.check("lunch crates: no page errors", errors.length === 0, errors.slice(0, 3));
  await page.close();
}

// ---------- 2. the mailbox ----------
{
  const { page, errors } = await g.open("?beat=pickup:sneak", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await sleep(1200);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await page.evaluate(READ);
  const slot = pk.PK_BAY.slotEyes, mb = pk.PK_BAY.mailboxAt;
  const out = await page.evaluate(({ slot, mb }) => {
    const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-pickup");
    const res = { samples: [], steps: [], hid: false, outsideLed: 0 };
    for (let i = 0; i < 10; i++) ss.tick(0.05);
    n.sq.x = mb.x; n.sq.y = mb.y;
    ss.tick(0.05); ss.drawFrame();
    const a = ss.offerNow();
    a && /HIDE/.test(a.verb) && (a.f(), (res.hid = true));
    for (let f = 0; f < 3600; f++) {
      ss.tick(0.05);
      n.cur && ((n.bt = 1), ss.opTap());
      ss.drawFrame();
      const st = (B.debug().state || {}).step;
      if (n.sqPose !== "hidden" || n.room !== "hangar") continue;
      if (n.cur && ["cutaway", "card", "panel"].includes(n.cur.k)) continue;
      res.steps[res.steps.length - 1] !== st && res.steps.push(st);
      if (st === "held" || st === "led") res.samples.push({ st, ...window.__px(slot.x, slot.y, 16, 6) });
    }
    return res;
  }, { slot, mb });
  const led = out.samples.filter((s) => s.st === "led"), held = out.samples.filter((s) => s.st === "held");
  const bl = blinkOnly(out.samples);
  g.check(`mailbox: HIDE offered and taken, then eyes in the slot while held (${held.length}) and while Mops leads the robots away (${led.length})`, out.hid && held.length >= 30 && led.length >= 20 && bl.ok, { steps: out.steps, held: held.length, led: led.length, worst: bl.worst, miss: bl.miss });
  g.check("mailbox: no page errors", errors.length === 0, errors.slice(0, 3));
  await page.close();
}

// ---------- 3 and 4: by the code ----------
{
  const ev = readFileSync(join(root, "src", "modules", "evening.js"), "utf8");
  const order = ev.indexOf("drawOrder(people).forEach((p) => p.f());\n    s.pose === \"hidden\" && s.hideAt === \"plant\" && e.drawEyes(");
  g.check("night bay plant (a hide once an alarm is going): his eyes are drawn after the plant's cutout, as the bay's fix did", order > 0 && ev.indexOf("bayDepthItems(ctx, bayPic)") < order);
  const pv = readFileSync(join(root, "src", "modules", "pickup.js"), "utf8") + readFileSync(join(root, "src", "modules", "pickup-vent-art.js"), "utf8");
  g.check("pickup day, inside the big vent: no eyes drawing at the grille", !/drawEyesInset|drawVentEyes/.test(pv));
}
await g.finish("eyes-everywhere");
