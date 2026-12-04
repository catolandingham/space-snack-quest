/**
 * Day 1's morning: Squatch climbs out of the crate bed and walks past it (Brian, 2026-11-30, playtest: "Getting out of
 * the bed in scene one glitches - like crate is still drawn on? And when walking by it.").
 * The cause was the room's back-to-front list: the crate's front wall is painted over everyone whose feet are above its
 * floor line (room-model.js HOME_BASELINES.bed, 526), and the climb out starts with his feet in the bed (y 470), so for
 * the first half of the way out the front wall was painted over his body. Now he is drawn in front of it while he climbs
 * (room-model.js addInFront, morning.js), and the rule is still whoever's feet are lower is in front.
 * Real pixels, at 390x844: Squatch's fur colour (read from him standing on open floor) at his middle, at frames of the
 * climb and of the walk past the bed.
 *   1. At every frame of the climb out, his fur is at his middle (the front wall is not over him).
 *   2. Standing in front of the bed (feet below its floor line, 530 and 560), his fur is there.
 *   3. Standing behind it (feet above the floor line, 500 and 515, outside the climb), the crate wall covers him there.
 *   4. The room's record says the bed was painted over nobody during the climb.
 *   SSQ_PORT_OFFSET=5100 node tests/morning-climb.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9741, name: "morning-climb" });
const { page, errors } = await g.open("?ch=1", { width: 390, height: 844, isMobile: true, hasTouch: true });
// Plays to the Dog Zylan tap that gets him up (the step "standup").
await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op;
  for (let i = 0; i < 4000; i++) {
    const b = window.SSQ.beat("ch1-morning").debug();
    if (b && b.step === "standup") return;
    if (n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k)) ((n.bt = 1), ss.opTap());
    ss.tick(0.05);
  }
});
// The colour of one pixel of the picture at game position (x, y), and a helper for his middle (feet minus 50).
const probe = () => {
  window.__probe = (x, y) => {
    window.__ss.drawFrame();
    const cv = document.querySelector("canvas"),
      k = cv.width / 960,
      d = cv.getContext("2d").getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data;
    return [d[0], d[1], d[2]];
  };
};
await page.evaluate(probe);
// His fur, read from him standing on open floor far from the bed (the same offset every time).
const fur = await page.evaluate(() => {
  const e = window.SSQ.engine();
  e.set("sqPose", "stand");
  e.place("sq", 420, 610);
  return window.__probe(420, 560);
});
const near = (a, b, tol = 14) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
g.check("his fur colour was read off open floor (brown, not floor or wall)", fur[0] > 60 && fur[0] < 190 && fur[0] > fur[2] + 20, fur);

// 1. The climb, frame by frame, from the real beat.
await page.evaluate(() => {
  const e = window.SSQ.engine();
  e.set("sqPose", "sit");
  e.place("sq", 205, 470);
});
const climb = [];
for (let i = 0; i < 400; i++) {
  const r = await page.evaluate(() => {
    window.__ss.tick(0.04);
    const e = window.SSQ.engine(),
      p = e.pos("sq"),
      d = window.SSQ.beat("ch1-morning").debug();
    return { pose: e.get("sqPose"), step: d.step, phase: d.phase, x: p.x, y: p.y, c: window.__probe(p.x, p.y - 50), over: window.SSQ.homeDepthDrawn ? window.SSQ.homeDepthDrawn() : [] };
  });
  if (r.pose === "stand" && r.step === "standup" && r.phase === "out") climb.push(r);
  if (r.step !== "standup" && r.pose === "stand") break;
}
const above = climb.filter((r) => r.y < 526);
g.check("the climb has at least four frames with his feet above the bed's floor line", above.length >= 4, climb.map((r) => Math.round(r.y)));
g.check("at every frame of the climb his fur is at his middle (the crate's front is not over him)", climb.length > 0 && climb.every((r) => near(r.c, fur)), climb.map((r) => [Math.round(r.y), r.c]));
g.check("the bed was painted over nobody while he climbed", climb.every((r) => !r.over.some((o) => o.id === "bed" && o.over.includes("sq"))), climb.map((r) => r.over));

// 2 and 3. Walking past: in front of the bed, and behind it.
await page.evaluate(() => {
  const ss = window.__ss;
  for (let i = 0; i < 400 && window.SSQ.beat("ch1-morning").debug().step === "standup"; i++) ss.tick(0.05);
});
const at = (x, y) =>
  page.evaluate((x, y) => {
    const e = window.SSQ.engine();
    e.set("sqPose", "stand");
    e.place("sq", x, y);
    return window.__probe(x, y - 30);
  }, x, y);
for (const [x, y] of [[150, 535], [205, 545], [260, 560]]) {
  const c = await at(x, y);
  g.check(`in front of the bed, at (${x}, ${y}), his fur is drawn over the crate`, near(c, fur), c);
}
for (const [x, y] of [[150, 500], [205, 515], [260, 505]]) {
  const c = await at(x, y);
  g.check(`behind the bed, at (${x}, ${y}), the crate's front covers him`, !near(c, fur), c);
}
g.check("no page errors", errors.length === 0, errors);
await g.finish("morning-climb");
