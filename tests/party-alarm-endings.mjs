/**
 * How the party's FUR alarm ends (Brian's notes of 2026-11-28; src/modules/party-alarm.js, party-capture.js,
 * party-after-alarm.js, party.js), with the game's clock stopped (only these ticks move it):
 *   - 18: running home through his door, the guard comes in about a second and a half after him (pinned
 *     home-search-delay), so he has time to get toward the bed; hiding under it still works.
 *   node tests/party-alarm-endings.mjs
 */
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const g = await startGame({ port: 9931, name: "party-alarm-endings" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };

async function open(beat) {
  const o = await g.open("?beat=" + beat, PHONE);
  await sleep(1400);
  await o.page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    // In-page helpers: what the test reads each tick, and ticking with a kid who taps NEXT on a line up 0.6 s.
    const ss = window.__ss,
      n = ss.op;
    window.__st = () => {
      const p = n.ch1PartyNow;
      return { scene: p ? p.scene : "", alarm: p && p.alarm ? p.alarm.phase : "", pose: p ? p.pose : "", room: n.room, ctrl: !!n.ctrl, cur: n.cur ? n.cur.k : "", text: n.cur && n.cur.b ? n.cur.b.text : "", jail: !!(n.cur && n.cur.id === "jail"), chip: ss.chipNow(), act: n.act ? n.act.verb + " · " + n.act.cap : "", x: Math.round(n.sq.x), y: Math.round(n.sq.y), card: !!(p && p.card), guard: !!(p && p.alarm && p.alarm.homeGuard) };
    };
    let up = 0;
    window.__run = (f, max = 30) => {
      const seen = { rooms: [], chips: [], lines: [], jail: false };
      for (let i = 0; i <= max * 60; i++) {
        const s = window.__st();
        seen.rooms[seen.rooms.length - 1] !== s.room && seen.rooms.push(s.room);
        s.chip && seen.chips[seen.chips.length - 1] !== s.chip && seen.chips.push(s.chip);
        s.cur === "bub" && seen.lines[seen.lines.length - 1] !== s.text && seen.lines.push(s.text);
        s.jail && (seen.jail = true);
        if (f(s, i / 60)) return { ...s, t: i / 60, seen };
        n.cur && (n.cur.k === "bub" || n.cur.k === "card") ? (up += 1 / 60) : (up = 0);
        up > 0.6 && (ss.opTap(), (up = 0));
        ss.tick(1 / 60);
      }
      return { ...window.__st(), t: -1, seen };
    };
  });
  return o;
}
const run = (page, f, max = 30) => page.evaluate(`window.__run(${f}, ${max})`);
const press = (page) => page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
const place = (page, x, y) => page.evaluate((p) => ((window.__ss.op.sq.x = p[0]), (window.__ss.op.sq.y = p[1])), [x, y]);

// ---------- 18: the guard comes in a beat after him ----------
{
  const { page, errors } = await open("party:P7");
  await run(page, (s) => s.alarm === "search", 5);
  await place(page, hall.SPOTS.doorway.x, hall.SPOTS.doorway.y + 4);
  const inside = await run(page, (s) => s.room === "closet", 6);
  const guard = await run(page, (s) => s.guard || s.jail, 6);
  g.check("through his door during the alarm he gets home", inside.t >= 0 && !inside.seen.jail, inside);
  g.check(`the guard comes in at least about a second and a half after Squatch enters (${guard.t.toFixed(2)} s)`, guard.guard && guard.t >= 1.4 && guard.t < 2.2, guard);
  await run(page, (s) => s.act === "HIDE · bed", 3);
  await press(page);
  const hid = await run(page, (s) => s.card || s.jail, 60);
  g.check("hiding under the bed still works: no catch, the guard is sent off and the card shows", hid.card && !hid.seen.jail, hid);
  g.check("no errors (18)", errors.length === 0, errors);
  await page.close();
}

await g.finish("party-alarm-endings");
