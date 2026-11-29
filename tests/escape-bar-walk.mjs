/**
 * R6 (outside play review of main, 2026-11-28; kid-play "mops in 874,326,926,350 at 918,343 (es-tobar)"): on the escape's
 * way home past the snack bar, Mops walked down to the aisle through Squatch, who stood in the strip by the hallway
 * door. Squatch now steps left out of his way first (escape.js atBar, ES_BAR.aside).
 *   1. Squatch in the strip by the hallway door, Mops just behind him: Mops's walk to his place never puts his feet
 *      inside Squatch's (50 x 22, room-model.js keepApart), and Mops reaches his place behind the counter.
 *   2. The snack close-up still follows.
 *   3. (the combine, 2026-11-28: the same finding again at 893,333) the box was never Squatch's feet: once the bar visit
 *      began (atbar, snacks, food) the escape let go of the hall and the older program's hall solids came back, among
 *      them a person box at (900, 340) from the old Chapter 1 hall scenes that nobody draws, at the aisle's top. The
 *      escape keeps the hall's solids for the whole visit (escape.js inHall): neither Mops's nor Squatch's feet end inside
 *      anything the room model checks (room-model.js physicsNow), and that ghost box is gone.
 *   SSQ_PORT_OFFSET=1700 node tests/escape-bar-walk.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9789, name: "escape-bar-walk" });
const { page, errors } = await g.open("?beat=escape:tobar", { width: 375, height: 812 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
const r = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape"),
    E = window.SSQ.engine(),
    out = { worst: 99, sqInSolid: 0, inside: [], ghost: false };
  for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length); i++) ss.tick(0.05);
  out.step0 = B.debug().state.step;
  // as the walk brings them: through the hallway doorway into the hall's back corner, Mops behind him
  E.enterRoom("hall", n.scene);
  n.sq.x = 900;
  n.sq.y = 338;
  n.mo.x = 930;
  n.mo.y = 322;
  n.moPose = "stand";
  for (let i = 0; i < 400 && B.debug().state.step !== "snacks"; i++) {
    ss.tick(0.05);
    const dx = (n.mo.x - n.sq.x) / 25,
      dy = (n.mo.y - n.sq.y) / 11;
    Math.hypot(dx, dy) < out.worst && ((out.worst = Math.hypot(dx, dy)), (out.at = { i, sq: [Math.round(n.sq.x), Math.round(n.sq.y)], mo: [Math.round(n.mo.x), Math.round(n.mo.y)] }));
    const sol = ss.solids();
    const hitB = sol.find((b) => !b.person && n.sq.x > b.x0 + 2 && n.sq.x < b.x1 - 2 && n.sq.y > b.y0 + 2 && n.sq.y < b.y1 - 2);
    hitB && (out.sqInSolid++, (out.solid = { i, b: hitB, sq: [Math.round(n.sq.x), Math.round(n.sq.y)] }));
    for (const q of window.SSQ.physicsNow()) out.inside.length < 4 && out.inside.push({ i, step: B.debug().state.step, ...q });
    out.ghost = out.ghost || E.roomSolids().some((b) => b.x0 === 874 && b.y0 === 326 && b.x1 === 926 && b.y1 === 350);
    if (n.cur && n.cur.b) ((n.bt = 1), ss.opTap());
  }
  out.step = B.debug().state.step;
  // (the rest of the visit: the snacks into his bag, "Leave food for the Guardians", the cake on their plate, the
  // hearts: the hall keeps the escape's solids at every one of these steps, the reviewer's must-fix)
  const L = () => B.debug().state;
  out.later = [];
  for (let i = 0; i < 900 && L().step !== "gohome"; i++) {
    const st = L().step;
    out.later[out.later.length - 1] !== st && out.later.push(st);
    out.ghost = out.ghost || E.roomSolids().some((b) => b.x0 === 874 && b.y0 === 326 && b.x1 === 926 && b.y1 === 350);
    if (!n.cur && n.ctrl && ["snacks", "food"].includes(st) && L().snacks && !L().snacks.carry) {
      const sn = L().snacks,
        cake = B.place.SNACKS.kinds.lastIndexOf("cake"),
        k = st === "food" ? cake : B.place.SNACKS.kinds.findIndex((_, j) => !sn.gone[j] && j !== cake);
      if (k >= 0) {
        const at = B.place.SNACKS.at[k];
        ss.tapAt(at.x, at.y);
      }
    }
    if (n.cur && n.cur.b) ((n.bt = 1), ss.opTap());
    ss.tick(0.05);
  }
  out.later.push(L().step);
  out.mo = { x: Math.round(n.mo.x), y: Math.round(n.mo.y) };
  out.sq = { x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
  return out;
});
g.check("the escape reaches the hall with the snack bar step", r.step0 === "tobar", r);
g.check("1. Mops's walk to the aisle never puts his feet inside Squatch's", r.worst >= 1, r);
g.check("1. Mops reaches his place behind the counter (893, 396)", Math.abs(r.mo.x - 893) < 6 && Math.abs(r.mo.y - 396) < 6, r);
g.check("3. through the bar visit nobody's feet end inside furniture or a person (physicsNow is empty), and the old hall's unseen person box at (900, 340) is not a solid at any step of it (atbar to the hearts)", r.inside.length === 0 && !r.ghost && ["guardians", "food", "hearts"].every((st) => r.later.includes(st)), { inside: r.inside, ghost: r.ghost, later: r.later });
g.check("2. the snack close-up still follows", r.step === "snacks", r);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("escape-bar-walk");
