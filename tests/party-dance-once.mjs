/**
 * The dance circle goes away after one dance (Brian, 2026-12-04, N7: "After you dance once, the circle should go away.
 * but you can go back and keep goin gif you want. Agreed?" "Yes"). The outline of the dance spot (party-view.js,
 * danceRingShown in party-hall.js):
 *   - shown before the first dance, while DANCE · circle is on offer;
 *   - gone once he has danced (p.done.dance), and still gone after ↺ (the restart keeps `done`);
 *   - the spot itself still works: standing in it offers DANCE · circle again, and a second dance opens;
 *   - a close that counts no dance (no moves) leaves the circle.
 *   node tests/party-dance-once.mjs
 */
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const g = await startGame({ port: 9231, name: "party-dance-once" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const P = (o) => ({ scene: "P6", closing: false, alarm: null, snack: null, dance: null, done: {}, ...o });

// the rule, on its own
g.check("before the first dance the circle shows while the spot is offered", hall.danceRingShown(P({}), true));
g.check("not when the spot is not offered", !hall.danceRingShown(P({}), false));
g.check("not while the dance is open", !hall.danceRingShown(P({ dance: {} }), true));
g.check("after one dance it is gone", !hall.danceRingShown(P({ done: { dance: true } }), true));
g.check("other toys done do not remove it", hall.danceRingShown(P({ done: { photo: true, snacks: true } }), true));

// in the game
const o = await g.open("?beat=party:P6", PHONE);
const page = o.page;
await page.evaluate(() => (window.__ss.op.taught = new Set(["party-stare"])));
await sleep(1400);
const st = () =>
  page.evaluate(() => {
    const n = window.__ss.op;
    return { act: n.act ? n.act.verb + (n.act.cap ? " · " + n.act.cap : "") : "", full: !!document.querySelector('canvas[aria-label="dance"]'), done: { ...n.ch1PartyNow.done }, ctrl: !!n.ctrl };
  });
const until = async (f, ms = 8000) => {
  const t0 = Date.now();
  for (;;) {
    const s = await st();
    if (f(s)) return s;
    if (Date.now() - t0 > ms) return null;
    await sleep(100);
  }
};
// Does the party's own room drawing put the dance spot's outline (an ellipse rx 102.5, ry 45.5) on the canvas?
const ringDrawn = () =>
  page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 640;
    const ctx = c.getContext("2d");
    let hit = 0;
    const orig = ctx.ellipse.bind(ctx);
    ctx.ellipse = (x, y, rx, ry, ...r) => (Math.abs(rx - 102.5) < 0.01 && Math.abs(ry - 45.5) < 0.01 && hit++, orig(x, y, rx, ry, ...r));
    window.SSQ.beat("ch1-party").drawRoom(ctx);
    return hit;
  });
const walkToSpot = () => page.evaluate((p) => window.__ss.tapAt(p[0], p[1]), [hall.DANCE_SPOT.x, hall.DANCE_SPOT.y + 4]);
const press = () => page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
const rule = () => page.evaluate(() => window.__ss.op.ch1PartyNow && window.__ss.op.ch1PartyNow.done);

await walkToSpot();
let s = await until((q) => q.act === "DANCE · circle");
g.check("walking to the spot offers DANCE · circle", !!s);
g.check("before the first dance the circle is drawn", (await ringDrawn()) > 0);
g.check("before the first dance, the ring rule says shown", hall.danceRingShown(await page.evaluate(() => JSON.parse(JSON.stringify(window.__ss.op.ch1PartyNow))), true));
await press();
s = await until((q) => q.full, 3000);
g.check("the dance opens", !!s);
// he danced: the same mark a real dance leaves (three spots hit); the close button ends it
await page.evaluate(() => (window.__ss.op.ch1PartyNow.dance.moves = 3));
await page.touchscreen.tap(375 - 36, 36);
s = await until((q) => !q.full && q.ctrl, 3000);
g.check("the dance closed and counts", !!s && s.done.dance, s);
const after = await page.evaluate(() => JSON.parse(JSON.stringify(window.__ss.op.ch1PartyNow)));
g.check("after the dance the circle is gone", !hall.danceRingShown(after, true));
g.check("the room is drawn without the circle", (await ringDrawn()) === 0);
// ↺
await page.evaluate(() => window.SSQ.beat("ch1-party").restart());
await sleep(600);
const re = await page.evaluate(() => JSON.parse(JSON.stringify(window.__ss.op.ch1PartyNow)));
g.check("↺ keeps the dance done, so the circle stays gone", re.done.dance && !hall.danceRingShown(re, true) && (await ringDrawn()) === 0, re.done);
// walking back: the spot still works, and a second dance opens
await walkToSpot();
s = await until((q) => q.act === "DANCE · circle");
g.check("he can go back: the spot still offers DANCE · circle", !!s);
await press();
s = await until((q) => q.full, 3000);
g.check("and a second dance opens", !!s);
await g.finish("party-dance-once");
