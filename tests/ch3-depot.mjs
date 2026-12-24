/**
 * The robot depot (outline scenes 3 and 4): pieces/ch3-depot.html, opened as ?piece=ch3-depot. Played with real taps.
 *   - three plays to the end: seen early in part one, never seen until the last row's robot, and SKIP,
 *   - through every full play, about every 100 ms: clear air between any two figures (Squatch, each robot, Mops), nobody in a crate,
 *     Squatch touching none unless he hides in it, no tag over a figure, a sign, a button or another tag; at most two cones cross at any point, only a robot that is awake looks, Squatch keeps one size,
 *   - the boxes those checks use are as big as what the game really draws,
 *   - his eyes are inside the crate's dark gap, by the pixels; any part of him in a cone is seen,
 *   - every bubble is above the speaker, on screen, off every face, body and sign, with no goal words up (390x844 and 390x640),
 *   - SHAKE's stall and cooldown; without SHAKE there is no way through; a child who taps at random still gets to the door,
 *   - only the listed words are drawn, and the picture fills the screen at three sizes.
 *   node tests/ch3-depot.mjs
 */
import { startGame, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9193, name: "ch3-depot" });
const PHONE = { width: 390, height: 844 }, SHORT = { width: 390, height: 640 }, SIDE = { width: 844, height: 390 };
const AIR = 16.5; // the least air between two figures' drawn boxes, up and down or side to side: a quarter of a robot's drawn width (measured below)

const ALLOWED = new Set([
  "...Those are for my job.", "...I did that.", "Fur clogs them.", "Loose rug! ROLL IT UP!",
  "Squatch: sneak past the new robots", "HIDE · crate", "SING · song", "SHAKE · fur", "GO · door",
  "JANITOR BOTS", "SHIP TO:", "STORMTOP", "FUR TEST:", "FAILED", "NEXT", "SKIP \u00b7 scene", "Squatch", "Mops", "!", "♪",
]);

const spy = (page) =>
  page.evaluateOnNewDocument(() => {
    if (!/\/pieces\/ch3-depot\.html/.test(location.pathname)) return;
    const seen = (window.top.__depotText = []);
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      if (!seen.includes(String(t))) seen.push(String(t));
      return orig.call(this, t, ...r);
    };
    document.addEventListener("DOMContentLoaded", () => { // what the piece hands back to the game
      const start = window.startPiece;
      window.startPiece = (canvas, o) => start(canvas, { ...o, onEnd: (res) => { window.top.__depotResult = res; o.onEnd(res); } });
    });
  });
