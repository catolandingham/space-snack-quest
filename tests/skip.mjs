/**
 * SKIP on the long stretches (Brian, 2026-11-29: "During morning sing along, maybe we have a skip button come up 3 seconds
 * in? Should this be the case for all other long cutaways?" He picked B: at 3 s, the first viewing too; this replaces K15).
 * src/modules/skip.js, morning.js (skipSong, skipBeard).
 * Two stretches have it: the sing-along (Mops's "Floating in space!" line to his goodbye) and the walk and dunk before the
 * beard's wringing picture. For each:
 * - no SKIP before 3 s into the stretch; SKIP at 3 s (page text in the HUD, 44 px, white, not yellow); a tap lands in the
 *   same state as playing it out (step, chip, ctrl, room, both people's places, poses, what is on screen);
 * - ↺ and the chapter reset clear it; a skip in one stretch never carries into the next.
 * With SHOTS=<dir>, it saves a 390 by 844 picture of each with the button showing.
 *   node tests/skip.mjs
 */
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startGame, sleep } from "./game-page.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mod = (f) => import(pathToFileURL(join(root, "src", "modules", f)).href);
const { MORNING_LINES } = await mod("morning-lines.js");
const { SKIP } = await mod("skip.js");
const L = Object.fromEntries(MORNING_LINES.map((l) => [l.id, l.text]));
const { SING_TIMES } = await mod("morning-dance.js");
const SHOTS = process.env.SHOTS || "";
const g = await startGame({ port: 8993, name: "skip" });
const DESKTOP = { width: 1100, height: 800, deviceScaleFactor: 1 };
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

g.check("the button comes up 3 seconds in, as a 44 px target", SKIP.after === 3 && SKIP.target === 44, SKIP);
g.check("the two button labels are new lines pending Brian's yes, 'SKIP · thing'", ["button-skip-song", "button-skip-scene"].every((id) => MORNING_LINES.some((l) => l.id === id && l.status === "needs-yes" && /^SKIP · \w+$/.test(l.text))));

