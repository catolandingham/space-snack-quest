/**
 * Every control is reachable on a short phone screen (Brian, 2026-12-12, Brave on an iPhone, Hide the Snacks, "I can't access
 * the bottom option here, fix this and audit elsewhere"). The page area there was about 390 x 640: the browser's bars take the
 * rest, so the READY button sat below the visible bottom edge.
 *
 * For each page and step (tests/short-screen-fit/<page>.mjs says how to reach them), at each visible size below, this reads every
 * control the page is drawing (buttons drawn on a canvas: the page's own hit-box list through its read-only hook `_controls`;
 * buttons in the page: getBoundingClientRect) and asserts each lies fully on the visible screen with 8 px to spare at the bottom,
 * and that no two overlap.
 * It also holds the one rule for every end card (2026-12-23): the way on with the story (BACK TO SHIP, BACK TO THE STORY) is
 * the green button and comes first; PLAY AGAIN is white. Any step that shows both buttons is checked, colours read off the screen.
 *
 * And on an end card a speech bubble keeps 4 px clear of whoever is drawn there, horns and all (2026-12-23), read from the drawings' own pixels.
 *
 * All the pages together take about 26 minutes, over the 20 minute cap, so the check runs them as two suites, short-screen-fit-shelf.mjs and
 * short-screen-fit-rest.mjs. This file is the runner of both, and still does every page when you run it yourself.
 *
 *   SSQ_PORT_OFFSET=80 SSQ_SHOTS=$(mktemp -d) node tests/short-screen-fit.mjs [page ...]
 *   SSQ_FIT_SIZES=390x700,390x640   only these sizes (WxH, the visible area)
 *   SSQ_FIT_OFF=1                   open each page with ?fit=off, the layout as it was before ship/fit.js (to show what main did)
 *   SSQ_FIT_REPORT=1                print the audit and exit 0
 * Sizes: 390 wide at 844, 740, 664, 640, 600 tall; on its side 844x390 and 740x360. Also the browser toolbar that is drawn
 * over a page (viewport-fit=cover): a 390x711 layout viewport with a 71 px bottom safe area, which leaves 640 visible (CDP
 * Emulation.setSafeAreaInsetsOverride). A layout viewport taller than the visual viewport by pinch-zoom or a toolbar that
 * does not report itself cannot be emulated by puppeteer, so it is not tested.
 */
import { readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startGame, PORT_OFFSET, sleep } from "./game-page.mjs";

const shots = process.env.SSQ_SHOTS || join(tmpdir(), "ssq-fit-shots");
mkdirSync(shots, { recursive: true });
const dir = new URL("./short-screen-fit/", import.meta.url);
const only = process.argv.slice(2);
const pages = readdirSync(dir).filter((n) => n.endsWith(".mjs")).map((n) => n.replace(/\.mjs$/, ""));
const unknown = only.filter((n) => !pages.includes(n));
if (unknown.length || !pages.length) { console.error(`FAIL no page is called ${unknown.map((n) => `"${n}"`).join(", ")}: nothing was checked. The pages are: ${pages.join(", ")}`); process.exit(1); }
const names = pages.filter((n) => !only.length || only.includes(n));
const BOTTOM = 8, EPS = 0.75;
const SIZES = (process.env.SSQ_FIT_SIZES ? process.env.SSQ_FIT_SIZES.split(",").map((s) => s.split("x").map(Number)) : [[390, 844], [390, 740], [390, 664], [390, 640], [390, 600], [844, 390], [740, 360]])
  .map(([w, h]) => ({ w, h, vis: h, layoutH: h, inset: 0, name: `${w}x${h}` }));
if (!process.env.SSQ_FIT_SIZES) SIZES.push({ w: 390, h: 640, vis: 640, layoutH: 711, inset: 71, name: "390x640-toolbar-over-page" });
const SHOT_SIZES = (process.env.SSQ_FIT_SHOT_SIZES || "390x640").split(",");
const asked = 9161;
const g = await startGame({ port: asked, name: "short-screen-fit" });
const port = asked + PORT_OFFSET;
const fails = []; // { page, step, size, what }
let checks = 0;