const tp = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const a = f && f.contentWindow && f.contentWindow.__tp; return (${expr});`));

/* Runs inside the page after every tick: looks at what was just worked out and drawn, about every 100 ms of play, and at every new line. */
function watch() {
  const a = document.getElementById("ssq-piece").contentWindow.__tp;
  const R = (window.__watch = { samples: 0, gaps: {}, crates: {}, tags: [], tagLooks: 0, maxCones: 0, asleepLooking: [], bubbles: [], sizes: [], steps: [] });
  let since = 1, line = null;
  const hit = (p, q, m) => p.x < q.x + q.w - m && q.x < p.x + p.w - m && p.y < q.y + q.h - m && q.y < p.y + p.h - m;
  const inCone = (c, x, y) => { const dx = x - c.ox, dy = y - c.oy; let d = Math.abs(Math.atan2(dy, dx) - c.a) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; return Math.hypot(dx, dy) <= c.len && d <= c.half; };
  a.onTick = (dt) => {
    const S = a.S, U = a.U, l = S.lines[0] || null;
    if (l !== line) {
      line = l;
      if (l) {
        const b = U.bubbleRect, bad = [], h = a.headOf(l.who), head = { x: h.x0, y: h.y0, w: h.x1 - h.x0, h: h.y1 - h.y0 };
        const all = U.bubbleTag ? { x: b.x, y: b.y - 24, w: b.w, h: b.h + 24 } : b;
        if (all.x < 0 || all.y < 0 || all.x + all.w > U.W || all.y + all.h > U.H) bad.push("off screen");
        if (b.y + b.h > head.y) bad.push("not above " + l.who);
        for (const q of a.mustShow()) if (hit(all, q, 0)) bad.push("covers " + q.name);
        for (const k of U.buttons) if (hit(all, k, 0)) bad.push("covers " + k.id);
        if (a.core.chip()) bad.push("goal words up");
        R.bubbles.push({ text: l.text, bad });
      }
    }
    if (R.steps[R.steps.length - 1] !== S.step) R.steps.push(S.step); // (every tick: the last step is short)
    since += dt;
    if (since < 0.1) return;
    since = 0; R.samples++;
    const bs = a.boxes();
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const p = bs[i], q = bs[j], still = (n) => /^(crate|rack)/.test(n.name), pair = p.name + "+" + q.name;
      if (still(p) && still(q)) continue;
      const gap = Math.max(p.x0 - q.x1, q.x0 - p.x1, p.y0 - q.y1, q.y0 - p.y1), into = still(p) || still(q) ? R.crates : R.gaps;
      if (!(pair in into) || gap < into[pair]) into[pair] = gap;
    }
    const tags = Object.entries(U.labels).filter(([, r]) => r), chip = a.core.chip();
    for (const [k, r] of tags) {
      R.tagLooks++;
      const under = a.mustShow().concat(U.buttons.map((b) => ({ ...b, name: b.id })), tags.filter(([o]) => o !== k).map(([o, q]) => ({ ...q, name: "tag " + o })), chip ? { ...a.chipRect(), name: "goal words" } : []);
      for (const q of under) if (hit(r, q, 0)) R.tags.push(k + " over " + q.name);
      if (r.x < 0 || r.y < 0 || r.x + r.w > U.W || r.y + r.h > U.H) R.tags.push(k + " off screen");
    }
    const looking = S.rob.filter((r) => a.core.scanning(r)), cones = looking.map((r) => a.core.cone(r));
    for (const r of looking) if (["off", "stall", "wake", "listen"].includes(r.state)) R.asleepLooking.push(r.id + " " + r.state);
    for (const r of S.rob) if (r.state !== "wake" && !(S.turn && S.turn.r === r && S.turn.stage === "grab") && (a.eyeOf(r, S.t) === "on") !== looking.includes(r)) R.asleepLooking.push(r.id + " " + r.state + " eye");
    for (let x = 5; x < 390; x += 10) for (let y = 225; y < 844; y += 10) { const n = cones.filter((c) => inCone(c, x, y)).length; if (n > R.maxCones) R.maxCones = n; }
    if (!R.sizes.includes(a.BODY.sq.h * U.k)) R.sizes.push(a.BODY.sq.h * U.k);
  };
}
async function open(vp) {
  const r = await g.open("?piece=ch3-depot", vp, async (p) => { await p.setViewport({ ...vp, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await spy(p); });
  for (let i = 0; i < 300; i++) { if (await tp(r.page, "!!(a && a.U.frame > 2)")) break; await sleep(100); }
  await tp(r.page, "a.hold = true"); // the test moves the clock; the taps are real
  await r.page.evaluate(watch);
  await tp(r.page, "a.tick(0.001)");
  return r;
}
const run = (page, sec, until = "false") => tp(page, `(() => { let s = 0; while (s < ${sec} && !(${until})) { a.tick(1 / 30); s += 1 / 30; } return s < ${sec}; })()`);
async function tap(page, id) { // a finger on the middle of a button or a label, where it is drawn now
  const r = await tp(page, `a.rects()[${JSON.stringify(id)}]`);
  if (!r) return false;
  await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2);
  await run(page, 0.05);
  return true;
}
async function tapFloor(page, x, y) { const p = await tp(page, `a.toScreen(${x}, ${y})`); await page.touchscreen.tap(p.x, p.y); await run(page, 0.05); }
const step = (page) => tp(page, "a.S.step");
const line = (page) => tp(page, "a.S.lines[0] && a.S.lines[0].text");
const LINE = "a.S.lines.length > 0";

async function toCrate(page, i) { await tap(page, "hide"); await run(page, 12, `a.S.sq.inCrate === ${i} || a.S.turned`); return tp(page, `a.S.sq.inCrate === ${i}`); }
async function intro(page) { await tap(page, "next"); await tap(page, "next"); await run(page, 8, "a.S.mo.arrived"); await run(page, 1); }
/* From the robot's line to part two. */
async function turn(page) {
  const said = [];
  await run(page, 6, LINE); said.push(await line(page)); await tap(page, "next");
  await run(page, 12, LINE); said.push(await line(page)); await tap(page, "next");
  return said;
}
async function toDoor(page) { // tap the door, and SHAKE whenever it is ready and a robot is in reach
  for (let i = 0; i < 120 && (await step(page)) === "shake"; i++) {
    if (await tp(page, "a.core.shakeReady() && !!a.core.inReach()")) await tap(page, "shake");
    if (!(await tp(page, "a.S.sq.walk"))) await tap(page, "go");
    await run(page, 0.4);
  }
}
async function result(page) { await tp(page, "a && (a.hold = false)"); for (let i = 0; i < 60; i++) { const r = await page.evaluate(() => window.__depotResult); if (r) return r; await sleep(100); } return null; }
async function clean(page, name) {
  const w = await page.evaluate(() => window.__watch), least = Math.min(...Object.values(w.gaps)), close = Object.entries(w.gaps).filter(([, v]) => v < AIR), inCrate = Object.entries(w.crates).filter(([k, v]) => v < (/squatch/.test(k) ? 2 : -1));
  g.check(`${name}: clear air between any two figures in ${w.samples} looks (least ${least.toFixed(1)})`, w.samples > 60 && close.length === 0, close);
  g.check(`${name}: nobody is in a crate, and Squatch touches none he is not hiding in`, inCrate.length === 0, inCrate);
  g.check(`${name}: no tag covers a figure, a sign, a button or another tag in ${w.tagLooks} looks`, w.tagLooks > 20 && w.tags.length === 0, [...new Set(w.tags)]);
  g.check(`${name}: at most two cones cross at any point`, w.maxCones >= 1 && w.maxCones <= 2, w.maxCones);
  g.check(`${name}: an open eye always has a cone, and a robot that is off, clogged or listening has none`, w.asleepLooking.length === 0, w.asleepLooking);
  g.check(`${name}: every bubble is above its speaker, on screen, and covers no face, body, sign or button`, w.bubbles.length === 4 && w.bubbles.every((b) => !b.bad.length), w.bubbles);
  g.check(`${name}: Squatch keeps one size`, w.sizes.length === 1, w.sizes);
  return w;
}

// ---------- 1. never seen until the last row's robot: the whole scene, at three sizes ----------
for (const vp of [PHONE, SHORT, SIDE]) {
  const at = `${vp.width}x${vp.height}`, { page, errors } = await open(vp);
  g.check(`${at}: opens on Mops's line, with him and the hidden Squatch`, (await line(page)) === "...Those are for my job." && (await tp(page, "a.S.sq.hidden")));
  await intro(page);
  g.check(`${at}: Mops walks in by himself to the far door and waits there`, await tp(page, "a.S.mo.arrived && a.S.mo.x > 200 && a.S.mo.y < 240"));
  g.check(`${at}: he starts hidden and the goal is HIDE`, (await tp(page, "a.core.goal().id")) === "hide" && (await tp(page, "a.S.sq.hidden")));
  // his eyes, by the pixels: white inside the gap, and no eye-white anywhere else on the crate
  const eyes = await tp(page, `(() => { let n = 0; while (!a.U.eyes || !a.U.eyes.open) { a.tick(1 / 30); if (++n > 90) return null; }
    const e = a.U.eyes, c = a.D_SPOT.crates[a.S.sq.inCrate], p = a.toScreen(c.x - 46, c.y - 82), q = a.toScreen(c.x + 46, c.y), cv = f.contentWindow.document.querySelector("canvas"), s = cv.width / a.U.W;
    const w = Math.round(q.x - p.x), h = Math.round(q.y - p.y), d = cv.getContext("2d").getImageData(p.x * s, p.y * s, w * s, h * s), out = { inside: 0, outside: 0 };
    for (let i = 0; i < d.data.length; i += 4) { if (d.data[i] < 250 || d.data[i + 1] < 250 || d.data[i + 2] < 250) continue; const x = p.x + ((i / 4) % d.width) / s, y = p.y + Math.floor(i / 4 / d.width) / s; (x >= e.gap.x && x <= e.gap.x + e.gap.w && y >= e.gap.y && y <= e.gap.y + e.gap.h) ? out.inside++ : out.outside++; }
    return out; })()`);
  g.check(`${at}: his eyes are drawn inside the crate's dark gap and nowhere else on it`, eyes && eyes.inside > 12 && eyes.outside === 0, eyes);
  g.check(`${at}: HIDE takes him into the next crate, unseen`, await toCrate(page, 1));
  await tap(page, "sing"); await run(page, 1.5);
  g.check(`${at}: SING turns the robot of that crate into a listener`, (await tp(page, "a.S.rob[0].state")) === "listen");
  g.check(`${at}: and he gets to the last crate unseen`, await toCrate(page, 2));
  await tap(page, "sing"); await run(page, 2.5); await tap(page, "go");
  g.check(`${at}: past the last crate a robot of the last row has him`, (await run(page, 10, "a.S.turn")) && (await tp(page, "a.S.turn.r.kind")) === "row");
  const said = await turn(page);
  g.check(`${at}: it says its line, grabs him, chokes, and he says what he saw`, said.join("|") === "Loose rug! ROLL IT UP!|Fur clogs them.", said);
  await run(page, 2, "a.U.ring"); // a robot of the last row slides over to him
  g.check(`${at}: then SHAKE appears and is pointed out within 2 s, with a robot in reach`, (await step(page)) === "shake" && !!(await tp(page, "a.rects().shake")) && (await tp(page, "a.U.ring")));
  await tap(page, "shake");
  g.check(`${at}: that first SHAKE stalls a robot, and it is not pointed out again`, !(await tp(page, "a.U.ring")) && (await tp(page, "a.S.shakes")) === 1 && (await tp(page, "a.S.rob.filter((r) => r.state === 'stall').length")) >= 2);
  await toDoor(page);
  g.check(`${at}: he gets to the door`, (await step(page)) === "done", await tp(page, "[a.S.t, a.S.sq.x, a.S.sq.y]"));
  await clean(page, `${at}, unseen play`);
  // A bubble breaks a long line where the machine's letters need it, so a listed line may be drawn as several pieces. They
  // count only when the drawn pieces join back into the whole listed line, word for word.
  const seen = await page.evaluate(() => window.__depotText), drawn = new Set(seen.map((t) => t.trim())), pieces = new Set();
  for (const line of ALLOWED) {
    const w = line.split(" ");
    const split = (from) => { if (from === w.length) return [[]]; for (let to = w.length; to > from; to--) { const head = w.slice(from, to).join(" "); if (!drawn.has(head)) continue; const rest = split(to); if (rest) return [[head, ...rest[0]]]; } return null; };
    const found = split(0);
    if (found) found[0].forEach((t) => pieces.add(t));
  }
  const extra = seen.filter((t) => t.trim() && !ALLOWED.has(t.trim()) && !pieces.has(t.trim()));
  g.check(`${at}: only the listed words are drawn`, extra.length === 0, extra);
  const res = await result(page);
  g.check(`${at}: the result is a win with every field the game reads`, res && res.won === true && res.passed === true && res.points === 100 && res.played === true && res.skipped === false && res.catches === 0 && res.caught === false && res.stalls >= 2 && res.stalledRobots >= 1 && res.shakes >= 1 && res.chokes >= 1 && res.chokesAfter === res.chokes - 1 && res.seenEarly === false, res);
  g.check(`${at}: no page errors`, errors.length === 0, errors);
  await page.close();
}

