/**
 * Fix 33, the reach rule (src/modules/act-spot.js), MINI TEST in the Day 2 lunch sneak only. Brian 2026-11-28: "it's
 * really hard to get to know when you're in the exact right spot to take action. You kind of have to be watching the
 * action button."
 *   1. Near any side counts: feet within about one body width of the thing's box, on any side, offer its button.
 *   2. In reach, the thing's yellow line brightens and pulses (drew.reach).
 *   3. A tap on a thing in reach does it; from afar the first tap walks there (straight, in the hall where watchers
 *      look) and stops in reach, the second does it; a tap walk into furniture slides along it (no route, no bounce).
 *   node tests/act-spot.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9733, name: "act-spot" });
const { page, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));

const out = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    beat = window.SSQ.beat("ch1-lunch"),
    E = window.SSQ.engine(),
    o = {};
  const tick = (s) => {
    for (let i = 0; i < Math.round(s / 0.05); i++) ss.tick(0.05);
  };
  const until = (f, s = 8) => {
    for (let i = 0; i < s / 0.05 && !f(); i++) ss.tick(0.05);
    return !!f();
  };
  const st = () => beat.debug().state || {};
  const offer = () => ((q) => (q ? q.verb + " · " + q.cap : ""))(ss.offerNow());
  const ready = () => until(() => n.ctrl && !n.cur && !n.q.length, 8);
  const to = (step) => {
    n.q = [];
    n.cur = null;
    ss.ch1JumpBeat(22);
    beat.jump(step);
    return ready();
  };
  const P = beat.place.LUNCH_PLACES;
  // 1. every side of the plant and of the crates, half a body width off, offers its HIDE button; two body widths off does not
  o.ready = to("plant");
  const body = 80 * (E.hallSizes().squatch / 1.65);
  o.body = +body.toFixed(1);
  // (in front of the plant is in front of its pot, which is solid: just under the pot, still within a body width)
  const sides = (b, midY, frontY) => ({
    left: [b.x0 - body * 0.5, midY],
    right: [b.x1 + body * 0.5, midY],
    behind: [(b.x0 + b.x1) / 2, b.y0 - body * 0.5],
    front: [(b.x0 + b.x1) / 2, frontY || b.y1 + body * 0.5],
  });
  const plant = P.plant.thing,
    crate = P.crate.box,
    want = { plant: "", crate: "" };
  o.sides = {};
  for (const [name, b, midY, frontY] of [
    ["plant", plant, 480, 560],
    ["crate", crate, 436],
  ]) {
    for (const [side, [x, y]] of Object.entries(sides(b, midY, frontY))) {
      n.ch1Lunch.seenT = 0;
      n.sq.x = x;
      n.sq.y = y;
      ss.tick(0.02);
      o.sides[name + "-" + side] = { at: [Math.round(n.sq.x), Math.round(n.sq.y)], offer: offer() };
    }
    // two body widths off: left of the plant, right of the crates
    n.sq.x = name === "plant" ? b.x0 - body * 2 : b.x1 + body * 2;
    n.sq.y = midY;
    ss.tick(0.02);
    o.sides[name + "-far"] = { at: [Math.round(n.sq.x), Math.round(n.sq.y)], offer: offer() };
  }
  o.noAlarm = !st().alarm;
  // 3a. in reach, one tap on the thing does it
  to("plant");
  n.sq.x = plant.x1 + body * 0.5;
  n.sq.y = 480;
  ss.tick(0.02);
  ss.tapAt((plant.x0 + plant.x1) / 2, 470, true);
  ss.tick(0.05);
  o.oneTap = st().pose;
  // 3b. from afar: the first tap walks him there, straight (no route), and he stops in reach; the second tap hides him
  to("plant");
  o.start = [Math.round(n.sq.x), Math.round(n.sq.y)];
  ss.tapAt((plant.x0 + plant.x1) / 2, 470, true);
  o.walk1 = n.walkTo ? { goal: n.walkTo.goal, routed: !!n.walkTo.path } : null;
  o.poseAfterFirst = st().pose;
  o.stopped = until(() => !n.walkTo, 5);
  o.at = [Math.round(n.sq.x), Math.round(n.sq.y)];
  o.offerThere = offer();
  o.poseBeforeSecond = st().pose;
  ss.tapAt((plant.x0 + plant.x1) / 2, 470, true);
  ss.tick(0.05);
  o.poseAfterSecond = st().pose;
  // 3c. a tap walk into furniture slides along it: from left of the plant's pot, a tap past it up and to the right
  to("plant");
  n.sq.x = 380;
  n.sq.y = 548;
  ss.tick(0.02);
  const goal = { x: 520, y: 520 };
  ss.tapAt(goal.x, goal.y, true);
  o.slideRouted = !!(n.walkTo && n.walkTo.path);
  const track = [];
  for (let i = 0; i < 40 && n.walkTo; i++) {
    n.ch1Lunch.seenT = 0;
    ss.tick(0.05);
    track.push([Math.round(n.sq.x), Math.round(n.sq.y)]);
  }
  o.track = track;
  // no step ever goes away from the tapped point (no bounce back), and he gets past the pot to the tapped point
  o.slideBack = track.slice(1).some((p, i) => Math.hypot(goal.x - p[0], goal.y - p[1]) > Math.hypot(goal.x - track[i][0], goal.y - track[i][1]) + 0.5);
  o.slideEnd = track[track.length - 1];
  // 2. the yellow line brightens and pulses in reach: Mops in the hallway (GIVE · lunch), a safe place
  o.giveReady = to("give");
  const mo = E.pos("mops");
  n.sq.x = mo.x + 40 + 50;
  n.sq.y = mo.y;
  ss.tick(0.02);
  ss.drawFrame();
  o.giveNear = { offer: offer(), reach: (beat.debug().drew || {}).reach };
  n.sq.x = 210;
  n.sq.y = 470;
  ss.tick(0.02);
  ss.drawFrame();
  o.giveFar = { offer: offer(), reach: (beat.debug().drew || {}).reach };
  // and a tap on Mops from afar in the safe hallway walks him there, then a second tap gives
  ss.tapAt(mo.x, mo.y - 60, true);
  o.giveWalk = n.walkTo ? { goal: n.walkTo.goal } : null;
  o.giveStopped = until(() => !n.walkTo, 6);
  o.giveOffer = offer();
  ss.tapAt(mo.x, mo.y - 60, true);
  ss.tick(0.1);
  o.given = st().step !== "give" || st().bag !== "paw";
  return o;
});

const HIDE_PLANT = out.sides["plant-left"].offer,
  HIDE_CRATE = out.sides["crate-left"].offer;
g.check("the lunch sneak opens with control", out.ready, out);
g.check("every side of the plant, half a body width off, offers HIDE · plant", /HIDE/.test(HIDE_PLANT) && ["left", "right", "behind", "front"].every((s) => out.sides["plant-" + s].offer === HIDE_PLANT), out.sides);
g.check("every side of the crates, half a body width off, offers HIDE · crate", /HIDE/.test(HIDE_CRATE) && HIDE_CRATE !== HIDE_PLANT && ["left", "right", "behind", "front"].every((s) => out.sides["crate-" + s].offer === HIDE_CRATE), out.sides);
g.check("two body widths off, the hiding place is out of reach", out.sides["plant-far"].offer !== HIDE_PLANT && out.sides["crate-far"].offer !== HIDE_CRATE, out.sides);
g.check("(no alarm went off while testing reach)", out.noAlarm);
g.check("in reach, one tap on the plant hides him", out.oneTap === "hidden", out.oneTap);
g.check("from afar, the first tap walks him straight at the plant (no route) and does not hide him", !!out.walk1 && out.walk1.goal === "lu-plant" && !out.walk1.routed && out.poseAfterFirst === "stand", out);
g.check("the walk stops in reach, with HIDE · plant offered", out.stopped && out.offerThere === HIDE_PLANT && out.poseBeforeSecond === "stand", out);
g.check("the second tap hides him", out.poseAfterSecond === "hidden", out.poseAfterSecond);
g.check("a tap walk into the plant's pot is not routed round it", !out.slideRouted, out);
g.check("he slides along the pot, never stepping back from the tapped point, and gets past it", !out.slideBack && out.slideEnd && out.slideEnd[0] > 476 && Math.hypot(520 - out.slideEnd[0], 520 - out.slideEnd[1]) < 12, { track: out.track });
g.check("beside Mops (on his far side), GIVE · lunch is offered and his line pulses", out.giveReady && /GIVE/.test(out.giveNear.offer) && (out.giveNear.reach || []).includes("lu-give"), out.giveNear);
g.check("far from Mops, no pulse", !(out.giveFar.reach || []).length && !/GIVE/.test(out.giveFar.offer), out.giveFar);
g.check("in the safe hallway, a tap on Mops from afar walks him there and stops in reach; the second tap gives", !!out.giveWalk && out.giveWalk.goal === "lu-give" && out.giveStopped && /GIVE/.test(out.giveOffer) && out.given, out);
g.check("no page errors", errors.length === 0, errors);
await g.finish("act-spot");
