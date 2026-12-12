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

g.check("the pick is from the not-yet-found set, never a missed one (all found: any not missed)", [...Array(200)].every(() => pickHandshake([1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12], []) === 7) && [...Array(200)].every(() => pickHandshake([1, 2, 3], [4]) > 4) && [...Array(200)].every(() => pickHandshake([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [5]) !== 5));

await g.finish("handshake-goodbye");