// ---------- 2. seen early: the first robot that sees him is the turn, wherever he is ----------
{
  const { page, errors } = await open(PHONE);
  await intro(page);
  await toCrate(page, 1);
  await tapFloor(page, 195, 580); // out in front of the robot, no song
  await run(page, 12, "a.S.turn");
  g.check("seen early: a lane robot has him, in part one", await tp(page, "!!a.S.turn && a.S.turn.r.kind === 'lane' && a.S.seenEarly"));
  const said = await turn(page);
  g.check("seen early: the same turn plays, once, and nothing starts over", said.join("|") === "Loose rug! ROLL IT UP!|Fur clogs them." && (await step(page)) === "shake", said);
  await toDoor(page);
  g.check("seen early: he gets to the door", (await step(page)) === "done");
  const w = await clean(page, "early play");
  g.check("seen early: the steps only ever go forward", w.steps.join() === "intro,sneak,turn,shake,done", w.steps);
  const res = await result(page);
  g.check("seen early: a win, and the result says so", res && res.won && res.seenEarly === true && res.caught === false, res);
  g.check("seen early: no page errors", errors.length === 0, errors);
  await page.close();
}

// ---------- 3. SKIP ----------
{
  const { page, errors } = await open(PHONE);
  await tap(page, "next");
  const early = await tp(page, "({ t: a.S.t, skip: !!a.rects().skip })");
  g.check("SKIP is up only once the scene is 3 seconds in (the game's rule)", early.skip === early.t >= 3, early);
  await run(page, 3.2); // (the test moves the clock: the game's SKIP comes up 3 seconds in, tests/scene-skip.mjs)
  const r = await tp(page, "a.rects().skip || null");
  g.check("SKIP comes up by itself 3 seconds in, at least 44 px", !!r && r.w >= 44 && r.h >= 44, r);
  if (r) await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2);
  const res = await result(page);
  g.check("SKIP: ends the scene at once and lets the story go on", res && res.skipped === true && res.passed === true && res.won === false && res.points === 0, res);
  g.check("SKIP: the piece is gone and no page errors", (await page.evaluate(() => !document.getElementById("ssq-piece"))) && errors.length === 0, errors);
  await page.close();
}

