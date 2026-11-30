/**
 * Fix 50 (late-night obstacles). No new words. The sleepwalker keeps the bay walk to the bin.
 *   1. The midnight snacker, main hall, the walk home (backhall): a thunk, then his cone sweeps. Held in the cone, the
 *      one capture rule starts, him its witness. Far from him, the cone is not drawn. The straight walk home stays
 *      outside the cone.
 *   2. The pizza bot, the escape night's walk from home to the bay (sneak), in the hallway: he leans out, and his cone
 *      pops out on that side. Held in it, the escape's capture rule starts. Far from him, the cone is not drawn. The
 *      straight walk through the hallway stays outside the cone.
 *   3. The Day 2 night watchers (2026-11-29): the slow-dancing couple (nighthall), the night jogger (nightway) and the
 *      tiny vacuum (backway). Each: the shared cone and the shared catch time, a fixed rhythm, a way through (a walk
 *      timed to it is not caught), the drawn cone equals what catches, the cone drawn whole while it is on screen; the
 *      jogger's cone starts only when his body is on screen, and a retry starts him over with the whole gap ahead.
 *   SSQ_PORT_OFFSET=2500 node tests/night-obstacles.mjs   (every port is its base plus the offset: startGame, and
 *   the later navigations reuse the page's own address)
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root } from "./game-page.mjs";

const { SNACKER } = await import(pathToFileURL(join(root, "src", "modules", "snacker.js")).href);
const { NIGHT_JOGGER, NIGHT_JOGGER_LAP } = await import(pathToFileURL(join(root, "src", "modules", "night-jogger.js")).href);
const { NIGHT_VACUUM, NIGHT_VACUUM_LAP } = await import(pathToFileURL(join(root, "src", "modules", "night-vacuum.js")).href);
const { NIGHT_DANCERS } = await import(pathToFileURL(join(root, "src", "modules", "night-dancers.js")).href);
const { SEEN_TOO_LONG_SECONDS } = await import(pathToFileURL(join(root, "src", "modules", "party-watch.js")).href);
const { PIZZA } = await import(pathToFileURL(join(root, "src", "modules", "pizza-bot.js")).href);
const g = await startGame({ port: 9814, name: "night-obstacles" });
const { page, errors } = await g.open("?beat=evening:142", { width: 1100, height: 800 });
await new Promise((q) => setTimeout(q, 900));

const shotDir = join(root, "docs", "audit-shots", "night-obstacles");
mkdirSync(shotDir, { recursive: true });

const snFar = await page.evaluate((SW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening");
  n.q = [];
  n.cur = null;
  B.jump("backhall");
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  const out = { farShows: 0, farFrames: 0, pathSeen: 0, pathFrames: 0 };
  // far from him and from both doorways (the hallway door is 905,320)
  const park = () => ((n.sq.x = 720), (n.sq.y = 540), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  const show = () => ((B.debug().drew || {}).cones || []).filter((c) => c.id === SW.id && c.show > 0).length;
  park();
  for (let i = 0; i < 120; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    out.farFrames++;
    show() && out.farShows++;
    // the straight walk home (hallway door to the home door) is never inside the cone
    for (let k = 0; k <= 8; k++) {
      n.sq.x = 905 + ((477 - 905) * k) / 8;
      n.sq.y = 320 + ((600 - 320) * k) / 8;
      n.sqPose = "stand";
      n.ch1Evening.pose = "stand";
      out.pathFrames++;
      B.seenNow() && out.pathSeen++;
    }
    park();
  }
  // the thunk plays as the warning starts
  const p = n.ch1Evening.snacker;
  p.t = SW.quiet - 0.05;
  p.thunk = -1;
  const before = (B.debug().sounds || {}).hide || 0;
  park();
  ss.tick(0.2);
  out.thunk = ((B.debug().sounds || {}).hide || 0) - before;
  // held in the sweep, one frame: the cone is drawn (the picture is taken of this frame)
  p.t = SW.quiet + SW.warn + SW.sweep * 0.5;
  const a = (SW.a0 + SW.a1) / 2,
    pt = { x: SW.x + Math.cos(a) * 130, y: SW.y - 28 + Math.sin(a) * 130 };
  n.sq.x = pt.x;
  n.sq.y = pt.y + 36;
  n.sqPose = "stand";
  n.ch1Evening.pose = "stand";
  ss.drawFrame();
  out.drawnNear = show() > 0;
  out.snacker = (B.debug().drew || {}).snacker || null;
  out.step = n.ch1Evening.step;
  out.room = n.room;
  return out;
}, SNACKER);
await page.screenshot({ path: join(shotDir, "snacker-cone.png") });
const snAlarm = await page.evaluate((SW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening"),
    a = (SW.a0 + SW.a1) / 2,
    pt = { x: SW.x + Math.cos(a) * 130, y: SW.y - 28 + Math.sin(a) * 130 };
  const hold = () => ((n.sq.x = pt.x), (n.sq.y = pt.y + 36), (n.sqPose = "stand"), (n.ch1Evening.pose = "stand"));
  const p = n.ch1Evening.snacker;
  let seen = false;
  for (let i = 0; i < 40 && !n.ch1Evening.alarm; i++) {
    hold();
    // keep the sweep on him (a tick would otherwise run the cone off)
    p.t = SW.quiet + SW.warn + SW.sweep * 0.5;
    seen = seen || B.seenNow();
    ss.tick(0.05);
    ss.drawFrame();
  }
  const al = n.ch1Evening.alarm,
    s = n.ch1Evening;
  if (al) {
    // play the alarm out (run, security, hide-or-caught) with him held still: the lockup card names who saw him
    let card = null;
    for (let i = 0; i < 600 && !card; i++) {
      hold();
      ss.tick(0.05);
      const c = n.cur;
      c && c.k === "bub" && /saw Squatch/.test(c.b && c.b.text || "") && (card = c.b.text);
      c && c.k === "card" && /saw Squatch/.test(JSON.stringify(c).slice(0, 4000)) && (card = (JSON.stringify(c).match(/[A-Z][a-z ]*saw Squatch[^"]*/) || [""])[0]);
      c && c.k === "bub" && ((n.bt = 1), ss.opTap());
    }
    return { by: al.w && al.w.id, who: al.who || "", card };
  }
  return al ? { by: al.w && al.w.id, who: al.who || "" } : { seen, ctrl: n.ctrl, cur: !!(n.cur), pose: s.pose, seenBy: s.seenBy, seenT: +(s.seenT || 0).toFixed(2), x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
}, SNACKER);

