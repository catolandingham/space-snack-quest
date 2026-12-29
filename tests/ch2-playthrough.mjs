/**
 * Plays Chapter 2 from ?ch=2 to Leg 2, at phone size, the way a person does.
 * The lot, Dish Rush, the soup note, the pump bell and Zip's ride are tapped.
 * The walk between them still uses the keys, because that is how the rooms move.
 *   node tests/ch2-playthrough.mjs
 */
import { startGame, readLines, sleep } from "./game-page.mjs";
import { readRoute, playRoute, keyboardInput, look } from "./route-player.mjs";

const route = readRoute("ch2.json");
const g = await startGame({ port: 8790, name: "ch2-playthrough" });
const { ctx, page, errors } = await g.open("?ch=2&debug=1", { width: 390, height: 844 });

let bellTries = 0;
await page.evaluate(() => { const n = window.__ss.op, look = () => { n.cur && n.cur.id === "tally2" && (window.__card2 = true); requestAnimationFrame(look); }; look(); });

async function tapPiece() {
  const hit = await page.evaluate(() => {
    const frame = document.getElementById("ssq-piece");
    if (!frame || !frame.contentDocument) return null;
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    const canvas = doc.querySelector("canvas");
    const fr = frame.getBoundingClientRect();
    const at = (x, y, w, h, kind) => ({ x: fr.x + x + w / 2, y: fr.y + y + h / 2, kind });
    for (const id of ["board", "next"]) {
      const b = doc.getElementById(id);
      if (b && !b.hidden) {
        const r = b.getBoundingClientRect();
        return { x: fr.x + r.x + r.width / 2, y: fr.y + r.y + r.height / 2, kind: id };
      }
    }
    const dr = canvas && canvas.__dr;
    if (dr && dr._S && dr._S.buttons) {
      const b = dr._S.buttons.find((x) => x.id === "skip") || dr._S.buttons.find((x) => x.id === "next" || x.id === "go");
      if (b) return at(b.x, b.y, b.w, b.h, b.id);
    }
    const sn = canvas && canvas.__sn;
    if (sn && sn.L && sn.L.skip && sn.L.skip.w) return at(sn.L.skip.x, sn.L.skip.y, sn.L.skip.w, sn.L.skip.h, "skip");
    const dish = canvas && canvas.__pieceApi;
    if (dish && dish.layout) {
      const L = dish.layout();
      if (L && L.skip && L.skip.w) return at(L.skip.x, L.skip.y, L.skip.w, L.skip.h, "skip");
    }
    const pb = canvas && canvas.__pb;
    if (pb && pb.S && pb.U) {
      const phase = pb.S.phase;
      const card = pb.U.card;
      if (card === "won") {
        const b = (pb.U.buttons || []).find((x) => x.id === "back");
        if (b) return at(b.x, b.y, b.w, b.h, "back");
      }
      if (card === "lost" || card === "time") {
        const b = (pb.U.buttons || []).find((x) => x.id === "again");
        if (b) return at(b.x, b.y, b.w, b.h, "again");
      }
      if (!card && phase !== "play") {
        const b = (pb.U.buttons || []).find((x) => x.id === "go");
        if (b) return at(b.x, b.y, b.w, b.h, "go");
      }
      if (phase === "play" && !win.__ch2Bell) {
        pb.autoplay("careful");
        win.__ch2Bell = true;
        return { kind: "auto" };
      }
      return { kind: "wait" };
    }
    return null;
  });
  if (!hit || hit.kind === "wait" || hit.kind === "auto") return hit && hit.kind === "auto";
  if (hit.kind === "again") bellTries++;
  await page.mouse.click(hit.x, hit.y);
  await sleep(80);
  if (hit.kind === "again") {
    await page.evaluate(() => {
      const w = document.getElementById("ssq-piece").contentWindow;
      w.__ch2Bell = false;
    });
  }
  return true;
}

const t0 = Date.now();
const { failed, rolls } = await playRoute(page, keyboardInput(page), route.steps, { aside: tapPiece, log: true });
const end = await look(page);
const ship = await page.$("#ssq-ship-leg");
const secs = ((Date.now() - t0) / 1000).toFixed(0);
g.check(
  `Chapter 2 plays from ?ch=2 through the pieces to Leg 2 (${route.steps.length} steps, ${secs}s, ${rolls} rolls)`,
  !failed && !!ship,
  failed ? `stuck at step ${failed.step} "${failed.say}": ${failed.why}. State: ${failed.state}` : end.line,
);
const catches = await page.evaluate(() => window.__ss.op.log.filter((e) => e.k === "caught" || e.k === "shoo").map((e) => e.text));
g.check("the route is never caught", !failed && end.caught === 0 && catches.length === 0, { caught: end.caught, catches });
const tally = await page.evaluate(() => window.__ss.ch2Tally());
g.check("Chapter 2 still shows its score card before Leg 2", await page.evaluate(() => window.__card2 === true));
g.check("the tally card shows the +250 bonus earned (Never caught!)", tally.includes(readLines()["22.1"]), tally);
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("ch2-playthrough");
