/**
 * Chapter 2's walking rooms look like one game (the look and consistency pass of 2026-12-23, docs/DECISIONS.md). Real
 * pixels, real positions and the words really drawn, at a phone held upright (390x844), and once on its side:
 *   hidden    after the sneak Squatch is in the lot crate, only his eyes showing, and is not drawn in the diner (3)
 *   words     no loose words in the picture, no letter on Rusty's face, a number inside each pump bot (4, 16 to 19)
 *   crate     the three crates are Chapter 1's wooden crate (9)
 *   Gloop     no dish card over her while she looks or is about to; the window's warning is not gold (20, 21)
 *   Mops      no pink cone; beside the crate with the soup, not behind it (22, 23)
 *   chip      empty once a job is done, and never asks for a tap that is not needed (31, 32)
 *   faces     Squatch's switch button is head and shoulders (33)
 *   sideways  the goal is beside the picture, not on it (36)
 *   node tests/ch2-rooms-look.mjs
 */
import { startGame, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9345, name: "ch2-rooms-look" });
const { ctx, page, errors } = await g.open("?ch=2", { width: 390, height: 844 });

await page.evaluate(() => {
  // every word painted on the game's own canvas
  window.__words = [];
  const cv = document.querySelector("canvas"),
    orig = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, x, y, ...r) {
    if (this.canvas === cv) {
      const m = this.measureText(t),
        k = this.getTransform();
      window.__words.push({ t: String(t), x: k.a * x + k.e, y: k.d * y + k.f, w: m.width * k.a, asc: m.actualBoundingBoxAscent * k.d, desc: m.actualBoundingBoxDescent * k.d });
    }
    return orig.call(this, t, x, y, ...r);
  };
  const ss = window.__ss,
    n = ss.op,
    cx = cv.getContext("2d");
  window.__t = {
    quiet() {
      n.q.length = 0;
      n.cur = null;
      n.live.length = 0;
      n.ctrl = true;
    },
    // a checkpoint, quiet, with these Chapter 2 fields; the room's fade is over
    at(ph, fill = {}, mops = null) {
      this.quiet();
      ss.swapTo(false);
      n.pulse.clear();
      Object.assign(ss.ch2, { held: -1, greasy: false, scrub: 0, dishT: 0, warn: 0, peek: 0, eye: 0 }, fill);
      ss.resetTo(ph);
      Object.assign(ss.ch2, fill);
      mops != null && ss.swapTo(mops);
      this.quiet();
      ss.ch2.peekT = 99;
      for (let i = 0; i < 30; i++) ss.tick(0.05);
      this.quiet();
    },
    frame() {
      window.__words.length = 0;
      ss.drawFrame();
      return window.__words.slice();
    },
    // how many pixels in a box are near a colour
    count(x0, y0, x1, y1, c, tol = 10) {
      const d = cx.getImageData(Math.round(x0), Math.round(y0), Math.round(x1 - x0), Math.round(y1 - y0)).data;
      let k = 0;
      for (let i = 0; i < d.length; i += 4) Math.abs(d[i] - c[0]) <= tol && Math.abs(d[i + 1] - c[1]) <= tol && Math.abs(d[i + 2] - c[2]) <= tol && k++;
      return k;
    },
    spot: (id) => ss.spotsNow().find((o) => o && o.id === id && o.when !== false),
  };
});
const at = (...a) => page.evaluate((a) => window.__t.at(...a), a);