// ---------- the three Day 2 night watchers (couple, jogger, vacuum), Brian 2026-11-29 ----------
// One shared cone, a steady rhythm a kid can time, always a way through, the drawn cone equals what catches.
const url = page.url().replace(/\?.*$/, "");
await page.goto(url + "?beat=evening:142");
await new Promise((q) => setTimeout(q, 800));
const NW = await page.evaluate((C) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening");
  const ready = () => n.ctrl && !n.cur && !n.q.length;
  for (let i = 0; i < 200 && !ready(); i++) (n.cur && n.cur.b && ((n.bt = 1), ss.opTap()), ss.tick(0.05));
  const E = () => n.ch1Evening;
  const stand = (x, y) => ((n.sq.x = x), (n.sq.y = y), (n.sqPose = "stand"), (E().pose = "stand"));
  const open = (step) => {
    B.jumpBeat(step);
    for (let i = 0; i < 200 && !ready(); i++) (n.cur && n.cur.b && ((n.bt = 1), ss.opTap()), ss.tick(0.05));
    ss.tick(0.05);
    E().alarm = null;
  };
  const drawn = (id) => ((B.debug().drew || {}).cones || []).filter((c) => (Array.isArray(id) ? id.includes(c.id) : c.id === id));
  // does the drawn wedge (the numbers the picture was made from) hold the point? 0 inside, else pixels outside
  const wedge = (c, px, py) => {
    const dx = px - c.ox, dy = py - c.oy;
    let t = Math.atan2(dy, dx) - c.a;
    while (t > Math.PI) t -= 2 * Math.PI;
    while (t < -Math.PI) t += 2 * Math.PI;
    if (Math.abs(t) <= c.half) return Math.max(0, Math.hypot(dx, dy) - c.len);
    const edge = (ang) => {
      const ux = Math.cos(ang), uy = Math.sin(ang), k = Math.max(0, Math.min(c.len, dx * ux + dy * uy));
      return Math.hypot(dx - ux * k, dy - uy * k);
    };
    return Math.min(edge(c.a - c.half), edge(c.a + c.half));
  };
  // drawn cone equals catch: on a grid of floor spots, deep inside the drawn wedge he is seen; well outside it he is not
  const matchCatch = (ids, setT, times) => {
    let inside = 0, insideSeen = 0, outside = 0, outsideSeen = 0, bad = null;
    for (const tt of times) {
      for (let x = 60; x <= 900; x += 60)
        for (let y = 300; y <= 580; y += 40) {
          setT(tt);
          E().alarm = null;
          stand(x, y);
          ss.drawFrame();
          const cs = drawn(ids);
          if (!cs.length) continue;
          const dEye = Math.min(...cs.map((c) => wedge(c, x, y - 28))),
            dFeet = Math.min(...cs.map((c) => wedge(c, x, y)));
          const seen = !!B.seenNow();
          if (dEye === 0 && dFeet === 0) (inside++, seen ? insideSeen++ : (bad = bad || { x, y, tt, why: "inside, not seen" }));
          else if (dEye > 70 && dFeet > 70) (outside++, seen ? ((outsideSeen++), (bad = bad || { x, y, tt, why: "outside, seen" })) : 0);
        }
    }
    return { inside, insideSeen, outside, outsideSeen, bad };
  };
  // one walk by the game's own tap and clock; returns where it ended
  const walk = (tap, secs) => {
    ss.tapAt(tap[0], tap[1], false);
    let t = 0, seenAt = null;
    const room0 = n.room;
    for (; t < secs; t += 0.05) {
      ss.tick(0.05);
      if (E().alarm || E().seenBy) { seenAt = seenAt == null ? t : seenAt; }
      if (E().alarm || n.room !== room0) break;
    }
    return { room: n.room, alarm: !!E().alarm, by: E().alarm && E().alarm.w && E().alarm.w.id, t: +t.toFixed(2), seenAt };
  };
  const out = {};
  // alarm time held in the cone: ticks until the alarm
  const holdTime = (aim, keep) => {
    let t = 0;
    while (!E().alarm && t < 3) {
      keep && keep();
      aim();
      ss.tick(0.05);
      ss.drawFrame();
      t += 0.05;
    }
    return { alarm: !!E().alarm, t: +t.toFixed(2) };
  };

  // ----- the couple (nighthall) -----
  open("nighthall");
  const D = C.D;
  out.dRhythm = [];
  for (const base of [0, 1, 2]) {
    // the same moment of a turn, one full turn apart, shows the same beams
    const turn = (2 * Math.PI) / D.sweep;
    const row = [];
    for (const k of [0, 3, 6, 9]) {
      E().dancers.t = k + base * turn;
      stand(80, 580);
      ss.drawFrame();
      row.push(drawn(D.ids).map((c) => +((((c.a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)).toFixed(3))).join("/") + "@" + Math.round(drawn(D.ids)[0].ox));
    }
    out.dRhythm.push(row.join(" "));
  }
  // steady sweep: the angle moves by the same amount each second
  out.dRate = [];
  for (let i = 0; i < 6; i++) {
    E().dancers.t = i;
    ss.drawFrame();
    const a1 = drawn(D.ids)[0].a;
    E().dancers.t = i + 1;
    ss.drawFrame();
    out.dRate.push(+(drawn(D.ids)[0].a - a1).toFixed(3));
  }
  // way through: the walk from home's door to the hallway door, started at every second of a turn
  out.dWalk = [];
  for (let k = 0; k < 13; k++) {
    open("nighthall");
    E().dancers.t = k;
    n.sq.x = 477;
    n.sq.y = 556;
    out.dWalk.push(walk([930, 330], 9));
  }
  // cone visible on screen with Squatch far; shared numbers; drawn equals catch; time to the alarm
  open("nighthall");
  E().dancers.t = 2;
  stand(80, 580);
  ss.drawFrame();
  const dc = drawn(D.ids);
  out.dShow = dc.map((c) => c.show);
  out.dNum = dc.map((c) => [c.half, c.len]);
  out.dMatch = matchCatch(D.ids, (t) => (E().dancers.t = t), [0, 3, 6, 9]);
  open("nighthall");
  E().dancers.t = 0;
  out.dHold = holdTime(() => { const p = { x: D.x - D.hold / 2 + Math.cos(E().dancers.t * D.sweep) * 80, y: D.y + Math.sin(E().dancers.t * D.sweep) * 30 }; stand(p.x, p.y + 28); }, () => { E().dancers.t = 0; });

  // ----- the jogger (nightway) -----
  const J = C.J;
  open("nightway");
  E().jogger = null;
  ss.tick(0.05);
  const seenOn = [];
  for (let i = 0; i < Math.round((3 * C.JLAP) / 0.05); i++) {
    stand(80, 580);
    ss.tick(0.05);
    ss.drawFrame();
    const on = drawn(J.id).length > 0;
    seenOn.push(on);
  }
  // the on-screen runs: start time and length of each, in seconds
  const runs = [];
  let st = null;
  seenOn.forEach((on, i) => { if (on && st == null) st = i; if (!on && st != null) (runs.push([st * 0.05, (i - st) * 0.05]), (st = null)); });
  out.jRuns = runs;
  open("nightway");
  E().jogger = null;
  ss.tick(0.05);
  out.jWalk = walk([900, 340], 9);
  out.jCleared = E().jogger === null && E().step === "bin";
  // a walk that sets off just before he comes in is caught: the gap is what lets a kid through
  open("nightway");
  E().jogger = null;
  ss.tick(0.05);
  E().jogger.t = J.gap - 1;
  out.jLate = walk([900, 340], 9);
  open("nightway");
  E().jogger.t = J.gap + 1.2;
  stand(80, 580);
  ss.tick(0.05);
  ss.drawFrame();
  const jc = drawn(J.id);
  out.jShow = jc.map((c) => c.show);
  out.jNum = jc.map((c) => [c.half, c.len]);
  out.jMatch = matchCatch(J.id, (t) => { E().jogger.t = J.gap + t * 0.5; E().jogger.on = true; E().jogger.x = J.x0 + ((E().jogger.t - J.gap) / J.run) * (J.x1 - J.x0); }, [0.3, 1, 1.8, 2.6, 3.4, 4]);
  open("nightway");
  out.jHold = holdTime(() => { const j = E().jogger; stand(j.x + Math.cos(J.tilt) * 60, J.y + Math.sin(J.tilt) * 30 + 28 - 28); }, () => { E().jogger.t = J.gap + 1.5; E().jogger.on = true; });

  // the cone starts only when his body is on screen: just before he comes in, nothing is drawn and nothing catches
  open("nightway");
  E().jogger = null;
  ss.tick(0.05);
  out.jEdge = { coneBefore: 0, caughtBefore: false, coneNoBody: 0, rows: 0 };
  for (let t = J.gap - 0.6; t < J.gap + 2; t += 0.05) {
    E().jogger.t = t;
    stand(120, 372);
    E().jogger.on = t >= J.gap;
    ss.drawFrame();
    const cs = drawn(J.id), body = (B.debug().drew || {}).jogger;
    out.jEdge.rows++;
    if (t < J.gap) { out.jEdge.coneBefore += cs.length; out.jEdge.caughtBefore = out.jEdge.caughtBefore || !!B.seenNow(); }
    if (cs.length && !(body && body.x >= 0 && body.x <= 960)) out.jEdge.coneNoBody++;
  }
  // a retry (the step starts again after a catch) brings him in with the whole gap ahead, not mid-run
  open("nightway");
  E().jogger.t = J.gap + 2;
  E().jogger.on = true;
  E().alarm = { w: { id: J.id, x: 300, y: J.y }, phase: "shout" };
  B.jumpBeat("nightway");
  for (let i = 0; i < 20 && !(n.ctrl && !n.cur && !n.q.length); i++) (n.cur && n.cur.b && ((n.bt = 1), ss.opTap()), ss.tick(0.05));
  ss.tick(0.05);
  out.jRetry = { has: !!E().jogger, t: E().jogger ? +E().jogger.t.toFixed(2) : -1, on: E().jogger ? E().jogger.on : null, alarm: !!E().alarm };

  // ----- the vacuum (backway) -----
  const V = C.V;
  open("backway");
  E().vacuum = null;
  ss.tick(0.05);
  let prevBump = 0;
  const turns = [];
  for (let i = 0; i < Math.round((3 * C.VLAP) / 0.05); i++) {
    stand(80, 220);
    ss.tick(0.05);
    const v = E().vacuum;
    if (v.bump > 0 && prevBump === 0) turns.push([+(i * 0.05).toFixed(2), Math.round(v.x), v.face]);
    prevBump = v.bump;
  }
  out.vTurns = turns;
  out.vWalk = [];
  for (let k = 0; k < 8; k++) {
    open("backway");
    E().vacuum = null;
    ss.tick(0.05);
    for (let i = 0; i < Math.round((k * C.VLAP) / 8 / 0.05); i++) { stand(900, 600); ss.tick(0.05); }
    n.sq.x = 850; n.sq.y = 350;
    out.vWalk.push(walk([10, 332], 9).room);
    out.vCleared = E().vacuum === null && E().step === "backhall";
  }
  open("backway");
  stand(80, 220);
  ss.drawFrame();
  const vc = drawn(V.id);
  out.vShow = vc.map((c) => c.show);
  out.vNum = vc.map((c) => [c.half, c.len]);
  out.vMatch = matchCatch(V.id, (t) => { const v = E().vacuum; v.x = V.xa + (t / 9) * (V.xb - V.xa); v.face = 1; v.a = 0; v.bump = 0; }, [0, 3, 6, 9]);
  open("backway");
  out.vHold = holdTime(() => { const v = E().vacuum; stand(v.x + v.face * 60, v.y); }, () => { E().vacuum.x = 480; });

  return out;
}, { D: NIGHT_DANCERS, J: NIGHT_JOGGER, V: NIGHT_VACUUM, JLAP: NIGHT_JOGGER_LAP, VLAP: NIGHT_VACUUM_LAP });
const { readFileSync } = await import("node:fs");
const shared = readFileSync(join(root, "src", "game", "12-ch1-redesign.js"), "utf8"),
  SHARED = { len: +(shared.match(/STAND_CONE_LEN = (\d+)/) || [])[1], half: +(shared.match(/STAND_CONE_HALF = ([\d.]+)/) || [])[1] };