async function open(view = DESKTOP) {
  const { page, errors, ctx } = await g.open("?ch=1", view);
  const st = () =>
    page.evaluate(() => {
      const ss = window.__ss,
        n = ss.op,
        c = n.cur,
        d = window.SSQ.beat("ch1-morning").debug(),
        k = window.SSQ.skip.state(),
        b = document.getElementById("ss-skip"),
        r = b && getComputedStyle(b).display !== "none" ? b.getBoundingClientRect() : null;
      const spots = (ss.spotsNow() || []).filter((x) => x && x.when !== false).map((x) => x.id);
      return {
        cur: c ? { k: c.k, id: c.id || "", panel: c.panel == null ? null : c.panel, text: c.b ? c.b.text : "", who: c.b ? c.b.who : "" } : null,
        step: d.step,
        chip: n.chip || "",
        ctrl: !!n.ctrl,
        room: n.room,
        sq: [Math.round(n.sq.x), Math.round(n.sq.y), n.sq.f],
        mo: [Math.round(n.mo.x), Math.round(n.mo.y), n.mo.f],
        sqPose: n.sqPose,
        moPose: n.moPose,
        queue: n.q.length,
        wet: d.wet ? [Math.round(d.wet.x0), Math.round(d.wet.x1), Math.round(d.wet.y)] : null,
        spots,
        song: d.song,
        skip: k,
        btn: r && { text: b.textContent, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, font: parseFloat(getComputedStyle(b).fontSize), bg: getComputedStyle(b).backgroundColor },
      };
    });
  const tick = (sec, step = 0.05) => page.evaluate((sec, step) => { for (let t = 0; t < sec - 1e-9; t += step) window.__ss.tick(step); }, sec, step);
  const tapNext = () => page.evaluate(() => ((window.__ss.op.bt = 1), window.__ss.opTap()));
  const until = async (fn, most = 60, step = 0.05) => {
    let s = await st();
    for (let t = 0; t < most && !fn(s); t += step * 4) (await tick(step * 4, step), (s = await st()));
    return s;
  };
  // Taps through to a bubble with `text` (the cutaway with something to tap, cards and waits get a tap, the dunk plays itself).
  const toLine = async (text) => {
    let s = await st();
    for (let i = 0; i < 400 && !(s.cur && s.cur.text === text); i++) {
      if (s.cur && s.cur.k === "cutaway" && s.cur.panel === 0 && s.cur.id === "beard") await tick(0.2);
      else if (s.cur && ["card", "bub", "wait", "cutaway"].includes(s.cur.k)) (await tapNext(), await tick(0.1));
      else await tick(0.2);
      s = await st();
    }
    return s;
  };
  const press = (s) => page.click("#ss-skip");
  const shot = async (name) => {
    if (!SHOTS) return;
    await page.evaluate(() => window.__ss.drawFrame());
    await page.screenshot({ path: join(SHOTS, name) });
  };
  return { page, errors, ctx, st, tick, tapNext, until, toLine, press, shot };
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// What a state is, for the comparison: the fields that say where the game is, without the clock.
const gist = (s) => ({ cur: s.cur, step: s.step, chip: s.chip, ctrl: s.ctrl, room: s.room, sq: s.sq, mo: s.mo, sqPose: s.sqPose, moPose: s.moPose, wet: s.wet });

// ---------- the sing-along ----------
// The natural end: play it out (tap SING ALONG when it is offered, tap every bubble) until Mops's goodbye line is up.
async function playOut(r) {
  let s = await r.st();
  for (let i = 0; i < 3000 && !(s.cur && s.cur.text === L["mops-work"]); i++) {
    if (s.cur && s.cur.k === "bub") (await r.tapNext(), await r.tick(0.05));
    else if (s.ctrl && s.spots.includes("sing")) await r.page.evaluate(() => (window.__ss.spotsNow() || []).find((x) => x && x.id === "sing").f());
    else await r.tick(0.1);
    s = await r.st();
  }
  return s;
}
let natural = null;
{
  const r = await open();
  await r.toLine(L["mops-song"]);
  natural = await playOut(r);
  g.check("played out: the goodbye line is up, both people on their dancing spots", natural.step === "goodbye" && natural.cur.text === L["mops-work"] && !natural.ctrl && natural.chip === "", natural);
  await r.tick(0.05);
  natural = await r.st();
  g.check("played out: no SKIP button at the goodbye", !natural.skip.shown && !natural.btn, natural.skip);
  await r.ctx.close();
}

const WHEN = [
  ["on Mops's song line (the bubble is up, 3 s in)", async (r) => r.until((s) => s.skip.el >= 3, 4, 0.02)],
  ["in the song step (SING ALONG on offer)", async (r) => (await r.tapNext(), r.until((s) => s.ctrl && s.spots.includes("sing") && s.skip.el >= 3, 60))],
  ["after the sung line, in the cutaway of the two singing", async (r) => {
    await r.tapNext();
    await r.until((s) => s.ctrl && s.spots.includes("sing"), 60);
    await r.page.evaluate(() => (window.__ss.spotsNow() || []).find((x) => x && x.id === "sing").f());
    for (let i = 0; i < 400; i++) { const s = await r.st(); if (s.cur && s.cur.k === "cutaway") return r.until((x) => x.skip.el >= 3 && x.cur && x.cur.k === "cutaway" && x.skip.shown, 4); if (s.cur && s.cur.k === "bub") await r.tapNext(); await r.tick(0.1); }
    return r.st();
  }],
  ["in the spin", async (r) => {
    await r.tapNext();
    await r.until((s) => s.ctrl && s.spots.includes("sing"), 60);
    await r.page.evaluate(() => (window.__ss.spotsNow() || []).find((x) => x && x.id === "sing").f());
    let s = await r.st();
    for (let i = 0; i < 600 && !(s.step === "spin" && s.skip.shown && !s.cur); i++) {
      s.cur && s.cur.k === "bub" ? await r.tapNext() : await r.tick(0.1);
      s = await r.st();
    }
    return s;
  }],
];
{
  const r = await open();
  const s0 = await r.toLine(L["mops-song"]);
  g.check("the run starts with Mops's song line: SKIP · song is the run, at 0 s, not shown", s0.skip.id === "singalong" && s0.skip.el < 0.5 && !s0.skip.shown && !s0.btn, s0.skip);
  const early = await r.until((s) => s.skip.el >= 2.7, 4, 0.02);
  g.check("no SKIP before 3 s (2.7 s in: the run is on, the button is not shown)", early.skip.el < 3 && !early.skip.shown && !early.btn, early.skip);
  const at = await r.until((s) => s.skip.el >= 3, 2, 0.02);
  g.check("SKIP · song shows at 3 s", at.skip.el >= 3 && at.skip.el < 3.4 && at.skip.shown && !!at.btn && at.btn.text === "SKIP · song", { skip: at.skip, btn: at.btn });
  g.check("it is a 44 px target of page text (14 px or more), white (not yellow), in the top right of the picture", at.btn.y1 - at.btn.y0 >= 44 && at.btn.x1 - at.btn.x0 >= 44 && at.btn.font >= 14 && at.btn.bg === "rgb(255, 255, 255)" && at.btn.x0 > DESKTOP.width * 0.6 && at.btn.y0 < 80, at.btn);
  await r.ctx.close();
}
for (const [label, drive] of WHEN) {
  const r = await open();
  await r.toLine(L["mops-song"]);
  const before = await drive(r);
  g.check(`${label}: SKIP · song is showing`, before.skip.shown && !!before.btn && before.btn.text === "SKIP · song", { skip: before.skip, step: before.step, cur: before.cur });
  await r.press();
  await r.tick(0.1);
  const after = await r.until((s) => s.cur && s.cur.text === L["mops-work"], 3, 0.02);
  g.check(`${label}: a tap lands where playing it out ends (the goodbye: step, chip, control, room, places, poses, what is up)`, same(gist(after), gist(natural)), { skipped: gist(after), natural: gist(natural) });
  g.check(`${label}: the song is where playing it out puts it for the goodbye (the chorus's end ${SING_TIMES.chorusEnd}, never the top: within one turn of the played-out time)`, after.song >= SING_TIMES.chorusEnd - 0.01 && Math.abs(after.song - natural.song) <= 2.5, { skipped: after.song, natural: natural.song });
  g.check(`${label}: the button is gone and nothing is left half-drawn (the same queue as played out, no SING ALONG)`, !after.btn && !after.skip.shown && !after.spots.includes("sing") && after.queue === natural.queue, { btn: after.btn, spots: after.spots, queue: after.queue, natural: natural.queue });
  // The goodbye, Mops walks out, and no button comes up again in the rest of the morning's waiting.
  await r.tapNext();
  await r.until((s) => s.cur && s.cur.text === L["mops-stay"], 4);
  await r.tapNext();
  const out = await r.until((s) => s.moPose === "hidden", 15);
  const later = await r.until((s) => s.skip.el > 4 || s.step === "home", 6);
  g.check(`${label}: Mops walks out, and the skip does not carry into what follows (no button, no run)`, out.moPose === "hidden" && !later.btn && !later.skip.shown, { later: later.skip, btn: later.btn });
  g.check(`${label}: no page errors`, r.errors.length === 0, r.errors);
  await r.ctx.close();
}

// ---------- the walk and the dunk before the wringing picture ----------
// The beard's run starts after Party?, the Dog Zylan line, the stand-up (Brian 2026-11-29: the song starts earlier).
const toBeard = async (r) => {
  await r.toLine("Party?");
  await r.tapNext();
  await r.toLine(L["speaker-song"]);
  await r.tapNext();
  return r.until((s) => s.skip.id === "beard", 12, 0.02);
};

let naturalBeard = null;
{
  const r = await open();
  await toBeard(r);
  naturalBeard = await r.until((s) => s.cur && s.cur.k === "cutaway" && s.cur.id === "beard" && s.cur.panel === 1, 12, 0.05);
  await r.tick(0.05);
  naturalBeard = await r.st();
  g.check("played out: the wringing picture is up, Mops at his bucket, mopped", naturalBeard.step === "mopped" && naturalBeard.mo[0] === 690 && !!naturalBeard.wet, gist(naturalBeard));
  g.check("played out: no button at the wringing picture (it is not part of the run)", !naturalBeard.btn && !naturalBeard.skip.shown, naturalBeard.skip);
  await r.ctx.close();
}
{
  const r = await open();
  await toBeard(r);
  const s0 = await r.st();
  g.check("the run starts as Mops walks to his bucket (after the Dog Zylan line and the stand-up): the walk", s0.skip.id === "beard" && s0.step === "mopping" && s0.skip.el < 0.5 && !s0.btn, s0);
  const early = await r.until((s) => s.skip.el >= 2.7, 4, 0.02);
  g.check("no SKIP before 3 s (the walk is done and the dunk picture is up)", early.skip.el < 3 && !early.btn && early.cur && early.cur.k === "cutaway" && early.cur.id === "beard" && early.cur.panel === 0, { skip: early.skip, cur: early.cur });
  const at = await r.until((s) => s.skip.el >= 3, 2, 0.02);
  g.check("SKIP · scene shows at 3 s, over the dunk picture, a 44 px white target in the top right", at.skip.shown && !!at.btn && at.btn.text === "SKIP · scene" && at.btn.y1 - at.btn.y0 >= 44 && at.btn.bg === "rgb(255, 255, 255)" && at.btn.x0 > DESKTOP.width * 0.6 && at.cur.k === "cutaway", { skip: at.skip, btn: at.btn });
  await r.press();
  await r.tick(0.1);
  const after = await r.st();
  g.check("a tap lands where playing it out ends: the wringing picture, Mops at his bucket, mopped, the wet streak the same", same(gist(after), gist(naturalBeard)), { skipped: gist(after), natural: gist(naturalBeard) });
  g.check("the button is gone", !after.btn && !after.skip.shown, after.skip);
  // On to the sing-along: the beard skip does not carry (its run is over; the new run starts at 0 and shows only at 3 s)
  await r.tapNext();
  const song = await r.toLine(L["mops-song"]);
  g.check("a skip in one stretch never carries into the next: the sing-along's run starts at 0 s with no button", song.skip.id === "singalong" && song.skip.el < 0.5 && !song.btn && !song.skip.shown, song.skip);
  g.check("no page errors (beard)", r.errors.length === 0, r.errors);
  await r.ctx.close();
}

// ---------- ↺ and the chapter reset ----------
const holdReset = async (r, secs = 1) => {
  await r.page.evaluate(() => document.getElementById("ss-reset").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })));
  await r.tick(secs);
  await r.page.evaluate(() => document.getElementById("ss-reset").dispatchEvent(new PointerEvent("pointerup", { bubbles: true })));
  await sleep(250); // (the page's own frames run: the HUD sees the fired restart)
  await r.tick(0.1);
};
{
  // ↺ on Mops's song line (before the song step: the morning starts over)
  const r = await open();
  await r.toLine(L["mops-song"]);
  const on = await r.until((s) => s.skip.shown, 4, 0.02);
  await holdReset(r);
  const s = await r.st();
  g.check("↺ held on the song line: the morning starts over and the button is gone", !!on.btn && s.step !== on.step && !s.btn && !s.skip.shown && s.skip.id !== "singalong", { was: on.step, now: s.step, skip: s.skip });
  await r.ctx.close();
}
{
  // ↺ in the song step: the step comes back and the button's 3 seconds start again
  const r = await open();
  await r.toLine(L["mops-song"]);
  await r.tapNext();
  const song = await r.until((s) => s.step === "song" && s.ctrl && s.skip.shown, 60);
  await holdReset(r);
  const s = await r.st();
  g.check("↺ held in the song step: the button is gone at once", !!song.btn && !s.btn && !s.skip.shown, { skip: s.skip, step: s.step });
  const later = await r.until((x) => x.skip.id === "singalong" && x.skip.el >= 3, 6, 0.05);
  g.check("and it starts its 3 seconds again (back at 3 s it shows once more)", later.skip.shown && !!later.btn, later.skip);
  await r.ctx.close();
}
{
  // ↺ during the dunk
  const r = await open();
  await toBeard(r);
  const on = await r.until((s) => s.skip.shown, 6, 0.02);
  await holdReset(r);
  const s = await r.st();
  g.check("↺ held during the dunk: the button is gone", !!on.btn && !s.btn && !s.skip.shown, { skip: s.skip, step: s.step });
  await r.ctx.close();
}
{
  // the chapter reset
  const r = await open();
  await r.toLine(L["mops-song"]);
  const on = await r.until((s) => s.skip.shown, 4, 0.02);
  await r.page.evaluate(() => window.SSQ.engine().resetChapter());
  await r.tick(0.1);
  const s = await r.st();
  g.check("the chapter reset during the sing-along: no run, no button", !!on.btn && !s.btn && !s.skip.shown && s.skip.id === "", s.skip);
  g.check("no page errors (resets)", r.errors.length === 0, r.errors);
  await r.ctx.close();
}


