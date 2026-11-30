/**
 * GRAB · snacks only at the snack pile on the bar's front end, and the group photo waits for the close-up
 * (Brian, approved). On main the button is a circle part way up the bar: it shows at (780, 475), along the bar,
 * and it does not show at (780, 570), where the snacks are drawn. The first song ending while the close-up is
 * up used to close it and start "Group photo!" on the next moment.
 * Phone stills (390 x 844) go to docs/audit-shots/party-snack/.
 *   SSQ_PORT_OFFSET=2500 node tests/party-snack-grab.mjs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const SHOTS = join(root, "docs", "audit-shots", "party-snack");
mkdirSync(SHOTS, { recursive: true });
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const g = await startGame({ port: 9410, name: "party-snack-grab" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const art = await import(join(root, "src", "modules", "party-snacks-art.js"));
const snacks = await import(join(root, "src", "modules", "party-snacks.js"));
const free = await import(join(root, "src", "modules", "party-free.js"));
const { bodyWidth } = await import(join(root, "src", "modules", "act-spot.js"));

const pile = art.hallPileBox();
const ALONG = { x: 780, y: 475 }; // middle of the bar, below the stools, above the pile
const END = { x: 780, y: 570 }; // the floor beside the bottom of the pile

const { page, errors } = await g.open("?beat=party:P6", PHONE);
await sleep(600);

const reachOf = () =>
  page.evaluate(() => {
    const k = window.SSQ.engine().hallSizes().squatch;
    return k;
  });
const scale = await reachOf();
const reach = art.snackReachBox(pile, bodyWidth(scale));
const inReach = (p) => p.x > reach.x0 && p.x < reach.x1 && p.y > reach.y0 && p.y < reach.y1;
const oldCircle = (p) => Math.hypot(p.x - hall.SNACK_SPOT.x, p.y - hall.SNACK_SPOT.y) < hall.SNACK_SPOT.r;

g.check("the pile's end is outside the old circle and inside the new reach", !oldCircle(END) && inReach(END), { END, reach, old: oldCircle(END) });
g.check("a spot along the bar is inside the old circle and outside the new reach", oldCircle(ALONG) && !inReach(ALONG), { ALONG, reach });

const place = (p) => page.evaluate((q) => ((window.__ss.op.sq.x = q.x), (window.__ss.op.sq.y = q.y), window.__ss.tick(1 / 30)), p);
const act = () => page.evaluate(() => (window.__ss.op.act ? window.__ss.op.act.verb + " · " + window.__ss.op.act.cap : ""));
const shot = (name) => page.screenshot({ path: join(SHOTS, name) });

// The goal line (after the dance and the photo) should sit on the pile, so the stills show where to go.
await page.evaluate(() => {
  const p = window.__ss.op.ch1PartyNow;
  p.done.dance = true;
  p.done.photo = true;
  window.__ss.tick(1 / 30);
  window.__ss.drawFrame();
});
const gold = await page.evaluate((box) => {
  const c = document.querySelector("canvas"),
    k = c.width / 960,
    ctx = c.getContext("2d", { willReadFrequently: true }),
    hit = (x, y) => {
      const d = ctx.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data;
      return d[0] > 200 && d[1] > 150 && d[2] < d[1] - 60;
    },
    count = (x0, x1, y) => {
      let n = 0;
      for (let x = x0; x <= x1; x += 3) hit(x, y) && n++;
      return n;
    };
  return {
    pile: count(box.pile.x0, box.pile.x1, box.pile.y0 - 4),
    barTop: count(box.bar.x0 + 8, box.bar.x1 - 8, box.bar.y0 - 4),
  };
}, { pile, bar: hall.HALL.bar });
g.check("the yellow goal line runs round the snack pile, not the top of the bar", gold.pile >= 3 && gold.barTop === 0, gold);

await place(ALONG);
g.check("along the bar, GRAB · snacks is not offered", (await act()) !== "GRAB · snacks", await act());
await page.evaluate((q) => window.__ss.ch1Pointer("down", q.x, q.y), { x: (pile.x0 + pile.x1) / 2, y: (pile.y0 + pile.y1) / 2 });
await page.evaluate(() => {
  for (let i = 0; i < 8; i++) window.__ss.tick(1 / 30);
});
g.check("a tap on the snacks from along the bar does not open the close-up", !(await page.evaluate(() => !!(window.__ss.op.ch1PartyNow && window.__ss.op.ch1PartyNow.snack))));
await place(ALONG);
await shot("squatch-mid-bar-no-grab.png");

await place(END);
g.check("at the snacks' end of the bar, the button reads GRAB · snacks", (await act()) === "GRAB · snacks", await act());
await shot("squatch-at-snacks-grab.png");

// The goal was only for the two hall stills. The close-up and the photo play as they do before that goal.
await page.evaluate(() => {
  const p = window.__ss.op.ch1PartyNow;
  p.done.photo = false;
  window.__ss.op.ch1Chip = "";
  window.__ss.op.chip = "";
  window.__ss.tick(1 / 30);
});

await page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
const opened = await page.evaluate(() => {
  const p = window.__ss.op.ch1PartyNow;
  for (let i = 0; i < 90 && !(p.snack && p.snack.zoom >= 1); i++) window.__ss.tick(1 / 30);
  return !!(p.snack && p.snack.zoom >= 1);
});
g.check("GRAB · snacks opens the close-up", opened);

const held = await page.evaluate((end) => {
  const p = window.__ss.op.ch1PartyNow;
  p.songT = end;
  let started = false;
  for (let i = 0; i < 180; i++) {
    window.__ss.tick(1 / 60);
    p.shot && (started = true);
  }
  window.__ss.drawFrame();
  const lines = (window.__ss.op.log || []).filter((l) => l.text === "Group photo!").length;
  return { snack: !!p.snack, started, lines, zoom: p.snack && p.snack.zoom, songT: p.songT };
}, free.SONG_SECONDS);
g.check("the group photo never starts while the snack close-up is up", held.snack && held.zoom >= 1 && !held.started && held.lines === 0 && held.songT === free.SONG_SECONDS, held);
await shot("snack-closeup.png");

await page.evaluate((at) => window.__ss.ch1Pointer("down", at.x, at.y), snacks.CUT.close);
const photo = await page.evaluate(() => {
  const p = window.__ss.op.ch1PartyNow;
  let phase = "";
  for (let i = 0; i < 300 && phase !== "call"; i++) {
    window.__ss.tick(1 / 60);
    phase = (p.shot && p.shot.phase) || "";
  }
  window.__ss.drawFrame();
  const lines = (window.__ss.op.log || []).filter((l) => l.text === "Group photo!").map((l) => l.text);
  return { snack: !!p.snack, phase, lines };
});
g.check("after the close-up, the group photo goes on and the band calls it", !photo.snack && photo.phase === "call" && photo.lines.includes("Group photo!"), photo);
await shot("group-photo-after.png");

g.check("no page errors", errors.length === 0, errors);
await page.close();
await g.finish("party-snack-grab");
