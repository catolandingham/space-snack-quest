/**
 * The sleepy head-butt (src/modules/egg-kick.js, egg-kick-art.js). Brian 2026-11-29: a secret on night one at home. With Mops asleep
 * on the floor by the bed and Squatch up, a DOUBLE tap on Mops's beard (the double-tap rule, egg-run.js) plays a short wordless
 * close-up: Mops stirs, bleats once, then head-butts Squatch, who is knocked back and lands sitting; Mops settles, eyes shut.
 *   1. A single tap (or two taps more than 0.4 s apart) does nothing.
 *   2. A double tap plays the close-up by itself: ONE picture of about 3 s, no words, control off, a quiet bleat; and not one frame
 *      of the room or the HUD shows from its first frame to its last (Brian: "in video it cuts for a nano second to something else").
 *   3. Then control is back, Mops still asleep (eyes shut), Squatch a step further from Mops; it is found, once (25 stars).
 *   4. Not offered away from the sleeping Mops (the hall), and the chapter reset forgets the find.
 *   node tests/egg-kick.mjs
 */
import { startGame } from "./game-page.mjs";
import { doubleTap } from "./data/egg-test.mjs";
import { eggName } from "../src/modules/egg-lines.js";

const g = await startGame({ port: 9836, name: "egg-kick" });
const o = await g.open("?ch=1&beat=evening:42", { width: 960, height: 640 });
const page = o.page;
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
await new Promise((r) => setTimeout(r, 600));
const tick = (s) => page.evaluate((k) => { for (let i = 0; i < k; i++) window.__ss.tick(0.05); window.__ss.drawFrame(); }, Math.round(s / 0.05));
await tick(2);
await page.evaluate(() => {
  const n = window.__ss.op;
  n.q = [];
  n.cur = null;
  n.ctrl = true;
  n.sqPose = "stand";
  n.sq.x = 470;
  n.sq.y = 480;
});
await tick(0.5);
const kick = await page.evaluate(() => (window.__ss.drawFrame(), window.SSQ.beat("ch1-evening").kickAt()));
g.check("night one at home, Mops asleep, Squatch up: the beard can be tugged (a box above the bucket's own)", !!kick && kick.box.y1 <= 484 && kick.head.x > 500, kick);
const at = { x: (kick.box.x0 + kick.box.x1) / 2, y: (kick.box.y0 + kick.box.y1) / 2 };
const read = () =>
  page.evaluate(() => {
    const n = window.__ss.op,
      ev = n.ch1Evening;
    return { playing: window.SSQ.eggPlaying(), ctrl: !!n.ctrl, cur: n.cur ? n.cur.k + ":" + (n.cur.id || "") + ":" + n.cur.panel : "", bub: !!(n.cur && n.cur.k === "bub"), sq: [Math.round(n.sq.x), Math.round(n.sq.y)], moPose: n.moPose, sleep: ev && ev.mopsSleep ? { tip: ev.mopsSleep.tip, roll: ev.mopsSleep.roll, eyes: ev.mopsSleep.eyes, wake: ev.mopsSleep.wake || 0 } : null, stars: n.stars, eggs: window.SSQ.eggsFound().ids.slice(), sounds: window.SSQ.eggState("kick", "sounds") || [] };
  });
