/**
 * Easter egg 2, the potato the bartender brings out (src/modules/egg-potato.js). Brian approved the idea and the lines word
 * for word on 2026-11-28 (t200u, t201u).
 *   0. Before the snack bar's food is all gone there is no potato, and a tap on the bar or where the potato goes plays
 *      nothing new (Brian t188u, t200u).
 *   1. Once it is gone, at the next free moment (party free play, P6; not during the conga, a walk or a story step) it
 *      starts by itself (Brian 2026-11-30: "we did take every snack from bar but didn't get potato line"), and plays, in
 *      order and nothing else: the octopus guest "Got any
 *      snacks?", the bartender "Somehow it's all gone. This is all we've got left." (each waits for NEXT); then the
 *      bartender walks off up her aisle and comes back carrying the potato (t201u: it does not just appear), and it is on
 *      the counter top. A second tap on the bar plays nothing.
 *   2. As soon as she has put it on the bar the zoom on the potato plays by itself (Brian 2026-11-29). In it he thinks
 *      "Hello, me!" exactly, in the game's thought cloud over him (thought-bubble.js), never a speech bubble and with no
 *      name tag. It waits for NEXT. Then Squatch takes the potato (bar, then his paw, then tucked away: the "rescued potato"
 *      secret), and she walks home. Only stealing every snack gets you there.
 *   3. Neither changes anything else in the game state (the clock, the log and his walks aside; a control run says what
 *      the game changes by itself): the bartender is back in her place, the talker as it was.
 *   4. No yellow outline, hint glow or chip: no gold near the bar or the potato, nothing offered, no outline code.
 *   5. No egg while the alarm is on (P7), before free play (P3), or with the snack close-up open.
 *   6. If the steps are cleared while it plays, it ends itself and puts the bartender back.
 *   node tests/egg-potato.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { snapshot, changed, playOut } from "./data/egg-test.mjs";
import { EGG_LINES } from "../src/modules/egg-lines.js";
import { SNACK_COUNT } from "../src/modules/party-snacks-stack.js";
import { POTATO, FETCH, SLIDE } from "../src/modules/egg-potato.js";
import { POTATO_SRC, POTATO_SHA256 } from "../src/modules/egg-potato-art.js";
import { createHash } from "node:crypto";
import { CAST, SNACK_SPOT } from "../src/modules/party-hall.js";

const EGG_LINES_TEXT = EGG_LINES.potato[0].text;

const g = await startGame({ port: 9832, name: "egg-potato" });
// the snack bar's food all gone (every snack taken): the egg is only live after that (Brian t188u)
const clearBar = (page) =>
  page.evaluate((count) => {
    const s = window.__ss.op.ch1PartyNow.snacks;
    s.slots = new Array(count).fill(-1);
    s.bag = count;
    s.all = true;
  }, SNACK_COUNT);
const NEAR = 80; // game pixels: he stands right beside the potato when he thinks
const BAR = { x: 834, y: 450 }; // a tap on the counter
const setup = (beat) => async () => {
  const o = await g.open("?ch=1&beat=" + beat, { width: 960, height: 640 });
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await new Promise((r) => setTimeout(r, 600));
  return o;
};
const read = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op,
      p = window.SSQ.beat("ch1-party").now();
    return { ctrl: !!n.ctrl, cur: n.cur ? n.cur.k : null, q: n.q.length, chip: window.__ss.chipNow(), walkTo: !!n.walkTo, playing: window.SSQ.eggPlaying(), scene: p.scene, phase: p.phase, sq: [n.sq.x, n.sq.y], sqPose: n.sqPose, drawn: window.SSQ.eggDrawn("potato") };
  });

const { page, errors } = await setup("party:P6")();
const r0 = await read(page);
g.check("the party's free play (P6) is up: control, nothing up, no chip", r0.scene === "P6" && r0.phase === "free" && r0.ctrl && !r0.cur && r0.chip === "", r0);
g.check("the egg module is registered (not a beat)", await page.evaluate(() => window.SSQ.eggIds().includes("potato") && !window.SSQ.beatIds().includes("potato")));
// gold (the goal outline's yellow) in the bar's corner, where the potato goes
const gold = (pg) =>
  pg.evaluate(() => {
    const ss = window.__ss;
    ss.drawFrame();
    const cv = document.querySelector("canvas"),
      k = cv.width / 960,
      c = cv.getContext("2d"),
      d = c.getImageData(Math.round(806 * k), Math.round(530 * k), Math.round(80 * k), Math.round(60 * k)).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) d[i] > 240 && d[i + 1] > 190 && d[i + 1] < 225 && d[i + 2] < 90 && n++;
    return { gold: n, offered: (ss.spotsNow() || []).map((s) => s.id) };
  });
const src = readFileSync(join(root, "src", "modules", "egg-potato.js"), "utf8");
const art = readFileSync(join(root, "src", "modules", "egg-potato-art.js"), "utf8");
const drawPotatoSrc = art.slice(art.indexOf("export function drawPotato"), art.indexOf("let zoomThought"));
const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
g.check("4. the module draws no outline, glow or chip", !/drawGoalOutline|highlightBox|shadowBlur|OUTLINE|markGoal|chipNow|ch1Chip/.test(code));
g.check("it draws no Squatch, Mops or bartender of its own (the hard rule; she is the party's own drawing)", !/drawSquatch|drawMops|drawPerson|drawBartender|squatch-art|mops-face|mops-beard|mopsTurned|drawL2Ball/.test(code));
g.check("the lines are the approved ones", EGG_LINES.potato[0].text === "Hello, me!" && EGG_LINES.potatoBar[0].text === "Got any snacks?" && EGG_LINES.potatoBar[1].text === "Somehow it's all gone. This is all we've got left.");
{
  const png = readFileSync(join(root, POTATO_SRC));
  g.check(
    "the potato is Brian's picture, not a drawn shape: same file on the bar and in the zoom, sha256 matches",
    createHash("sha256").update(png).digest("hex") === POTATO_SHA256 && drawPotatoSrc.includes("drawImage") && !/potatoPath|POTATO_OVAL|sprout|createLinearGradient/.test(drawPotatoSrc),
  );
}
const park = (pg) =>
  pg.evaluate(() => {
    const n = window.__ss.op;
    n.walkTo = null;
    n.sq.moving = false;
    n.sq.x = 477;
    n.sq.y = 590;
  });
// a tap elsewhere
await page.evaluate(() => window.__ss.tapAt(600, 600));
const floor = await read(page);
g.check("5. a tap on the floor walks, no egg", !floor.playing && floor.walkTo, floor);
await park(page);
// 0. before the food is gone: no potato, and the bar and the potato's place play nothing
{
  const d0 = await page.evaluate(() => (window.__ss.drawFrame(), window.SSQ.eggDrawn("potato")));
  for (const at of [BAR, POTATO]) {
    await page.evaluate((p) => window.__ss.tapAt(p.x, p.y), at);
    const r = await read(page);
    g.check(`0. before the bar's food is gone, a tap at ${at.x},${at.y} plays nothing`, !r.playing && !(await page.evaluate(() => window.SSQ.eggThought("potato"))), r);
    await park(page);
  }
  const d1 = await page.evaluate(() => (window.__ss.drawFrame(), window.SSQ.eggDrawn("potato")));
  g.check("0. no potato is drawn before the food is gone", d1 === d0 && !(await page.evaluate(() => window.SSQ.eggState("potato", "out"))), { d0, d1 });
}
// a toppled pile is not stealing every snack: no potato (Brian 2026-11-29)
await page.evaluate((count) => {
  const sn = window.__ss.op.ch1PartyNow.snacks;
  sn.slots = new Array(count).fill(-1);
  sn.bag = count;
  sn.toppled = true;
  sn.all = false;
}, SNACK_COUNT);
await page.evaluate((p) => window.__ss.tapAt(p.x, p.y), BAR);
g.check("0. the snacks gone only because the pile fell: a tap on the bar plays nothing (you must steal every snack)", !(await read(page)).playing);
await park(page);
for (let i = 0; i < 10; i++) await page.evaluate(() => window.__ss.tick(0.05));
g.check("0. the snacks gone only because the pile fell: it does not start by itself either", !(await read(page)).playing);
await page.evaluate(() => { window.__ss.op.ch1PartyNow.snacks.toppled = false; });
// Brian 2026-11-30: "we did take every snack from bar but didn't get potato line". It starts ON ITS OWN once the bar is empty,
// at the next free moment, never over another scene: not while something else is up (a bubble), not during the conga, not
// while he walks; then, the moment it is free, by itself (no tap).
{
  // a story step up (any scene holds the story queue): it waits
  await page.evaluate(() => { let t = 0; window.__ss.op.q.push({ k: "until", f: (dt) => (t += dt || 0) >= 0.6 }); });
  await clearBar(page);
  await page.evaluate(() => window.__ss.tick(0.05));
  const busy = await read(page);
  g.check("1. the bar empty while a story step is up: it waits", !busy.playing, busy);
  for (let i = 0; i < 20 && (await read(page)).cur; i++) await page.evaluate(() => window.__ss.tick(0.05));
  await park(page);
  // walking: it waits
  await page.evaluate(() => (window.__ss.op.walkTo = { x: 300, y: 600, room: "hall" }));
  await page.evaluate(() => window.__ss.tick(0.05));
  const walking = await read(page);
  g.check("1. the bar empty while he walks: it waits", !walking.playing, walking);
  await park(page);
}
const btBefore = await page.evaluate(() => {
  const p = window.__ss.op.ch1PartyNow;
  return { has: "bartenderAt" in p, at: p.bartenderAt || null, talker: p.talker || null };
});
const before1 = await snapshot(page);
// the control run: what the game changes by itself while the egg plays
const control = async (ticks) => {
  const ctl = await setup("party:P6")();
  await park(ctl.page);
  // (the bar left full: with it empty the potato now starts by itself in the control run too)
  const c0 = await snapshot(ctl.page);
  for (let i = 0; i < ticks + 3; i++) await ctl.page.evaluate(() => window.__ss.tick(0.05));
  const drift = changed(c0, await snapshot(ctl.page));
  await ctl.page.close();
  return drift;
};
// (his walk is the egg's one change: where he stands, his facing, the walk's animation, and the party noting he walked
// away from his door, as any walk does: party-home-early.js leftDoor)
const WALK = ["stars", "T", "log", "bt", "maxB", "tapT", "sq.x", "sq.y", "sq.f", "sq.walk", "sq.moving", "sq.bob", "sq.step", "ch1PartyNow.leftDoor", "ch1Eggs"];
// 1. the bar tap: the exchange, then she brings it out
const sampleZoom = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op;
    window.__ss.drawFrame();
    const c = n.cur && n.cur.k === "cutaway" ? n.cur : null;
    const last = window.SSQ.cutaway.last();
    let dish = null;
    if (c && c.id === "eggpotato") {
      const cv = document.querySelector("canvas"),
        k = cv.width / 960,
        d = cv.getContext("2d").getImageData(Math.round(530 * k), Math.round(180 * k), Math.round(300 * k), Math.round(250 * k)).data;
      dish = { dark: 0, gold: 0, line: 0 };
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g2 = d[i + 1], b = d[i + 2];
        if (r < 45 && g2 < 50 && b < 60) dish.dark++;
        else if (r > 220 && g2 > 170 && g2 < 220 && b > 50 && b < 120) dish.gold++;
        else if (r > 40 && r < 85 && g2 > 20 && g2 < 60 && b < 40) dish.line++;
      }
    }
    return { playing: window.SSQ.eggPlaying(), cut: c ? c.id + ":" + c.panel : "", bub: n.cur && n.cur.k === "bub", thought: window.SSQ.eggThought("potato"), dish, last: last && last.id === "eggpotato" ? { zoom: !!last.zoom, line: last.line, squatch: !!last.squatch, thought: last.thought } : null, sq: [n.sq.x, n.sq.y] };
  });
await page.evaluate(() => window.__ss.tick(0.05));
const s1 = await read(page);
g.check("1. the first free moment with the bar empty, it starts by itself (no tap): control off, playing", s1.playing && !s1.ctrl, s1);
const snacks0 = await page.evaluate(() => JSON.stringify(window.SSQ.beat("ch1-party").snackRecord()));
let grabShot = false;
let slideShot = false;
const trip = [];
const zoom = [];
const play1 = await playOut(page, {
  onTick: async () => {
    if (process.env.SSQ_SHOTS && !grabShot && (await page.evaluate(() => window.SSQ.eggState("potato", "held")))) {
      await page.evaluate(() => window.__ss.tick(0.3));
      await page.screenshot({ path: join(process.env.SSQ_SHOTS, "potato-grab.png"), type: "png", clip: { x: 560, y: 380, width: 400, height: 260 } });
      grabShot = true;
    }
    if (process.env.SSQ_SHOTS && !slideShot && (await page.evaluate(() => { const a = window.SSQ.eggState("potato", "slideAt"); return !!a && a.x < 870; }))) {
      await page.evaluate(() => window.__ss.drawFrame());
      await page.screenshot({ path: join(process.env.SSQ_SHOTS, "potato-slide.png"), type: "png", clip: { x: 700, y: 380, width: 260, height: 260 } });
      slideShot = true;
    }
    const z = await sampleZoom(page);
    if (z.cut) {
      zoom.length === 0 && process.env.SSQ_SHOTS && (await page.screenshot({ path: join(process.env.SSQ_SHOTS, "potato-auto.png"), type: "png" }));
      zoom.push(z);
      await page.evaluate(() => ((window.__ss.op.bt = 1), window.__ss.opTap()));
    }
    trip.push(
      await page.evaluate(() => {
        const p = window.__ss.op.ch1PartyNow;
        window.__ss.drawFrame();
        return { at: p.bartenderAt ? { x: p.bartenderAt.x, y: p.bartenderAt.y } : null, slide: window.SSQ.eggState("potato", "sliding"), slideAt: window.SSQ.eggState("potato", "slideAt"), swish: window.SSQ.boardAsked().filter((n) => n === "swish").length, carry: window.SSQ.eggState("potato", "carrying"), out: window.SSQ.eggState("potato", "out"), held: window.SSQ.eggState("potato", "held"), taken: window.SSQ.eggState("potato", "taken"), drawn: window.SSQ.eggDrawn("potato") };
      }),
    );
  },
});
for (let i = 0; i < 3; i++) await page.evaluate(() => window.__ss.tick(0.05));
const end1 = await read(page);
const after1 = await snapshot(page);
g.check("1. it ended, control back", play1.done && !end1.playing && end1.ctrl && !end1.cur && end1.q === 0, { play1: play1.done, end1 });
g.check(
  "1. the octopus guest, then the bartender, word for word, each a bubble waiting for NEXT, and nothing else",
  play1.bubbles.length === 2 && play1.bubbles[0].who === "tourist" && play1.bubbles[0].text === "Got any snacks?" && play1.bubbles[1].who === "bartender" && play1.bubbles[1].text === "Somehow it's all gone. This is all we've got left.",
  play1.bubbles,
);
{
  const carried = trip.filter((t) => t.carry),
    firstCarry = trip.findIndex((t) => t.carry),
    firstOut = trip.findIndex((t) => t.out),
    top = Math.min(...trip.filter((t) => t.at).map((t) => t.at.y));
  g.check("1. she walks off up her aisle (her own walk) before she has it", top <= FETCH.back.y + 1 && firstCarry > 0 && trip.slice(0, firstCarry).every((t) => !t.carry && !t.out), { top, firstCarry });
  g.check("1. she comes back carrying it (drawn at her hand while she walks), and only then is it on the counter", carried.length > 5 && carried.some((t, i) => i > 0 && t.at && carried[i - 1].at && t.at.y > carried[i - 1].at.y) && carried.every((t) => !t.out) && firstOut > firstCarry && carried[carried.length - 1].drawn > carried[0].drawn, { n: carried.length, firstOut });
  // Brian 2026-12-08, "Slide it across": it leaves her hand and slides along the counter to its spot, no cut, no new pose
  const slid = trip.filter((t) => t.slide),
    firstSlide = trip.findIndex((t) => t.slide),
    lastCarry = trip.map((t) => t.carry).lastIndexOf(true),
    path = slid.map((t) => t.slideAt).filter(Boolean),
    endsAt = path[path.length - 1];
  g.check("1. the slide lasts about 0.6 to 0.8 seconds (SLIDE.seconds)", SLIDE.seconds >= 0.6 && SLIDE.seconds <= 0.8 && slid.length * 0.05 >= 0.55 && slid.length * 0.05 <= 0.85, { seconds: SLIDE.seconds, frames: slid.length });
  g.check("1. it slides between her carrying it and it lying on the counter: never carried or out while it slides", firstSlide > lastCarry && lastCarry >= 0 && firstOut > firstSlide && trip.slice(firstSlide, firstOut).every((t) => t.slide && !t.carry && !t.out), { lastCarry, firstSlide, firstOut });
  g.check("1. the potato is drawn every frame of the slide (it never vanishes)", slid.every((t, i) => i === 0 || t.drawn > slid[i - 1].drawn), slid.map((t) => t.drawn));
  g.check(
    "1. it moves from her side along the counter's top to its spot: down to the counter at her hand, then leftward, never back, ending on the spot",
    path.length >= 8 && path.every((a, i) => i === 0 || (a.x <= path[i - 1].x + 0.01 && a.y >= path[i - 1].y - 0.01)) && path[0].x - POTATO.x >= 15 && path.some((a) => Math.abs(a.y - POTATO.y) < 0.5 && a.x > POTATO.x + 10) && Math.hypot(endsAt.x - POTATO.x, endsAt.y - POTATO.y) < 4,
    { from: path[0], to: endsAt, n: path.length },
  );
  g.check('1. the slide plays the board\'s short "swish" once, as it starts', firstSlide > 0 && trip[firstSlide].swish === trip[firstSlide - 1].swish + 1 && trip[trip.length - 1].swish === trip[firstSlide].swish, trip.map((t) => t.swish).filter((v, i, a) => i === 0 || v !== a[i - 1]));
  const firstHeld = trip.findIndex((t) => t.held),
    lastHeld = trip.map((t) => t.held).lastIndexOf(true),
    firstTaken = trip.findIndex((t) => t.taken);
  g.check("1. the potato stays on the bar once she has set it there, through the close-up, and leaves it only after the close-up (Brian 2026-11-29)", firstOut >= 0 && firstHeld > firstOut && trip.slice(firstOut, firstHeld).every((t) => t.out && !t.held && !t.taken) && zoom.length >= 1, { firstOut, firstHeld, zoom: zoom.length });
  g.check("1. then it is in his paw (drawn while held, off the bar), then tucked away: taken, never drawn again", firstHeld > 0 && trip.slice(firstHeld, lastHeld + 1).every((t) => t.held && !t.out) && firstTaken > lastHeld && trip.slice(firstTaken).every((t) => t.taken && !t.out && !t.held && t.drawn === trip[firstTaken].drawn) && !(await page.evaluate(() => window.SSQ.eggState("potato", "out"))) && (await page.evaluate(() => window.SSQ.eggState("potato", "taken"))), { firstHeld, lastHeld, firstTaken });
}
g.check("1. the potato is on the counter end's top (inside the counter's box, not at its edge)", POTATO.x - 12 >= 806 + 20 && POTATO.y >= 548 + 8 && POTATO.y <= 606 - 20, POTATO);
const btAfter = await page.evaluate(() => {
  const p = window.__ss.op.ch1PartyNow;
  return { has: "bartenderAt" in p, at: p.bartenderAt || null, talker: p.talker || null };
});
g.check("3. the bartender is back in her place and the talker as it was", JSON.stringify(btAfter) === JSON.stringify(btBefore), { btBefore, btAfter, home: CAST.bartender });
{
  const drift = await control(play1.ticks);
  const diff = changed(before1, after1).filter((k) => !WALK.includes(k) && !drift.includes(k));
  g.check("3. the exchange changed nothing else in the game state", diff.length === 0, { diff, drift });
}
{
  const r = await page.evaluate((box) => {
    const ss = window.__ss;
    ss.drawFrame();
    const cv = document.querySelector("canvas"),
      k = cv.width / 960,
      x0 = 806,
      y0 = 530,
      w = 80,
      h = 60,
      d = cv.getContext("2d").getImageData(Math.round(x0 * k), Math.round(y0 * k), Math.round(w * k), Math.round(h * k)).data,
      cols = Math.round(w * k);
    let outside = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (!(d[i] > 240 && d[i + 1] > 190 && d[i + 1] < 225 && d[i + 2] < 90)) continue;
      const px = (i / 4) % cols,
        py = Math.floor(i / 4 / cols),
        gx = x0 + px / k,
        gy = y0 + py / k,
        onPotato = gx >= box.x0 - 10 && gx <= box.x1 + 10 && gy >= box.y0 - 10 && gy <= box.y1 + 10;
      if (!onPotato) outside++;
    }
    return { outside, offered: (ss.spotsNow() || []).map((s) => s.id) };
  }, POTATO.box);
  g.check("4. no yellow goal outline: gold outside the potato's own body is none, and the potato is not an offered action", r.outside === 0 && !r.offered.includes("potato"), r);
}
// a second bar tap plays nothing new
await park(page);
await page.evaluate((p) => window.__ss.tapAt(p.x, p.y), BAR);
{
  const r = await read(page);
  g.check("1. a second tap on the bar plays nothing", !r.playing, r);
}
await park(page);
// 2. the potato's close-up played by itself, as soon as she put it on the bar (Brian 2026-11-29): nothing was tapped
const shot = zoom[0];
g.check("2. the zoom is on the potato, and Squatch (the game's drawing) is in it", !!shot && shot.cut === "eggpotato:0" && shot.last && shot.last.zoom && shot.last.squatch && !shot.bub, shot);
g.check("2. the zoomed potato is golden with a dark brown outline and no black dish", !!shot && shot.dish && shot.dish.dark < 40 && shot.dish.gold > 200 && shot.dish.line > 80, shot && shot.dish);
g.check("2. Squatch thinks \"Hello, me!\", word for word, and only that", !!shot && shot.last && shot.last.line === "Hello, me!" && shot.thought && shot.thought.text === "Hello, me!", shot && shot.thought);
{
  const th = shot && shot.thought;
  g.check("2. it is the game's thought cloud (smooth oval, three-circle trail), not a speech bubble", !!th && th.kind === "thought-cloud" && !!th.oval && th.trail.length === 3, th);
  g.check("2. the thought has no name tag, and the trail goes to Squatch", !!th && th.tag === false && th.head && Math.hypot(th.head.x - 250, th.head.y - 280) < 220, th && th.head);
}
g.check("2. the close-up came by itself, once, after the exchange and before she walked home, and he stood at the bar", zoom.length >= 1 && new Set(zoom.map((z) => z.cut)).size === 1 && !!shot && Math.hypot(shot.sq[0] - SNACK_SPOT.x, shot.sq[1] - SNACK_SPOT.y) <= NEAR, shot && shot.sq);
g.check("the snack count and the party go on unchanged: the potato changes no snack", (await page.evaluate(() => JSON.stringify(window.SSQ.beat("ch1-party").snackRecord()))) === snacks0, snacks0);
g.check("2. a tap where the potato was does nothing now", await (async () => { await page.evaluate((p) => window.__ss.tapAt(p.x, p.y), POTATO); return !(await read(page)).playing; })());
g.check("2. control is back, nothing up", end1.ctrl && !end1.cur && end1.q === 0 && end1.sqPose === "stand", end1);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await page.close();
// a new party (the chapter's reset, a restart) has no potato
{
  const o = await setup("party:P6")();
  await clearBar(o.page);
  const r = await o.page.evaluate(() => (window.__ss.drawFrame(), { out: window.SSQ.eggState("potato", "out"), held: window.SSQ.eggState("potato", "held"), taken: window.SSQ.eggState("potato", "taken"), drawn: window.SSQ.eggDrawn("potato") }));
  g.check("0. a new party has no potato out", r.out === false, r);
  await o.page.close();
}

// 5. not while the alarm is on (P7), and not before free play (P3)
for (const [beat, why] of [["party:P7", "the alarm is on"], ["party:P3", "free play has not begun"]]) {
  const o = await setup(beat)();
  const d0 = await o.page.evaluate(() => window.SSQ.eggDrawn("potato"));
  beat === "party:P7" && (await clearBar(o.page));
  await o.page.evaluate((p) => {
    window.__ss.op.ctrl = true;
    window.__ss.tapAt(p.x, p.y);
  }, BAR);
  const r = await o.page.evaluate(() => ({ playing: window.SSQ.eggPlaying(), drawn: window.SSQ.eggDrawn("potato") }));
  g.check(`5. no egg while ${why}`, !r.playing && r.drawn === d0, { d0, r });
  await o.page.close();
}
// 5. not with the snack close-up open
{
  const o = await setup("party:P6")();
  await o.page.evaluate(() => {
    const s = (window.__ss.spotsNow() || []).find((q) => q.id === "talk-snacks");
    s && s.f();
    for (let i = 0; i < 40; i++) window.__ss.tick(0.05);
  });
  const open = await o.page.evaluate(() => !!window.SSQ.beat("ch1-party").now().snack);
  await o.page.evaluate((p) => window.__ss.tapAt(p.x, p.y), BAR);
  const r = await o.page.evaluate(() => window.SSQ.eggPlaying());
  g.check("5. no egg with the snack close-up open", open && !r, { open, r });
  await o.page.close();
}
// 6. the steps cleared mid-egg
{
  const o = await setup("party:P6")();
  await clearBar(o.page);
  const bt0 = await o.page.evaluate(() => JSON.stringify(window.__ss.op.ch1PartyNow.bartenderAt || null));
  await o.page.evaluate((p) => {
    window.__ss.tapAt(p.x, p.y);
    // through both lines and into her walk
    for (let i = 0; i < 400 && !window.SSQ.eggState("potato", "carrying"); i++) {
      const n = window.__ss.op;
      n.cur && n.cur.k === "bub" && ((n.bt = 1), window.__ss.opTap());
      window.__ss.tick(0.05);
    }
    const n = window.__ss.op;
    n.q = [];
    n.cur = null;
    n.ctrl = true;
    window.__ss.drawFrame();
  }, BAR);
  const b = await read(o.page);
  const bt1 = await o.page.evaluate(() => JSON.stringify(window.__ss.op.ch1PartyNow.bartenderAt || null));
  g.check("6. the steps cleared mid-trip: the egg ended itself and the bartender is back in her place", !b.playing && b.ctrl && bt1 === bt0 && !(await o.page.evaluate(() => window.SSQ.eggState("potato", "carrying"))), { b, bt0, bt1 });
  await o.page.close();
}
await g.finish("egg-potato");