const same = (nums) => nums.length > 0 && nums.every(([h, l]) => h === SHARED.half && l === SHARED.len);
const near = (a, b, e = 0.02) => Math.abs(a - b) <= e;
const MATCH = (m) => m.inside >= 10 && m.insideSeen === m.inside && m.outside >= 100 && m.outsideSeen === 0;
g.check("night watchers: the shared cone is 210 long, 0.42 wide", SHARED.len === 210 && SHARED.half === 0.42, SHARED);
g.check("night watchers: no cone numbers of their own", ![NIGHT_JOGGER, NIGHT_VACUUM, NIGHT_DANCERS].some((t) => "len" in t || "half" in t || "spin" in t));
g.check("night watchers: the catch time is the shared one (0.8 s, a frame more)", SEEN_TOO_LONG_SECONDS === 0.8 && [NW.dHold, NW.jHold, NW.vHold].every((h) => h.alarm && h.t >= 0.8 && h.t <= 0.95), [NW.dHold, NW.jHold, NW.vHold]);
// the couple
g.check("couple: every beam is the shared cone", same(NW.dNum), NW.dNum);
g.check("couple: a fixed rhythm, the beams turn the same amount each second", NW.dRate.every((r) => near(r, NIGHT_DANCERS.sweep, 0.002)), NW.dRate);
g.check("couple: the same beams one full turn apart", NW.dRhythm.every((row) => row.split(" ").map((c) => c.split("@")[0]).join(" ") === NW.dRhythm[0].split(" ").map((c) => c.split("@")[0]).join(" ")), NW.dRhythm);
g.check("couple: a way through, a walk timed to the turn gets to the hallway door uncaught (10 of the 13 starts, one a second over a turn; the first one too)", NW.dWalk[0].room === "passage" && NW.dWalk.filter((w) => w.room === "passage" && !w.alarm).length === 10, NW.dWalk.map((w) => w.room));
g.check("couple: cones are drawn whole with Squatch far", NW.dShow.length === 2 && NW.dShow.every((x) => x === 1), NW.dShow);
g.check("couple: drawn cone equals catch", MATCH(NW.dMatch), NW.dMatch);
// the jogger
g.check("jogger: his cone is the shared cone", same(NW.jNum), NW.jNum);
g.check("jogger: a fixed rhythm, he is on screen the same time each lap, one lap apart", NW.jRuns.length >= 3 && NW.jRuns.every(([st, len], i) => near(st - NW.jRuns[0][0], i * NIGHT_JOGGER_LAP, 0.1) && near(len, NW.jRuns[0][1], 0.1)), NW.jRuns);
g.check("jogger: out of sight at least 2.5 s a lap, with room to walk the whole hallway (about 4.5 s)", NIGHT_JOGGER.gap >= 4.6, NIGHT_JOGGER);
g.check("jogger: a walk from the hall door to the bay door, set off as he leaves, gets through uncaught", NW.jWalk.room === "hangar" && !NW.jWalk.alarm, NW.jWalk);
g.check("jogger: set off just before he comes in, the same walk is caught (the gap is the way through)", NW.jLate.alarm && NW.jLate.by === NIGHT_JOGGER.id, NW.jLate);
g.check("jogger: his cone starts only when his body is on screen (nothing drawn or caught before, no cone without him)", NW.jEdge.rows > 20 && NW.jEdge.coneBefore === 0 && !NW.jEdge.caughtBefore && NW.jEdge.coneNoBody === 0, NW.jEdge);
g.check("jogger: a retry starts him over, the whole gap ahead, no alarm left", NW.jRetry.has && NW.jRetry.t < 0.3 && NW.jRetry.on === false && !NW.jRetry.alarm, NW.jRetry);
g.check("jogger and vacuum: the next step (the door walked through) clears them", NW.jCleared && NW.vCleared, [NW.jCleared, NW.vCleared]);
g.check("jogger: his cone is drawn whole, always, while he is on screen", NW.jShow.length === 1 && NW.jShow[0] === 1, NW.jShow);
g.check("jogger: drawn cone equals catch", MATCH(NW.jMatch), NW.jMatch);
// the vacuum
g.check("vacuum: its cone is the shared cone", same(NW.vNum), NW.vNum);
g.check("vacuum: a fixed rhythm, it turns at the same two points, the same time apart, every lap", NW.vTurns.length >= 5 && NW.vTurns.every(([t, x, f], i) => x === (i % 2 ? NIGHT_VACUUM.xb : NIGHT_VACUUM.xa) && near(t - NW.vTurns[0][0], i * (NIGHT_VACUUM_LAP / 2), 0.1)), NW.vTurns);
g.check("vacuum: a walk along the doors' line from the bay door to the hall door gets through uncaught at every point of its lap", NW.vWalk.length === 8 && NW.vWalk.every((r) => r === "hall"), NW.vWalk);
g.check("vacuum: its cone is drawn whole, always, while it is on screen", NW.vShow.length === 1 && NW.vShow[0] === 1, NW.vShow);
g.check("vacuum: drawn cone equals catch", MATCH(NW.vMatch), NW.vMatch);

