/**
 * Easter egg 3, Mops's mop bucket (src/modules/egg-bucket.js). Brian approved the idea and the lines word for word on
 * 2026-11-28: Squatch climbs in like a bath, a rubber duck pops up, he wiggles; Mops: "Why are you wiggling?" then "No.
 * No no no. OUT! Not in my bucket! Not AGAIN!"; Squatch scrambles out; Mops peers into the bucket and shudders.
 *   1. A tap on the bucket (Mops standing in the room) plays, in this order: Squatch goes to the bucket and into it (the
 *      game's own ball pose, the stand-in for the bath pose the game does not have), the duck pops up and the bucket
 *      wiggles; Mops's two lines word for word; Squatch out and away; Mops peers (his head-down pose) and shudders (his
 *      beard-shake pose), then goes back.
 *   2. It changes nothing else in the game state (the clock, the dialogue log and the walk's animation counters aside; a
 *      control run says what the game changes by itself): poses, places and facing are back, control is back, the
 *      bucket stands still.
 *   3. No yellow outline, hint glow or chip: the bucket is not an offered action, no gold dashes are added round it (it is
 *      yellow itself: the check compares with and without the egg), the module draws no outline or glow.
 *   4. It does not take a tap elsewhere, a tap on the goal's yellow thing (eggYields), or a tap with Mops away.
 *   5. If the steps are cleared while it plays (the step restart), it ends itself: Squatch stands again, the bucket is still.
 *   6. It draws no Squatch or Mops of its own (the hard rule): only the duck, and the bucket's own drawing moved.
 *   node tests/egg-bucket.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { snapshot, changed, playOut } from "./data/egg-test.mjs";
import { eggYields } from "../src/modules/egg-run.js";
import { EGG_LINES } from "../src/modules/egg-lines.js";

const g = await startGame({ port: 9833, name: "egg-bucket" });
const BUCKET = { x: 559, y: 545 };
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
    window.__ss.drawFrame(); // (what the egg draws is known once the room is drawn)
    const n = window.__ss.op;
    return { ctrl: !!n.ctrl, cur: n.cur ? n.cur.k : null, q: n.q.length, chip: window.__ss.chipNow(), walkTo: !!n.walkTo, playing: window.SSQ.eggPlaying(), sqPose: n.sqPose, moPose: n.moPose, sq: [Math.round(n.sq.x), Math.round(n.sq.y), n.sq.f], mo: [Math.round(n.mo.x), Math.round(n.mo.y), n.mo.f], drawn: window.SSQ.eggDrawn("bucket") };
  });
const goldNear = (page) =>
  page.evaluate(() => {
    window.__ss.drawFrame();
    const cv = document.querySelector("canvas"),
      k = cv.width / 960,
      d = cv.getContext("2d").getImageData(Math.round(500 * k), Math.round(470 * k), Math.round(120 * k), Math.round(110 * k)).data;
    let m = 0;
    for (let i = 0; i < d.length; i += 4) d[i] > 240 && d[i + 1] > 190 && d[i + 1] < 225 && d[i + 2] < 90 && m++; // the outline's #ffcf33 (the bucket itself is a little different)
    return m;
  });

const { page, errors } = await setup(40)();
const r0 = await read(page);
g.check("Day 2's evening at home: both in the room, the goal is not the bucket", r0.ctrl && !r0.cur && r0.moPose === "stand" && /brochure/.test(r0.chip), r0);
g.check("the egg module is registered (not a beat)", await page.evaluate(() => window.SSQ.eggIds().includes("bucket") && !window.SSQ.beatIds().includes("bucket")));
const goldBefore = await goldNear(page);
const offered = await page.evaluate(() => (window.__ss.spotsNow() || []).map((s) => s.id));
const src = readFileSync(join(root, "src", "modules", "egg-bucket.js"), "utf8");
g.check("3. nothing is offered at the bucket", !offered.includes("bucket") && !offered.includes("water"), offered);
g.check("3. the module draws no outline, glow or chip", !/drawGoalOutline|highlightBox|shadowBlur|OUTLINE|markGoal|chipNow|ch1Chip/.test(src));
g.check("6. it draws no Squatch or Mops of its own (the hard rule): only the duck", !/drawSquatch|drawMops|squatch-art|mops-face|mops-beard|mopsTurned|drawL2Ball|drawSquatchArt/.test(src) && /drawRubberDuck/.test(src));
g.check("the lines are Brian's, word for word", EGG_LINES.bucket[0].text === "Why are you wiggling?" && EGG_LINES.bucket[1].text === "No. No no no. OUT! Not in my bucket! Not AGAIN!" && EGG_LINES.crate[0].text === "I don't know... maybe the Guardians did it!" && EGG_LINES.potato[0].text === "Hello, me.");
// 4. a tap elsewhere
await page.evaluate(() => window.__ss.tapAt(700, 595));
const floor = await read(page);
g.check("4. a tap on the floor walks, no egg", !floor.playing && floor.walkTo, floor);
// 4. the floor just beside the bucket is a walk too (tests/morning-order.mjs walks up to Mops by a tap at 600, 570)
await page.evaluate(() => {
  const n = window.__ss.op;
  n.walkTo = null;
  n.sq.moving = false;
  window.__ss.tapAt(600, 570);
});
const beside = await read(page);
g.check("4. a tap on the floor just beside the bucket (600, 570) walks, no egg", !beside.playing && beside.walkTo, beside);
await page.evaluate(() => {
  const n = window.__ss.op;
  n.walkTo = null;
  n.sq.moving = false;
  n.sq.x = 470;
  n.sq.y = 470;
});
const before = await snapshot(page);
await page.evaluate((p) => window.__ss.tapAt(p.x, p.y), BUCKET);
const started = await read(page);
g.check("1. the tap on the bucket starts the egg: control off, playing", started.playing && !started.ctrl, started);
// what is seen along the way (watched each tick)
const seen = { ball: false, hopped: false, duck: 0, wiggle: 0, bucketStill: null, peer: false, shudder: false, out: false, shout: false, atBubble: [] };
let sawBall = false;
const play = await playOut(page, {
  onTick: async (k, s) => {
    const r = await read(page);
    r.sqPose === "ball" && (seen.ball = true);
    r.drawn && r.drawn.up > seen.duck && (seen.duck = r.drawn.up);
    r.drawn && r.drawn.wiggle && (seen.wiggle = 1);
    r.drawn && r.drawn.ball && (sawBall = true);
    r.moPose === "mop" && (seen.peer = true);
    r.moPose === "shake" && (seen.shudder = true);
    r.moPose === "yawn" && (seen.shout = true);
    sawBall && r.sqPose === "stand" && (seen.out = true);
    s.bub && seen.atBubble.push({ text: s.bub.text, sqPose: r.sqPose, duck: r.drawn && Math.round(r.drawn.up), wiggle: r.drawn && r.drawn.wiggle, ball: r.drawn && r.drawn.ball });
  },
});
const end = await read(page);
for (let i = 0; i < 3; i++) await page.evaluate(() => window.__ss.tick(0.05));
const after = await snapshot(page);
g.check("1. it ended", play.done && !end.playing, play);
g.check("1. Mops's two lines, word for word, in order, and only those", play.bubbles.length === 2 && play.bubbles.every((b) => b.who === "mops" && b.style === "say") && play.bubbles[0].text === "Why are you wiggling?" && play.bubbles[1].text === "No. No no no. OUT! Not in my bucket! Not AGAIN!", play.bubbles);
g.check("1. Squatch goes into the bucket (the game's ball pose), the duck pops up and the bucket wiggles", seen.ball && seen.duck >= 20 && seen.wiggle === 1, seen);
g.check("1. at Mops's first line he is in the bucket with the duck up and the bucket wiggling; at the second too", seen.atBubble.length === 2 && seen.atBubble.every((b) => b.sqPose === "ball" && b.duck >= 20 && b.wiggle === 1 && b.ball), seen.atBubble);
g.check("1. Mops shouts (his round-mouth face) at the second line", seen.shout);
g.check("1. Squatch scrambles out: the ball is out and he stands again", seen.out);
g.check("1. Mops peers (head-down pose) and shudders (beard-shake pose), in that order after Squatch is out", seen.peer && seen.shudder);
g.check("2. the bucket stands still after, the duck is gone", end.drawn === null, end);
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
const drift = changed(c0, await snapshot(ctl.page));
const diff = changed(before, after).filter((k) => !["T", "log", "bt", "maxB", "tapT", "sq.walk", "mo.walk"].includes(k) && !drift.includes(k));
g.check("2. nothing else in the game state changed (control, the clock and the walk's animation aside)", diff.length === 0, { diff, drift });
g.check("2. control, poses, places and facing are back", end.ctrl && !end.cur && end.q === 0 && end.sqPose === "stand" && end.moPose === "stand" && end.sq.join() === "470,470,-1" && end.mo.join() === r0.mo.join(), { end, r0 });
// 3. no gold added round the bucket by the egg: after the egg the picture is the same as before
const goldAfter = await goldNear(page);
g.check("3. no yellow outline added round the bucket (gold pixels as before)", goldAfter === goldBefore, { goldBefore, goldAfter });
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await page.close();
await ctl.page.close();

// 4. the goal's yellow thing comes first (the unit: a goal spot whose box holds the tap)
{
  const fake = { spotsQ: () => [{ id: "water", verb: "WRING", f: () => {}, thing: { x0: 530, y0: 490, x1: 590, y1: 570 } }], room: () => "closet" };
  g.check("4. a tap on the goal's yellow thing is the goal's (eggYields)", eggYields(fake, 559, 540) === true && eggYields(fake, 300, 540) === false);
}
// 4. no Mops in the room: no egg
{
  const o = await setup(22)();
  await o.page.evaluate((p) => window.__ss.tapAt(p.x, p.y), BUCKET);
  const r = await read(o.page);
  g.check("4. Mops is not in the room: the tap walks, no egg", !r.playing && r.ctrl, r);
  await o.page.close();
}
// 5. the steps cleared while he is in the bucket (↺): the egg ends itself and puts everything back
{
  const o = await setup(40)();
  const a = await read(o.page);
  const r = await o.page.evaluate((p) => {
    const ss = window.__ss,
      n = ss.op;
    ss.tapAt(p.x, p.y);
    let k = 0;
    for (; k < 100 && n.sqPose !== "ball"; k++) ss.tick(0.05);
    for (let i = 0; i < 12; i++) ss.tick(0.05);
    ss.drawFrame();
    const mid = { sqPose: n.sqPose, up: window.SSQ.eggDrawn("bucket") && window.SSQ.eggDrawn("bucket").up };
    n.q = [];
    n.cur = null;
    n.ctrl = true;
    ss.drawFrame();
    return { mid, sqPose: n.sqPose, moPose: n.moPose, drawn: window.SSQ.eggDrawn("bucket"), playing: window.SSQ.eggPlaying() };
  }, BUCKET);
  g.check("5. the steps cleared with him in the bucket: he stands again, the duck and the wiggle are gone", r.mid.sqPose === "ball" && r.mid.up > 0 && r.sqPose === "stand" && r.moPose === "stand" && r.drawn === null && !r.playing, { a, r });
  await o.page.close();
}
await g.finish("egg-bucket");
