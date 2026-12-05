/**
 * The morning sing-along (Brian, 2026-11-29): "can we wait to give the option to sing until 'I'm floating in space'
 * lyric is about to come up so that squatch says it when the song plays it?", "it feels so abrupt when mops immediately
 * has to go to work, maybe they can sing a bit more together", "Maybe there's even a brief cutaway after we hit sing
 * together of them close together singing and swaying or dancing or something?" (morning.js, morning-dance.js,
 * home-music.js songTime, cutaway.js "singalong", music-picks.js `sung`).
 * - After Mops's song line, Squatch walks over beside Mops and both bop; SING ALONG (and its chip) is not offered before
 *   about 2 s ahead of the first lyric.
 * - Squatch's sung bubble starts within 0.3 s of a lyric time, for an early tap (the first lyric) and a late tap (the
 *   chorus 2 lyric); then Mops's answer; then the cutaway: no words, nothing to tap, 4 s, upright on its last frame.
 * - Back in the room they go round each other till the chorus ends; after an early tap Squatch sings his line again on
 *   the chorus's last lyric; the goodbye comes after the chorus. The song's bleat time is untouched.
 * - TALK · Mops still skips to the goodbye. No page errors.
 * Sound is off here: the song clock runs on game time (the game's clock is driven by the test).
 * With SHOTS=<dir>, it saves the screenshots for Brian there.
 *   node tests/morning-sing.mjs
 */
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startGame, sleep } from "./game-page.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mod = (f) => import(pathToFileURL(join(root, "src", "modules", f)).href);
const { MORNING_LINES } = await mod("morning-lines.js");
const { spanFor } = await mod("music-picks.js");
const { SING, offerAt } = await mod("morning-dance.js");
const L = Object.fromEntries(MORNING_LINES.map((l) => [l.id, l.text]));
const BYE = (await mod("goodbyes.js")).goodbyeBubbles("day1").map(([, t]) => t); // (Brian 2026-11-30: the day's goodbye saying after "Stay in here.")
const SPAN = spanFor("morning");
const SUNG = SPAN.sung,
  END = SPAN.chorusEnd;
const SHOTS = process.env.SHOTS || "";
const g = await startGame({ port: 8991, name: "morning-sing" });
const VIEW = { width: 1100, height: 800, deviceScaleFactor: 1 };

g.check("the lyric table is in music-picks.js next to the bleats: four sung lines in order, the chorus end after them", Array.isArray(SUNG) && SUNG.length === 4 && SUNG.every((t, i) => !i || t > SUNG[i - 1]) && END > SUNG[3], { SUNG, END });
g.check("the first bleat is just after the chorus ends, off every sung line (40.9; Brian 2026-11-29), the second at 105.5", JSON.stringify(SPAN.bleats) === "[40.9,105.5]" && SPAN.bleats[0] > SPAN.chorusEnd && SPAN.sung.every((t) => Math.abs(SPAN.bleats[0] - t) > 1.5), SPAN.bleats);

async function open() {
  const { page, errors, ctx } = await g.open("?ch=1", VIEW);
  const st = () =>
    page.evaluate(() => {
      const ss = window.__ss,
        n = ss.op,
        c = n.cur;
      ss.drawFrame(); // (what the dancing drew is read from the frame)
      const d = window.SSQ.beat("ch1-morning").debug();
      const spots = (ss.spotsNow() || []).filter((x) => x && x.when !== false).map((x) => x.id);
      return { k: c ? c.k : "", id: c ? c.id || "" : "", panel: c && c.panel != null ? c.panel : null, auto: (c && c.auto) || 0, el: (c && c.el) || 0, who: c && c.b ? c.b.who : "", text: c ? (c.b ? c.b.text : c.text || "") : "", style: c && c.b ? c.b.style : "", ctrl: !!n.ctrl, chip: ss.chipNow() || "", spots, pose: n.sqPose, moPose: n.moPose, sq: [n.sq.x, n.sq.y, n.sq.f], mo: [n.mo.x, n.mo.y, n.mo.f], d, song: window.SSQ.homeMusic.songTime() };
    });
  const tick = (sec, step = 0.05) => page.evaluate((sec, step) => { for (let t = 0; t < sec - 1e-9; t += step) window.__ss.tick(step); }, sec, step);
  const tapNext = () => page.evaluate(() => ((window.__ss.op.bt = 1), window.__ss.opTap()));
  // Ticks in small steps until `fn(state)` is true (or `most` game seconds).
  const until = async (fn, most = 60, step = 0.02) => {
    let s = await st();
    for (let t = 0; t < most && !fn(s); t += step * 5) (await tick(step * 5, step), (s = await st()));
    return s;
  };
  const shot = async (name) => {
    if (!SHOTS) return;
    await page.evaluate(() => window.__ss.drawFrame());
    await page.screenshot({ path: join(SHOTS, name) });
  };
  return { page, errors, ctx, st, tick, tapNext, until, shot };
}

