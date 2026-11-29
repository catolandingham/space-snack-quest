/**
 * Fixer 2 (c), 2026-11-28 (Brian "B": "No, follow the rule everywhere: cones fade while he's hidden, and show only when
 * he's near"): the lunch sneak and the evening hall draw their cones by the nearness rule (party-watch.js coneShowFor:
 * whole within 40 of a cone, gone past 120), no longer every cone whole. The party's flyer sneak (P4) keeps every cone
 * whole: it is built as a maze planned by looking (Brian 2026-11-25, "he had navigate all the cones successfully as
 * they're moving"; DECISIONS, cones by nearness, fix 39).
 *   1. The lunch: somewhere on the hall floor no cone is drawn at all; standing inside a cone draws it. The lunch and
 *      the evening set no allCones (source).
 *   2. P4: every cone is drawn wherever he stands.
 *   SSQ_PORT_OFFSET=4700 node tests/cones-nearness.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9875, name: "cones-nearness" });
{
  // (the evening hall's cones are its guests', who come in while he is hidden behind the bar, when people show none: the
  // source is checked there)
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { root } = await import("./game-page.mjs");
  const src = (f) => readFileSync(join(root, "src", "modules", f), "utf8");
  g.check("the lunch sneak and the evening no longer draw every cone whole (no allCones)", !/allCones:\s*true/.test(src("lunch-sneak.js")) && !/allCones:\s*true/.test(src("evening.js")));
}
for (const [name, link] of [["the lunch sneak", ""], ["the flyer sneak (P4)", "?beat=party:P4"]]) {
  const { page, errors, ctx } = await g.open(link, { width: 375, height: 812, isMobile: true, hasTouch: true });
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate((name) => {
    const ss = window.__ss,
      n = ss.op,
      E = window.SSQ.engine();
    if (name === "the lunch sneak") (E.startChapter(), window.SSQ.ch1Continue.begin("lunch"));
    for (let i = 0; i < 400 && !(n.ctrl && !n.cur && !n.q.length && n.room === "hall"); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
    const drawnAt = (x, y) => {
      n.sq.x = x;
      n.sq.y = y;
      n.walkTo = null;
      ss.tick(0.02);
      ss.drawFrame();
      return ss.conesDrawn().filter((c) => c.room === "hall");
    };
    let fewest = 99,
      at = null,
      most = 0;
    for (let x = 120; x <= 760; x += 80)
      for (let y = 330; y <= 590; y += 65) {
        const k = drawnAt(x, y).length;
        k < fewest && ((fewest = k), (at = [x, y]));
        most = Math.max(most, k);
      }
    // into a cone: a floor spot well inside a drawn cone
    let nearDrawn = null;
    for (let x = 120; x <= 760 && !nearDrawn; x += 40)
      for (let y = 330; y <= 590 && !nearDrawn; y += 40) {
        const cs = drawnAt(x, y);
        const inside = cs.find((c) => {
          const d = Math.hypot(x - c.ox, y - c.oy);
          let t = Math.atan2(y - c.oy, x - c.ox) - c.a;
          while (t > Math.PI) t -= 2 * Math.PI;
          while (t < -Math.PI) t += 2 * Math.PI;
          return d < c.len * 0.8 && Math.abs(t) < c.half * 0.8;
        });
        inside && (nearDrawn = { at: [x, y], id: inside.id, drawn: cs.length });
      }
    return { fewest, at, most, nearDrawn, room: n.room };
  }, name);
  if (name.includes("P4")) g.check(`${name}: every cone is drawn wherever he stands (the maze planned by looking)`, r.most > 0 && r.fewest === r.most, r);
  else {
    g.check(`${name}: far from every watcher no cone is drawn (cones show only when he is near)`, r.room === "hall" && r.fewest === 0 && r.most > 0, r);
    g.check(`${name}: standing in a cone draws it`, !!r.nearDrawn, r);
  }
  g.check(`${name}: no page errors`, errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}
await g.finish("cones-nearness");
