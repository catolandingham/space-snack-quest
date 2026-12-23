/**
 * The secret handshake at the goodbyes (src/modules/handshake-goodbye.js; Brian 2026-12-11): during Day 1's goodbye a double tap
 * on Mops, with real touch input as a phone sends it, opens Grok's handshake game (side-games/handshake.html?embed=1&move=N) full
 * screen on the morning's pick; the goodbye line does not move on; when the page says it is done the page closes, the goodbye line
 * comes back and the goodbye goes on, and the move is found on the device. Also: a single tap moves the line on (a moment later);
 * a goodbye with no double tap misses that morning's handshake; the pick is from the not-yet-found set.
 *   node tests/handshake-goodbye.mjs   (HS_SHOTS=<folder> saves four phone pictures of the run)
 */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, toMorningSong, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 8971, name: "handshake-goodbye" });
const { goodbyeBubbles } = await import(pathToFileURL(join(root, "src", "modules", "goodbyes.js")).href);
const { pickHandshake } = await import(pathToFileURL(join(root, "src", "modules", "handshake-goodbye.js")).href);
const BYE1 = goodbyeBubbles("day1").map(([, t]) => t);
const SHOTS = process.env.HS_SHOTS || "";
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const shot = async (page, name) => SHOTS && page.screenshot({ path: join(SHOTS, name) });

// taps lines away with the game's own NEXT until `stop` is up
const nextUntil = (page, stop) =>
  page.evaluate((stop) => {
    const ss = window.__ss, n = ss.op;
    const sing = (ss.spotsNow() || []).find((s) => s.id === "sing");
    sing && sing.f();
    for (let i = 0; i < 4000; i++) {
      if (n.cur && n.cur.b && n.cur.b.text === stop) return true;
      if (n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
      ss.tick(0.05), ss.drawFrame();
    }
    return false;
  }, stop);
// where Mops's middle is on the screen (the canvas is 960 x 640 game positions)
const mopsOnScreen = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op;
    const c = [...document.querySelectorAll("canvas")].sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0];
    const r = c.getBoundingClientRect();
    const k = n.room === "closet" ? 3 : 1.3;
    return { x: r.left + (n.mo.x * r.width) / 960, y: r.top + ((n.mo.y - 30 * k) * r.height) / 640 };
  });
const realDoubleTap = async (page) => {
  const p = await mopsOnScreen(page);
  await page.touchscreen.tap(p.x, p.y);
  await sleep(150);
  await page.touchscreen.tap(p.x, p.y);
  return p;
};

