/**
 * How the party's FUR alarm ends (Brian's notes of 2026-11-28; src/modules/party-alarm.js, party-capture.js,
 * party-after-alarm.js, party.js), with the game's clock stopped (only these ticks move it):
 *   - 18: running home through his door, the guard comes in about a second and a half after him (pinned
 *     home-search-delay), so he has time to get toward the bed; hiding under it still works.
 *   - 11: the alarm in P4 with the flyer in his paw, home and under the bed: once the guard has left he stays home
 *     ("Phew, made it!", SAVE · flyer), with no trip to the hall's door gap and no "sneak home" chip.
 *   - 17: after a party alarm, Mops's whole talk with the guard plays the first time; the next time (here, P7 again
 *     after ↺) Mops comes in and the guard leaves with no talk, and the card still follows.
 *   - 4: hidden in a plant in P7 (the second alarm), once the guards have left the party carries on from there (P6),
 *     with the pieces he lost still gone; a tap steps him out, and his door is not made the goal.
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
    window.__raf0 = window.requestAnimationFrame;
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

// ---------- 11: home with the flyer, under the bed, the guard leaves: he stays home ----------
{
  const { page, errors } = await open("party:P4");
  await run(page, (s) => s.ctrl, 5);
  // the flyer in his paw, and an alarm on with the two guards in the hall (as after a guest saw him on his way home)
  await page.evaluate(() => {
    const p = window.__ss.op.ch1PartyNow,
      w = p.people[Object.keys(p.people)[0]];
    p.flyer = "paw";
    // (out of the plant he starts the scene in)
    p.pose = "stand";
    window.__ss.op.sqPose = "stand";
    p.flyerGlow = false;
    p.alarm = { phase: "search", t: 0, w: { id: Object.keys(p.people)[0], x: w.x, y: w.y, hx: w.x, hy: w.y }, where: "where-hall", who: "who-tourist", guards: [{ x: 220, y: 430, a: 0, room: "hall", next: 4 }, { x: 700, y: 430, a: 0, room: "hall", next: 5 }], bell: 9, last: null, hidden: "", lost: false };
  });
  await place(page, hall.SPOTS.doorway.x, hall.SPOTS.doorway.y + 4);
  await run(page, (s) => s.act === "HIDE · bed", 8);
  await press(page);
  const lost = await run(page, (s) => !s.alarm, 30);
  g.check("under the bed, the guard searches and leaves, and the alarm ends", lost.t >= 0 && !lost.seen.jail && lost.room === "closet", lost);
  const after = await run(page, (s) => s.chip === "Squatch: put the flyer on your bed for Mops", 10);
  const rooms = [...new Set(after.seen.rooms)];
  g.check("after \"They lost you.\" he stays home: no room change (no trip to the hall's door gap)", after.t >= 0 && rooms.length === 1 && rooms[0] === "closet", after.seen.rooms);
  g.check("he says \"Phew, made it!\", and the chip asks him to put the flyer on his bed", after.seen.lines.includes("Phew, made it!") && after.chip === "Squatch: put the flyer on your bed for Mops", after.seen);
  g.check("the goal chip never says to sneak home while he is home", ![...lost.seen.chips, ...after.seen.chips].includes("Squatch: sneak home for a disguise"), [...lost.seen.chips, ...after.seen.chips]);
  g.check("no errors (11)", errors.length === 0, errors);
  await page.close();
}

// ---------- 17: Mops's talk with the guard plays in full only the first time ----------
{
  const { page, errors } = await open("party:P7");
  const TALK = ["Someone pulled the fur alarm.", "Sure. I'm hiding a Wookiee in here.", "You know I don't have opposable thumbs."];
  const home = async () => {
    await run(page, (s) => s.scene === "P7" && (s.alarm === "ring" || s.alarm === "search") && s.ctrl, 5);
    await place(page, hall.SPOTS.doorway.x, hall.SPOTS.doorway.y + 4);
    await run(page, (s) => s.act === "HIDE · bed", 8);
    await press(page);
    return run(page, (s) => s.card || s.jail, 60);
  };
  const first = await home();
  g.check("the first time: Mops comes in and the whole talk with the guard plays, then the card", first.card && TALK.every((l) => first.seen.lines.includes(l)), first.seen.lines);
  // "Party on", then seen again with fur showing: the second alarm of the play
  await page.evaluate(() => window.SSQ.beat("ch1-party").cardChoose("back"));
  const back = await run(page, (s) => s.scene === "P6" && s.room === "hall" && s.ctrl, 40);
  g.check("\"Party on\": he is back in the hall (P6)", back.t >= 0, back);
  await page.evaluate(() => (window.__ss.op.ch1PartyNow.lostPieces = ["head"]));
  await place(page, 770, 455);
  // (the first close-up of the alarm plays on the page's own clock, its own frames: they are let run for a moment)
  await page.evaluate(() => (window.requestAnimationFrame = window.__raf0));
  const seen = await run(page, (s) => s.scene === "P7" && s.alarm === "pull", 20);
  await sleep(3000);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  g.check("seen with fur showing, the alarm again (P7)", seen.t >= 0, seen);
  let mopsIn = false;
  const again = await home();
  mopsIn = await page.evaluate(() => window.__ss.op.moPose === "stand");
  g.check("the next time: no talk (none of its lines), and the card still shows", again.card && !again.seen.jail && !TALK.some((l) => again.seen.lines.includes(l)) && !again.seen.lines.includes("They saw someone run in here."), again.seen.lines);
  g.check("the next time Mops still comes in (the guard leaves because Mops came), and he is in the room for the card", mopsIn);
  g.check("no errors (17)", errors.length === 0, errors);
  await page.close();
}

// ---------- 4: a plant in P7: the party carries on from there ----------
{
  const { page, errors } = await open("party:P7");
  await run(page, (s) => s.alarm === "search" && s.ctrl, 5);
  await page.evaluate(() => (window.__ss.op.ch1PartyNow.lostPieces = ["head"]));
  await place(page, hall.SPOTS.plantMiddle.x, hall.SPOTS.plantMiddle.y);
  await run(page, (s) => s.act === "HIDE · plant", 3);
  await press(page);
  const calm = await run(page, (s) => !s.alarm && s.ctrl, 40);
  const p = await page.evaluate(() => {
    const q = window.__ss.op.ch1PartyNow;
    return { lost: q.lostPieces.slice(), band: q.band, goal: window.__ss.op.lastRing ? window.__ss.op.lastRing.id : "" };
  });
  g.check("\"They lost you.\" in the plant: the party carries on (P6), he is still in the plant, the head piece still gone", calm.t >= 0 && !calm.seen.jail && calm.scene === "P6" && calm.pose === "hidden" && calm.room === "hall" && p.lost.includes("head") && p.band, { calm, p });
  await page.evaluate(() => window.__ss.tapAt(470, 500));
  const out = await run(page, (s) => s.pose === "stand" && Math.hypot(s.x - 470, s.y - 500) < 30, 5);
  g.check("a tap steps him out of the plant and he walks there (no walk home, still the hall)", out.t >= 0 && out.room === "hall" && out.scene === "P6" && !out.seen.rooms.includes("closet"), out);
  g.check("no errors (4)", errors.length === 0, errors);
  await page.close();
}

// ---------- the bartender's second catch raises the alarm in his whole costume (Brian 2026-12-11) ----------
// Nothing after the alarm may need a lost piece: hidden in a plant it ends as with fur showing, and left standing
// the guards still catch him (LOCKUP card).
{
  const { page, errors } = await open("party:P7");
  await run(page, (s) => s.alarm === "search" && s.ctrl, 5);
  const none = await page.evaluate(() => (window.__ss.op.ch1PartyNow.lostPieces || []).length === 0 && !window.SSQ.beat("ch1-party").now().furShows);
  g.check("(the alarm runs in his whole costume: no piece lost, no fur showing)", none === true, none);
  // a catch needs a visible cause: the guards' yellow cones are drawn as when fur shows
  const yellow = await page.evaluate(() => {
    for (let i = 0; i < 60; i++) window.__ss.tick(1 / 60);
    window.__ss.drawFrame();
    const c = document.querySelector("canvas"),
      d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) d[i] > 235 && d[i + 1] > 200 && d[i + 2] < 150 && n++;
    return n;
  });
  g.check("whole costume, alarm on: the guards' cones are drawn (yellow pixels on screen)", yellow > 1500, yellow);
  await place(page, hall.SPOTS.plantMiddle.x, hall.SPOTS.plantMiddle.y);
  await run(page, (s) => s.act === "HIDE · plant", 3);
  await press(page);
  const calm = await run(page, (s) => !s.alarm && s.ctrl, 40);
  g.check("whole costume: hidden in the plant, \"They lost you.\" and the party carries on (P6)", calm.t >= 0 && !calm.seen.jail && calm.scene === "P6" && calm.pose === "hidden", calm);
  g.check("no errors (whole-costume alarm, hidden)", errors.length === 0, errors);
  await page.close();
}
{
  const { page, errors } = await open("party:P7");
  await run(page, (s) => s.alarm === "search" && s.ctrl, 5);
  const caught = await run(page, (s) => s.jail, 60);
  g.check("whole costume, standing in the hall: the guards catch him and the LOCKUP card shows", caught.t >= 0 && caught.jail, caught);
  g.check("no errors (whole-costume alarm, caught)", errors.length === 0, errors);
  await page.close();
}

await g.finish("party-alarm-endings");
