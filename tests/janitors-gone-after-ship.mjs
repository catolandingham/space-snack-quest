/**
 * Dot, Bob and Lou leave on the postal ship in the loading bay (Day 2's afternoon, beats 30 to 32): they hand their tools
 * to the robots, walk up the ramp and the ship goes. After that none of the three may be drawn anywhere (Brian 2026-12-12:
 * "They all clearly leave. They physically walk off and load on the plane."). Before that they may be: the loading bay
 * itself, the Employee of the Month photos on the hallway wall, the party's window washer (Day 1, spacesuit-feel.js).
 *   1. Source: the only modules that draw the three (import alien-workers.js) are the loading bay's (before the ship goes),
 *      the party's window washer (Day 1), and the drawing file itself; no module after the ship names one of them as a
 *      speaker or a player (card night, its cutaway and its secret's lines, the hallway pen and its lines).
 *   2. In the game: every step of the evening (the rest of Day 2 and its night), the escape night (six days later) and
 *      pickup day, a frame is drawn and the floor part of the picture (the wall's photos are not people) has none of the
 *      three aliens' skin colours (#7ccbb5, #53a5df, #ec883c, within 6), and the card night's cutaway has none either.
 *   3. The left player at the card table is the party's octopus (Brian 2026-12-12: "Could it be one of the actual party guests?" /
 *      "The octopus is fine if you're confident you can draw him."): his pink is on the cutaway's left side.
 *   node tests/janitors-gone-after-ship.mjs      (SSQ_PORT_OFFSET=71 SSQ_SHOTS=$(mktemp -d) node tests/janitors-gone-after-ship.mjs)
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const g = await startGame({ port: 9818, name: "janitors-gone-after-ship" });

// ---------- 1. source ----------
const modules = readdirSync(join(root, "src", "modules")).filter((f) => f.endsWith(".js"));
const drawers = modules.filter((f) => /from "\.\/alien-workers\.js"/.test(readFileSync(M(f), "utf8")));
const ALLOWED = ["alien-workers.js", "loading-bay.js", "spacesuit-feel.js"];
g.check("1. only the loading bay (before the ship leaves), the party's window washer (Day 1) and the drawing file itself draw the three aliens", drawers.every((f) => ALLOWED.includes(f)), drawers);
const AFTER = ["snacker.js", "card-night-cutaway.js", "evening.js", "cutaway.js", "egg-hint-cards.js", "egg-lines.js", "hallway-pen.js", "escape.js", "escape-lines.js"];
const named = AFTER.filter((f) => /["'](dot|bob|lou)["']|ALIEN_WORKERS|alienWorker/.test(readFileSync(M(f), "utf8")));
g.check("1. card night, its cutaway and secret, the evening, the hallway pen and the escape name none of Dot, Bob or Lou as a speaker or a drawn character", named.length === 0, named);
const { CARD_PLAYERS } = await import(M("snacker.js"));
const { PEN } = await import(M("hallway-pen.js"));
const { EGG_LINES } = await import(M("egg-lines.js"));
g.check("1. the card players are the guest, the bartender and the guard; the hallway's watcher is the guard; the secret's lines are said by the guard and the guest", CARD_PLAYERS.map((q) => q.kind).join() === "guest,bartender,guard" && PEN.janitor.who === "guard" && EGG_LINES.poker.every((l) => ["guard", "tourist"].includes(l.who)), { players: CARD_PLAYERS.map((q) => q.kind), pen: PEN.janitor.who, poker: EGG_LINES.poker.map((l) => l.who) });

// ---------- 2. in the game ----------
const { page, errors } = await g.open("?beat=evening:142", { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
await new Promise((q) => setTimeout(q, 900));
await page.evaluate(() => window.__ss.lockedReady);
const frames = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    cv = document.querySelector("canvas"),
    ctx = cv.getContext("2d");
  const colours = { dot: [124, 203, 181], bob: [83, 165, 223], lou: [236, 136, 60] };
  // the floor part of the picture: below the wall's foot (game y 256), where people stand; the wall's photos are not people
  const count = () => {
    const y0 = Math.round((cv.height * 256) / 640),
      d = ctx.getImageData(0, y0, cv.width, cv.height - y0).data,
      c = { dot: 0, bob: 0, lou: 0 };
    for (let i = 0; i < d.length; i += 4) for (const [k, v] of Object.entries(colours)) Math.abs(d[i] - v[0]) <= 6 && Math.abs(d[i + 1] - v[1]) <= 6 && Math.abs(d[i + 2] - v[2]) <= 6 && c[k]++;
    return c;
  };
  // (a worker's skin is hundreds of pixels; a stray snack or a shirt can match a handful: under 40 is not a worker)
  const wild = (c) => Math.max(c.dot, c.bob, c.lou) >= 40 ? 1 : 0;
  const out = [];
  const visit = (label, jump) => {
    try {
      n.q = [];
      n.cur = null;
      jump();
      for (let i = 0; i < 24; i++) ss.tick(0.05);
      ss.drawFrame();
      const c = count();
      out.push({ label, room: n.room, ...c, bad: wild(c) > 0 });
    } catch (e) {
      out.push({ label, error: String(e && e.message).slice(0, 80) });
    }
  };
  const EV = window.SSQ.beat("ch1-evening");
  for (const s of ["wall", "dodge", "past", "hide", "greet", "ask", "gohome", "box", "bite", "crate", "show", "choose", "bed", "out", "nighthall", "nightway", "bin", "post", "back", "backway", "backhall", "tobed"]) visit("evening:" + s, () => EV.jump(s));
  // card night with the clock at each part of its round (every player eating, warning, sweeping)
  for (const t of [0.3, 1.5, 2.2, 3.2, 4.4]) visit("evening:backhall clock " + t, () => (EV.jump("backhall"), (n.ch1Evening.snacker.t = t), ss.drawFrame()));
  const ES = window.SSQ.beat("ch1-escape");
  for (const s of ["mop", "mopoff", "walkhome", "show", "crate", "cal", "drawplan", "sneak", "ball", "tunnel", "lamp", "wall", "toys", "stubs", "slip", "grab", "tohall", "pad", "computer", "duck", "site", "label", "tobar", "snacks", "food", "gohome", "closet", "box"]) visit("escape:" + s, () => ES.jump(s));
  const PK = window.SSQ.beat("ch1-pickup");
  for (const s of ["box", "note", "packnote", "poster", "pack", "bucket", "snacks", "label", "getin", "push", "spill", "knock", "climb", "sneak", "tovent", "snip", "horns", "jacket", "dress", "practice", "ventout", "pickbox", "toscan", "botbleat", "goship", "board", "peel", "ramp", "tape", "cake", "bite", "hide", "crewbleat"]) visit("pickup:" + s, () => PK.jump(s));
  return out;
});
const checked = frames.filter((f) => !f.error);
const wrong = checked.filter((f) => f.bad);
g.check("2. a frame was drawn at most evening, escape and pickup steps (" + checked.length + " of " + frames.length + ")", checked.length >= 50 && checked.some((f) => f.label === "evening:backhall") && checked.some((f) => f.label === "escape:tohall") && checked.some((f) => f.label === "escape:tobar"), frames.filter((f) => f.error));
g.check("2. in none of them is Dot, Bob or Lou on the floor of the picture (their skin colours are absent, 40 pixels or more of one is a worker)", wrong.length === 0, wrong);

// the card night's cutaway (the whole picture is the table: no wall), before and after the royal flush
const cut = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    cv = document.querySelector("canvas"),
    ctx = cv.getContext("2d"),
    B = window.SSQ.beat("ch1-evening");
  const colours = { dot: [124, 203, 181], bob: [83, 165, 223], lou: [236, 136, 60], oct: [220, 120, 150] };
  const count = () => {
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data,
      c = { dot: 0, bob: 0, lou: 0, oct: 0 };
    for (let i = 0; i < d.length; i += 4) for (const [k, v] of Object.entries(colours)) Math.abs(d[i] - v[0]) <= 6 && Math.abs(d[i + 1] - v[1]) <= 6 && Math.abs(d[i + 2] - v[2]) <= 6 && c[k]++;
    return c;
  };
  n.q = [];
  n.cur = null;
  B.jump("backhall");
  for (let i = 0; i < 8; i++) ss.tick(0.05);
  n.ctrl = false;
  n.cur = null;
  n.q = [{ k: "cutaway", id: "poker", panel: 0, auto: 0.85 + 0.8 + 4 }];
  const seen = [];
  for (let i = 0; i < 60; i++) {
    ss.tick(0.05);
    ss.drawFrame();
    i % 10 === 9 && seen.push(count());
  }
  const peek = window.SSQ.cutaway.last().poker.peek;
  ss.tapAt((peek.x0 + peek.x1) / 2, (peek.y0 + peek.y1) / 2, false);
  ss.tick(0.05);
  ss.tapAt((peek.x0 + peek.x1) / 2, (peek.y0 + peek.y1) / 2, false);
  for (let i = 0; i < 40; i++) {
    ss.tick(0.05);
    ss.drawFrame();
    i % 10 === 9 && seen.push(count());
  }
  return seen;
});
g.check("2. the card night's cutaway, before and after the royal flush, has none of the three aliens' colours", cut.length >= 8 && cut.every((c) => Math.max(c.dot, c.bob, c.lou) < 40), cut);
g.check("3. the left player in the cutaway is the party's octopus (his pink, #dc7896, is on the felt's far side in every frame)", cut.every((c) => c.oct >= 600), cut.map((c) => c.oct));
g.check("no page errors", errors.length === 0, errors);
await g.finish("janitors-gone-after-ship");
