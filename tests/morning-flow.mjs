/**
 * The morning's new order and its flow (Brian, 2026-11-29): the song starts earlier (the Dog Zylan line right after "Party?",
 * then the stand-up, Mops mops, the beard, the shake, and only then Mops's "Floating in space!" line and the bop), the beard
 * squirts by itself after about 3 s when nobody taps it, "Hey, stop that!" stays about 2 s and the scene goes on by itself,
 * and a player who reaches Mops's line after the first lyric's offer time gets SING ALONG at once (the late-tap rule then
 * picks the next lyric).
 * Also measures the timeline for a reader who taps 1.8 s after each bubble appears and the beard 1.5 s after it glows:
 * game seconds from Mops's "Floating in space!" line to SING ALONG. Sound is off (the song clock is game time).
 *   node tests/morning-flow.mjs
 */
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startGame } from "./game-page.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mod = (f) => import(pathToFileURL(join(root, "src", "modules", f)).href);
const { MORNING_LINES } = await mod("morning-lines.js");
const { BEARD_WAIT } = await mod("morning.js");
const { offerAt, SING_TIMES, nextLyric } = await mod("morning-dance.js");
const L = Object.fromEntries(MORNING_LINES.map((l) => [l.id, l.text]));
const g = await startGame({ port: 8995, name: "morning-flow" });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };

g.check("the beard waits about 3 s for a tap", BEARD_WAIT === 3, BEARD_WAIT);

