/**
 * Easter egg 1, the crate bed (src/modules/egg-crate.js): the word POOP scratched small into the crate bed in Squatch's
 * home. Brian approved the idea and the line word for word on 2026-11-28.
 *   1. A tap on the word: Mops (standing in the room) turns to look, then Squatch says "I don't know... maybe the Guardians
 *      did it!", exactly, and that is all: one line.
 *   2. It changes nothing else in the game state: the state after equals the state before, apart from the clock and the
 *      dialogue log (the egg's own transient state) and whatever the game changes by itself in the same seconds (a control
 *      run with no tap says what that is). Control, poses, places and facing come back.
 *   3. No yellow outline, hint glow or chip: the word is not an offered action, no goal line is drawn round it, the module
 *      draws no outline or glow, and the chip stays the goal's.
 *   4. It does not take a tap elsewhere (a tap on the floor walks), a tap on the goal's yellow thing (the bed, when it is
 *      the goal), or a tap when Mops is not in the room.
 *   5. If the story steps are cleared while it plays (the step restart), it ends itself and puts everything back.
 *   6. The module draws no Mops or Squatch of its own (the hard rule): it has no drawing code for either.
 *   node tests/egg-crate.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { snapshot, changed, playOut, doubleTap } from "./data/egg-test.mjs";
import { CRATE_POOP, scratchClearsStrap, EGG_CRATE_WORD, EGG_CRATE_LOOK } from "../src/modules/egg-crate-art.js";

const g = await startGame({ port: 9831, name: "egg-crate" });
const WORD = { x: (CRATE_POOP.x0 + CRATE_POOP.x1) / 2, y: (CRATE_POOP.y0 + CRATE_POOP.y1) / 2 };
const setup = (beat) => async () => {
  const o = await g.open("?ch=1", { width: 960, height: 640 });
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await new Promise((r) => setTimeout(r, 600));
  await o.page.evaluate((b) => {
    const ss = window.__ss,
      n = ss.op;
    n.q = [];
    n.cur = null;
    ss.ch1JumpBeat(b);
    for (let i = 0; i < 5; i++) ss.tick(0.05);
  }, beat);
  return o;
};
const read = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op;
    return { ctrl: !!n.ctrl, cur: n.cur ? n.cur.k : null, q: n.q.length, chip: window.__ss.chipNow(), walkTo: !!n.walkTo, playing: window.SSQ.eggPlaying(), mf: n.mo.f, sqPose: n.sqPose, moPose: n.moPose, scene: n.scene, room: n.room };
  });

// ---- 1 to 3: the egg at Day 2's evening (beat 40: both home, "show Mops the brochure")
const { page, errors } = await setup(40)();
const before = await snapshot(page);
const r0 = await read(page);
g.check("Day 2's evening at home: both of them in the room, the goal is not the crate", r0.room === "closet" && r0.ctrl && /brochure/.test(r0.chip) && r0.moPose === "stand", r0);
g.check("the egg module is registered (not a beat)", await page.evaluate(() => window.SSQ.eggIds().includes("crate") && !window.SSQ.beatIds().includes("crate")));
// 3. no yellow
const gold = await page.evaluate((w) => {
  const ss = window.__ss;
  ss.drawFrame();
  const cv = document.querySelector("canvas"),
    k = cv.width / 960,
    c = cv.getContext("2d"),
    d = c.getImageData(Math.round(80 * k), Math.round(470 * k), Math.round(230 * k), Math.round(70 * k)).data;
  let m = 0;
  for (let i = 0; i < d.length; i += 4) d[i] > 240 && d[i + 1] > 190 && d[i + 1] < 225 && d[i + 2] < 90 && m++;
  return { gold: m, offered: (ss.spotsNow() || []).map((s) => s.id), drawn: window.SSQ.eggDrawn("crate") };
}, WORD);
g.check("the scratched word is drawn on the crate (and the room draws it every frame)", gold.drawn > 0, gold);
g.check("the scratch sits small in the lower left corner, left of FRAGILE and clear of both straps", CRATE_POOP.x1 - CRATE_POOP.x0 <= 22 && CRATE_POOP.y1 - CRATE_POOP.y0 <= 10 && CRATE_POOP.x1 <= 126 && CRATE_POOP.y0 >= 480 && CRATE_POOP.y1 < 508 && scratchClearsStrap() >= 6, { box: CRATE_POOP, clear: scratchClearsStrap() });
{
  const ink = await page.evaluate((b) => {
    const cv = document.querySelector("canvas"),
      k = cv.width / 960,
      d = cv.getContext("2d").getImageData(Math.round(b.x0 * k), Math.round(b.y0 * k), Math.max(1, Math.round((b.x1 - b.x0) * k)), Math.max(1, Math.round((b.y1 - b.y0) * k))).data;
    let pale = 0;
    for (let i = 0; i < d.length; i += 4) d[i] > 235 && d[i + 1] > 205 && d[i + 2] > 160 && pale++;
    return pale;
  }, CRATE_POOP);
  // Brian 2026-11-30: "think about what it would look like scratched in": pale gouges, lighter than the wood
  g.check("the scratch is cut into the wood: pale gouges in its box (fresh wood, lighter than the crate)", ink > 6, ink);
}
g.check("no yellow outline round the crate: no gold dashes near it, and the crate is not an offered action", gold.gold === 0 && !gold.offered.includes("bed"), gold);
const src = readFileSync(join(root, "src", "modules", "egg-crate.js"), "utf8");
const art = readFileSync(join(root, "src", "modules", "egg-crate-art.js"), "utf8");
g.check("the module draws no outline, glow or chip", !/drawGoalOutline|highlightBox|shadowBlur|OUTLINE|markGoal|chipNow|ch1Chip/.test(src));
{
  // the scratch uses no yellow (yellow means only "go here and act"; every-goal-has-target.mjs reads a yellow stroke as an arrow)
  const isYellow = ([r, g2, b]) => r > 200 && g2 > 150 && b < g2 - 60;
  const colors = [...art.matchAll(/"#([0-9a-f]{6})"/gi)].map((m) => [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)));
  g.check("3. the scratch draws in no yellow colour", colors.length > 0 && !colors.some(isYellow), colors);
}
g.check("6. it draws no Squatch or Mops of its own (the hard rule)", !/drawSquatch|drawMops|squatch-art|mops-face|mops-beard|mopsTurned|drawL2Ball/.test(src));
// 4. a tap on the floor walks and plays nothing
await page.evaluate(() => window.__ss.tapAt(700, 590));
const floor = await read(page);
g.check("4. a tap on the floor walks, no egg", !floor.playing && floor.walkTo && floor.ctrl, floor);
await page.evaluate(() => {
  const n = window.__ss.op;
  n.walkTo = null;
  n.sq.moving = false;
  n.sq.x = 470;
  n.sq.y = 470;
});
const before2 = await snapshot(page);
// 1. the tap on the word
// the double-tap rule (Brian 2026-11-29): one tap on the scratch does nothing at all; a slow second tap is still a single
await page.evaluate((w) => window.__ss.tapAt(w.x, w.y), WORD);
await page.evaluate(() => window.__ss.tick(0.1));
const single = await read(page);
g.check("1. one tap on the word does nothing: no egg, nothing up, control on", !single.playing && single.ctrl && !single.cur, single);
const wob = await page.evaluate(() => window.SSQ.eggWobbleNow("crate"));
g.check("1. a single tap gives the scratch a small wobble as a hint (the double-tap rule's reaction), and it dies away", !!wob && wob.k > 0 && wob.k <= 1, wob);
await page.evaluate(() => window.__ss.tick(1));
g.check("1. the wobble has died away a second later", (await page.evaluate(() => window.SSQ.eggWobbleNow("crate"))) === null, "");
await page.evaluate((w) => window.__ss.tapAt(w.x, w.y), WORD);
await page.evaluate(() => window.__ss.tick(1));
g.check("1. two taps more than 0.4 s apart are not a double tap", !(await read(page)).playing);
await page.evaluate(() => window.__ss.tick(1));
await doubleTap(page, WORD.x, WORD.y);
const started = await read(page);
g.check("1. a double tap on the word starts the egg (a single tap does nothing): control is off and it is playing", started.playing && !started.ctrl, started);
let mid = null;
const zoom = [];
const play = await playOut(page, {
  onTick: async (k, s) => {
    const frame = await page.evaluate(() => {
      window.__ss.drawFrame();
      const n = window.__ss.op,
        last = window.SSQ.cutaway.last();
      return { cut: n.cur && n.cur.k === "cutaway" ? n.cur.id + ":" + n.cur.panel : n.cur && n.cur.over ? n.cur.over.id + ":" + n.cur.over.panel : "", bub: !!(n.cur && n.cur.k === "bub"), over: !!(n.cur && n.cur.over), brow: last && typeof last.brow === "number" ? last.brow : null, zoom: !!(last && last.zoom), pic: last ? last.pic : "", squatch: !!(last && last.squatch), scales: last && last.mopsScale === last.sqScale };
    });
    if (frame.cut || frame.over) zoom.push(frame);
    s.bub && !mid && (mid = await read(page));
  },
});
g.check("tap opens the zoom on the scratch before the line: Mops's brow rises with no bubble up", zoom.some((f) => f.cut === "eggcrate:0" && !f.bub && f.zoom && f.brow < 0.5) && zoom.some((f) => f.cut === "eggcrate:0" && !f.bub && f.brow >= 1), zoom.filter((f) => f.cut).slice(0, 3));
g.check("the eyebrow is up on the picture behind Squatch's line", zoom.some((f) => f.bub && f.pic === "zoom" && f.brow === 1), zoom.filter((f) => f.bub).slice(0, 2));
g.check("ONE picture from the first frame to the last: the same zoom, Squatch in it all along, both at the home room's one scale (Brian 2026-11-30, \"glitchy and overlapping\")", zoom.length > 10 && zoom.every((f) => f.cut === "eggcrate:0" && f.pic === "zoom" && f.squatch && f.scales), [...new Set(zoom.map((f) => f.cut + "/" + f.pic + "/" + f.squatch))]);
const end = await read(page);
// (a few frames on, so what the game works out each frame from control, like the action it offers, is worked out again)
for (let i = 0; i < 3; i++) await page.evaluate(() => window.__ss.tick(0.05));
const after = await snapshot(page);
g.check("1. the egg ended", play.done && !end.playing, play);
g.check("1. it plays Squatch's line, word for word, and only that", play.bubbles.length === 1 && play.bubbles[0].who === "sq" && play.bubbles[0].text === "I don't know... maybe the Guardians did it!" && play.bubbles[0].style === "say", play.bubbles);
const logged = after.log.filter((l) => l.k === "bub").slice(-1);
g.check("1. the game's own log has the one line from Squatch", logged.length === 1 && logged[0].text === "I don't know... maybe the Guardians did it!", logged);
// 2. nothing else changed: control run with no tap, the same number of ticks
const ctl = await setup(40)();
await ctl.page.evaluate(() => {
  const n = window.__ss.op;
  n.walkTo = null;
  n.sq.moving = false;
  n.sq.x = 470;
  n.sq.y = 470;
});
const c0 = await snapshot(ctl.page);
for (let i = 0; i < play.ticks + 3; i++) await ctl.page.evaluate(() => window.__ss.tick(0.05));
const c1 = await snapshot(ctl.page);
const drift = changed(c0, c1);
const diff = changed(before2, after).filter((k) => !["T", "log", "bt", "maxB", "tapT", "sq.walk", "mo.walk", "ch1Eggs", "stars"].includes(k) && !drift.includes(k));
g.check("2. nothing else in the game state changed (control and the clock aside)", diff.length === 0, { diff, drift });
g.check("2. control, pose, place and facing are back: control on, nothing up, both standing where they were", end.ctrl && !end.cur && end.q === 0 && end.sqPose === "stand" && end.moPose === "stand" && end.mf === r0.mf, end);
g.check("2. (mid-joke the line was up and control was off)", !!mid && mid.ctrl === false, mid);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await page.close();
await ctl.page.close();

// ---- 4. the goal's yellow thing comes first: beat 41, the bed is the goal; a tap on the word is the bed's
{
  const o = await setup(41)();
  const chip = await o.page.evaluate(() => window.__ss.chipNow());
  const log0 = await o.page.evaluate(() => window.__ss.op.log.length);
  await o.page.evaluate((w) => window.__ss.tapAt(w.x, w.y), WORD);
  const r = await o.page.evaluate((n0) => ({ playing: window.SSQ.eggPlaying(), egg: window.__ss.op.log.slice(n0).some((l) => /Guardians did it/.test(l.text || "")) }), log0);
  g.check("4. the bed is the goal (yellow): a tap on the word is the goal's, not the egg's", /bed/.test(chip) && !r.playing && !r.egg, { chip, r });
  await o.page.close();
}
// ---- Brian 2026-11-30, "shouldn't be there morning one": during the Day 1 morning it is neither drawn nor tappable
{
  const o = await g.open("?ch=1", { width: 960, height: 640 });
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  const r = await o.page.evaluate((w) => {
    const ss = window.__ss,
      m = window.SSQ.beat("ch1-morning");
    // the opening cards, then the morning in the home room
    for (let i = 0; i < 600 && !(m.active() && ss.op.room === "closet" && !ss.op.cur); i++) ((ss.op.bt = 1), ss.opTap(), ss.tick(0.05));
    const d0 = window.SSQ.eggDrawn("crate");
    for (let i = 0; i < 4; i++) (ss.tick(0.05), ss.drawFrame());
    const d1 = window.SSQ.eggDrawn("crate");
    ss.tapAt(w.x, w.y);
    ss.tapAt(w.x, w.y);
    return { morning: !!(m && m.active()), room: ss.op.room, drewMore: d1 - d0, playing: window.SSQ.eggPlaying(), wobble: window.SSQ.eggWobbleNow("crate") };
  }, WORD);
  g.check("morning one: the scratch is not drawn and a double tap on its place plays nothing", r.morning && r.room === "closet" && r.drewMore === 0 && !r.playing && r.wobble === null, r);
  await o.page.close();
}
// ---- 4. no Mops in the room: no egg (Day 2's morning at home: he is out)
{
  const o = await setup(22)();
  const st = await read(o.page);
  await o.page.evaluate((w) => window.__ss.tapAt(w.x, w.y), WORD);
  const r = await read(o.page);
  g.check("4. Mops is not in the room: the tap walks, no egg", st.moPose === "hidden" && !r.playing && r.ctrl, { st, r });
  await o.page.close();
}
// ---- 5. the steps are cleared while it plays (↺): it ends itself and puts everything back
{
  const o = await setup(40)();
  const a = await read(o.page);
  await o.page.evaluate((w) => {
    window.__ss.tapAt(w.x, w.y);
    for (let i = 0; i < 6; i++) window.__ss.tick(0.05);
    const n = window.__ss.op;
    n.q = [];
    n.cur = null;
    n.ctrl = true;
    window.__ss.drawFrame();
  }, WORD);
  const b = await read(o.page);
  g.check("5. the steps cleared mid-egg: the egg ended itself, Mops's facing is back", !b.playing && b.mf === a.mf && b.ctrl, { a, b });
  await o.page.close();
}

// ---- Brian 2026-11-30: "Double click on poop leads to cut scene but it's super glitchy and overlapping". Frame by frame at
// 1/60 s from the double tap to the room coming back: every frame in between draws the zoom (never the room, never the HUD),
// read off the canvas itself (a plank pixel the room never has there), and the line's bubble never covers the scratched word.
{
  const o = await setup(40)();
  await o.page.evaluate(() => { const n = window.__ss.op; n.walkTo = null; n.sq.moving = false; n.sq.x = 470; n.sq.y = 470; });
  await doubleTap(o.page, WORD.x, WORD.y);
  const frames = [];
  for (let k = 0; k < 60 * 8; k++) {
    const f = await o.page.evaluate(() => {
      const ss = window.__ss,
        n = ss.op;
      ss.tick(1 / 60);
      ss.drawFrame();
      const cv = document.querySelector("canvas"),
        q = cv.width / 960,
        px = (x, y) => [...cv.getContext("2d").getImageData(Math.round(x * q), Math.round(y * q), 1, 1).data].slice(0, 3);
      const hud = (document.getElementById("ss-hud") || { getAttribute: () => "" }).getAttribute("data-off") || "";
      const b = window.__ss.lastBubble;
      return { playing: window.SSQ.eggPlaying(), cur: n.cur ? n.cur.k : "", over: n.cur && n.cur.over ? n.cur.over.id : n.cur && n.cur.k === "cutaway" ? n.cur.id : "", q: n.q.length, plank: px(600, 575), plank2: px(40, 60), hud, bubble: n.cur && n.cur.k === "bub" && b && b.text === n.cur.b.text ? { x: b.x, y: b.y, w: b.w, h: b.h, head: b.head, tail: b.tail && b.tail.tip } : null };
    });
    frames.push(f);
    if (f.cur === "bub" && frames.filter((x) => x.cur === "bub").length > 20) {
      // NEXT on the line (as a tap would), then the room comes back
      await o.page.evaluate(() => ((window.__ss.op.bt = 1), window.__ss.opTap()));
    }
    if (!f.playing) break;
  }
  const isPlank = ([r, g2, b]) => Math.abs(r - 0xd4) < 14 && Math.abs(g2 - 0xa3) < 14 && Math.abs(b - 0x6a) < 14;
  const shown = frames.filter((f) => f.playing);
  const bad = shown.map((f, i) => ({ i, ...f })).filter((f) => f.over !== "eggcrate" || !isPlank(f.plank) || !isPlank(f.plank2) || f.hud !== "all");
  g.check("frame by frame (1/60 s): every frame from the double tap to the line's NEXT draws the zoom; not one frame of the room or the HUD between the look and the line", shown.length > EGG_CRATE_LOOK * 60 && bad.length === 0 && shown.some((f) => f.cur === "until") && shown.some((f) => f.cur === "bub"), { frames: shown.length, bad: bad.slice(0, 4) });
  const lookToLine = shown.findIndex((f) => f.cur === "bub");
  g.check("the look turns into the line from one frame to the next (the frame before the bubble is the look, on the same picture)", lookToLine > 0 && shown[lookToLine - 1].cur === "until" && shown[lookToLine - 1].over === "eggcrate", shown.slice(Math.max(0, lookToLine - 2), lookToLine + 1));
  const bubs = shown.filter((f) => f.bubble).map((f) => f.bubble);
  const W2 = EGG_CRATE_WORD,
    hits = (b) => b.x < W2.x1 && b.x + b.w > W2.x0 && b.y < W2.y1 && b.y + b.h > W2.y0;
  g.check("the line's bubble never covers the scratched word, and it sits over the Squatch drawn in the picture (its tail on his head)", bubs.length > 0 && bubs.every((b) => !hits(b)) && bubs.every((b) => b.head && b.tail && b.tail.x >= b.head.x - 4 && b.tail.x <= b.head.x + b.head.w + 4), { first: bubs[0], word: W2 });
  const after = await read(o.page);
  g.check("after the line: control is back and nothing is up", after.ctrl && !after.cur && after.q === 0 && !after.playing, after);
  g.check("no page errors (frame by frame)", o.errors.length === 0, o.errors.slice(0, 3));
  await o.page.close();
}
await g.finish("egg-crate");
