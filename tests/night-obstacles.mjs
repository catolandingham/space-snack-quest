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
const { NIGHT_JOGGER, NIGHT_JOGGER_LAP, NIGHT_JOGGER_PATH } = await import(pathToFileURL(join(root, "src", "modules", "night-jogger.js")).href);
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
const NWparts = [];
for (const only of ["couple", "nightway", "retry", "vacuum"]) {
  await page.goto(url + "?beat=evening:142");
  await new Promise((q) => setTimeout(q, 800));
  NWparts.push(await page.evaluate((C) => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-evening");
  const ready = () => n.ctrl && !n.cur && !n.q.length;
  for (let i = 0; i < 200 && !ready(); i++) (n.cur && n.cur.b && ((n.bt = 1), ss.opTap()), ss.tick(0.05));
  const E = () => n.ch1Evening;
  const stand = (x, y) => ((n.sq.x = x), (n.sq.y = y), (n.sqPose = "stand"), (E().pose = "stand"));
  const open = (step) => {
    n.walkTo = null;
    stand(80, 580);
    B.jumpBeat(step);
    for (let i = 0; i < 200 && !ready(); i++) (n.cur && n.cur.b && ((n.bt = 1), ss.opTap()), ss.tick(0.05));
    ss.tick(0.05);
    E().alarm = null;
    n.walkTo = null;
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
          const seen = !!B.seenNow(ids);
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

  if (C.only === "couple") {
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

  }
  if (C.only === "nightway") {
  // ----- the jogger (nightway out, backway home): one oval, both walks -----
  const J = C.J;
  out.j = {};
  // the lap's position and heading, from the game's own state, a lap apart
  const startAt = { nightway: [110, 350], backway: [850, 350] };
  const exitTap = { nightway: [930, 330], backway: [30, 330] };
  const follow = {
    nightway: { done: (j) => j.x > 700 && j.y < 400 },
    backway: { done: (j) => j.x < 300 && j.y > 480 },
  };
  for (const step of [C.only]) {
    const R = (out.j[step] = {});
    // ---- the same loop every lap, always on screen, always on the floor, cone whole ----
    open(step);
    E().jogger = null;
    ss.tick(0.05);
    if (!E().jogger) throw new Error('DBG ' + JSON.stringify([step, n.room, E().step, !!E().alarm, n.ctrl, !!n.cur, n.sq.x, n.sq.y]));
    const first = { x: E().jogger.x, y: E().jogger.y, h: E().jogger.h };
    R.start = [Math.round(first.x), Math.round(first.y)];
    R.laps = [];
    R.bad = 0;
    R.show = [];
    let t = 0;
    for (let lap = 0; lap < 3; lap++) {
      const sx = [];
      for (let i = 0; i < Math.round(C.JLAP / 0.05); i++) {
        stand(80, 580);
        E().alarm = null;
        ss.tick(0.05);
        E().alarm = null;
        ss.drawFrame();
        const j = E().jogger;
        if (!(j.x >= 0 && j.x <= 960 && j.y >= 330 && j.y <= 560)) R.bad++;
        const cs = drawn(J.id);
        if (!cs.length) R.bad++;
        else R.show.push(cs[0].show);
        if (i === 0) sx.push([Math.round(j.x), Math.round(j.y), +j.h.toFixed(2)]);
      }
      R.laps.push(sx[0]);
    }
    // ---- follow behind him at walking pace, from the door he comes in by to the door he goes out by ----
    const vStarts = [null];
    R.follow = { tried: 0, passed: 0, first: null, caughtBy: {} };
    for (const vs of vStarts) {
      open(step);
      E().jogger = null;
      E().vacuum = null;
      ss.tick(0.05);
      vs && (E().vacuum = { ...vs });
      n.sq.x = startAt[step][0];
      n.sq.y = startAt[step][1];
      let following = true, res = "?", tt = 0;
      for (; tt < 30; tt += 0.05) {
        const j = E().jogger;
        if (following && follow[step].done(j)) ((following = false), ss.tapAt(exitTap[step][0], exitTap[step][1], false));
        if (following && Math.round(tt / 0.05) % 4 === 0) ss.tapAt(j.x - Math.cos(j.h) * 80, j.y - Math.sin(j.h) * 80, false);
        ss.tick(0.05);
        if (E().alarm) { res = "caught"; const by = E().alarm.w && E().alarm.w.id; R.follow.caughtBy[by] = (R.follow.caughtBy[by] || 0) + 1; (R.follow.at = R.follow.at || []).push([Math.round(n.sq.x), Math.round(n.sq.y), Math.round(E().vacuum ? E().vacuum.x : -1), +tt.toFixed(1)]); break; }
        if (n.room !== "passage") { res = n.room; break; }
      }
      R.follow.tried++;
      if (res === (step === "nightway" ? "hangar" : "hall")) {
        R.follow.passed++;
        R.follow.first = R.follow.first || { t: +tt.toFixed(1) };
        R.cleared = R.cleared !== false && E().jogger === null && E().vacuum === null;
      }
    }
    // ---- cutting in front of him is caught: standing in the lane ahead of him as he comes ----
    open(step);
    E().jogger = null;
    ss.tick(0.05);
    const ahead = step === "nightway" ? [520, J.yBack] : [420, J.yFront];
    let cres = "?";
    for (let i = 0; i < Math.round(C.JLAP / 0.05) && !E().alarm; i++) {
      stand(ahead[0], ahead[1]);
      ss.tick(0.05);
    }
    R.front = E().alarm && E().alarm.w && E().alarm.w.id;
    // ---- standing still at a turn end is caught when he comes round ----
    open(step);
    E().jogger = null;
    ss.tick(0.05);
    const turn = step === "nightway" ? [850, 380] : [125, 500];
    for (let i = 0; i < Math.round((C.JLAP + 2) / 0.05) && !E().alarm; i++) {
      stand(turn[0], turn[1]);
      ss.tick(0.05);
    }
    R.turn = E().alarm && E().alarm.w && E().alarm.w.id;
    // ---- the cone is the shared cone; drawn equals catch; time to the alarm ----
    open(step);
    stand(80, 580);
    ss.tick(0.05);
    ss.drawFrame();
    const jc = drawn(J.id);
    R.num = jc.map((c) => [c.half, c.len]);
    R.match = matchCatch(J.id, (tm) => { E().jogger.s = (tm / 8) * C.JPATH; ss.tick(0.001); }, [0, 1, 2, 3, 4, 5, 6, 7]);
    stand(80, 580);
  }
  }
  if (C.only === "retry") {
  const J = C.J;
  // a retry (the step starts again after a catch) puts him back at the same place
  open("nightway");
  E().jogger = null;
  ss.tick(0.05);
  const j0 = { x: Math.round(E().jogger.x), y: Math.round(E().jogger.y) };
  for (let i = 0; i < 100; i++) { stand(80, 580); ss.tick(0.05); }
  E().alarm = { w: { id: J.id, x: 300, y: J.yBack }, phase: "shout" };
  B.jumpBeat("nightway");
  for (let i = 0; i < 20 && !(n.ctrl && !n.cur && !n.q.length); i++) (n.cur && n.cur.b && ((n.bt = 1), ss.opTap()), ss.tick(0.05));
  E().jogger = null;
  ss.tick(0.05);
  out.jRetry = { same: Math.abs(E().jogger.x - j0.x) < 12 && Math.abs(E().jogger.y - j0.y) < 12, alarm: !!E().alarm, j0, now: [Math.round(E().jogger.x), Math.round(E().jogger.y)] };

  }
  if (C.only === "vacuum") {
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
    if (v.bump > 0 && prevBump === 0) turns.push([+(i * 0.05).toFixed(2), Math.round(v.x), v.dir]);
    prevBump = v.bump;
  }
  out.vTurns = turns;
  // walking straight along the back wall, the middle or the front, from 28 start moments over one lap (the vacuum alone on this walk)
  out.vWalk = {};
  const STARTS = 28;
  for (const line of [330, 440, 560]) {
    const row = [];
    for (let k = 0; k < STARTS; k++) {
      open("backway");
      for (let i = 0; i < Math.round((k * C.VLAP) / STARTS / 0.05); i++) { stand(900, 600); ss.tick(0.05); }
      n.sq.x = 850; n.sq.y = line;
      row.push(walk([10, line], 9).alarm ? "C" : ".");
    }
    out.vWalk[line] = row.join("");
  }
  // nothing is drawn above the floor line (y 256): its body, all lap
  open("backway");
  out.vFloor = 0;
  for (let i = 0; i < Math.round(C.VLAP / 0.05); i++) { stand(80, 220); E().alarm = null; ss.tick(0.05); ss.drawFrame(); const v = E().vacuum; if (v.y < 256) out.vFloor++; }
  open("backway");
  stand(80, 220);
  ss.drawFrame();
  const vc = drawn(V.id);
  out.vShow = vc.map((c) => c.show);
  out.vNum = vc.map((c) => [c.half, c.len]);
  out.vMatch = matchCatch(V.id, (t) => { const v = E().vacuum, u = 0.1 + 0.8 * (t / 9); v.x = V.a.x + (V.b.x - V.a.x) * u; v.y = V.a.y + (V.b.y - V.a.y) * u; v.a = Math.atan2(V.b.y - V.a.y, V.b.x - V.a.x); v.face = 1; v.dir = 1; v.bump = 0; v.spin = 0; }, [0, 3, 6, 9]);
  open("backway");
  stand(80, 220);
  ss.tick(0.05);
  out.vHold = holdTime(() => { const v = E().vacuum; stand(v.x + Math.cos(v.a) * 60, v.y + Math.sin(v.a) * 30); }, () => { const v = E().vacuum; v.u = 0.5; v.x = (V.a.x + V.b.x) / 2; v.y = (V.a.y + V.b.y) / 2; });

  }
  return out;
}, { D: NIGHT_DANCERS, J: NIGHT_JOGGER, V: NIGHT_VACUUM, JLAP: NIGHT_JOGGER_LAP, VLAP: NIGHT_VACUUM_LAP, JPATH: NIGHT_JOGGER_PATH, only }));
}
const NW = { j: {} };
for (const part of NWparts) (Object.assign(NW, { ...part, j: { ...NW.j, ...(part.j || {}) } }));
process.env.NIGHT_VERBOSE && console.log(JSON.stringify({ vWalk: NW.vWalk, follow: NW.j.nightway.follow, turn: NW.j.nightway.turn }));
const { readFileSync } = await import("node:fs");
const shared = readFileSync(join(root, "src", "game", "12-ch1-redesign.js"), "utf8"),
  SHARED = { len: +(shared.match(/STAND_CONE_LEN = (\d+)/) || [])[1], half: +(shared.match(/STAND_CONE_HALF = ([\d.]+)/) || [])[1] };