const FUR = [107, 68, 40]; // Squatch's fur
// ---------- hidden (3) ----------
{
  await at("g1");
  const r = await page.evaluate((FUR) => {
    const ss = window.__ss, n = ss.op, t = window.__t;
    t.frame();
    const standing = t.count(700, 440, 820, 545, FUR);
    // (the sneak just ended: the story's next lines start)
    t.spot("crateg").f();
    const chip = window.__ss.CH2_CHIPS[ss.ch2ChipKey()] || "";
    const pose = [n.sqPose, n.sq.x, n.sq.y];
    ss.drawFrame();
    const during = t.count(700, 440, 820, 545, FUR),
      eyes = t.count(660, 408, 720, 440, [255, 255, 255], 4);
    ss.drain();
    n.mo.x = 300;
    n.mo.y = 470;
    t.quiet();
    ss.drawFrame();
    const asMops = t.count(620, 390, 820, 545, FUR);
    t.spot("ddoor").f();
    for (let i = 0; i < 120; i++) ss.tick(0.05);
    t.quiet();
    ss.drawFrame();
    return { standing, chip, pose, during, eyes, asMops, room: n.room, mops: ss.ch.mops, inDiner: t.count(620, 385, 960, 640, FUR), dinerPose: n.sqPose };
  }, FUR);
  g.check("standing in the lot, Squatch's fur is on the picture (the control)", r.standing > 200, r);
  g.check("once the words say he is hidden, he is in the crate: only his eyes show", r.pose[0] === "hidden" && r.pose[1] === 690 && r.pose[2] === 480 && r.during === 0 && r.asMops < 20 && r.eyes >= 20, r);
  g.check("the chip is empty once the sneak is done", r.chip === "", r);
  g.check("Mops walks into the diner and Squatch is not drawn there", r.room === "diner" && r.mops === true && r.dinerPose === "hidden" && r.inDiner === 0, r);
}
// ---------- words (4, 16, 17, 18, 19) ----------
{
  const LOOSE = /^(R|PUMP|GREASY|MOP|GRAB|LEAVE SOUP)$/,
    seen = [];
  for (const [name, a, where] of [
    ["the lot", ["g1"], null],
    ["the lot with the bots", ["g6", { fuel: true, has: "" }], null],
    ["the rack", ["wash1", { done: 0, cook: "gone" }], [660, 430]],
    ["the crate with the soup", ["g4k", { has: "soup" }], null],
    ["the greasy pot", ["wash5", { done: 5, held: 6, greasy: true, mopN: 0 }, true], [480, 430]],
  ]) {
    await at(...a);
    const r = await page.evaluate((where) => {
      const ss = window.__ss, n = ss.op, who = ss.ch.mops ? n.mo : n.sq;
      where && ((who.x = where[0]), (who.y = where[1]));
      ss.tick(0.02);
      window.__t.quiet();
      const words = window.__t.frame();
      return { act: n.act ? n.act.verb + " · " + n.act.cap : "", bots: ss.ch2.bots.map((b) => [b.x, b.y]), words };
    }, where);
    seen.push([name, r.act]);
    const loose = r.words.filter((w) => LOOSE.test(w.t) || / · /.test(w.t)).map((w) => w.t);
    g.check(`${name}: no loose words and no action words in the picture`, r.words.length > 0 && loose.length === 0, { loose, act: r.act });
    if (r.bots.length) {
      const nums = r.bots.map(([x, y], i) => r.words.find((w) => w.t === String(i + 1) && Math.abs(w.x - x) < 14 && w.y > y - 70 && w.y < y - 8));
      g.check(`${name}: each pump bot has its number, inside its body`, nums.every((w, i) => w && w.x - w.w / 2 > r.bots[i][0] - 24 && w.x + w.w / 2 < r.bots[i][0] + 24), { nums, bots: r.bots });
    }
  }
  g.check("those states offered the actions the old tags named", ["GRAB · dish", "LEAVE SOUP · crate", "MOP · pot"].every((w) => seen.some((s) => s[1] === w)), seen);
  await at("g1");
  const rust = await page.evaluate(() => {
    const ss = window.__ss, t = window.__t;
    ss.ch2.rust.x = 420;
    ss.ch2.rust.pause = 9;
    ss.drawFrame();
    const x = ss.ch2.rust.x, W = [255, 255, 255];
    return { face: t.count(x - 26, 470 - 53 * 2.1, x + 26, 470 - 37 * 2.1, W, 6), cap: t.count(x - 12, 470 - 64 * 2.1, x + 12, 470 - 54 * 2.1, W, 40), above: t.count(x - 26, 470 - 78 * 2.1, x + 26, 470 - 66 * 2.1, W, 6) };
  });
  g.check("Rusty's R is on his cap and nowhere on his face", rust.face === 0 && rust.above === 0 && rust.cap > 15 && rust.cap < 160, rust);
}
// ---------- crate (9) ----------
for (const [name, a, x, y] of [
  ["by the pump", ["g1", { fuel: false, has: "" }], 690, 480],
  ["by the ship", ["g6", { fuel: true, has: "" }], 190, 560],
  ["in the kitchen", ["wash1", { done: 0, cook: "gone" }], 170, 540],
]) {
  await at(...a);
  const r = await page.evaluate((x, y) => {
    const ss = window.__ss, t = window.__t;
    ss.op.sq.x = 500;
    ss.op.sq.y = 590;
    ss.op.pulse.clear();
    ss.op.mo.x = 850;
    ss.ch2.rust.x = 90; // (his cone would tint the crate)
    for (const b of ss.ch2.bots) b.x = 5000; // (their cones would tint it too)
    ss.drawFrame();
    // the same drawing Chapter 1 uses, beside it: the colours of its boards and its red stamp
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 640;
    const cx = c.getContext("2d", { willReadFrequently: true });
    window.SSQ.drawCh2Crate(cx, { x, y }, false);
    const want = cx.getImageData(x - 50, y - 70, 100, 60).data,
      got = document.querySelector("canvas").getContext("2d").getImageData(x - 50, y - 70, 100, 60).data;
    let same = 0;
    for (let i = 0; i < want.length; i += 4) Math.abs(want[i] - got[i]) + Math.abs(want[i + 1] - got[i + 1]) + Math.abs(want[i + 2] - got[i + 2]) < 24 && same++;
    return { same: same / (want.length / 4), tan: t.count(x - 60, y - 100, x + 60, y + 8, [205, 187, 152], 4) + t.count(x - 60, y - 100, x + 60, y + 8, [217, 199, 163], 4) };
  }, x, y);
  g.check(`the crate ${name} is Chapter 1's wooden crate, and no tan boxes`, r.same > 0.97 && r.tan < 30, r);
}
// ---------- Gloop (20, 21) ----------
{
  await at("wash1", { done: 2, cook: "gone" });
  const r = await page.evaluate(() => {
    const ss = window.__ss, t = window.__t, k = ss.ch2, has = () => t.frame().some((w) => /DISH$/.test(w.t));
    const out = {};
    Object.assign(k, { dishT: 1, dishN: 3 });
    out.calm = has();
    for (const f of ["warn", "peek", "eye"]) {
      Object.assign(k, { warn: 0, peek: 0, eye: 0, [f]: 1 });
      out[f] = has();
    }
    // the window's frame while she is about to look, over a second of flashing: never the goal's gold
    Object.assign(k, { warn: 2, peek: 0, eye: 0, dishT: 0 });
    ss.op.pulse.clear();
    out.gold = 0;
    out.red = 0;
    for (let i = 0; i < 24; i++) {
      ss.op.T += 0.05;
      ss.drawFrame();
      out.gold += t.count(494, 38, 806, 50, [255, 207, 51], 12);
      out.red += t.count(494, 38, 806, 50, [229, 83, 61], 12) > 500 ? 1 : 0;
    }
    return out;
  });
  g.check("the dish card shows while Gloop is away (the control)", r.calm === true, r);
  g.check("no dish card while she is about to look, looks, or has seen something", !r.warn && !r.peek && !r.eye, r);
  g.check("her window still flashes, and never in the goal's gold", r.red > 4 && r.gold === 0, r);
}
// ---------- Mops (22, 23) ----------
{
  await at("wash1", { done: 0, cook: "gone" });
  const r = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, cx = document.querySelector("canvas").getContext("2d");
    Object.assign(n.mo, { x: 600, y: 520, f: -1, moving: false });
    n.sq.x = 470;
    n.sq.y = 520;
    n.heartT = undefined;
    n.sparks.length = 0;
    for (let i = 0; i < 40; i++) (ss.tick(0.05), ss.drawFrame());
    const floor = [...cx.getImageData(530, 470, 1, 1).data].slice(0, 3);
    return { floor, heart: n.heartT, sparks: n.sparks.map((s) => s.s) };
  });
  g.check("Mops has no pink cone: the floor in front of him is the plain floor, and no heart pops", r.floor.join() === "207,216,227" && r.heart === undefined && !r.sparks.includes("\u2665"), r);

  // the soup, played: from the diner's kitchen door to the crate
  await at("g4", { jar: 0, has: "soup" });
  const s = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, t = window.__t;
    const chips = new Set();
    t.spot("kdoor").f();
    for (let i = 0; i < 200 && !(ss.ch2.phase === "g4k" && n.ctrl); i++) {
      ss.tick(0.05);
      n.room === "kitchen" && chips.add(ss.ch2ChipKey());
    }
    t.quiet();
    ss.tick(0.02);
    const act = n.act && n.act.verb;
    const stand = { x: n.mo.x, y: n.mo.y };
    ss.ch2.argueT = 99;
    n.pulse.clear();
    ss.drawFrame();
    // his blue shirt and white coat are whole: the same pixels as with no crate in front of him
    const left = t.count(0, 460, 114, 560, [52, 120, 246], 14);
    n.mo.x = 420;
    n.mo.y = 590;
    ss.ch2.bots.forEach((b) => (b.x = 800));
    ss.drawFrame();
    return { stand, act, chips: [...chips], left, whole: t.count(350, 494, 480, 594, [52, 120, 246], 14) };
  });
  g.check("Mops comes in with the soup beside the crate, not behind or inside it", s.stand.x + 46 < 116 && s.stand.y > 544 && s.left > 0.95 * s.whole && s.whole > 200, s);
  g.check("LEAVE SOUP is offered where he stands", s.act === "LEAVE SOUP", s);
  g.check("in the kitchen the chip already says to carry the soup to the crate", s.chips.join() === "g4k", s);
}
// ---------- chip (31, 32) ----------
{
  const key = (fn) => page.evaluate(fn);
  await at("g4k", { has: "soup" });
  const after = await key(() => (window.__t.spot("kcrate").f(), window.__ss.CH2_CHIPS[window.__ss.ch2ChipKey()] || ""));
  g.check("the soup is delivered: no chip", after === "", after);
  await page.evaluate(() => {
    const f = document.getElementById("ssq-piece"), c = f && f.contentDocument && f.contentDocument.querySelector("canvas");
    c && c.__pieceApi && c.__pieceApi.quit && c.__pieceApi.quit({ won: false, passed: true, points: 0 });
  });
  for (let i = 0; i < 40 && (await page.evaluate(() => !!document.getElementById("ssq-piece"))); i++) {
    await sleep(150);
    await page.evaluate(() => {
      const f = document.getElementById("ssq-piece"), c = f && f.contentDocument && f.contentDocument.querySelector("canvas");
      c && c.__pieceApi && c.__pieceApi.quit && c.__pieceApi.quit({ won: false, passed: true, points: 0 });
    });
  }
  await at("wash5", { done: 5, held: 6, greasy: true, mopN: 2, cook: "gone" }, true);
  const pot = await key(() => {
    const ss = window.__ss, n = ss.op;
    n.mo.x = 480;
    n.mo.y = 430;
    const before = ss.ch2ChipKey();
    window.__t.spot("sink").f(); // the last scrub: the pot is clean, the game switches back by itself
    const chips = [ss.ch2ChipKey()];
    for (let i = 0; i < 60 && ss.ch.mops; i++) (n.cur && ((n.bt = 1), ss.opTap()), ss.tick(0.05), ss.ch.mops && chips.push(ss.ch2ChipKey()));
    return { before, chips: [...new Set(chips)], squatch: !ss.ch.mops };
  });
  g.check("after the pot is clean the chip never asks for a tap on Squatch's picture", pot.before === "wash5:mop" && pot.squatch && !pot.chips.includes("kitchen:mops") && pot.chips.every((k) => k === ""), pot);
  await at("wash1", { done: 0, cook: "gone" });
  const tap = await key(() => (window.__ss.picSwap(), window.__t.quiet(), window.__ss.ch2ChipKey()));
  g.check("Mops by the player's own tap still gets the way back (the control)", tap === "kitchen:mops", tap);
  await key(() => window.__ss.picSwap());
}
// ---------- faces (33) ----------
{
  const f = await page.evaluate(async () => {
    const out = {};
    for (const who of ["squatch", "mops"]) {
      const im = document.querySelector("#ss-face-" + who + " img"),
        c = document.createElement("canvas");
      await im.decode();
      c.width = c.height = 58;
      const x = c.getContext("2d");
      x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, 58, 58).data;
      let x0 = 58, x1 = 0, y0 = 58, y1 = 0;
      const bg = who === "mops" ? [255, 227, 196] : [255, 255, 255];
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 250 || Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) < 60) continue;
        const px = (i / 4) % 58, py = Math.floor(i / 4 / 58);
        ((x0 = Math.min(x0, px)), (x1 = Math.max(x1, px)), (y0 = Math.min(y0, py)), (y1 = Math.max(y1, py)));
      }
      out[who] = { w: x1 - x0 + 1, h: y1 - y0 + 1, top: y0, bottom: y1 };
    }
    return out;
  });
  g.check("Squatch fills his button like Mops fills his: head and shoulders, cut at the bottom edge", f.squatch.w >= 34 && f.squatch.h >= 44 && f.squatch.bottom >= 54 && f.squatch.top >= 2, f);
}
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await ctx.close();

