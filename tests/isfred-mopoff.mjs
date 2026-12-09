/**
 * Isfred comes by after the Mop-Off (Brian, 2026-11-28: "maybe actually Isfred should come by at that moment, see them,
 * and say, wow, you're really not doing a thorough job. I'm going to post an issue to headquarters"; 2026-12-08: "Do
 * it!"). src/modules/isfred-mopoff.js, hooked into escape.js buzzer(), drawBay and speakerAt.
 *   After GO ON, the robots' two buzzer lines; then Isfred walks in through the bay's left door, stands at the robots'
 *   end of the floor facing their side, says Brian's two lines word for word (each waits for NEXT; the robots' smeared
 *   sticky spots glow soft white during the first, the thing it names), walks back out, and only then do the robots
 *   tell Mops the news. His bubble sits over him. The visit takes about 5 to 8 seconds. Nothing yellow is drawn round
 *   him. ↺ during the visit goes back to the Mop-Off with no Isfred left in the bay.
 * Stills at 390x844, scale 2, go to SSQ_SHOTS when it is set.
 *   node tests/isfred-mopoff.mjs
 */
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { startGame, root } from "./game-page.mjs";

const { ESCAPE_LINES } = await import(join(root, "src", "modules", "escape-lines.js"));
const IM = await import(join(root, "src", "modules", "isfred-mopoff.js"));
const W = Object.fromEntries(ESCAPE_LINES.map((l) => [l.id, l.text]));
const line = (id) => ESCAPE_LINES.find((l) => l.id === id);
const g = await startGame({ port: 9886, name: "isfred-mopoff" });
const SHOTS = process.env.SSQ_SHOTS || "";
SHOTS && mkdirSync(SHOTS, { recursive: true });

// ---------- the words, without a browser ----------
g.check("Isfred's two lines are Brian's own words, approved", W["isfred-thorough"] === "Wow, you're really not doing a thorough job." && W["isfred-headquarters"] === "I'm going to post an issue to headquarters." && ["isfred-thorough", "isfred-headquarters"].every((id) => line(id).status === "approved" && /2026-11-28/.test(line(id).source) && line(id).who === "official"));
g.check("he comes in by the bay's left door and goes out the same way", IM.ISFRED_MOPOFF.way[0].x < 0 && IM.ISFRED_MOPOFF.way.at(-1).x < 470, IM.ISFRED_MOPOFF.way);

const { page, errors } = await g.open("?beat=escape", { width: 390, height: 844, isMobile: true, hasTouch: true });
await page.evaluate(() => window.__ss.lockedReady);
const shot = async (name) => {
  if (!SHOTS) return;
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluate(() => window.__ss.drawFrame());
  await page.screenshot({ path: join(SHOTS, name), type: "png" });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
};

// the page's helpers (each evaluate defines them again)
const H = `
  const ss = window.__ss, n = ss.op, E = window.SSQ.engine(), B = window.SSQ.beat("ch1-escape"), S = () => n.ch1Escape;
  const tick = (s = 0.05) => ss.tick(s);
  const until = (f, s = 30) => { for (let i = 0; i < s / 0.05 && !f(); i++) tick(); return f(); };
  const say = () => (n.cur && n.cur.k === "bub" ? n.cur.b.text : n.cur && n.cur.k === "card" ? n.cur.text : "");
  const next = () => { const was = n.cur; for (let i = 0; i < 20 && n.cur === was; i++) (tick(0.1), (n.bt = 1), ss.opTap()); tick(); };
  const bubble = () => until(() => n.cur && n.cur.k === "bub", 20);
`;
const run = (body, arg) => page.evaluate(new Function("arg", H + body), arg);

// to the Mop-Off, played to the end (the clock runs out), then GO ON
const contest = await run(`
  until(() => n.cur, 3);
  ((n.q = []), (n.cur = null), B.jump("mopoff"));
  until(() => B.mopoffWash(), 5);
  document.getElementById("mopoff2-start").click();
  tick();
  const cv = document.querySelector('canvas[aria-label="Mop-Off"]'), L = window.__mopoff2Drew.layout,
    pt = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: "touch", isPrimary: true, bubbles: true, cancelable: true, clientX: L.x + x * L.k, clientY: L.y + y * L.k }));
  for (let y = 20; y < 710; y += 30) { pt("pointerdown", 200, y); for (let x = 200; x <= 390; x += 12) (pt("pointermove", x, y), tick(1 / 60)); pt("pointerup", 385, y); }
  until(() => B.mopoffWash() && B.mopoffWash().canGoOn, 40);
  const result = B.mopoffWash().result;
  document.getElementById("mopoff2-goon").click();
  tick();
  return { step: S().step, result };
`);
g.check("the Mop-Off ends and GO ON goes back to the bay (the buzzer step)", contest.step === "buzzer" && contest.result && contest.result.wash, contest);

// the robots' two buzzer lines; Isfred is not there yet
const buzz = await run(`
  const got = [], isf = [];
  for (let i = 0; i < 2; i++) { bubble(); got.push(say()); isf.push(!!(S().isfred && S().isfred.show)); next(); }
  return { got, isf };
`);
g.check("first the robots brag: ROBOTS: 6 SECONDS., THE BOSSES ONLY COUNT FAST. (no Isfred yet)", JSON.stringify(buzz.got) === JSON.stringify([W["robot-time-w"], W["robot-hq"]]) && buzz.isf.every((v) => !v), buzz);