// ---- Day 1, real touch: double tap opens Grok's game; finish the move; the goodbye goes on ----
{
  const { page, errors } = await g.open("?ch=1", PHONE, (p) => p.evaluateOnNewDocument(() => localStorage.setItem("ssq-handshakes-found", "1,2,3,5,6,7,8,9,10,11,12")));
  await page.setViewport({ ...PHONE, deviceScaleFactor: 2 });
  await page.evaluate(() => window.__ss.lockedReady);
  await toMorningSong(page);
  g.check("Day 1: the goodbye comes (\"Stay hidden...\" is up)", await nextUntil(page, BYE1[0]));
  await sleep(500);
  await shot(page, "1-goodbye-line-up.png");
  const pick = await page.evaluate(() => window.__ss.op.ch1Shake);
  g.check("Day 1: the morning's handshake is picked from the not-yet-found set (only move 4 is left)", pick && pick.day1 && pick.day1.n === 4, pick);
  await realDoubleTap(page);
  await sleep(300);
  const opened = await page.evaluate(() => {
    const f = document.getElementById("ssq-handshake");
    const n = window.__ss.op;
    return { src: f ? f.getAttribute("src") : "", line: n.cur && n.cur.b ? n.cur.b.text : n.cur ? n.cur.k : "", q: (n.q || []).map((s) => (s.b ? s.b.text : s.k)) };
  });
  g.check("Day 1, real touch: a double tap on Mops opens Grok's game on the picked move", opened.src === "side-games/handshake.html?embed=1&move=4", opened);
  g.check("Day 1, real touch: the goodbye line did not move on (Mops's half waits behind the game)", opened.line !== BYE1[1] && opened.q.includes(BYE1[0]) && opened.q.indexOf(BYE1[0]) < opened.q.indexOf(BYE1[1]), opened);
  const frame = await (await page.$("#ssq-handshake")).contentFrame();
  await frame.waitForFunction(() => window.HS && window.HS.state && window.HS.state.phase !== "idle", { timeout: 20000 });
  const inPage = await frame.evaluate(() => ({ menu: getComputedStyle(document.getElementById("menu")).display, move: window.HS.state.move }));
  g.check("Grok's page plays move 4 with its menu hidden", inPage.menu === "none" && inPage.move === 4, inPage);
  // Mops shows the move with its words
  await frame.waitForFunction(() => window.HS.state.phase === "mops", { timeout: 10000 });
  await sleep(700);
  await shot(page, "2-grok-page-mops-shows-the-move.png");
  // the player's turn: copy the move on Squatch (Grok's input; the test stands in for the finger), then pick the right line
  await frame.waitForFunction(() => window.HS.state.phase === "input" || window.HS.state.phase === "ready", { timeout: 15000 });
  await frame.evaluate(() => {
    window.copyTurn = async () => true;
    window.pickOnce = async () => true;
  });
  await frame.waitForFunction(() => window.HS.state.phase === "line", { timeout: 20000 });
  await sleep(600);
  await shot(page, "3-grok-page-they-say-the-line.png");
  const x = await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((el) => el.getAttribute("aria-label") === "close");
    if (!b) return null;
    const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
    return { w: r.width, h: r.height, top: r.top, bottom: r.bottom, left: r.left, right: r.right, bg: cs.backgroundColor, color: cs.color, H: innerHeight, W: innerWidth };
  });
  // Grok's line buttons sit below the middle of the screen (#pick, top: 50% + 10 px); its heart pops over the two of them
  const yellow = (c) => { const m = (c || "").match(/\d+/g) || []; return +m[0] > 200 && +m[1] > 180 && +m[2] < 120; };
  g.check("the ✕ is at least 44 px, in the top corner above Grok's line buttons and heart, and not yellow", x && x.w >= 44 && x.h >= 44 && x.bottom < x.H * 0.25 && x.left > x.W * 0.75 && !yellow(x.bg) && !yellow(x.color), x);
  await page.waitForFunction(() => !document.getElementById("ssq-handshake"), { timeout: 20000 });
  await sleep(200);
  await page.evaluate(() => (window.__ss.tick(0.05), window.__ss.drawFrame()));
  const back = await page.evaluate(() => ({ line: window.__ss.op.cur && window.__ss.op.cur.b ? window.__ss.op.cur.b.text : "", shake: window.__ss.op.ch1Shake, found: localStorage.getItem("ssq-handshakes-found") }));
  await shot(page, "4-back-in-the-game-goodbye-goes-on.png");
  g.check("when the page is done it closes and Mops's half of the goodbye is back", back.line === BYE1[0], back);
  g.check("the move is found on the device (the page gave its heart) and played this morning", back.found.split(",").includes("4") && back.shake.day1.st === "played", back);
  const rest = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, said = [];
    for (let i = 0; i < 300; i++) {
      const t = n.cur && n.cur.b ? n.cur.b.text : "";
      t && said[said.length - 1] !== t && said.push(t);
      if (n.cur) ((n.bt = 1), ss.opTap());
      ss.tick(0.05), ss.drawFrame();
    }
    return { said, step: n.ch1Morning && n.ch1Morning.step };
  });
  g.check("the goodbye carries on as before: Mops's half, Squatch's answer, then Mops leaves", rest.said[0] === BYE1[0] && rest.said[1] === BYE1[1] && rest.step !== "goodbye", rest);
  g.check("Day 1 real touch: no page errors", errors.length === 0, errors);
  await page.close();
}

