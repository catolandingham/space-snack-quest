/**
 * Round 9, fix 56 (Brian 2026-11-28, the escape's office, "Squatch: book a pickup on the computer": "look at the
 * physical issue with him standing over the screen here"). The office's people and its desk are one back-to-front
 * list by the feet (escape.js, picture-cutout.js, room-model.js OFFICE_BASELINES):
 *   1. Behind the desk at the computer, he never covers the screen: the monitor looks the same with him there as
 *      without him, and the desk is listed as painted over him.
 *   2. In front of the desk (his place for the computer), he is drawn over the desk.
 *   3. Behind the desk, his head above the monitor still shows (only the desk's own pixels are painted over him).
 *   4. Mops in front of Squatch is drawn over him; behind him, Squatch is drawn over Mops.
 *   5. A tap on the desk stops him in front of it (tap-path.js), not behind it.
 *   6. A tap on the monitor from across the room walks him to his place in front of the desk; the next tap acts.
 *   SSQ_PORT_OFFSET=1700 node tests/office-depth.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { OFFICE } = await import(pathToFileURL(join(root, "src", "modules", "escape-place.js")).href);
const g = await startGame({ port: 9771, name: "office-depth" });
const { page, errors } = await g.open("?beat=escape:computer", { width: 375, height: 812 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
// (the cut-out reads the office picture: give it a moment to load)
await new Promise((r) => setTimeout(r, 800));
const r = await page.evaluate((O) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape"),
    cv = document.querySelector("canvas"),
    c = cv.getContext("2d"),
    s = cv.width / 960,
    out = {};
  for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length && n.room === "office"); i++) ss.tick(0.05);
  out.room = n.room;
  out.step = B.debug().state.step;
  n.ctrl = false; // (no goal line in the grabs)
  const grab = (b) => c.getImageData(Math.round(b.x0 * s), Math.round(b.y0 * s), Math.round((b.x1 - b.x0) * s), Math.round((b.y1 - b.y0) * s)).data;
  const diff = (a, b) => {
    let d = 0;
    for (let i = 0; i < a.length; i += 4) Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40 && d++;
    return d;
  };
  const mon = O.monitor,
    inner = { x0: mon.x0 + 8, x1: mon.x1 - 8, y0: mon.y0 + 8, y1: mon.y1 - 8 };
  n.moPose = "hidden";
  n.sqPose = "stand";
  const frame = (x, y) => (Object.assign(n.sq, { x, y, f: 1, moving: false }), ss.drawFrame());
  // nobody at the desk
  frame(-500, 600);
  const empty = grab(inner);
  // 1. behind the desk, right at the screen
  frame((mon.x0 + mon.x1) / 2, 420);
  out.behindDiff = diff(grab(inner), empty);
  out.deskOver = (B.debug().drew.deskOver || []).map((q) => q.over.join(","));
  // 3. his head above the monitor (it is above mon.y0 at this size) shows
  const above = { x0: (mon.x0 + mon.x1) / 2 - 14, x1: (mon.x0 + mon.x1) / 2 + 14, y0: mon.y0 - 30, y1: mon.y0 - 4 };
  frame(-500, 600);
  const aboveEmpty = grab(above);
  frame((mon.x0 + mon.x1) / 2, 420);
  out.headDiff = diff(grab(above), aboveEmpty);
  // 2. in front of the desk: he covers part of the desk
  const deskFront = { x0: O.sq.x - 16, x1: O.sq.x + 16, y0: 470, y1: 530 };
  frame(-500, 600);
  const deskEmpty = grab(deskFront);
  frame(O.sq.x, O.sq.y);
  out.frontDiff = diff(grab(deskFront), deskEmpty);
  out.frontOver = (B.debug().drew.deskOver || []).length;
  // 4. Mops and Squatch (out in the open floor left of the desk)
  const onTop = (dy) => {
    Object.assign(n.mo, { x: 300, y: 560, f: -1 });
    n.moPose = "stand";
    Object.assign(n.sq, { x: 310, y: 560 + dy, f: 1 });
    ss.drawFrame();
    const box = { x0: 290, x1: 330, y0: 560 + dy - 70, y1: 560 + dy - 30 };
    const both = grab(box);
    n.moPose = "hidden";
    ss.drawFrame();
    const sqOnly = grab(box);
    return diff(both, sqOnly);
  };
  out.sqInFront = onTop(30);
  out.sqBehind = onTop(-30);
  return out;
}, OFFICE);
g.check("the escape's office step is open", r.room === "office" && r.step === "computer", r);
g.check("1. behind the desk at the computer, the screen looks the same as with nobody there", r.behindDiff === 0, r.behindDiff);
g.check("1. the desk is painted over him there", r.deskOver.includes("sq"), r.deskOver);
g.check("3. his head above the monitor still shows (only the desk's own pixels cover him)", r.headDiff > 30, r.headDiff);
g.check("2. in front of the desk he is drawn over it, and the desk is not painted over anyone", r.frontDiff > 100 && r.frontOver === 0, r);
g.check("4. Squatch in front of Mops is drawn over him", r.sqInFront < 20, r.sqInFront);
g.check("4. Squatch behind Mops is under him", r.sqBehind > 50, r.sqBehind);
// 5 and 6 (play check 2026-11-28): a tap on the desk stops him in front of it; a tap on the monitor from across the room
// walks him to his place in front of the desk without acting, and the next tap acts.
const r5 = await page.evaluate((O) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape"),
    out = {};
  n.ctrl = true;
  n.q = [];
  n.cur = null;
  n.moPose = "hidden";
  const walk = (x, y) => {
    Object.assign(n.sq, { x: 300, y: 560, moving: false });
    ss.tapAt(x, y);
    for (let i = 0; i < 120; i++) ss.tick(0.05);
    return { x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
  };
  out.desk = walk(735, 500);
  out.monitor = walk((O.monitor.x0 + O.monitor.x1) / 2, (O.monitor.y0 + O.monitor.y1) / 2);
  out.stepAfterWalk = B.debug().state.step;
  out.cuAfterWalk = B.debug().state.cu || "";
  ss.tapAt((O.monitor.x0 + O.monitor.x1) / 2, (O.monitor.y0 + O.monitor.y1) / 2);
  for (let i = 0; i < 10; i++) ss.tick(0.05);
  out.cuAfterTap = B.debug().state.cu || "";
  out.stepAfterTap = B.debug().state.step;
  return out;
}, OFFICE);
const deskFrontY = OFFICE.solids.find((b) => b.id === "desk").y1;
g.check("5. a tap on the desk stops him in front of it, not behind", r5.desk.y >= deskFrontY, { at: r5.desk, deskFrontY });
g.check("6. a tap on the monitor from across the room walks him to his place in front of the desk, and does not act yet", Math.hypot(r5.monitor.x - OFFICE.sq.x, r5.monitor.y - OFFICE.sq.y) < 45 && r5.stepAfterWalk === "computer" && !r5.cuAfterWalk, r5);
g.check("6. the next tap on the monitor acts (the pickup page opens)", r5.cuAfterTap !== "" || r5.stepAfterTap !== "computer", r5);
g.check("no page errors", errors.length === 0, errors);
await g.finish("office-depth");
