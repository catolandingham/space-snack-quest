/**
 * Round 9, fix 48 (Brian 2026-11-28, the escape week: "Let's make a plan." tagged Mops sat over Squatch's face with its
 * tail on him; "let's just check on bubbles in general ... I think they just might need to be moved closer").
 * src/modules/bubble-place.js, used by the older program's bubbles (60-frame-draw.js):
 *   1. (rule) Close above the speaker's head when nothing is in the way: bottom BUBBLE.gap above it, centred.
 *   2. (rule) Another head where it would go: beside the speaker's head, the side away from the other head.
 *   3. (rule) Kept on screen.
 *   4. (game) Brian's moment: Mops's "Let's make a plan." at home with Squatch standing above and behind him: the bubble
 *      covers no head, its tail points at Mops's head, and it sits 40 px or less from his head.
 *   5. (game) Every bubble at home in that talk: its tail ends at its speaker's head, and none covers the other's head.
 *   SSQ_PORT_OFFSET=1700 node tests/bubble-place.mjs
 */
import { startGame, root } from "./game-page.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { placeBubble, BUBBLE } = await import(pathToFileURL(join(root, "src", "modules", "bubble-place.js")).href);
const g = await startGame({ port: 9777, name: "bubble-place" });
const screen = { w: 960, h: 640 };
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
{
  const head = { x: 480, y: 300, w: 40, h: 36 };
  const p = placeBubble({ x: 0, y: 0, w: 200, h: 60 }, head, [], screen);
  g.check("1. close above the speaker's head, centred", p.y + 60 === head.y - BUBBLE.gap && Math.abs(p.x + 100 - 500) < 1, p);
  const other = { x: 470, y: 210, w: 40, h: 36 };
  const q = placeBubble({ x: 0, y: 0, w: 200, h: 60 }, head, [other], screen);
  g.check("2. another head above him: beside his head, off both heads", !hit({ ...q, w: 200, h: 60 }, other) && !hit({ ...q, w: 200, h: 60 }, head) && Math.abs(q.y + 30 - (head.y + 18)) < 2, q);
  const edge = placeBubble({ x: 0, y: 0, w: 300, h: 60 }, { x: 900, y: 40, w: 40, h: 36 }, [], screen);
  g.check("3. kept on screen", edge.x >= 10 && edge.x + 300 <= 950 && edge.y >= 20, edge);
}
const { page, errors } = await g.open("?beat=escape:cal", { width: 375, height: 812 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
const r = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-escape"),
    seen = [];
  for (let i = 0; i < 200 && !(n.ctrl && !n.cur && !n.q.length); i++) ss.tick(0.05);
  // Brian's photo: Mops in front by the crate, Squatch behind him, a little up and to the right
  Object.assign(n.mo, { x: 300, y: 560, f: 1 });
  Object.assign(n.sq, { x: 330, y: 470, f: -1 });
  const spots = B.spots ? B.spots() : [];
  const cal = (spots || []).find((s) => /calendar/.test(s.id || "") || /calendar/.test(s.cap || ""));
  cal && cal.f ? cal.f() : null;
  for (let i = 0; i < 2000 && !(n.ctrl && !n.cur && !n.q.length && i > 10); i++) {
    // (the two stand still where the photo had them)
    Object.assign(n.mo, { x: 300, y: 560 });
    Object.assign(n.sq, { x: 330, y: 470 });
    ss.tick(0.05);
    ss.drawFrame();
    const b = ss.lastBubble;
    if (n.cur && n.cur.k === "bub" && b && b.text === n.cur.b.text && !seen.some((q) => q.text === b.text)) seen.push(JSON.parse(JSON.stringify({ ...b, heads: Object.fromEntries((b.others || []).map((q) => [q.who, q])) })));
    if (n.cur && n.cur.k === "bub") ss.opTap();
  }
  return { seen, cal: !!cal };
});
const plan = r.seen.find((b) => b.text === "Let's make a plan.");
g.check("4. the talk at home reached \"Let's make a plan.\"", !!plan, r.seen.map((b) => b.text));
if (plan) {
  const sqHead = plan.heads.sq;
  g.check("4. \"Let's make a plan.\" covers neither head", sqHead && !hit(plan, sqHead) && !hit(plan, plan.head), plan);
  g.check("4. its tail points at Mops's head", plan.who === "mops" && plan.target && Math.abs((plan.target.x0 + plan.target.x1) / 2 - (plan.head.x + plan.head.w / 2)) < 2, plan.target);
  const gap = (b, h) => Math.hypot(Math.max(0, b.x - (h.x + h.w), h.x - (b.x + b.w)), Math.max(0, b.y - (h.y + h.h), h.y - (b.y + b.h)));
  g.check("4. it sits close to his head (40 px or less between them)", gap(plan, plan.head) <= 40, { b: [plan.x, plan.y, plan.w, plan.h], head: plan.head, gap: gap(plan, plan.head) });
}
const bad = r.seen.filter((b) => b.head && b.heads && ["sq", "mops"].filter((k) => k !== b.who).some((k) => b.heads[k] && hit(b, b.heads[k])));
g.check("5. no bubble in the talk covers the other one's head", r.seen.length > 2 && bad.length === 0, bad.map((b) => b.text));
const far = r.seen.filter((b) => b.head && !b.ear && (b.y + b.h > b.head.y || b.head.y - (b.y + b.h) > 40) && !(b.x > b.head.x + b.head.w || b.x + b.w < b.head.x));
g.check("5. bubbles above a head sit close over it (bottom 40 px or less above it)", far.length === 0, far.map((b) => [b.text, b.head.y - (b.y + b.h)]));
g.check("no page errors", errors.length === 0, errors);
await g.finish("bubble-place");
