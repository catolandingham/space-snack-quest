/**
 * Every control is reachable on a short phone screen (Brian, 2026-12-12, Brave on an iPhone, Hide the Snacks, "I can't access
 * the bottom option here, fix this and audit elsewhere"). The page area there was about 390 x 640: the browser's bars take the
 * rest, so the READY button sat below the visible bottom edge.
 *
 * For each page and step (tests/short-screen-fit/<page>.mjs says how to reach them), at each visible size below, this reads every
 * control the page is drawing (buttons drawn on a canvas: the page's own hit-box list through its read-only hook `_controls`;
 * buttons in the page: getBoundingClientRect) and asserts each lies fully on the visible screen with 8 px to spare at the bottom,
 * and that no two overlap.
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
const names = readdirSync(dir).filter((n) => n.endsWith(".mjs")).map((n) => n.replace(/\.mjs$/, "")).filter((n) => !only.length || only.includes(n));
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
      const bad = judge(ctl, size);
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
    console.log(`done ${name}`);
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
console.log(`\n${checks} checkpoints read (${names.length} pages x ${SIZES.length} sizes)`);
for (const [k, m] of by) {
  console.log(`${process.env.SSQ_FIT_REPORT ? "AUDIT" : "FAIL"} ${k}: ${[...m.keys()].join(", ")}`);
  const [firstSize, what] = [...m.entries()][0];
  console.log(`     e.g. at ${firstSize}: ${what.slice(0, 3).join("; ")}`);
}
if (!fails.length) console.log("PASS every control is on the visible screen with 8 px to spare, and none overlap");
else console.log(`${fails.length} problems on ${by.size} page steps`);
if (fails.length && !process.env.SSQ_FIT_REPORT) process.exit(1);
