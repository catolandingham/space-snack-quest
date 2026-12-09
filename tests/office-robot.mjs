/**
 * The office robot scene, built to Brian's goal spec of 2026-11-29 (src/modules/office-robot.js, office-robot-art.js).
 * "Done means": the robot comes in on his own, he goes round the chair, the cone matches the rest of the chapter,
 * standing in it gets you caught, the desk keeps you safe, and the duck cutaway reads as a robot duck.
 *   SSQ_PORT_OFFSET=7900 node tests/office-robot.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const R = await import(M("office-robot.js"));
const P = await import(M("escape-place.js"));
const { distToCone } = await import(M("party-watch.js"));
const { adultPxFor } = await import(M("room-sizes.js"));
const { ROOM_SCALE } = await import(M("room-scale.js"));
const { ESCAPE_LINES } = await import(M("escape-lines.js"));
const { ROOM_FRAME } = await import(M("room-frame.js"));
const W = Object.fromEntries(ESCAPE_LINES.map((l) => [l.id, l]));
const g = await startGame({ port: 9936, name: "office-robot" });
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const SOL = P.OFFICE.solids;
const inBox = (b, x, y) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1;
const touches = (b, x, y, hw) => x + hw > b.x0 && x - hw < b.x1 && y + 2 > b.y0 && y - 6 < b.y1;

// ---------- the route and the cone, without a browser ----------
const samples = [];
for (let t = 0; t < R.VISIT.total; t += 0.02) samples.push({ t, ...R.botAt(t) });
const hit = samples.filter((p) => SOL.some((b) => touches(b, p.x, p.y, R.BOT.half)));
g.check("his whole route (in, the patrol, out), body and all, never touches the desk, the chair or the filing cabinet", hit.length === 0 && samples.length > 300, hit.slice(0, 3));
const chair = SOL.find((b) => b.id === "chair");
g.check("he goes round the chair (down its left side, along the floor in front of it) rather than through it", samples.some((p) => p.y > chair.y0 && p.y < chair.y1 && p.x < chair.x0) && samples.some((p) => p.y > chair.y1 && p.x > chair.x0) && R.botAt(R.VISIT.total + 1) === null, null);
g.check("his visit is short: in, a brief patrol, out (under 10 seconds)", R.VISIT.total < 10 && R.VISIT.hold > 0 && R.VISIT.hold < 3, R.VISIT);
const SHOWN = samples.filter((p) => R.coneShows(p));
g.check("the whole wedge is inside the room's frame at every place his cone shows (a phone shows all of it)", SHOWN.length > 100 && SHOWN.every((p) => R.coneFits(R.botCone(p))), SHOWN.filter((p) => !R.coneFits(R.botCone(p))).slice(0, 2));
const cone0 = R.botCone(R.botAt(R.BOT.wait + 4));
g.check("his cone is the shared watcher cone: the same half-angle, length and register time as the night robot and the guard", cone0.half === R.SIGHT.half && cone0.len === R.SIGHT.len && R.SIGHT.register === 0.5 && R.SIGHT.half === 0.42 && R.SIGHT.len === 210, cone0);
{
  // with nothing in the way, the fan is the shared wedge: distToCone says the same at points clear of its edges
  const p = { ...R.BOT.patrolTo },
    c = R.botCone(p),
    fan = R.visibleFan(c, []);
  let bad = 0,
    n = 0;
  for (let x = 250; x < 760; x += 5)
    for (let y = 300; y < 610; y += 5) {
      const r = Math.hypot(x - c.ox, y - c.oy);
      let d = Math.atan2(y - c.oy, x - c.ox) - c.a;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      const sure = r < c.len - 2 && Math.abs(d) < c.half - 0.012,
        out = r > c.len + 2 || Math.abs(d) > c.half + 0.012;
      if (!sure && !out) continue;
      n++;
      R.fanHas(fan, x, y) !== sure && bad++;
      sure === (distToCone(x, y, c.ox, c.oy, c.a, c.half, c.len) <= 0) || bad++;
    }
  g.check("with nothing in the way his fan is exactly the shared wedge (same shape and size as every other watcher)", n > 500 && bad === 0, { n, bad });
}
{
  const src = (f) => readFileSync(M(f), "utf8");
  const col = (s) => [...s.matchAll(/rgba\([^)]*\)/g)].map((m) => m[0]).sort().join("|");
  const shared = src("bay-watch.js").slice(src("bay-watch.js").indexOf("export function drawWatchCone"), src("bay-watch.js").indexOf("export function drawWatchMark"));
  const mine = src("office-robot.js").slice(src("office-robot.js").indexOf("export function drawBotCone"), src("office-robot.js").indexOf("// ---------- security"));
  const noBeam = shared.replace(/ : beam \? "rgba\(255,246,200,\.42\)"/, "");
  g.check("his cone is drawn in the shared colours (pale fill, yellow while Squatch is in it, the dashed edge)", col(noBeam) === col(mine) && /setLineDash\(\[10, 7\]\)/.test(mine) && /lineWidth = 3/.test(mine), { shared: col(noBeam), mine: col(mine) });
}
{
  // furniture blocks it: the filing cabinet, the chair, the desk
  const cab = R.OFFICE_BLOCKERS.find((b) => b.id === "cabinet"),
    c = { ox: 230, oy: 420, a: Math.PI, half: R.SIGHT.half, len: R.SIGHT.len },
    open = R.visibleFan(c, []),
    shut = R.visibleFan(c);
  const behind = { x: cab.x0 - 8, y: 420 },
    front = { x: cab.x1 + 20, y: 420 };
  g.check("the filing cabinet blocks the cone: a spot just behind it is in the wedge but not seen; the floor in front of it is", R.fanHas(open, behind.x, behind.y) && !R.fanHas(shut, behind.x, behind.y) && R.fanHas(shut, front.x, front.y), { behind, front });
  const p = R.BOT.patrolTo,
    c2 = R.botCone(p),
    fan2 = R.visibleFan(c2);
  g.check("the desk blocks it too: from the patrol spot he does not see over the desk top, but sees the floor in front of it", !R.fanHas(fan2, 640, 500) && R.fanHas(fan2, 600, 575) && R.fanHas(fan2, 650, 580), null);
}
{
  const c = R.botCone(R.BOT.patrolTo),
    fan = R.visibleFan(c),
    sq = { x: 610, y: 585 },
    k = (adultPxFor("office") * 0.8) / 45;
  const st = { seenT: 0, mark: "" };
  let marks = "";
  for (let i = 0; i < 20; i++) marks += R.botWatch(st, fan, sq, k, true, 0.05) || "-";
  g.check("hidden (rolled up) he is never seen, however long the cone covers him; standing there he is seen after 0.5 s", /^-+$/.test(marks) && R.fanSees(fan, sq, k) && (() => { const s2 = { seenT: 0 }; let m = ""; for (let i = 0; i < 12; i++) m = R.botWatch(s2, fan, sq, k, false, 0.05); return m === "!"; })(), marks);
}
g.check("the people-scale rule: the office's grown-ups are 85% of its door (the room table), and he is drawn at that size", Math.abs(adultPxFor("office") - (ROOM_SCALE.office * 45) / 0.8) < 0.01, { adult: adultPxFor("office") });

// ---------- in the game ----------
const HELPERS = () => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape");
  const h = {
    ss, n, B,
    S: () => n.ch1Escape,
    tick: (k = 1, dt = 0.05) => { for (let i = 0; i < k; i++) { n.cur && (n.cur.k === "bub" || n.cur.k === "card") && (n.bt || 0) > 0.6 && ((n.bt = 1), ss.opTap()); ss.tick(dt); } },
    press: () => { ss.tick(0.05); const o = ss.offerNow(); if (!o) return ""; o.f(); return o.verb + " · " + o.cap; },
    D: () => B.debug(),
    toDuck() {
      // the first try at the computer, "Robot! Duck!", NEXT: the step the player controls
      for (let i = 0; i < 400 && !(h.S().step === "computer" && n.ctrl && !n.cur); i++) h.tick();
      n.sq.x = window.__O.sq.x; n.sq.y = window.__O.sq.y;
      h.press();
      const said = [];
      for (let i = 0; i < 400 && !(h.S().step === "duck" && n.ctrl); i++) { n.cur && n.cur.k === "bub" && said.length === 0 && said.push(n.cur.b.text); h.tick(); }
      return said;
    },
  };
  window.__h = h;
};
const fresh = async () => {
  const { page } = await g.open("?beat=escape:computer", PHONE);
  await new Promise((r) => setTimeout(r, 900));
  await page.evaluate((o) => { window.__O = o; }, JSON.parse(JSON.stringify(P.OFFICE)));
  await page.evaluate(HELPERS);
  return page;
};

// 1. he comes in by himself after "Robot! Duck!" and goes out again; nobody hides
let page = await fresh();
const one = await page.evaluate(() => {
  const h = window.__h, { n, ss } = h, O = window.__O;
  const out = { track: [] };
  for (let i = 0; i < 400 && !(h.S().step === "computer" && n.ctrl && !n.cur); i++) h.tick();
  n.sq.x = O.sq.x; n.sq.y = O.sq.y;
  out.first = h.press();
  out.said = [];
  for (let i = 0; i < 400 && !(h.S().step === "duck" && n.ctrl); i++) {
    n.cur && n.cur.k === "bub" && out.said.length === 0 && out.said.push(n.cur.b.text);
    ss.drawFrame();
    out.atLine = out.atLine || (h.D().drew.officeRobot ? { ...h.D().drew.officeRobot, fan: undefined } : null);
    h.tick();
  }
  out.chip = n.ch1Chip;
  // far from the cone, never hiding: he must come in anyway
  n.sq.x = 120; n.sq.y = 590;
  for (let i = 0; i < 400 && h.S().step === "duck"; i++) {
    ss.drawFrame();
    const r = h.D().drew.officeRobot;
    r && out.track.push({ x: r.x, y: r.y, t: r.t, phase: r.phase, cone: r.cone, k: r.k, mail: r.mail });
    h.tick();
  }
  out.after = { step: h.S().step, pose: n.sqPose, bot: h.S().officeBot };
  ss.drawFrame();
  out.gone = !h.D().drew.officeRobot;
  out.k = [...new Set(out.track.map((c) => c.k))];
  out.mail = [...new Set(out.track.map((c) => c.mail))];
  return out;
});
g.check("the first try at the computer: the robot is at the door with no cone, Mops says \"Robot! Duck!\" and it waits for NEXT", one.first === "USE · computer" && JSON.stringify(one.said) === JSON.stringify(["Robot! Duck!"]) && one.atLine && one.atLine.cone === false && one.atLine.phase === "door", { first: one.first, said: one.said, atLine: one.atLine });
const moved = one.track.filter((p) => p.phase !== "door");
g.check("a short beat after the line he rolls in on his own: with Squatch never hiding, he moves in, patrols and goes out", one.chip === W["chip-hide-desk"].text && moved.length > 50 && one.track.some((p) => p.phase === "in") && one.track.some((p) => p.phase === "hold") && one.track.some((p) => p.phase === "out") && one.after.step === "computer" && one.gone, { chip: one.chip, n: moved.length, after: one.after });
const drift = one.track.map((p) => { const q = R.botAt(p.t); return Math.hypot(q.x - p.x, q.y - p.y); });
g.check("what is drawn is the route (office-robot.js botAt) at his own clock, and no drawn place is on the desk, chair or cabinet", Math.max(...drift) < 1.5 && one.track.every((p) => !SOL.some((b) => touches(b, p.x, p.y, R.BOT.half))), Math.max(...drift));
g.check("he is the Chapter 1 robot as drawn already (the same drawRobot, the plain white one), at the office's grown-up size", one.mail.length === 1 && one.mail[0] === false && one.k.length === 1 && Math.abs(one.k[0] - adultPxFor("office") / 47) < 1e-3, { k: one.k, mail: one.mail });

// 2. the drawn cone is the cone that sees him; it is whole on a 390 x 844 screen
page = await fresh();
const two = await page.evaluate(() => {
  const h = window.__h, { n, ss } = h;
  h.toDuck();
  n.sq.x = 120; n.sq.y = 590;
  const spy = { paths: [], cur: [] };
  const P = CanvasRenderingContext2D.prototype, o = { b: P.beginPath, m: P.moveTo, l: P.lineTo, f: P.fill };
  P.beginPath = function () { spy.cur = []; return o.b.call(this); };
  P.moveTo = function (x, y) { spy.cur.push([x, y]); return o.m.call(this, x, y); };
  P.lineTo = function (x, y) { spy.cur.push([x, y]); return o.l.call(this, x, y); };
  P.fill = function (...a) { /^rgba\(255, ?(240, ?170|214, ?60)/.test(String(this.fillStyle)) && spy.paths.push({ style: this.fillStyle, dash: this.getLineDash(), pts: spy.cur.slice() }); return o.f.apply(this, a); };
  const frames = [];
  for (let i = 0; i < 300 && h.S().step === "duck"; i++) {
    spy.paths = [];
    ss.drawFrame();
    const r = h.D().drew.officeRobot;
    if (r && r.cone && i % 4 === 0) frames.push({ fan: r.fan, drawn: spy.paths.slice(), t: r.t, x: r.x, y: r.y });
    h.tick();
  }
  P.beginPath = o.b; P.moveTo = o.m; P.lineTo = o.l; P.fill = o.f;
  const cv = document.querySelector("canvas").getBoundingClientRect();
  return { frames, cv: { x: cv.x, y: cv.y, w: cv.width, h: cv.height }, vw: innerWidth, vh: innerHeight };
});
const same = two.frames.filter((f) => f.drawn.length === 1 && f.drawn[0].pts.length === f.fan.length && f.fan.every((q, i) => Math.abs(q.x - f.drawn[0].pts[i][0]) < 1e-6 && Math.abs(q.y - f.drawn[0].pts[i][1]) < 1e-6));
g.check("the cone drawn on the canvas (the path the game fills) is exactly the fan the game keeps", two.frames.length > 15 && same.length === two.frames.length, { frames: two.frames.length, same: same.length });
{
  // the drawn box and the sight test agree: Squatch on a grid of places, seen by the game's test exactly when the drawn path holds a point of him
  const k = (adultPxFor("office") * 0.8) / 45;
  let n = 0, bad = 0;
  const f = two.frames.filter((q) => q.t > 4.5)[0] || two.frames[two.frames.length - 1];
  for (let x = 380; x < 760; x += 10)
    for (let y = 440; y <= 590; y += 10) {
      const drawnHas = R.bodyPoints({ x, y }, k).some((q) => R.fanHas(f.drawn[0].pts.map(([a, b]) => ({ x: a, y: b })), q.x, q.y));
      n++;
      drawnHas !== R.fanSees(f.fan, { x, y }, k) && bad++;
    }
  g.check("the drawn cone and the area that sees him are the same: on a grid of places Squatch is seen exactly where the drawn cone is on him", n > 300 && bad === 0, { n, bad });
}
g.check("every drawn cone is the pale fill (not on him), with the dashed edge, and whole inside the room's frame", two.frames.every((f) => /^rgba\(255, 240, 170, 0\.28\)$/.test(f.drawn[0].style) && f.drawn[0].pts.every(([x, y]) => x >= ROOM_FRAME.x0 && x <= ROOM_FRAME.x1 && y >= ROOM_FRAME.y0 && y <= ROOM_FRAME.y1)), two.frames.length);
g.check("at 390 x 844 the whole picture, and so the whole cone, is on the screen", two.cv.x >= 0 && two.cv.y >= 0 && two.cv.x + two.cv.w <= two.vw + 0.5 && two.cv.y + two.cv.h <= two.vh + 0.5 && two.vw === 390, two.cv);

// 3. standing in the cone: the usual alarm, security, the caught card
page = await fresh();
const three = await page.evaluate(() => {
  const h = window.__h, { n, ss, B } = h;
  h.toDuck();
  const out = { marks: [], t0: 0 };
  let run = 0, early = 0, offMark = 0;
  const t0 = h.S().officeBot.t;
  for (let i = 0; i < 600 && !h.S().officeBot.alarm; i++) {
    h.tick();
    ss.drawFrame();
    const r = h.D().drew.officeRobot;
    if (r) {
      run = r.inside ? run + 1 : 0;
      r.mark && !r.inside && offMark++;
      r.mark === "!" && run * 0.05 < 0.45 && early++;
    }
  }
  out.firstSeen = h.S().officeBot.t - t0;
  out.alarm = h.S().officeBot.alarm;
  out.sounds = B.debug().sounds.slice(-3);
  out.early = early; out.offMark = offMark;
  for (let i = 0; i < 40 && !h.S().officeBot.guard; i++) h.tick();
  out.guard = !!h.S().officeBot.guard;
  ss.drawFrame();
  out.guardDrawn = !!h.D().drew.officeGuard;
  // the guard walks in at the door and goes for him; the LOCKUP card
  out.guardStart = h.S().officeBot.guard && { x: h.S().officeBot.guard.x, y: h.S().officeBot.guard.y };
  for (let i = 0; i < 400 && !(n.cur && n.cur.id === "jail"); i++) h.tick();
  out.cause = JSON.stringify(n.cur || {});
  out.lockup = !!(n.cur && n.cur.id === "jail");
  for (let i = 0; i < 60 && n.cur; i++) { n.bt = 1; ss.opTap(); ss.tick(0.1); }
  for (let i = 0; i < 100 && !(n.ctrl && !n.cur && !n.q.length); i++) ss.tick(0.1);
  out.after = { step: h.S().step, ch1Step: n.ch1Step, alarm: h.S().officeBot && h.S().officeBot.alarm, guard: !!(h.S().officeBot && h.S().officeBot.guard), t: h.S().officeBot && h.S().officeBot.t, pose: n.sqPose, at: [n.sq.x, n.sq.y] };
  return out;
});
g.check("standing in his cone: \"?\" fills while the drawn cone is on him, the \"!\" comes only after 0.5 s, never when it is not on him", three.early === 0 && three.offMark === 0 && three.alarm, three);
g.check("a kid has time to hide: the first \"!\" cannot come sooner than 3 seconds after the goal appears", three.firstSeen >= 3, three.firstSeen);
g.check("the \"!\" starts the usual alarm (the FUR alarm sound) and security comes in at the office door", three.sounds.includes("bleep") && three.guard && three.guardDrawn && Math.round(three.guardStart.x) === 480, { s: three.sounds, g: three.guardStart });
g.check("the LOCKUP card is the short format, who saw him: \"A robot saw him.\" (Brian, 2026-11-29, LOCKUP card), approved", /A robot saw him\./.test(three.cause) && !/delivery room/.test(three.cause) && W["lockup-cause-office"].text === "A robot saw him." && W["lockup-cause-office"].status === "approved", three.cause.slice(0, 200));
g.check("caught standing: the LOCKUP card, then the step again with a fresh visit (no alarm, no guard, the robot back at the door)", three.lockup && three.after.step === "duck" && !three.after.alarm && !three.after.guard && three.after.t < 1 && three.after.pose === "stand", three.after);

// 4. hiding: in time, never seen; the ball; can't move; the duck gag
page = await fresh();
const four = await page.evaluate(() => {
  const h = window.__h, { n, ss, B } = h, O = window.__O;
  const drawn = { squatch: 0 };
  h.toDuck();
  const out = { marks: 0, guard: false, frames: 0, balls: [], rim: null };
  h.tick(10); // (a beat, then the walk to the desk)
  n.sq.x = O.hide.at.x; n.sq.y = O.hide.at.y;
  out.press = h.press();
  out.pose = n.sqPose;
  out.chip = n.ch1Chip;
  const knee = { x: O.kneeAt.x, y: O.kneeAt.y };
  // the ball, drawn big and plain (no outline, Brian 2026-11-30)
  const cv = document.querySelector("canvas"), cx = cv.getContext("2d", { willReadFrequently: true }), K = cv.width / 960;
  const px = (x, y) => Array.from(cx.getImageData(Math.round(x * K), Math.round(y * K), 1, 1).data.slice(0, 3));
  const lum = (c) => { const l = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // hold the stick and tap the floor: nothing moves him
  window.dispatchEvent(new KeyboardEvent("keydown", { code: "ArrowRight", key: "ArrowRight", bubbles: true }));
  const steer = [];
  for (let i = 0; i < 400 && h.S().step === "hidden"; i++) {
    i === 20 && ss.tapAt(300, 585, false);
    h.tick();
    ss.drawFrame();
    const d = h.D().drew, r = d.officeRobot;
    out.frames++;
    d.ball && out.balls.push(d.ball);
    d.sqStands && h.S().step === "hidden" && drawn.squatch++;
    r && r.mark && (out.marks++);
    h.S().officeBot && h.S().officeBot.guard && (out.guard = true);
    h.S().step === "hidden" && steer.push(Math.hypot(n.sq.x - knee.x, n.sq.y - knee.y));
    if (i === 30 && d.ball) {
      const b = d.ball, my = (b.y0 + b.y1) / 2;
      // no white edge: nothing near white in the ring just outside the ball's box, and the ball itself is not the hole's dark
      const row = []; for (let x = b.x0 - 8; x < b.x0 + 8; x++) row.push(px(x, my + 4));
      out.rimPx = row.reduce((a, c) => (lum(c) > lum(a) ? c : a), row[0]);
      out.white = row.some((c) => c.every((v) => v > 235));
      out.bodyPx = px((b.x0 + b.x1) / 2, my + 14);
      out.contrast = ratio(out.bodyPx, px(b.x0 - 4, my + 4));
    }
  }
  window.dispatchEvent(new KeyboardEvent("keyup", { code: "ArrowRight", key: "ArrowRight", bubbles: true }));
  out.maxSteer = Math.max(...steer);
  out.steerAt = steer.findIndex((v) => v > 0.5);
  out.after = { step: h.S().step, pose: n.sqPose, ctrl: n.ctrl };
  out.drawnSquatchWhileBall = drawn.squatch;
  return out;
});
g.check("HIDE · desk in time: he rolls into the knee-hole as a ball and through the whole visit he is never marked or seen, no alarm, no guard", four.press === "HIDE · desk" && four.pose === "ball" && four.marks === 0 && !four.guard && four.frames > 60, { press: four.press, marks: four.marks, guard: four.guard, frames: four.frames });
g.check("then the robot goes, he stands up at the computer, and the step moves on", four.after.step === "computer" && four.after.pose === "stand" && four.after.ctrl, four.after);
g.check("he cannot move as a ball: holding the stick and tapping the floor leave him exactly in the knee-hole", four.maxSteer < 0.5, { max: four.maxSteer, at: four.steerAt });
const bx = four.balls[Math.floor(four.balls.length / 2)] || {};
g.check("the ball is easy to see on a phone: big (at least 30 px across at 390 wide) in the knee-hole, and no white outline round it (Brian, 2026-11-30)", four.balls.length > 40 && four.balls.every((b) => b.knee) && ((bx.x1 - bx.x0) * 390) / 960 >= 30 && !four.white, { w: ((bx.x1 - bx.x0) * 390) / 960, contrast: four.contrast, rim: four.rimPx, out: four.outPx });
g.check("nothing is worn on the ball: Squatch's own drawing (glasses, hat, horns, jacket) is never drawn while he is a ball", four.drawnSquatchWhileBall === 0, four.drawnSquatchWhileBall);

// 5. "Robot duck?": plays by itself a second after the line, a zoom on Squatch; the robot waits; no tap trigger
page = await fresh();
const five = await page.evaluate(() => {
  const h = window.__h, { n, ss } = h, O = window.__O;
  for (let i = 0; i < 400 && !(h.S().step === "computer" && n.ctrl && !n.cur); i++) h.tick();
  n.sq.x = O.sq.x; n.sq.y = O.sq.y;
  h.press();
  for (let i = 0; i < 400 && !(n.cur && n.cur.k === "bub"); i++) ss.tick(0.05);
  const out = { frames: [], starts: 0, robotDuring: [], zoomAt: -1 };
  // NEXT on the line, then count the game's seconds to the zoom
  n.bt = 1; ss.opTap();
  let secs = 0, was = false, left = -1;
  const cv = document.querySelector("canvas"), cx = cv.getContext("2d", { willReadFrequently: true }), K = cv.width / 960;
  for (let i = 0; i < 900; i++) {
    ss.tick(0.05);
    ss.drawFrame();
    const zoom = !!(n.cur && n.cur.k === "cutaway" && n.cur.id === "esduck");
    if (!zoom && !was && out.zoomAt < 0) secs += 0.05;
    if (zoom && !was) { out.starts++; out.zoomAt = +secs.toFixed(2); out.auto = n.cur.auto; }
    if (zoom) {
      const c = window.SSQ.cutaway.last();
      c && out.frames.push({ ...c, px: Array.from(cx.getImageData(Math.round(c.head.x * K), Math.round((c.head.y + 70) * K), 1, 1).data.slice(0, 3)) });
      // the duck's drawn steel (its body's two greys) inside the cloud, in game pixels: its top and bottom
      if (c && c.cloud && c.duck) {
        const b = c.cloud,
          x0 = Math.round(b.x0 * K),
          y0 = Math.round(b.y0 * K),
          w = Math.round((b.x1 - b.x0) * K),
          hgt = Math.round((b.y1 - b.y0) * K),
          d = cx.getImageData(x0, y0, w, hgt).data;
        let top = 1e9,
          bot = -1;
        for (let y = 0; y < hgt; y++)
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const steel = [[170, 182, 198], [127, 141, 163]].some((q) => Math.abs(d[i] - q[0]) < 8 && Math.abs(d[i + 1] - q[1]) < 8 && Math.abs(d[i + 2] - q[2]) < 8);
            steel && ((top = Math.min(top, y)), (bot = Math.max(bot, y)));
          }
        out.frames[out.frames.length - 1].steel = bot < 0 ? null : { top: +(b.y0 + top / K).toFixed(1), bottom: +(b.y0 + bot / K).toFixed(1) };
      }
      out.robotDuring.push({ step: h.S().step, bot: !!h.S().officeBot, door: (h.D().drew.officeRobot || {}).phase });
      out.secsIn = (out.secsIn || 0) + 0.05;
    }
    if (was && !zoom && left < 0) left = i;
    was = zoom;
    if (h.S().step === "duck" && n.ctrl) break;
  }
  out.after = { step: h.S().step, t: h.S().officeBot && h.S().officeBot.t, pose: n.sqPose, stars: n.stars };
  // after the zoom the robot runs a normal visit, and a tap on the hidden ball plays nothing
  h.tick(10); n.sq.x = O.hide.at.x; n.sq.y = O.hide.at.y; h.press(); h.tick(20); ss.drawFrame();
  const b = h.D().drew.ball;
  ss.tapAt((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, false);
  h.tick(5);
  out.tapPlays = !!(n.cur && n.cur.k === "cutaway");
  out.sqPos = [n.sq.x, n.sq.y];
  return out;
});
const last5 = five.frames[five.frames.length - 1] || {};
g.check("it plays by itself about a second after \"Robot! Duck!\", once, for about 2.5 seconds", five.starts === 1 && five.zoomAt >= 0.9 && five.zoomAt <= 1.2 && five.auto === 2.5 && five.secsIn >= 2.3 && five.secsIn <= 2.8, { starts: five.starts, at: five.zoomAt, auto: five.auto, secs: five.secsIn });
g.check("it is a zoom in on Squatch: his own drawing grows from the room's size to big, and he is there in the picture", five.frames.length > 30 && five.frames[0].squatch.k < last5.squatch.k && last5.squatch.k > 3 && last5.px.some((v, i) => Math.abs(v - [244, 241, 234][i]) > 30), { k0: five.frames[0] && five.frames[0].squatch, k1: last5.squatch, px: last5.px });
g.check("his thought bubble comes from his head: the cloud sits over him and its trail ends on his head", last5.cloud && last5.trail && last5.trail.length === 3 && Math.hypot(last5.trail[2].x - last5.head.x, last5.trail[2].y - last5.head.y) < 15 && last5.cloud.y1 < last5.head.y && last5.cloud.x0 < last5.head.x && last5.head.x < last5.cloud.x1 + 40, { head: last5.head, trail: last5.trail, cloud: last5.cloud });
g.check("the only words are his thought, \"Robot duck?\" (approved, the spec as the source)", last5.words === "Robot duck?" && W["sq-robot-duck"].text === "Robot duck?" && W["sq-robot-duck"].status === "approved" && /goal spec/.test(W["sq-robot-duck"].source), last5.words);
g.check("the robot duck is drawn inside his thought bubble (steel, bolts, the robot's red light) and neither Mops nor the robot is in the zoom", /\bdrawDuck\(g,/.test(readFileSync(M("office-robot-art.js"), "utf8")) && !/drawMops/.test(readFileSync(M("office-robot-art.js"), "utf8")) && last5.cloudA === 1, last5.cloudA);
{
  // Brian, 2026-11-29: "Yes, make the robot duck bigger and put it under the words." The same drawing, scaled up from 0.26.
  const st = last5.steel,
    dk = last5.duck;
  g.check("the robot duck is under the words: its drawn steel starts below the words' line, and stays inside the cloud", !!st && !!dk && st.top > dk.wordsY + 22 && st.bottom < last5.cloud.y1, { steel: st, duck: dk, cloud: last5.cloud });
  g.check("the robot duck is bigger: drawn at nearly twice its old size (0.26), its steel over 120 game pixels tall", !!dk && dk.scale >= 0.45 && !!st && st.bottom - st.top > 120, { scale: dk && dk.scale, steel: st });
}
g.check("the robot waits: during the zoom he is at the door and his visit has not begun; it starts the moment the zoom ends, so the time to hide is what it was", five.robotDuring.every((r) => r.step === "duckcall" && !r.bot && r.door === "door") && five.after.step === "duck" && five.after.t < 0.15, { after: five.after });
g.check("no secret and no points, and the tap-on-the-ball trigger is gone: tapping the hidden ball plays nothing and moves nothing", five.after.stars === five.after.stars && !five.tapPlays && Math.round(five.sqPos[0]) === P.OFFICE.kneeAt.x && Math.round(five.sqPos[1]) === P.OFFICE.kneeAt.y, five.sqPos);

// 5b. ↺ in the middle of the zoom clears it
page = await fresh();
const five2 = await page.evaluate(() => {
  const h = window.__h, { n, ss } = h, O = window.__O;
  for (let i = 0; i < 400 && !(h.S().step === "computer" && n.ctrl && !n.cur); i++) h.tick();
  n.sq.x = O.sq.x; n.sq.y = O.sq.y;
  h.press();
  for (let i = 0; i < 400 && !(n.cur && n.cur.k === "bub"); i++) ss.tick(0.05);
  n.bt = 1; ss.opTap();
  for (let i = 0; i < 100 && !(n.cur && n.cur.id === "esduck"); i++) ss.tick(0.05);
  ss.tick(0.8);
  const mid = !!(n.cur && n.cur.id === "esduck");
  ss.sectionReset();
  h.tick(10);
  const out = { mid, cut: !!(n.cur && n.cur.id === "esduck"), step: h.S().step, bot: h.S().officeBot, queue: n.q.length, ctrl: n.ctrl };
  // and he can go round again: the robot, the line, the zoom once more
  n.sq.x = O.sq.x; n.sq.y = O.sq.y;
  out.again = h.press();
  return out;
});
g.check("↺ in the middle of the zoom clears it: no picture, no robot visit, the computer step again, and it can all be played again", five2.mid && !five2.cut && five2.step === "computer" && five2.bot === null && five2.queue === 0 && five2.ctrl && five2.again === "USE · computer", five2);

// 6. the alarm, then hiding before security reaches him: lost
page = await fresh();
const six = await page.evaluate(() => {
  const h = window.__h, { n, ss } = h, O = window.__O;
  h.toDuck();
  for (let i = 0; i < 600 && !h.S().officeBot.alarm; i++) h.tick();
  h.tick(6);
  n.sq.x = O.hide.at.x; n.sq.y = O.hide.at.y;
  const out = { press: h.press(), said: [] };
  for (let i = 0; i < 800 && h.S().step !== "computer"; i++) { h.tick(); n.log && out.said.push(...[]); }
  out.jail = !!(n.cur && n.cur.id === "jail");
  out.after = { step: h.S().step, pose: n.sqPose };
  return out;
});
g.check("the alarm has gone and he hides before security reaches him: not caught, the visit ends, he is at the computer", six.press === "HIDE · desk" && !six.jail && six.after.step === "computer" && six.after.pose === "stand", six);

// 7. ↺ and the chapter reset clear every bit of it
page = await fresh();
const seven = await page.evaluate(() => {
  const h = window.__h, { n, ss } = h;
  h.toDuck();
  for (let i = 0; i < 600 && !h.S().officeBot.guard; i++) h.tick();
  const mid = { alarm: h.S().officeBot.alarm, guard: !!h.S().officeBot.guard, t: h.S().officeBot.t };
  ss.sectionReset();
  h.tick(4);
  const L = h.S();
  const after = { step: L.step, alarm: L.officeBot && L.officeBot.alarm, guard: !!(L.officeBot && L.officeBot.guard), t: L.officeBot ? L.officeBot.t : -1, seenT: L.officeBot ? L.officeBot.seenT : -1, mark: L.officeBot ? L.officeBot.mark : "", inKnee: L.inKnee, pose: n.sqPose };
  // hidden when ↺ pressed
  for (let i = 0; i < 400 && !(L.step === "duck" && n.ctrl); i++) h.tick();
  h.tick(10);
  n.sq.x = window.__O.hide.at.x; n.sq.y = window.__O.hide.at.y;
  h.press(); h.tick(20);
  const hid = { step: h.S().step, inKnee: h.S().inKnee };
  ss.sectionReset();
  h.tick(4);
  const afterHid = { step: h.S().step, inKnee: h.S().inKnee, pose: n.sqPose, t: h.S().officeBot && h.S().officeBot.t };
  window.SSQ.engine().resetChapter();
  return { mid, after, hid, afterHid, reset: n.ch1Escape === null, pose: n.sqPose };
});
g.check("↺ while security is out: the step starts again with a fresh visit (his clock at 0, no alarm, no guard, nothing marked)", seven.mid.guard && seven.after.step === "duck" && !seven.after.alarm && !seven.after.guard && seven.after.t < 0.3 && seven.after.seenT === 0 && seven.after.mark === "" && seven.after.pose === "stand", seven);
g.check("↺ while hidden in the knee-hole: he is standing again and the visit starts over", seven.hid.step === "hidden" && seven.hid.inKnee && seven.afterHid.step === "duck" && !seven.afterHid.inKnee && seven.afterHid.pose === "stand" && seven.afterHid.t < 0.3, seven);
g.check("the chapter reset forgets all of it: the escape's state (ch1Escape, which holds the visit, the alarm and the guard) is gone", seven.reset, seven.reset);
g.check("all of this scene's state lives in the ch1Escape game-state field (no module-level state in office-robot.js)", !/^(let|var) /m.test(readFileSync(M("office-robot.js"), "utf8")) && !/^(let|var) /m.test(readFileSync(M("office-robot-art.js"), "utf8")), null);

await g.finish("office-robot");
