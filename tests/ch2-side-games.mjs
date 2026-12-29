/**
 * What Chapter 2's side games hand back to the story (the pass of 2026-12-23, docs/DECISIONS.md):
 *   - a catch in Dodge Rusty, a lockup in Dish Rush or at the pump bell counts on the chapter card, PLAY AGAIN included,
 *     so "Never caught! +250" shows only when it is true (5);
 *   - after a lost Dish Rush nobody praises the washing; after a won one they still do (8);
 *   - "It goes on without us." is said once: by the game after a skipped sneak, by the side game after a won one (29).
 * The real side games run in their real page; the test sets the round's own counters and result, then taps the way out.
 *   node tests/ch2-side-games.mjs
 */
import { startGame, sleep, readLines } from "./game-page.mjs";
import { addUp } from "../src/modules/ch2-catches.js";

const NEVER = readLines()["22.1"];
const g = await startGame({ port: 9355, name: "ch2-side-games" });

{
  const add = addUp();
  [0, 1, 1, 2, 0, 1, undefined].forEach((v) => add(v));
  g.check("a count that starts again at 0 (PLAY AGAIN) keeps what was counted: 2 and then 1 is 3", add(1) === 3, add(1));
}

const words = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op;
    return [n.cur, ...n.q].filter(Boolean).map((r) => (r.b && r.b.text) || r.text || "").filter(Boolean);
  });
const inPiece = (page, fn, ...a) =>
  page.evaluate(
    (src, a) => {
      const f = document.getElementById("ssq-piece"),
        c = f && f.contentDocument && f.contentDocument.querySelector("canvas");
      return c && c.__pieceApi ? (0, eval)("(" + src + ")")(c, ...a) : null;
    },
    fn.toString(),
    a,
  );
async function waitPiece(page) {
  for (let i = 0; i < 60; i++) {
    if (await inPiece(page, () => true)) return true;
    await page.evaluate(() => {
      const n = window.__ss.op;
      n.cur && ((n.bt = 1), window.__ss.opTap());
      window.__ss.tick(0.05);
    });
    await sleep(100);
  }
  return false;
}
const state = (page) => page.evaluate(() => ({ caught: window.__ss.ch2.caught, up: !!document.getElementById("ssq-piece"), sq: window.__ss.op.sqPose, tally: window.__ss.ch2Tally() }));

