/**
 * The secret handshake's double tap also works while Mops walks out (src/modules/handshake-goodbye.js; Brian, 2026-12-12:
 * "Double clicking goat when he is walking out on morning 1 does nothing"). Day 1: from the end of the goodbye lines until he
 * is out of the door (morning.js steps "butt" and "leave"), a double tap on him opens the page; the walk waits while the page is
 * up; when it closes he carries on out; the move is found. A single tap in the walk does nothing. No double tap: missed only
 * once he is gone. The old window during the lines still works.
 *   node tests/handshake-walkout.mjs
 */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, toMorningSong, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 8972, name: "handshake-walkout" });
const { goodbyeBubbles } = await import(pathToFileURL(join(root, "src", "modules", "goodbyes.js")).href);
const BYE1 = goodbyeBubbles("day1").map(([, t]) => t);
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };

// the morning up to Mops's goodbye line, then both lines tapped away: the walk-out begins (step "butt")
const toWalkOut = (page) =>
  page.evaluate(async (bye) => {
    const ss = window.__ss, n = ss.op;
    const sing = (ss.spotsNow() || []).find((s) => s.id === "sing");
    sing && sing.f();
    let seen = false;
    for (let i = 0; i < 4000 && !(n.ch1Morning && n.ch1Morning.step === "butt"); i++) {
      const t = n.cur && n.cur.b ? n.cur.b.text : "";
      t === bye[1] && (seen = true);
      // (the lines are up for a moment, as a player leaves them: the handshake module sees them on its frames)
      if (t === bye[0] || t === bye[1]) for (let k = 0; k < 4; k++) ss.tick(0.05), ss.drawFrame();
      if (n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
      ss.tick(0.05), ss.drawFrame();
    }
    return { seen, step: n.ch1Morning && n.ch1Morning.step };
  }, BYE1);
// advance the game by `sec` seconds of game time; returns where things are
const run = (page, sec) =>
  page.evaluate((sec) => {
    const ss = window.__ss, n = ss.op;
    for (let t = 0; t < sec; t += 0.05) ss.tick(0.05), ss.drawFrame();
    return state();
    function state() {
      return { step: n.ch1Morning && n.ch1Morning.step, x: Math.round(n.mo.x), y: Math.round(n.mo.y), pose: n.moPose, cur: n.cur ? (n.cur.b ? n.cur.b.text : n.cur.k) : null, shake: n.ch1Shake && n.ch1Shake.day1 ? n.ch1Shake.day1.st : null, frame: !!document.getElementById("ssq-handshake") };
    }
  }, sec);
// a tap on Mops where he is NOW, through the game's own tap path (SSQ.thingTap, as 90-input-shell.js calls it)
const tapMops = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op, k = n.room === "closet" ? 3 : 1.3;
    return window.SSQ.thingTap(n.mo.x, n.mo.y - 30 * k);
  });
const tapTwice = async (page) => {
  const a = await tapMops(page);
  await run(page, 0.15);
  const b = await tapMops(page);
  return [a, b];
};
const FOUND4 = (p) => p.evaluateOnNewDocument(() => localStorage.setItem("ssq-handshakes-found", "1,2,3,5,6,7,8,9,10,11,12"));

