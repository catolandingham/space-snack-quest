/**
 * SKIP in the scenes built as pages (CLAUDE.md "Conventions": a scene that can be skipped uses the game's SKIP button and
 * its rule, src/modules/skip.js: up 3 s in, white, top right, never one of its own).
 * The eight pages: pieces/ch3-pad.html (its three parts), ch3-depot.html, searchlight.html, ch4-stand.html, ch4-slip.html,
 * ch4-house.html, reunion.html and theend.html. Each is opened in the game (?piece=) on a phone held upright and on its side.
 *   - no SKIP for the first 3 seconds: no button, no word "SKIP" drawn anywhere, and a press does nothing,
 *   - then the button is there: 44 px high, 6 px in from the top right corner, white with dark words, "SKIP · scene"
 *     (the words, the place and the look of the ship rides' SKIP: ship/leg1.html),
 *   - nothing called SKIP is ever drawn in the bottom left corner, or anywhere but on that button,
 *   - the button covers no other button, bubble, label, sign or goal words, at the start and through a short play,
 *   - on narrow and short phones (390x640, 375x667, 360x740) it is in the same place 3 s in and covers no button, bubble,
 *     label, goal words or painted words of any kind (the stand's roof, the dock's gate doors and the board of the depot's
 *     FUR TEST sign are scenery: a corner of them may pass under the button's corner, as scenery does on the ship rides; the
 *     words on them stay clear), and the depot's FUR TEST sign is whole on the wall and never where Mops waits by the door.
 *     Not checked: phones narrower than 360 px (at 320x568 the depot's wall has no free place: the button covers the end of
 *     "FUR TEST:"; the banner and the goal words are already cut off at that width).
 *   - a real tap on it does what SKIP did before: the scene ends as skipped (the ending: its pictures go to the tally),
 *   - the four older mini-games keep their own SKIP (they are live as they are): their files are not touched by this rule.
 * With SHOTS=<dir>, saves a 390 by 844 picture of each page with the button showing.
 *   node tests/scene-skip.mjs
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startGame, sleep } from "./game-page.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { SKIP } = await import(pathToFileURL(join(root, "src", "modules", "skip.js")).href);
const LABEL = "SKIP \u00b7 scene";
const SHOTS = process.env.SHOTS || "";
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true }, SIDE = { width: 844, height: 390, isMobile: true, hasTouch: true };

// piece id, the page's file, its test hook, and (ch3-pad) the part to open
const SCENES = [
  { id: "ch3-pad", file: "ch3-pad.html", hook: "__tp", part: "found" },
  { id: "ch3-pad", file: "ch3-pad.html", hook: "__tp", part: "song" },
  { id: "ch3-pad", file: "ch3-pad.html", hook: "__tp", part: "board" },
  { id: "ch3-depot", file: "ch3-depot.html", hook: "__tp" },
  { id: "searchlight", file: "searchlight.html", hook: "__sl" },
  { id: "ch4-stand", file: "ch4-stand.html", hook: "__st" },
  { id: "ch4-slip", file: "ch4-slip.html", hook: "__vn" },
  { id: "ch4-house", file: "ch4-house.html", hook: "__hs" },
  { id: "ch4-reunion", file: "reunion.html", hook: "__ru" },
  { id: "ch4-end", file: "theend.html", hook: "__te" },
];
const nameOf = (s) => s.file.replace(".html", "") + (s.part && s.part !== "found" ? " (" + s.part + ")" : "");

const g = await startGame({ port: 9287, name: "scene-skip" });

// ---------- the pages' own words, and the files this rule leaves alone ----------
g.check("the game's rule is 3 seconds and a 44 px target", SKIP.after === 3 && SKIP.target === 44, SKIP);
for (const file of [...new Set(SCENES.map((s) => s.file))]) {
  const src = readFileSync(join(root, "pieces", file), "utf8");
  g.check(`${file}: its SKIP words are "${LABEL}", drawn with the shared top-right button and no other`, src.includes(`skip: "${LABEL}"`) && /ssDrawSkip\(ctx, \w, WORDS\.skip\)/.test(src) && !/ssDrawWhiteButton\(ctx, \w, WORDS\.skip/.test(src));
}
g.check("the ship rides' cutscene uses the same words", readFileSync(join(root, "ship", "leg1.html"), "utf8").includes(`skipScene: "${LABEL}"`));

// Every word with "skip" in it that a scene page draws, with where it was drawn (screen px), and what the page hands back.
const spy = (page) =>
  page.evaluateOnNewDocument(() => {
    if (!/\/pieces\/[\w-]+\.html/.test(location.pathname)) return;
    const words = (window.top.__skipWords = []);
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, x, y, ...r) {
      // (while a check asks for them: every word's box on the screen, to see that the button covers no painted words)
      if (window.top.__allWords && window.top.__allWords.length < 4000 && String(t).trim()) {
        const m = this.getTransform(), s = this.canvas.width / Math.max(1, this.canvas.getBoundingClientRect().width), px = parseFloat((/(\d+(?:\.\d+)?)px/.exec(this.font) || [0, 10])[1]);
        const w = this.measureText(String(t)).width, ax = this.textAlign === "center" ? x - w / 2 : this.textAlign === "right" || this.textAlign === "end" ? x - w : x;
        const ay = this.textBaseline === "middle" ? y - px * 0.4 : this.textBaseline === "top" || this.textBaseline === "hanging" ? y : y - px * 0.75;
        const k = Math.hypot(m.a, m.b), turned = Math.abs(m.b) > 0.2 * k; // (words drawn at a tilt get a square box round their middle)
        const cx = (m.a * (ax + w / 2) + m.c * (ay + px * 0.4) + m.e) / s, cy = (m.b * (ax + w / 2) + m.d * (ay + px * 0.4) + m.f) / s, bw = (w * k) / s, bh = (px * 0.8 * k) / s, side = Math.max(bw, bh);
        window.top.__allWords.push({ t: String(t), x: cx - (turned ? side : bw) / 2, y: cy - (turned ? side : bh) / 2, w: turned ? side : bw, h: turned ? side : bh, alpha: this.globalAlpha });
      }
      if (/skip/i.test(String(t)) && words.length < 20000) {
        const m = this.getTransform(), s = this.canvas.width / Math.max(1, this.canvas.getBoundingClientRect().width);
        words.push({ t: String(t), x: (m.a * x + m.c * y + m.e) / s, y: (m.b * x + m.d * y + m.f) / s, ink: String(this.fillStyle) });
      }
      return orig.call(this, t, x, y, ...r);
    };
    document.addEventListener("DOMContentLoaded", () => {
      const start = window.startPiece;
      window.startPiece = (canvas, o) => start(canvas, { ...o, onEnd: (res) => { window.top.__sceneResult = res; o.onEnd(res); } });
    });
  });
const inPiece = (page, hook, expr) => page.evaluate(new Function("hook", `const f = document.getElementById("ssq-piece"); const w = f && f.contentWindow; const a = w && w[hook]; return (${expr});`), hook);

async function openScene(s, view, tries = 3) {
  const own = !s.part || s.part === "found";
  const { page, errors, ctx } = await g.open(own ? "?piece=" + s.id : "?ch=1", view, spy);
  // (a part of the pad page other than its first: opened the way the story opens it, through the bridge)
  if (!own) await page.evaluate((id, part) => window.SSQ.startPiece(id, { part, won: true, onEnd: () => {} }), s.id, s.part);
  await page.waitForFunction((hook) => { const f = document.getElementById("ssq-piece"); return !!(f && f.contentWindow && f.contentWindow[hook] && f.contentWindow[hook].U.W); }, { timeout: 15000 }, s.hook);
  // On a busy machine Chrome can start the scene's frame without the spy in it (seen 3 times in 360 openings). With no spy there is
  // nothing to look with, so open the scene again; three misses in a row is a failure.
  if (!(await page.evaluate(() => !!window.__skipWords))) {
    if (tries <= 1) throw new Error(`${nameOf(s)}: the test's spy never got into the scene's frame`);
    await ctx.close();
    return openScene(s, view, tries - 1);
  }
  return { page, errors, ctx };
}
const state = (page, hook) => inPiece(page, hook, `a ? { t: a.S.t, W: a.U.W, H: a.U.H, skip: a.U.buttons.find((b) => b.id === "skip") || null } : null`);
// everything else the page says it has on screen now: buttons, the bubble, labels, the goal words, signs
const others = (page, hook) => inPiece(page, hook, `(() => {
  const out = [], add = (name, r) => r && r.w > 0 && r.h > 0 && out.push({ name, x: r.x, y: r.y, w: r.w, h: r.h });
  for (const b of a.U.buttons) if (b.id !== "skip") add("button " + b.id, b);
  add("bubble", a.U.bubbleRect || a.U.bubble); add("goal words", a.U.chipRect); add("label", a.U.label);
  for (const k in a.U.labels || {}) add("label " + k, a.U.labels[k]);
  if (typeof a.labels === "function") { const l = a.labels(); for (const k in l) add("label " + k, l[k]); }
  if (typeof a.mustShow === "function") for (const q of a.mustShow()) if (/banner|sign|label/.test(q.name)) add(q.name, q);
  if (typeof a.keepOut === "function") for (const q of a.keepOut("")) add("sign " + (q.name || ""), q);
  return out; })()`);
const hit = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
// The words painted on the screen now (signs, stamps, names, lines), each with its box, read over a few frames.
const paintedWords = async (page) => { await page.evaluate(() => { window.__allWords = []; }); await sleep(250); return page.evaluate(() => { const w = window.__allWords; window.__allWords = null; return w.filter((q) => q.alpha > 0.05); }); };
// Three of the shapes a page lists are scenery, not words: the stand's roof, the dock's gate doors and the board of the depot's FUR TEST sign. On a
// narrow or short phone the button's corner may sit over a corner of them, as the ship rides' SKIP sits over their scenery; the words on them stay clear.
const SCENERY = ["sign roof", "sign gate", "test sign"];
const pixel = (page, x, y) => page.evaluate((x, y) => { const c = document.getElementById("ssq-piece").contentWindow.document.querySelector("canvas"), s = c.width / c.getBoundingClientRect().width; return [...c.getContext("2d").getImageData(Math.round(x * s), Math.round(y * s), 1, 1).data]; }, x, y);

for (const view of [PHONE, SIDE]) {
  const size = `${view.width}x${view.height}`;
  for (const s of SCENES) {
    if (view === SIDE && s.part && s.part !== "found") continue; // (the pad's other parts are the same page: upright is enough)
    const at = `${nameOf(s)} ${size}`, { page, errors, ctx } = await openScene(s, view);
    // ---- the first 3 seconds: nothing ----
    const samples = [];
    let early = null;
    for (let i = 0; i < 400; i++) {
      const st = await state(page, s.hook);
      if (!st) break;
      samples.push(st);
      if (early === null && st.t > 1 && st.t < 2.5) early = await inPiece(page, s.hook, `[a.click("skip"), !!document.getElementById("ssq-piece")]`);
      if (st.t >= SKIP.after + 0.4) break;
      await sleep(40);
    }
    const before = samples.filter((q) => q.t < SKIP.after - 0.05), after = samples.filter((q) => q.t >= SKIP.after + 0.1);
    const wordsEarly = await page.evaluate(() => window.__skipWords.length);
    g.check(`${at}: no SKIP button in the first 3 seconds (${before.length} looks)`, before.length >= 10 && before.every((q) => !q.skip), before.filter((q) => q.skip).map((q) => q.t));
    g.check(`${at}: a press before it is up does nothing`, !!early && early[0] === false && early[1] === true, early);
    g.check(`${at}: the button is up 3 seconds in`, after.length >= 1 && after.every((q) => !!q.skip), after.map((q) => [q.t, !!q.skip]));
    const st = samples[samples.length - 1], r = st && st.skip;
    if (!r || !(await page.evaluate(() => !!document.getElementById("ssq-piece")))) { g.check(`${at}: the page is still open with its button up, so it can be measured`, false, st); await ctx.close(); continue; }
    // ---- where it is and how it looks ----
    g.check(`${at}: it sits in the top right corner, 6 px in, 44 px high, at least 44 wide`, r.y === 6 && Math.abs(r.x + r.w - (st.W - 6)) < 0.01 && r.h === SKIP.target && r.w >= SKIP.target && r.x > st.W / 2, r);
    const words = await page.evaluate(() => window.__skipWords.slice());
    const stray = words.filter((w) => w.t !== "SKIP \u00b7 scene" || !(w.x > r.x && w.x < r.x + r.w && w.y > r.y && w.y < r.y + r.h));
    g.check(`${at}: its words are "${LABEL}", dark, and drawn only after 3 seconds`, words.length > 0 && wordsEarly <= words.length && words.every((w) => w.t === LABEL && /^#1e2430$/i.test(w.ink)) && (await page.evaluate(() => window.__skipWords.length)) > 0 && before.length > 0, words.slice(0, 2));
    g.check(`${at}: nothing called SKIP is drawn at the bottom left, or anywhere off the button`, stray.length === 0 && !words.some((w) => w.x < st.W / 2 && w.y > st.H / 2), stray.slice(0, 3));
    const white = [await pixel(page, r.x + 7, r.y + r.h / 2), await pixel(page, r.x + r.w - 7, r.y + r.h / 2), await pixel(page, r.x + r.w / 2, r.y + 6)];
    g.check(`${at}: the button is white`, white.every((p) => p[0] === 255 && p[1] === 255 && p[2] === 255 && p[3] === 255), white);
    const edge = await pixel(page, r.x + r.w / 2, r.y + 1);
    g.check(`${at}: with the game's dark edge (never yellow)`, edge[0] < 90 && edge[1] < 90 && edge[2] < 110, edge);
    // ---- it covers nothing ----
    let cover = (await others(page, s.hook)).filter((q) => hit(r, q)).map((q) => q.name);
    g.check(`${at}: it covers no button, bubble, label, sign or goal words`, cover.length === 0, cover);
    if (SHOTS && view === PHONE) await page.screenshot({ path: join(SHOTS, `skip-${nameOf(s).replace(/[ ()]/g, "")}-${size}.png`) });
    // ---- a real tap does what SKIP did ----
    await page.evaluate(() => (window.__sceneResult = undefined));
    await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2);
    await sleep(350);
    if (s.id === "ch4-end") {
      const te = await inPiece(page, s.hook, `a ? { step: a.step(), skip: !!a.rects().skip, skipped: a.S.skipped } : null`);
      g.check(`${at}: a tap on it goes straight to the tally, and SKIP is gone from there on`, !!te && te.step === "tally" && te.skipped === true && te.skip === false, te);
      await sleep(SKIP.after * 1000 + 300);
      g.check(`${at}: no SKIP comes back on the score card`, (await inPiece(page, s.hook, `a ? !a.rects().skip : null`)) === true);
    } else {
      const res = await page.evaluate(() => ({ res: window.__sceneResult || null, gone: !document.getElementById("ssq-piece") }));
      g.check(`${at}: a tap on it ends the scene as skipped, and the page closes`, !!res.res && res.res.skipped === true && res.res.passed === true && res.gone, res);
    }
    g.check(`${at}: no page errors`, errors.length === 0, errors);
    await ctx.close();
  }
}

// ---------- other phones (the page's own clock runs to 3 s): the same place, and on no sign, on narrow and short screens ----------
for (const view of [{ width: 390, height: 640 }, { width: 375, height: 667 }, { width: 360, height: 740 }]) {
  const size = `${view.width}x${view.height}`, bad = [];
  for (const s of SCENES.filter((q) => !q.part || q.part === "found")) {
    const { page, errors, ctx } = await openScene(s, { ...view, isMobile: true, hasTouch: true });
    const none = await inPiece(page, s.hook, `(() => { while (a.S.t < 2.9) a.tick(0.05); return !a.U.buttons.some((b) => b.id === "skip"); })()`);
    const st = await inPiece(page, s.hook, `(() => { while (a.S.t < 3.05) a.tick(0.05); return { W: a.U.W, skip: a.U.buttons.find((b) => b.id === "skip") || null }; })()`), r = st.skip;
    if (!none) bad.push(nameOf(s) + ": up before 3 s");
    if (!r || r.y !== 6 || Math.abs(r.x + r.w - (st.W - 6)) > 0.01 || r.h !== SKIP.target) bad.push(nameOf(s) + ": not in its place " + JSON.stringify(r));
    else {
      for (const q of await others(page, s.hook)) if (hit(r, q) && !SCENERY.includes(q.name)) bad.push(nameOf(s) + ": on " + q.name);
      const words = await paintedWords(page);
      if (!words.some((q) => q.t === LABEL)) bad.push(nameOf(s) + ": its words were not read");
      for (const q of words) if (q.t !== LABEL && hit(r, q)) bad.push(nameOf(s) + ': on the words "' + q.t + '"');
    }
    if (s.id === "ch3-depot") { // the FUR TEST sign is whole and on the wall, and Mops, where he waits by the door (216, 208; 92 high), is not over it
      const sign = await inPiece(page, s.hook, `(() => { const t = a.mustShow().find((q) => q.name === "test sign"), d = a.goalRect({ id: "go" }); return { t, floor: d.y + d.h, W: a.U.W, mopsTop: a.toScreen(216, 208 - 92).y }; })()`);
      if (!(sign.t.x >= 0 && sign.t.x + sign.t.w <= sign.W && sign.t.y >= 0 && sign.t.y + sign.t.h < sign.floor)) bad.push("depot: the FUR TEST sign is not whole on the wall " + JSON.stringify(sign));
      if (sign.t.y + sign.t.h > sign.mopsTop + 0.01) bad.push("depot: the FUR TEST sign hangs down onto Mops where he waits " + JSON.stringify(sign));
      if (r && Math.max(0, Math.min(r.x + r.w, sign.t.x + sign.t.w) - Math.max(r.x, sign.t.x)) > 16 && Math.max(0, Math.min(r.y + r.h, sign.t.y + sign.t.h) - Math.max(r.y, sign.t.y)) > 4) bad.push("depot: more than a corner of the FUR TEST sign is under the button " + JSON.stringify(sign.t));
    }
    if (errors.length) bad.push(nameOf(s) + ": page errors " + errors.join("; "));
    await ctx.close();
  }
  g.check(`${size}: on every page SKIP is absent before 3 s, then in its place, and on no button, bubble, label, goal words or painted words of any kind`, bad.length === 0, bad);
}

// ---------- through a short play (the page's own clock), upright: the button never lands on a bubble, a label or the goal words ----------
{
  let chips = 0;
  for (const s of SCENES.filter((q) => q.id !== "ch4-end")) {
    const at = nameOf(s), { page, errors, ctx } = await openScene(s, PHONE);
    const bad = await inPiece(page, s.hook, `(() => {
      const hit = (p, q) => p && q && q.w > 0 && p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h, bad = [], seen = { chip: 0, bubble: 0, looks: 0 };
      const look = () => {
        const k = a.U.buttons.find((b) => b.id === "skip"); if (!k) return;
        seen.looks++;
        const bub = a.U.bubbleRect || a.U.bubble; if (bub) seen.bubble++;
        if (hit(k, bub)) bad.push("bubble at " + a.S.t.toFixed(1));
        if (a.U.chipRect) { seen.chip++; const c = a.U.chipRect; if (hit(k, c) || c.x < 0 || c.x + c.w > a.U.W || c.y < 0) bad.push("goal words at " + a.S.t.toFixed(1)); }
        for (const b of a.U.buttons) if (b.id !== "skip" && hit(k, b)) bad.push("button " + b.id);
        const labs = Object.assign({}, a.U.labels || {}, typeof a.labels === "function" ? a.labels() : {}, a.U.label ? { one: a.U.label } : {});
        for (const id in labs) if (hit(k, labs[id])) bad.push("label " + id);
      };
      // read every line there is to read without doing anything else, then stand still until the goal words come up
      for (let i = 0; i < 60 && document.getElementById("ssq-piece"); i++) { a.click("next"); for (let j = 0; j < 8; j++) a.tick(0.05); look(); }
      for (let i = 0; i < 460 && document.getElementById("ssq-piece"); i++) { a.tick(0.05); if (i % 10 === 0) look(); }
      look();
      return { bad, seen };
    })()`);
    if (bad.seen.chip) chips++;
    g.check(`${at}: through its opening lines and 20 s of standing still, SKIP is on nothing (${bad.seen.looks} looks, ${bad.seen.bubble} with a bubble, ${bad.seen.chip} with goal words)`, bad.bad.length === 0 && bad.seen.looks > 20, bad.bad.slice(0, 6));
    g.check(`${at}: no page errors in the short play`, errors.length === 0, errors);
    await ctx.close();
  }
  g.check(`goal words came up beside SKIP on at least three pages, so the check above means something (${chips})`, chips >= 3, chips);
}

await g.finish("scene-skip");
