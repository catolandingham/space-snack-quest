// Dots and Boxes. Squatch (player 1, bottom edge) and Mops (player 2, top edge) each have their animal and score at their own edge,
// the board between them; a box shows its owner's mark the right way up for its owner; the end card shows each player's result at their end.
export async function run(h) {
  const { page } = h;
  const dbg = (fn, arg) => page.evaluate(fn, arg);
  const btns = () => dbg(() => window.__game.debug.buttons());
  const st = () => dbg(() => window.__game.debug.state());
  const lay = () => dbg(() => { const l = window.__game.debug.layout(); return { by: l.by, bs: l.bs, gh: l.gh, fig: l.fig, two: l.two }; });
  const press = async (id) => { const b = (await btns()).find((x) => x.id === id); await h.tap(b.x + b.w / 2, b.y + b.h / 2); };
  const mid = (l) => dbg((i) => window.__game.debug.lineMid(i), l);
  const drawnCount = (s) => s.drawn.filter(Boolean).length;
  const freeLines = (s) => s.drawn.map((d, i) => (d ? -1 : i)).filter((i) => i >= 0);
  const tapLine = async (l) => { const p = await mid(l); await h.tap(p.x, p.y); };
  const byId = (s, id) => s && s.items.find((i) => i.id === id);

  // VS MOPS: nothing is turned
  await press("ai");
  h.check("VS MOPS starts", await h.until(() => window.__game.debug.state().phase === "play" && window.__game.debug.state().mode === "ai"));
  await h.sleep(200);
  await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1", "score-0", "score-1"] });
  await h.shot("vs");

  // 2 PLAYERS
  await h.reopen();
  await press("two");
  h.check("2 PLAYERS starts", await h.until(() => window.__game.debug.state().phase === "play" && window.__game.debug.state().mode === "two"));
  await h.sleep(250);
  const s = await h.seatRules("2 PLAYER, player 1's turn", { two: true, anyHalf: ["box", "bubble"], must: ["animal-0", "animal-1", "score-0", "score-1"] });
  const L = await lay();
  const bs = await btns();
  const skip = bs.find((b) => b.id === "skip"), help = bs.find((b) => b.id === "help");
  const a1 = byId(s, "animal-1"), a0 = byId(s, "animal-0");
  h.check("Mops stands on the top edge at the left, turned 180", a1 && a1.y < 120 && a1.x < 200 && a1.rot === 180, a1);
  h.check("Squatch stands on the bottom edge, not turned", a0 && a0.y > h.H - 120 && a0.rot === 0, a0);
  h.check("the top group clears SKIP and the ? button", a1 && skip && help && a1.x + 95 < help.x && a1.x + 95 < skip.x, { a1, help, skip });
  h.check("neither group overlaps the board", a1 && a0 && a1.y + L.gh / 2 < L.by && a0.y - L.gh / 2 > L.by + L.bs, { L, a1, a0 });
  await h.shot("two-p1-turn");

  // player 1 draws a line by tapping where it is drawn (no box, so the turn passes)
  let state = await st();
  h.check("it is player 1's turn (Squatch)", state.turn === 1, state.turn);
  const first = 0;
  await tapLine(first);
  h.check("player 1's tap draws the line", await h.until(() => window.__game.debug.state().drawn.filter(Boolean).length === 1));
  state = await st();
  h.check("the line is Squatch's and the turn passed to Mops", state.drawn[first] === 1 && state.turn === 2, { d: state.drawn[first], t: state.turn });
  await h.sleep(300);
  const s2 = await h.seatRules("2 PLAYER, player 2's turn", { two: true, anyHalf: ["box", "bubble"], must: ["animal-0", "animal-1", "score-0", "score-1"] });
  await h.shot("two-p2-turn");

  // a tap on player 2's animal does nothing; a tap on a free line draws it for Mops
  const g1 = byId(s2, "animal-1");
  await h.tap(g1.x, g1.y);
  await h.sleep(200);
  h.check("a tap on the animal does nothing", drawnCount(await st()) === 1);
  const second = freeLines(state)[0];
  await tapLine(second);
  h.check("player 2's tap draws the line", await h.until(() => window.__game.debug.state().drawn.filter(Boolean).length === 2));
  state = await st();
  h.check("the line is Mops's and the turn passed back to Squatch", state.drawn[second] === 2 && state.turn === 1, { d: state.drawn[second], t: state.turn });

  // play the whole game by tapping lines; look at the speech bubble and the AGAIN float whenever they show
  const seen = [];
  for (let guard = 0; guard < 60; guard++) {
    state = await st();
    if (state.phase !== "play") break;
    const f = freeLines(state);
    if (!f.length) break;
    await tapLine(f[0]);
    const sx = await h.seats();
    for (const i of sx.items) if (i.id === "bubble" || i.id === "float") seen.push(i);
  }
  h.check("the game reaches the end card", await h.until(() => window.__game.debug.state().phase === "over", 6000), await st());
  await h.sleep(500);
  const fin = await st();
  const e = await h.seats();
  const boxes = e.items.filter((i) => /^box-/.test(i.id));
  h.check("every box shows its owner's mark: Mops's turned 180 and in the top, Squatch's upright", boxes.length === 16 && boxes.filter((i) => i.seat === 1).every((i) => i.rot === 180) && boxes.filter((i) => i.seat === 0).every((i) => i.rot === 0) && boxes.filter((i) => i.seat === 1).length === fin.score[2] && boxes.filter((i) => i.seat === 0).length === fin.score[1], { n: boxes.length, score: fin.score });
  h.check("bubble and AGAIN floats seen during the game faced the right way (seat 1 = turned 180, seat 0 = upright)", seen.every((i) => (i.id === "bubble" ? i.seat === 1 && i.rot === 180 : i.seat === 1 ? i.rot === 180 : i.rot === 0)), seen.slice(0, 4));
  const res = e.items.filter((i) => i.id === "result");
  h.check("the end card shows a result at each edge: player 1's upright at the bottom, player 2's turned at the top", res.length === 2 && res.some((i) => i.seat === 1 && i.rot === 180 && i.y < h.H / 2) && res.some((i) => i.seat === 0 && i.rot === 0 && i.y > h.H / 2), res);
  const b2 = await btns();
  const again = b2.find((b) => b.id === "again");
  const ry = res.map((i) => i.y);
  h.check("the buttons sit between the two results", again && again.y > Math.min(...ry) && again.y + again.h < Math.max(...ry), { again, ry });
  await h.shot("two-end");
  await press("again");
  h.check("PLAY AGAIN starts a new game", await h.until(() => window.__game.debug.state().phase === "play" && window.__game.debug.state().free === 40));
}
