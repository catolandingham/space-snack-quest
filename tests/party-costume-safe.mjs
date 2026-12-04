/**
 * In his whole costume nobody's sighting leads to capture (Brian 2026-12-01: "when you join the party in costume, you
 * can still get captured. So let's just drop that unless your costume gets sucked by the vent or taken off by the
 * octopus. You can go stand in the picture and not have to worry about getting captured. You might have question
 * marks, but you're not going to get captured."). Built on 2026-11-30's "no cones in a whole disguise" (#140).
 *   1  a guest looking straight at him for 20 seconds in a whole costume: "?" over that guest, never an alarm, never
 *      a lockup;
 *   2  the group photo: standing in his place in the row before the 3-2-1, and 2 seconds past the click, is safe;
 *   3  the bartender's second catch is no alarm: she says "...Nice gloves." again, and he is never locked up;
 *   4  the vent takes a piece (the costume is no longer whole): a guest's look now sets off the alarm (the one
 *      capture rule, P7); the lockup that follows is tests/ch1-security.mjs's.
 *   node tests/party-costume-safe.mjs
 */
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const watch = await import(join(root, "src", "modules", "party-watch.js"));
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const photo = await import(join(root, "src", "modules", "party-photo.js"));
const g = await startGame({ port: 9211, name: "party-costume-safe" });

async function open() {
  const o = await g.open("?beat=party:P6");
  await o.page.evaluate(() => window.__ss.lockedReady);
  await sleep(1500);
  await o.page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const ss = window.__ss,
      n = ss.op;
    // Ticks `sec` seconds with Squatch held at (x, y) (when given), a kid who taps NEXT on any line, and what happened kept.
    window.__hold = (x, y, sec, f) => {
      const b = window.SSQ.beat("ch1-party"),
        out = { seen: 0, alarm: false, jail: false, scene: "", fur: false };
      for (let i = 0; i < sec * 30; i++) {
        x != null && ((n.sq.x = x), (n.sq.y = y));
        n.cur && (n.cur.k === "bub" || n.cur.k === "card") && n.cur.id !== "jail" && ((n.bt = 1), ss.opTap());
        ss.tick(1 / 30);
        const p = n.ch1PartyNow;
        f && f(p);
        p.seenBy && out.seen++;
        (p.alarm || p.scene === "P7") && (out.alarm = true);
        ((n.cur && n.cur.id === "jail") || n.q.some((q) => q.id === "jail")) && (out.jail = true);
      }
      const q = b.now();
      return { ...out, scene: q.scene, fur: !!q.fur, seenBy: q.seenBy, lost: (n.ch1PartyNow.lostPieces || []).slice() };
    };
  });
  return o;
}

// The floor inside the camera tourist's cone and no one else's (where he stands by his camera), as ch1-party-cones does.
const { page, errors } = await open();
const cones = await page.evaluate(() => (window.__ss.tick(1 / 30), window.SSQ.beat("ch1-party").cones()));
const spot = (() => {
  const cam = cones.find((c) => c.id === "camera");
  let best = null;
  for (let x = 70; x <= 890; x += 10)
    for (let y = 310; y <= 585; y += 10) {
      const s = { x, y },
        others = Math.min(...cones.filter((c) => c.id !== "camera").map((c) => watch.coneEdge(c, s)));
      if (Math.hypot(x - cam.ox, y - (cam.oy + 28)) < 100) continue;
      if (watch.coneEdge(cam, s) <= 0 && others > 0 && (!best || others > best.others)) best = { x, y, others };
    }
  return best;
})();
g.check("there is floor where the camera tourist's cone holds him (the test can stand there)", !!spot, spot);

// ---------- 1: looked at for 20 seconds in a whole costume ----------
{
  const r = await page.evaluate((a) => window.__hold(a.x, a.y, 20), spot);
  g.check("whole costume: nothing is lost (the test stands in a whole costume)", r.fur === false && r.lost.length === 0, r);
  g.check("whole costume: a guest looks at him (the \"?\" shows)", r.seen > 100, r);
  g.check("whole costume: 20 seconds in a guest's sight is no alarm and no lockup (still the party, P6)", !r.alarm && !r.jail && r.scene === "P6", r);
}

