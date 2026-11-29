/**
 * Easter egg 2, the potato on the party's snack bar (src/modules/egg-potato.js). Brian approved the idea and the line word
 * for word on 2026-11-28.
 *   0. Before the snack bar's food is all gone the potato just sits there: a tap on it plays nothing (Brian t188u).
 *   1. Once it is gone, a tap on the potato (party free play, P6): he walks to the bar beside it, then thinks "Hello, me." exactly, and that is all: one line, in the
 *      game's thought cloud (thought-bubble.js: smooth oval and trail), never a speech bubble and with no name tag
 *      (Brian 2026-11-28, t186u). It waits for NEXT (the engine's tap wait).
 *   2. It changes nothing else in the game state (the clock and the dialogue log aside; a control run says what the game
 *      changes by itself). Control comes back; he has not moved.
 *   3. No yellow outline, hint glow or chip: the potato is not an offered action, no gold dashes near it, the module draws
 *      no outline or glow.
 *   4. It does not take a tap elsewhere, and does not start while the alarm is on (P7), before free play (P3), or with the
 *      snack close-up open.
 *   5. The potato is drawn on the counter in the bar scenes (P6 on) and not before.
 *   6. If the steps are cleared while it plays, it ends itself.
 *   node tests/egg-potato.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { snapshot, changed, playOut } from "./data/egg-test.mjs";
import { EGG_LINES } from "../src/modules/egg-lines.js";
import { SNACK_COUNT } from "../src/modules/party-snacks-stack.js";

const EGG_LINES_TEXT = EGG_LINES.potato[0].text;

const g = await startGame({ port: 9832, name: "egg-potato" });
// the snack bar's food all gone (every snack taken): the egg is only live after that (Brian t188u)
const clearBar = (page) =>
  page.evaluate((count) => {
    const s = window.__ss.op.ch1PartyNow.snacks;
    s.slots = new Array(count).fill(-1);
    s.bag = count;
    s.all = true;
  }, SNACK_COUNT);
const NEAR = 80; // game pixels: he stands right beside the potato when he thinks
const POTATO = { x: 819, y: 551 };
const setup = (beat) => async () => {
  const o = await g.open("?ch=1&beat=" + beat, { width: 960, height: 640 });
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await new Promise((r) => setTimeout(r, 600));
  return o;
};
const read = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op,
      p = window.SSQ.beat("ch1-party").now();
    return { ctrl: !!n.ctrl, cur: n.cur ? n.cur.k : null, q: n.q.length, chip: window.__ss.chipNow(), walkTo: !!n.walkTo, playing: window.SSQ.eggPlaying(), scene: p.scene, phase: p.phase, sq: [n.sq.x, n.sq.y], sqPose: n.sqPose, drawn: window.SSQ.eggDrawn("potato") };
  });

const { page, errors } = await setup("party:P6")();
const r0 = await read(page);
g.check("the party's free play (P6) is up: control, nothing up, no chip", r0.scene === "P6" && r0.phase === "free" && r0.ctrl && !r0.cur && r0.chip === "", r0);
g.check("the egg module is registered (not a beat)", await page.evaluate(() => window.SSQ.eggIds().includes("potato") && !window.SSQ.beatIds().includes("potato")));
const ring = await page.evaluate(() => {
  const ss = window.__ss;
  ss.drawFrame();
  const cv = document.querySelector("canvas"),
    k = cv.width / 960,
    c = cv.getContext("2d"),
    d = c.getImageData(Math.round(790 * k), Math.round(525 * k), Math.round(60 * k), Math.round(50 * k)).data;
  let gold = 0;
  for (let i = 0; i < d.length; i += 4) d[i] > 240 && d[i + 1] > 190 && d[i + 1] < 225 && d[i + 2] < 90 && gold++;
  return { gold, offered: (ss.spotsNow() || []).map((s) => s.id) };
});
g.check("5. the potato is drawn on the counter in the bar scene", r0.drawn > 0, r0);
g.check("3. no yellow outline: no gold dashes near the potato, and nothing is offered there", ring.gold === 0 && !ring.offered.includes("potato"), ring);
const src = readFileSync(join(root, "src", "modules", "egg-potato.js"), "utf8");
g.check("3. the module draws no outline, glow or chip", !/drawGoalOutline|highlightBox|shadowBlur|OUTLINE|markGoal|chipNow|ch1Chip/.test(src));
g.check("it draws no Squatch or Mops of its own (the hard rule)", !/drawSquatch|drawMops|squatch-art|mops-face|mops-beard|mopsTurned|drawL2Ball/.test(src));
// 4. a tap elsewhere
await page.evaluate(() => window.__ss.tapAt(600, 600));
const floor = await read(page);
g.check("4. a tap on the floor walks, no egg", !floor.playing && floor.walkTo, floor);
await page.evaluate(() => {
  const n = window.__ss.op;
  n.walkTo = null;
  n.sq.moving = false;
  n.sq.x = 477;
  n.sq.y = 590;
});
// 0. before the food is gone the potato just sits there: a tap on it plays nothing
{
  await page.evaluate((p) => window.__ss.tapAt(p.x, p.y), POTATO);
  const r = await read(page);
  g.check("0. before the bar's food is gone, a tap on the potato plays nothing (no egg, no thought)", !r.playing && !(await page.evaluate(() => window.SSQ.eggThought("potato"))), r);
  await page.evaluate(() => {
    const n = window.__ss.op;
    n.walkTo = null;
    n.sq.moving = false;
    n.sq.x = 477;
    n.sq.y = 590;
  });
}
await clearBar(page);
const before = await snapshot(page);
await page.evaluate((p) => window.__ss.tapAt(p.x, p.y), POTATO);
const started = await read(page);
g.check("1. the tap on the potato starts the egg: control off, playing", started.playing && !started.ctrl, started);
const play = await playOut(page);
const end = await read(page);
for (let i = 0; i < 3; i++) await page.evaluate(() => window.__ss.tick(0.05));
const after = await snapshot(page);
g.check("1. it ended", play.done && !end.playing, play);
g.check("1. Squatch thinks \"Hello, me.\", word for word, and only that", play.bubbles.length === 1 && play.bubbles[0].who === "sq" && play.bubbles[0].text === "Hello, me.", play.bubbles);
{
  const th = play.bubbles[0] && play.bubbles[0].thought;
  g.check("1. it is the game's thought cloud (smooth oval, three-circle trail), not a speech bubble", play.bubbles[0] && play.bubbles[0].style === "thought" && play.bubbles[0].bubbleUp === false && !!th && th.kind === "thought-cloud" && !!th.oval && th.trail.length === 3, play.bubbles);
  g.check("1. the thought has no name tag", !!th && th.tag === false && !/Squatch/.test(JSON.stringify(th)), th);
}
g.check("1. the line is unchanged", EGG_LINES_TEXT === "Hello, me.");
{
  const at = play.bubbles[0] && play.bubbles[0].sq;
  const d = at ? Math.hypot(at[0] - POTATO.x, at[1] - POTATO.y) : 1e9;
  g.check(`1. when the thought shows he stands right beside the potato (within ${NEAR})`, d <= NEAR, { at, d });
}
const ctl = await setup("party:P6")();
await ctl.page.evaluate(() => {
  const n = window.__ss.op;
  n.walkTo = null;
  n.sq.moving = false;
  n.sq.x = 477;
  n.sq.y = 590;
});
await clearBar(ctl.page);
const c0 = await snapshot(ctl.page);
for (let i = 0; i < play.ticks + 3; i++) await ctl.page.evaluate(() => window.__ss.tick(0.05));
const drift = changed(c0, await snapshot(ctl.page));
// (his walk to the bar is the egg's one change: where he stands, his facing, the walk's animation, and the party noting he walked away from his door, as any walk does: party-home-early.js leftDoor)
const diff = changed(before, after).filter((k) => !["T", "log", "bt", "maxB", "tapT", "sq.x", "sq.y", "sq.f", "sq.walk", "sq.moving", "sq.bob", "sq.step", "ch1PartyNow.leftDoor"].includes(k) && !drift.includes(k));
g.check("2. nothing else in the game state changed (control, the clock and his walk to the bar aside)", diff.length === 0, { diff, drift });
g.check("2. control is back, nothing up, he stands at the bar beside the potato", end.ctrl && !end.cur && end.q === 0 && end.sqPose === "stand" && Math.hypot(end.sq[0] - POTATO.x, end.sq[1] - POTATO.y) <= NEAR, end);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await page.close();
await ctl.page.close();

// 4. not while the alarm is on (P7), and not before free play (P3); 5. no potato before the bar
for (const [beat, why] of [["party:P7", "the alarm is on"], ["party:P3", "free play has not begun"]]) {
  const o = await setup(beat)();
  const d0 = await o.page.evaluate(() => window.SSQ.eggDrawn("potato"));
  beat === "party:P7" && (await clearBar(o.page));
  await o.page.evaluate((p) => {
    window.__ss.op.ctrl = true;
    window.__ss.tapAt(p.x, p.y);
  }, POTATO);
  const r = await o.page.evaluate(() => ({ playing: window.SSQ.eggPlaying(), drawn: window.SSQ.eggDrawn("potato") }));
  g.check(`4. no egg while ${why}`, !r.playing, r);
  beat === "party:P3" && g.check("5. the potato is not drawn before the bar's scenes (P3)", r.drawn === d0, { d0, r });
  await o.page.close();
}
// 4. not with the snack close-up open
{
  const o = await setup("party:P6")();
  await o.page.evaluate(() => {
    const s = (window.__ss.spotsNow() || []).find((q) => q.id === "snacks");
    s && s.f();
    for (let i = 0; i < 40; i++) window.__ss.tick(0.05);
  });
  const open = await o.page.evaluate(() => !!window.SSQ.beat("ch1-party").now().snack);
  await o.page.evaluate((p) => window.__ss.tapAt(p.x, p.y), POTATO);
  const r = await o.page.evaluate(() => window.SSQ.eggPlaying());
  g.check("4. no egg with the snack close-up open", open && !r, { open, r });
  await o.page.close();
}
// 6. the steps cleared mid-egg
{
  const o = await setup("party:P6")();
  await clearBar(o.page);
  await o.page.evaluate((p) => {
    window.__ss.tapAt(p.x, p.y);
    for (let i = 0; i < 6; i++) window.__ss.tick(0.05);
    const n = window.__ss.op;
    n.q = [];
    n.cur = null;
    n.ctrl = true;
    window.__ss.drawFrame();
  }, POTATO);
  const b = await read(o.page);
  g.check("6. the steps cleared mid-egg: the egg ended itself", !b.playing && b.ctrl, b);
  await o.page.close();
}
await g.finish("egg-potato");
