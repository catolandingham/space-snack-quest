/**
 * Spacesuit Parkour in the story (Brian, Dec 7 2026: "Spacesuit Parkour is finished and approved by me (Brian). You
 * have my yes to implement it into the main game and merge it."; src/modules/party-parkour.js). Played at the party,
 * phone size, from the normal story link ?beat=party:P6:
 *   - TALK · octopus, his line, the first hug; when it lets go Squatch thinks "Those arms will pull off my disguise!"
 *     and Spacesuit Parkour comes up full screen (the opening first), in the outfit he has on now; the old top-down
 *     chase never starts, and the party does not say "I gotta juke this fool." before the run (the opening says it);
 *   - the party's floor clock stands still while the run is up;
 *   - the run is won (its own test drive, near the end of the course), Space and Enter leave the win card up, BACK TO
 *     PARTY puts him back at the party at the snack bar, the octopus at his snacks, control back, the octopus done,
 *     and no goodbye or line plays again;
 *   - talking to the octopus again starts the run again; GIVE UP on its lose card returns
 *     { won: false, passed: true, points: 0 } and leaves him on the floor where he was, the octopus walking back;
 *   - "forever=1" is never on screen.
 *   node tests/parkour-in-story.mjs   (SSQ_PORT_OFFSET moves the port)
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

mkdirSync(join(root, "tests", "out"), { recursive: true });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const g = await startGame({ port: 9461, name: "parkour-in-story" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const lines = await import(join(root, "src", "modules", "party-lines.js"));
const free = await import(join(root, "src", "modules", "party-free.js"));
const feel = await import(join(root, "src", "modules", "spacesuit-feel.js"));
const L = (id) => lines.PARTY_LINES.find((x) => x.id === id).text;

// The careful test driver from tests/spacesuit-feel.mjs (the run's own `drive` hook): jumps, ducks and turns in time.
const CAREFUL = `function (s) {
  if (s.phase !== "play") return {};
  var duck = false, jump = false, left = false, right = false;
  var a = s.act;
  if (!window.__pulse) window.__pulse = 0;
  window.__pulse = (window.__pulse + 1) % 16;
  if (a) {
    if (a.kind === "turn") {
      if (window.__pulse === 1 && a.ahead < 130) { if (a.lane < 0) left = true; else right = true; }
    } else if (a.kind === "high" || a.kind === "duct" || a.kind === "swing") duck = true;
    else if (a.kind === "drop" || a.kind === "block") {
      if (window.__pulse === 1) {
        if (s.lane < a.lane) right = true;
        else if (s.lane > a.lane) left = true;
      }
    } else jump = !(s.perch > 0) || window.__pulse % 4 < 2;
  }
  return { jump: jump, duck: duck, left: left, right: right };
}`;

const st = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op,
      c = n.cur,
      run = window.__parkourRun;
    return {
      now: window.SSQ.beat("ch1-party").now(),
      ctrl: !!n.ctrl,
      cur: c ? c.k : "",
      text: c ? (c.b ? c.b.text : c.text || "") : "",
      x: Math.round(n.sq.x),
      y: Math.round(n.sq.y),
      act: n.act ? n.act.verb + (n.act.cap ? " · " + n.act.cap : "") : "",
      run: run && run.game ? run.game.snapshot() : null,
      canvas: !!document.getElementById("ssq-parkour"),
    };
  });
const set = (page, f, arg) => page.evaluate(`(${f})(window.__ss.op.ch1PartyNow, window.__ss.op, ${JSON.stringify(arg || null)})`);
const place = (page, x, y) => page.evaluate((p) => ((window.__ss.op.sq.x = p[0]), (window.__ss.op.sq.y = p[1])), [x, y]);
const press = (page) => page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
const next = (page) => page.evaluate(() => window.__ss.opTap());
const until = async (page, f, ms = 8000) => {
  const t0 = Date.now();
  for (;;) {
    const s = await st(page);
    if (f(s)) return s;
    if (Date.now() - t0 > ms) return null;
    await sleep(100);
  }
};
// Every word drawn on any canvas, and the page's own text, since the page opened.
const shownWords = (page) => page.evaluate(() => (window.__drawn || []).concat([document.body.innerText || ""]));

const { page } = await g.open("?beat=party:P6", PHONE);
await page.evaluate(() => {
  window.__drawn = [];
  const f = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...rest) {
    window.__drawn.length < 20000 && window.__drawn.push(String(t));
    return f.call(this, t, ...rest);
  };
  window.__ss.op.taught = new Set(["party-stare"]);
});
await sleep(1400);
// Guests still, the octopus at his snacks, and an outfit with a layer knocked off (what he has on now is the top hat
// left on his head, not the beanie that was over it).
await set(page, (p, n, a) => {
  Object.values(p.people).forEach((q) => ((q.task = ""), (q.wait = 9999)));
  Object.assign(p.oct, { mode: "snacks" });
  Object.assign(p.people["octopus-guest"], { x: a[0], y: a[1], task: "octopus" });
  p.outfit = { head: ["tophat", "beanie"], face: ["patch"], body: ["cape"], legs: ["boxers"], order: ["boxers", "cape", "patch", "tophat", "beanie"] };
  p.lostIds = ["beanie"];
  p.lostPieces = [];
}, [hall.OCTOPUS_SNACKS.x, hall.OCTOPUS_SNACKS.y]);
const wornNow = { head: ["tophat"], face: ["patch"], body: ["cape"], legs: ["boxers"] };
// The run's own test options: near the end of the course, quick, with the careful driver.
await page.evaluate(`window.__parkourTest = { from: ${feel.FEEL_COURSE.LENGTH - 400}, speed: 3, drive: (${CAREFUL}) }`);

await place(page, hall.OCTOPUS_SNACKS.x - 60, hall.OCTOPUS_SNACKS.y - 10);
let s = await until(page, (q) => q.act === "TALK · octopus", 4000);
g.check("TALK · octopus shows beside him", !!s, s && s.act);
await press(page);
s = await until(page, (q) => q.cur === "bub", 4000);
g.check("his line first", !!s && s.text === L("octopus-hic"), s && s.text);
await next(page);
s = await until(page, (q) => q.now.oct.mode === "hug", 5000);
g.check("the first hug", !!s, s && s.now.oct);
s = await until(page, (q) => q.cur === "bub", 5000);
g.check("when the hug lets go Squatch thinks \"Those arms will pull off my disguise!\"", !!s && s.text === L("sq-arms"), s && s.text);
const saidBefore = [];
await next(page);
s = await until(page, (q) => {
  q.cur === "bub" && saidBefore.push(q.text);
  return q.canvas && q.run;
}, 5000);
g.check("then Spacesuit Parkour comes up full screen over the game", !!s && s.canvas && s.now.oct.mode === "parkour", s && { oct: s.now.oct, canvas: s.canvas });
g.check("the party says nothing more before the run (no \"I gotta juke this fool.\" bubble: the run's opening says it)", saidBefore.every((t) => t === L("sq-arms")), saidBefore);
g.check("the run starts with its opening", !!s && s.run.phase === "intro", s && s.run.phase);
// Brian, 2026-12-07: one hug, not two. The party has just played the hug, so the opening starts at his line.
g.check("the opening starts at his line, not a second hug", !!s && s.run.intro === "line", s && s.run.intro);
g.check("he wears what he has on now (the knocked-off beanie is not on him)", !!s && ["head", "face", "body", "legs"].every((k) => JSON.stringify(s.run.outfit[k]) === JSON.stringify(wornNow[k])), s && s.run.outfit);
g.check("the old top-down chase never starts", !!s && s.now.oct.mode !== "chase", s && s.now.oct.mode);
const fill = await page.evaluate(() => {
  const r = document.getElementById("ssq-parkour").getBoundingClientRect();
  return { w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight };
});
g.check("the run fills the phone", fill.w === fill.vw && fill.h === fill.vh, fill);
const clock = (q) => q.now.song * free.SONG_SECONDS + q.now.songT;
const c0 = clock(s);
await sleep(1500);
g.check("the party's floor clock stands still under the run", Math.abs(clock(await st(page)) - c0) < 0.05);
// The game's own SKIP button (up 3 seconds in) goes straight to the run.
const skip = await page.waitForSelector("#ss-parkour-skip", { visible: true, timeout: 8000 }).catch(() => null);
g.check("the opening's SKIP button comes up", !!skip);
skip && (await skip.tap());
s = await until(page, (q) => !!q.run && q.run.phase === "play", 3000);
g.check("SKIP goes to the run", !!s, s && s.run && s.run.phase);
s = await until(page, (q) => !!q.run && q.run.phase === "win", 40000);
g.check("the run is won", !!s, s && s.run && s.run.phase);
await sleep(400);
await page.keyboard.press("Space");
await page.keyboard.press("Enter");
await sleep(300);
s = await st(page);
g.check("Space and Enter leave the win card up", s.canvas && s.run && s.run.phase === "win", s.run && s.run.phase);
g.check("the win card's buttons are RUN AGAIN, FOREVER, BACK TO PARTY", s.run && JSON.stringify(s.run.buttons) === JSON.stringify(["RUN AGAIN", "FOREVER", "BACK TO PARTY"]), s.run && s.run.buttons);
const T = s.run.targets;
await page.touchscreen.tap(Math.round(T.nextX), Math.round(T.nextY));
s = await until(page, (q) => !q.canvas && q.ctrl, 3000);
g.check("BACK TO PARTY: the run goes and he has control at the party", !!s, s && { canvas: s.canvas, ctrl: s.ctrl });
const last = await page.evaluate(() => window.__parkourLast);
g.check("the run reports a win", last && last.won === true && last.passed === true, last);
g.check("he is back at the party at the snack bar", !!s && s.now.scene === "P6" && Math.hypot(s.x - hall.SNACK_SPOT.x, s.y - hall.SNACK_SPOT.y) < 2, s && [s.x, s.y, s.now.scene]);
const oct = await page.evaluate(() => {
  const p = window.__ss.op.ch1PartyNow;
  return { mode: p.oct.mode, x: p.people["octopus-guest"].x, y: p.people["octopus-guest"].y, done: !!(p.done && p.done.octopus) };
});
g.check("the octopus is at his snacks beside the bar, and counts as done", oct.mode === "snacks" && oct.x === hall.OCTOPUS_SNACKS.x && oct.y === hall.OCTOPUS_SNACKS.y && oct.done, oct);
const said = [];
for (let i = 0; i < 20; i++) {
  const q = await st(page);
  q.cur === "bub" && said.push(q.text);
  await sleep(100);
}
g.check("the goodbye does not play again (no bubble once he is back)", said.length === 0, said);
await page.screenshot({ path: join(root, "tests", "out", "parkour-in-story-back.png") });

// Again: TALK · octopus starts the run straight away; this time he loses and gives up.
await page.evaluate(`window.__parkourTest = { intro: false, speed: 3, drive: (function () { return {}; }) }`);
await set(page, (p) => Object.values(p.people).forEach((q) => ((q.task = q.task === "octopus" ? q.task : ""), (q.wait = 9999))));
await place(page, hall.OCTOPUS_SNACKS.x - 60, hall.OCTOPUS_SNACKS.y - 10);
s = await until(page, (q) => q.act === "TALK · octopus", 4000);
g.check("TALK · octopus shows again", !!s, s && s.act);
const at = await st(page);
await press(page);
s = await until(page, (q) => q.canvas && q.run, 3000);
g.check("talking to him again starts the run again", !!s && s.now.oct.mode === "parkour", s && s.now.oct);
s = await until(page, (q) => !!q.run && q.run.phase === "lose", 40000);
g.check("caught: the lose card with RUN AGAIN and GIVE UP", !!s && JSON.stringify(s.run.buttons) === JSON.stringify(["RUN AGAIN", "GIVE UP"]), s && s.run && s.run.buttons);
await sleep(400);
await page.keyboard.press("Space");
await page.keyboard.press("Enter");
await sleep(300);
s = await st(page);
g.check("Space and Enter leave the lose card up", s.canvas && s.run && s.run.phase === "lose", s.run && s.run.phase);
await page.touchscreen.tap(Math.round(s.run.targets.giveX), Math.round(s.run.targets.giveY));
s = await until(page, (q) => !q.canvas && q.ctrl, 3000);
const give = await page.evaluate(() => window.__parkourLast);
g.check("GIVE UP returns { won: false, passed: true, points: 0 }", give && give.won === false && give.passed === true && give.points === 0, give);
g.check("GIVE UP: back at the party on the floor where he was, with control", !!s && s.now.scene === "P6" && Math.hypot(s.x - at.x, s.y - at.y) < 2, s && [s.x, s.y, at.x, at.y]);
g.check("the octopus walks back to his snacks", !!s && (s.now.oct.mode === "back" || s.now.oct.mode === "snacks"), s && s.now.oct);

const words = await shownWords(page);
g.check("\"forever=1\" is never on screen", !words.some((w) => /forever=1/i.test(w)), words.filter((w) => /forever/i.test(w)));
g.check("the story link has no forever=1", !(await page.evaluate(() => location.href)).includes("forever"));
await page.close();
await g.finish("parkour-in-story");
