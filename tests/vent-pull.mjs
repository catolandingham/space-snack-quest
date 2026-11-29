/**
 * The vents suck in air, and the vent sucks at his costume (Brian, 2026-11-28: "it appears the vents were never turned
 * on to suck in air like we discussed"; "the vent doesn't suck at the clothes either").
 *   - Every vent that is on draws its pull (vent-pull.js): the party hall's floor vent; the loading bay's floor vent
 *     by day (Day 2), at night (night one), on escape night and on pickup day; the big wall vent draws no swirl (Brian 2026-11-28).
 *   - In costume at the hall's floor vent, even in his first minute: the next piece tugs toward the grille within a
 *     second (the warning), and staying, it is sucked in after VENT.stay.
 * Run: node tests/vent-pull.mjs
 */
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const g = await startGame({ port: 9612, name: "vent-pull" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const vent = await import(join(root, "src", "modules", "party-vent.js"));
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };

// Ticks the game `sec` seconds, drawing every frame, and returns the pull record and the room.
const runDraw = (page, sec, each = "() => {}") =>
  page.evaluate(`(() => {
    const each = ${each};
    for (let i = 0; i < ${Math.round(sec * 60)}; i++) { each(window.__ss.op); window.__ss.tick(1 / 60); window.__ss.drawFrame(); }
    return { pull: window.SSQ.ventPullDrawn ? window.SSQ.ventPullDrawn() : {}, room: window.__ss.op.room };
  })()`);

async function bayCheck(label, beat, after) {
  const { page, errors } = await g.open("?beat=" + beat, PHONE);
  after && (await page.evaluate(after));
  const before = await runDraw(page, 0);
  const r = await runDraw(page, 0.5);
  const grew = (id) => ((r.pull[id] && r.pull[id].n) || 0) > ((before.pull[id] && before.pull[id].n) || 0);
  g.check(`${label}: in the loading bay the floor vent's pull is drawn, and the big wall vent has no swirl (Brian 2026-11-28: "The big vent does not need to swirl.")`, r.room === "hangar" && grew("bayFloor") && !grew("bayWall"), [r.room, r.pull]);
  g.check(`no page errors (${label})`, errors.length === 0, errors.slice(0, 3));
  await page.close();
}

// the party hall's floor vent
{
  const { page, errors } = await g.open("?beat=party:P6", PHONE);
  const r = await runDraw(page, 0.5);
  g.check("the party hall: the floor vent's pull is drawn", r.room === "hall" && !!r.pull.hall && r.pull.hall.n > 0, r);
  g.check("no page errors (hall)", errors.length === 0, errors.slice(0, 3));
  await page.close();
}
await bayCheck("Day 2", "bay:sneak");
await bayCheck("night one", "evening:37", () => window.SSQ.beat("ch1-evening").jump("bin"));
await bayCheck("escape night", "escape:ball");
await bayCheck("pickup day", "pickup", () => ((window.__ss.op.q = []), (window.__ss.op.cur = null), window.SSQ.beat("ch1-pickup").jump("knock")));

// the vent and his costume, in his first minute
{
  const { page, errors } = await g.open("?beat=party:P6", PHONE);
  const V = hall.HALL.vent;
  const hold = `(n) => { n.sq.x = ${V.x + 30}; n.sq.y = ${V.y - 10}; }`;
  await page.evaluate(`(${hold})(Object.assign(window.__ss.op, {}), (window.__ss.op.ch1PartyNow.ft = 5))`);
  await runDraw(page, 0.5, hold);
  const s1 = await page.evaluate(() => window.SSQ.beat("ch1-party").now());
  g.check("in costume at the vent in his first minute: within a second his next piece (the hat) tugs toward the grille", !!s1.tug && s1.tug.spot === "head" && s1.tug.k > 0 && (s1.gone || []).length === 0, [s1.tug, s1.gone]);
  await runDraw(page, vent.VENT.stay + 0.6, hold);
  const s2 = await page.evaluate(() => window.SSQ.beat("ch1-party").now());
  g.check("staying, after VENT.stay the hat is sucked in (and no alarm)", (s2.gone || [])[0] === "head" && !s2.alarm, [s2.gone, s2.alarm]);
  g.check("then the next piece tugs", !!s2.tug && s2.tug.spot !== "head", s2.tug);
  // stepping away: nothing tugs
  await runDraw(page, 0.3, "(n) => { n.sq.x = 480; n.sq.y = 470; }");
  const s3 = await page.evaluate(() => window.SSQ.beat("ch1-party").now());
  g.check("stepped away from the vent, nothing tugs", !s3.tug, s3.tug);
  g.check("no page errors (costume)", errors.length === 0, errors.slice(0, 3));
  await page.close();
}
await g.finish("vent-pull");
