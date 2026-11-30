/**
 * Brian 2026-11-30: "when they're dancing, the action button should be faded since pressing doesn't do anything. can we
 * make that apply all the way throughout?" Grok's sweep (PR #139) found the cause: with nothing in reach and no line
 * waiting, the button showed a full-strength ACTION that did nothing. Now it is faded ("~", 60-frame-draw.js) whenever a
 * press would do nothing, and full strength when something is in reach.
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9877, name: "dead-button" });
const { page, errors } = await g.open("?ch=1", { width: 390, height: 844 });
await page.evaluate(() => window.__ss.lockedReady);
await new Promise((r) => setTimeout(r, 800));
const button = () =>
  page.evaluate(() => {
    const b = [...document.querySelectorAll('[role="button"]')].find((el) => /ACTION|·|NEXT/.test(el.textContent || ""));
    return b ? { text: b.textContent.trim(), opacity: getComputedStyle(b).opacity } : null;
  });
// Day 2's bedtime at home (beat 41): the bed is the goal. Out on the open floor away from it, nothing is in reach.
await page.evaluate(() => {
  const ss = window.__ss, n = ss.op;
  n.q = [];
  n.cur = null;
  ss.ch1JumpBeat(41);
  for (let i = 0; i < 5; i++) ss.tick(0.05);
  n.q = [];
  n.cur = null;
  n.ctrl = true;
});
const at = async (x, y) => {
  await page.evaluate(([x, y]) => {
    const ss = window.__ss, n = ss.op;
    n.walkTo = null;
    for (let i = 0; i < 6; i++) ((n.sq.x = x), (n.sq.y = y), ss.tick(1 / 30));
    ss.drawFrame();
  }, [x, y]);
  await new Promise((r) => setTimeout(r, 150));
  return { act: await page.evaluate(() => !!(window.__ss.op.act && window.__ss.op.ctrl)), button: await button() };
};
const open = await at(820, 600);
g.check("free play with nothing in reach: the button is faded (a press does nothing)", !!open.button && Number(open.button.opacity) < 0.5, open);
// a press there changes nothing
const before = await page.evaluate(() => JSON.stringify({ cur: !!window.__ss.op.cur, q: window.__ss.op.q.length, chip: window.__ss.chipNow() }));
await page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
const after = await page.evaluate(() => JSON.stringify({ cur: !!window.__ss.op.cur, q: window.__ss.op.q.length, chip: window.__ss.chipNow() }));
g.check("pressing the faded button does nothing", before === after, { before, after });
// at the bed (the goal) the button is full strength and says what it does
const bed = await page.evaluate(() => {
  const s = (window.__ss.spotsNow() || []).find((q) => q.id === "ev-bed");
  return s ? { x: s.x, y: s.y } : null;
});
const near = bed ? await at(bed.x, bed.y) : null;
g.check("with something in reach (the bed) the button is full strength and says what it does", !!near && !!near.button && near.act && Number(near.button.opacity) === 1 && /·/.test(near.button.text), { bed, near });
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("dead-button");
