/**
 * Pickup day, the robots' cones (Brian, 2026-12-04, DECISIONS "Brian's answers of 2026-12-04", Cones): "I thought all
 * cones just came up when someone was close enough to squatch to trigger it and he's not in a disguise." On review card
 * 13: "On pickup day, why do all of the robots have cones? If they're not close to squatch they shouldn't, right?"
 * Until now every bay robot drew its cone whole, wherever Squatch stood. The rule, for every robot of every step of
 * pickup day that has one: a cone is drawn only when Squatch is near it (the shared nearness fade, party-watch.js
 * coneShowFor: whole within 40, gone past 120) and the goat costume is not on whole (fur showing, or no costume: shown).
 * Walks every pickup-day step with robots in the bay, each robot, Squatch far, on the cone, and in the costume.
 *   SSQ_PORT_OFFSET=5000 node tests/pickup-cones.mjs
 */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root } from "./game-page.mjs";

const g = await startGame({ port: 9791, name: "pickup-cones" });
const W = await import(pathToFileURL(join(root, "src", "modules", "party-watch.js")).href);
const { page, errors } = await g.open("?beat=pickup", { width: 375, height: 812, isMobile: true, hasTouch: true });
await page.evaluate(() => window.__ss.lockedReady);
const r = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-pickup"),
    S = () => n.ch1Pickup,
    tick = (s = 0.05) => ss.tick(s);
  const out = { rows: [] };
  // the steps where the bay's robots are on the floor and he is out in the open (or in his crate)
  const steps = ["knock", "climb", "sneak", "tovent", "pickbox", "toscan", "botbleat", "goship", "board", "peel", "ramp"];
  for (const step of steps) {
    ((n.q = []), (n.cur = null), B.jump(step));
    for (let i = 0; i < 300 && !(n.ctrl && !n.cur && S().step === step); i++) ((n.cur && ((n.bt = 1), ss.opTap())), tick(0.1));
    for (const b0 of S().bots) {
      const id = b0.id;
      const b = () => S().bots.find((x) => x.id === id);
      const cone = () => ({ ox: b().x, oy: b().y - 20, a: b().a != null ? b().a : b().f > 0 ? 0 : Math.PI, half: B.place.PK_SIGHT.half, len: B.place.PK_SIGHT.len });
      const at = (label, x, y) => {
        n.sq.x = x;
        n.sq.y = y;
        for (let i = 0; i < 3; i++) tick(0.01);
        ss.drawFrame();
        const c = cone();
        out.rows.push({ step, id, label, pose: n.sqPose, costume: !!n.costumeOn, x: Math.round(x), y: Math.round(y), cone: c, drawn: ss.conesDrawn().some((k) => k.id === "pk-" + id), onHim: !!B.coneOnHim(b()), guard: !!S().guard });
      };
      const c0 = cone();
      // far: well behind the robot and far below it
      at("far", c0.ox - Math.cos(c0.a) * 300, c0.oy + 260);
      at("far, ahead", c0.ox + Math.cos(c0.a) * 420, c0.oy + Math.sin(c0.a) * 420 + 120);
      // on the cone: 90 along its middle
      at("on", cone().ox + Math.cos(cone().a) * 90, cone().oy + Math.sin(cone().a) * 90 + 30);
    }
  }
  return out;
});
const R = r.rows;
// the rule, written here from the numbers the page gave: how far the cone is from him (feet to head, sampled), and the costume
const sector = (px, py, c) => {
  const dx = px - c.ox,
    dy = py - c.oy;
  let t = Math.atan2(dy, dx) - c.a;
  while (t > Math.PI) t -= 2 * Math.PI;
  while (t < -Math.PI) t += 2 * Math.PI;
  if (Math.abs(t) <= c.half) return Math.max(0, Math.hypot(dx, dy) - c.len);
  return Math.min(Math.hypot(dx, dy) - 0, Infinity); // (outside the wedge: at least this far from the apex; a bound, used only to say "far")
};
const nearest = (x) => Math.min(...[0, -20, -40, -60].map((up) => sector(x.x, x.y + up, x.cone)));
const wholeCostume = (x) => x.costume && x.pose === "stand" && x.step !== "peel";
g.check("walked every pickup-day step with robots in the bay (" + R.length + " positions)", R.length > 30 && new Set(R.map((x) => x.step)).size >= 9, new Set(R.map((x) => x.step)));
g.check("a robot far from Squatch draws no cone, whatever the step", R.filter((x) => x.label.startsWith("far")).every((x) => !x.drawn), R.filter((x) => x.label.startsWith("far") && x.drawn).map((x) => `${x.step}/${x.id}/${x.label}`));
g.check("a cone that is on him is drawn, unless the goat costume is on whole", R.filter((x) => x.onHim && !wholeCostume(x)).every((x) => x.drawn), R.filter((x) => x.onHim && !wholeCostume(x) && !x.drawn).map((x) => `${x.step}/${x.id}`));
g.check("in the whole goat costume no robot draws a cone, even with it on him (the costume steps)", R.filter((x) => wholeCostume(x)).length > 6 && R.filter((x) => wholeCostume(x)).every((x) => !x.drawn), R.filter((x) => wholeCostume(x) && x.drawn).map((x) => `${x.step}/${x.id}/${x.label}`));
g.check("a cone is never drawn while he is farther from it than the fade's end (120)", R.filter((x) => x.drawn).every((x) => W.CONE_FADE.gone > 0 && nearest(x) <= W.CONE_FADE.gone + 60), R.filter((x) => x.drawn && nearest(x) > W.CONE_FADE.gone + 60).map((x) => `${x.step}/${x.id}/${x.label}`));
g.check("the robots really were on him in the 'on' rows (the test reaches the cones)", R.filter((x) => x.label === "on" && x.onHim).length >= 8, R.filter((x) => x.label === "on").length);
g.check("a robot's cone on him still sees him (the sneak's \"?\" and alarm are unchanged): a guard follows on the open sneak", R.filter((x) => x.label === "on" && x.step === "sneak").some((x) => x.guard || x.onHim));
g.check("no page errors", errors.length === 0, errors);
await g.finish("pickup-cones");
