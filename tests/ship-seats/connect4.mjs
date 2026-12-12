// Stack Four (connect4). Squatch (red paw discs) is player 1 at the bottom edge; Mops (blue horn discs) is player 2 at the top edge.
// Per-player things: each animal with its name and piece chip, each disc (turned for its owner), the opening line (once at each
// edge), Mops's speech bubble (turned) and the end-card result (at both edges). The board, the gold drop slots and the buttons are shared.
export async function run(h) {
  const { page } = h;
  const st = () => page.evaluate(() => { const s = window.__game.getState(); return { screen: s.screen, mode: s.mode, turn: s.turn, busy: s.busy, board: s.board, result: s.result, cols: s.cols, boardTop: s.boardTop, cell: s.cell, buttons: s.buttons }; });
  const press = async (id) => { const b = (await st()).buttons.find((x) => x.id === id); await h.tap(b.x + b.w / 2, b.y + b.h / 2); };
  const fast = () => page.evaluate(() => { const T = window.__game._tuning; T.endCardDelayMs = 300; T.endCardTapGuardMs = 100; T.mopsThinkMs = [100, 150]; T.gravity = 400; });
  const byId = (s, id) => s && s.items.find((i) => i.id === id);
  const drop = async (col) => { const s = await st(); await h.tap(s.cols[col], s.boardTop + s.cell * 3); };
  const settle = () => h.until(() => !window.__game.getState().busy, 4000);

  // ---- VS MOPS ("1 PLAYER"): nothing is turned
  await fast();
  await press("vs");
  h.check("1 PLAYER starts", await h.until(() => window.__game.getState().screen === "play"));
  await h.sleep(400);
  await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1"] });
  await h.shot("vs");

  // ---- 2 PLAYERS
  await h.reopen(); await fast();
  await press("two");
  h.check("2 PLAYERS starts", await h.until(() => { const s = window.__game.getState(); return s.screen === "play" && s.mode === "two"; }));
  await h.sleep(400);
  let s = await h.seatRules("2 PLAYER, player 1's turn", { two: true, anyHalf: ["disc", "bubble"], must: ["animal-0", "animal-1", "banner-0", "banner-1"] });
  const m = byId(s, "animal-1"), q = byId(s, "animal-0");
  h.check("Mops stands on the top edge, turned 180", m && m.y < 60 && m.rot === 180, m);
  h.check("Squatch stands on the bottom edge, upright", q && q.y > h.H - 60 && q.rot === 0, q);
  h.check("the opening line is shown at both edges, the top one turned", byId(s, "banner-1").rot === 180 && byId(s, "banner-1").y < h.H / 2 && byId(s, "banner-0").rot === 0 && byId(s, "banner-0").y > h.H / 2);
  const L = await page.evaluate(() => { const l = window.__game._layout(); return { skipX: l.skip.x, boardTop: l.by, bh: l.bh, fig: l.fig, feetTop: l.feetTop, moX: l.moX }; });
  h.check("Mops (top-left) stays clear of SKIP / ? and of the board", L.moX + L.fig * 0.6 < 200 && L.feetTop + L.fig * 1.3 < L.boardTop);
  await h.shot("two-p1-turn");

  // player 1 drops in column 3 (tap at the column on the screen); a tap outside the board does nothing
  await h.tap(30, 120); await h.sleep(150);
  h.check("a tap off the board (on Mops's side) drops nothing", (await st()).board.every((x) => x === 0));
  await drop(3);
  h.check("player 1's tap drops a red paw disc in column 3", await h.until(() => window.__game.getState().board[3] === 1));
  h.check("then it is player 2's turn", await h.until(() => { const g = window.__game.getState(); return !g.busy && g.turn === 2; }, 4000));
  s = await h.seatRules("2 PLAYER, player 2's turn", { two: true, anyHalf: ["disc", "bubble"], must: ["disc-3"] });
  const d3 = byId(s, "disc-3"), st3 = await st();
  h.check("Squatch's disc is upright and sits in column 3, bottom row", d3 && d3.seat === 0 && d3.rot === 0 && Math.abs(d3.x - st3.cols[3]) < 3, d3);
  await h.shot("two-p2-turn");
  await drop(4);
  h.check("player 2's tap drops a blue horn disc in column 4", await h.until(() => window.__game.getState().board[4] === 2));
  await settle();
  s = await h.seatRules("2 PLAYER, player 1's turn again", { two: true, anyHalf: ["disc", "bubble"], must: ["disc-4"] });
  const d4 = byId(s, "disc-4");
  h.check("Mops's disc is turned 180 and sits in column 4", d4 && d4.seat === 1 && d4.rot === 180 && Math.abs(d4.x - st3.cols[4]) < 3, d4);
  // Squatch stacks column 3 (rows 0..3), Mops stacks column 4: Squatch wins with four in column 3
  for (const c of [3, 4, 3, 4, 3]) { await drop(c); await settle(); await h.sleep(60); }
  h.check("Squatch's four in a column ends the game", await h.until(() => window.__game.getState().result === "S", 4000), await st());
  h.check("the end card comes up", await h.until(() => window.__game.getState().screen === "over", 4000));
  await h.sleep(400);
  s = await h.seats();
  const res = s.items.filter((i) => i.id === "result");
  h.check("the end card shows the result at each edge: player 2's turned at the top, player 1's upright at the bottom", res.length === 2 && res.some((i) => i.seat === 1 && i.rot === 180 && i.y < h.H / 2) && res.some((i) => i.seat === 0 && i.rot === 0 && i.y > h.H / 2), res);
  await h.shot("two-end");
  await press("again");
  h.check("PLAY AGAIN (shared, in the middle) starts a new game", await h.until(() => { const g = window.__game.getState(); return g.screen === "play" && g.board.every((x) => x === 0); }, 3000));
}