// Taps through the morning to Mops's song line ("Floating in space! It's our favorite song!") and taps it away.
async function toBop(r) {
  let s = await r.st();
  for (let i = 0; i < 200 && s.text !== L["mops-song"]; i++) {
    if (s.k === "cutaway" && s.auto) await r.tick(0.2);
    else if (["card", "bub", "wait", "cutaway"].includes(s.k)) (await r.tapNext(), await r.tick(0.1));
    else await r.tick(0.2);
    s = await r.st();
  }
  const atLine = s;
  await r.tapNext();
  await r.tick(0.05);
  return { atLine, s: await r.st() };
}
// What the canvas drew as text in one frame.
const textsDrawn = (page) =>
  page.evaluate(() => {
    const P = CanvasRenderingContext2D.prototype,
      fill = P.fillText,
      stroke = P.strokeText,
      seen = [];
    P.fillText = function (t, ...a) {
      seen.push(String(t));
      return fill.call(this, t, ...a);
    };
    P.strokeText = function (t, ...a) {
      seen.push(String(t));
      return stroke.call(this, t, ...a);
    };
    try {
      window.__ss.drawFrame();
    } finally {
      P.fillText = fill;
      P.strokeText = stroke;
    }
    return seen;
  });
const sing = (r) => r.page.evaluate(() => (window.__ss.spotsNow() || []).find((x) => x && x.id === "sing").f());

