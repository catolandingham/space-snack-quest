/**
 * Fixer 2 (e), 2026-11-28 (outside play check 3: "There is a gap on the staff side of the snack counter ... Starting in
 * that gap and walking out toward the room, he ends up on the customer side"): the party hall's snack counter is solid
 * from the staff side, at the lunch, the evening (?beat=evening:38) and the escape's walk back through the hall.
 *   1. From the staff aisle (behind the counter), holding ← (one frame 1/30 s and 0.05 s, the game's longest step), his
 *      feet never enter the counter (party-hall.js HALL_COUNTER boxes) and he never comes out on its customer side
 *      except round the counter's top end (in the escape the bar visit's own walk takes him up the aisle and round).
 *   2. A tap in front of the counter from the aisle never puts his feet inside the counter on any frame: the walk goes
 *      up the aisle and round the counter's open top end (the floor strip to the hallway door, drawn in the locked
 *      hall picture), or stops at the counter.
 *   SSQ_PORT_OFFSET=4700 node tests/counter-solid.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9871, name: "counter-solid" });
const COUNTER = [
  { x0: 806, x1: 862, y0: 350, y1: 606 },
  { x0: 806, x1: 960, y0: 548, y1: 606 },
  { x0: 924, x1: 960, y0: 350, y1: 606 },
];
const inCounter = (x, y) => COUNTER.some((b) => x > b.x0 + 1 && x < b.x1 - 1 && y > b.y0 + 1 && y < b.y1 - 1);
const STARTS = [[893, 420], [893, 500], [880, 380], [910, 530]];

for (const [name, link] of [["lunch", ""], ["evening:38", "?beat=evening:38"], ["the escape's walk back", "?beat=escape:tobar"]]) {
  const { page, errors, ctx } = await g.open(link, { width: 375, height: 812, isMobile: true, hasTouch: true });
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate((name) => {
    const ss = window.__ss,
      n = ss.op,
      E = window.SSQ.engine();
    if (name === "lunch") (E.startChapter(), window.SSQ.ch1Continue.begin("lunch"));
    for (let i = 0; i < 400 && !(n.ctrl && !n.cur && !n.q.length); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
    if (n.room !== "hall") E.enterRoom("hall", n.scene);
    n.moPose = "hidden";
    n.mo.x = -400;
  }, name);
  const keyBad = [],
    tapBad = [];
  for (const dt of [1 / 30, 0.05])
    for (const [sx, sy] of STARTS) {
      await page.evaluate(([sx, sy]) => {
        const n = window.__ss.op;
        Object.assign(n, { walkTo: null, sqPose: "stand", ctrl: true });
        n.sq.x = sx;
        n.sq.y = sy;
        window.__ss.tick(0.02);
      }, [sx, sy]);
      await page.keyboard.down("ArrowLeft");
      const r = await page.evaluate((dt) => {
        const n = window.__ss.op;
        let inside = 0,
          minY = n.sq.y;
        for (let i = 0; i < 90; i++) (window.__ss.tick(dt), (minY = Math.min(minY, n.sq.y)), (inside += +(n.sq.x > 807 && n.sq.x < 861 && n.sq.y > 351 && n.sq.y < 605)));
        return { inside, minY: Math.round(minY), end: [Math.round(n.sq.x), Math.round(n.sq.y)] };
      }, dt);
      await page.keyboard.up("ArrowLeft");
      // (out on the customer side without going round the counter's top end, y 350, is a crossing; at the escape's bar
      // visit the story walks him up the aisle and round, which is not)
      if (r.inside || (r.end[0] < 806 && r.minY > 350)) keyBad.push({ from: [sx, sy], dt, ...r });
    }
  for (const [sx, sy] of STARTS) {
    const path = await page.evaluate(([sx, sy]) => {
      const ss = window.__ss,
        n = ss.op;
      Object.assign(n, { walkTo: null, sqPose: "stand", ctrl: true });
      n.sq.x = sx;
      n.sq.y = sy;
      ss.tick(0.02);
      ss.tapAt(640, sy, true);
      const p = [];
      for (let i = 0; i < 160; i++) (ss.tick(0.05), p.push([n.sq.x, n.sq.y]));
      return p;
    }, [sx, sy]);
    const bad = path.filter(([x, y]) => inCounter(x, y));
    if (bad.length) tapBad.push({ from: [sx, sy], first: bad[0].map(Math.round), frames: bad.length });
  }
  g.check(`${name}: holding ← from the staff aisle he stops at the counter (never in it, never out on the customer side)`, keyBad.length === 0, keyBad);
  g.check(`${name}: a tap in front of the counter from the staff aisle never puts his feet inside the counter (he goes round its open top end or stops)`, tapBad.length === 0, tapBad);
  g.check(`${name}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await g.finish("counter-solid");
