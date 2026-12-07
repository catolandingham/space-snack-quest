/**
 * THE RETIRED OLD MOP-OFF (mopoff-game.js), opened with ?mopoff=1: the swipe-to-clean one is the default since Brian
 * 2026-11-30 (tests/mopoff-v2.mjs). Kept while the old one can still be opened for comparing.
 * Fix 51 (round 9, Brian 2026-11-28): the Mop-Off is a full-screen cutaway of a zoomed part of the bay (mopoff-game.js),
 * with the "Power wash" prototype's rules he chose.
 *   Rules, without a browser: the robots finish early (about 15 s) at about 70% and stop; sticky cells stay half done
 *   after their one pass; hard cells count double; his sticky spot takes two layers; a finished hard spot pops "+2";
 *   a clean region rings; the line is a wall; the clock ticks in the last 5 s and ends at 0; 100% ends it early.
 *   In the game (375 and 1100 wide): after "ROBOT SIDE. GOAT SIDE." the cutaway opens and waits for a tap (the clock
 *   does not move); a tap starts it; the robots celebrate with the chant; it ends with the result card; a tap goes
 *   back to the room and the buzzer lines; ↺ and a chapter reset close it.
 *   node tests/mopoff-cutaway.mjs
 */
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const MG = await import(join(root, "src", "modules", "mopoff-game.js"));
const { ESCAPE_LINES } = await import(join(root, "src", "modules", "escape-lines.js"));
const W = Object.fromEntries(ESCAPE_LINES.map((l) => [l.id, l.text]));
const G = MG.MOPOFF_GAME,
  COLS = G.W / G.cell;
const g = await startGame({ port: 9963, name: "mopoff-cutaway" });

// ---------- the rules ----------
{
  const S = MG.newContest();
  const ready = (MG.contestStep(S, 1), S.t);
  MG.contestStart(S);
  let doneAt = null;
  const evs = [];
  for (let i = 0; i < 45 * 30 && S.phase === "play"; i++) {
    const ev = MG.contestStep(S, 1 / 30);
    evs.push(...ev);
    ev.includes("robots-done") && (doneAt = S.t);
  }
  const stickyHalf = S.d.filter((v, k) => S.w[k] === G.hardWeight && (k % COLS) * G.cell < G.line && v === 1).length;
  g.check("before the first tap the clock does not move", ready === 0, ready);
  g.check("the robots finish early (10 to 16 s) and stop", doneAt > 10 && doneAt < 16 && S.robots.every((r) => r.done), doneAt);
  g.check("the robots' one pass leaves about 70% (62 to 75)", S.result.robots >= 62 && S.result.robots <= 75, S.result);
  g.check("their one pass leaves the sticky spots half done", stickyHalf > 20, stickyHalf);
  g.check("the clock runs out at 45 s: the buzzer; it ticked the last 5 seconds", S.phase === "over" && Math.abs(S.result.at - 45) < 0.1 && evs.filter((e) => e === "tick").length === 5 && evs.includes("buzzer"), { at: S.result.at, ticks: evs.filter((e) => e === "tick").length });
  g.check("standing still he loses: ROBOTS WIN", S.result.win === false && S.result.mops < 5, S.result);
  g.check("after the buzzer a tap may close the card only after a moment", !MG.contestOverStep(S, 0.2) && MG.contestOverStep(S, 2), S.overAt);
}
{
  // hard cells count double; a sticky one takes two layers; a finished hard spot pops +2; a region rings
  const S = MG.newContest();
  MG.contestStart(S);
  const goat = (k) => (k % COLS) * G.cell >= G.line;
  const hardK = S.d.findIndex((v, k) => goat(k) && S.w[k] === G.hardWeight);
  const plainK = S.d.findIndex((v, k) => goat(k) && S.w[k] === 1);
  g.check("a hard cell starts with two layers and counts double", S.d[hardK] === 2 && S.w[hardK] === 2 && S.d[plainK] === 1 && S.w[plainK] === 1);
  // clean all of one goat spot by hand
  const si = S.spot[hardK];
  S.d.forEach((v, k) => S.spot[k] === si && (S.d[k] = 0));
  const ev = MG.contestStep(S, 1 / 30);
  g.check("finishing a hard spot pops +2 (its chime)", ev.includes("plus2") && S.pops.length === 1, ev);
  // one region clean rings
  const R = S.regions[0];
  S.d.forEach((v, k) => {
    const x = (k % COLS) * G.cell + 5,
      y = Math.floor(k / COLS) * G.cell + 5;
    x >= R.x0 && x < R.x1 && y >= R.y0 && y < R.y1 && (S.d[k] = 0);
  });
  g.check("a clean region of his side rings", MG.contestStep(S, 1 / 30).includes("ring"));
  // the line is a wall
  MG.contestAim(S, 100, 200);
  let bump = false;
  for (let i = 0; i < 90; i++) MG.contestStep(S, 1 / 30).includes("bump") && (bump = true);
  g.check("the line is a wall: he stops on his side, and it flashes", S.mops.x >= G.line + 20 && bump, S.mops);
  // 100% ends it at once
  const U = MG.newContest();
  MG.contestStart(U);
  U.d.forEach((v, k) => goat(k) && (U.d[k] = 0));
  const e2 = MG.contestStep(U, 1 / 30);
  g.check("all of his side clean ends it at once: MOPS WINS!", U.phase === "over" && U.result.mops === 100 && U.result.win && e2.includes("buzzer") && U.result.at < 1, U.result);
  g.check("the result words are Brian's (approved)", ["result-mops", "result-robots", "score-mops", "score-robots"].every((id) => ESCAPE_LINES.find((l) => l.id === id).status === "approved"));
}