// ---- a single real tap moves the line on (after the double-tap window); no double tap = missed ----
{
  const { page, errors } = await g.open("?ch=1", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await toMorningSong(page);
  await nextUntil(page, BYE1[0]);
  const p = await mopsOnScreen(page);
  await page.touchscreen.tap(p.x, p.y);
  await sleep(900);
  const r = await page.evaluate(() => ({ frame: !!document.getElementById("ssq-handshake"), line: window.__ss.op.cur && window.__ss.op.cur.b ? window.__ss.op.cur.b.text : "" }));
  g.check("a single real tap on Mops opens nothing and moves the line on (a moment later)", !r.frame && r.line === BYE1[1], r);
  const miss = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op;
    for (let i = 0; i < 300; i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.05), ss.drawFrame());
    return n.ch1Shake;
  });
  g.check("a goodbye with no double tap: that morning's handshake is missed", miss && miss.day1 && miss.day1.st === "missed", miss);
  g.check("single tap: no page errors", errors.length === 0, errors);
  await page.close();
}

// ---- pickup day, real touch: double tap during "Out of sight...", the page opens and finishes, the goodbye and "Not a sound." follow ----
{
  const BYEP = goodbyeBubbles("pickup").map(([, t]) => t);
  // (move 12, the karate, has its own long dance; the pick here is any of 1 to 11)
  const { page, errors } = await g.open("?beat=pickup", PHONE, (p) => p.evaluateOnNewDocument(() => localStorage.setItem("ssq-handshakes-found", "12")));
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate((stop) => {
    const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-pickup");
    for (let i = 0; i < 40; i++) ss.tick(0.1);
    (n.q = []), (n.cur = null);
    B.jump("getin");
    for (let i = 0; i < 10; i++) ss.tick(0.05), ss.drawFrame();
    const sp = (ss.spotsNow() || []).find((s) => s.id === "pk-get-in");
    sp && sp.f();
    for (let i = 0; i < 4000; i++) {
      if (n.cur && n.cur.b && n.cur.b.text === stop) return { spot: !!sp, reached: true };
      if (n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
      ss.tick(0.05), ss.drawFrame();
    }
    return { spot: !!sp, reached: false };
  }, BYEP[0]);
  g.check("pickup day: the goodbye comes (\"Out of sight...\" is up)", r.spot && r.reached, r);
  await sleep(500);
  await realDoubleTap(page);
  await sleep(300);
  const src = await page.evaluate(() => (document.getElementById("ssq-handshake") || { getAttribute: () => "" }).getAttribute("src"));
  g.check("pickup day, real touch: a double tap on Mops opens Grok's game", /^side-games\/handshake\.html\?embed=1&move=\d+$/.test(src || ""), src);
  const frame = await (await page.$("#ssq-handshake")).contentFrame();
  await frame.waitForFunction(() => window.HS && window.HS.state && window.HS.state.phase !== "idle", { timeout: 20000 });
  await frame.evaluate(() => {
    window.copyTurn = async () => true;
    window.pickOnce = async () => true;
  });
  await page.waitForFunction(() => !document.getElementById("ssq-handshake"), { timeout: 40000 });
  await sleep(200);
  const after = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, said = [];
    for (let i = 0; i < 5 && !(n.cur && n.cur.b); i++) ss.tick(0.05), ss.drawFrame();
    for (let i = 0; i < 80; i++) {
      const t = n.cur && n.cur.b ? n.cur.b.text : "";
      t && said[said.length - 1] !== t && said.push(t);
      if (n.cur) ((n.bt = 1), ss.opTap());
      ss.tick(0.05), ss.drawFrame();
    }
    return { said, shake: n.ch1Shake };
  });
  g.check("pickup day: after the page, the goodbye goes on (Mops's half, Squatch's answer, then \"Not a sound.\") and the handshake counts", after.said[0] === BYEP[0] && after.said[1] === BYEP[1] && after.said[2] === "Not a sound." && after.shake.pickup.st === "played", after);
  g.check("pickup day: no page errors", errors.length === 0, errors);
  await page.close();
}