const same = (nums) => nums.length > 0 && nums.every(([h, l]) => h === SHARED.half && l === SHARED.len);
const near = (a, b, e = 0.02) => Math.abs(a - b) <= e;
const MATCH = (m) => m.inside >= 10 && m.insideSeen === m.inside && m.outside >= 100 && m.outsideSeen === 0;
g.check("night watchers: the shared cone is 210 long, 0.42 wide", SHARED.len === 210 && SHARED.half === 0.42, SHARED);
g.check("night watchers: no cone numbers of their own", ![NIGHT_JOGGER, NIGHT_VACUUM, NIGHT_DANCERS].some((t) => "len" in t || "half" in t || "spin" in t));
g.check("night watchers: the catch time is the shared one (0.8 s, a frame more)", SEEN_TOO_LONG_SECONDS === 0.8 && [NW.dHold, NW.vHold].every((h) => h.alarm && h.t >= 0.8 && h.t <= 0.95), [NW.dHold, NW.vHold]);
// the couple
g.check("couple: every beam is the shared cone", same(NW.dNum), NW.dNum);
g.check("couple: a fixed rhythm, the beams turn the same amount each second", NW.dRate.every((r) => near(r, NIGHT_DANCERS.sweep, 0.002)), NW.dRate);
g.check("couple: the same beams one full turn apart", NW.dRhythm.every((row) => row.split(" ").map((c) => c.split("@")[0]).join(" ") === NW.dRhythm[0].split(" ").map((c) => c.split("@")[0]).join(" ")), NW.dRhythm);
g.check("couple: a way through, a walk timed to the turn gets to the hallway door uncaught (10 of the 13 starts, one a second over a turn; the first one too)", NW.dWalk[0].room === "passage" && NW.dWalk.filter((w) => w.room === "passage" && !w.alarm).length === 10, NW.dWalk.map((w) => w.room));
g.check("couple: cones are drawn whole with Squatch far", NW.dShow.length === 2 && NW.dShow.every((x) => x === 1), NW.dShow);
g.check("couple: drawn cone equals catch", MATCH(NW.dMatch), NW.dMatch);
// the jogger, on both walks through the hallway
for (const step of ["nightway"]) {
  const R = NW.j[step];
  g.check(`jogger (${step}): his cone is the shared cone`, same(R.num), R.num);
  g.check(`jogger (${step}): the same oval every lap, always on screen and on the floor, one whole cone drawn all the time`, R.bad === 0 && R.show.length > 100 && R.show.every((x) => x === 1) && R.laps.every((l) => Math.abs(l[0] - R.laps[0][0]) <= 6 && Math.abs(l[1] - R.laps[0][1]) <= 6 && Math.abs(l[2] - R.laps[0][2]) <= 0.06), R);
  g.check(`jogger (${step}): following behind him at walking pace, door to door, gets through uncaught `, R.follow.passed === 1, R.follow);
  g.check(`jogger (${step}): standing in the lane in front of him is caught`, R.front === NIGHT_JOGGER.id, R.front);
  g.check(`jogger (${step}): standing still at a turn end is caught when he comes round`, R.turn === NIGHT_JOGGER.id, R.turn);
  g.check(`jogger (${step}): drawn cone equals catch`, MATCH(R.match), R.match);
  g.check(`jogger (${step}): the next step (the door walked through) clears him`, R.cleared, R.cleared);
}
g.check("jogger: his pace is 90% of the walk (190)", Math.abs(NIGHT_JOGGER.speed / 190 - 0.9) < 0.01, NIGHT_JOGGER.speed);
g.check("jogger: a retry puts him back at the same place, no alarm left", NW.jRetry.same && !NW.jRetry.alarm, NW.jRetry);
// the vacuum
g.check("vacuum: its cone is the shared cone", same(NW.vNum), NW.vNum);
g.check("vacuum: a fixed rhythm, it turns at the same two ends, the same time apart, every lap", NW.vTurns.length >= 5 && NW.vTurns.every(([t, x, d], i) => x === Math.round(i % 2 ? NIGHT_VACUUM.a.x : NIGHT_VACUUM.b.x) && d === (i % 2 ? -1 : 1) && (i === 0 || near(t - NW.vTurns[i - 1][0], NIGHT_VACUUM_LAP / 2, 0.1))), NW.vTurns);
{
  const N = 28;
  for (const line of [330, 440, 560]) {
    const row = NW.vWalk[line],
      pass = [...row].map((c, i) => (c === "." ? i : -1)).filter((i) => i >= 0),
      caught = N - pass.length;
    g.check(`vacuum: walking straight along y ${line} from the bay door is caught from ${caught} of ${N} start moments and gets through from ${pass.length}: a walk timed to its patrol`, caught >= 8 && pass.length >= 4, row);
    g.check(`vacuum: y ${line}, the walks one second (2 of the ${N} steps over a lap) early or late of the window are caught`, pass.some((p) => row[(p + N - 2) % N] === "C") && pass.some((p) => row[(p + 2) % N] === "C"), row);
  }
}
g.check("vacuum: nothing of it is drawn above the floor line", NW.vFloor === 0, NW.vFloor);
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