// ---------- in the game ----------
for (const [name, vp] of [["375", { width: 375, height: 812, isMobile: true, hasTouch: true }], ["1100", { width: 1100, height: 800 }]]) {
  const { page, ctx, errors } = await g.open("?ch=1&mopoff=1", vp);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(
    ({ W }) => {
      const ss = window.__ss,
        n = ss.op,
        B = window.SSQ.beat("ch1-escape"),
        S = () => n.ch1Escape,
        say = () => (n.cur && n.cur.k === "bub" ? n.cur.b.text : (n.cur && n.cur.text) || "");
      const out = {};
      ((n.q = []), (n.cur = null), (n.ch1Day2 = true), B.jump("mop"));
      // the patches are done: the robots come in
      S().floor.calm = S().floor.calm.map(() => 1);
      for (let i = 0; i < 300 && say() !== W["robot-sides"]; i++) ss.tick(1 / 30);
      out.sides = say();
      for (let i = 0; i < 200 && S().step !== "mopoff"; i++) (ss.tick(1 / 30), n.cur && ((n.bt = 1), ss.opTap()));
      for (let i = 0; i < 3; i++) ss.tick(1 / 30);
      const v = () => document.querySelector('canvas[aria-label="Mop-Off"]');
      out.open = !!v();
      let m = B.mopoff();
      out.ready = { phase: m && m.phase, t: m && m.t };
      for (let i = 0; i < 60; i++) ss.tick(1 / 30);
      out.ready.after = B.mopoff().t;
      // a tap starts it
      m = B.mopoff();
      B.mopoffTap("down", m.mops.x, m.mops.y);
      B.mopoffTap("up", m.mops.x, m.mops.y);
      for (let i = 0; i < 30; i++) ss.tick(1 / 30);
      out.started = B.mopoff().phase === "play" && B.mopoff().t > 0.9;
      // a finger on the dirt: he walks there
      m = B.mopoff();
      const from = { ...S().game.mops };
      B.mopoffTap("down", m.dirty.x, m.dirty.y);
      for (let i = 0; i < 20; i++) ss.tick(1 / 30);
      out.walked = Math.hypot(S().game.mops.x - from.x, S().game.mops.y - from.y) > 10;
      // the robots finish and celebrate: the chant
      for (let i = 0; i < 30 * 20 && S().game.robotsDoneAt == null; i++) ss.tick(1 / 30);
      out.doneAt = S().game.robotsDoneAt;
      // clean all of his side: it ends at once
      S().game.d.forEach((x, k) => (k % 80) * 10 >= 400 && (S().game.d[k] = 0));
      ss.tick(1 / 30);
      out.over = B.mopoff().phase;
      out.result = B.mopoff().result;
      out.closesNow = B.mopoff().closes;
      B.mopoffTap("down", 10, 400);
      out.stillOpen = !!v();
      for (let i = 0; i < 60; i++) ss.tick(1 / 30);
      out.closes = B.mopoff().closes;
      B.mopoffTap("down", 200, 400);
      ss.tick(1 / 30);
      out.closed = !v() && S().step === "buzzer";
      // the buzzer lines (no "GOAT: STILL NOT DONE." when all of his side is clean)
      const said = [];
      for (let i = 0; i < 600 && S().step === "buzzer"; i++) (ss.tick(1 / 30), say() && said[said.length - 1] !== say() && said.push(say()), i % 10 === 0 && n.cur && ((n.bt = 1), ss.opTap()));
      out.said = said.slice(0, 2);
      out.roomClean = Object.values(S().floor.dirt).every((d) => d === 0);
      // ↺ in the cutaway: a fresh contest that waits again
      ((n.q = []), (n.cur = null), B.jump("mopoff"));
      ss.tick(1 / 30);
      m = B.mopoff();
      B.mopoffTap("down", m.mops.x, m.mops.y);
      for (let i = 0; i < 60; i++) ss.tick(1 / 30);
      B.jump("mopoff");
      ss.tick(1 / 30);
      out.restart = { phase: B.mopoff().phase, t: B.mopoff().t, open: !!v() };
      // a chapter reset closes it
      window.SSQ.engine().resetChapter();
      ss.tick(1 / 30);
      out.reset = !v();
      return out;
    },
    { W },
  );
  g.check(`${name}: after "ROBOT SIDE. GOAT SIDE." the full-screen cutaway opens`, r.sides === W["robot-sides"] && r.open, r);
  g.check(`${name}: it waits for a tap (the clock does not move)`, r.ready.phase === "ready" && r.ready.t === 0 && r.ready.after === 0, r.ready);
  g.check(`${name}: a tap starts the clock; a finger on the floor walks him there`, r.started && r.walked, r);
  g.check(`${name}: the robots finish early`, r.doneAt > 10 && r.doneAt < 16, r.doneAt);
  g.check(`${name}: all of his side clean ends it at once with MOPS WINS!`, r.over === "over" && r.result.win && r.result.mops === 100, r.result);
  g.check(`${name}: the card stays for a moment (an early tap does nothing), then a tap goes back to the room`, !r.closesNow && r.stillOpen && r.closes && r.closed, r);
  g.check(`${name}: the buzzer lines, without "GOAT: STILL NOT DONE." when his side is all clean`, r.said[0] === W["robot-time"] && r.said[1] === W["robot-hq"], r.said);
  g.check(`${name}: the room's floor shows his side clean`, r.roomClean);
  g.check(`${name}: ↺ gives a fresh contest that waits for a tap`, r.restart.phase === "ready" && r.restart.t === 0 && r.restart.open, r.restart);
  g.check(`${name}: a chapter reset closes the cutaway`, r.reset);
  // the drawing: one frame of the view, with the scores, the clock and the chant
  const d = await page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-escape");
    ((n.q = []), (n.cur = null), (n.ch1Day2 = true), B.jump("mopoff"));
    ss.tick(1 / 30);
    const m = B.mopoff();
    B.mopoffTap("down", m.mops.x, m.mops.y);
    for (let i = 0; i < 30 * 36; i++) ss.tick(1 / 30);
    return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res({ drew: B.debug().mopDrew, m: B.mopoff() }))));
  });
  g.check(`${name}: drawn: the zoomed bay, ROBOTS and MOPS scores, a big countdown that is red near the end`, d.drew && d.drew.bay && d.drew.scores && d.drew.clock.n <= 10 && d.drew.clock.red, d.drew);
  g.check(`${name}: the robots celebrate with their chant`, d.drew && !!d.drew.chant, d.drew && d.drew.chant);
  g.check(`${name}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await g.finish("mopoff-cutaway");
