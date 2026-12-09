/**
 * The tiny vacuum on the escape night's walk home from the snack bar (escape.js step "gohome", the party hall; Brian,
 * 2026-11-29 "A", 2026-12-04 "yes", 2026-12-08 picked it again). The same vacuum as night one's walk back through the
 * hallway (night-vacuum.js), on a line of its own across the hall's floor (escape-place.js ES_HALL_VACUUM).
 *   1. It is there on the walk home, drawn, and drives its line, back and forth, with the beep at each end.
 *   2. It drives its line without driving through anything solid in the hall.
 *   3. Held in its cone (the shared one), it beeps and spins, and only then the one capture rule: the LOCKUP card,
 *      "A robot saw him." (approved), no new words.
 *   4. It can be got past: walking from the bar's aisle to the home door at an ordinary pace, along the back or across
 *      the middle, some starts in a lap get through and some are caught (it is an obstacle, not a wall).
 *   5. Night one's vacuum still drives the hallway's own line (its default).
 *   SSQ_PORT_OFFSET=2700 node tests/escape-walk-home-vacuum.mjs
 */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root } from "./game-page.mjs";

const M = (f) => import(pathToFileURL(join(root, "src", "modules", f)).href);
const { NIGHT_VACUUM, newNightVacuum, nightVacuumTick } = await M("night-vacuum.js");
const { ES_HALL_VACUUM, ES_BAR } = await M("escape-place.js");
const { LUNCH_SOLIDS } = await M("lunch-sneak-place.js");
const { HALL } = await M("party-hall.js");
const g = await startGame({ port: 9871, name: "escape walk home vacuum" });
const SIZE = { width: 1100, height: 800 };

// ---------- without a browser ----------
{
  const v = newNightVacuum(ES_HALL_VACUUM),
    pts = [];
  for (let i = 0; i < 30 * 30; i++) (nightVacuumTick(v, 1 / 30, false), pts.push({ x: v.x, y: v.y }));
  const inSolid = pts.filter((p) => LUNCH_SOLIDS.some((b) => p.x > b.x0 - 37 && p.x < b.x1 + 37 && p.y > b.y0 && p.y < b.y1 + 14));
  g.check("2. its line in the hall never drives its body through a solid of the hall (the plant, the crates' spot, the bar)", inSolid.length === 0, inSolid.slice(0, 3));
  const ys = pts.map((p) => p.y);
  g.check("2. its line runs across the hall's floor, from near the front edge to near the back wall", Math.max(...ys) > HALL.floorTop + 250 && Math.min(...ys) < HALL.floorTop + 30 && Math.min(...ys) >= HALL.floorTop, { min: Math.min(...ys), max: Math.max(...ys) });
  const d = newNightVacuum();
  g.check("5. night one's vacuum keeps the hallway's line (the default)", !d.line && Math.abs(d.x - (NIGHT_VACUUM.a.x + NIGHT_VACUUM.b.x) / 2) < 0.01 && Math.abs(d.y - (NIGHT_VACUUM.a.y + NIGHT_VACUUM.b.y) / 2) < 0.01, { x: d.x, y: d.y });
}

async function open() {
  const o = await g.open("?beat=escape:gohome", SIZE);
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await o.page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op;
    for (let i = 0; i < 3000 && !(n.ctrl && !n.cur && !n.q.length); i++) {
      n.cur && (n.cur.k === "bub" || n.cur.k === "card") && ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
      ss.drawFrame();
    }
  });
  return o;
}