// ---------- 4. the rules: whole-body seeing, SHAKE's numbers, no way through without it, and a child who taps anywhere ----------
{
  const { page, errors } = await open(PHONE);
  await intro(page);
  const see = await tp(page, `(() => { const S = a.S, r = S.rob[0], q = S.sq, keep = { ...q }; r.state = "patrol"; r.f = 1; r.x = 100; r.y = 665; q.hidden = false;
    const c = a.core.cone(r), at = (x, y) => { q.x = x; q.y = y; return a.core.sees(r); }, mid = c.oy, far = c.ox + c.len;
    const o = { middle: at(200, mid + 43), head: at(200, mid + 128), feet: at(200, mid - 38), side: at(far + 25, mid + 25), clear: at(far + 45, mid + 25), above: at(200, mid - 60) };
    q.hidden = true; o.crate = at(200, mid + 43); Object.assign(q, keep); return o; })()`);
  g.check("a cone on his head, his feet or his side sees him; beside him or in a crate it does not", see.middle && see.head && see.feet && see.side && !see.clear && !see.above && !see.crate, see);
  // every robot that reaches him is told: the first one (the scene needs it) and, apart, each one after it
  const reach = await tp(page, `(() => { const C = f.contentWindow.dpMakeCore(a.TUNING), S = C.S, out = []; const said = () => out.push([S.chokes, S.chokesAfter]); C.start(); C.next(); C.next(); said();
    S.step = "shake"; S.turned = true; Object.assign(S.sq, { hidden: false, inCrate: -1, x: 200, y: 665 }); Object.assign(S.rob[0], { x: 275, y: 665, state: "chase" }); S.rob[1].state = S.rob[2].state = "off"; for (let i = 0; i < 90; i++) C.tick(1 / 30); said(); return out; })()`);
  g.check("a robot that reaches him after the first is counted apart", JSON.stringify(reach) === "[[0,0],[1,1]]", reach);
  // the boxes above are what the game draws: measure the drawings themselves
  const drawn = await tp(page, `(() => { const w = f.contentWindow, out = {};
    const measure = (fn) => { const c = w.document.createElement("canvas"); c.width = 300; c.height = 240; const x = c.getContext("2d"); fn(x); const d = x.getImageData(0, 0, 300, 240).data, r = { x0: 999, x1: 0, y0: 999, y1: 0 }; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const px = (i / 4) % 300, py = Math.floor(i / 1200); r.x0 = Math.min(r.x0, px); r.x1 = Math.max(r.x1, px); r.y0 = Math.min(r.y0, py); r.y1 = Math.max(r.y1, py); } return { x0: r.x0 - 150, x1: r.x1 - 150, h: 200 - r.y0 }; };
    out.sq = measure((x) => w.drawSquatch(x, 150, 200, 97, "right")); out.mops = measure((x) => w.drawMops(x, 150, 200, 89, "right")); out.robot = measure((x) => w.drawCleaningRobot(x, 150, 200, 0, a.T_SIZE.robot, 0, 0)); out.box = a.BODY; return out; })()`);
  g.check("Squatch's box is the size he is drawn", Math.abs(drawn.sq.h - drawn.box.sq.h) <= 5 && drawn.sq.x0 >= drawn.box.sq.x0 - 5 && drawn.sq.x1 <= drawn.box.sq.x1 + 5, drawn);
  g.check("Mops's box and the robot's cover what is drawn ", drawn.mops.h <= drawn.box.mops.h + 5 && drawn.mops.x0 >= drawn.box.mops.x0 - 5 && drawn.mops.x1 <= drawn.box.mops.x1 + 5 && drawn.robot.h <= drawn.box.robot.h + 5 && drawn.robot.x0 >= drawn.box.robot.x0 - 5 && drawn.robot.x1 <= drawn.box.robot.x1 + 2, drawn);
  g.check("the least air is a quarter of a robot's drawn width or more", AIR >= (drawn.robot.x1 - drawn.robot.x0) / 4 - 0.1, drawn.robot);
  const body = 58 * 0.95 * (await tp(page, "a.T_SIZE.robot")); // a robot without its antenna (loading-bay-art.js drawRobot: 0.95 of 58)
  g.check("Squatch is a tenth of the picture's height or more", drawn.sq.h >= 84, drawn.sq);
  g.check(`robots are never shrunk to make room: 85 px or more with the antenna, and the body (${body.toFixed(0)}) nearly Squatch's height (${drawn.sq.h}) but not over it`, drawn.robot.h >= 85 && body >= drawn.sq.h * 0.8 && body <= drawn.sq.h, drawn.robot);

  const core = await tp(page, `(() => { const w = f.contentWindow, T = a.TUNING, out = {};
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const play = (p) => { const C = w.dpMakeCore(T), S = C.S; C.start(); let t = 0, think = 0, t2 = 0; while (!S.ending && t < 90) { if (S.lines.length) C.next(); C.tick(1 / 30); t += 1 / 30; if (S.step === "shake" && !t2) t2 = t; think -= 1 / 30; if (think > 0 || !C.canAct()) continue; think = p.think * (0.5 + rnd());
      if (rnd() < p.wander && !(t2 && t > t2 + 20)) { C.walkTo(rnd() * 390, 240 + rnd() * 530); continue; }
      const G = C.goal(); if (S.step === "sneak") { if (G && !G.going) C[G.id](); } else { if (p.shake && rnd() < p.shake) C.shake(); if (!S.sq.walk) C.go(); } } return { won: !!S.ending, part2: t - t2, t }; };
    out.taps = []; for (let i = 0; i < 30; i++) out.taps.push(play({ think: 0.7, wander: 0.25, shake: 0.5 }));
    out.plain = []; for (let i = 0; i < 12; i++) out.plain.push(play({ think: 0.6, wander: 0, shake: 1 }));
    out.none = []; for (let i = 0; i < 6; i++) out.none.push(play({ think: 0.6, wander: 0, shake: 0 }));
    // SHAKE: two robots in reach, the nearer one is out for stallSeconds
    const C = w.dpMakeCore(T), S = C.S; C.start(); C.next(); C.next(); S.step = "shake"; Object.assign(S.sq, { hidden: false, inCrate: -1, x: 200, y: 665 });
    const [A, B, R] = S.rob; Object.assign(A, { x: 295, y: 665, state: "patrol" }); Object.assign(B, { x: 330, y: 540, state: "row" }); R.x = 42; R.state = "off";
    out.first = C.shake(); out.near = A.state; out.far = B.state; out.again = C.shake(); let t = 0; while (!C.shakeReady() && t < 9) { C.tick(1 / 60); t += 1 / 60; } out.cool = t; while (A.state === "stall" && t < 9) { C.tick(1 / 60); t += 1 / 60; } out.stall = t; return out; })()`);
  g.check("SHAKE stalls the nearest robot in reach and leaves the farther one", core.first === "A" && core.near === "stall" && core.far !== "stall", core);
  g.check("it is not ready again for 1.5 s, and the robot is out for 4 s", core.again === false && Math.abs(core.cool - 1.5) < 0.1 && Math.abs(core.stall - 4) < 0.1, { cool: core.cool, stall: core.stall });
  g.check("without SHAKE there is no way past the last row", core.none.every((r) => !r.won), core.none);
  g.check("twelve plain plays: part two takes under 25 s each", core.plain.every((r) => r.won && r.part2 < 25), core.plain);
  g.check("thirty plays that tap the floor at random for the first 20 s of part two all get to the door", core.taps.every((r) => r.won), core.taps);
  g.check("the rules checks made no page errors", errors.length === 0, errors);
  await page.close();
}