await page.goto(url + "?beat=escape");
await new Promise((q) => setTimeout(q, 700));
const pzFar = await page.evaluate((PW) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape");
  n.q = [];
  n.cur = null;
  B.jump("sneak");
  n.room = "passage";
  n.sqPose = "stand";
  n.ch1Escape.pose = "stand";
  n.moPose = "hidden";
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  const out = { farShows: 0, farFrames: 0, pathSeen: 0, pathFrames: 0 };
  const park = () => ((n.sq.x = 780), (n.sq.y = 360), (n.sqPose = "stand"), (n.ch1Escape.pose = "stand"));
  const show = () => ((B.debug().drew || {}).cones || []).filter((c) => c.id === PW.id && c.show > 0).length;
  const sees = () => !!(B.debug().drew || {}).pizzaSees;
  park();
  for (let i = 0; i < 140; i++) {
    park();
    ss.tick(0.05);
    ss.drawFrame();
    out.farFrames++;
    show() && out.farShows++;
    n.ch1Escape.pizza.t = PW.hidden + PW.peek * 0.5;
    for (let k = 0; k <= 8; k++) {
      n.sq.x = 96 + ((920 - 96) * k) / 8;
      n.sq.y = 345 + ((330 - 345) * k) / 8;
      n.sqPose = "stand";
      n.ch1Escape.pose = "stand";
      ss.drawFrame();
      out.pathFrames++;
      sees() && out.pathSeen++;
    }
    park();
  }
  const p = n.ch1Escape.pizza;
  p.t = PW.hidden + PW.peek * 0.5;
  const x = PW.x + PW.lean,
    pt = { x: x + Math.cos(PW.a) * 80, y: PW.y - 28 + Math.sin(PW.a) * 80 };
  n.sq.x = pt.x;
  n.sq.y = pt.y + 36;
  n.sqPose = "stand";
  n.ch1Escape.pose = "stand";
  ss.drawFrame();
  out.drawnNear = show() > 0;
  out.pizza = (B.debug().drew || {}).pizza || null;
  out.sqOver = !!(B.debug().drew || {}).pizzaSqOver;
  out.step = n.ch1Escape.step;
  out.room = n.room;
  return out;
}, PIZZA);
await page.screenshot({ path: join(shotDir, "pizza-bot-cone.png") });
const pzAlarm = await page.evaluate((PW) => {
  const ss = window.__ss,
    n = ss.op,
    x = PW.x + PW.lean,
    pt = { x: x + Math.cos(PW.a) * 80, y: PW.y - 28 + Math.sin(PW.a) * 80 };
  const hold = () => ((n.sq.x = pt.x), (n.sq.y = pt.y + 36), (n.sqPose = "stand"), (n.ch1Escape.pose = "stand"));
  const p = n.ch1Escape.pizza;
  for (let i = 0; i < 40; i++) {
    if (!n.ch1Escape) break;
    hold();
    p.t = PW.hidden + PW.peek * 0.5;
    ss.tick(0.05);
    const es = n.ch1Escape;
    if (es && es.pizzaCaught === PW.id) return { by: es.pizzaCaught };
    if (n.cur && n.cur.id === "jail") return { by: PW.id, card: true };
  }
  const es = n.ch1Escape;
  return { by: es && es.pizzaCaught, ctrl: n.ctrl, cur: n.cur && n.cur.id, x: Math.round(n.sq.x), y: Math.round(n.sq.y), step: es && es.step, room: n.room };
}, PIZZA);

