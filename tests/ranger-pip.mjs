/**
 * Secret 9, Ranger Pip (src/modules/egg-pip.js, egg-pip-art.js; Brian 2026-12-08: "cutaway like others once triggered", "It shoudl be
 * a space ranger", "Toy box in Squatch's room"). At Day 2's evening at home (beat 40, free play):
 *   1. The toy box is drawn in the home room, in no yellow, and it is not an offered action (no button, chip or yellow line).
 *   2. One tap on it does nothing but a small rattle of the lid; two taps more than 0.4 s apart are not a double tap.
 *   3. A double tap opens the cutaway: one picture, control off.
 *   4. Pip is drawn: Brian's picture (its file, unchanged since it was prepared), rising out of the box and then up.
 *   5. Squatch's line plays, word for word (in the two bubbles the line-split rule gives it), over the same picture, and each bubble
 *      waits for NEXT (nothing moves on by itself).
 *   6. The secret counts once: found once, 2 stars once; a second double tap plays it again and pays nothing.
 *   7. No yellow anywhere in the cutaway outside Pip's own picture. His gold star, wheel, patch rims and hat badge stay: an exception to
 *      the yellow rule for Brian's own Pip art (Brian 2026-12-08 on PR #210: "Keep it, it's his art"; docs/DECISIONS.md);
 *      the sparkle at the top right of Brian's pip-b.png is gone from the file.
 *   8. Afterwards the room is back: control on, Squatch where he was. A tap on the floor still walks, and a double tap on the box
 *      while a bubble is up, or at night, does nothing.
 * With SSQ_SHOTS set, stills at 390 x 844 (deviceScaleFactor 2): the toy box, the cutaway, and after.
 *   SSQ_PORT_OFFSET=980 node tests/ranger-pip.mjs
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";
import { snapshot, changed, doubleTap } from "./data/egg-test.mjs";
import { TOY_BOX, PIP_AT, PIP_SRC, PIP_SHA256, PIP_IMAGE, EGG_PIP_LOOK } from "../src/modules/egg-pip-art.js";
import { EGG_LINES, EGG_ORDER, EGG_TOTAL } from "../src/modules/egg-lines.js";
import { STAR_SPLIT } from "../src/modules/star-split.js";

const LINE = "Hey there stranger, are you in danger? Have no fear, I'm a junior ranger!";
const g = await startGame({ port: 9871, name: "ranger-pip" });
const BOX = { x: Math.round((TOY_BOX.x0 + TOY_BOX.x1) / 2), y: Math.round((TOY_BOX.y0 + TOY_BOX.y1) / 2) };
const shots = process.env.SSQ_SHOTS || "";

const { page, errors } = await g.open("?ch=1", { width: 960, height: 640 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
await sleep(600);
await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op;
  n.q = [];
  n.cur = null;
  ss.ch1JumpBeat(40);
  for (let i = 0; i < 5; i++) ss.tick(0.05);
});
const read = () =>
  page.evaluate(() => {
    const n = window.__ss.op;
    return { ctrl: !!n.ctrl, cur: n.cur ? n.cur.k : null, over: n.cur && n.cur.over ? n.cur.over.id : "", q: n.q.length, playing: window.SSQ.eggPlaying(), room: n.room, sq: [Math.round(n.sq.x), Math.round(n.sq.y)], walkTo: !!n.walkTo, stars: n.stars || 0, found: window.SSQ.eggsFound().ids.filter((x) => x === "pip").length, chip: window.__ss.chipNow() };
  });
// yellow as every Easter egg suite reads it (a strong gold: what the yellow rule forbids)
const yellowIn = (box) =>
  page.evaluate((b) => {
    window.__ss.drawFrame();
    const cv = document.querySelector("canvas"),
      k = cv.width / 960,
      d = cv.getContext("2d").getImageData(Math.round(b.x0 * k), Math.round(b.y0 * k), Math.max(1, Math.round((b.x1 - b.x0) * k)), Math.max(1, Math.round((b.y1 - b.y0) * k))).data;
    let m = 0;
    for (let i = 0; i < d.length; i += 4) d[i] > 200 && d[i + 1] > 150 && d[i + 2] < d[i + 1] - 60 && m++;
    return m;
  }, box);

// ---- the room
const r0 = await read();
g.check("Day 2's evening at home has free play: the home room, Squatch in control, nothing up", r0.room === "closet" && r0.ctrl && !r0.cur && r0.q === 0, r0);
g.check("the secret is registered as an Easter egg, the ninth, paying 2 stars like the others", (await page.evaluate(() => window.SSQ.eggIds().includes("pip"))) && EGG_ORDER.includes("pip") && EGG_TOTAL === 9 && STAR_SPLIT.secrets.each === 2 && STAR_SPLIT.secrets.count === EGG_TOTAL);
const drawn0 = await page.evaluate(() => (window.__ss.drawFrame(), window.SSQ.eggDrawn("pip")));
const offered = await page.evaluate(() => (window.__ss.spotsNow() || []).map((s) => s.id));
g.check("1. the toy box is drawn in the home room every frame", drawn0 > 0, drawn0);
// (Brian 2026-12-08: "let's mvove the box ndeneath the desk": between the desk's legs, game x 415 and 502, under its top, 291, on
// the line the legs stand on, 345, and behind every walker: feet never come further back than 372)
g.check("1. it sits under the desk: between its legs and clear of them, under its top, on the floor line the legs stand on, behind the walk area", TOY_BOX.x0 > 415 && TOY_BOX.x1 < 502 && TOY_BOX.y0 > 291 && TOY_BOX.y1 === 345 && TOY_BOX.y1 < 372 && TOY_BOX.x1 - TOY_BOX.x0 >= 60 && TOY_BOX.y1 - TOY_BOX.y0 >= 30, TOY_BOX);
const roomYellow = await yellowIn({ x0: TOY_BOX.x0 - 8, y0: TOY_BOX.y0 - 8, x1: TOY_BOX.x1 + 8, y1: TOY_BOX.y1 + 8 });
g.check("1. no yellow on or round the toy box, and it is not an offered action (no button, chip or line)", roomYellow === 0 && !offered.some((id) => /pip|toy/i.test(id)) && !/toy|pip/i.test(r0.chip), { roomYellow, offered, chip: r0.chip });
{
  const src = readFileSync(join(root, "src", "modules", "egg-pip.js"), "utf8") + readFileSync(join(root, "src", "modules", "egg-pip-art.js"), "utf8");
  const isYellow = ([r, g2, b]) => r > 200 && g2 > 150 && b < g2 - 60;
  const colors = [...src.matchAll(/"#([0-9a-f]{6})"/gi)].map((m) => [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)));
  for (const m of src.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)) colors.push([+m[1], +m[2], +m[3]]);
  // (every colour they use, #rrggbb or rgb()/rgba(); no hsl() colour to slip past)
  g.check("1. the modules draw no outline, glow or chip, and use no yellow colour", colors.length > 0 && !colors.some(isYellow) && !/\bhsla?\(/.test(src) && !/drawGoalOutline|highlightBox|shadowBlur|markGoal|ch1Chip|bandOutline|plainOutline/.test(src), colors);
}
// a shot of the room before
async function still(name) {
  if (!shots) return;
  const o = await g.open("?ch=1", { width: 390, height: 844 });
  await o.page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await o.page.evaluate(() => window.__ss.lockedReady);
  await sleep(500);
  await o.page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    n.q = [];
    n.cur = null;
    ss.ch1JumpBeat(40);
    for (let i = 0; i < 5; i++) ss.tick(0.05);
  });
  await sleep(300);
  return o;
}

// ---- 8. a tap on the floor walks, nothing else
await page.evaluate(() => window.__ss.tapAt(300, 560));
const floor = await read();
g.check("8. a tap on the floor walks, no secret", !floor.playing && floor.walkTo && floor.ctrl, floor);
await page.evaluate(() => {
  const n = window.__ss.op;
  n.walkTo = null;
  n.sq.moving = false;
  n.sq.x = 470;
  n.sq.y = 470;
});
for (let i = 0; i < 3; i++) await page.evaluate(() => window.__ss.tick(0.05));
const before = await snapshot(page);
const b0 = await read();

// ---- 2. one tap
await page.evaluate((w) => window.__ss.tapAt(w.x, w.y), BOX);
await page.evaluate(() => window.__ss.tick(0.1));
const single = await read();
g.check("2. one tap on the toy box does nothing: no secret, nothing up, control on, nothing found", !single.playing && single.ctrl && !single.cur && single.found === 0 && !single.walkTo, single);
const wob = await page.evaluate(() => window.SSQ.eggWobbleNow("pip"));
g.check("2. one tap gives the lid a small rattle, and it dies away", !!wob && wob.k > 0 && wob.k <= 1, wob);
await page.evaluate(() => window.__ss.tick(1));
await page.evaluate((w) => window.__ss.tapAt(w.x, w.y), BOX);
await page.evaluate(() => window.__ss.tick(1));
g.check("2. two taps more than 0.4 s apart are not a double tap", !(await read()).playing && (await read()).found === 0);
await page.evaluate(() => window.__ss.tick(1));
// a tap just off the box's drawn edge (no finger margin)
await doubleTap(page, TOY_BOX.x1 + 4, BOX.y);
await page.evaluate(() => window.__ss.tick(0.05));
g.check("2. a double tap just off the box's drawn edge finds nothing (no finger margin)", !(await read()).playing && (await read()).found === 0);
await page.evaluate(() => {
  const n = window.__ss.op;
  n.walkTo = null;
  n.sq.moving = false;
  n.sq.x = 470;
  n.sq.y = 470;
});
await page.evaluate(() => window.__ss.tick(1));

// ---- 2b. not on the Day 1 morning (the crate's rule: the morning beat running), and Mops is left as he is at the end
{
  const r = await page.evaluate((b) => {
    const m = window.SSQ.beat("ch1-morning"),
      was = m.active;
    m.active = () => true;
    window.__ss.tapAt(b.x, b.y);
    window.__ss.tick(0.1);
    window.__ss.tapAt(b.x, b.y);
    const out = { playing: window.SSQ.eggPlaying(), found: window.SSQ.eggsFound().ids.includes("pip") };
    m.active = was;
    // (the taps the secret did not take walked him: put him back where he stood)
    const n = window.__ss.op;
    n.walkTo = null;
    n.sq.moving = false;
    n.sq.x = 470;
    n.sq.y = 470;
    window.__ss.tick(1);
    return out;
  }, BOX);
  g.check("2. on the Day 1 morning a double tap on the box finds nothing", !r.playing && !r.found, r);
  const src = readFileSync(join(root, "src", "modules", "egg-pip.js"), "utf8");
  g.check("2. it ends without stopping Mops (startEgg's mopsToo is false: it never moves him, so it leaves his walk alone)", /startEgg\(e, \{\}, null, false\)/.test(src));
}

// ---- 3. the double tap (the story step comes up on the game's next tick, as every queued step does)
const before3 = await snapshot(page);
await doubleTap(page, BOX.x, BOX.y);
await page.evaluate(() => window.__ss.tick(0.02));
const started = await read();
g.check("3. a double tap on the toy box opens the cutaway: playing, control off, the picture up", started.playing && !started.ctrl && started.over === "eggpip", started);

// ---- 4 and 7. Pip in the picture
const frames = [];
for (let i = 0; i < Math.ceil(EGG_PIP_LOOK / 0.05) + 4; i++) {
  const f = await page.evaluate(() => {
    window.__ss.drawFrame();
    const n = window.__ss.op,
      last = window.SSQ.cutaway.last();
    return { over: n.cur && n.cur.over ? n.cur.over.id : n.cur && n.cur.k === "cutaway" ? n.cur.id : "", bub: !!(n.cur && n.cur.k === "bub"), pic: last ? last.pic : "", pip: !!(last && last.pip), box: last && last.pipBox, squatch: !!(last && last.squatch) };
  });
  frames.push(f);
  if (f.bub) break;
  await page.evaluate(() => window.__ss.tick(0.05));
}
const look = frames.filter((f) => !f.bub);
g.check("4. Pip is drawn from the first frame of the picture, with Squatch, as one picture until the line", look.length > 10 && look.every((f) => f.over === "eggpip" && f.pic === "pip" && f.pip && f.squatch), look.slice(0, 2));
g.check("4. he rises out of the box during the wordless look, then is up", look[0].box.y0 > PIP_AT.y0 + 100 && look[look.length - 1].box.y0 === PIP_AT.y0 && look[look.length - 1].box.up === 1, { first: look[0].box, last: look[look.length - 1].box });
{
  const sha = createHash("sha256").update(readFileSync(join(root, PIP_SRC))).digest("hex");
  g.check("4. his picture is Brian's, prepared once (the sha in egg-pip-art.js), and under 200 KB", sha === PIP_SHA256 && readFileSync(join(root, PIP_SRC)).length < 200 * 1024, sha);
}
// the picture's pixels: Pip's vest green and suit are on screen where he stands
const pipInk = await page.evaluate((b) => {
  window.__ss.drawFrame();
  const cv = document.querySelector("canvas"),
    k = cv.width / 960,
    d = cv.getContext("2d").getImageData(Math.round(b.x0 * k), Math.round(b.y0 * k), Math.round((b.x1 - b.x0) * k), Math.round((446 - b.y0) * k)).data;
  let green = 0;
  for (let i = 0; i < d.length; i += 4) d[i + 1] >= d[i] && d[i + 1] > d[i + 2] + 20 && d[i + 1] < 170 && green++;
  return { green, of: d.length / 4 };
}, PIP_AT);
g.check("4. Pip's picture is really on screen: his green vest and hat show where he stands", pipInk.green > pipInk.of * 0.08, pipInk);
// 7. no yellow outside Pip's own picture
const outside = await page.evaluate((p) => {
  window.__ss.drawFrame();
  const cv = document.querySelector("canvas"),
    k = cv.width / 960,
    d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data,
    W = cv.width;
  let out = 0,
    inPip = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (!(d[i] > 200 && d[i + 1] > 150 && d[i + 2] < d[i + 1] - 60)) continue;
    const x = (i / 4) % W,
      y = Math.floor(i / 4 / W);
    x >= p.x0 * k && x <= p.x1 * k && y >= p.y0 * k && y <= p.y1 * k ? inPip++ : out++;
  }
  return { out, inPip };
}, PIP_AT);
g.check("7. no yellow anywhere in the cutaway outside Pip's own picture (his gold is allowed: Brian 2026-12-08, \"Keep it, it's his art\")", outside.out === 0, outside);
console.log(`NOTE Pip's own gold (star, ship's wheel, patch rims, hat badge) in the cutaway: ${outside.inPip} canvas pixels (kept, Brian 2026-12-08: "Keep it, it's his art")`);
{
  // the sparkle in pip-b.png sat at its top right, above his right shoulder and clear of the helmet; the prepared file is clear there
  const sparkle = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const x = c.getContext("2d");
    x.drawImage(img, 0, 0);
    // pip-b.png's sparkle box (805..915, 185..315) in the prepared picture (cropped at 116, 82, scaled 360 / 842)
    const s = 360 / 842,
      bx = Math.floor((805 - 116) * s),
      by = Math.floor((185 - 82) * s),
      bw = Math.min(c.width - bx, Math.ceil(110 * s)),
      bh = Math.ceil(130 * s);
    const d = x.getImageData(bx, by, bw, bh).data;
    let opaque = 0,
      yellow = 0;
    for (let i = 0; i < d.length; i += 4) d[i + 3] > 20 && opaque++, d[i + 3] > 20 && d[i] > 200 && d[i + 1] > 150 && d[i + 2] < d[i + 1] - 60 && yellow++;
    return { opaque, yellow, w: c.width, h: c.height };
  }, PIP_SRC);
  g.check("7. the yellow sparkle from pip-b.png is erased (nothing drawn where it was), the picture is 319 x 360", sparkle.yellow === 0 && sparkle.opaque === 0 && sparkle.w === PIP_IMAGE.w && sparkle.h === PIP_IMAGE.h, sparkle);
}
// a still of the cutaway
if (shots) {
  const o = await still("cutaway");
  await doubleTap(o.page, BOX.x, BOX.y);
  for (let i = 0; i < Math.ceil(EGG_PIP_LOOK / 0.05) + 2; i++) await o.page.evaluate(() => window.__ss.tick(0.05));
  await o.page.evaluate(() => window.__ss.drawFrame());
  await o.page.screenshot({ path: join(shots, "build-cutaway.png") });
  await o.ctx.close();
}

// ---- 5. the line waits for NEXT, then plays word for word
const bubbles = [];
let waited = true;
for (let k = 0; k < 400; k++) {
  const s = await page.evaluate(() => {
    const n = window.__ss.op;
    return { playing: window.SSQ.eggPlaying(), bub: n.cur && n.cur.k === "bub" ? { who: n.cur.b.who, text: n.cur.b.text, style: n.cur.b.style, over: n.cur.over ? n.cur.over.id : "" } : null };
  });
  if (!s.playing) break;
  if (s.bub) {
    // nothing moves on by itself: five seconds later the same bubble is still up
    for (let i = 0; i < 25; i++) await page.evaluate(() => window.__ss.tick(0.2));
    const still5 = await page.evaluate(() => {
      const n = window.__ss.op;
      return n.cur && n.cur.k === "bub" ? n.cur.b.text : "";
    });
    still5 !== s.bub.text && (waited = false);
    bubbles.push(s.bub);
    await page.evaluate(() => {
      window.__ss.op.bt = 1;
      window.__ss.opTap();
    });
  }
  await page.evaluate(() => window.__ss.tick(0.05));
}
g.check("5. Squatch says his line word for word, over the same picture, in the bubbles the line-split rule gives it", bubbles.length === 2 && bubbles.every((b) => b.who === "sq" && b.style === "say" && b.over === "eggpip") && bubbles.map((b) => b.text).join(" ") === LINE && EGG_LINES.pip[0].text === LINE && EGG_LINES.pip[0].status === "approved", bubbles);
g.check("5. each bubble waits for NEXT (still up 5 seconds later)", waited && bubbles.length === 2);
for (let i = 0; i < 3; i++) await page.evaluate(() => window.__ss.tick(0.05));
const end = await read();
const after = await snapshot(page);
g.check("8. it ended and the room is back: control on, nothing up, Squatch where he was", !end.playing && end.ctrl && !end.cur && end.q === 0 && end.sq.join() === b0.sq.join(), end);
// (the clock, the dialogue log, the found record and the stars are the secret's own; nothing else changes)
const moved = changed(before3, after).filter((k) => !/^(T|t|time|clock|el|dt|log|said|seen|ch1Eggs|stars|starLog|lastStar|bt|lastTap|sfx|ring|lastRing|frame|fr|tick)/.test(k) && !/\.(T|t|el)$/.test(k));
console.log("NOTE state fields that differ before and after (for review):", JSON.stringify(moved));

// ---- 6. counted once
g.check("6. the secret is found once and pays 2 stars", end.found === 1 && end.stars - b0.stars === 2, { found: end.found, stars: end.stars - b0.stars });
await page.evaluate(() => window.__ss.tick(1));
await doubleTap(page, BOX.x, BOX.y);
const again = await read();
for (let k = 0; k < 400 && (await read()).playing; k++)
  await page.evaluate(() => {
    const n = window.__ss.op;
    n.cur && n.cur.k === "bub" && ((n.bt = 1), window.__ss.opTap());
    window.__ss.tick(0.05);
  });
const end2 = await read();
g.check("6. a second double tap plays it again, but it is still found once and pays nothing more", again.playing && !end2.playing && end2.found === 1 && end2.stars === end.stars && end2.ctrl, { again, end2 });

// ---- 8. not while a bubble is up, not at night
await page.evaluate(() => window.__ss.tick(1));
await page.evaluate(() => {
  const ss = window.__ss;
  ss.op.q.push({ k: "bub", b: { who: "mops", text: "test", style: "say" } });
  ss.tick(0.05);
});
const bub = await read();
await doubleTap(page, BOX.x, BOX.y);
g.check("8. a double tap while a bubble is up does nothing", bub.cur === "bub" && !(await read()).playing, bub);
if (shots) {
  const o = await still("room");
  // (Squatch in front and to the left of the desk, so the still shows the whole box under it)
  await o.page.evaluate(() => {
    const n = window.__ss.op;
    n.sq.x = 360;
    n.sq.y = 560;
    window.__ss.tick(0.05);
    window.__ss.drawFrame();
  });
  await o.page.screenshot({ path: join(shots, "build-toybox.png") });
  await doubleTap(o.page, BOX.x, BOX.y);
  for (let k = 0; k < 400 && (await o.page.evaluate(() => window.SSQ.eggPlaying())); k++)
    await o.page.evaluate(() => {
      const n = window.__ss.op;
      n.cur && n.cur.k === "bub" && ((n.bt = 1), window.__ss.opTap());
      window.__ss.tick(0.05);
    });
  for (let i = 0; i < 4; i++) await o.page.evaluate(() => window.__ss.tick(0.05));
  await o.page.evaluate(() => window.__ss.drawFrame());
  await o.page.screenshot({ path: join(shots, "build-after.png") });
  await o.ctx.close();
}
{
  // night one at home (as tests/egg-kick.mjs reaches it: Mops asleep on the floor, Squatch up and sneaking out): the box is there,
  // the double tap finds nothing
  const o = await g.open("?ch=1&beat=evening:42", { width: 960, height: 640 });
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await sleep(600);
  await o.page.evaluate(() => {
    for (let i = 0; i < 40; i++) window.__ss.tick(0.05);
    const n = window.__ss.op;
    n.q = [];
    n.cur = null;
    n.ctrl = true;
    n.sqPose = "stand";
    n.sq.x = 470;
    n.sq.y = 480;
    for (let i = 0; i < 10; i++) window.__ss.tick(0.05);
  });
  const r = await o.page.evaluate((b) => {
    const ss = window.__ss,
      n = ss.op;
    ss.drawFrame();
    const at = { room: n.room, night: !!window.SSQ.beat("ch1-evening").kickAt(), ctrl: !!n.ctrl, box: window.SSQ.eggDrawn("pip") > 0 };
    ss.tapAt(b.x, b.y);
    ss.tick(0.1);
    ss.tapAt(b.x, b.y);
    ss.tick(0.05);
    return { ...at, playing: window.SSQ.eggPlaying(), found: window.SSQ.eggsFound().ids.includes("pip") };
  }, BOX);
  g.check("8. at night at home the double tap finds nothing (Mops asleep, Squatch sneaking out)", r.room === "closet" && r.night && r.box && !r.playing && !r.found, r);
  await o.ctx.close();
}
g.check("no page errors", errors.length === 0, errors);
await g.finish("ranger-pip");