// ---------- 2: the group photo ----------
{
  const r = await page.evaluate((row) => {
    const p = window.__ss.op.ch1PartyNow;
    p.songT = 59.9;
    // he stands in his place in the row from the first walk-in to the end of the photo moment
    const out = window.__hold(row.x, row.y, 1);
    let phases = {},
      alarm = false;
    for (let k = 0; k < 40 && !alarm && window.__ss.op.ch1PartyNow.shot && window.__ss.op.ch1PartyNow.shot.phase !== "done"; k++) {
      const q = window.__hold(row.x, row.y, 1, (pp) => pp.shot && (phases[pp.shot.phase] = 1));
      alarm = q.alarm;
    }
    const q = window.SSQ.beat("ch1-party").now();
    return { alarm: alarm || out.alarm, phases: Object.keys(phases), scene: q.scene, done: q.shot && q.shot.phase };
  }, photo.PHOTO_ROW.squatch);
  g.check("whole costume: standing in his place in the row, before the 3-2-1, through the click and past it, is safe", !r.alarm && r.scene === "P6" && ["gather", "join", "count"].every((k) => r.phases.includes(k) || k === "gather" || k === "join"), r);
  g.check("the photo moment really ran (the count and the click)", r.phases.includes("count") && (r.phases.includes("flash") || r.done === "done"), r);
}

// ---------- 3: the bartender's second catch ----------
{
  const b = await open();
  const pg = b.page;
  await pg.evaluate(() => {
    const ss = window.__ss,
      p = ss.op.ch1PartyNow;
    ss.op.sq.x = 770;
    ss.op.sq.y = 540;
    p.snacks = p.snacks || { bag: 0, taken: [], toppled: false, chain: -1 };
    ss.op.ctrl = false;
    p.snack = { zoom: 1, paw: { x: 480, y: 560 }, held: -1, phase: "back", t: 0, back: 0, catches: 1 };
  });
  const L = await pg.evaluate(() => window.SSQ.beat("ch1-party").snackLayout());
  // run until she faces him, then put his paw out; her second catch
  const r = await pg.evaluate((cut) => {
    const ss = window.__ss,
      n = ss.op,
      p = n.ch1PartyNow;
    let said = "";
    for (let i = 0; i < 30 * 20 && p.snack && p.snack.phase !== "face"; i++) ss.tick(1 / 30);
    ss.ch1Pointer("down", cut[0], cut[1]);
    for (let i = 0; i < 30 * 6 && !(n.cur && n.cur.k === "bub"); i++) ss.tick(1 / 30);
    said = n.cur && n.cur.b ? n.cur.b.text : "";
    let alarm = false;
    for (let i = 0; i < 30 * 8; i++) {
      n.cur && n.cur.k === "bub" && ((n.bt = 1), ss.opTap());
      ss.tick(1 / 30);
      (p.alarm || p.scene === "P7") && (alarm = true);
    }
    return { said, alarm, scene: p.scene, catches: p.snacks.catches };
  }, L.cut.snacks[0].slice(1));
  g.check("whole costume: her second catch says \"...Nice gloves.\" again, not \"fur!\"", r.said === "...Nice gloves.", r);
  g.check("whole costume: and no alarm follows (still the party, P6)", !r.alarm && r.scene === "P6", r);
  g.check("no page errors (bartender)", b.errors.length === 0, b.errors);
  await b.page.close();
}

// ---------- 4: the vent takes a piece, and then a sighting counts ----------
{
  const b = await open();
  const pg = b.page,
    v = hall.HALL.vent;
  // standing at the grille in a whole costume: nothing happens to him until its next piece flies in (the costume is no longer whole)
  const r = await pg.evaluate((at) => {
    let q = null,
      early = false;
    for (let k = 0; k < 40; k++) {
      q = window.__hold(at.x, at.y + 4, 0.5);
      q.lost.length === 0 && q.alarm && (early = true);
      if (q.lost.length) break;
    }
    return { ...q, early };
  }, v);
  g.check("the vent sucks a piece off him (fur shows from then on), and until then no alarm", r.lost.length >= 1 && r.fur === true && !r.early, r);
  // with a piece gone, a guest's look from the camera tourist's place now sets off the alarm, and the lockup follows
  const a = await pg.evaluate((at) => {
    const p = window.__ss.op.ch1PartyNow;
    p.alarm = null;
    p.scene = "P6";
    return window.__hold(at.x, at.y, 20);
  }, spot);
  g.check("a piece gone: a guest's look now sets off the alarm (the one capture rule, P7)", a.alarm === true, a);
  // (the lockup that follows the alarm is the one capture rule's own, checked in tests/ch1-security.mjs: its close-up runs on the page's real clock)
  g.check("no page errors (vent)", b.errors.length === 0, b.errors);
  await b.page.close();
}
g.check("no page errors", errors.length === 0, errors);
await g.finish("party-costume-safe");
