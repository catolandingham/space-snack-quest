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
  const L = await page.evaluate(() => { const l = window.__game._layout(); return { boardTop: l.by, boardBottom: l.by + l.bh, bx: l.bx, bw: l.bw, fig: l.fig, feetY: l.feetY, sqX: l.sqX, moX: l.moX, nameY: l.nameY, floorTop: l.floorTop }; });
  const box = (x) => ({ x0: x - L.fig * 0.4, x1: x + L.fig * 0.4, y0: L.feetY - L.fig * 1.17, y1: L.feetY + 28 });
  const sq = box(L.sqX), mo = box(L.moX);
  h.check("Squatch's feet are below the board's bottom edge", q && q.y > L.boardBottom && sq.y0 > L.boardBottom, { q, L });
  h.check("Mops's feet are below the board's bottom edge, upright", m && m.y > L.boardBottom && mo.y0 > L.boardBottom && m.rot === 0, { m, L });
  h.check("Squatch is on the left and Mops on the right, and they do not overlap", L.sqX < L.moX && sq.x1 < mo.x0, { sq, mo });
  // the drawn feet: the lowest painted row of each figure, measured from the page's own drawing calls at this size
  const feet = await page.evaluate((fig) => {
    const low = (fn) => { const cv = document.createElement("canvas"); cv.width = 500; cv.height = 500; const c = cv.getContext("2d"); fn(c, 250, 300, fig, "idle"); const d = c.getImageData(0, 0, 500, 500).data; let lo = 0; for (let y = 0; y < 500; y++) for (let x = 0; x < 500; x++) if (d[(y * 500 + x) * 4 + 3] > 20) lo = y; return lo - 300; };
    const nameW = (t) => { const c = document.createElement("canvas").getContext("2d"); c.font = "bold 15px sans-serif"; return c.measureText(t).width; };
    return { sq: low(drawSquatch), mo: low(drawMops), sqName: nameW("SQUATCH"), moName: nameW("MOPS") };
  }, L.fig);
  const sqSole = L.feetY + feet.sq + L.fig * 0.017, moSole = L.feetY + feet.mo;   // (Squatch is drawn lowered by 0.017 of his height in 2 PLAYERS)
  h.check("both figures' feet are on one line (within 2 px)", Math.abs(sqSole - moSole) <= 2, { sqSole, moSole });
  h.check("the floor band's top edge is level with the feet", Math.abs(L.floorTop - Math.max(sqSole, moSole)) <= 3, { floorTop: L.floorTop, sqSole, moSole });
  const nameBox = (x, w) => ({ x0: x - w / 2 - 2, x1: x + w / 2 + 2, y0: L.nameY - 8, y1: L.nameY + 8 });
  const chipBox = (x, dir) => { const r = Math.max(14, L.fig * 0.12), cx = x + dir * L.fig * 0.5 * 0.78, cy = L.feetY - L.fig * 0.1; return { x0: cx - r, x1: cx + r, y0: cy - r, y1: cy + r }; };
  const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const sqFig = { x0: L.sqX - L.fig * 0.5, x1: L.sqX + L.fig * 0.5, y0: L.feetY - L.fig * 1.2, y1: sqSole }, moFig = { x0: L.moX - L.fig * 0.8, x1: L.moX + L.fig * 0.6, y0: L.feetY - L.fig * 1.3, y1: moSole };
  h.check("Squatch's name touches neither his figure nor his piece chip", !hit(nameBox(L.sqX, feet.sqName), sqFig) && !hit(nameBox(L.sqX, feet.sqName), chipBox(L.sqX, 1)));
  h.check("Mops's name touches neither his figure nor his piece chip", !hit(nameBox(L.moX, feet.moName), moFig) && !hit(nameBox(L.moX, feet.moName), chipBox(L.moX, -1)));
  h.check("the names sit on the floor band, on the screen", L.nameY - 8 >= L.floorTop && L.nameY + 8 <= h.H, L);
  const gapUnder = L.feetY - L.fig * 1.17 - L.boardBottom;
  h.check("the gap between the board's bottom and the figures' tops is 129 px: room for the tallest bubble (78 px) with its tail and name tag, and no more", gapUnder >= 125 && gapUnder <= 132, gapUnder);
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