// ---------- Run A: an early tap (the first lyric) ----------
{
  const r = await open();
  const { atLine, s: s0 } = await toBop(r);
  g.check("Mops's song line still comes, word for word, with no SING ALONG while it is up", atLine.text === L["mops-song"] && !atLine.spots.includes("sing"), atLine);
  g.check("after it: the bop step, no control yet, no chip", s0.d.step === "bop" && !s0.ctrl && !s0.chip, s0);
  // Squatch walks over and both bop; nothing is offered until about 2 s before the first lyric.
  let early = [],
    s = s0,
    walked = null,
    bopSeen = null;
  for (let i = 0; i < 2000 && !(s.ctrl && s.chip); i++) {
    (s.spots.includes("sing") || s.chip || s.ctrl) && early.push(s.song);
    s.d.step === "bop" && s.d.phase === "bop" && !walked && (walked = s);
    s.d.dance && s.d.mopsDance && s.song > 12 && !bopSeen && (bopSeen = s);
    await r.tick(0.05);
    s = await r.st();
  }
  const offered = s;
  g.check(`SING ALONG and its chip are not offered before about ${(SUNG[0] - SING.offerBefore).toFixed(1)} s (2 s before the first lyric, ${SUNG[0]})`, early.length === 0 && offered.song >= offerAt() - 0.06, { early, at: offered.song });
  g.check("then they are: the chip reads \"Squatch: sing along with Mops\" and the button is SING ALONG", offered.ctrl && offered.chip === L["chip-sing"] && offered.spots.includes("sing") && offered.song < offerAt() + 0.3, offered);
  g.check("Squatch walked over to stand beside Mops (left of him, past TALK's reach, facing him)", !!walked && Math.abs(walked.mo[0] - walked.sq[0] - SING.danceGap) < 2 && walked.sq[2] === 1 && walked.mo[2] === -1, walked && { sq: walked.sq, mo: walked.mo });
  g.check("both bop: Squatch drawn from the engine's Squatch, stepping and lifted to the beat; Mops stepping and nodding", !!bopSeen && bopSeen.pose === "lie" && bopSeen.d.dance.step === "bop" && bopSeen.d.mopsDance && "headDrop" in bopSeen.d.mopsDance, bopSeen && { dance: bopSeen.d.dance, mops: bopSeen.d.mopsDance });
  // a bop frame for Brian, mid-beat
  if (SHOTS) {
    const r2 = r;
    await r2.shot("morning-sing-bop.png");
  }
  // The tap, right away: Squatch's sung bubble comes up on the first lyric.
  await sing(r);
  let b = await r.until((x) => x.k === "bub", 10, 0.01);
  g.check(`early tap: Squatch's "${L["sq-sing"]}" bubble starts within 0.3 s of the first lyric (${SUNG[0]})`, b.text === L["sq-sing"] && b.who === "sq" && Math.abs(b.song - SUNG[0]) <= 0.3, { song: b.song, text: b.text });
  g.check("he sings in his singing pose, facing Mops", b.pose === "sing" && Math.sign(b.mo[0] - b.sq[0]) === b.sq[2], b);
  await r.tick(0.3);
  await r.shot("morning-sing-bubble.png");
  await r.tapNext();
  b = await r.until((x) => x.k === "bub" && x.who === "mops", 5);
  g.check(`then Mops's "${L["mops-sing"]}"`, b.text === L["mops-sing"], b.text);
  await r.tapNext();
  // The cutaway.
  let c = await r.until((x) => x.k === "cutaway", 3);
  g.check("then the cutaway of the two singing close together, playing by itself (no NEXT)", c.k === "cutaway" && c.id === "singalong" && c.auto === SING.cutaway, c);
  const texts = new Set();
  const t0 = c.song;
  let frames = 0,
    last = null,
    shots = [0.6, 1.9, 3.95],
    took = 0,
    skipped = 0;
  while (c.k === "cutaway" && c.id === "singalong" && frames < 400) {
    (await textsDrawn(r.page)).forEach((t) => texts.add(t));
    // (the page's own frames run on in real time while a screenshot is taken: the last one is set just short of the end)
    if (SHOTS && took === 2 && c.el >= 3.5) skipped += await r.page.evaluate(() => { const c = window.__ss.op.cur, was = c.el; c.el = 3.93; return 3.93 - was; });
    if (SHOTS && took < shots.length && c.el >= Math.min(shots[took], 3.5)) await r.shot(`morning-sing-cutaway-${++took}.png`);
    last = await r.page.evaluate(() => window.SSQ.cutaway.last());
    await r.tick(0.05, 0.05);
    c = await r.st();
    frames++;
  }
  const len = c.song - t0 + skipped;
  const words = [...texts].filter((t) => !/^[\u266a\u266b]$/.test(t) && t !== "GANITOR");
  g.check("the cutaway has no words (only the speaker's music notes, and the GANITOR tag on Mops's shirt)", words.length === 0, [...texts]);
  g.check("the cutaway lasts 4 s, then the game goes on by itself", Math.abs(len - SING.cutaway) <= 0.15, len);
  g.check("its last frame is clear: both upright (no sway), notes up", !!last && last.singalong && Math.abs(last.singalong.sway) < 0.01 && last.singalong.notes > 0, last);
  // Back in the room: the spin.
  let sp = await r.until((x) => x.d.step === "spin" && x.d.phase === "spin" && x.song - t0 > SING.cutaway + 0.6, 4);
  g.check("back in the room they dance round each other (Squatch from the engine's own drawing, arms up)", sp.d.step === "spin" && sp.pose === "lie" && sp.d.dance && sp.d.dance.arms === "up", sp.d);
  g.check("after an early tap, he will sing again on the chorus's last lyric", sp.d.again === true, sp.d);
  // a spin frame where they are partway round
  // (partway through a turn: each drawing is narrowed, turning on its spot)
  sp = await r.until((x) => x.d.step === "spin" && x.d.dance && x.d.dance.f < 0.7 && x.d.dance.f > 0.4 && x.d.dance.lift > 2, 6, 0.01);
  await r.shot("morning-sing-spin.png");
  g.check("they spin on their spots, together (both drawings partway round at once)", sp.d.step === "spin" && Math.abs(sp.d.dance.f) < 0.75 && sp.d.mopsDance && Math.abs(Math.abs(sp.d.mopsDance.f) - Math.abs(sp.d.dance.f)) < 0.01, { sq: sp.d.dance, mo: sp.d.mopsDance });
  g.check("they stay on their own spots while they spin (nothing to run into)", Math.abs(sp.mo[0] - sp.sq[0] - SING.danceGap) < 2, { sq: sp.sq, mo: sp.mo });
  b = await r.until((x) => x.k === "bub", 20, 0.01);
  g.check(`Squatch sings his line again within 0.3 s of the chorus's last lyric (${SUNG[3]})`, b.text === L["sq-sing"] && Math.abs(b.song - SUNG[3]) <= 0.3, { song: b.song, text: b.text });
  g.check("they are back on their spots for it, facing each other", Math.abs(b.mo[0] - b.sq[0] - SING.danceGap) < 2 && b.sq[2] === 1 && b.mo[2] === -1, { sq: b.sq, mo: b.mo });
  await r.tapNext();
  b = await r.until((x) => x.k === "bub", 10, 0.01);
  g.check(`the goodbye ("${L["mops-work"]}") comes after the chorus ends (${END})`, b.text === L["mops-work"] && b.song >= END, { song: b.song, text: b.text });
  g.check("for the goodbye they stand on their spots, facing each other, not inside each other", Math.abs(b.mo[0] - b.sq[0]) >= 175 && b.sq[2] === 1 && b.mo[2] === -1 && b.pose === "stand", { sq: b.sq, mo: b.mo, pose: b.pose });
  await r.tapNext();
  b = await r.until((x) => x.k === "bub", 5);
  g.check("then his goodbye line, as before", b.text === L["mops-stay"], b.text);
  await r.tapNext();
  for (const t of BYE) {
    b = await r.until((x) => x.k === "bub", 5);
    g.check(`then the goodbye saying, one bubble at a time: "${t}"`, b.text === t, b.text);
    await r.tapNext();
  }
  const out = await r.until((x) => x.moPose === "hidden", 15);
  g.check("Mops walks out", out.moPose === "hidden", out.moPose);
  g.check("no page errors (early tap)", r.errors.length === 0, r.errors);
  await r.ctx.close();
}