// ---------- 5. the picture and the buttons, at three sizes ----------
for (const vp of [PHONE, SHORT, SIDE]) {
  const at = `${vp.width}x${vp.height}`, { page, errors } = await open(vp);
  const look = () => tp(page, `(() => { const c = f.contentWindow.document.querySelector("canvas"), x = c.getContext("2d"), s = c.width / a.U.W, bad = [];
    for (const [px, py] of [[1, 1], [a.U.W - 2, 1], [1, a.U.H - 2], [a.U.W - 2, a.U.H - 2], [a.U.W / 2, a.U.H - 2], [1, a.U.H / 2], [a.U.W - 2, a.U.H / 2]]) if (x.getImageData(px * s, py * s, 1, 1).data[3] !== 255) bad.push("blank at " + px + "," + py);
    const all = { ...a.rects() }; for (const k in all) { const r = all[k]; if (r.w < 44 || r.h < 44 || r.x < 0 || r.y < 0 || r.x + r.w > a.U.W || r.y + r.h > a.U.H) bad.push(k); }
    const m = a.mustShow(); for (const q of m) if (q.x < -1 || q.y < -1 || q.x + q.w > a.U.W + 1 || q.y + q.h > a.U.H + 1) bad.push(q.name + " cut off");
    const signs = m.filter((q) => ["banner", "crate label", "test sign"].includes(q.name)), top = Object.entries(all).map(([k, r]) => ({ name: k, ...r })); // (SKIP too: it sits top right, beside the FUR TEST sign)
    const lab = a.U.labels.go || a.U.labels.hide, thing = a.core.goal() && !a.core.goal().going && a.goalRect(a.core.goal()); // a label is beside its thing, not on it
    if (lab && thing && lab.x < thing.x + thing.w && thing.x < lab.x + lab.w && lab.y < thing.y + thing.h && thing.y < lab.y + lab.h) bad.push("label on its own thing");
    for (const q of signs) for (const r of top.concat(m.filter((z) => z.name !== q.name))) if (q.x + 1 < r.x + r.w && r.x + 1 < q.x + q.w && q.y + 1 < r.y + r.h && r.y + 1 < q.y + q.h) bad.push(r.name + " over " + q.name);
    if (a.U.textMin < a.TUNING.minTextPx) bad.push("text " + a.U.textMin); return bad; })()`);
  const bad = [...(await look())]; await intro(page); bad.push(...(await look())); await tap(page, "hide"); await run(page, 0.5); bad.push(...(await look()));
  await tp(page, "Object.assign(a.S.sq, { x: 200, y: 665, walk: false, dest: null, hidden: false, inCrate: -1 }) && (a.S.step = 'shake')"); await run(page, 0.05); bad.push(...(await look())); // part two: SHAKE and GO
  // every robot, on the floor and parked on the crate, as it is really drawn: how high, in screen px
  const high = await tp(page, `(() => { const w = f.contentWindow, keep = w.drawCleaningRobot, out = []; w.drawCleaningRobot = (c, x, y, d, k, ...rest) => { out.push((68 * k * c.getTransform().d) / a.U.dpr); return keep(c, x, y, d, k, ...rest); }; a.draw(); w.drawCleaningRobot = keep; return out; })()`);
  g.check(`${at}: all ${high.length} robots are drawn at one size${vp === PHONE ? ", 85 px or more" : ""} (${high[0].toFixed(0)} px)`, high.length >= 5 && Math.max(...high) - Math.min(...high) < 0.5 && (vp !== PHONE || high[0] >= 85), high);
  g.check(`${at}: the picture fills the screen, signs are whole and uncovered, buttons are 44 px or more`, bad.length === 0, bad);
  g.check(`${at}: the game's own drawers draw everybody, robots too`, await tp(page, "!f.contentWindow.__pieceOwn && ['squatch', 'mops', 'robot'].every((k) => f.contentWindow.__pieceCastLog.includes(k))"));
  g.check(`${at}: no page errors at this size`, errors.length === 0, errors);
  await page.close();
}

await g.finish("ch3-depot");
