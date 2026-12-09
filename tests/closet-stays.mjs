/**
 * Brian, 2026-11-28: "when you open the closet, it forces you back to the center of the room in the first scene".
 * Squatch's feet stay at the closet before, during and after each closet moment of Chapter 1:
 *   - Day 1 home alone: OPEN · closet, his line, the tap that shuts it (src/modules/home-alone.js);
 *   - Day 2 home morning: OPEN · closet, PUT IN · box, the door shutting (src/modules/home-morning.js);
 *   - the closet before the party: OPEN · closet, the dress-up, back from it (src/modules/party.js).
 *   node tests/closet-stays.mjs
 */
import { startGame, sleep, toHomeAlone } from "./game-page.mjs";

const g = await startGame({ port: 9681, name: "closet-stays" });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const near = (p, c, r) => Math.hypot(p.x - c.x, p.y - c.y) <= r;
const far = (ps, c, r) => ps.filter((p) => !near(p, c, r));

// ---------- Day 1 ----------
{
  const { page } = await g.open("?ch=1", PHONE);
  await toHomeAlone(page);
  const r = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, ps = [];
    n.sq.x = 130; n.sq.y = 385;
    ss.tick(0.05);
    ps.push({ x: n.sq.x, y: n.sq.y });
    (ss.spotsNow() || []).find((s) => s.id === "closet").f();
    let open = false;
    for (let i = 0; i < 200 && !(n.cur && n.cur.k === "bub"); i++) (ss.tick(0.05), ps.push({ x: n.sq.x, y: n.sq.y }), (open = open || n.wardrobe === "open"));
    open = n.wardrobe === "open";
    n.bt = 1; ss.opTap();
    for (let i = 0; i < 40; i++) (ss.tick(0.05), ps.push({ x: n.sq.x, y: n.sq.y }));
    return { ps, open, shut: n.wardrobe === "closed" };
  });
  g.check("Day 1: the closet opened and shut", r.open && r.shut, r);
  g.check("Day 1: his feet stay at the closet through OPEN · closet and the shut", far(r.ps, { x: 130, y: 385 }, 100).length === 0, far(r.ps, { x: 130, y: 385 }, 100)[0]);
}

// ---------- Day 2 ----------
{
  const { page } = await g.open("?ch=1", PHONE);
  const r = await page.evaluate(() => {
    const ss = window.__ss, n = ss.op, hm = window.SSQ.beat("ch1-home-morning"), ps = [];
    const rec = () => ps.push({ x: n.sq.x, y: n.sq.y });
    n.q = []; n.cur = null;
    ss.ch1JumpBeat(22);
    hm.jump("closet");
    for (let i = 0; i < 10; i++) ss.tick(0.05);
    n.sq.x = 320; n.sq.y = 420;
    ss.tick(0.05);
    rec();
    const press = () => { const o = ss.offerNow(); o && o.f(); };
    press();
    for (let i = 0; i < 200 && (hm.debug().state || {}).step !== "box"; i++) (ss.tick(0.05), rec());
    const opened = n.wardrobe === "open";
    for (let i = 0; i < 10; i++) (ss.tick(0.05), rec());
    press();
    for (let i = 0; i < 1200 && (hm.debug().state || {}).step !== "toBag"; i++) {
      n.cur && ["card", "bub", "wait", "cutaway"].includes(n.cur.k) && ((n.bt = 1), ss.opTap());
      ss.tick(0.05);
      rec();
    }
    return { ps, opened, shut: n.wardrobe === "closed", step: (hm.debug().state || {}).step };
  });
  g.check("Day 2: the closet opened and shut", r.opened && r.shut && r.step === "toBag", r);
  g.check("Day 2: his feet stay at the closet from OPEN · closet to the door shutting", far(r.ps, { x: 300, y: 398 }, 80).length === 0, far(r.ps, { x: 300, y: 398 }, 80)[0]);
}

// ---------- the closet before the party ----------
{
  const { page } = await g.open("?beat=party:P5", PHONE);
  await sleep(1400);
  const r = await page.evaluate(async () => {
    const ss = window.__ss, n = ss.op, b = window.SSQ.beat("ch1-party");
    n.sq.x = 140; n.sq.y = 410;
    for (let i = 0; i < 5; i++) ss.tick(0.05);
    const at = { x: n.sq.x, y: n.sq.y }, chip = n.ch1Chip;
    ss.actionDown(); ss.actionUp();
    await new Promise((ok) => setTimeout(ok, 500));
    return { at, chip, dress: !!document.querySelector('canvas[aria-label="dress-up"]'), d: b.dressTargets() };
  });
  g.check("party closet: while the closet glows the goal chip says \"Squatch: get dressed for the party\" (round 9, Brian 2026-11-28)", r.chip === "Squatch: get dressed for the party", r.chip);
  g.check("party closet: OPEN · closet opens the dress-up", r.dress, r.d && Object.keys(r.d));
  const drag = async (a, b) => {
    await page.touchscreen.touchStart(a.x, a.y);
    for (let k = 1; k <= 6; k++) (await page.touchscreen.touchMove(a.x + ((b.x - a.x) * k) / 6, a.y + ((b.y - a.y) * k) / 6), await sleep(20));
    await page.touchscreen.touchEnd();
    await sleep(250);
  };
  let d = r.d;
  for (const [id, spot] of [["flippers", "head"], ["stache", "face"], ["shirt", "body"], ["shades", "legs"]]) {
    await drag(d.pieces.find((p) => p.id === id), d.spots[spot]);
    d = await page.evaluate(() => window.SSQ.beat("ch1-party").dressTargets());
  }
  g.check("party closet: a full outfit brings GO · party", !!d.go, d.outfit);
  await page.touchscreen.tap(d.go.x, d.go.y);
  await sleep(600);
  const after = await page.evaluate(() => ({ x: window.__ss.op.sq.x, y: window.__ss.op.sq.y, wardrobe: window.__ss.op.wardrobe, phase: window.SSQ.beat("ch1-party").now().phase, chip: window.__ss.op.ch1Chip }));
  g.check("party closet: dressed, the dress-up chip is gone", !after.chip, after.chip);
  g.check("party closet: his feet are still at the closet when the dress-up closes", after.phase === "out" && near(after, r.at, 30), { before: r.at, after });
}
await g.finish("closet-stays");