g.check("snacker: the walk home through the main hall", snFar.step === "backhall" && snFar.room === "hall", snFar);
g.check("snacker: far from him, his cone is not drawn", snFar.farFrames > 40 && snFar.farShows === 0, snFar);
g.check("snacker: the door-to-door walk stays outside his cone", snFar.pathFrames > 40 && snFar.pathSeen === 0, snFar);
g.check("snacker: the thunk plays as the warning", snFar.thunk >= 1, snFar);
g.check("snacker: he is drawn", !!snFar.snacker, snFar.snacker);
g.check("snacker: near him while the cone sweeps, it is drawn", snFar.drawnNear, snFar);
g.check("snacker: held in his cone, the alarm starts, him its witness", !!snAlarm && snAlarm.by === SNACKER.id, snAlarm);
g.check("snacker: he is Lou, the alien janitor (Brian 2026-11-29, H)", SNACKER.who === "lou" && !("guest" in SNACKER));
g.check("snacker: caught by him, the lockup card says a worker saw Squatch", !!snAlarm && /^A worker saw Squatch/.test(snAlarm.card || ""), snAlarm);
g.check("pizza bot: the escape night's hallway, on the walk to the bay", pzFar.step === "sneak" && pzFar.room === "passage", pzFar);
g.check("pizza bot: far from him, his cone is not drawn", pzFar.farFrames > 40 && pzFar.farShows === 0, pzFar);
g.check("pizza bot: the door-to-door walk stays outside his cone", pzFar.pathFrames > 40 && pzFar.pathSeen === 0, pzFar);
g.check("pizza bot: he is drawn", !!pzFar.pizza, pzFar.pizza);
g.check("pizza bot: near him while he peeks, his cone is drawn", pzFar.drawnNear, pzFar);
g.check("pizza bot: Squatch is drawn over the cone, not under it (as by the snacker)", pzFar.sqOver, pzFar);
g.check("pizza bot: held in his cone, the alarm starts, him its witness", !!pzAlarm && pzAlarm.by === PIZZA.id, pzAlarm);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("night-obstacles");
