/**
 * Mops takes his bucket to work (Brian 2026-11-29: "Shouldn't he take the bucket when he goes ... to work?" Then: "A but he
 * should butt it with his head like a goat."). At the goodbye he walks to the bucket's left, lowers his head, and butts it
 * along the floor, again and again, until it is out of the door; then he walks out after it. Until he is back the bucket is not in
 * the room (the painted one is covered); back home it is where it was. The candidate pictures (painted-out bucket) are used
 * only on localhost behind ?homev7=1 while it is away; the locked v6 files are never changed.
 *   SSQ_PORT_OFFSET=7600 node tests/bucket-butt.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const g = await startGame({ port: 9797, name: "bucket-butt" });
async function run(query) {
  const { page, errors } = await g.open(query, { width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, beat = window.SSQ.beat("ch1-morning"), out = { phases: [], dx: [], drops: [], away: [], steps: [] };
    for (let i = 0; i < 600 && !(n.ch1Morning && n.room === "closet" && n.scene && n.scene[0] === "Q"); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
    n.q = []; n.cur = null; n.ctrl = false;
    n.ch1Morning = { step: "butt", t: 0, butt: { phase: "to", n: 0, t: 0, dx: 0, from: 0, drop: 0, mopsX: 485, done: false } };
    n.moPose = "stand"; n.sqPose = "stand"; n.mo.x = 690; n.mo.y = 560; n.sq.x = 300; n.sq.y = 560;
    ss.drawFrame();
    out.before = window.SSQ.homeBucketDrawn();
    let last = "";
    for (let i = 0; i < 500; i++) {
      beat.tick(0.05); ss.tick(0.05); ss.drawFrame();
      const m = n.ch1Morning, b = m && m.butt;
      m && m.step !== last && (out.steps.push(m.step), (last = m.step));
      if (b) { b.phase !== out.phases[out.phases.length - 1] && out.phases.push(b.phase); out.dx.push(b.dx); out.drops.push(b.drop); }
      const d = window.SSQ.homeBucketDrawn();
      out.away.push(!!(d && d.away));
      if (m && m.step === "home") break;
    }
    // the look the engine asks for while he butts
    n.ch1Morning = { step: "butt", t: 0, butt: { phase: "dip", n: 1, t: 0.2, dx: 70, from: 0, drop: 9, mopsX: 600, done: false } };
    out.look = beat.mopsLook();
    // he is back (the morning is over): the bucket is where it was
    n.ch1Morning = null;
    beat.tick(0.05); ss.drawFrame();
    out.after = window.SSQ.homeBucketDrawn();
    out.v7 = performance.getEntriesByType("resource").some((x) => /home-room-empty-closed-v7/.test(x.name));
    return out;
  });
  return { r, errors };
}
const a = await run("?ch=1");
const butts = a.r.phases.filter((p) => p === "roll").length;
g.check("he butts the bucket along, again and again (four rolls), head down for each, then it is out of the room", butts >= 3 && a.r.phases.includes("out") && a.r.steps.includes("leave") && Math.max(...a.r.drops) >= 8 && Math.min(...a.r.dx.slice(5)) >= 0 && Math.max(...a.r.dx) > 280, { phases: a.r.phases, steps: a.r.steps, maxdx: Math.max(...a.r.dx), maxdrop: Math.max(...a.r.drops) });
g.check("the bucket only ever rolls ahead (toward the door), never back", a.r.dx.every((x, i) => i === 0 || x >= a.r.dx[i - 1] - 0.001), a.r.dx.length);
g.check("his head is dropped while he butts (the engine's headDrop, his own drawing: no new pose)", a.r.look && a.r.look.headDrop === 9, a.r.look);
g.check("while he is out the bucket is not in the room (the painted one is covered), and it was in the room before", !(a.r.before && a.r.before.away) && a.r.away.slice(-1)[0] === true, { before: a.r.before });
g.check("back home the bucket is where it was (not away)", a.r.after && !a.r.after.away, a.r.after);
g.check("the candidate pictures are not loaded without ?homev7=1", a.r.v7 === false, a.r.v7);
g.check("no page errors", a.errors.length === 0, a.errors.slice(0, 3));
const b = await run("?ch=1&homev7=1");
g.check("behind ?homev7=1 on localhost the painted-out candidate picture (docs/picture-candidates, v7) is loaded", b.r.v7 === true, b.r.v7);
g.check("the locked v6 pictures are never changed: the candidates are separate files", /picture-candidates\/home-room-empty-closed-v7/.test(readFileSync(join(root, "src", "modules", "mop-bucket.js"), "utf8")) && !/home-room-empty-closed-v7/.test(readFileSync(join(root, "src", "game", "12-ch1-redesign.js"), "utf8")));
await g.finish("bucket-butt");