// ---------- skip, then ↺: the run it skipped gets its button again ----------
{
  const r = await open();
  await r.toLine(L["mops-song"]);
  await r.tapNext();
  await r.until((s) => s.step === "song" && s.ctrl && s.skip.shown, 60);
  await r.press();
  await r.until((s) => s.cur && s.cur.text === L["mops-work"], 3, 0.02);
  const gone = await r.st();
  await holdReset(r);
  const back = await r.st();
  g.check("skip, then ↺ held at the goodbye: the song step is back (the run just skipped is on again), no button yet", gone.step === "goodbye" && back.step === "song" && !back.btn && back.skip.id === "singalong" && !back.skip.shown, { gone: gone.step, back: back.step, skip: back.skip });
  const again = await r.until((s) => s.skip.shown, 5, 0.05);
  g.check("and its button shows again 3 s in", again.skip.shown && !!again.btn && again.skip.el >= 3 && again.skip.el < 3.6, again.skip);
  // The song is already at the chorus's end (a restart cannot move the recording back): SING ALONG still goes on to the goodbye.
  g.check("skip then ↺: the song step comes back with the song still at the chorus's end", back.song >= SING_TIMES.chorusEnd - 0.01, back.song);
  const end = await playOut(r);
  g.check("and SING ALONG there is not dead: the sung lines play, and the scene goes on to the goodbye", end.step === "goodbye" && end.cur && end.cur.text === L["mops-work"], gist(end));
  await r.ctx.close();
}

