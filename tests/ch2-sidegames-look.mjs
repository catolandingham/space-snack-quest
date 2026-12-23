/**
 * Chapter 2's side games and the boarding scene: how they look (the 2026-12-23 review pass). Each page is opened inside the game,
 * so Squatch, Mops and the crate are the game's own drawings, and sizes and places are read from their pixels (look-measure.mjs).
 *   SSQ_SHOTS=<folder> node tests/ch2-sidegames-look.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep } from "./game-page.mjs";
import { installMeasure, overlap } from "./look-measure.mjs";

const g = await startGame({ port: 9181, name: "ch2-sidegames-look" });
const SHOTS = process.env.SSQ_SHOTS || "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const SIZES = [[390, 844], [390, 640], [844, 390]];
const errors = [];

async function open(id, W, H) {
  const { ctx, page } = await g.open("?piece=" + id, { width: W, height: H });
  page.on("pageerror", (e) => errors.push(id + ": " + e.message));
  await page.waitForFunction(() => { const f = document.getElementById("ssq-piece"), c = f && f.contentWindow.document.querySelector("canvas"); return !!(c && c.__pieceApi); }, { timeout: 20000 });
  await page.evaluate(`window.__pw = document.getElementById("ssq-piece").contentWindow; (${installMeasure})(window.__pw, ["drawSquatch", "drawMops", "drawRusty", "drawZipShip", "drawPkCrate", "drawPumpBot"])`);
  return {
    ctx, page,
    P: (f, a) => page.evaluate(`(${f})(window.__pw, window.__pw.document.querySelector("canvas"), ${JSON.stringify(a ?? null)})`),
    drawn: () => page.evaluate(() => window.__pw.__drawnNow()),
    shot: async (n) => SHOTS && writeFileSync(join(SHOTS, `${id}-${n}-${W}x${H}.png`), await page.screenshot()),
    // share of a box's pixels near a colour
    share: (b, rgb, tol = 10) => page.evaluate((b, rgb, tol) => {
      const cv = window.__pw.document.querySelector("canvas"), r = cv.getBoundingClientRect(), q = cv.width / r.width, w = Math.max(1, Math.round(b.w * q)), h = Math.max(1, Math.round(b.h * q));
      const d = cv.getContext("2d").getImageData(Math.round((b.x - r.left) * q), Math.round((b.y - r.top) * q), w, h).data;
      let n = 0; for (let i = 0; i < d.length; i += 4) if (rgb.every((v, k) => Math.abs(d[i + k] - v) <= tol)) n++;
      return n / (w * h);
    }, b, rgb, tol),
  };
}
const under = (bub, b) => Math.max(overlap(bub, b), overlap(bub.tag, b)); // (the bubble and its name tag)
const GREEN = [43, 196, 138], WHITE = [255, 255, 255], RED = [229, 83, 61], GOLD = [255, 207, 51];
// the end card's two buttons: the way on is green, PLAY AGAIN is white (read just inside each button's left half, off its words)
async function endCard(at, o, again, back) {
  const side = (b) => ({ x: b.x + b.h / 2, y: b.y + 8, w: b.w - b.h, h: 5 });
  g.check(`${at}: on the end card BACK TO THE STORY is the green button`, (await o.share(side(back), GREEN)) > 0.95, await o.share(side(back), GREEN));
  g.check(`${at}: and PLAY AGAIN is white`, (await o.share(side(again), WHITE)) > 0.95, await o.share(side(again), WHITE));
}

for (const [W, H] of SIZES) {
  const tall = H === 844;
  // ---- Dodge Rusty
  {
    const at = `Dodge Rusty at ${W}x${H}`, o = await open("dodgerusty", W, H), press = async (id) => { const b = await o.P("(w, c, id) => { const b = c.__dr._S.buttons.find((b) => b.id === id); return { x: b.x, y: b.y, w: b.w, h: b.h }; }", id); await o.page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await sleep(180); return b; };
    const S = (f, a) => o.P(`(w, c, a) => { const S = c.__dr._S; return (${f})(S, c.__dr, a); }`, a);
    await press("next"); await press("go"); await sleep(1600);
    const field = await S("(S, d) => ({ y0: d._toScreen(0, 0).y, y1: d._toScreen(0, 720).y })");
    let l = await o.drawn();
    const sq = l.filter((d) => d.fn === "drawSquatch" && d.args[3] !== "ball").sort((a, b) => b.h - a.h)[0];
    g.check(`${at}: Squatch is at least a tenth of the lot's height`, sq.h >= (field.y1 - field.y0) * 0.1, { h: sq.h, field });
    const ru = l.find((d) => d.fn === "drawRusty");
    const cap = { x: ru.x0, y: ru.y0, w: ru.w, h: ru.h * 0.16 };
    g.check(`${at}: Rusty's cap is red, as in the lot`, (await o.share(cap, RED)) > 0.2 && (await o.share(cap, [89, 101, 125])) < 0.01, { red: await o.share(cap, RED), grey: await o.share(cap, [89, 101, 125]) });
    // ROLL UP: no ball behind the words
    const b = await S("(S) => { const b = S.buttons.find((b) => b.id === 'ball'); return { x: b.x, y: b.y, w: b.w, h: b.h }; }");
    const ball = l.find((d) => d.fn === "drawSquatch" && d.args[3] === "ball");
    g.check(`${at}: the words ROLL UP stand under the ball, not across it`, !!ball && ball.y1 <= b.y + b.h - 21 && ball.y0 >= b.y + 1, { ball, b });
    await o.shot("24-rollup");
    // the goal: Squatch's own crate (Chapter 1's drawing, handed over by piece-host.js), with the outline round it
    const goalCrate = async (where) => {
      const l = await o.drawn(), c = l.filter((d) => d.fn === "drawPkCrate"), s = l.find((d) => d.fn === "drawSquatch" && d.args[3] !== "ball");
      g.check(`${at}: ${where}'s goal is the handed-over crate, drawn once`, c.length === 1, l.map((d) => d.fn));
      if (c[0]) g.check(`${at}: ${where}'s crate is whole on the lot and big enough for Squatch to fit inside`, c[0].h >= s.h && c[0].w >= s.w && c[0].y0 >= field.y0, { c: c[0], s, field });
      return c[0];
    };
    for (const n of [0, 1]) {
      if (n) { await S("(S) => { S.sq.x = 350; S.sq.y = 76; S.sq.path = []; }"); await o.page.waitForFunction(() => { const S = window.__pw.document.querySelector("canvas").__dr._S; return S.stretch === 1 && S.state === "play"; }, { timeout: 8000 }); await sleep(200); }
      const e = await S("(S, d, n) => { const x = [{ x: 292, y: 18, w: 116, h: 64 }, { x: 12, y: 18, w: 116, h: 64 }][n], a = d._toScreen(x.x, x.y), b = d._toScreen(x.x + x.w, x.y + x.h); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; }", n);
      const c = await goalCrate(`stretch ${n + 1}`), pad = c && { x: c.x0 - 5, y: c.y0 - 5, w: c.w + 10, h: c.h + 10 };
      if (!c) continue;
      g.check(`${at}: stretch ${n + 1}'s crate stands at the exit`, overlap(c, { x0: e.x, y0: e.y, x1: e.x + e.w, y1: e.y + e.h }) > 0.8, { c, e });
      const line = await o.share(pad, GOLD, 25);
      g.check(`${at}: and the yellow outline is round it`, line > 0.01 && line < 0.2, line);
      await o.shot("07-goal" + (n + 1));
    }
    // the end: Rusty was right on him when he reached the crate
    await S("(S) => { S.sq.x = 70; S.sq.y = 76; S.sq.path = []; }");
    await o.page.waitForFunction(() => { const S = window.__pw.document.querySelector("canvas").__dr._S; return S.stretch === 2 && S.state === "play"; }, { timeout: 8000 });
    await sleep(200);
    await goalCrate("stretch 3");
    await o.shot("07-goal3");
    await S("(S) => { S.sq.x = 204; S.sq.y = 206; S.sq.path = []; S.rusty.x = 196; S.rusty.y = 262; S.rusty.face = -1; }");
    await o.page.waitForFunction(() => window.__pw.document.querySelector("canvas").__dr._S.state === "won", { timeout: 5000 });
    await sleep(900);
    for (const step of [0, 2]) {
      l = await o.drawn();
      const s = l.find((d) => d.fn === "drawSquatch"), r = l.find((d) => d.fn === "drawRusty"), m = l.find((d) => d.fn === "drawMops"), bub = l.find((d) => d.fn === "bubble");
      const sign = await S("(S, d) => { const a = d._toScreen(70, 8), b = d._toScreen(350, 48); return { x0: a.x, y0: a.y, x1: b.x, y1: b.y }; }");
      g.check(`${at}: at the end (line ${step ? 2 : 1}) Rusty does not stand on Squatch`, overlap(s, r) === 0, { s, r });
      g.check(`${at}: the bubble covers neither the diner's sign nor anyone's face`, !!bub && under(bub, sign) === 0 && under(bub, s) < 0.02 && under(bub, r) < 0.02 && under(bub, m) < 0.02, { bub, sign, s, r, m });
      await o.shot("25-end" + step);
      await press("next");
    }
    const [again, back] = [await S("(S) => { const { fn, ...b } = S.buttons.find((b) => b.id === 'again'); return b; }"), await S("(S) => { const { fn, ...b } = S.buttons.find((b) => b.id === 'back'); return b; }")];
    await sleep(200);
    await endCard(at, o, again, back);
    await o.shot("34-card");
    await o.ctx.close();
  }
  // ---- the pump bell
  {
    const at = `the pump bell at ${W}x${H}`, o = await open("pumpbell", W, H), A = (f) => o.P(`(w, c) => (${f})(c.__pieceApi)`);
    const fieldH = await A("(a) => 640 * a.L.s");
    const first = await o.drawn();
    const sign = await A("(a) => ({ x0: a.L.ox + 56 * a.L.s, y0: a.L.oy + 484 * a.L.s, x1: a.L.ox + 184 * a.L.s, y1: a.L.oy + 528 * a.L.s })"), bub = first.find((d) => d.fn === "bubble"), mops = first.find((d) => d.fn === "drawMops");
    g.check(`${at}: Mops's first bubble is by him, on the lot`, !!bub && under(bub, sign) === 0 && Math.abs(bub.y1 - mops.y0) < 90, { bub, mops });
    await o.shot("09-intro");
    g.check(`${at}: the crate is Chapter 1's own drawing`, first.filter((d) => d.fn === "drawPkCrate").length === 1, first.map((d) => d.fn));
    // out in the open, half way to the tyres
    await A("(a) => { a.U.bubble = null; a.S.phase = 'play'; a.manual(true); a.step(0.01, 1); Object.assign(a.S.sq, { state: 'dash', p: 0.8, fx: 292, fy: 606, tx: 214, ty: 460, x: 230, y: 489 }); }");
    const l = await (async () => { const p = o.drawn(); await A("(a) => a.step(0, 1)"); return p; })();
    const sq = l.find((d) => d.fn === "drawSquatch");
    g.check(`${at}: Squatch is at least a tenth of the field's height`, !!sq && sq.h >= fieldH * 0.1, { h: sq && sq.h, fieldH });
    await o.shot("size-dash");
    await A("(a) => { a.S.phase = 'won'; a.U.card = 'won'; a.step(0, 1); }"); await sleep(200);
    const btns = await A("(a) => a.U.buttons.map(({ id, x, y, w, h }) => ({ id, x, y, w, h }))");
    await endCard(at, o, btns.find((b) => b.id === "again"), btns.find((b) => b.id === "back"));
    await o.shot("34-card");
    await o.ctx.close();
  }
  // ---- Dish Rush (its end card)
  {
    const at = `Dish Rush at ${W}x${H}`, o = await open("dishrush", W, H), A = (f) => o.P(`(w, c) => (${f})(c.__pieceApi, w)`);
    await A("(a, w) => { const S = a.state(); S.phase = 'play'; w.drOver(S, true, 'dishes'); }");
    await o.page.waitForFunction(() => window.__pw.document.querySelector("canvas").__pieceApi.ui.endAt > 0, { timeout: 5000 });
    await A("(a) => { a.ui.endAt = 0.001; }"); await sleep(400);
    const c = await A("(a) => { const c = a.endCard(); return { again: c.again, back: c.back }; }");
    await endCard(at, o, c.again, c.back);
    await o.shot("34-card");
    await o.ctx.close();
  }
  // ---- boarding Zip's ship
  {
    const at = `boarding at ${W}x${H}`, o = await open("zip-ride", W, H);
    const st = () => o.P("(w, c) => { const z = c.__zip; return { step: z.step, sign: z.sign, heads: z.heads, walk: z.walk }; }");
    const skip = () => o.P("(w) => { const b = w.document.getElementById('skip'), r = b.getBoundingClientRect(), s = w.getComputedStyle(b); return { hidden: b.hidden, x: r.left, y: r.top, w: r.width, h: r.height, right: w.innerWidth - r.right, bg: s.backgroundColor }; }");
    g.check(`${at}: SKIP is not up at the start`, (await skip()).hidden === true);
    for (const step of ["line", "board", "phobos", "mars"]) {
      await sleep(step === "phobos" ? 1200 : 250);
      const l = await o.drawn(), s = await st(), sq = l.find((d) => d.fn === "drawSquatch"), m = l.find((d) => d.fn === "drawMops"), ship = l.filter((d) => d.fn === "drawZipShip"), bub = l.find((d) => d.fn === "bubble");
      g.check(`${at}, ${step}: the ship is Zip's one drawing, large in the picture`, s.step === step && ship.length === 1 && ship[0].h > H * 0.25, { step: s.step, ship });
      g.check(`${at}, ${step}: Squatch and Mops stand apart`, overlap(sq, m) === 0, { sq, m });
      g.check(`${at}, ${step}: both are at least a tenth of the picture's height`, sq.h >= H * 0.1 && m.h >= H * 0.1, { sq: sq.h, m: m.h });
      g.check(`${at}, ${step}: a bubble is up only when someone talks`, !!bub === (step !== "board"));
      if (bub) {
        const who = step === "phobos" ? sq : m, other = who === m ? sq : m;
        g.check(`${at}, ${step}: the bubble covers no sign, face or person`, under(bub, s.sign) === 0 && under(bub, other) < 0.02 && under(bub, s.heads.sq) === 0 && under(bub, s.heads.mops) === 0 && under(bub, who) < 0.05, { bub, sign: s.sign, sq, m });
        g.check(`${at}, ${step}: the bubble sits just above the speaker`, bub.y1 <= who.y0 + who.h * 0.25 && who.y0 - bub.y1 < 60, { bub, who });
      }
      if (tall) { // the picture is not two thirds one plain colour
        const most = await o.P("(w, c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = {}; let top = 0; for (let i = 0; i < d.length; i += 16) { const k = d[i] + ',' + d[i + 1] + ',' + d[i + 2]; n[k] = (n[k] || 0) + 1; if (n[k] > top) top = n[k]; } return top / (d.length / 16); }");
        g.check(`${at}, ${step}: no one plain colour fills half the picture`, most < 0.5, most);
      }
      await o.shot("01-" + step);
      if (step === "line") {
        await o.page.waitForFunction(() => !window.__pw.document.getElementById("skip").hidden, { timeout: 5000 });
        const k = await skip();
        g.check(`${at}: SKIP comes up white in the top right corner, 44 px`, k.right <= 8 && k.y <= 8 && k.h >= 44 && k.w >= 44 && k.bg === "rgb(255, 255, 255)", k);
      }
      await o.P("(w, c, id) => w.document.getElementById(id).click()", step === "board" ? "board" : "next");
    }
    await o.ctx.close();
  }
}
g.check("no page errors", errors.length === 0, errors);
await g.finish("ch2-sidegames-look");
