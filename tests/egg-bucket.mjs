/**
 * Easter egg 3, Mops's mop bucket (src/modules/egg-bucket.js, pictures egg-bucket-art.js). Brian approved the lines word
 * for word on 2026-11-28 and the flashback outline (t189u to t195u).
 *   1. A single tap on the bucket (home room) only wobbles it: no egg, no story step, control stays, nothing in the game
 *      state changes; taps more than 0.4 s apart never make a double tap.
 *   2. A double tap (egg-run.js EGG_DOUBLE_TAP, Brian 2026-11-29) opens the flashback: the cutaway "eggbath", its pictures in order (bath, poop, lift, empty), in
 *      the bedtime story's memory look; the baby in the bucket for the first two, lifted out on the third, gone in the
 *      last; the duck up while he is in it; baby Squatch "I go poop in the bucket", then Mops "Oh no, not again.",
 *      each waiting for NEXT; the two wordless pictures play by themselves. No caption, no card, no other words.
 *   2b. Back in the room, Squatch: "My baby bed! A mop bucket. Still smells like lemons." (Brian 2026-12-08, "1, 2, 13, 14,
 *      16"), waiting for NEXT, the bucket glowing soft white only while it is up (rule 4); then control is back.
 *   3. It changes nothing else in the game state (the clock and the dialogue log aside; a control run says what the game
 *      changes by itself): control is back, poses, places and facing as they were.
 *   4. No yellow outline, hint glow or chip: the bucket is not an offered action, no gold dashes are added round it, the
 *      modules draw no outline; the only glow is the soft white one while Squatch's line after the flashback is up.
 *   5. A tap on the floor beside the bucket walks; a tap on the goal's yellow thing is the goal's (eggYields).
 *   6. If the steps are cleared during the flashback (the step restart), it ends itself and control comes back.
 *   7. The hard rule: the modules draw no Squatch or Mops of their own (the bedtime story's baby and Mops only).
 *   node tests/egg-bucket.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { snapshot, changed } from "./data/egg-test.mjs";
import { eggYields } from "../src/modules/egg-run.js";
import { EGG_LINES } from "../src/modules/egg-lines.js";

const g = await startGame({ port: 9833, name: "egg-bucket" });
const BUCKET = { x: 559, y: 545 };
const IGNORE = ["stars", "T", "log", "bt", "maxB", "tapT", "sq.walk", "mo.walk", "ch1Eggs"];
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
    window.__ss.drawFrame();
    const n = window.__ss.op;
    return { ctrl: !!n.ctrl, cur: n.cur ? n.cur.k : null, cut: n.cur && n.cur.k === "cutaway" ? n.cur.id + ":" + n.cur.panel : "", q: n.q.length, walkTo: !!n.walkTo, playing: window.SSQ.eggPlaying(), sqPose: n.sqPose, moPose: n.moPose, sq: [Math.round(n.sq.x), Math.round(n.sq.y), n.sq.f], mo: [Math.round(n.mo.x), Math.round(n.mo.y), n.mo.f], drawn: window.SSQ.eggDrawn("bucket") };
  });
const tick = (page, s) => page.evaluate((k) => { for (let i = 0; i < k; i++) window.__ss.tick(0.05); window.__ss.drawFrame(); }, Math.round(s / 0.05));
const tap = (page, p) => page.evaluate((q) => window.__ss.tapAt(q.x, q.y), p);
const goldNear = (page) =>
  page.evaluate(() => {
    window.__ss.drawFrame();
    const cv = document.querySelector("canvas"),
      k = cv.width / 960,
      d = cv.getContext("2d").getImageData(Math.round(500 * k), Math.round(470 * k), Math.round(120 * k), Math.round(110 * k)).data;
    let m = 0;
    for (let i = 0; i < d.length; i += 4) d[i] > 240 && d[i + 1] > 190 && d[i + 1] < 225 && d[i + 2] < 90 && m++;
    return m;
  });

const { page, errors } = await setup(40)();
const r0 = await read(page);
g.check("Day 2's evening at home: control, nothing up, the goal is not the bucket", r0.ctrl && !r0.cur, r0);
g.check("the egg module is registered (not a beat)", await page.evaluate(() => window.SSQ.eggIds().includes("bucket") && !window.SSQ.beatIds().includes("bucket")));
const goldBefore = await goldNear(page);
const offered = await page.evaluate(() => (window.__ss.spotsNow() || []).map((s) => s.id));
const src = readFileSync(join(root, "src", "modules", "egg-bucket.js"), "utf8");
const art = readFileSync(join(root, "src", "modules", "egg-bucket-art.js"), "utf8");
// (the code alone, without its comments)
const code = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
g.check("4. nothing is offered at the bucket", !offered.includes("bucket") && !offered.includes("water"), offered);
g.check("4. the modules draw no outline or chip, and the art no glow", !/drawGoalOutline|highlightBox|shadowBlur|OUTLINE|markGoal|chipNow|ch1Chip/.test(src + art) && !/NamedGlow/.test(art));
g.check("4. the module's only glow is the soft white named glow, drawn only while its line after the flashback is up", (src.match(/drawNamedGlow\(/g) || []).length === 1 && /e\.get\("cur"\) === after/.test(src));
g.check("2b. the line after the flashback is Brian's pick, word for word, said by Squatch", EGG_LINES.bucketAfter.length === 1 && EGG_LINES.bucketAfter[0].text === "My baby bed! A mop bucket. Still smells like lemons." && EGG_LINES.bucketAfter[0].who === "sq" && EGG_LINES.bucketAfter[0].status === "approved" && /2026-12-08/.test(EGG_LINES.bucketAfter[0].source));
g.check("7. the hard rule: no Squatch or Mops drawing of their own, only the bedtime story's baby and Mops", !/drawSquatchArt|drawMops|squatch-art|mops-face|mops-beard|mopsTurned|drawL2Ball/.test(code(src + art)) && /storyBaby\(/.test(art) && /storyMops\(/.test(art) && /from "\.\/bedtime-story-art\.js"/.test(art));
g.check("2. no caption, card or other words: the baby's line, then the janitor's", !/bedLine|caption\(|k: "card"|Years ago|YEARS AGO/.test(code(art).replace(/caption: null/g, "")) && EGG_LINES.bucket[0].text === "I go poop in the bucket" && EGG_LINES.bucket[0].who === "sq" && EGG_LINES.bucket[1].text === "Oh no, not again." && EGG_LINES.bucket[1].who === "mops");

// 5. a tap beside the bucket walks
await page.evaluate(() => window.__ss.tapAt(600, 570));
const beside = await read(page);
g.check("5. a tap on the floor just beside the bucket (600, 570) walks, no egg, no wobble", !beside.playing && beside.walkTo && !(beside.drawn && beside.drawn.wobble > 0), beside);
await page.evaluate(() => {
  const n = window.__ss.op;
  n.walkTo = null;
  n.sq.moving = false;
  n.sq.x = 470;
  n.sq.y = 470;
});
await tick(page, 0.2);

// 1. single taps only wobble
const s0 = await snapshot(page);
await tap(page, BUCKET);
await tick(page, 0.1);
const one = await read(page);
g.check("1. one tap: the bucket wobbles, and that is all (no egg, nothing up, control on, no glow)", !one.playing && one.ctrl && !one.cur && one.q === 0 && one.drawn && one.drawn.wobble > 0 && one.drawn.taps === 1 && !one.drawn.glow && !one.walkTo, one);
const goldWobble = await goldNear(page);
await tick(page, 2.5);
await tap(page, BUCKET);
await tick(page, 0.1);
const two = await read(page);
g.check("1. taps more than 0.4 s apart do not add up to a double tap: still only a wobble", !two.playing && two.drawn && two.drawn.taps === 1, two);
await tick(page, 2.5);
const still = await read(page);
g.check("1. the wobble dies away: the bucket stands still again", !still.drawn || still.drawn.wobble === 0, still);
const s1 = await snapshot(page);
{
  const ctl = await setup(40)();
  await ctl.page.evaluate(() => {
    const n = window.__ss.op;
    n.sq.x = 470;
    n.sq.y = 470;
  });
  await tick(ctl.page, 0.2);
  const a = await snapshot(ctl.page);
  await tick(ctl.page, 5.3);
  const drift = changed(a, await snapshot(ctl.page));
  const diff = changed(s0, s1).filter((k) => !IGNORE.includes(k) && !drift.includes(k));
  g.check("1. single taps change nothing in the game state", diff.length === 0, { diff, drift });
  await ctl.page.close();
}
g.check("4. no yellow outline round the bucket, wobbling or not (gold pixels as before)", goldWobble <= goldBefore + 40, { goldBefore, goldWobble });

// 2. three taps within 2 s: the flashback
const before = await snapshot(page);
await tap(page, BUCKET);
await tick(page, 0.1);
await tap(page, BUCKET);
await tick(page, 0.3);
const started = await read(page);
g.check("2. a double tap (two taps within 0.4 s) opens the flashback: control off, the first picture up", started.playing && !started.ctrl && started.cut === "eggbath:0", started);
const seen = [];
let k = 0;
for (; k < 400; k++) {
  const f = await page.evaluate(() => {
    const n = window.__ss.op;
    window.__ss.drawFrame();
    const c = n.cur && n.cur.k === "cutaway" ? n.cur : null,
      last = window.SSQ.cutaway.last();
    return { playing: window.SSQ.eggPlaying(), cut: c ? { id: c.id, panel: c.panel, auto: c.auto || 0 } : null, other: n.cur && !c ? n.cur.k : null, last: last ? { pic: last.pic, line: last.line || "", baby: !!last.baby, duck: !!last.duck, wiggle: !!last.wiggle, inBath: !!last.inBath, lifted: !!last.lifted, memory: !!last.memory, flashback: !!last.flashback, caption: last.caption || null } : null };
  });
  if (!f.playing) break;
  if (f.other === "bub") {
    // back in the room: his line at the bucket (the glow read with the frame drawn while it is up)
    const b = await page.evaluate(() => {
      const n = window.__ss.op;
      window.__ss.drawFrame();
      return { text: n.cur.b && n.cur.b.text, who: n.cur.b && n.cur.b.who, glow: (window.SSQ.eggDrawn("bucket") || {}).glow || null, ctrl: !!n.ctrl, room: n.room };
    });
    const prev = seen[seen.length - 1];
    if (!prev || prev.say !== b.text) seen.push({ say: b.text, who: b.who, glow: b.glow, ctrl: b.ctrl, room: b.room });
    await page.evaluate(() => (window.__ss.op.bt = 1, window.__ss.opTap()));
    await tick(page, 0.1);
    continue;
  }
  if (f.cut) {
    const prev = seen[seen.length - 1];
    if (!prev || prev.panel !== f.cut.panel) seen.push({ panel: f.cut.panel, auto: f.cut.auto, ...f.last, other: f.other });
    else Object.assign(prev, { duck: prev.duck || f.last.duck });
    if (!f.cut.auto) await page.evaluate(() => (window.__ss.op.bt = 1, window.__ss.opTap()));
  } else if (f.other) seen.push({ other: f.other });
  await tick(page, 0.1);
}
const said = seen.filter((s) => s.say);
const BUCKET_BOX = { x0: 522, y0: 484, x1: 596, y1: 568 };
g.check("2b. back in the room, one bubble after the flashback: Squatch, \"My baby bed! A mop bucket. Still smells like lemons.\", control still off", said.length === 1 && seen[seen.length - 1] === said[0] && said[0].say === "My baby bed! A mop bucket. Still smells like lemons." && said[0].who === "sq" && !said[0].ctrl && said[0].room === "closet", seen);
g.check("2b. the bucket glows soft white while that line is up (its drawn box)", said.length === 1 && !!said[0].glow && ["x0", "y0", "x1", "y1"].every((q) => said[0].glow[q] === BUCKET_BOX[q]), said);
seen.splice(seen.indexOf(said[0]), 1);
const pics = seen.map((s) => s.pic || s.other);
g.check("2. the flashback plays its four pictures in order, and nothing else", JSON.stringify(pics) === JSON.stringify(["bath", "poop", "lift", "empty"]), seen);
g.check("2. all in the bedtime story's memory look (a flashback)", seen.length === 4 && seen.every((s) => s.memory && s.flashback), seen);
g.check("2. the baby's line, then the janitor's, word for word, each waiting for NEXT", seen.length === 4 && seen[1].line === "I go poop in the bucket" && seen[2].line === "Oh no, not again." && !seen[1].auto && !seen[2].auto && !seen[0].line && !seen[3].line, seen);
g.check("2. the wordless pictures play by themselves (2 to 4 s)", seen.length === 4 && seen[0].auto >= 2 && seen[0].auto <= 4 && seen[3].auto >= 2 && seen[3].auto <= 4, seen);
g.check("2. the baby is in the bucket, then lifted out, then gone; the duck is up only while he is in it", seen.length === 4 && seen[0].inBath && seen[1].inBath && seen[1].baby && seen[2].lifted && seen[2].baby && !seen[2].inBath && !seen[3].baby && seen[0].duck && seen[1].duck && !seen[2].duck, seen);
g.check("2. he wiggles while he says the line, and not once he is lifted out", seen.length === 4 && !seen[0].wiggle && seen[1].wiggle && !seen[2].wiggle, seen);
g.check("2. no caption on any picture", seen.every((s) => !s.caption), seen);
const end = await read(page);
g.check("2b. once the line is closed the glow is gone", !(end.drawn && end.drawn.glow), end);
for (let i = 0; i < 3; i++) await tick(page, 0.05);
const after = await snapshot(page);
const ctl = await setup(40)();
await ctl.page.evaluate(() => {
  const n = window.__ss.op;
  n.sq.x = 470;
  n.sq.y = 470;
});
await tick(ctl.page, 0.2);
const c0 = await snapshot(ctl.page);
await tick(ctl.page, (k + 12) * 0.1 + 1);
const drift = changed(c0, await snapshot(ctl.page));
const diff = changed(before, after).filter((q) => !IGNORE.includes(q) && !drift.includes(q));
g.check("3. nothing else in the game state changed (control and the clock aside)", diff.length === 0, { diff, drift });
g.check("3. control is back, nothing up, poses, places and facing as before", end.ctrl && !end.cur && end.q === 0 && end.sqPose === r0.sqPose && end.moPose === r0.moPose && end.sq[0] === 470 && end.sq[1] === 470 && end.mo[0] === r0.mo[0] && end.mo[1] === r0.mo[1] && end.mo[2] === r0.mo[2], { end, r0 });
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await page.close();
await ctl.page.close();

// 5. the goal's yellow thing comes first (the unit: a goal spot whose box holds the tap)
{
  const fake = { spotsQ: () => [{ id: "water", verb: "WRING", f: () => {}, thing: { x0: 530, y0: 490, x1: 590, y1: 570 } }], room: () => "closet" };
  g.check("5. a tap on the goal's yellow thing is the goal's (eggYields)", eggYields(fake, 559, 540) === true && eggYields(fake, 300, 540) === false);
}
// 6. the steps cleared during the flashback (↺): the egg ends itself
{
  const o = await setup(40)();
  for (let i = 0; i < 3; i++) (await tap(o.page, BUCKET), await tick(o.page, 0.2));
  const mid = await read(o.page);
  await o.page.evaluate(() => {
    const n = window.__ss.op;
    n.q = [];
    n.cur = null;
    n.ctrl = true;
    window.__ss.drawFrame();
  });
  const r = await read(o.page);
  g.check("6. the steps cleared during the flashback: the egg ends itself, control back", mid.playing && /^eggbath/.test(mid.cut) && !r.playing && r.ctrl, { mid, r });
  await o.page.close();
}
await g.finish("egg-bucket");
