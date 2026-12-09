/**
 * Round 9, fixes 19 and 21 (Brian 2026-11-28, Snack Quest Chat: "Conga, yes. Octopus, yes. Goal line, yes."):
 * - 21 the octopus: since Dec 7 2026 Spacesuit Parkour replaces his top-down chase (Brian: "Spacesuit Parkour is
 *   finished and approved by me (Brian). You have my yes to implement it into the main game and merge it."), so the
 *   chase's chip and "Escaped!" no longer come up. Kept: TALK · octopus starts him, he does not count as found while
 *   the run is up (only when it ends: tests/parkour-in-story.mjs), and no chase chip shows. The tired curve stays a
 *   unit check of party-octopus.js.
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
  // a few frames: Spacesuit Parkour comes up (party-parkour.js); the party waits under it
  const out = await page.evaluate(() => {
    const n = window.__ss.op,
      p = n.ch1PartyNow;
    for (let i = 0; i < 60; i++) window.__ss.tick(1 / 60);
    return { mode: p.oct.mode, done: !!p.done.octopus, chip: n.ch1Chip || "", run: !!document.getElementById("ssq-parkour") };
  });
  g.check("21: a later TALK · octopus starts Spacesuit Parkour (not the old chase)", out.mode === "parkour" && out.run, out);
  g.check("21b: while the run is up the octopus does not count as found yet", out.done === false, out);
  g.check("21c: the old chase's chip does not show", out.chip !== L("chip-octopus-escape"), out.chip);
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
  g.check("the card's four tiles, in order: dance, snacks, Hit Balloon, parkour", T.tiles.map((t) => t.id).join(",") === "dance,snacks,balloon,parkour", T.tiles.map((t) => t.id));
  const q0 = await look("snacks"),
    d0 = await look("dance");
  g.check("19: a \"?\" tile glows soft white just outside its edge (the card's background is dark)", q0.edge > 70, q0);
  await tap("snacks");
  const q1 = await look("snacks");
  g.check("19: tapping a \"?\" tile flips it to a dark outline on a pale tile (a picture hint)", (await hint()) === "snacks" && q1.light > 0.3 && q1.dark > 0.04 && q0.light < 0.1, [q0, q1]);
  await tap("dance");
  const d1 = await look("dance");
  g.check("19: tapping a found tile changes nothing", d1.sum === d0.sum && (await hint()) === "snacks", [d0, d1]);
  await tap("snacks");
  const q2 = await look("snacks");
  g.check("19: a second tap turns it back", (await hint()) === "" && q2.light < 0.1, q2);
  // every "?" tile has a hint (Brian 2026-12-08: "remember to show hints about what to do"), each a different picture
  const sums = {};
  for (const id of ["snacks", "balloon", "parkour"]) {
    await tap(id);
    const q = await look(id);
    g.check(`19: the ${id} tile's hint shows when tapped`, (await hint()) === id && q.light > 0.3 && q.dark > 0.04, q);
    sums[id] = q.sum;
    await tap(id);
  }
  g.check("19: the three hints are different pictures", new Set(Object.values(sums)).size === 3, sums);
  // each hint draws who starts that game; the parkour tile's hint is the octopus (Brian 2026-12-08: "parkour would just
  // be octopus"): the octopus guest with a small Squatch running off. Drawn here with a recording `art`.
  const who = await (async () => {
    const m = await import(join(root, "src", "modules", "party-card.js"));
    // a canvas that draws nothing (node has none): every method is a no-op, measureText says 0 wide
    const fake = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === "measureText" ? () => ({ width: 0 }) : () => {}), set: (o, k, v) => ((o[k] = v), true) });
    const hadOff = globalThis.OffscreenCanvas;
    globalThis.OffscreenCanvas = class { getContext() { return fake(); } };
    const out = {};
    for (const id of m.CARD_THINGS) {
      const calls = [],
        art = {
          squatch: () => calls.push("squatch"),
          guest: (c, gid) => calls.push(gid),
          isfred: () => calls.push("isfred"),
          suited: () => calls.push("suited"),
          octopusSuited: () => calls.push("octopusSuited"),
        };
      const L = m.cardLayout(375, 812, false),
        got = Object.fromEntries(m.CARD_THINGS.map((k) => [k, false]));
      m.drawCard(fake(), L, { got, all: false, pressed: "", hint: { id, at: 0 } }, art, 0);
      out[id] = calls.join(",");
    }
    globalThis.OffscreenCanvas = hadOff;
    return out;
  })();
  g.check("hints: the dance shows Isfred (TALK · Isfred), Hit Balloon the robot (TALK · robot)", who.dance === "isfred" && who.balloon === "robot", who);
  g.check("hints: the snacks show the bartender (drawn by party-art.js, not through `art`)", who.snacks === "", who);
  g.check("hints: parkour's hint is the octopus with a small Squatch running off", who.parkour === "octopus-guest,squatch", who);
  await tap("parkour");
  await page.evaluate(() => (window.__ss.op.ch1PartyNow.card.hint.at -= 10));
  await sleep(250);
  const o2 = await look("parkour");
  g.check("19: after a few seconds the hint turns back by itself", o2.light < 0.1, o2);
  g.check("no page errors (19)", errors.length === 0, errors);
  await page.close();
}

await g.finish("party-r9-octopus-card");