// ---------- 1 and 3 ----------
{
  const { page, ctx, errors } = await open();
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-escape"),
      out = { step: n.ch1Escape.step, room: n.room, drawn: 0, ys: [], beeps: 0 };
    // parked far from its line (the aisle's top), so it never sees him
    n.sq.x = 900;
    n.sq.y = 330;
    for (let i = 0; i < 30 * 24; i++) {
      ss.tick(1 / 30);
      ss.drawFrame();
      const d = B.debug().drew || {};
      d.vacuum && (out.drawn++, out.ys.push(d.vacuum.y));
      out.beeps = d.vacuum ? d.vacuum.n : out.beeps;
    }
    out.caughtEarly = n.q.some((q) => q.id === "jail") || !!(n.cur && n.cur.id === "jail");
    // 3: stand in its cone, ahead of it
    const v = n.ch1Escape.vacuum;
    if (!v) return { ...out, spunAt: -1, cardAt: -1, cause: "", beeped: 0, ys: out.ys.length ? out.ys : [0] };
    const aim = () => ((n.sq.x = v.x + Math.cos(v.a) * 60), (n.sq.y = v.y + Math.sin(v.a) * 60));
    let spunAt = -1,
      cardAt = -1,
      cause = "";
    for (let i = 0; i < 120; i++) {
      v.spin > 0 || aim();
      ss.tick(1 / 30);
      ss.drawFrame();
      v.spin > 0 && spunAt < 0 && (spunAt = i);
      const card = [n.cur, ...n.q].find((q) => q && q.id === "jail");
      if (card && cardAt < 0) ((cardAt = i), (cause = card.cause || ""));
      if (cardAt >= 0) break;
    }
    out.spunAt = spunAt;
    out.cardAt = cardAt;
    out.cause = cause;
    out.beeped = v.beeped;
    return out;
  });
  g.check("1. the walk home from the bar is up, in the hall", r.step === "gohome" && r.room === "hall", r);
  g.check("1. the tiny vacuum is drawn on the walk home, every frame", r.drawn === 30 * 24, r.drawn);
  g.check("1. it drives its line back and forth (front and back reached, turns at each end)", Math.max(...r.ys) > 560 && Math.min(...r.ys) < 330 && r.beeps >= 2, { min: Math.min(...r.ys), max: Math.max(...r.ys), turns: r.beeps });
  g.check("1. parked away from its line, nothing catches him", !r.caughtEarly);
  g.check("3. in its cone it beeps and spins first, and only after that the LOCKUP card comes", r.spunAt >= 0 && r.cardAt > r.spunAt + 10 && r.beeped >= 1, r);
  g.check('3. the LOCKUP card names a robot: "A robot saw him." (approved words, nothing new)', /A robot saw him\./.test(String(r.cause)), r.cause);
  g.check("no page errors", errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}

// ---------- 4: walks from the aisle's top to the home door, started at points through a lap ----------
{
  const { page, ctx } = await open();
  const r = await page.evaluate(
    ({ top, door }) => {
      const ss = window.__ss,
        n = ss.op,
        L = () => n.ch1Escape;
      const snap = JSON.parse(JSON.stringify(L()));
      const res = [];
      const LAP = 12;
      // two ways home: along the back of the floor then down, and across the middle then down
      const ways = [
        [{ x: door.x + 40, y: top.y }, { x: door.x, y: door.y }],
        [{ x: 800, y: 440 }, { x: door.x + 40, y: 440 }, { x: door.x, y: door.y }],
      ];
      for (let k = 0; k < 32; k++) {
        // a fresh start: the step's state as it began, the vacuum let run k/16 of a lap first, him at the aisle's top
        n.ch1Escape = JSON.parse(JSON.stringify(snap));
        n.room !== "hall" && window.SSQ.engine().enterRoom("hall", n.scene); // (the last walk got home)
        n.q = [];
        n.cur = null;
        n.ctrl = true;
        n.sqPose = "stand";
        n.sq.x = top.x;
        n.sq.y = top.y;
        ss.tick(1 / 30);
        for (let i = 0; i < Math.round((((k % 16) / 16) * LAP) / (1 / 30)); i++) (ss.tick(1 / 30), (n.sq.x = top.x), (n.sq.y = top.y));
        // then walk home at 150 px a second
        const way = ways[k < 16 ? 0 : 1].map((p) => ({ ...p }));
        let caught = false,
          home = false;
        for (let i = 0; i < 30 * 14 && !caught && !home; i++) {
          const to = way[0];
          if (to) {
            const d = Math.hypot(to.x - n.sq.x, to.y - n.sq.y),
              m = Math.min(d, 150 / 30);
            d > 0.01 && ((n.sq.x += ((to.x - n.sq.x) * m) / d), (n.sq.y += ((to.y - n.sq.y) * m) / d));
            d <= 150 / 30 && way.shift();
          }
          ss.tick(1 / 30);
          caught = !!(L().vacuum && L().vacuum.ready) || n.q.some((q) => q.id === "jail") || !!(n.cur && n.cur.id === "jail");
          home = n.room !== "hall" || way.length === 0;
        }
        res.push(caught ? "caught" : home ? (n.room === "closet" || way.length === 0 ? "through" : "elsewhere") : "stuck");
      }
      return res;
    },
    { top: { x: ES_BAR.top.x - 10, y: 330 }, door: { x: (HALL.homeDoor.x0 + HALL.homeDoor.x1) / 2, y: 585 } },
  );
  const through = r.filter((x) => x === "through").length,
    caught = r.filter((x) => x === "caught").length;
  console.log("walks from the aisle to the home door over one lap (along the back, then across the middle):", r.join(" "));
  g.check("4. it can be got past: some starts in a lap get through and some are caught, on both ways home (an obstacle, not a wall)", through >= 8 && caught >= 6 && r.slice(0, 16).includes("through") && r.slice(16).includes("through") && r.slice(0, 16).includes("caught") && r.slice(16).includes("caught"), { through, caught });
  await ctx.close();
}

await g.finish("escape walk home vacuum");
