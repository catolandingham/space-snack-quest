/**
 * The sleepy head-butt (src/modules/egg-kick.js, egg-kick-art.js). Brian 2026-11-29: a secret on night one at home. With Mops asleep
 * on the floor by the bed and Squatch up, a DOUBLE tap on Mops's beard (the double-tap rule, egg-run.js) plays a short wordless
 * close-up: Mops stirs, bleats once, then head-butts Squatch, who is knocked back and lands sitting; Mops settles, eyes shut.
 *   0. The close-up's six beats, in order, read off the picture's own drawing (a stand-in canvas records where things are): Squatch
 *      stands on the side where Mops's beard hangs; his paw reaches and lands on the beard (never off it while he pulls); he pulls
 *      and the beard is longer, held about half a second; Mops stirs; one head-butt that sends Squatch away; Mops settles.
 *   0b. Squatch and Mops are drawn in the close-up at the same size ratio as in the home room on night one (Brian, 2026-11-29: "sizing
 *      between squatch and mops"); the whole picture may be zoomed, never one of them.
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
import { EGG_KICK_PANELS, EGG_KICK_AUTOS, KICK_TIMES } from "../src/modules/egg-kick-art.js";

const g = await startGame({ port: 9836, name: "egg-kick" });
// ---- 0. the six beats, from the picture's own numbers (a stand-in canvas and engine: the drawing code runs, nothing is shown)
{
  const noop = () => {};
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => ((t[k] = v), true) });
  const engine = { drawMopsOn: noop, text: noop };
  const at = (t) => EGG_KICK_PANELS[0](ctx, t, engine);
  const T = KICK_TIMES,
    frames = [];
  for (let t = 0; t <= EGG_KICK_AUTOS[0] + 1e-9; t += 0.05) frames.push({ t: +t.toFixed(2), ...at(t) });
  const during = (a, b) => frames.filter((f) => f.t >= a && f.t <= b);
  const start = frames[0],
    pulled = at(T.pulled);
  const check = (name, ok, detail) => g.check(name, ok, detail);
  check("0. the beats come in order", T.reach < T.grip && T.grip < T.pull && T.pull < T.pulled && T.pulled < T.stir && T.stir < T.bleat && T.bleat < T.butt && T.butt < T.hit && T.hit < T.settle && T.settle < EGG_KICK_AUTOS[0], T);
  check("0. one picture of 4 seconds or less", EGG_KICK_AUTOS.length === 1 && EGG_KICK_AUTOS[0] <= 4 && EGG_KICK_AUTOS[0] >= 2, EGG_KICK_AUTOS);
  check("0.1 Squatch is on the side where the beard hangs: left of Mops, the beard between them (head to the right)", frames.filter((f) => f.t <= T.butt).every((f) => f.sq < f.mops && f.sq < f.headX) && pulled.sq < pulled.mops - 150, { sq: pulled.sq, mops: pulled.mops, head: pulled.headX });
  check("0.2 the paw starts far from the beard, then lands on it (the reach)", start.gap > 150 && at(T.grip).gap <= 4 && at(T.grip).paw.x > start.paw.x + 80, { start: start.gap, grip: at(T.grip).gap });
  check("0.2 the paw is on the beard from the grab to the let-go (it never slips off while he pulls)", during(T.grip, T.butt - 0.05).every((f) => f.gap <= 4), during(T.grip, T.butt - 0.05).filter((f) => f.gap > 4).map((f) => [f.t, f.gap]));
  const longest = Math.max(...frames.map((f) => f.L));
  check("0.3 the beard is longer while he pulls than before (at least 1.5 times)", start.L === 1 && at(T.grip).L === 1 && longest >= 1.5, { longest });
  const hold = during(T.pull, T.butt).filter((f) => f.L >= longest * 0.97);
  check("0.3 the stretch is held about half a second", hold.length >= 10 && hold.length <= 20 && hold[0].t <= T.pulled + 0.06, hold.map((f) => f.t));
  check("0.3 he steps back as he pulls (it is him that moves the beard)", pulled.sq < at(T.grip).sq - 80, { grip: at(T.grip).sq, pulled: pulled.sq });
  const stirTurns = during(T.stir, T.butt - 0.05).map((f) => f.turn);
  check("0.4 Mops stirs: a small wriggle while Squatch still holds the beard, before the butt", Math.max(...stirTurns) - Math.min(...stirTurns) > 0.02 && Math.max(...stirTurns) - Math.min(...stirTurns) < 0.12 && during(T.stir, T.butt - 0.05).every((f) => f.held), stirTurns.length);
  at(0);
  check("0.4 the bleat is asked for once, after the stir begins", at(T.bleat - 0.01).bleated === false && at(T.bleat + 0.01).bleated === true, T.bleat);
  const hit = at(T.hit);
  check("0.5 the butt: Mops's head swings to Squatch (within a head's width) and he lets go", hit.held === false && Math.abs(hit.headX - hit.sq) <= 140 && at(T.butt - 0.05).headX - at(T.butt - 0.05).sq > 150, { hit: hit.headX - hit.sq, before: at(T.butt - 0.05).headX - at(T.butt - 0.05).sq });
  const after = at(T.hit + 0.8);
  check("0.5 Squatch is knocked back: well away from Mops after it", after.sq <= hit.sq - 90 && after.slide >= 1, { hit: hit.sq, after: after.sq });
  const last = frames[frames.length - 1];
  check("0.6 Mops settles: back where he lay, turned as he slept, still asleep (eyes shut), beard hanging as at rest", Math.abs(last.mops - start.mops) <= 1 && Math.abs(last.turn - start.turn) <= 0.003 && last.eyes === "closed" && last.L === 1 && last.swing === 0, { last, start });
}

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
// 0b. the size ratio: the home room's, read from the game itself on night one at home (Mops drawn by the game's own call, Squatch's scale
// from the engine), against the close-up's own two scales
{
  const room = await page.evaluate(() => {
    const e = window.SSQ.engine(),
      seen = [],
      proto = CanvasRenderingContext2D.prototype,
      orig = proto.scale;
    // Mops asleep is the one thing in that room drawn turned to the left: the older program draws him with scale(-k, k)
    proto.scale = function (x, y) { x < 0 && Math.abs(x + y) < 1e-9 && seen.push(y); return orig.apply(this, arguments); };
    window.__ss.drawFrame();
    proto.scale = orig;
    return { sq: e.squatchScale(), mops: seen };
  });
  const pic = EGG_KICK_PANELS[0](new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) }), 1, { drawMopsOn() {}, text() {} });
  const roomRatio = room.sq / room.mops[room.mops.length - 1];
  g.check("0b. the close-up draws Squatch and Mops at the home room's size ratio (Squatch scale / Mops scale)", room.mops.length > 0 && Math.abs(pic.sqScale / pic.mopsScale - roomRatio) < 1e-9, { room, picture: [pic.sqScale, pic.mopsScale], zoom: pic.zoom });
}
const at = { x: (kick.box.x0 + kick.box.x1) / 2, y: (kick.box.y0 + kick.box.y1) / 2 };
const edge = { x: kick.box.x1 + 10, y: at.y }; // (a finger's width off the box still counts, like the other secrets)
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
const wob = await page.evaluate(() => window.SSQ.eggWobbleNow("kick"));
g.check("1. a single tap on the beard makes Mops twitch in his sleep (a small wobble, the double-tap rule's hint reaction)", !!wob && wob.k > 0, wob);
g.check("1. one tap on the beard does nothing else: no egg, nothing up", !r.playing && r.cur === "" && !r.eggs.includes("kick"), r);
await tick(1);
await page.evaluate(({ x, y }) => window.__ss.tapAt(x, y), edge);
const wobEdge = await page.evaluate(() => window.SSQ.eggWobbleNow("kick"));
g.check("1. a tap 10 px off the beard's box still counts (a finger's margin, as for the other secrets)", !!wobEdge && wobEdge.k > 0, wobEdge);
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
g.check("2. one picture of about 4 s plays by itself with no words", [...new Set(seen)].join() === "cutaway:eggkick:0" && bubs.length === 0 && k >= 70 && k <= 85, { seen: [...new Set(seen)], k });
// (the frame after the picture ends is the room coming back: only a frame before that would be a flash)
const lastPic = seen.length;
const flash = roomFrames.filter((f) => f.k < lastPic);
g.check("2. not one frame of the room, a bubble or the HUD shows from its first frame to its last (no flash in the middle)", flash.length === 0 && lastPic >= 70, { flash: flash.slice(0, 5), lastPic, all: roomFrames.slice(0, 5) });
g.check("2. one quiet bleat sounded", end.sounds.includes("mops-bleat"), end.sounds.length === 1 ? end.sounds : end.sounds);
// 3. after
g.check("3. control is back and nothing is up", end.ctrl && end.cur === "" && !end.playing, end);
g.check("3. Mops is still asleep: lying, eyes shut, not woken, still where he was", end.sleep && end.sleep.tip >= 1 && end.sleep.roll >= 1 && end.sleep.eyes >= 1 && end.sleep.wake === 0 && end.moPose === s0.moPose, end.sleep);
const d = (p) => Math.abs(p[0] - kick.head.x);
g.check("3. Squatch is a step further from Mops than he was", d(end.sq) > d(st.sq) + 40, { before: st.sq, after: end.sq });
g.check("3. it is found as the secret \"Sleepy head-butt\", once, for 25 stars", end.eggs.includes("kick") && eggName("kick") === "Sleepy head-butt" && end.stars === s0.stars + 25, { eggs: end.eggs, stars: end.stars, s0: s0.stars });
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

// ---- 5. Brian 2026-11-30: "When sneaking out when mops is sleeping is when I was hoping for head butt". Real double taps (two mouse
// clicks on the game's canvas, nothing forced: the engine's pose is left as the game sets it) at moments all through night one's
// sneak-out while Mops sleeps: the very start (still in bed), just up, mid-walk to the door, and on the way back to bed ("tobed"). Each one plays the head-butt; it is found once.
{
  // (from bedtime, beat 41, played on to night one's start: the link to 42 starts him already out of bed)
  const o2 = await g.open("?ch=1&beat=evening:41", { width: 960, height: 640 });
  const p2 = o2.page;
  await p2.evaluate(() => window.__ss.lockedReady);
  await p2.evaluate(() => (window.requestAnimationFrame = () => 0));
  await new Promise((r) => setTimeout(r, 600));
  const tk = (s) => p2.evaluate((k) => { for (let i = 0; i < k; i++) window.__ss.tick(0.05); window.__ss.drawFrame(); }, Math.round(s / 0.05));
  // the game's own canvas (the biggest one), game position to page position
  const click = async (x, y) => {
    const at = await p2.evaluate(({ x, y }) => {
      const cv = [...document.querySelectorAll("canvas")].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0],
        r = cv.getBoundingClientRect();
      return { x: r.left + (x * r.width) / 960, y: r.top + (y * r.height) / 640 };
    }, { x, y });
    await p2.mouse.click(at.x, at.y);
  };
  const dbl = async (x, y) => (await click(x, y), await click(x, y));
  const st2 = () => p2.evaluate(() => { const n = window.__ss.op, s = n.ch1Evening; return { step: s && s.step, bed: !!(s && s.bed), pose: s && s.pose, engPose: n.sqPose, ctrl: !!n.ctrl, q: n.q.length, cur: n.cur ? n.cur.k + ":" + (n.cur.id || "") : "", playing: window.SSQ.eggPlaying(), eggs: window.SSQ.eggsFound().ids.filter((x) => x === "kick").length, stars: n.stars, sq: [Math.round(n.sq.x), Math.round(n.sq.y)], kick: window.SSQ.beat("ch1-evening").kickAt() }; });
  const settle = async () => { for (let i = 0; i < 200; i++) { const x = await st2(); if (x.ctrl && !x.q && !x.cur && !x.playing) return x; await tk(0.1); } return st2(); };
  // play it out (wordless: nothing to tap) and say what happened
  const kickNow = async (label) => {
    const before = await st2();
    const k = before.kick;
    if (!k) return g.check(`5. ${label}: the beard can be tugged (kickAt)`, false, before);
    await dbl((k.box.x0 + k.box.x1) / 2, (k.box.y0 + k.box.y1) / 2);
    await tk(0.1);
    const on = await st2();
    for (let i = 0; i < 120 && (await st2()).playing; i++) await tk(0.05);
    const after = await settle();
    g.check(`5. ${label}: a real double tap on his beard plays the head-butt, then control is back, Squatch up and out of bed`, on.cur === "cutaway:eggkick" && on.playing && !after.playing && after.ctrl && !after.bed && after.pose === "stand" && after.step === before.step, { before: { step: before.step, bed: before.bed, pose: before.pose, engPose: before.engPose }, on: on.cur, after });
    return after;
  };
  let x = await st2();
  for (let i = 0; i < 900 && !(x.step === "out" && x.ctrl && !x.cur && !x.q); i++) {
    // bubbles and cards on the way go away on a tap, as a player's would
    x.cur && (await p2.evaluate(() => window.__ss.tapAt(480, 120)));
    // beat 41: he goes to bed (the goal's own action, as the big button does)
    !x.cur && x.ctrl && x.step === "bed" && (await p2.evaluate(() => { const sp = window.SSQ.engine().spotsQ(); sp && sp[0] && sp[0].f && sp[0].f(); }));
    await tk(0.1);
    x = await st2();
  }
  g.check("5. the sneak-out starts with Squatch in bed, Mops asleep, and the engine's pose not \"stand\" (the old check never passed in play)", x.step === "out" && x.bed && x.engPose !== "stand", x);
  const stars0 = x.stars;
  // (night one's start as the game left it: his bed, to put him back in it for the single-tap check)
  const bedSnap = await p2.evaluate(() => { const n = window.__ss.op; return { bed: JSON.parse(JSON.stringify(n.ch1Evening.bed)), x: n.sq.x, y: n.sq.y }; });
  // the very start: still in bed
  await kickNow("the very start, still in bed");
  const found1 = await st2();
  g.check("5. found once, 25 stars", found1.eggs === 1 && found1.stars === stars0 + 25, found1);
  // just up: back in bed (↺ to night one's start, as the game's own restart does), a tap on the floor gets him up first
  await p2.evaluate((b) => { const n = window.__ss.op, s = n.ch1Evening; s.bed = b.bed; s.pose = "lie"; n.sq.x = b.x; n.sq.y = b.y; }, bedSnap);
  x = await settle();
  if (x.bed && x.kick) {
    await click((x.kick.box.x0 + x.kick.box.x1) / 2, (x.kick.box.y0 + x.kick.box.y1) / 2);
    await tk(0.6);
    const one = await st2();
    g.check("5. in bed, one tap on the beard is only the twitch (no head-butt, still in bed)", !one.playing && one.bed && one.cur === "", one);
  }
  await click(300, 560);
  await tk(0.3);
  x = await settle();
  g.check("5. a tap elsewhere still gets him out of bed", !x.bed && x.pose === "stand", x);
  await kickNow("just out of bed");
  // mid-walk to the door: walk toward the door, then double tap while he walks
  const door = await p2.evaluate(() => { const b = window.SSQ.beat("ch1-evening"); const sp = window.SSQ.engine().spotsQ ? window.SSQ.engine().spotsQ() : []; return sp && sp[0] ? { x: sp[0].x, y: sp[0].y } : null; });
  await click(door ? door.x : 120, door ? door.y : 470);
  await tk(0.3);
  const mid = await st2();
  g.check("5. he is walking toward the door (not there yet)", mid.step === "out" && mid.ctrl, mid);
  await kickNow("mid-walk to the door");
  // back home: the way back to bed
  await p2.evaluate(() => window.SSQ.beat("ch1-evening").jump("tobed"));
  x = await settle();
  g.check("5. on the way back to bed (\"tobed\") Mops still sleeps and the beard can be tugged", x.step === "tobed" && !!x.kick, x);
  await kickNow("on the way back to bed");
  const fin = await st2();
  g.check("5. all through the sneak-out it was found once and paid once", fin.eggs === 1 && fin.stars === stars0 + 25, { eggs: fin.eggs, stars: fin.stars, stars0 });
  g.check("5. no page errors", o2.errors.length === 0, o2.errors.slice(0, 3));
}
await g.finish("egg-kick");