// ---------- a reader who taps 1.8 s after each bubble and the beard 1.5 s after it glows ----------
{
  const { ctx, page, errors } = await g.open("?ch=1", PHONE);
  const r = await page.evaluate(async (L, TAP, BEARD_TAP) => {
    const ss = window.__ss,
      n = ss.op,
      beat = window.SSQ.beat("ch1-morning"),
      log = [];
    let seen = null,
      since = 0,
      lineAt = null,
      offerAtT = null,
      squirtAt = null,
      stopAt = null,
      stopEnd = null;
    for (let i = 0; i < 6000 && offerAtT == null; i++) {
      const c = n.cur;
      if (c !== seen) {
        seen = c;
        since = 0;
        c && log.push((c.k === "bub" ? c.b.who + ":" + c.b.text : c.k + ":" + (c.id || "") + ":" + (c.panel ?? "")) + "@" + n.T.toFixed(1));
        c && c.k === "bub" && c.b.text === L["mops-song"] && (lineAt = n.T);
        c && c.k === "bub" && c.b.text === L["mops-stop"] && (stopAt = n.T);
        !c && stopAt != null && stopEnd == null && (stopEnd = n.T);
      }
      ss.tick(0.05);
      since += 0.05;
      const cur = n.cur;
      if (cur && cur === seen) {
        if (["card", "bub", "wait"].includes(cur.k) && !cur.auto && since >= TAP) ((n.bt = 1), ss.opTap());
        else if (cur.k === "cutaway" && !cur.auto && cur.id === "beard" && cur.panel === 1 && !beat.debug().squirt && (cur.el || 0) >= BEARD_TAP) {
          const b = beat.debug().beard;
          beat.pictureTap((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
          squirtAt = n.T;
        } else if (cur.k === "cutaway" && !cur.auto && cur.id !== "beard") ((n.bt = 1), ss.opTap());
      }
      if (lineAt != null && n.ctrl && n.ch1Morning && n.ch1Morning.step === "song") offerAtT = n.T;
    }
    return { lineAt, offerAtT, squirtAt, stopAt, stopEnd, log: log.slice(-16), song: beat.debug().song };
  }, L, 1.8, 1.5);
  const gap = r.offerAtT - r.lineAt;
  console.log(`TIMELINE: from Mops's "Floating in space!" line to SING ALONG = ${gap.toFixed(1)} game seconds (line up at ${r.lineAt.toFixed(1)}, SING ALONG at ${r.offerAtT.toFixed(1)}; song clock ${r.song})`);
  g.check("the reader reaches SING ALONG (timeline measured above)", r.offerAtT != null && gap > 0 && gap < 60, r);
  g.check("SING ALONG comes at the offer time (2 s before the first lyric) or at once when that has passed", r.song >= offerAt() - 0.1, { song: r.song, offerAt: offerAt() });
  g.check("the log shows the new order: Party?, the Dog Zylan line, the dunk, the wringing picture, then Mops's song line", (() => {
    const t = r.log.join(" | ");
    const i = (x) => t.indexOf(x);
    return i("Party?") < i("Now here's a classic") && i("Now here's a classic") < i("cutaway:beard:0") && i("cutaway:beard:0") < i("cutaway:beard:1") && i("cutaway:beard:1") < i("Floating in space");
  })(), r.log);
  g.check("no page errors (reader)", errors.length === 0, errors);
  await ctx.close();
}

// ---------- nobody taps the beard: it squirts by itself, the line stays about 2 s, the scene goes on ----------
{
  const { ctx, page, errors } = await g.open("?ch=1", PHONE);
  const r = await page.evaluate(async (BEARD_WAIT) => {
    const ss = window.__ss,
      n = ss.op,
      beat = window.SSQ.beat("ch1-morning");
    let c0 = null;
    for (let i = 0; i < 4000 && !(n.cur && n.cur.k === "cutaway" && n.cur.id === "beard" && n.cur.panel === 1); i++) {
      if (n.cur && ["card", "bub", "wait"].includes(n.cur.k) && !n.cur.auto) ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
    c0 = n.cur;
    const t0 = n.T;
    let before = null,
      squirtT = null,
      stop = null,
      goneT = null,
      waitedForNext = false;
    for (let i = 0; i < 400; i++) {
      ss.tick(0.05);
      const d = beat.debug();
      if (before == null && n.T - t0 < BEARD_WAIT - 0.2) before = !!d.squirt;
      d.squirt && squirtT == null && (squirtT = n.T - t0);
      if (n.cur && n.cur.k === "bub" && n.cur.b.text === "Hey, stop that!" && !stop) stop = { at: n.T - t0, auto: n.cur.auto };
      if (stop && !(n.cur && n.cur.k === "bub" && n.cur.b.text === "Hey, stop that!") && goneT == null) goneT = n.T - t0;
      if (goneT != null && n.cur === c0) waitedForNext = true;
      if (goneT != null && n.T - t0 > goneT + 0.5) break;
    }
    return { before, squirtT, stop, goneT, waitedForNext, nowCur: n.cur ? n.cur.k + ":" + (n.cur.id || (n.cur.b && n.cur.b.text) || "") + ":" + (n.cur.panel ?? "") : "", taps: beat.debug().squirt && beat.debug().squirt.taps };
  }, BEARD_WAIT);
  g.check("no tap: nothing squirts before the wait is up", r.before === false, r);
  g.check("no tap: the beard squirts by itself about 3 s after the picture comes up", r.squirtT != null && Math.abs(r.squirtT - BEARD_WAIT) <= 0.25 && r.taps === 1, r);
  g.check("then Mops's \"Hey, stop that!\" comes up (a self-ending line), once", !!r.stop && r.stop.auto === 2, r.stop);
  g.check("it stays about 2 s and moves on by itself", r.goneT != null && r.goneT - r.stop.at >= 1.9 && r.goneT - r.stop.at <= 2.6, r);
  g.check("and the wringing picture does not come back to wait for NEXT", r.waitedForNext === false && !/beard:1/.test(r.nowCur), r);
  g.check("no page errors (self squirt)", errors.length === 0, errors);
  await ctx.close();
}

// ---------- arriving late: SING ALONG at once, and the next lyric is the one that waits ----------
{
  const { ctx, page, errors } = await g.open("?ch=1", PHONE);
  const r = await page.evaluate(async (L) => {
    const ss = window.__ss,
      n = ss.op,
      beat = window.SSQ.beat("ch1-morning");
    for (let i = 0; i < 4000 && !(n.cur && n.cur.k === "bub" && n.cur.b.text === L["mops-song"]); i++) {
      if (n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k) && !n.cur.auto) ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
    // the player is slow: the song is well past the offer time (and the first two lyrics) when the line is tapped
    while (beat.debug().song < 30) ss.tick(0.05);
    const tapped = beat.debug().song;
    n.bt = 1;
    ss.opTap();
    let offered = null;
    for (let i = 0; i < 600 && offered == null; i++) {
      ss.tick(0.05);
      n.ctrl && n.ch1Morning.step === "song" && (offered = beat.debug().song);
    }
    return { tapped, offered, spots: (ss.spotsNow() || []).filter((x) => x && x.when !== false).map((x) => x.id) };
  }, L);
  g.check("late: SING ALONG shows at once when Squatch has reached Mops (within 3 s of the tap, not waiting for a time that has passed)", r.offered != null && r.offered - r.tapped < 3 && r.spots.includes("sing"), r);
  g.check("late: the lyric a tap waits for is the next one after the song's time now", nextLyric(r.offered) === SING_TIMES.sung[2], { now: r.offered, next: nextLyric(r.offered), sung: SING_TIMES.sung });
  g.check("no page errors (late)", errors.length === 0, errors);
  await ctx.close();
}
// ---------- very late: past the last lyric (39.0) there is no lyric to wait for; SING ALONG still goes on to the goodbye ----------
{
  const { ctx, page, errors } = await g.open("?ch=1", PHONE);
  const r = await page.evaluate(async (L) => {
    const ss = window.__ss,
      n = ss.op,
      beat = window.SSQ.beat("ch1-morning");
    for (let i = 0; i < 4000 && !(n.cur && n.cur.k === "bub" && n.cur.b.text === L["mops-song"]); i++) {
      if (n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k) && !n.cur.auto) ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
    while (beat.debug().song < 45) ss.tick(0.05);
    n.bt = 1;
    ss.opTap();
    for (let i = 0; i < 600 && !(n.ctrl && n.ch1Morning.step === "song"); i++) ss.tick(0.05);
    const offered = beat.debug().song;
    (ss.spotsNow() || []).find((x) => x && x.id === "sing").f();
    const seen = [];
    for (let i = 0; i < 2400 && !(n.cur && n.cur.k === "bub" && n.cur.b.text === L["mops-work"]); i++) {
      n.cur && n.cur.k === "bub" && !n.cur.auto && ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
      n.cur && n.cur.k === "bub" && seen[seen.length - 1] !== n.cur.b.text && seen.push(n.cur.b.text);
    }
    return { offered, seen, step: beat.debug().step };
  }, L);
  g.check("very late: SING ALONG is offered with no lyric left", r.offered > SING_TIMES.sung[SING_TIMES.sung.length - 1] && nextLyric(r.offered) == null, r);
  g.check("very late: the sung lines play (they move on by themselves) and the scene goes on to the goodbye", JSON.stringify(r.seen) === JSON.stringify([L["sq-sing"], L["mops-sing"], L["mops-work"]]) && r.step === "goodbye", r);
  g.check("no page errors (very late)", errors.length === 0, errors);
  await ctx.close();
}
await g.finish("morning-flow");