// ---- closed with the ✕: fast taps in the middle of the picture for 10 s leave it closed; the next goodbye opens it again ----
// (2026-12-23: a child tapping fast to hurry the goodbye opened the page by accident, and again after every ✕. HS_STRIP=<folder>
// saves a phone picture every second of the 10.)
{
  const STRIP = process.env.HS_STRIP || "";
  const line = (page) => page.evaluate(() => (window.__ss.op.cur && window.__ss.op.cur.b ? window.__ss.op.cur.b.text : ""));
  const up = (page) => page.evaluate(() => !!document.getElementById("ssq-handshake"));
  // from wherever the game is to pickup day's goodbye line, GET IN pressed
  const toPickupBye = (page, stop) =>
    page.evaluate((stop) => {
      const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-pickup");
      (n.q = []), (n.cur = null);
      B.jump("getin");
      // (a second with no goodbye line up: the goodbye before this one is over)
      for (let i = 0; i < 20; i++) ss.tick(0.05), ss.drawFrame();
      const sp = (ss.spotsNow() || []).find((s) => s.id === "pk-get-in");
      sp && sp.f();
      for (let i = 0; i < 4000; i++) {
        if (n.cur && n.cur.b && n.cur.b.text === stop) return true;
        if (n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
        ss.tick(0.05), ss.drawFrame();
      }
      return false;
    }, stop);
  // a finger tapping one place fast for `ms`, or until `stop` says so; the lines seen, and how often the page came up
  const fastTaps = async (page, p, ms, stop) => {
    const seen = [], t0 = Date.now();
    let opens = 0, was = false, taps = 0, shots = 0;
    while (Date.now() - t0 < ms) {
      const now = await up(page), t = await line(page);
      now && !was && opens++;
      was = now;
      t && seen[seen.length - 1] !== t && seen.push(t);
      if (stop && now) break;
      if (STRIP && !stop && Date.now() - t0 >= shots * 1000) await page.screenshot({ path: join(STRIP, `strip-${p.name}-${shots++}.png`) });
      await page.touchscreen.tap(p.x, p.y);
      taps++;
      await sleep(130);
    }
    return { seen, opens, taps };
  };
  // the ✕, touched as a finger does, once it shows
  const touchX = async (page) => {
    await page.waitForFunction(() => document.querySelector('button[aria-label="close"]'), { timeout: 8000 });
    const x = await page.evaluate(() => { const r = document.querySelector('button[aria-label="close"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.touchscreen.tap(x.x, x.y);
    await page.waitForFunction(() => !document.getElementById("ssq-handshake"), { timeout: 3000 });
  };
  const BYEP = goodbyeBubbles("pickup").map(([, t]) => t);
  const middle = (page) => page.evaluate(() => { const r = [...document.querySelectorAll("canvas")].sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });

  // Pickup day, the middle of the picture (Mops stands there); then a goodbye again.
  {
    const { page, errors } = await g.open("?beat=pickup", PHONE);
    await page.evaluate(() => window.__ss.lockedReady);
    g.check("closed with the ✕, pickup day: the goodbye comes", await toPickupBye(page, BYEP[0]));
    const mid = { ...(await middle(page)), name: "pickup" };
    await fastTaps(page, mid, 4000, true);
    g.check("closed with the ✕, pickup day: fast taps in the middle open the page the first time, as before", await up(page));
    await touchX(page);
    const r = await fastTaps(page, mid, 10000);
    g.check("closed with the ✕, pickup day: 10 s of fast taps in the middle do not open it again", r.opens === 0 && r.taps > 30, r);
    g.check("closed with the ✕, pickup day: the lines go on as normal (Mops's half, Squatch's answer, \"Not a sound.\")", r.seen[0] === BYEP[0] && r.seen[1] === BYEP[1] && r.seen[2] === "Not a sound.", r);
    await page.close();
    g.check("closed with the ✕, pickup day: no page errors", errors.length === 0, errors);
  }

  // Day 1, the finger where Mops stands, through the lines and into his walk out; then the next goodbye of the same playthrough.
  {
    const { page, errors } = await g.open("?ch=1", PHONE);
    await page.evaluate(() => window.__ss.lockedReady);
    await toMorningSong(page);
    g.check("closed with the ✕, Day 1: the goodbye comes", await nextUntil(page, BYE1[0]));
    const at = { ...(await mopsOnScreen(page)), name: "day1" };
    await fastTaps(page, at, 4000, true);
    g.check("closed with the ✕, Day 1: fast taps on Mops open the page the first time, as before", await up(page));
    await touchX(page);
    const r = await fastTaps(page, at, 10000);
    g.check("closed with the ✕, Day 1: 10 s of fast taps where Mops stood do not open it again", r.opens === 0 && r.taps > 30, r);
    g.check("closed with the ✕, Day 1: the lines go on as normal (Mops's half, then Squatch's answer)", r.seen[0] === BYE1[0] && r.seen[1] === BYE1[1], r);
    await page.evaluate(() => (Object.assign(window.__ss.op, { ch1Morning: null, ch1Day2: true }) && 0));
    g.check("closed with the ✕: the next goodbye comes (pickup day, the same playthrough)", await toPickupBye(page, BYEP[0]));
    await sleep(500);
    await realDoubleTap(page);
    await sleep(300);
    g.check("closed with the ✕: at the next goodbye two quick taps on Mops open the page again", await up(page));
    await page.close();
    g.check("closed with the ✕, Day 1 and the next goodbye: no page errors", errors.length === 0, errors);
  }

  // ↺ after the ✕: Mops says goodbye again, so two quick taps open it again (Day 1, where ↺ goes back a few lines).
  {
    const { page, errors } = await g.open("?ch=1", PHONE);
    await page.evaluate(() => window.__ss.lockedReady);
    await toMorningSong(page);
    await nextUntil(page, BYE1[0]);
    await sleep(300);
    await realDoubleTap(page);
    await touchX(page);
    await sleep(300);
    await page.evaluate(() => window.SSQ.engine().restartPart());
    await sleep(600);
    const back = await line(page);
    await nextUntil(page, BYE1[0]);
    await sleep(300);
    await realDoubleTap(page);
    await sleep(300);
    g.check("closed with the ✕, then ↺: the goodbye is said again and two quick taps open the page", back !== BYE1[0] && (await up(page)), back);
    await page.close();
    g.check("closed with the ✕, then ↺: no page errors", errors.length === 0, errors);
  }

  // Day 1, closed in the walk out: two more quick taps on him before the door leave it closed.
  {
    const { page, errors } = await g.open("?ch=1", PHONE);
    await page.evaluate(() => window.__ss.lockedReady);
    await toMorningSong(page);
    await nextUntil(page, BYE1[0]);
    await page.evaluate(() => {
      const ss = window.__ss, n = ss.op;
      for (let i = 0; i < 400 && !(n.ch1Morning && n.ch1Morning.step === "butt"); i++) {
        for (let k = 0; k < 4; k++) ss.tick(0.05), ss.drawFrame();
        if (n.cur && n.cur.k === "bub") ((n.bt = 1), ss.opTap());
      }
    });
    await realDoubleTap(page);
    await sleep(300);
    g.check("closed in the walk out: two quick taps on him open the page there, as before", await up(page));
    await touchX(page);
    await sleep(150);
    await realDoubleTap(page);
    await sleep(300);
    const w = await page.evaluate(() => ({ step: window.__ss.op.ch1Morning && window.__ss.op.ch1Morning.step, pose: window.__ss.op.moPose }));
    g.check("closed in the walk out: two more quick taps before the door leave it closed", !(await up(page)) && ["butt", "leave"].includes(w.step) && w.pose !== "hidden", w);
    await page.close();
    g.check("closed in the walk out: no page errors", errors.length === 0, errors);
  }
}

g.check("the pick is from the not-yet-found set, never a missed one (all found: any not missed)", [...Array(200)].every(() => pickHandshake([1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12], []) === 7) && [...Array(200)].every(() => pickHandshake([1, 2, 3], [4]) > 4) && [...Array(200)].every(() => pickHandshake([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [5]) !== 5));

await g.finish("handshake-goodbye");
