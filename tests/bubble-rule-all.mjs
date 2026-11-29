/**
 * Fixer 2 (b), 2026-11-28 (outside play check 5, items 2 to 7): every speaker's bubble goes through the one rule
 * (src/modules/bubble-place.js): close above the speaker's head, its tail on him, never on another face, and off the
 * things the scene names when it can. Before, a speaker a beat placed itself (bridge.js speakerAt: guests, robots,
 * Isfred, the station PA) skipped the rule, and in the vent room the older program's head boxes missed Squatch and Mops
 * (drawn big there). bridge.js bubbleHead now gives every speaker's head; pickup.js speakerBox draws the vent heads.
 * Played as the playthrough robot plays (NEXT on every bubble, the step's button), at each of:
 *   1. the evening at the snack bar (?beat=evening:38): the family's and Mops's lines, off every head and the guests' ("The best I've ever had." checked by name);
 *   2. the hall after the ship (?beat=bay:hall): the robot's "MOVE, GOAT." off Mops's face;
 *   3. the vent room (?beat=pickup:snip and :practice): Mops's lines over his real head (not on his horns), the bleat
 *      practice off the HAVE YOU SEEN? flyers;
 *   4. the first morning (?ch=1): the wall speaker's lines off the TV;
 *   5. the office (?beat=pickup:isfred) and the bay by the ship (?beat=bay): Isfred's lines over his head, not on it;
 *   6. closing time at the party (?beat=party:P8b): the station's goodnight off the banner and his hat.
 * For every bubble with a known speaker: it covers no other head, its tail ends on the speaker's head, and it sits
 * within 90 px of that head.
 *   SSQ_PORT_OFFSET=4700 node tests/bubble-rule-all.mjs
 */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root } from "./game-page.mjs";

const mod = (f) => import(pathToFileURL(join(root, "src", "modules", f)).href);
const { HOME_THINGS } = await mod("home-alone.js");
const { BANNER } = await mod("party-hall.js");
const { PK_VENT } = await mod("pickup-place.js");
const g = await startGame({ port: 9873, name: "bubble-rule-all" });
const rect = (b) => ({ x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 });
const hit = (a, b, pad = 0) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
const gap = (a, h) => Math.hypot(Math.max(h.x - (a.x + a.w), 0, a.x - (h.x + h.w)), Math.max(h.y - (a.y + a.h), 0, a.y - (h.y + h.h)));

const CASES = [
  { name: "1. the evening at the snack bar", link: "?beat=evening:38", how: "act", must: ["The best I've ever had."] },
  { name: "2. the hall after the ship", link: "?beat=bay:hall", how: "move", must: ["MOVE, GOAT."] },
  { name: "3. the vent room, the snip", link: "?beat=pickup:snip", must: ["Take it. You need it more.", "It grows back."], things: PK_VENT.flyers },
  { name: "3. the vent room, the bleat practice", link: "?beat=pickup:practice", how: "act", must: ["Weee-RAWWR!", "More bleat. Less roar."], things: PK_VENT.flyers },
  { name: "4. the first morning", link: "?ch=1", must: ["Good morning, Stormtop! Big party in the hall tonight!"], things: [HOME_THINGS.tv], only: "speaker" },
  { name: "5. the office", link: "?beat=pickup:isfred", must: ["Send in Mops for his Employee of the Month photo."] },
  { name: "5. the bay by the ship", link: "?beat=bay", how: "act", must: [] },
  { name: "6. closing time at the party", link: "?beat=party:P8b", must: ["The party's over. Good night, Stormtop!"], things: [BANNER], only: "pa" },
];

for (const c of CASES) {
  const { page, errors, ctx } = await g.open(c.link, { width: 375, height: 812 });
  await page.evaluate(() => window.__ss.lockedReady);
  const rec = await page.evaluate((how) => {
    const ss = window.__ss,
      n = ss.op,
      out = [];
    let last = "",
      acts = 0;
    for (let i = 0; i < 900 && out.length < 16; i++) {
      ss.tick(0.1);
      ss.drawFrame();
      const b = ss.lastBubble;
      if (n.cur && b && b.text !== last && performance.now() - b.at < 2000) {
        last = b.text;
        out.push({ who: b.who, text: b.text, box: { x: b.x, y: b.y, w: b.w, h: b.h }, head: b.head, others: b.others || [], target: b.target, over: !!(n.cur && n.cur.over), ear: !!b.ear });
      }
      if (n.cur) ((n.bt = 1), ss.opTap());
      else if (how === "act" && n.ctrl && acts < 6) {
        const a = ss.offerNow();
        if (a && a.f) (a.f(), acts++);
        else if (i % 20 === 0 && n.lastRing && n.lastRing.box) ss.tapAt((n.lastRing.box.x0 + n.lastRing.box.x1) / 2, (n.lastRing.box.y0 + n.lastRing.box.y1) / 2, true);
      } else if (how === "move" && n.ctrl) {
        const h = n.ch1Bay && n.ch1Bay.hall,
          r = h && h.robots && h.robots[0];
        r && ((n.mo.x = r.x + r.dir * 40), (n.mo.y = r.y));
      }
    }
    return out;
  }, c.how || "");
  const said = rec.map((r) => r.text);
  const missing = c.must.filter((t) => !said.includes(t));
  g.check(`${c.name}: the lines to check were reached`, missing.length === 0 && rec.length > 0, { missing, said });
  const ruled = rec.filter((r) => r.head && !r.over && !r.ear && (!c.only || r.who === c.only));
  const mustHead = c.must.filter((t) => !rec.some((r) => r.text === t && r.head));
  g.check(`${c.name}: each checked line's bubble has its speaker's head (goes through the one rule)`, mustHead.length === 0, mustHead);
  const bad = [];
  for (const r of ruled) {
    const why = [];
    r.others.some((o) => hit(r.box, o)) && why.push("covers " + r.others.filter((o) => hit(r.box, o)).map((o) => o.who).join(","));
    hit(r.box, r.head) && why.push("on the speaker's own head");
    r.target && (Math.round(r.target.x0) !== Math.round(r.head.x) || Math.round(r.target.y0) !== Math.round(r.head.y)) && why.push("tail not on his head");
    gap(r.box, r.head) > 90 && why.push("far from him (" + Math.round(gap(r.box, r.head)) + " px)");
    (c.things || []).some((t) => hit(r.box, rect(t))) && why.push("on a named thing");
    why.length && bad.push({ who: r.who, text: r.text, why, box: r.box, head: r.head });
  }
  g.check(`${c.name}: every bubble sits close over its speaker, its tail on him, off every other head${c.things ? " and off " + (c.only === "speaker" ? "the TV" : c.only === "pa" ? "the banner" : "the HAVE YOU SEEN? flyers") : ""} (${ruled.length} bubbles)`, bad.length === 0 && ruled.length > 0, bad);
  g.check(`${c.name}: no page errors`, errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}
await g.finish("bubble-rule-all");
