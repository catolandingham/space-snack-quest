/**
 * When a song ends at home, the next one starts, and the speaker's music notes show only while music really plays
 * (Brian 2026-11-30, Snack Quest Chat: "i stayed in room long enough that floating in space stopped playing, but music
 * is still coming out of the speaker ... should be that if one song is done, another goes I think?"; "Yes" 2026-12-04).
 *   1  the rule on its own (no browser, music-picks.js): a home song that ends is followed by the home rotation's next
 *      track (Carefree, then Rainbows, then Carefree), never the same song twice in a row; Day 2's "Morning" from the
 *      wall speaker is followed by the home rotation too; the TV story's music still ends in quiet; musicOn is true
 *      only while the music element really plays out loud;
 *   2  Day 1's morning, sound on: Floating in Space plays out, the morning lets go of the room's music and the next
 *      song (the home rotation) starts on it; in the quiet between the two songs no notes rise from the speaker, and
 *      they rise again once the next song plays.
 *   node tests/music-plays-on.mjs
 */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, sleep, root } from "./game-page.mjs";

const mp = await import(pathToFileURL(join(root, "src", "modules", "music-picks.js")).href);
const { HOME_MUSIC } = await import(pathToFileURL(join(root, "src", "modules", "home-music.js")).href);
const g = await startGame({ port: 8991, name: "music-plays-on" });

// ---------- 1: the rule on its own ----------
{
  // A stand-in for the music element: keepInSpan reads its src, currentTime, ended and paused.
  const el = { src: "x/none.mp3", currentTime: 0, ended: false, paused: false };
  const frame = (cue) => mp.keepInSpan(el, cue);
  const enter = (cue) => (mp.seeCue(cue, 0), mp.seeCue(cue, 0));
  const playOut = (cue) => {
    const s = mp.spanFor(mp.visitNow().cue, mp.visitNow().n);
    el.currentTime = s.to;
    return frame(cue);
  };
  mp.newVisits();
  enter("home");
  frame("home"); // (fresh: the file is set and it starts at its top)
  const first = mp.visitNow().file;
  el.currentTime = 30;
  const loud = frame("home");
  g.check("home: the first song plays (Carefree) and is heard", /carefree/.test(first) && loud > 0 && mp.musicOn(), { first, loud });
  playOut("home");
  frame("home");
  const second = mp.visitNow();
  g.check("home: when Carefree ends, the next song starts (Rainbows), not quiet and not Carefree again", /rainbows/.test(second.file) && /rainbows/.test(el.src) && !second.done && el.currentTime === 0, second);
  el.currentTime = 30;
  g.check("home: and it is heard", frame("home") > 0);
  playOut("home");
  frame("home");
  g.check("home: when Rainbows ends, Carefree comes round again", /carefree/.test(mp.visitNow().file), mp.visitNow());

  mp.newVisits();
  enter("day2am");
  frame("day2am");
  const morning = mp.visitNow().file;
  el.currentTime = 30;
  frame("day2am");
  playOut("day2am");
  frame("day2am");
  g.check("Day 2: when the wall speaker's \"Morning\" ends, the home rotation's next song starts", /morning\.mp3/.test(morning) && /carefree/.test(mp.visitNow().file) && /carefree/.test(el.src), [morning, mp.visitNow()]);

  mp.newVisits();
  enter("tv");
  frame("tv");
  el.currentTime = 30;
  frame("tv");
  playOut("tv");
  const after = [frame("tv"), frame("tv")];
  g.check("the TV story's music still ends in quiet (only the home speaker plays on)", mp.visitNow().done && after.every((v) => v === 0), [mp.visitNow(), after]);

  mp.newVisits();
  g.check("musicOn: quiet before anything is heard", !mp.musicOn());
  enter("home");
  frame("home");
  el.currentTime = 30;
  frame("home");
  const t0 = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
  g.check("musicOn: true while the element plays out loud, and through the short gap between two songs", mp.musicOn(t0) && mp.musicOn(t0 + 1.2));
  g.check("musicOn: false once it has been quiet for a couple of seconds", !mp.musicOn(t0 + 3));
  el.paused = true;
  frame("home");
  g.check("musicOn: a paused element is not heard", !mp.musicOn(t0 + 3));
  mp.newVisits();
}

