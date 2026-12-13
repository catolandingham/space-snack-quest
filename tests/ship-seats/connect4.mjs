// Stack Four (connect4). Squatch (red paw discs) is player 1 and Mops (blue horn discs) player 2. In 2 PLAYERS both stand below the board, upright.
// Nothing is turned (Brian, 2026-12-13: it is an upright rack, both players see it from the same side).
export async function run(h) {
  const { page } = h;
  const st = () => page.evaluate(() => { const s = window.__game.getState(); return { screen: s.screen, mode: s.mode, turn: s.turn, busy: s.busy, board: s.board, result: s.result, cols: s.cols, boardTop: s.boardTop, cell: s.cell, buttons: s.buttons }; });
  const press = async (id) => { const b = (await st()).buttons.find((x) => x.id === id); await h.tap(b.x + b.w / 2, b.y + b.h / 2); };
  const fast = () => page.evaluate(() => { const T = window.__game._tuning; T.endCardDelayMs = 300; T.endCardTapGuardMs = 100; T.mopsThinkMs = [100, 150]; T.gravity = 400; });
  const byId = (s, id) => s && s.items.find((i) => i.id === id);
  const drop = async (col) => { const s = await st(); await h.tap(s.cols[col], s.boardTop + s.cell * 3); };
  const settle = () => h.until(() => !window.__game.getState().busy, 4000);

  // ---- VS MOPS: nothing is turned
  await fast();
  await press("vs");
  h.check("VS MOPS starts", await h.until(() => window.__game.getState().screen === "play"));
  await h.sleep(400);
  await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1"] });
  await h.shot("vs");

  // ---- 2 PLAYERS
  await h.reopen(); await fast();
  await press("two");
  h.check("2 PLAYERS starts", await h.until(() => { const s = window.__game.getState(); return s.screen === "play" && s.mode === "two"; }));
  await h.sleep(400);
  // Stack Four is an upright rack: both players look at it from the same side, so nothing is turned and both figures are below the board.
  const oneSide = async (label, must) => {
    const s = await h.seats();
    h.check(`${label}: the page says it is in 2 PLAYER mode`, s && s.two === true, s && s.two);
    for (const id of must) h.check(`${label}: reports "${id}"`, s.items.some((i) => i.id === id), s.items.map((i) => i.id));
    h.check(`${label}: every recorded item has rot 0 (${s.items.length} items)`, s.items.length > 0 && s.items.every((i) => i.rot === 0), s.items.filter((i) => i.rot !== 0));
    return s;
  };
  let s = await oneSide("2 PLAYER, player 1's turn", ["animal-0", "animal-1"]);
  const m = byId(s, "animal-1"), q = byId(s, "animal-0");
  const L = await page.evaluate(() => { const l = window.__game._layout(); return { boardTop: l.by, boardBottom: l.by + l.bh, bx: l.bx, bw: l.bw, fig: l.fig, feetY: l.feetY, sqX: l.sqX, moX: l.moX }; });
  const box = (x) => ({ x0: x - L.fig * 0.4, x1: x + L.fig * 0.4, y0: L.feetY - L.fig * 1.17, y1: L.feetY + 28 });
  const sq = box(L.sqX), mo = box(L.moX);
  h.check("Squatch's feet are below the board's bottom edge", q && q.y > L.boardBottom && sq.y0 > L.boardBottom, { q, L });
  h.check("Mops's feet are below the board's bottom edge, upright", m && m.y > L.boardBottom && mo.y0 > L.boardBottom && m.rot === 0, { m, L });
  h.check("Squatch is on the left and Mops on the right, and they do not overlap", L.sqX < L.moX && sq.x1 < mo.x0, { sq, mo });
  h.check("both figures fit on the screen", sq.y1 <= h.H && mo.y1 <= h.H && sq.x0 >= 0 && mo.x1 <= h.W, { sq, mo });
  h.check("the board is clear of the top buttons' row and on the screen", L.boardTop > 70 && L.boardBottom < sq.y0, L);
  await h.shot("two-p1-turn");

  // player 1 drops in column 3 (tap at the column on the screen); a tap outside the board does nothing
  await h.tap(L.moX, L.feetY - 40); await h.sleep(150);
  h.check("a tap off the board (on Mops, below it) drops nothing", (await st()).board.every((x) => x === 0));
  await drop(3);
  h.check("player 1's tap drops a red paw disc in column 3", await h.until(() => window.__game.getState().board[3] === 1));
  h.check("then it is player 2's turn", await h.until(() => { const g = window.__game.getState(); return !g.busy && g.turn === 2; }, 4000));
  s = await oneSide("2 PLAYER, player 2's turn", ["disc-3"]);
  const d3 = byId(s, "disc-3"), st3 = await st();
  h.check("Squatch's disc is upright and sits in column 3, bottom row", d3 && d3.rot === 0 && Math.abs(d3.x - st3.cols[3]) < 3, d3);
  await h.shot("two-p2-turn");
  await drop(4);
  h.check("player 2's tap drops a blue horn disc in column 4", await h.until(() => window.__game.getState().board[4] === 2));
  await settle();
  s = await oneSide("2 PLAYER, player 1's turn again", ["disc-4"]);
  const d4 = byId(s, "disc-4");
  h.check("Mops's disc is upright and sits in column 4", d4 && d4.rot === 0 && Math.abs(d4.x - st3.cols[4]) < 3, d4);
  // Squatch stacks column 3 (rows 0..3), Mops stacks column 4: Squatch wins with four in column 3
  for (const c of [3, 4, 3, 4, 3]) { await drop(c); await settle(); await h.sleep(60); }
  h.check("Squatch's four in a column ends the game", await h.until(() => window.__game.getState().result === "S", 4000), await st());
  h.check("the end card comes up", await h.until(() => window.__game.getState().screen === "over", 4000));
  await h.sleep(400);
  s = await h.seats();
  const res = s.items.filter((i) => i.id === "result");
  h.check("the end card shows the result once, upright", res.length === 1 && res[0].rot === 0, res);
  h.check("on the end card every recorded item still has rot 0", s.items.every((i) => i.rot === 0), s.items.filter((i) => i.rot !== 0));
  await h.shot("two-end");
  await press("again");
  h.check("PLAY AGAIN (shared, in the middle) starts a new game", await h.until(() => { const g = window.__game.getState(); return g.screen === "play" && g.board.every((x) => x === 0); }, 3000));
}