// ---------- sideways (36) ----------
for (const [w, h] of [[844, 390], [667, 375]]) {
  const o = await g.open("?ch=2", { width: w, height: h, isMobile: true, hasTouch: true });
  for (const ph of ["wash1", "g1", "g3hide"]) {
    await o.page.evaluate((ph) => {
      const ss = window.__ss, n = ss.op;
      n.q.length = 0;
      n.cur = null;
      Object.assign(ss.ch2, { done: 0, held: -1 });
      ss.resetTo(ph);
      n.q.length = 0;
      n.cur = null;
      n.ctrl = true;
      ss.ch2.peekT = 99;
      ss.ch2.timer = 99;
    }, ph);
    await sleep(700);
    const r = await o.page.evaluate(() => {
      const b = (el) => {
        const q = el.getBoundingClientRect();
        return { x0: q.left, y0: q.top, x1: q.right, y1: q.bottom };
      };
      const chip = document.getElementById("ss-chip"),
        range = document.createRange();
      range.selectNodeContents(chip);
      return { text: chip.textContent, font: parseFloat(getComputedStyle(chip).fontSize), goal: b(document.getElementById("ss-goal")), chip: b(chip), words: b(range), pic: b(document.querySelector("canvas")), act: b(document.querySelector('[role="button"]')), vw: innerWidth };
    });
    const apart = (a, b) => a.x1 <= b.x0 || a.x0 >= b.x1 || a.y1 <= b.y0 || a.y0 >= b.y1;
    const room = r.vw - r.pic.x1 >= 126;
    g.check(
      `${w}x${h} ${ph}: ` + (room ? "the goal is beside the picture, on the screen, clear of the action button" : "no room beside the picture: the goal stays on it"),
      r.text.length > 10 && r.font >= 14 && r.goal.x1 <= r.vw && (!room || (apart(r.goal, r.pic) && apart(r.goal, r.act) && r.words.x1 <= r.chip.x1 + 1 && r.words.x0 >= r.chip.x0 - 1)),
      { ...r, room },
    );
  }
  g.check(`${w}x${h}: no page errors`, o.errors.length === 0, o.errors.slice(0, 3));
  await o.ctx.close();
}
await g.finish("ch2-rooms-look");