async function openPage(mod, size) {
  const ctx = await g.browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
  await page.setViewport({ width: size.w, height: size.layoutH, deviceScaleFactor: 1 });
  if (size.inset) { const cdp = await page.createCDPSession(); await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0, left: 0, bottom: size.inset, right: 0 } }); }
  await page.evaluateOnNewDocument(() => { window.SHIP_DEBUG = true; });
  await page.evaluateOnNewDocument(watchBubbles);
  const url = `http://127.0.0.1:${port}${mod.url}${process.env.SSQ_FIT_OFF ? (mod.url.includes("?") ? "&" : "?") + "fit=off" : ""}`;
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(mod.ready || (() => !!window.__game || !!window.__shipLeg), { timeout: 10000 });
  await sleep(400);
  return { ctx, page, errors };
}

function judge(ctl, size) {
  const bad = [];
  const list = ctl.controls;
  for (const c of list) {
    const why = [];
    if (c.x < -EPS) why.push(`left edge ${c.x.toFixed(1)}`);
    if (c.y < -EPS) why.push(`top edge ${c.y.toFixed(1)}`);
    if (c.x + c.w > size.w + EPS) why.push(`right edge ${(c.x + c.w).toFixed(1)} > ${size.w}`);
    if (c.y + c.h > size.vis - BOTTOM + EPS) why.push(`bottom ${(c.y + c.h).toFixed(1)} > ${size.vis - BOTTOM} (visible ${size.vis}, 8 px to spare)`);
    if (why.length) bad.push(`"${c.id}" ${why.join(", ")}`);
  }
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (/^(ignore|board)/.test(a.id) || /^(ignore|board)/.test(b.id)) continue;
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 1 && oy > 1) bad.push(`"${a.id}" overlaps "${b.id}" (${ox.toFixed(0)}x${oy.toFixed(0)} px)`);
  }
  return bad;
}

