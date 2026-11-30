/**
 * The office's video feeds (Brian, 2026-11-28). LOOK · screens, and a tap on the wall, open the feeds with the
 * loading bay first. The gallery's ✕ and Escape close them, and then Squatch and Mops say the lines they already
 * say. Stars and where everyone stands stay as they were.
 *   SSQ_PORT_OFFSET=1700 node tests/camera-feeds.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const mod = (f) => pathToFileURL(join(root, "src", "modules", f)).href;
const { OFFICE } = await import(mod("escape-place.js"));
const { ESCAPE_LINES } = await import(mod("escape-lines.js"));
const { FEED_LABEL, feedRoomAt, feedCloseAt, feedLayout, vacuumBumpAt, patrolAt, PATROL } = await import(mod("camera-feeds.js"));
const line = (id) => ESCAPE_LINES.find((l) => l.id === id).text;
const g = await startGame({ port: 9813, name: "camera-feeds" });
const { page, errors } = await g.open("?beat=escape:computer", { width: 1100, height: 800 });
await page.evaluate(() => window.__ss.lockedReady);

g.check("the first feed is the loading bay when the close-up opens", feedRoomAt(0, 0) === "bay" && feedRoomAt(0, 3.3) === "bay" && feedRoomAt(0, 3.5) !== "bay", { at0: feedRoomAt(0, 0), atHold: feedRoomAt(0, 3.5) });
// Brian 2026-11-29: the octopus hugging a vending machine goes ("maybe replace it with a robot"); a robot on patrol instead
const allRooms = new Set();
for (let t = 0; t < 3.4 * 8; t += 0.5) for (let i = 0; i < 4; i++) allRooms.add(feedRoomAt(i, t));
g.check("no vending machine feed: the octopus hug is gone, a patrolling robot is on the wall", !allRooms.has("vendor") && allRooms.has("patrol"), [...allRooms]);
const pStart = patrolAt(0.01), pMid = patrolAt(PATROL.roll + PATROL.wave / 2), pEnd = patrolAt(PATROL.lap / 2 - 0.01), pBack = patrolAt(PATROL.lap / 2 + 0.5);
g.check("the patrol robot rolls across, stops in the middle facing the camera and waves its gripper, rolls on and comes back",
  pStart.u < 0.05 && pStart.f === 1 && pMid.waving && pMid.f === 0 && Math.abs(pMid.u - 0.5) < 1e-9 && pEnd.u > 0.95 && pBack.f === -1 && pBack.u < 1 && [0.1, 0.3, 0.5, 0.7, 0.9].some((k) => patrolAt(PATROL.roll + PATROL.wave * k).arm > 0.8),
  { pStart, pMid, pEnd, pBack });
const discHits = (cell, c) => {
  const x = Math.max(cell.x, Math.min(c.x, cell.x + cell.w)),
    y = Math.max(cell.y, Math.min(c.y, cell.y + cell.h));
  return Math.hypot(c.x - x, c.y - y) < c.r;
};
for (const [w, h] of [[1100, 800], [375, 812], [800, 600]]) {
  const lay = feedLayout(w, h);
  const hit = lay.cells.filter((cell) => discHits(cell, lay.close));
  const below = lay.cells.every((cell) => lay.close.y - lay.close.r > cell.y + cell.h);
  g.check(`the ✕ sits below the feeds at ${w}x${h}`, hit.length === 0 && below && lay.close.y + lay.close.r < h && lay.close.x + lay.close.r <= w, { hit: hit.length, close: lay.close, below });
}

const wall = OFFICE.screens.thing;
const run = await page.evaluate(
  async ({ wall, label, sqLine, moLine }) => {
    const ss = window.__ss,
      n = ss.op,
      B = () => window.SSQ.beat("ch1-escape");
    const ready = () => {
      for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length && n.room === "office" && B().debug().state.step === "computer"); i++) ss.tick(0.05);
    };
    ready();
    ss.drawFrame();
    const place = () => ({ x: n.sq.x, y: n.sq.y, mx: n.mo.x, my: n.mo.y, stars: n.stars });
    const lines = () => {
      const got = [];
      for (let i = 0; i < 6; i++) {
        for (let k = 0; k < 40 && !(n.cur && n.cur.k === "bub"); k++) ss.tick(0.05);
        if (!(n.cur && n.cur.k === "bub")) break;
        got.push(n.cur.b.text);
        const was = n.cur;
        for (let k = 0; k < 30 && n.cur === was; k++) (ss.tick(0.1), (n.bt = 1), ss.opTap());
        ss.tick(0.05);
      }
      for (let k = 0; k < 40 && !(n.ctrl && B().debug().state.step === "computer"); k++) ss.tick(0.05);
      return got;
    };
    const openEl = () => document.querySelector(`canvas[aria-label="${label}"]`);
    const navy = (el) => {
      const c = el.getContext("2d", { willReadFrequently: true });
      const d = c.getImageData(0, 0, Math.floor(el.width / 2), Math.floor(el.height / 2)).data;
      let bay = 0;
      for (let i = 0; i < d.length; i += 16) d[i] < 80 && d[i + 2] > d[i] + 20 && d[i + 2] > 70 && bay++;
      return bay;
    };
    const before = place();
    const drew = B().debug().drew;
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
    ss.tapAt((wall.x0 + wall.x1) / 2, (wall.y0 + wall.y1) / 2, false);
    const el = openEl();
    const opened = !!el;
    const bay = el ? navy(el) : 0;
    const quiet = !n.cur && n.q.length === 0;
    const marked = !!B().debug().state.found.screens;
    const stood = place();
    // a tap that is not the ✕ leaves the feeds up
    let stayed = false;
    if (el) {
      const r = el.getBoundingClientRect();
      const opt = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1 };
      el.dispatchEvent(new PointerEvent("pointerdown", opt));
      el.dispatchEvent(new PointerEvent("pointerup", opt));
      stayed = !!openEl();
    }
    return {
      room: n.room,
      step: B().debug().state.step,
      opened,
      bay,
      quiet,
      marked,
      stayed,
      gold,
      feeds: !!drew.feeds,
      samePlace: before.stars === stood.stars && before.x === stood.x && before.y === stood.y && before.mx === stood.mx && before.my === stood.my,
      before,
    };
  },
  { wall, label: FEED_LABEL, sqLine: line("sq-tv"), moLine: line("mops-cameras") },
);

g.check("the escape's office is open", run.room === "office" && run.step === "screened", run);
g.check("a tap on the screens opens the feeds, and the loading bay is on the first one", run.opened && run.bay > 20, run);
g.check("the lines wait until the feeds close, and looking marks the screens found", run.quiet && run.marked, run);
g.check("opening the feeds does not move anyone or change the stars", run.samePlace, run.before);
g.check("a tap that is not the close button leaves the feeds open", run.stayed, run);
g.check("the wall's signal is not the yellow goal line", run.feeds && run.gold === 0, { feeds: run.feeds, gold: run.gold });

const closed = await page.evaluate((label) => {
  const el = document.querySelector(`canvas[aria-label="${label}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { w: r.width, h: r.height, left: r.left, top: r.top };
}, FEED_LABEL);
const xAt = feedCloseAt(closed.w, closed.h);
const afterX = await page.evaluate(
  async ({ label, x, y, sqLine, moLine }) => {
    const ss = window.__ss,
      n = ss.op,
      B = () => window.SSQ.beat("ch1-escape"),
      el = document.querySelector(`canvas[aria-label="${label}"]`);
    const opt = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1 };
    el.dispatchEvent(new PointerEvent("pointerdown", opt));
    el.dispatchEvent(new PointerEvent("pointerup", opt));
    const gone = !document.querySelector(`canvas[aria-label="${label}"]`);
    const got = [];
    for (let i = 0; i < 6; i++) {
      for (let k = 0; k < 40 && !(n.cur && n.cur.k === "bub"); k++) ss.tick(0.05);
      if (!(n.cur && n.cur.k === "bub")) break;
      got.push(n.cur.b.text);
      const was = n.cur;
      for (let k = 0; k < 30 && n.cur === was; k++) (ss.tick(0.1), (n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
    for (let k = 0; k < 40 && !(n.ctrl && B().debug().state.step === "computer"); k++) ss.tick(0.05);
    return { gone, got, step: B().debug().state.step, ctrl: n.ctrl, found: !!B().debug().state.found.screens, stars: n.stars };
  },
  { label: FEED_LABEL, x: closed.left + xAt.x, y: closed.top + xAt.y, sqLine: line("sq-tv"), moLine: line("mops-cameras") },
);
g.check("the ✕ closes the feeds", afterX.gone, afterX);
g.check("then Squatch and Mops say the LOOK · screens lines, and the screens stay found", afterX.got.join("|") === [line("sq-tv"), line("mops-cameras")].join("|") && afterX.step === "computer" && afterX.ctrl && afterX.found && afterX.stars === run.before.stars, afterX);

const byEscape = await page.evaluate(
  async ({ sqLine, moLine, at }) => {
    const ss = window.__ss,
      n = ss.op,
      B = () => window.SSQ.beat("ch1-escape");
    B().jump("computer");
    for (let i = 0; i < 80 && !(n.ctrl && !n.cur && n.room === "office"); i++) ss.tick(0.05);
    n.sq.x = at.x;
    n.sq.y = at.y;
    ss.tick(0.05);
    const offer = ss.offerNow();
    const button = offer ? offer.verb + " · " + offer.cap : "";
    offer && offer.f && offer.f();
    const el = document.querySelector('canvas[aria-label="security feeds"]');
    const opened = !!el;
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape", key: "Escape", bubbles: true, cancelable: true }));
    const gone = !document.querySelector('canvas[aria-label="security feeds"]');
    const got = [];
    for (let i = 0; i < 6; i++) {
      for (let k = 0; k < 40 && !(n.cur && n.cur.k === "bub"); k++) ss.tick(0.05);
      if (!(n.cur && n.cur.k === "bub")) break;
      got.push(n.cur.b.text);
      const was = n.cur;
      for (let k = 0; k < 30 && n.cur === was; k++) (ss.tick(0.1), (n.bt = 1), ss.opTap());
      ss.tick(0.05);
    }
    for (let k = 0; k < 40 && !(n.ctrl && B().debug().state.step === "computer"); k++) ss.tick(0.05);
    return { button, opened, gone, got, step: B().debug().state.step, stars: n.stars, sq: { x: n.sq.x, y: n.sq.y } };
  },
  { sqLine: line("sq-tv"), moLine: line("mops-cameras"), at: OFFICE.screens.at },
);
g.check("LOOK · screens is the same path: it opens the feeds", byEscape.button === "LOOK · screens" && byEscape.opened, byEscape);
g.check("Escape closes them, and the same two lines follow", byEscape.gone && byEscape.got.join("|") === [line("sq-tv"), line("mops-cameras")].join("|") && byEscape.step === "computer" && byEscape.stars === run.before.stars, byEscape);
// the vacuum (Brian 2026-11-28, via the camera-feeds review): it reaches the leg, bumps it, and is seen turning round
const vac = [];
for (let i = 0; i < 360; i++) vac.push(vacuumBumpAt(i * 0.01));
const atLeg = vac.filter((v) => v.hit);
g.check("the vacuum reaches each table leg (its run ends at both legs) and stops there to bump", atLeg.some((v) => v.trip === 1 && v.squash) && atLeg.some((v) => v.trip === 0 && v.squash), atLeg.length);
g.check("at each leg it turns round: it narrows to its end (seen from the side) and comes back facing the other way", atLeg.some((v) => v.trip === 1 && v.width < 0.5) && atLeg.some((v) => v.trip === 0 && v.width < 0.5) && vac.some((v) => !v.hit && v.face === 1) && vac.some((v) => !v.hit && v.face === -1), null);
const flips = vac.map((v, i) => (i > 0 && v.face !== vac[i - 1].face ? Math.min(v.width, vac[i - 1].width) : null)).filter((w) => w !== null);
g.check("it turns exactly once at each leg, at its narrowest, so the turn is seen, not a sudden flip", flips.length === 2 && flips.every((w) => w <= 0.35), flips);
g.check("it drives forward toward the leg it is facing (no moonwalking)", vac.every((v, i) => i === 0 || v.hit || vac[i - 1].hit || Math.sign(v.trip - vac[i - 1].trip) === v.face), null);
g.check("no page errors", errors.length === 0, errors);
await g.finish("camera-feeds");
