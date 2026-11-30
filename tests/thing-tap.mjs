/**
 * Fix 33 rollout, the one tap rule everywhere (src/modules/thing-tap.js). Brian 2026-11-28: "if you click on the yellow
 * thing, it should just take the action without you having to hit the green button."
 *   1. Home alone, DO · homework: from across the room a tap on the desk walks him there and does not act yet; the walk
 *      ends in reach; the next tap on the desk does the homework.
 *   2. In reach, one tap on the desk does it at once.
 *   3. The escape office, LOOK · poster (kid-play, 2026-11-28: the tap stopped him short): it has no yellow line, so a
 *      tap on it is a floor walk, and that walk now ends where LOOK · poster is offered (its place is on the floor).
 *   5. Only the yellow thing takes taps: a tap by the bed (no line) while the desk is the goal walks, and does not flop.
 *   4. A tap on bare floor still walks (the older program's floor walk), and acts on nothing.
 *   node tests/thing-tap.mjs
 */
import { startGame, toHomeAlone } from "./game-page.mjs";

const g = await startGame({ port: 9781, name: "thing-tap" });
{
  const { page, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  const chip = await toHomeAlone(page);
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      E = window.SSQ.engine(),
      out = {};
    const hw = () => (ss.spotsNow() || []).find((s) => s && s.id === "homework");
    const desk = hw().thing,
      mid = [(desk.x0 + desk.x1) / 2, (desk.y0 + desk.y1) / 2];
    const done = () => !hw() || !n.ctrl;
    // 4. bare floor: a walk, nothing done
    Object.assign(n.sq, { x: 800, y: 560, moving: false });
    ss.tapAt(700, 580);
    out.floorWalk = !!n.walkTo && !n.walkTo.thingGoal;
    out.floorDone = done();
    for (let i = 0; i < 60; i++) ss.tick(0.05);
    // 5. by the bed, the bed is not the goal: a tap there walks, and he does not flop
    const bed = (ss.spotsNow() || []).find((q) => q && q.id === "bed").thing;
    Object.assign(n.sq, { x: 320, y: 470, moving: false });
    n.walkTo = null;
    ss.tapAt((bed.x0 + bed.x1) / 2, bed.y0 + 4);
    out.bedWalk = !!n.walkTo && !n.walkTo.thingGoal;
    out.bedFlop = !n.ctrl || n.sqPose !== "stand";
    for (let i = 0; i < 40; i++) ss.tick(0.05);
    // 1. from across the room
    Object.assign(n.sq, { x: 820, y: 580, moving: false });
    n.walkTo = null;
    ss.tapAt(mid[0], mid[1]);
    out.walkGoal = n.walkTo ? n.walkTo.thingGoal : "";
    out.actedAtOnce = done();
    let i = 0;
    for (; i < 200 && n.walkTo; i++) ss.tick(0.05);
    out.walkEnded = !n.walkTo;
    out.at = { x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
    out.inReach = window.SSQ.engine().inSpot(hw()) || (() => {
      const b = desk, p = n.sq;
      return Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.y0 - p.y, 0, p.y - b.y1)) < 200;
    })();
    out.notYet = !done();
    ss.tapAt(mid[0], mid[1]);
    out.secondActs = done();
    return out;
  });
  g.check("home alone is up (DO · homework)", /homework/i.test(chip || ""), chip);
  g.check("4. a tap on bare floor walks and does nothing else", r.floorWalk && !r.floorDone, r);
  g.check("5. a tap on the bed (no yellow line) walks and does not flop him", r.bedWalk && !r.bedFlop, r);
  g.check("1. from across the room a tap on the desk walks him there (and does not act yet)", r.walkGoal === "homework" && !r.actedAtOnce, r);
  g.check("1. the walk ends in reach of the desk", r.walkEnded && r.inReach && r.notYet, r);
  g.check("1. the next tap on the desk does the homework", r.secondActs, r);
  g.check("home: no page errors", errors.length === 0, errors.slice(0, 3));
  await page.close();
}
{
  const { page, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  const chip = await toHomeAlone(page);
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      hw = () => (ss.spotsNow() || []).find((s) => s && s.id === "homework");
    const s = hw();
    Object.assign(n.sq, { x: s.box ? (s.box.x0 + s.box.x1) / 2 : s.x, y: s.box ? (s.box.y0 + s.box.y1) / 2 : s.y, moving: false });
    const d = s.thing;
    ss.tapAt((d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2);
    return { done: !hw() || !n.ctrl };
  });
  g.check("2. in reach, one tap on the desk does the homework at once", /homework/i.test(chip || "") && r.done, r);
  g.check("home 2: no page errors", errors.length === 0, errors.slice(0, 3));
  await page.close();
}
{
  const { page, errors } = await g.open("?beat=escape:computer", { width: 375, height: 812 });
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-escape"),
      out = {};
    for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length && n.room === "office"); i++) ss.tick(0.05);
    n.moPose = "hidden";
    const poster = () => (ss.spotsNow() || []).find((s) => s && s.id === "es-poster");
    out.has = !!poster();
    const t = poster().thing,
      mid = [(t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2];
    Object.assign(n.sq, { x: 300, y: 560, moving: false });
    ss.tapAt(mid[0], mid[1]);
    out.floorWalk = !!n.walkTo && !n.walkTo.thingGoal;
    for (let i = 0; i < 200 && n.walkTo; i++) ss.tick(0.05);
    out.at = { x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
    out.inSpot = window.SSQ.engine().inSpot(poster());
    const o = ss.offerNow();
    out.offer = o ? o.verb + " · " + o.cap : "";
    // the kid-play tap: on the poster's own floor place, right beside the monitor's box
    Object.assign(n.sq, { x: 500, y: 300, moving: false });
    n.walkTo = null;
    ss.tapAt(650, 300);
    for (let i = 0; i < 200 && n.walkTo; i++) ss.tick(0.05);
    out.at2 = { x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
    out.inSpot2 = window.SSQ.engine().inSpot(poster());
    return out;
  });
  g.check("3. the office: LOOK · poster is offered", r.has, r);
  g.check("3. a tap on the poster from across the room walks to where LOOK · poster is offered (not short)", r.floorWalk && r.inSpot && /poster/.test(r.offer), r);
  g.check("3. the kid-play tap at 650,300 (beside the monitor) walks to the poster, not to the computer", r.inSpot2 && r.at2.y < 420, r);
  g.check("office: no page errors", errors.length === 0, errors.slice(0, 3));
  await page.close();
}
// 4. (the combine's kid-play, 2026-11-28) the vent room on pickup day, where he is drawn 3.65 times: one body width
// (177 px) is wider than the toy box's circle (56), so the walk ended 173 px right of the box with no button showing and
// the next tap took the horns from there. Now the walk ends where PICK UP · boomerangs is offered; the next tap acts.
{
  const { page, errors } = await g.open("?beat=pickup:horns", { width: 375, height: 812, isMobile: true, hasTouch: true });
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      e = window.SSQ.engine(),
      B = window.SSQ.beat("ch1-pickup"),
      V = B.place.PK_VENT,
      out = {};
    for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length); i++) ss.tick(0.05);
    const horns = () => (ss.spotsNow() || []).find((s) => s && s.id === "pk-horns");
    Object.assign(n.sq, { x: V.hugSq.x, y: V.hugSq.y, moving: false });
    ss.tapAt(V.toysAt.x, V.toysAt.y);
    out.walking = !!n.walkTo && n.walkTo.thingGoal === "pk-horns";
    for (let i = 0; i < 200 && n.walkTo; i++) ss.tick(0.05);
    out.at = { x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
    out.inSpot = e.inSpot(horns());
    const o = ss.offerNow();
    out.offer = o ? o.verb + " · " + o.cap : "";
    out.stepAfterWalk = e.get("ch1Pickup").step;
    for (let i = 0; i < 80; i++) ss.tick(0.05);
    out.stepLater = e.get("ch1Pickup").step;
    ss.tapAt(V.toysAt.x, V.toysAt.y);
    for (let i = 0; i < 6; i++) ss.tick(0.05);
    out.stepAfterTap = e.get("ch1Pickup").step;
    return out;
  });
  g.check("4. the vent room: a tap on the TOY box walks him to where PICK UP · boomerangs is offered (not 170 px short)", r.walking && r.inSpot && /PICK UP · boomerangs/.test(r.offer), r);
  g.check("4. the vent room: the walk alone does not take the horns; the next tap does", r.stepAfterWalk === "horns" && r.stepLater === "horns" && r.stepAfterTap === "jacket", r);
  g.check("vent room: no page errors", errors.length === 0, errors.slice(0, 3));
  await page.close();
}
await g.finish("thing-tap");