// ---------- the lot ----------
for (const c of [
  { name: "won, never caught", first: 0, last: 0, won: true, caught: 0, said: false },
  { name: "caught twice, PLAY AGAIN, caught once more, won", first: 2, last: 1, won: true, caught: 3, said: false },
  { name: "caught once, then SKIP", first: 0, last: 1, won: false, caught: 1, said: true },
]) {
  const { ctx, page, errors } = await g.open("?ch=2", { width: 390, height: 844 });
  g.check(`Dodge Rusty, ${c.name}: it opens from the story`, await waitPiece(page));
  await sleep(400); // (nobody can be caught or tap SKIP in the first moment)
  if (c.first) {
    await inPiece(page, (cv, k) => ((cv.__dr._S.catches = k), 1), c.first);
    await sleep(400);
    await inPiece(page, (cv) => ((cv.__dr._S.catches = 0), 1)); // (what PLAY AGAIN does: restartAll)
    await sleep(400);
  }
  await inPiece(page, (cv, k) => ((cv.__dr._S.catches = k), 1), c.last);
  // out by the card's own way back after a win, or by SKIP
  const out = await inPiece(
    page,
    (cv, won) => {
      const s = cv.__dr._S;
      if (won) (s.state = "won"), (s.endStep = 1), (s.result = { won: true, passed: true, points: 100 });
      cv.__dr._draw();
      const b = s.buttons.find((q) => q.id === (won ? "back" : "skip"));
      b && b.fn();
      return b ? b.id : s.buttons.map((q) => q.id);
    },
    c.won,
  );
  const said = await words(page),
    r = await state(page);
  g.check(`Dodge Rusty, ${c.name}: left by ${c.won ? "BACK TO THE STORY" : "SKIP"}`, out === (c.won ? "back" : "skip") && !r.up, out);
  g.check(`Dodge Rusty, ${c.name}: the chapter card counts ${c.caught}`, r.caught === c.caught && r.tally.includes("Times caught " + c.caught), r);
  g.check(`Dodge Rusty, ${c.name}: "Never caught!" is ${c.caught ? "not " : ""}on the card`, r.tally.includes(NEVER) === !c.caught, r.tally);
  g.check(`Dodge Rusty, ${c.name}: the game ${c.said ? "says once" : "does not say again"} that the crate goes on`, said.filter((t) => /goes on without us/.test(t)).length === (c.said ? 1 : 0), said);
  // and the story goes on with him hidden
  for (let i = 0; i < 30 && !(await words(page)).some((t) => /Customers want gas/.test(t)); i++) await page.evaluate(() => (window.__ss.op.cur && ((window.__ss.op.bt = 1), window.__ss.opTap()), window.__ss.tick(0.05)));
  const next = await state(page);
  g.check(`Dodge Rusty, ${c.name}: then Gloop calls Rusty, and Squatch is in the crate`, (await words(page)).some((t) => /Customers want gas/.test(t)) && next.sq === "hidden", next);
  g.check(`Dodge Rusty, ${c.name}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}

// ---------- Dish Rush ----------
for (const c of [
  { name: "lost after 2 lockups", won: false, lockups: 2, praise: false },
  { name: "won", won: true, lockups: 0, praise: true },
  { name: "skipped after 1 lockup", skip: true, lockups: 1, praise: true },
]) {
  const { ctx, page, errors } = await g.open("?ch=2", { width: 390, height: 844 });
  await page.evaluate(() => {
    const ss = window.__ss, n = ss.op;
    n.q.length = 0;
    n.cur = null;
    ss.resetTo("back");
    n.ctrl = true;
    ss.spotsNow().find((o) => o && o.id === "backd").f();
  });
  g.check(`Dish Rush, ${c.name}: it opens at the sink`, await waitPiece(page));
  await sleep(400);
  await inPiece(page, (cv, k) => ((cv.__pieceApi.state().lockups = k), 1), c.lockups);
  let left = "";
  if (c.skip) left = await inPiece(page, (cv) => (cv.__pieceApi.stop(), "skip"));
  else {
    await inPiece(page, (cv, won, k) => {
      const s = cv.__pieceApi.state();
      ((s.phase = "over"), (s.overT = 0), (s.result = { won, why: won ? "won" : "time", points: 10, dishes: 7, lockups: k, never: won && !k, timeLeft: 0 }), s.ev.push({ k: "over", won, why: won ? "won" : "time" }));
    }, c.won, c.lockups);
    // (the end card ignores taps for its first moment: tap until it closes)
    for (let i = 0; i < 80; i++) {
      await sleep(150);
      const at = await inPiece(page, (cv) => {
        const card = cv.__pieceApi.endCard();
        return card && card.back ? { x: card.back.x + card.back.w / 2, y: card.back.y + card.back.h / 2 } : null;
      });
      if (at) (await page.mouse.click(at.x, at.y), (left = "back"));
      if (left && !(await state(page)).up) break;
    }
    await sleep(200);
  }
  const said = await words(page),
    r = await state(page);
  g.check(`Dish Rush, ${c.name}: it closed`, !!left && !r.up, { left, r });
  g.check(`Dish Rush, ${c.name}: the chapter card counts ${c.lockups}`, r.caught === c.lockups, r);
  const praise = said.filter((t) => /SPOTLESS|washes FAST|goat did it/.test(t));
  g.check(`Dish Rush, ${c.name}: ${c.praise ? "the washing is praised" : "nobody praises the washing"}`, praise.length === (c.praise ? 3 : 0), said);
  for (let i = 0; i < 60 && !(await words(page)).some((t) => /my show/.test(t)); i++) await page.evaluate(() => (window.__ss.op.cur && ((window.__ss.op.bt = 1), window.__ss.opTap()), window.__ss.tick(0.05)));
  g.check(`Dish Rush, ${c.name}: the story goes on to Gloop's show`, (await words(page)).some((t) => /my show/.test(t)), await words(page));
  g.check(`Dish Rush, ${c.name}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}

// ---------- the pump bell ----------
{
  const { ctx, page, errors } = await g.open("?ch=2", { width: 390, height: 844 });
  await page.evaluate(() => ((window.__ss.op.q.length = 0), (window.__ss.op.cur = null), window.SSQ.beat("ch2-bell").open(() => (window.__bell = 1))));
  g.check("the pump bell opens", await waitPiece(page));
  await inPiece(page, (cv) => ((cv.__pb.S.stats.lockups = 2), 1));
  await sleep(400);
  await inPiece(page, (cv) => cv.__pieceApi.click("skip"));
  await sleep(200);
  const r = await state(page);
  g.check("a lockup at the pump bell counts on the chapter card", !r.up && r.caught === 2 && !r.tally.includes(NEVER), r);
  g.check("the pump bell: no page errors", errors.length === 0, errors);
  await ctx.close();
}
await g.finish("ch2-side-games");