// the colour most of a button's edge band has, read off the screen (its words are in the middle, so the band under the top edge is clear)
async function buttonColour(page, c) {
  const clip = { x: Math.round(c.x + c.h / 2), y: Math.round(c.y + 6), width: Math.max(4, Math.round(c.w - c.h)), height: 3 };
  const png = await page.screenshot({ type: "png", clip, encoding: "base64" });
  return page.evaluate(async (b64) => {
    const im = new Image(); im.src = "data:image/png;base64," + b64; await im.decode();
    const cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height;
    const x = cv.getContext("2d"); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, cv.width, cv.height).data, n = {};
    for (let i = 0; i < d.length; i += 4) { const k = d[i] + "," + d[i + 1] + "," + d[i + 2]; n[k] = (n[k] || 0) + 1; }
    return Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
  }, png);
}
// In the page: while window.__bubbles is an array, every bubble drawn is measured against the friends on the card (the last drawing of each in that frame: the game's own, behind the card, came before).
// A friend's place is read off his own drawing (drawn again on an empty canvas); the bubble's box is what ssBubble gives back.
function watchBubbles() {
  const wrap = () => {
    if (typeof window.ssBubble !== "function" || window.ssBubble.__watched) return;
    let people = [], frame = -1;
    const spare = document.createElement("canvas"), sx = spare.getContext("2d", { willReadFrequently: true });
    const box = (ctx, draw, a) => {
      const cv = ctx.canvas, k = cv.getBoundingClientRect().width / cv.width;
      spare.width = cv.width; spare.height = cv.height; sx.setTransform(ctx.getTransform()); draw(sx, ...a);
      const d = sx.getImageData(0, 0, cv.width, cv.height).data, w = cv.width, tops = new Map();
      for (let y = 0; y < cv.height; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 120) { const c = Math.floor(x * k), r = tops.get(c); r ? (r[1] = y * k) : tops.set(c, [y * k, y * k]); }
      return tops;
    };
    for (const name of ["drawMops", "drawSquatch", "drawZip"]) {
      const draw = window[name]; if (typeof draw !== "function") continue;
      window[name] = function (ctx, ...a) {
        if (window.__bubbles && ctx !== sx && ctx.canvas.isConnected) { if (frame !== window.__frame) { people = []; frame = window.__frame; } people = people.filter((p) => p.name !== name); people.push({ name, cols: box(ctx, draw, a) }); }
        return draw.call(this, ctx, ...a);
      };
    }
    const bubble = window.ssBubble;
    window.ssBubble = function (ctx, o) {
      const own = bubble.call(this, ctx, o);
      if (!window.__bubbles || !own) return own;
      const m = ctx.getTransform(), k = ctx.canvas.getBoundingClientRect().width / ctx.canvas.width; // in screen pixels, as the people are (a page may be scaled to fit)
      const at = [own.x, own.x + own.w].map((x) => (x * m.a + m.e) * k), down = [own.y, own.y + own.h].map((y) => (y * m.d + m.f) * k); // (or turned round, for the far player)
      const b = { x: Math.min(...at), y: Math.min(...down), w: Math.abs(at[1] - at[0]), h: Math.abs(down[1] - down[0]) };
      if (frame === window.__frame) for (const p of people) {
        let gap = Infinity;
        for (const [c, [t, e]] of p.cols) if (c > b.x - 4 && c < b.x + b.w + 4) gap = Math.min(gap, t >= b.y + b.h / 2 ? t - (b.y + b.h) : e <= b.y + b.h / 2 ? b.y - e : -1);
        window.__bubbles.push({ who: p.name.slice(4), text: o.text, gap: Math.round(gap * 10) / 10 });
      }
      return own;
    };
    window.ssBubble.__watched = true;
  };
  const tick = () => { window.__frame = (window.__frame || 0) + 1; wrap(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
const BUBBLE_GAP = 4;
// the closest any bubble comes to anybody over most of a second (they bob and rear up)
async function bubbleGaps(page) {
  await page.evaluate(() => { window.__bubbles = []; });
  await sleep(900);
  const seen = await page.evaluate(() => { const b = window.__bubbles; window.__bubbles = null; return b; }), least = {};
  for (const s of seen) if (s.gap != null && !(least[s.who] && least[s.who].gap <= s.gap)) least[s.who] = s;
  return Object.values(least);
}
let endCards = 0, bubbleCards = 0;
async function judgeEndCard(page, ctl) {
  const again = ctl.controls.find((c) => /^(again|PLAY AGAIN)$/.test(c.id)), back = ctl.controls.find((c) => /^(back|BACK TO SHIP)$/.test(c.id));
  if (!again || !back) return [];
  endCards++;
  const bad = [], cb = await buttonColour(page, back), ca = await buttonColour(page, again);
  if (cb !== "43,196,138") bad.push(`the way on is not the green button (${cb})`);
  if (ca !== "255,255,255") bad.push(`PLAY AGAIN is not white (${ca})`);
  const rest = ctl.controls.filter((c) => c === again || c.id === "switch" || /^(2 PLAYERS|VS MOPS)$/.test(c.id));
  const near = await bubbleGaps(page);
  if (near.length) bubbleCards++;
  if (process.env.SSQ_FIT_DEBUG && near.length) console.log("  bubble on the end card: " + JSON.stringify(near));
  for (const s of near) if (s.gap < BUBBLE_GAP) bad.push(`the bubble "${s.text}" is ${s.gap} px from ${s.who} (${BUBBLE_GAP} at least)`);
  if (!rest.every((c) => back.y < c.y - 1 || (Math.abs(back.y - c.y) <= 1 && back.x < c.x))) bad.push("the way on is not the first button");
  return bad;
}

function helpers(name, mod, page, size) {
  const h = {
    page, size, sleep, name,
    controls: () => (mod.controls ? mod.controls(page) : page.evaluate(() => {
      const o = window.__game || window.__shipLeg;
      return o && o._controls ? o._controls() : null;
    })),
    until: async (fn, ms = 8000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(60); } return false; },
    tapAt: async (x, y) => {
      if (x >= 1 && y >= 1 && x <= size.w - 1 && y <= size.vis - 1) await page.mouse.click(x, y);
      else await page.evaluate((x, y) => { // a control that is off the visible screen cannot be reached by a finger; the test still presses it so later steps can be checked
        const cv = document.querySelector("canvas"), o = { clientX: x, clientY: y, bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true, button: 0 };
        cv.dispatchEvent(new PointerEvent("pointerdown", o)); window.dispatchEvent(new PointerEvent("pointerup", o));
      }, x, y);
      await sleep(80);
    },
    press: async (id, ms = 6000) => {
      let c = null; const t0 = Date.now();
      while (Date.now() - t0 < ms) { const r = await h.controls(); c = r && r.controls.find((b) => b.id === id); if (c) break; await sleep(60); }
      if (!c) throw new Error(`${name}: no control "${id}" to press at ${size.name}`);
      await h.tapAt(c.x + c.w / 2, c.y + c.h / 2);
    },
    // read every control now and judge it
    checkpoint: async (step, opt = {}) => {
      await sleep(opt.settle ?? 350);
      const ctl = await h.controls();
      checks++;
      if (!ctl) { fails.push({ page: name, step, size: size.name, what: "the page does not report its controls (no _controls hook)" }); return; }
      if (process.env.SSQ_FIT_DEBUG) console.log(`  [${name} @${size.name}] ${step}: ` + ctl.controls.map((c) => `${c.id}(${c.x.toFixed(0)},${c.y.toFixed(0)},${c.w.toFixed(0)}x${c.h.toFixed(0)})`).join(" "));
      const bad = [...judge(ctl, size), ...(await judgeEndCard(page, ctl))];
      for (const w of bad) fails.push({ page: name, step, size: size.name, what: w });
      for (const id of opt.need || []) if (!ctl.controls.some((c) => c.id === id)) fails.push({ page: name, step, size: size.name, what: `the step was not reached: no "${id}" control` });
      if (!ctl.controls.length && !opt.allowEmpty) fails.push({ page: name, step, size: size.name, what: "no controls reported" });
      if (SHOT_SIZES.includes(size.name)) {
        const buf = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width: size.w, height: size.vis } });
        writeFileSync(join(shots, `${name}-${step.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${size.name}${process.env.SSQ_FIT_OFF ? "-before" : ""}.png`), buf);
      }
      return ctl;
    },
  };
  return h;
}