// ---- (a) + (b): a double tap while he walks out opens the page; the walk waits; it closes; he goes on out; found ----
{
  const { page, errors } = await g.open("?ch=1", PHONE, FOUND4);
  await page.evaluate(() => window.__ss.lockedReady);
  await toMorningSong(page);
  const w = await toWalkOut(page);
  g.check("the walk-out begins after Squatch's answer is tapped away", w.seen && w.step === "butt", w);
  const s0 = await run(page, 1.0);
  g.check("he is still walking out (not gone yet) a second in, no page up", s0.pose !== "hidden" && !s0.frame, s0);
  const [t1, t2] = await tapTwice(page);
  await sleep(300);
  const o = await page.evaluate(() => { const f = document.getElementById("ssq-handshake"); return { src: f ? f.getAttribute("src") : "", shake: window.__ss.op.ch1Shake }; });
  g.check("(a) a double tap on Mops while he walks out opens the page on the morning's move (move 4)", o.src === "side-games/handshake.html?embed=1&move=4", { o, t1, t2 });
  // the walk waits while the page is up
  const p1 = await run(page, 0.1);
  const p2 = await run(page, 3);
  g.check("the walk waits while the page is up (he does not move, the morning stays on its step)", p1.x === p2.x && p1.y === p2.y && p1.step === p2.step && p2.pose !== "hidden", { p1, p2 });
  const fh = await page.$("#ssq-handshake");
  if (!fh) {
    g.check("(b) the page is up to finish", false);
    await page.close();
    await g.finish("handshake-walkout");
    process.exit(1);
  }
  const frame = await fh.contentFrame();
  await frame.waitForFunction(() => window.HS && window.HS.state && window.HS.state.phase !== "idle", { timeout: 20000 });
  await frame.evaluate(() => { window.copyTurn = async () => true; window.pickOnce = async () => true; });
  await page.waitForFunction(() => !document.getElementById("ssq-handshake"), { timeout: 40000 });
  await sleep(200);
  const after = await run(page, 0.1);
  const gone = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, steps = new Set();
    for (let i = 0; i < 1200 && n.moPose !== "hidden"; i++) (steps.add(n.ch1Morning && n.ch1Morning.step), ss.tick(0.05), ss.drawFrame());
    return { pose: n.moPose, steps: [...steps], step: n.ch1Morning && n.ch1Morning.step };
  });
  g.check("(b) after the page closes Mops carries on out of the door and the morning goes on to home alone", gone.pose === "hidden" && gone.step === "home", { after, gone });
  const fin = await page.evaluate(() => ({ shake: window.__ss.op.ch1Shake, found: localStorage.getItem("ssq-handshakes-found") }));
  g.check("(b) the move is saved as found and played", fin.found.split(",").includes("4") && fin.shake.day1.st === "played", fin);
  g.check("(a, b) no page errors", errors.length === 0, errors);
  await page.close();
}

// ---- (c) a single tap during the walk-out changes nothing; (d) no tap: missed only after he is gone ----
{
  const { page, errors } = await g.open("?ch=1", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await toMorningSong(page);
  await toWalkOut(page);
  const before = await run(page, 0.5);
  const tapped = await tapMops(page);
  const after = await run(page, 1.0);
  // the same walk with no tap, for the distance he covers in that 1.0 s
  g.check("(c) a single tap in the walk opens nothing and leaves him walking out", !after.frame && after.pose !== "hidden" && (after.x !== before.x || after.y !== before.y || after.step !== before.step), { tapped, before, after });
  const seq = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, marks = [];
    let secs = 1.5; // (the 0.5 s and 1.0 s run before this, the walk-out's own seconds)
    for (let i = 0; i < 1600 && n.moPose !== "hidden"; i++) {
      secs += 0.05;
      ss.tick(0.05), ss.drawFrame();
      const st = n.ch1Shake && n.ch1Shake.day1 && n.ch1Shake.day1.st;
      st === "missed" && marks.push({ i, step: n.ch1Morning && n.ch1Morning.step, pose: n.moPose });
    }
    const during = n.ch1Shake.day1.st;
    for (let i = 0; i < 40; i++) ss.tick(0.05), ss.drawFrame();
    return { secs: +secs.toFixed(2), hidden: n.moPose === "hidden", earlyMiss: marks, after: n.ch1Shake.day1.st, during };
  });
  console.log("walk-out seconds (butting the bucket, then the walk to the door, from the end of the lines):", seq.secs);
  g.check("(d) with no double tap the move is not missed while he is still in the room, and is missed once he is gone", seq.hidden && seq.earlyMiss.length === 0 && seq.during === "open" && seq.after === "missed", seq);
  g.check("(c, d) no page errors", errors.length === 0, errors);
  await page.close();
}

// ---- (e) the old window: a double tap during the goodbye lines still opens the page and the line comes back ----
{
  const { page, errors } = await g.open("?ch=1", PHONE, FOUND4);
  await page.evaluate(() => window.__ss.lockedReady);
  await toMorningSong(page);
  await page.evaluate((stop) => {
    const ss = window.__ss, n = ss.op;
    const sing = (ss.spotsNow() || []).find((s) => s.id === "sing");
    sing && sing.f();
    for (let i = 0; i < 4000 && !(n.cur && n.cur.b && n.cur.b.text === stop); i++) {
      if (n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
      ss.tick(0.05), ss.drawFrame();
    }
  }, BYE1[0]);
  await tapTwice(page);
  await sleep(300);
  const o = await page.evaluate(() => { const f = document.getElementById("ssq-handshake"); return { src: f ? f.getAttribute("src") : "" }; });
  g.check("(e) a double tap during the goodbye lines still opens the page on move 4", o.src === "side-games/handshake.html?embed=1&move=4", o);
  await page.close();
  g.check("(e) no page errors", errors.length === 0, errors);
}

await g.finish("handshake-walkout");
