/**
 * The goating Easter egg (src/modules/mops-goating.js). Brian's ask (t88u): Mops says "I'm goating in space"; on 2026-12-08
 * (Snack Quest Chat) he picked "Rare, at random": a small chance any time Mops is idle.
 *   1. The words are Brian's, approved, in the Easter eggs' lines file; the odds are about 1 in 200 a chance, a PLACEHOLDER.
 *   2. With the chance forced to 1: once Mops has stood idle for one chance's seconds at home, he says it in a bubble over
 *      him that does not stop play (control stays on, nothing waits for NEXT) and fades by itself.
 *   3. At most one per visit: idle on, it does not come again in the same room.
 *   4. Not while something is up (a story step waiting) and not while he walks.
 *   5. With the chance at 0 the chances still come up, and he says nothing.
 *   node tests/mops-goating.mjs
 */
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { startGame, sleep, root } from "./game-page.mjs";
import { EGG_LINES } from "../src/modules/egg-lines.js";

const g = await startGame({ port: 9664, name: "mops-goating" });
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const LINE = "I'm goating in space.";

// ---------- 1. the words and the odds ----------
{
  const l = EGG_LINES.goating && EGG_LINES.goating[0];
  g.check(`1. the line is Mops's "${LINE}", approved, naming Brian's 2026-12-08 pick`, !!l && l.who === "mops" && l.text === LINE && l.status === "approved" && /2026-12-08/.test(l.source) && /Rare, at random/.test(l.source), l);
  const src = readFileSync(join(root, "src", "modules", "mops-goating.js"), "utf8");
  const m = src.match(/GOATING = Object\.freeze\(\{ chance: 1 \/ (\d+), every: ([\d.]+) \}\)/);
  g.check("1. the odds are about 1 in 200 a chance, one chance per few seconds idle, marked PLACEHOLDER", !!m && +m[1] === 200 && +m[2] >= 3 && +m[2] <= 10 && /PLACEHOLDER/.test(src), m && m.slice(1));
  g.check("1. the odds are not in TUNING-PINS (a new placeholder number, not an approved pin)", !/goating/i.test(readFileSync(join(root, "docs", "TUNING-PINS.json"), "utf8")));
}

async function open(beat) {
  const o = await g.open("?ch=1&beat=" + beat, PHONE);
  await sleep(1200);
  await o.page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const ss = window.__ss,
      n = ss.op;
    window.__st = () => ({ room: n.room, ctrl: !!n.ctrl, cur: n.cur ? n.cur.k : "", q: n.q.length, live: n.live.map((l) => l.who + ": " + l.text), mo: [Math.round(n.mo.x), Math.round(n.mo.y)], moPose: n.moPose, said: window.SSQ.goating.said(), rolls: window.SSQ.goating.rolls(), goatLog: n.log.filter((e) => e.text === "I'm goating in space.").length });
    // ticks the clock `secs` seconds (1/20 s a tick), tapping away any line or card up (so a stretch can get back to idle)
    window.__tick = (secs, tap = true) => {
      for (let i = 0; i < secs * 20; i++) {
        tap && n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 5), ss.opTap());
        ss.tick(0.05);
      }
      return window.__st();
    };
  });
  // settle: the beat's own opening lines tapped away, control on, Mops standing at home (the odds held at 0 meanwhile, so no
  // stray line comes up before a check)
  await o.page.evaluate(() => (window.SSQ.goating.setChance(0), window.__tick(8)));
  return o;
}

// ---------- 2 and 3: forced to 1 at home (pickup day's morning: Mops standing in the room) ----------
{
  const { page, errors } = await open("pickup:start");
  await page.evaluate(() => (window.SSQ.goating.reset(), window.SSQ.goating.setChance(1)));
  const s0 = await page.evaluate(() => window.__st());
  g.check("the start: at home, control on, nothing up, Mops standing in the picture, nothing said yet", s0.room === "closet" && s0.ctrl && !s0.cur && s0.q === 0 && s0.moPose === "stand" && s0.said === 0, s0);
  const before = await page.evaluate(() => window.__tick(4, false));
  g.check("2. not before one chance's seconds of idle", before.said === 0 && before.live.length === 0, before);
  const s = await page.evaluate(() => window.__tick(1.2, false));
  g.check(`2. then Mops says "${LINE}" (forced chance 1)`, s.said === 1 && s.live.includes("mops: " + LINE) && s.goatLog === 1, s);
  g.check("2. it does not stop play: control stays on, no line waits for NEXT, no story step", s.ctrl && !s.cur && s.q === 0, s);
  if (process.env.SSQ_SHOTS) {
    await page.evaluate(() => window.__ss.drawFrame());
    await page.screenshot({ path: join(process.env.SSQ_SHOTS, "mops-goating.png"), type: "png" });
  }
  const gone = await page.evaluate(() => window.__tick(3, false));
  g.check("2. it fades by itself", gone.live.length === 0 && gone.ctrl, gone);
  const later = await page.evaluate(() => window.__tick(20, false));
  g.check("3. at most one per visit: twenty more idle seconds in the same room, not again", later.said === 1 && later.goatLog === 1, later);
  g.check("no errors (2, 3)", errors.length === 0, errors);
  await page.close();
}

// ---------- 4. not while something is up, not while he walks ----------
{
  const { page, errors } = await open("pickup:start");
  await page.evaluate(() => (window.SSQ.goating.reset(), window.SSQ.goating.setChance(1)));
  // a story step waiting for 8 seconds
  await page.evaluate(() => {
    let t = 0;
    window.__ss.op.q.push({ k: "until", f: (dt) => (t += dt || 0) >= 8 });
  });
  const busy = await page.evaluate(() => window.__tick(7, false));
  g.check("4. not while a story step is up", busy.said === 0 && busy.rolls === 0, busy);
  await page.evaluate(() => window.__tick(1.5, false));
  // Mops walking back and forth (a walk keeps him moving)
  const walked = await page.evaluate(() => {
    const n = window.__ss.op,
      x0 = n.mo.x;
    for (let i = 0; i < 140; i++) {
      n.mo.x = x0 + (i % 40 < 20 ? i % 20 : 20 - (i % 20)) * 2;
      n.mo.moving = true;
      window.__ss.tick(0.05);
      n.mo.moving = true;
    }
    n.mo.x = x0;
    return window.__st();
  });
  g.check("4. not while Mops walks", walked.said === 0, walked);
  g.check("no errors (4)", errors.length === 0, errors);
  await page.close();
}

// ---------- 5. the chance at 0 ----------
{
  const { page, errors } = await open("pickup:start");
  await page.evaluate(() => (window.SSQ.goating.reset(), window.SSQ.goating.setChance(0)));
  const s = await page.evaluate(() => window.__tick(16, false));
  g.check("5. chance 0: the chances come up while he is idle, and he says nothing", s.rolls >= 2 && s.said === 0 && s.goatLog === 0, s);
  await page.evaluate(() => window.SSQ.goating.reset());
  g.check("no errors (5)", errors.length === 0, errors);
  await page.close();
}

await g.finish("mops-goating");