try {
  for (const name of names) {
    const began = Date.now();
    const mod = await import(new URL(`${name}.mjs`, dir));
    for (const size of SIZES) {
      if (mod.sizes && !mod.sizes(size)) continue;
      let o = null;
      try {
        o = await openPage(mod, size);
        await mod.run(helpers(name, mod, o.page, size));
      } catch (e) {
        fails.push({ page: name, step: "(run)", size: size.name, what: "stopped: " + String(e && e.message ? e.message : e).slice(0, 200) });
      }
      if (o) {
        for (const t of o.errors.filter((t) => !/favicon/i.test(t))) fails.push({ page: name, step: "(page error)", size: size.name, what: t.slice(0, 160) });
        await o.ctx.close();
      }
    }
    console.log(`done ${name} ${Math.round((Date.now() - began) / 1000)}s`);
  }
} finally {
  await g.finish("short-screen-fit");
}

// the audit: one line per page and step, with the sizes it fails at
const by = new Map();
for (const f of fails) {
  const k = `${f.page} | ${f.step}`;
  if (!by.has(k)) by.set(k, new Map());
  const m = by.get(k); if (!m.has(f.size)) m.set(f.size, []); m.get(f.size).push(f.what);
}
console.log(`\n${checks} checkpoints read (${names.length} pages x ${SIZES.length} sizes); ${endCards} of them end cards, ${bubbleCards} with a speech bubble`);
for (const [k, m] of by) {
  console.log(`${process.env.SSQ_FIT_REPORT ? "AUDIT" : "FAIL"} ${k}: ${[...m.keys()].join(", ")}`);
  const [firstSize, what] = [...m.entries()][0];
  console.log(`     e.g. at ${firstSize}: ${what.slice(0, 3).join("; ")}`);
}
if (!fails.length) console.log("PASS every control is on the visible screen with 8 px to spare, and none overlap");
else console.log(`${fails.length} problems on ${by.size} page steps`);
if (fails.length && !process.env.SSQ_FIT_REPORT) process.exit(1);
