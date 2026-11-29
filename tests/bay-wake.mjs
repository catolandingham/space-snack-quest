/**
 * Fix 46 (round 9; Brian 2026-11-28): "they should start coming after him as soon as he mails the form ... the talking
 * mailbox wakes them up, and then they start moving, and that's when he has to hurry out", and the robot near the
 * walkway's end "should move to kind of block the exit to the hallway for a second. So that makes sense why he has to
 * move toward the box". At POST · mailbox (night one): the mailbox's light flashes while it talks; the robots jolt
 * awake; within a second of their words the two in the mail room roll toward him; the night robot rolls to the exit,
 * stands there (its cone catches there) and rolls back; the crate is the one place offered. Standing still by the
 * mailbox they stop short and do not catch him; walking into one does (the one capture rule).
 *   node tests/bay-wake.mjs   (STILLS=<dir> writes a still)
 */
import { startGame } from "./game-page.mjs";
import { EV_CHASE, EV_BAY } from "../src/modules/evening-place.js";

const g = await startGame({ port: 9973, name: "bay-wake" });
const { page } = await g.open("?beat=evening:143", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await new Promise((r) => setTimeout(r, 900));
const r = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    s = () => n.ch1Evening,
    out = { flashed: false, said: [], jolted: false };
  const spot = ss.spotsNow().find((q) => q && q.verb + " · " + q.cap === "POST · mailbox");
  if (!spot) return { err: "no POST · mailbox", st: s() && s().step };
  ((n.sq.x = spot.x), (n.sq.y = spot.y), ss.tick(0.05));
  const o = ss.offerNow();
  o.f();
  for (let i = 0; i < 400 && !(s().awake && n.ctrl); i++) {
    if (n.cur && n.cur.k === "bub") {
      out.said[out.said.length - 1] !== n.cur.b.text && out.said.push(n.cur.b.text);
      ss.drawFrame();
      const d = window.SSQ.beat("ch1-evening").debug();
      // the mailbox's light while it talks (drawn: the room's top of the mailbox is red-lit)
      d.drew && d.drew.mailLight && (out.lights = (out.lights || new Set()).add(d.drew.mailLight));
      if ((n.bt || 0) > 0.6) ((n.bt = 1), ss.opTap());
    }
    ss.tick(0.05);
  }
  out.flashed = !!out.lights && out.lights.size;
  out.awake = !!s().awake;
  out.offers = ss.spotsNow().map((q) => q.verb + " · " + q.cap);
  const start = JSON.parse(JSON.stringify(s().chase));
  // he stands still by the mailbox for 3 s: the two in the mail room come to him and stop short; no alarm
  const track = [];
  for (let i = 0; i < 60; i++) (ss.tick(0.05), i % 10 === 9 && track.push(JSON.parse(JSON.stringify(s().chase.bots))));
  out.start = start;
  out.track = track;
  out.alarmStill = !!s().alarm;
  out.trip = JSON.parse(JSON.stringify(s().chase.trip));
  // the night robot's whole trip: to the exit, a moment there, back to its post
  const seen = [];
  for (let i = 0; i < 300 && s().chase.trip.phase !== "done"; i++) {
    ss.tick(0.05);
    const t = s().chase.trip;
    seen[seen.length - 1] !== t.phase && seen.push(t.phase);
    t.phase === "hold" && (out.heldAt = { ...s().chase.bots["night-robot"] });
  }
  out.tripPhases = seen;
  out.back = { ...s().chase.bots["night-robot"] };
  out.alarmAfterTrip = !!s().alarm;
  // then he walks right into one of them: caught (the one capture rule)
  const b = s().chase.bots["robot-3"];
  ((n.sq.x = b.x - 20), (n.sq.y = b.y));
  for (let i = 0; i < 30 && !s().alarm; i++) ss.tick(0.05);
  out.caught = !!s().alarm;
  return out;
});
if (r.err) g.check("opens night one at POST · mailbox", false, r);
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const sq = EV_BAY.mail;
g.check("the mailbox talks (its existing words) and the robots wake with their words", (r.said || []).join("|") === "MAIL SCANNED.|PAWATURE ACCEPTED.|Shhh!|NIGHT SHIFT.|CLEANING." && r.awake, r.said);
g.check("the mailbox's light is drawn while it talks", r.flashed >= 1, r.flashed);
g.check("the crate is the one place offered", (r.offers || []).join("|") === "HIDE · crate", r.offers);
const first = r.track && r.track[0];
g.check("within a second the two in the mail room roll toward him", !!first && EV_BAY.parked.every((p) => d(first[p.id], p) > 5), first);
const last = r.track && r.track[r.track.length - 1];
g.check("standing still by the mailbox: they stop short of him and do not catch him", !!last && !r.alarmStill && EV_BAY.parked.every((p) => last[p.id].x >= EV_CHASE.pen.x0 - 1 && last[p.id].y >= EV_CHASE.pen.y0 - 1), { last, alarm: r.alarmStill });
g.check("the night robot rolls to the exit to the hallway, stands there, and rolls back to its post", JSON.stringify(r.tripPhases).includes('"hold"') && r.heldAt && d(r.heldAt, EV_CHASE.block) < 2 && d(r.back, EV_BAY.robot) < 2 && !r.alarmAfterTrip, r);
g.check("walking into a robot that came after him is caught (the one capture rule)", r.caught);
if (process.env.STILLS) {
  await page.evaluate(() => {
    const ss = window.__ss;
    ss.op.ch1Evening.chase.trip = { phase: "hold", leg: 0, hold: 0, a: 0 };
    ss.op.ch1Evening.chase.bots["night-robot"] = { x: 110, y: 345 };
    ss.drawFrame();
  });
  await page.screenshot({ path: `${process.env.STILLS}/46-bay-wake.jpg`, type: "jpeg", quality: 70 });
}
await g.finish("bay-wake");