// ---------- the song with sound on: SKIP moves the recording on, never back to the top; the bleats follow ----------
{
  const r = await open(PHONE);
  await r.page.click("#ss-sound");
  await r.toLine(L["mops-song"]);
  // (Mops's line waits for the recording to be heard: real seconds, not game ones)
  for (let i = 0; i < 60 && !((await r.st()).cur || {}).text; i++) (await sleep(250), await r.tick(0.1));
  const before = await r.page.evaluate(() => window.SSQ.homeMusic.debug());
  g.check("sound on: the recording is playing, with both bleats still to come", before.playing && before.bleats.length === 2, before);
  const at3 = await r.until((s) => s.skip.el >= 3, 6, 0.02);
  g.check("sound on: SKIP · song shows at 3 s", at3.skip.shown && !!at3.btn, { skip: at3.skip, cur: at3.cur, step: at3.step });
  await r.press();
  await r.tick(0.1);
  const d = await r.page.evaluate(() => window.SSQ.homeMusic.debug());
  g.check(`sound on, after SKIP · song: it plays on from the chorus's end (${SING_TIMES.chorusEnd}), once more started, not from the top`, d.playing && d.fromAt >= SING_TIMES.chorusEnd - 0.01 && d.songTime >= SING_TIMES.chorusEnd - 0.01 && d.starts === before.starts + 1, { before, d });
  g.check("the bleats still to come are only the ones after it (none late, none twice): 40.9 and 105.5, as played out from the chorus's end", JSON.stringify(d.bleats) === "[40.9,105.5]", d.bleats);
  await r.ctx.close();
}

