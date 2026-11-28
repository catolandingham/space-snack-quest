/**
 * Fixes 57 and 60 (round 9, Brian 2026-11-28): the Universal Postal Service page in the office (beat 51).
 *   57  "Where to?" shows MARS lit and six more places greyed, each with a tiny picture: URANUS, PLUTO (STILL COUNTS),
 *       THE MOON (CLOSED FOR CLEANING), SATURN (RINGS EXTRA), JUPITER (NO PARKING), VASHON ISLAND.
 *   60  every wrong choice (SMALL, MEDIUM, OLD MOPS, ONE SASQUATCH and the six places) shakes, is stamped NO in red,
 *       then Mops says his line (it waits for NEXT) and the page comes back on the same page with nothing chosen;
 *       the right answers stay BIG, GOAT STUFF, MARS, and MARS books as before.
 *   node tests/site-choices.mjs
 */
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const { ESCAPE_LINES } = await import(join(root, "src", "modules", "escape-lines.js"));
const W = Object.fromEntries(ESCAPE_LINES.map((l) => [l.id, l.text]));
const g = await startGame({ port: 9965, name: "site-choices" });

const want = {
  "size-small": "mops-no-small",
  "size-medium": "mops-no-medium",
  "in-old": "mops-no-old",
  "in-sq": "mops-not-that",
  "to-uranus": "mops-no-uranus",
  "to-pluto": "mops-no-pluto",
  "to-moon": "mops-no-moon",
  "to-saturn": "mops-no-saturn",
  "to-jupiter": "mops-no-jupiter",
  "to-vashon": "mops-no-vashon",
};
g.check("the new words are Brian's, approved", ["to-uranus", "to-pluto", "to-moon", "to-saturn", "to-jupiter", "to-vashon", ...Object.values(want).filter((id) => id !== "mops-not-that")].every((id) => ESCAPE_LINES.find((l) => l.id === id).status === "approved"));

const { page, ctx, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true });
await page.evaluate(() => window.__ss.lockedReady);
const r = await page.evaluate(
  ({ W, want }) => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-escape"),
      P = B.place,
      S = () => n.ch1Escape,
      d = () => B.debug();
    const tick = (s = 0.05) => ss.tick(s);
    const say = () => (n.cur && n.cur.k === "bub" ? n.cur.b.text : "");
    const tap = (b) => (ss.drawFrame(), ss.tapAt((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, false), tick());
    ((n.q = []), (n.cur = null), (n.ch1Day2 = true), B.jump("site"));
    for (let i = 0; i < 10; i++) tick();
    // the page may open with Mops's "You do it..." first
    for (let i = 0; i < 200 && !(S().step === "site" && S().cu === "site" && n.ctrl); i++) (tick(), n.cur && n.cur.k === "bub" && ((n.bt = 1), ss.opTap()));
    const out = { wrong: {}, page3: null };
    const tryWrong = (b, pageNow) => {
      tap(b);
      const r = { stamp: !!(S().siteNo && S().siteNo[b.id] != null), step: S().step };
      ss.drawFrame();
      r.stamped = (d().drew.site && d().drew.site.stamps) || [];
      let line = "";
      for (let i = 0; i < 80 && !line; i++) (tick(), (line = say()));
      r.line = line;
      ss.drawFrame();
      // (the page stays up, its NO stamped, while Mops talks)
      r.pageUp = S().cu === "site" && !!(d().drew.site && (d().drew.site.stamps || []).includes(b.id));
      r.waits = (() => {
        const was = n.cur;
        for (let i = 0; i < 60; i++) tick();
        return n.cur === was;
      })();
      for (let i = 0; i < 60 && !(S().step === "site" && n.ctrl); i++) (tick(0.1), n.cur && ((n.bt = 1), ss.opTap()));
      r.back = S().step === "site" && S().cu === "site" && (S().sitePage || 0) === pageNow && S().bookAt < 0;
      out.wrong[b.id] = r;
    };
    tap(P.SITE.schedule);
    for (const b of P.SITE.sizes.slice(0, 2)) tryWrong(b, 1);
    tap(P.SITE.sizes[2]);
    out.afterBig = S().sitePage;
    tryWrong(P.SITE.inside[0], 2);
    tryWrong(P.SITE.inside[2], 2);
    tap(P.SITE.inside[1]);
    out.afterGoat = S().sitePage;
    ss.drawFrame();
    out.page3 = { ids: (d().drew.site.to || []).map((b) => b.id), words: d().words };
    for (const b of P.SITE.to.slice(1)) tryWrong(b, 3);
    tap(P.SITE.to[0]);
    out.booked = S().bookAt >= 0;
    return out;
  },
  { W, want },
);
for (const [id, line] of Object.entries(want)) {
  const w = r.wrong[id] || {};
  g.check(`60: ${id}: stamped NO, then Mops: "${W[line]}" (waits for NEXT), then the same page again, nothing booked`, w.stamp && w.stamped.includes(id) && w.line === W[line] && w.waits && w.back, w);
  g.check(`60: ${id}: the page stays up with its NO while Mops talks (no USE · computer again)`, w.pageUp, w);
}
g.check("the right answers go on: BIG, then GOAT STUFF", r.afterBig === 2 && r.afterGoat === 3, r);
g.check("57: Where to? shows MARS first and the six other places", JSON.stringify(r.page3.ids) === JSON.stringify(["to-mars", "to-uranus", "to-pluto", "to-moon", "to-saturn", "to-jupiter", "to-vashon"]), r.page3.ids);
g.check("57: their words are drawn (a place and its note)", ["URANUS", "PLUTO", "(STILL COUNTS)", "VASHON ISLAND", "MARS"].every((w) => r.page3.words.includes(w)), r.page3.words.filter((w) => /[A-Z]{3}/.test(w)));
g.check("MARS books it, as before", r.booked);
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("site-choices");
