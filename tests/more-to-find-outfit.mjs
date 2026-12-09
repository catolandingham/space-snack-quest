/**
 * The "More to find" card after the party alarm draws the small Squatch in what he is wearing (Brian 2026-12-07,
 * the audit in docs/audit-closeup-outfit-2026-12-06.md; src/modules/party-after-alarm.js `art.squatch`):
 *   - the dance tile: with a top hat on, the red hat (#e5533d) is in the tile; bare, there is none;
 *   - the parkour hint (the octopus, a dark shape with a small Squatch running off): with the hat on, its dark shape is bigger than bare;
 *   - the parkour tile found (Squatch in his spacesuit, spacesuit-parkour-art.js): his top hat is drawn only when he wears it.
 *   node tests/more-to-find-outfit.mjs
 */
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const g = await startGame({ port: 9941, name: "more-to-find-outfit" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const o = await g.open("?beat=party:P7", PHONE);
const { page } = o;
await sleep(1400);
await page.evaluate(() => {
  window.requestAnimationFrame = (cb) => ((window.__cbs = window.__cbs || new Set()).add(cb), 0);
  const ss = window.__ss,
    n = ss.op;
  window.__cnt = (hex, tol, r) => {
    const c = document.querySelector('canvas[aria-label="party card"]'),
      ctx = c.getContext("2d"),
      k = c.width / (c.clientWidth || c.width),
      d = ctx.getImageData(Math.round((r.x - r.s / 2) * k), Math.round((r.y - r.s / 2) * k), Math.round(r.s * k), Math.round(r.s * k)).data,
      t = hex === "dark" ? null : [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    let m = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (t ? Math.abs(d[i] - t[0]) <= tol && Math.abs(d[i + 1] - t[1]) <= tol && Math.abs(d[i + 2] - t[2]) <= tol : d[i] < 60 && d[i + 1] < 70 && d[i + 2] < 90) m++;
    }
    return m;
  };
  let up = 0;
  window.__go = () => {
    for (let i = 0; i < 6000; i++) {
      const p = n.ch1PartyNow;
      if (p && p.card) return true;
      if (n.room === "closet" && p && p.alarm && !p.alarm.homeGuard && n.act && n.act.cap === "bed") {
        ss.actionDown();
        ss.actionUp();
      }
      n.cur && (n.cur.k === "bub" || n.cur.k === "card") ? (up += 1 / 60) : (up = 0);
      up > 0.6 && (ss.opTap(), (up = 0));
      ss.tick(1 / 60);
    }
    return false;
  };
});
// run home through the door and hide under the bed, as in party-alarm-endings
await page.evaluate(() => {
  for (let i = 0; i < 300 && window.__ss.op.ch1PartyNow.alarm.phase !== "search"; i++) window.__ss.tick(1 / 60);
});
await page.evaluate((s) => ((window.__ss.op.sq.x = s.x), (window.__ss.op.sq.y = s.y + 4)), hall.SPOTS.doorway);
const got = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op;
  for (let i = 0; i < 6 * 60 && !(n.act && n.act.verb + " · " + n.act.cap === "HIDE · bed"); i++) ss.tick(1 / 60);
  ss.actionDown();
  ss.actionUp();
  return window.__go();
});
g.check("the card shows after hiding under the bed", got);
const tiles = await page.evaluate(() => window.SSQ.beat("ch1-party").cardTargets().tiles);
const dance = tiles.find((t) => t.id === "dance"),
  octo = tiles.find((t) => t.id === "parkour");
async function look(outfit) {
  return page.evaluate(
    ([outfit, dance, octo]) => {
      const p = window.__ss.op.ch1PartyNow;
      p.outfit = outfit;
      p.lostPieces = [];
      p.lostIds = [];
      p.card.got.dance = true;
      p.card.got.parkour = false;
      p.card.hint = { id: "parkour", at: performance.now() / 1000 };
      const draw = () => (window.__ss.tick(1 / 60), (() => { const q = [...(window.__cbs || [])]; window.__cbs = new Set(); q.forEach((f) => f()); })());
      draw();
      const out = { hat: window.__cnt("#e5533d", 6, { ...dance, s: dance.s }), dark: window.__cnt("dark", 0, { ...octo, s: octo.s }) };
      // the parkour tile found: Squatch in his spacesuit
      p.card.got.parkour = true;
      p.card.hint = null;
      draw();
      out.suitHat = window.__cnt("#e5533d", 6, { ...octo, s: octo.s });
      p.card.got.parkour = false;
      return out;
    },
    [outfit, dance, octo],
  );
}
const hat = await look({ head: "tophat", face: "", body: "", legs: "" });
const bare = await look({ head: "", face: "", body: "", legs: "" });
g.check("dance tile: the top hat is drawn when he wears it", hat.hat > 15, hat);
g.check("dance tile: no top hat bare, plain fur", bare.hat === 0, bare);
g.check("parkour hint (the octopus): his top hat adds to the small Squatch's dark shape", hat.dark > bare.dark + 10, { hat: hat.dark, bare: bare.dark });
g.check("parkour tile: the spacesuit Squatch wears his top hat when he has it on", hat.suitHat > 15, hat.suitHat);
g.check("parkour tile: no top hat on the spacesuit Squatch when he is bare", bare.suitHat === 0, bare.suitHat);
await o.page.close();
await g.finish("more-to-find-outfit");