// ---------- 2: Day 1's morning, sound on ----------
{
  const { ctx, page, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await page.click("#ss-sound");
  const box = await page.evaluate(() => {
    const r = document.querySelector("canvas").getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  const tap = async () => (await page.touchscreen.tap(box.x + box.w / 2, box.y + box.h / 2), await sleep(350));
  const st = () =>
    page.evaluate(() => {
      const n = window.__ss.op,
        c = n.cur;
      return { k: c ? c.k : "", text: c ? (c.b ? c.b.text : c.text || "") : "", ctrl: n.ctrl, chip: window.__ss.chipNow(), m: window.SSQ.homeMusic.debug(), fx: window.SSQ.beat("ch1-morning").debug().fx, file: (window.SSQ.musicNow() || {}).file || "", warmPaused: window.__ss.warmPaused };
    });
  let s = await st();
  for (let i = 0; i < 160 && !(s.ctrl && s.chip && s.m.playing); i++) {
    if (["card", "bub", "wait", "cutaway"].includes(s.k)) await tap();
    else await sleep(250);
    s = await st();
  }
  g.check("sound on: the morning's song plays and its notes rise from the speaker", s.m.playing && s.fx === "notes", { m: s.m, fx: s.fx });
  // Floating in Space is near its end: it plays out (the game's own SKIP moves the song on the same way)
  await page.evaluate((to) => window.SSQ.homeMusic.seek(to), HOME_MUSIC.loopEnd - 1.5);
  // watch the speaker for a while: the song ends, a quiet moment, then the next song
  const seen = await page.evaluate(async () => {
    const out = [];
    for (let i = 0; i < 160; i++) {
      const m = window.SSQ.homeMusic.debug();
      out.push({ t: i * 50, playing: m.playing, owns: m.owns, out: m.playedOut, fx: window.SSQ.beat("ch1-morning").debug().fx, file: (window.SSQ.musicNow() || {}).file || "", paused: window.__ss.warmPaused });
      await new Promise((ok) => setTimeout(ok, 50));
    }
    return out;
  });
  const end = seen.findIndex((x) => x.out);
  const gap = seen.slice(end).findIndex((x) => x.fx === "");
  const back = seen.slice(end).findIndex((x) => x.fx === "notes" && /carefree/.test(x.file) && x.paused === false);
  g.check("Floating in Space plays out and the morning lets go of the room's music", end >= 0 && seen[seen.length - 1].owns === false && !seen[seen.length - 1].playing, seen[end] || seen[seen.length - 1]);
  g.check("no notes rise from the speaker over the quiet after the song", gap >= 0, seen.slice(Math.max(0, end - 2), end + 10));
  g.check("the next song starts on its own (Carefree, the home rotation) and the notes rise again with it", back > gap && gap >= 0, seen.filter((x, i) => i % 8 === 0));
  // SING ALONG tapped after the song has ended: the song clock still runs (the morning let go of the music, not of
  // its clock), so the sing-along and the spin still finish and the morning goes on to the goodbye
  const clock0 = await page.evaluate(() => window.SSQ.homeMusic.songTime());
  await sleep(1000);
  const clock1 = await page.evaluate(() => window.SSQ.homeMusic.songTime());
  g.check("after the song has played out, the song clock keeps counting", clock1 > clock0 + 0.5, [clock0, clock1]);
  const sang = await page.evaluate(() => {
    const sp = (window.__ss.spotsNow() || []).find((x) => x.id === "sing");
    return !!sp && (sp.f(), true);
  });
  g.check("(SING ALONG is offered after the song has ended)", sang);
  let d = await st(),
    stepNow = "";
  for (let i = 0; i < 160; i++) {
    stepNow = await page.evaluate(() => window.SSQ.beat("ch1-morning").debug().step);
    if (!["sing", "spin", "bop", "song"].includes(stepNow)) break;
    d = await st();
    if (["card", "bub", "wait", "cutaway"].includes(d.k)) await tap();
    else await sleep(250);
  }
  g.check("a sing-along started after the song ended still finishes: the spin ends and the morning goes on (the goodbye)", !["sing", "spin", "bop", "song"].includes(stepNow), stepNow);
  // and the morning plays on to home alone, with control back
  for (let i = 0; i < 200 && !((d = await st()).ctrl && /homework/.test(d.chip || "")); i++) {
    if (["card", "bub", "wait", "cutaway"].includes(d.k)) await tap();
    else await sleep(250);
  }
  g.check("control comes back afterwards (home alone, homework to do)", d.ctrl && /homework/.test(d.chip || ""), { ctrl: d.ctrl, chip: d.chip });
  // "That evening…" fades the next song too (Brian 2026-11-23, Q8: the music fades on that card)
  await page.evaluate(() => (window.__ss.spotsNow() || []).find((x) => x.id === "homework").f());
  for (let i = 0; i < 40 && !((d = await st()).k === "card"); i++) ["bub", "wait", "cutaway"].includes(d.k) ? await tap() : await sleep(250);
  const fileAtCard = d.file;
  const fades = await page.evaluate(async () => {
    const out = [];
    for (let i = 0; i < 30; i++) (out.push(window.SSQ.musicNow().file || ""), await new Promise((ok) => setTimeout(ok, 100)));
    return out;
  });
  g.check('on "That evening…" the playing song fades and the next one comes in after it', /^That evening/.test(d.text || "") || d.k === "card" ? fades.some((f) => f && f !== fileAtCard) : false, { card: d.text, fileAtCard, fades: [...new Set(fades)] });
  g.check("no page errors (sound on)", errors.length === 0, errors);
  await ctx.close();
}
await g.finish("music-plays-on");