// ---------- SKIP with sound off (or the recording still loading), the sound coming on later: it starts at the song's time, not the top ----------
async function laterOn(hold) {
  const r = await open(PHONE);
  const held = [];
  if (hold) {
    await r.page.setRequestInterception(true);
    r.page.on("request", (q) => (/\/music\//.test(q.url()) ? held.push(q) : q.continue()));
  }
  hold && (await r.page.click("#ss-sound"));
  await r.toLine(L["mops-song"]);
  for (let i = 0; i < 60 && !((await r.st()).cur || {}).text; i++) (await sleep(250), await r.tick(0.1));
  await r.until((s) => s.skip.el >= 3, 6, 0.02);
  const pre = await r.page.evaluate(() => window.SSQ.homeMusic.debug());
  await r.press();
  await r.tick(0.1);
  if (hold) for (const q of held.splice(0)) q.continue();
  else await r.page.click("#ss-sound");
  let d = null;
  for (let i = 0; i < 80; i++) {
    await sleep(250);
    await r.tick(0.1);
    d = await r.page.evaluate(() => window.SSQ.homeMusic.debug());
    if (d.playing) break;
  }
  return { r, pre, d };
}
for (const [label, hold] of [["sound off at SKIP, turned on after", false], ["recording still loading at SKIP", true]]) {
  const { r, pre, d } = await laterOn(hold);
  g.check(`${label}: nothing was playing at SKIP`, !pre.playing, pre);
  g.check(`${label}: the recording then starts at the song's time (the chorus's end ${SING_TIMES.chorusEnd}), never the top, and the clock does not go back`, d.playing && d.fromAt >= SING_TIMES.chorusEnd - 0.01 && d.songTime >= SING_TIMES.chorusEnd - 0.01, d);
  g.check(`${label}: only the bleats after where it starts are still to come (none twice, none from before)`, JSON.stringify(d.bleats) === JSON.stringify([40.9, 105.5].filter((b) => b > d.fromAt)), { fromAt: d.fromAt, bleats: d.bleats });
  await r.ctx.close();
}

// ---------- pictures for Brian (390 by 844) ----------
if (SHOTS) {
  {
    const r = await open(PHONE);
    await r.toLine(L["mops-song"]);
    await r.tapNext();
    const s = await r.until((x) => x.ctrl && x.spots.includes("sing") && x.skip.shown, 60);
    await r.shot("skip-sing-along-390x844.png");
    g.check("390x844: the sing-along with SKIP · song showing", !!s.btn, s.btn);
    await r.ctx.close();
  }
  {
    const r = await open(PHONE);
    await toBeard(r);
    const s = await r.until((x) => x.skip.shown, 6, 0.02);
    await r.shot("skip-beard-dunk-390x844.png");
    g.check("390x844: the dunk cutaway with SKIP · scene showing", !!s.btn && s.cur.k === "cutaway", s.btn);
    await r.ctx.close();
  }
}
await g.finish("skip");
