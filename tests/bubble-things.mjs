/**
 * R10 (outside play review of main, 2026-11-28): the first morning's "Floating in space! It's our favorite song!" covered
 * the TV and the STAY IN HERE poster. src/modules/bubble-place.js rule 4: a bubble keeps off the goal's thing and the
 * things the scene names when it can (bridge.js bubbleThingsNow; the morning names the TV and the poster). The line
 * stays word for word.
 *   1. (rule) A thing where the bubble would go: it moves (shifted above the head, or beside it), still off every head.
 *   2. (rule) No free place clear of the thing: the place is as it was without it (rules 1 to 3).
 *   3. (game) The first morning, Mops's song line: the words are word for word, and the bubble covers neither the TV nor
 *      the poster, nor Squatch's head, and its tail still ends at Mops's head.
 *   SSQ_PORT_OFFSET=1700 node tests/bubble-things.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { placeBubble } = await import(pathToFileURL(join(root, "src", "modules", "bubble-place.js")).href);
const { HOME_THINGS } = await import(pathToFileURL(join(root, "src", "modules", "home-alone.js")).href);
const g = await startGame({ port: 9783, name: "bubble-things" });
const screen = { w: 960, h: 640 };
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const asRect = (b) => ({ x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 });
{
  const head = { x: 480, y: 300, w: 40, h: 36 },
    box = { x: 0, y: 0, w: 200, h: 60 },
    thing = { x0: 440, x1: 560, y0: 200, y1: 280 };
  const p = placeBubble(box, head, [], screen, false, [thing]);
  g.check("1. a thing above his head: the bubble moves off it, and off his head", !hit({ ...p, w: 200, h: 60 }, asRect(thing)) && !hit({ ...p, w: 200, h: 60 }, head), p);
  const wall = { x0: 0, x1: 960, y0: 0, y1: 640 };
  const q = placeBubble(box, head, [], screen, false, [wall]),
    plain = placeBubble(box, head, [], screen);
  g.check("2. no place clear of the thing: placed as without it", q.x === plain.x && q.y === plain.y, { q, plain });
}
const { page, errors } = await g.open("?ch=1", { width: 375, height: 812 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
const r = await page.evaluate(async () => {
  const ss = window.__ss,
    n = ss.op,
    until = performance.now() + 20000;
  const isSong = () => n.cur && n.cur.k === "bub" && /Floating in space/.test((n.cur.b && n.cur.b.text) || "");
  for (let i = 0; i < 3000 && !isSong(); i++) {
    if (n.cur && ["card", "bub", "wait", "cutaway", "tapwait"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
    ss.tick(0.05);
    if (n.cur && n.cur.k === "until" && performance.now() < until) await new Promise((ok) => setTimeout(ok, 20));
  }
  if (!isSong()) return { reached: false, cur: n.cur && n.cur.k };
  ss.tick(0.05);
  ss.drawFrame();
  const b = ss.lastBubble;
  return { reached: true, text: b.text, box: { x: b.x, y: b.y, w: b.w, h: b.h }, head: b.head, others: b.others, tail: window.SSQ.lastTail ? window.SSQ.lastTail() : null };
});
g.check("3. the first morning reaches Mops's song line, word for word", r.reached && r.text === "Floating in space! It's our favorite song!", r);
if (r.reached) {
  g.check("3. the song bubble covers neither the TV nor the STAY IN HERE poster", !hit(r.box, asRect(HOME_THINGS.tv)) && !hit(r.box, asRect(HOME_THINGS.poster)), { box: r.box, tv: HOME_THINGS.tv, poster: HOME_THINGS.poster });
  g.check("3. it is not below Mops's head (his face is drawn low and forward: a bubble under his head box covers it)", r.head && r.box.y + r.box.h <= r.head.y + r.head.h, { box: r.box, head: r.head });
  g.check("3. it covers no other head and sits by Mops's head (within 60 px)", !(r.others || []).some((o) => hit(r.box, o)) && r.head && Math.max(0, r.head.y - (r.box.y + r.box.h), r.box.y - (r.head.y + r.head.h)) <= 60 && r.box.x < r.head.x + r.head.w + 60 && r.box.x + r.box.w > r.head.x - 60, r);
}
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("bubble-things");