const s0 = await read();
// 1. one tap, and two slow taps, do nothing
await page.evaluate(({ x, y }) => window.__ss.tapAt(x, y), at);
await tick(0.3);
let r = await read();
g.check("1. one tap on the beard does nothing: no egg, nothing up", !r.playing && r.cur === "" && !r.eggs.includes("kick"), r);
await tick(1);
await page.evaluate(({ x, y }) => window.__ss.tapAt(x, y), at);
await tick(1);
await page.evaluate(({ x, y }) => window.__ss.tapAt(x, y), at);
await tick(0.3);
r = await read();
g.check("1. taps more than 0.4 s apart are not a double tap", !r.playing && r.cur === "" && !r.eggs.includes("kick"), r);
await tick(1);
await page.evaluate((s) => { const n = window.__ss.op; n.q = []; n.cur = null; n.ctrl = true; n.walkTo = null; n.sq.x = 470; n.sq.y = 480; window.__ss.op.sqPose = "stand"; }, 0);
await tick(0.3);
const st = await read();
// 2. a double tap
await doubleTap(page, at.x, at.y);
await tick(0.1);
r = await read();
g.check("2. a double tap plays the close-up: control off, the kick picture up", r.playing && !r.ctrl && r.cur === "cutaway:eggkick:0", r);
await tick(0.05);
const seen = [];
const bubs = [];
const roomFrames = [];
let k = 0;
for (; k < 200; k++) {
  const x = await read();
  if (!x.playing) break;
  x.cur && seen.push(x.cur);
  x.bub && bubs.push(x);
  // every frame while it plays: the picture is up (never the room, a bubble or a gap) and the HUD is hidden under it
  const hud = await page.evaluate(() => (document.getElementById("ss-hud") || { getAttribute: () => "" }).getAttribute("data-off") || "");
  if (x.cur !== "cutaway:eggkick:0" || hud !== "all") roomFrames.push({ k, cur: x.cur, hud });
  await tick(0.05);
}
const end = await read();
g.check("2. one picture of about 3 s plays by itself with no words", [...new Set(seen)].join() === "cutaway:eggkick:0" && bubs.length === 0 && k >= 55 && k <= 70, { seen: [...new Set(seen)], k });
// (the frame after the picture ends is the room coming back: only a frame before that would be a flash)
const lastPic = seen.length;
const flash = roomFrames.filter((f) => f.k < lastPic);
g.check("2. not one frame of the room, a bubble or the HUD shows from its first frame to its last (no flash in the middle)", flash.length === 0 && lastPic >= 55, { flash: flash.slice(0, 5), lastPic, all: roomFrames.slice(0, 5) });
g.check("2. one quiet bleat sounded", end.sounds.includes("mops-bleat"), end.sounds.length === 1 ? end.sounds : end.sounds);
// 3. after
g.check("3. control is back and nothing is up", end.ctrl && end.cur === "" && !end.playing, end);
g.check("3. Mops is still asleep: lying, eyes shut, not woken, still where he was", end.sleep && end.sleep.tip >= 1 && end.sleep.roll >= 1 && end.sleep.eyes >= 1 && end.sleep.wake === 0 && end.moPose === s0.moPose, end.sleep);
const d = (p) => Math.abs(p[0] - kick.head.x);
g.check("3. Squatch is a step further from Mops than he was", d(end.sq) > d(st.sq) + 40, { before: st.sq, after: end.sq });
g.check("3. it is found as the secret \"Sleepy kick\", once, for 25 stars", end.eggs.includes("kick") && eggName("kick") === "Sleepy head-butt" && end.stars === s0.stars + 25, { eggs: end.eggs, stars: end.stars, s0: s0.stars });
// a second kick is the same gag: no second find, no second pay
await page.evaluate(() => { const n = window.__ss.op; n.ctrl = true; });
await tick(0.6);
await doubleTap(page, at.x, at.y);
for (let i = 0; i < 100 && (await read()).playing; i++) await tick(0.05);
const again = await read();
g.check("3. kicking again is not found twice and pays nothing more", again.eggs.filter((e) => e === "kick").length === 1 && again.stars === end.stars, again);
// 4. only by the sleeping Mops; the chapter reset forgets it
const away = await page.evaluate(() => { const b = window.SSQ.beat("ch1-evening"); const room = window.__ss.op.room; window.__ss.op.room = "hall"; const k = b.kickAt(); window.__ss.op.room = room; return k; });
g.check("4. not offered away from the sleeping Mops (the hall)", away === null, away);
await page.evaluate(() => window.SSQ.engine().resetChapter());
const cleared = await page.evaluate(() => window.SSQ.eggsFound().ids.slice());
g.check("4. the chapter reset clears the find", !cleared.includes("kick"), cleared);
g.check("no page errors", o.errors.length === 0, o.errors.slice(0, 3));
await g.finish("egg-kick");
