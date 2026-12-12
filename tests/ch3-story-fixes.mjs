/**
 * Chapter 3 story fixes (Brian's card answers, 2026-12-12). What each check proves, and the old code it fails on:
 *   1. Zip's two rover orders are gone ("Rovers, load up!", "Rovers, cargo hold!"); "Ship leaves at sunset." stays.
 *   2. The four repeated lines show once: the temple no longer opens with "You sing, I turn.", Rope Rescue no longer says
 *      "Whoa. Low gravity." on opening or "MOPS?!" on GO (the ramp float says them first). (Fails on the old pieces.)
 *      The whole-chapter count of all four is in tests/ch3-playthrough.mjs.
 *   3. The temple: no "stay hid" line; Squatch stands beside Mops; the song lines are said with nobody else in the room
 *      (tests/ch3-temple.mjs reads the room at each line).
 *   4. The ramp rover's sight cone is drawn every moment the rover is there (lured, puzzled, home, guard), what is drawn is what
 *      is tested, the song pulls it well past the barrel facing away, and Squatch's whole body never enters the cone after the
 *      song. (Fails on the old ramp: no cone while lured or puzzled, the rover stopped at the barrel.)
 *   5. While Mops floats he says "I'm goating in space." (Brian's Chapter 1 egg line, src/modules/egg-lines.js).
 *   6. Art: one ship and one stand drawing in every Chapter 3 picture (the shared copies match tests via the sync script), the ship is
 *      fully inside the picture, and no two characters' boxes overlap during the scripted walks on any screen.
 *   7. The tally's "Sneaky!" row can reach its top number.
 *   node tests/ch3-story-fixes.mjs
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9340, name: "ch3-story-fixes" });
const read = (f) => readFileSync(join(root, f), "utf8");
const PHONE = { width: 390, height: 844 };

// ---------- 1. Zip's rover orders ----------
{
  const files = ["pieces/temple.html", "pieces/ramp.html", "pieces/roperescue.html", "pieces/zipriddles.html", "pieces/ch3-found.html", "src/game/25-capture.js"];
  const bad = files.filter((f) => /Rovers, load up|Rovers, cargo hold/.test(read(f)));
  g.check("Zip's \"Rovers, load up!\" and \"Rovers, cargo hold!\" are gone from every Chapter 3 file", bad.length === 0, bad);
  g.check("\"Ship leaves at sunset.\" stays (the temple and the engine's fallback)", /"Ship leaves at sunset\."/.test(read("pieces/temple.html")) && /"Ship leaves at sunset\."/.test(read("src/game/25-capture.js")));
}

// ---------- 7. the tally ----------
{
  const src = read("src/game/25-capture.js");
  const m = src.slice(src.indexOf("function r2()")).match(/i = \[([^\]]*)\]/);
  g.check("the Chapter 3 tally's Sneaky! row counts only stars the chapter can give (sneak-p3, sneak-p4), so it can reach its top number", !!m && JSON.stringify(m[1].match(/sneak-p\d/g)) === JSON.stringify(["sneak-p3", "sneak-p4"]), m && m[1]);
  const awarded = [...src.matchAll(/Ta\("(sneak-p\d)"\)/g)].map((x) => x[1]);
  g.check("each star in the Sneaky! row is one the chapter awards", ["sneak-p3", "sneak-p4"].every((k) => awarded.includes(k)), awarded);
}

// ---------- the shared art ----------
try { execFileSync("node", ["scripts/sync-ch3-art.mjs", "--check"], { cwd: root, stdio: "pipe" }); g.check("every Chapter 3 piece carries the same shared art copy (scripts/sync-ch3-art.mjs --check)", true); }
catch (e) { g.check("every Chapter 3 piece carries the same shared art copy (scripts/sync-ch3-art.mjs --check)", false, String(e.stdout || e)); }

// ---------- helpers ----------
const open = async (piece, spy) => {
  const run = await g.open("?piece=" + piece, PHONE, async (page) => { spy && (await page.evaluateOnNewDocument(spy)); });
  for (let i = 0; i < 80; i++) { await sleep(100); if (await run.page.evaluate(() => { const f = document.getElementById("ssq-piece"); return !!(f && f.contentWindow && (f.contentWindow.__tp || f.contentWindow.__rr)); })) break; }
  return run;
};
const API = `(document.getElementById("ssq-piece") && document.getElementById("ssq-piece").contentWindow.__tp)`;
const overlap = (A, B) => A.x0 < B.x1 && B.x0 < A.x1 && A.y0 < B.y1 && B.y0 < A.y1;
const OVERLAP_JS = `const b = a.bodies ? a.bodies() : []; const hits = []; for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { if (b[i].floating || b[j].floating) continue; const X = b[i].box, Y = b[j].box; if (X.x0 < Y.x1 && Y.x0 < X.x1 && X.y0 < Y.y1 && Y.y0 < X.y1) hits.push(b[i].who + "/" + b[j].who); }`;

// ---------- 2. the opening lines of the temple and Rope Rescue ----------
{
  const spy = () => {
    if (!/\/pieces\//.test(location.pathname)) return;
    const seen = (window.top.__txt = window.top.__txt || []);
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { try { seen.push(String(t)); } catch (e) {} return orig.call(this, t, ...r); };
  };
  { // temple
    const { page } = await open("temple", spy);
    await sleep(1200);
    const txt = await page.evaluate(() => window.__txt || []);
    g.check("the temple opens on \"Echo spot's over there.\" only (\"You sing, I turn.\" is the pad's line, said once)", txt.some((t) => /Echo spot/.test(t)) && !txt.some((t) => /You sing, I turn/.test(t)), txt.filter((t) => /sing|Echo/.test(t)));
  }
  { // rope
    const { page } = await open("roperescue", spy);
    await sleep(2500);
    const before = await page.evaluate(() => window.__txt || []);
    await page.evaluate(() => { const f = document.getElementById("ssq-piece"); f.contentWindow.__rr.click("go"); });
    await sleep(2500);
    const after = await page.evaluate(() => window.__txt || []);
    g.check("Rope Rescue says neither \"Whoa. Low gravity.\" on opening nor \"MOPS?!\" on GO (the ramp's float says them first)", !after.some((t) => /Low gravity|MOPS\?!/.test(t)) && before.length > 5, after.filter((t) => /gravity|MOPS/.test(t)));
  }
}

// ---------- 4 and 5. the ramp: cone, lure, path, float line ----------
{
  const spy = () => {
    if (!/\/pieces\/ramp\.html/.test(location.pathname)) return;
    const arcs = (window.top.__arcs = []);
    const orig = CanvasRenderingContext2D.prototype.arc;
    CanvasRenderingContext2D.prototype.arc = function (x, y, r, a0, a1, ...rest) { arcs.push([x, y, r, a0, a1]); return orig.call(this, x, y, r, a0, a1, ...rest); };
  };
  const { page, errors } = await open("ramp", spy);
  const step = (dt) => page.evaluate(new Function("dt", `const a = ${API}; if (!a) return null; window.__arcs.length = 0; a.tick(dt); const S = a.S, U = a.U;
    const cone = window.__arcs.filter((c) => Math.abs((c[4] - c[3]) - 1.2) < 1e-6);
    const rv = S.rov, ex = U.ox + U.k * rv.x, ey = U.oy + U.k * (rv.y - 40), ea = rv.f > 0 ? 0.15 : Math.PI - 0.15;
    const c = cone[0];
    const drawnOk = !!c && Math.abs(c[0] - ex) < 0.5 && Math.abs(c[1] - ey) < 0.5 && Math.abs((c[3] + c[4]) / 2 - ea) < 1e-6;
    // an independent test of the whole body: a 9 x 9 grid over Squatch's box against the cone the rules say (world units)
    const ox = rv.x, oy = rv.y - 40, len = ${"a.core.cone ? a.core.cone().len : 130"}, half = 0.6;
    let bodyIn = false; const q = S.sq;
    if (!q.hidden && !q.inBarrel && !q.aboard) for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const px = q.x - 24 + 48 * i / 8, py = q.y - 76 + 76 * j / 8, dx = px - ox, dy = py - oy; if (Math.hypot(dx, dy) > len) continue; let da = Math.atan2(dy, dx) - ea; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; if (Math.abs(da) <= half) bodyIn = true; }
    ${OVERLAP_JS}
    return { step: S.step, rov: rv.state, rx: rv.x, rf: rv.f, gone: rv.gone, drawnOk, bodyIn, hits, catches: S.catches, line: S.lines[0] && S.lines[0].text, floating: S.mo.float > 0, song: S.song, goal: a.core.goal(), inb: S.sq.inBarrel, walk: S.sq.walk, end: S.ending, barrel: a.T_SPOT ? a.T_SPOT.barrel.x : 156, bx: a.T_SPOT ? a.T_SPOT.barrel.x : 156, by: a.T_SPOT ? a.T_SPOT.barrel.y : 484, ry: rv.y };`), dt);
  const click = (id) => page.evaluate(new Function("id", `const a = ${API}; return a && a.click(id);`), id);
  const bubbleHits = [], noCone = new Set(), notSame = new Set(), overlaps = new Set(), bodyHits = [], lines = [], states = new Set();
  let songOn = false, farthest = 1e9, farFromBarrel = 0, coneOnScreen = true, facingAway = true, goatWhileFloat = false, barrelX = 156;
  for (let n = 0; n < 6000; n++) {
    const r = await step(0.05);
    if (!r) break;
    barrelX = r.barrel;
    if (!r.gone) { states.add(r.rov); if (!r.drawnOk) notSame.add(r.rov + "/" + r.step); }
    if (r.hits.length) overlaps.add(r.step + " " + r.hits.join(","));
    if (r.song) songOn = true;
    if (songOn && r.bodyIn) bodyHits.push(r.step);
    if (r.rov === "lured" || r.rov === "puzzled") { farthest = Math.min(farthest, r.rx); if (r.rf !== -1) facingAway = false; if (r.rov === "puzzled") { farFromBarrel = Math.hypot(r.rx - r.bx, r.ry - r.by); if (r.rx - 90 * Math.cos(0.15) < 0 || r.rx - 34 < 0) coneOnScreen = false; } }
    if (r.end) break;
    if (r.line) {
      lines.push(r.line);
      // (Brian, 2026-12-12) the bubble, its name tag and its tail touch nothing the picture is about: the rover, its cone, the ramp, the ship,
      // the barrel, the sign, the other character, the goal's outline; and the bubble is on screen
      const bad = await page.evaluate(new Function(`const a = ${API}; const l = a.core.lineUp(), b = a.U.bubbleRect; if (!l || !b) return ["no bubble"]; const hd = a.headOf(l.who), ko = a.keepOut(l.who), tag = { x: b.x + 16, y: b.y - 24, w: 90, h: 30 };
        const tail = b.y + b.h <= hd.y0 ? { x: hd.x0, y: b.y + b.h, w: hd.x1 - hd.x0, h: hd.y0 - b.y - b.h } : b.y >= hd.y1 ? { x: hd.x0, y: hd.y1, w: hd.x1 - hd.x0, h: b.y - hd.y1 } : null;
        const hit = (r, q) => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y; const out = [];
        const ship = ko.find((q) => q.name === "ship"), inShip = !!ship && hit({ x: hd.x0, y: hd.y0, w: hd.x1 - hd.x0, h: hd.y1 - hd.y0 }, ship); // (a speaker at the ship's door has the ship round him)
        for (const q of ko) { if (inShip && q.name === "ship") continue; if (hit(b, q) || hit(tag, q)) out.push("bubble:" + q.name); if (tail && tail.h > 0 && hit(tail, q)) out.push("tail:" + q.name); }
        if (b.x < 0 || b.x + b.w > a.U.W || b.y < 0) out.push("off screen"); return out;`));
      bubbleHits.push(...bad.map((h) => r.line.slice(0, 24) + " -> " + h));
      if (r.floating && r.line === "I'm goating in space.") goatWhileFloat = true;
      await page.evaluate(new Function(`const a = ${API}; a && a.click("next");`));
      continue;
    }
    if (r.step === "hide" && !r.walk) await click("hide");
    else if (r.step === "sneak" && r.inb && !r.song && r.rov === "guard") await click("sing");
    else if (r.step === "sneak" && r.song && r.goal === "stop") await click("stop");
    else if (r.step === "sneak" && r.inb && r.goal === "board" && r.rov === "puzzled") await click("board");
  }
  g.check("the rover's cone is drawn, and is the cone the rules test, in every state it is there (guard, lured, puzzled, home)", ["guard", "lured", "puzzled", "home"].every((s) => states.has(s)) && notSame.size === 0, { states: [...states], notSame: [...notSame] });
  g.check("the song pulls the rover to a far spot at least two body-widths (130 units) from the barrel, facing away from the ramp, with the rover and its whole cone on screen", farFromBarrel >= 130 && farthest > 60 && coneOnScreen && facingAway, { farthest, farFromBarrel, coneOnScreen, facingAway });
  g.check("after the song starts, no part of Squatch's body is ever inside the cone, and nobody is caught", bodyHits.length === 0 && !lines.some((l) => /Loose rug|WOOKIE/.test(l)), bodyHits);
  g.check("Mops says \"I'm goating in space.\" while he floats away, between \"Whoa. Low gravity.\" and \"MOPS?!\"", goatWhileFloat && JSON.stringify(lines.filter((l) => /gravity|goating|MOPS/.test(l))) === JSON.stringify(["Whoa. Low gravity.", "I'm goating in space.", "MOPS?!"]), lines);
  g.check("ramp: every line's bubble, name tag and tail keep clear of the rover, its cone, the ramp, the ship, the barrel, the sign, the other character and the goal outline, and stay on screen at 390x844", lines.length >= 5 && bubbleHits.length === 0, { n: lines.length, hits: bubbleHits.slice(0, 8) });
  g.check("no two characters' boxes overlap during the ramp scene's walks (Squatch, Mops, the rover)", overlaps.size === 0, [...overlaps]);
  g.check("ramp: no page errors", errors.length === 0, errors);
}

// ---------- 6. the temple and the found scene: nobody walks through anybody ----------
for (const piece of ["temple", "ch3-found"]) {
  const { page, errors } = await open(piece);
  const hits = new Set();
  let dtDone = 0;
  const ticks = piece === "temple" ? 0 : 160;
  for (let n = 0; n < ticks; n++) {
    const r = await page.evaluate(new Function(`const a = ${API}; if (!a) return []; a.tick(0.05); ${OVERLAP_JS} return hits;`));
    r.forEach((h) => hits.add(h));
  }
  if (piece === "temple") {
    // the scripted play (HIDE, SING, both mirrors, the door talk, EXIT) is walked by tests/ch3-temple.mjs; here every tick of it is checked
    const A = (e) => page.evaluate(new Function(`const a = ${API}; return a && (${e});`));
    for (let guard = 0; guard < 700; guard++) {
      const r = await page.evaluate(new Function(`const a = ${API}; if (!a) return null; a.tick(0.05); ${OVERLAP_JS} return { hits, line: !!a.core.lineUp(), goal: a.core.goal(), end: a.S.ending };`));
      if (!r || r.end) break;
      r.hits.forEach((h) => hits.add(h));
      if (r.line) await A("a.click('next')");
      else if (r.goal) await A(`a.click(${JSON.stringify(r.goal)})`);
    }
  }
  g.check(`${piece}: no two characters' boxes overlap during the scripted play`, hits.size === 0, [...hits]);
  g.check(`${piece}: no page errors`, errors.length === 0, errors);
}

// ---------- 8. riddles: Zip's bubble sits over Zip and covers nobody else (Chapter 1's bubble rule, Brian 2026-12-12) ----------
{
  const { page } = await open("zipriddles");
  await page.waitForFunction(() => { const f = document.getElementById("ssq-piece"); return !!(f && f.contentWindow && f.contentWindow.__zr); }, { timeout: 8000 });
  const res = await page.evaluate(() => {
    const w = document.getElementById("ssq-piece").contentWindow, z = w.__zr;
    z.manual(true);
    const W3 = w.eval("WORDS"), ZP = w.eval("ZR_PAD");
    const texts = [];
    w.eval("RIDDLES").forEach((r) => { texts.push({ who: "zip", text: r.q }); r.right && texts.push({ who: "zip", text: r.right }); texts.push({ who: "zip", text: W3.wrong[0].replace("{a}", r.show) }); });
    W3.intro.forEach((b) => texts.push(b));
    ["echoPre", "echoRight", "echoWrong", "echoTimeout"].forEach((k) => texts.push({ who: "zip", text: W3[k] }));
    W3.right.concat(W3.rightTyped, W3.timeout.map((t) => t.replace("{a}", "A book"))).forEach((t) => texts.push({ who: "zip", text: t }));
    const sx = z.sx, sy = z.sy, SPOT = z.SPOT, s = z.L.s;
    const box = (x0, y0, x1, y1) => ({ x0: sx(x0), y0: sy(y0), x1: sx(x1), y1: sy(y1) });
    const things = {
      squatch: box(SPOT.sq.x - 24, SPOT.sq.y - 76, SPOT.sq.x + 24, SPOT.sq.y),
      mops: box(SPOT.mops.x + 6 - 30, SPOT.mops.y - 80, SPOT.mops.x + 6 + 30, SPOT.mops.y),
      "Zip's face": z.headBox("zip"),
      barrels: box(SPOT.counter.x - 64, SPOT.counter.y - 80, SPOT.counter.x + 64, SPOT.counter.y),
      sign: box(2, ZP.stand.y, 184, ZP.stand.y + ZP.stand.h + 20),
      ship: box(ZP.shipBox.x, ZP.shipBox.y, ZP.shipBox.x + ZP.shipBox.w, ZP.shipBox.y + ZP.shipBox.h),
    };
    const out = [];
    for (const t of texts) {
      z.U.card = null; z.U.bubble = t; z.step(0.001, 1);
      const b = z.U.lastBubble, tag = { x: b.x + 16, y: b.y - 24, w: 70, h: 30 };
      const hit = [];
      for (const [k, q] of Object.entries(things)) {
        if (t.who === "mops" && k === "mops") continue; // (his own bubble sits above his head; the check below covers the face)
        const ov = (r) => r.x < q.x1 && r.x + r.w > q.x0 && r.y < q.y1 && r.y + r.h > q.y0;
        if (ov(b) || ov(tag)) hit.push(k);
      }
      const W = z.L.scene.w;
      if (b.x < 0 || b.x + b.w > W || b.y < 0) hit.push("off screen");
      if (hit.length) out.push({ text: t.text.slice(0, 30), who: t.who, hit });
    }
    return { n: texts.length, bad: out };
  });
  g.check(`riddles: every bubble (${res.n} lines) clears Squatch, Mops, Zip's face, the barrels, the sign and the ship, and stays on screen at 390x844`, res.n > 40 && res.bad.length === 0, res.bad.slice(0, 5));
}

// ---------- 6. the ship is fully inside the picture on every Chapter 3 screen ----------
for (const [piece, expr, W] of [
  ["ch3-found", "SPOT.ship", 400], ["ramp", "SHIP", 400], ["roperescue", "RR_PAD.ship", 400], ["zipriddles", "ZR_PAD.ship", 400],
]) {
  const { page } = await open(piece);
  const hull = await page.evaluate(new Function("expr", `try { const w = document.getElementById("ssq-piece").contentWindow; const s = w.eval(expr); return w.c3ShipGeom(s.cx, s.cy, s.k, s.ramp, s.slant); } catch (e) { return null; }`), expr);
  g.check(`${piece}: the ship (hull and ramp foot) is fully inside 0..${W}`, !!hull && hull.hull.x0 >= 0 && hull.hull.x1 <= W && hull.rampFoot.x - hull.rampFoot.half >= 0 && hull.rampFoot.x + hull.rampFoot.half <= W, hull);
}
await g.finish("ch3-story-fixes");
