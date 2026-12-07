/**
 * Round 9, fixes 19 and 21 (Brian 2026-11-28, Snack Quest Chat: "Conga, yes. Octopus, yes. Goal line, yes."):
 * - 21 the octopus: during a chase the chip reads "Squatch: get away until he gives up!"; in his last seconds he
 *   tires (slows); he counts as found (p.done.octopus) only when he gives up, not when he notices, and then
 *   "Escaped!" is drawn over Squatch.
 * - 19 the "more to find" card: a "?" tile glows soft white; tapping it flips it to a dark outline of its thing (a
 *   picture hint), a second tap or a few seconds turns it back; tapping a found tile changes nothing; tiles are
 *   44 px or more.
 *   node tests/party-r9-octopus-card.mjs
 */
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const g = await startGame({ port: 9957, name: "party-r9-octopus-card" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const lines = await import(join(root, "src", "modules", "party-lines.js"));
const oct = await import(join(root, "src", "modules", "party-octopus.js"));
const L = (id) => lines.partyLine(id);

async function open(beat) {
  const o = await g.open("?beat=" + beat, PHONE);
  await sleep(1400);
  return o;
}

// ---------- 21: the octopus ----------
{
  const { page, errors } = await open("party:P6");
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  // a later chase (his first lines already said), past his first minute, Squatch beside him at the snacks
  await page.evaluate((o) => {
    const n = window.__ss.op,
      p = n.ch1PartyNow,
      g = p.people["octopus-guest"];
    p.ft = 70;
    p.done.octopus = false;
    g.x = o.x;
    g.y = o.y;
    p.oct = { mode: "snacks", t: 0, hugs: 0, rest: 0, said: true, arms: 0, wait: 0, ht: 0 };
    g.task = "octopus";
    Object.values(p.people).forEach((q) => (q.wait = 9999));
    n.sq.x = o.x - 66;
    n.sq.y = o.y + 4;
  }, hall.OCTOPUS_SNACKS);
  // he starts when Squatch talks to him: TALK · octopus
  const talked = await page.evaluate(() => {
    for (let i = 0; i < 120; i++) {
      const a = window.__ss.op.act;
      if (a && a.verb === "TALK" && a.cap === "octopus") return (window.__ss.actionDown(), window.__ss.actionUp(), true);
      window.__ss.tick(1 / 60);
    }
    return false;
  });
  g.check("21: beside the octopus the button is TALK · octopus, and pressing it starts him", talked);
  // tick until he gives up; whenever he comes close, Squatch is put in the far corner (a kid running away)
  const out = await page.evaluate((tire) => {
    const n = window.__ss.op,
      p = n.ch1PartyNow,
      g = p.people["octopus-guest"],
      corners = [[170, 560], [650, 340], [640, 590], [200, 330]],
      r = { chaseChip: "", doneInChase: false, doneAtBored: null, escAt: null, early: [], late: [], hugs: 0 };
    let was = [g.x, g.y];
    for (let i = 0; i < 60 * 40; i++) {
      if (p.oct.mode === "chase" && Math.hypot(g.x - n.sq.x, g.y - n.sq.y) < 150) {
        const far = corners.slice().sort((a, b) => Math.hypot(b[0] - g.x, b[1] - g.y) - Math.hypot(a[0] - g.x, a[1] - g.y))[0];
        ((n.sq.x = far[0]), (n.sq.y = far[1]));
      }
      // (a line on screen: NEXT, as a kid taps)
      n.cur && n.cur.k === "bub" && ((n.bt = 1), window.__ss.opTap());
      window.__ss.tick(1 / 60);
      const o = p.oct,
        step = Math.hypot(g.x - was[0], g.y - was[1]);
      was = [g.x, g.y];
      if (o.mode === "chase") {
        r.chaseChip = n.ch1Chip || "";
        r.doneInChase = r.doneInChase || !!p.done.octopus;
        o.wait <= 0 && step > 0 && (o.t < 20 - tire - 1 ? r.early : o.t > 20 - tire / 2 ? r.late : []).push(step);
      }
      if (o.mode === "bored" || o.mode === "back") {
        r.doneAtBored = !!p.done.octopus;
        r.escAt = o.escAt;
        r.mode = o.mode;
        break;
      }
    }
    r.hugs = p.oct.hugs;
    r.last = { mode: p.oct.mode, t: p.oct.t, scene: p.scene, cur: n.cur && n.cur.k, ctrl: !!n.ctrl };
    // draw a frame and collect the words drawn
    const fill = CanvasRenderingContext2D.prototype.fillText,
      got = [];
    CanvasRenderingContext2D.prototype.fillText = function (t, ...a) {
      got.push(String(t));
      return fill.call(this, t, ...a);
    };
    window.__ss.tick(0.3);
    window.__ss.drawFrame();
    CanvasRenderingContext2D.prototype.fillText = fill;
    r.words = got;
    return r;
  }, oct.OCT.tire);
  const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  g.check("21c: during the chase the chip reads \"Squatch: get away until he gives up!\"", out.chaseChip === L("chip-octopus-escape") && L("chip-octopus-escape") === "Squatch: get away until he gives up!", out.chaseChip);
  g.check("21b: noticing Squatch and chasing him does not count the octopus as found", out.doneInChase === false, out);
  g.check("21b: when he gives up he counts as found, and \"Escaped!\" pops (its moment is set)", out.mode === "bored" && out.doneAtBored === true && out.escAt != null, out);
  g.check("21b: \"Escaped!\" is drawn on screen after he gives up", out.words.includes(L("octopus-escaped")) && L("octopus-escaped") === "Escaped!", out.words.filter((w) => w.length > 2).slice(0, 20));
  g.check("21a: in his last seconds he tires and slows (steps under 70% of his chase steps)", out.late.length > 10 && avg(out.late) < avg(out.early) * 0.7, [avg(out.early), avg(out.late), out.late.length]);
  g.check("21a: tired is 0 early in a chase and 1 at its end", typeof oct.octTired === "function" && oct.octTired({ mode: "chase", t: 2 }) === 0 && oct.octTired({ mode: "chase", t: 20 }) === 1);
  g.check("no page errors (21)", errors.length === 0, errors);
  await page.close();
}

// ---------- 19: the card's hint tiles ----------
{
  const { page, errors } = await open("party:P7");
  const st = () => page.evaluate(() => ({ now: window.SSQ.beat("ch1-party").now(), room: window.__ss.op.room, act: window.__ss.op.act ? window.__ss.op.act.verb + " · " + window.__ss.op.act.cap : "", cur: window.__ss.op.cur ? window.__ss.op.cur.k : "" }));
  const until = async (f, ms, onWait) => {
    const t0 = Date.now();
    for (;;) {
      const s = await st();
      if (f(s)) return s;
      if (Date.now() - t0 > ms) return null;
      onWait && (await onWait(s));
      await sleep(100);
    }
  };
  // he found only the dance; run home, hide under the bed, tap through the guard and Mops: the card
  await page.evaluate(() => (window.__ss.op.ch1PartyNow.done = { dance: true }));
  await page.evaluate((p) => window.__ss.tapAt(p[0], p[1]), [hall.SPOTS.doorway.x, 605]);
  await until((q) => q.room === "closet" && q.act === "HIDE · bed", 12000);
  await page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
  const s = await until((q) => q.now && !!q.now.card, 40000, async (q) => q.cur === "bub" && (await page.evaluate(() => window.__ss.opTap())));
  g.check("the card is open", !!s);
  await sleep(300);
  const T = await page.evaluate(() => window.SSQ.beat("ch1-party").cardTargets());
  const tile = (id) => T.tiles.find((t) => t.id === id);
  // a tile's inside (inset 12 px), as screen pixels: how many are light, how many dark, and a fingerprint
  const look = (id) =>
    page.evaluate((t) => {
      const cv = document.querySelector('canvas[aria-label="party card"]'),
        k = cv.width / cv.getBoundingClientRect().width,
        x0 = Math.round((t.x - t.s / 2 + 12) * k),
        y0 = Math.round((t.y - t.s / 2 + 12) * k),
        w = Math.round((t.s - 24) * k),
        d = cv.getContext("2d").getImageData(x0, y0, w, w).data,
        edge = cv.getContext("2d").getImageData(Math.round((t.x - t.s / 2 - 5) * k), Math.round(t.y * k), 1, 1).data;
      let light = 0,
        dark = 0,
        sum = 0;
      for (let i = 0; i < d.length; i += 4) {
        const v = (d[i] + d[i + 1] + d[i + 2]) / 3;
        v > 170 && light++;
        v < 50 && dark++;
        sum = (sum * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13) % 1000000007;
      }
      return { light: light / (d.length / 4), dark: dark / (d.length / 4), sum, edge: (edge[0] + edge[1] + edge[2]) / 3 };
    }, tile(id));
  const tap = async (id) => (await page.touchscreen.tap(tile(id).x, tile(id).y), await sleep(250));
  const hint = () => page.evaluate(() => (window.__ss.op.ch1PartyNow.card.hint || {}).id || "");
  g.check("19: every tile is a 44 px target or more", T.tiles.every((t) => t.s >= 44), T.tiles.map((t) => t.s));
  const q0 = await look("photo"),
    d0 = await look("dance");
  g.check("19: a \"?\" tile glows soft white just outside its edge (the card's background is dark)", q0.edge > 70, q0);
  await tap("photo");
  const q1 = await look("photo");
  g.check("19: tapping a \"?\" tile flips it to a dark outline on a pale tile (a picture hint)", (await hint()) === "photo" && q1.light > 0.3 && q1.dark > 0.04 && q0.light < 0.1, [q0, q1]);
  await tap("dance");
  const d1 = await look("dance");
  g.check("19: tapping a found tile changes nothing", d1.sum === d0.sum && (await hint()) === "photo", [d0, d1]);
  await tap("photo");
  const q2 = await look("photo");
  g.check("19: a second tap turns it back", (await hint()) === "" && q2.light < 0.1, q2);
  await tap("octopus");
  await page.evaluate(() => (window.__ss.op.ch1PartyNow.card.hint.at -= 10));
  await sleep(250);
  const o2 = await look("octopus");
  g.check("19: after a few seconds the hint turns back by itself", o2.light < 0.1, o2);
  g.check("no page errors (19)", errors.length === 0, errors);
  await page.close();
}

await g.finish("party-r9-octopus-card");