// he walks in (a still part way, then on to where he stops)
const mid = await run(`
  window.__isfredT0 = E.time();
  until(() => S().isfred && S().isfred.show, 2);
  ss.drawFrame();
  const first = window.__isfredMopoffDrew && { ...window.__isfredMopoffDrew };
  until(() => S().isfred.x > 60, 3);
  ss.drawFrame();
  return { first, x: window.__isfredMopoffDrew.x, bubble: !!(n.cur && n.cur.k === "bub") };
`);
await shot("1-isfred-walks-in.png");
const walkIn = await run(`
  for (let i = 0; i < 80 && !(n.cur && n.cur.k === "bub"); i++) tick();
  ss.drawFrame();
  return { at: { ...window.__isfredMopoffDrew }, t: E.time() - window.__isfredT0 };
`);
g.check("Isfred comes in from the left door (off the picture, then inside it), with no bubble while he walks", mid.first && mid.first.x <= 10 && mid.x > 60 && !mid.bubble, { mid, walkIn });

// his first line: over him, the robots' smears glow white, it waits for NEXT
const l1 = await run(`
  bubble();
  ss.drawFrame();
  const d = window.__isfredMopoffDrew, head = window.SSQ.speakerAt("official"), text = say(), was = n.cur;
  for (let i = 0; i < 60; i++) tick();
  ss.drawFrame();
  return { text, d: { ...d }, head, waits: n.cur === was, robots: B.debug().drew.robots, floor: !!B.debug().drew.floor, mopsF: n.mo.f, glow: window.__isfredMopoffDrew.glow };
`);
g.check("he stands at the robots' end of the floor facing their side; the three robots are still there; their floor's mess too", l1.d.x === 92 && l1.d.y === 470 && l1.d.f === 1 && l1.robots === 3 && l1.floor, l1);
g.check("his first line, word for word: \"Wow, you're really not doing a thorough job.\"", l1.text === W["isfred-thorough"], l1.text);
g.check("his bubble points at his head", l1.head && Math.abs(l1.head.x - l1.d.x) < 1 && l1.head.y < l1.d.y - 40, l1.head);
g.check("while it is up, the robots' two smeared sticky spots glow soft white (what the line names)", l1.d.glow === 2 && l1.glow === 2, l1);
g.check("it waits for NEXT; Mops has turned to look at him", l1.waits && l1.mopsF === -1, l1);
await shot("2-isfred-thorough.png");
// nothing yellow round him (yellow means only "go here and act")
const yellow = await page.evaluate(() => {
  const ss = window.__ss;
  ss.drawFrame();
  const cv = [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0],
    c = cv.getContext("2d"),
    kx = cv.width / 960,
    ky = cv.height / 640,
    d = window.__isfredMopoffDrew,
    x0 = Math.max(0, Math.round((d.x - 40) * kx)),
    y0 = Math.max(0, Math.round((d.y - 110) * ky)),
    w = Math.round(90 * kx),
    h = Math.round(120 * ky);
  try {
    const px = c.getImageData(x0, y0, w, h).data;
    let n = 0;
    for (let i = 0; i < px.length; i += 4) px[i] > 200 && px[i + 1] > 170 && px[i + 2] < 90 && n++;
    return { n, size: [cv.width, cv.height] };
  } catch (err) {
    return { err: String(err) };
  }
});
g.check("nothing yellow is drawn round Isfred", yellow.n === 0, yellow);

const l2 = await run(`
  next();
  bubble();
  ss.drawFrame();
  const text = say(), glow = window.__isfredMopoffDrew.glow, was = n.cur;
  for (let i = 0; i < 60; i++) tick();
  return { text, glow, waits: n.cur === was };
`);
g.check("his second line, word for word: \"I'm going to post an issue to headquarters.\" (no glow now; it waits for NEXT)", l2.text === W["isfred-headquarters"] && l2.glow === 0 && l2.waits, l2);
await shot("3-isfred-headquarters.png");

const out = await run(`
  next();
  const t0 = E.time(), xs = [];
  let shownAtNews = null;
  for (let i = 0; i < 200 && !(n.cur && n.cur.k === "bub"); i++) (tick(), ss.drawFrame(), S().isfred && S().isfred.show && xs.push(Math.round(S().isfred.x)));
  shownAtNews = !!(S().isfred && S().isfred.show);
  return { leave: E.time() - t0, xs: [xs[0], xs.at(-1)], gone: !shownAtNews, step: S().step, next: say() };
`);
g.check("he walks back out the left door and is gone before the robots' news", out.gone && out.xs[1] < out.xs[0] && out.next === W["robot-enjoy"] && out.step === "news", out);
const secs = walkIn.t + 2 * 2 + out.leave; // (two lines read at about 2 s each)
g.check("the visit is short: about 5 to 8 seconds with the two lines read", secs >= 4.5 && secs <= 8.5, { walkIn: walkIn.t, leave: out.leave, secs });

// ↺ during the visit: back to the Mop-Off, and no Isfred left in the bay
const re = await run(`
  ((n.q = []), (n.cur = null), B.jump("mopoff"));
  until(() => B.mopoffWash(), 5);
  document.getElementById("mopoff2-start").click();
  until(() => B.mopoffWash() && B.mopoffWash().canGoOn, 40);
  document.getElementById("mopoff2-goon").click();
  tick();
  bubble(); next(); bubble(); next();
  until(() => S().isfred && S().isfred.show && S().isfred.wi >= 3, 3);
  ss.sectionReset();
  for (let i = 0; i < 6; i++) tick();
  ss.drawFrame();
  return { step: S().step, drawn: B.debug().drew && B.debug().drew.isfred, speaker: window.SSQ.speakerAt("official") };
`);
g.check("↺ while he is in the bay goes back to the Mop-Off, with no Isfred left drawn or speaking", re.step === "mopoff" && !re.drawn && !re.speaker, re);
g.check("no page errors", errors.length === 0, errors);
await g.finish("isfred-mopoff");