// ---------- Run B: a late tap (waits for the chorus 2 lyric) ----------
{
  const r = await open();
  await toBop(r);
  let s = await r.until((x) => x.song >= 30, 60, 0.05);
  await sing(r);
  await r.tick(0.1);
  s = await r.st();
  g.check("late tap: nothing is said straight away; he keeps bopping and waits for the lyric", s.k !== "bub" && s.d.lyric === SUNG[2] && s.pose === "lie", s.d);
  const b = await r.until((x) => x.k === "bub", 15, 0.01);
  g.check(`late tap: the bubble starts within 0.3 s of the chorus 2 lyric (${SUNG[2]})`, b.text === L["sq-sing"] && Math.abs(b.song - SUNG[2]) <= 0.3, { song: b.song });
  await r.tapNext();
  await r.until((x) => x.k === "bub" && x.who === "mops", 5);
  await r.tapNext();
  let c = await r.until((x) => x.k === "cutaway", 3);
  const t0 = c.song;
  c = await r.until((x) => x.k !== "cutaway", 6, 0.01);
  g.check("late tap: the cutaway lasts 4 s too", Math.abs(c.song - t0 - SING.cutaway) <= 0.15, c.song - t0);
  const sp = await r.until((x) => x.d.step === "spin", 1, 0.01);
  g.check("late tap: no second sung line (the chorus's last lyric has gone by)", sp.d.step === "spin" && !sp.d.again, sp.d);
  const bye = await r.until((x) => x.k === "bub", 10, 0.01);
  g.check("late tap: they dance at least one turn, then the goodbye, after the chorus", bye.text === L["mops-work"] && bye.song >= END && bye.song - sp.song >= 0.517 * 4 * 0.95, { song: bye.song, from: sp.song });
  g.check("no page errors (late tap)", r.errors.length === 0, r.errors);
  await r.ctx.close();
}

// ---------- Run C: TALK · Mops still skips to the goodbye ----------
{
  const r = await open();
  await toBop(r);
  await r.until((x) => x.ctrl && x.chip, 40, 0.05);
  const talk = await r.page.evaluate(() => {
    const ss = window.__ss,
      t = (ss.spotsNow() || []).find((x) => x && x.id === "talk");
    ss.op.sq.x = ss.op.mo.x - 150;
    return !!t && (t.f(), true);
  });
  const said = [];
  let s = await r.st();
  for (let i = 0; i < 200 && said.length < 2 + BYE.length; i++) {
    s.k === "bub" && said[said.length - 1] !== s.text && (said.push(s.text), await r.tapNext());
    await r.tick(0.1);
    s = await r.st();
  }
  g.check("TALK · Mops goes straight to the goodbye (no singing, no cutaway)", talk && JSON.stringify(said) === JSON.stringify([L["mops-work"], L["mops-stay"], ...BYE]), said);
  g.check("no page errors (talk)", r.errors.length === 0, r.errors);
  await r.ctx.close();
}

await g.finish("morning-sing");
