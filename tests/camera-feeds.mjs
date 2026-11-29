/**
 * The office's video feeds (Brian, 2026-11-28). In the escape's office, a tap on the monitor wall opens a close-up
 * of the feeds, and a tap closes it. The game state afterwards is the same as before. The story's LOOK · screens
 * is not this tap.
 *   SSQ_PORT_OFFSET=1700 node tests/camera-feeds.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { OFFICE } = await import(pathToFileURL(join(root, "src", "modules", "escape-place.js")).href);
const { FEED_LABEL } = await import(pathToFileURL(join(root, "src", "modules", "camera-feeds.js")).href);
const g = await startGame({ port: 9813, name: "camera-feeds" });
const { page, errors } = await g.open("?beat=escape:computer", { width: 1100, height: 800 });
await page.evaluate(() => window.__ss.lockedReady);

const wall = OFFICE.screens.thing;
const run = await page.evaluate(
  async ({ wall, label }) => {
    const ss = window.__ss,
      n = ss.op;
    for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length && n.room === "office"); i++) ss.tick(0.05);
    ss.drawFrame();
    // A fresh walk each time: one WeakSet would hide shared objects on the second snap.
    const take = () => {
      const local = new WeakSet();
      return JSON.stringify(n, (k, v) => {
        if (typeof v === "function" || typeof v === "symbol") return undefined;
        if (v && typeof v === "object") {
          if (typeof Element !== "undefined" && v instanceof Element) return undefined;
          if (local.has(v)) return null;
          local.add(v);
        }
        return v;
      });
    };
    const before = take();
    const drew = window.SSQ.beat("ch1-escape").debug().drew;
    const cx = (wall.x0 + wall.x1) / 2,
      cy = (wall.y0 + wall.y1) / 2;
    ss.tapAt(cx, cy, false);
    const el = document.querySelector(`canvas[aria-label="${label}"]`);
    const opened = !!el;
    let closed = false;
    if (el) {
      const r = el.getBoundingClientRect(),
        x = r.left + Math.min(40, r.width / 2),
        y = r.top + Math.min(40, r.height / 2),
        opt = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1 };
      el.dispatchEvent(new PointerEvent("pointerdown", opt));
      el.dispatchEvent(new PointerEvent("pointerup", opt));
      closed = !document.querySelector(`canvas[aria-label="${label}"]`);
    }
    const after = take();
    let diff = null;
    if (before !== after) {
      let i = 0;
      while (i < before.length && i < after.length && before[i] === after[i]) i++;
      diff = { at: i, before: before.slice(Math.max(0, i - 60), i + 90), after: after.slice(Math.max(0, i - 60), i + 90) };
    }
    const cv = document.querySelector("canvas"),
      s = cv.width / 960,
      ctx = cv.getContext("2d", { willReadFrequently: true }),
      x0 = Math.max(0, Math.round((wall.x0 - 16) * s)),
      y0 = Math.max(0, Math.round((wall.y0 - 16) * s)),
      x1 = Math.min(cv.width, Math.round((wall.x1 + 16) * s)),
      y1 = Math.min(cv.height, Math.round((wall.y1 + 16) * s)),
      data = ctx.getImageData(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).data;
    let gold = 0;
    for (let i = 0; i < data.length; i += 4) data[i] > 220 && data[i + 1] > 160 && data[i + 1] < 230 && data[i + 2] < 100 && gold++;
    return {
      room: n.room,
      step: window.SSQ.beat("ch1-escape").debug().state.step,
      opened,
      closed,
      same: before === after,
      diff,
      feeds: !!drew.feeds,
      fun: drew.fun,
      gold,
      found: window.SSQ.beat("ch1-escape").debug().state.found,
    };
  },
  { wall, label: FEED_LABEL },
);

g.check("the escape's office is open", run.room === "office" && run.step === "computer", run);
g.check("a tap on the monitor wall opens the feeds close-up", run.opened, run);
g.check("a tap closes the feeds close-up", run.closed, run);
g.check("opening and closing the feeds leaves the game state unchanged", run.same, run.diff);
g.check("the wall is signalled, and that signal is not the yellow goal line", run.feeds && run.gold === 0, { feeds: run.feeds, gold: run.gold });
g.check("LOOK · screens is still there to find, and looking at the feeds did not mark it found", Array.isArray(run.fun) && run.fun.includes("es-screens") && !run.found.screens, { fun: run.fun, found: run.found });
g.check("no page errors", errors.length === 0, errors);
await g.finish("camera-feeds");
