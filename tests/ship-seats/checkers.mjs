// Checkers. Squatch (player 1, brown pieces, bottom edge) and Mops (player 2, white pieces, top edge). The squares are shared, so the board
// stays; Mops's animal, speech and pieces (horn mark and crown) are turned 180 for the player at the top; each end of the end card shows
// the result for that player. Taps stay at the drawn squares.
export async function run(h) {
  const { page } = h;
  const S = () => page.evaluate(() => { const s = window.__game._S; return { screen: s.screen, mode: s.mode, turn: s.turn, board: s.board.slice(), selected: s.selected, busy: s.busy, anims: s.anims.length, legal: s.legal.map((m) => m.path.slice()), result: s.result ? { winner: s.result.winner } : null }; });
  const cell = (i) => page.evaluate((k) => window.__game._cellXY(k), i);
  const btn = (id) => page.evaluate((k) => { const b = window.__game._S.buttons.find((x) => x.id === k); return b && { x: b.x, y: b.y, w: b.w, h: b.h }; }, id);
  const press = async (id) => { const b = await btn(id); await h.tap(b.x + b.w / 2, b.y + b.h / 2); };
  const tapCell = async (i) => { const p = await cell(i); await h.tap(p.x, p.y); };
  const idle = (turn) => h.until((t) => { const s = window.__game._S; return s.screen === "play" && s.turn === t && !s.busy && !s.anims.length; }, 6000, turn);
  const byId = (s, id) => s && s.items.find((i) => i.id === id);

  // VS MOPS: nothing is turned
  await press("mode-mops");
  h.check("VS MOPS starts", await h.until(() => window.__game._S.screen === "play" && window.__game._S.mode === "mops"));
  await h.sleep(200);
  await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1", "piece-1"] });
  await h.shot("vs");

  // 2 PLAYERS
  await h.reopen();
  await press("mode-two");
  h.check("2 PLAYERS starts", await h.until(() => window.__game._S.screen === "play" && window.__game._S.mode === "two"));
  await idle(1);
  await h.sleep(200);
  const s = await h.seatRules("2 PLAYER, player 1's turn", { two: true, anyHalf: ["piece", "bubble"], must: ["animal-0", "animal-1"] });
  const a1 = byId(s, "animal-1"), a0 = byId(s, "animal-0");
  h.check("Mops stands on the top edge, turned 180", a1 && a1.y < 60 && a1.rot === 180, a1);
  h.check("Squatch stands on the bottom edge, not turned", a0 && a0.y > h.H - 60 && a0.rot === 0, a0);
  const pieces = s.items.filter((i) => /^piece-/.test(i.id));
  h.check("24 pieces: Mops's 12 turned 180, Squatch's 12 upright", pieces.length === 24 && pieces.filter((i) => i.seat === 1).length === 12 && pieces.filter((i) => i.seat === 1).every((i) => i.rot === 180) && pieces.filter((i) => i.seat === 0).every((i) => i.rot === 0), { n: pieces.length });
  const lay = await page.evaluate(() => { const l = window.__game._L(); return { by: l.by, bs: l.bs, skip: l.skip }; });
  h.check("Mops (turned) stays above the board and clear of SKIP and ?", a1.y + 175 < lay.by + 40 && a1.x + 95 < lay.skip.x - 52, { a1, lay });
  await h.shot("two-p1-turn");

  // player 1 moves a piece by tapping where it is drawn
  let st = await S();
  h.check("it is Squatch's turn", st.turn === 1, st.turn);
  const m1 = st.legal[0];
  await tapCell(m1[0]);
  h.check("tapping Squatch's own piece selects it", await h.until((i) => window.__game._S.selected === i, 3000, m1[0]));
  await tapCell(m1[1]);
  h.check("tapping the target square moves it and the turn passes to Mops", await h.until(() => window.__game._S.turn === -1 && window.__game._S.screen === "play", 6000));
  st = await S();
  h.check("the board changed: the piece is on its target square", st.board[m1[1]] === 1 && st.board[m1[0]] === 0, { from: st.board[m1[0]], to: st.board[m1[1]] });
  await idle(-1);
  await h.sleep(200);
  await h.seatRules("2 PLAYER, player 2's turn", { two: true, anyHalf: ["piece", "bubble"], must: ["animal-0", "animal-1"] });
  await h.shot("two-p2-turn");

  // a tap on one of Squatch's pieces during Mops's turn does nothing; then Mops moves by tapping where his piece is drawn
  st = await S();
  const squatchPiece = st.board.findIndex((v) => v > 0);
  const before = st.board.join(",");
  await tapCell(squatchPiece);
  await h.sleep(250);
  const st2 = await S();
  h.check("a tap on the other player's piece does nothing", st2.board.join(",") === before && st2.selected === -1 && st2.turn === -1, { sel: st2.selected, turn: st2.turn });
  const m2 = st.legal[0];
  await tapCell(m2[0]);
  h.check("tapping Mops's own piece selects it", await h.until((i) => window.__game._S.selected === i, 3000, m2[0]));
  await tapCell(m2[1]);
  h.check("tapping the target square moves it and the turn passes back to Squatch", await h.until(() => window.__game._S.turn === 1 && window.__game._S.screen === "play", 6000));
  st = await S();
  h.check("Mops's piece is on its target square", st.board[m2[1]] === -1 && st.board[m2[0]] === 0, { to: st.board[m2[1]] });

  // kings: the crown and the mark turn with their owner's piece
  await page.evaluate(() => { const b = new Array(64).fill(0); b[42] = 2; b[1] = 1; b[21] = -2; b[62] = -1; window.__game._setBoard(b, 1); });
  await h.sleep(300);
  const k = await h.seats();
  const kp = (id) => byId(k, id);
  h.check("a Squatch king is upright, a Mops king is turned 180", kp("piece-42") && kp("piece-42").rot === 0 && kp("piece-21") && kp("piece-21").rot === 180, { a: kp("piece-42"), b: kp("piece-21") });
  await h.shot("two-kings");

  // end card: Squatch captures Mops's last piece by tapping (35 is jumped from 42, landing on 28)
  await page.evaluate(() => { const b = new Array(64).fill(0); b[42] = 1; b[35] = -1; window.__game._setBoard(b, 1); });
  await idle(1);
  await tapCell(42);
  h.check("the winning piece is selected", await h.until(() => window.__game._S.selected === 42, 3000));
  await tapCell(28);
  h.check("the capture ends the game with the end card", await h.until(() => window.__game._S.screen === "end", 8000), await S());
  await h.sleep(300);
  const e = await h.seats();
  const res = e.items.filter((i) => i.id === "result");
  h.check("the end card shows a result at each edge: player 1's upright at the bottom, player 2's turned at the top", res.length === 2 && res.some((i) => i.seat === 1 && i.rot === 180 && i.y < h.H / 2) && res.some((i) => i.seat === 0 && i.rot === 0 && i.y > h.H / 2), res);
  const again = await btn("again"), back = await btn("back"), ry = res.map((i) => i.y);
  h.check("the buttons sit between the two results", again && back && again.y > Math.min(...ry) && back.y + back.h < Math.max(...ry), { again, back, ry });
  await h.shot("two-end");
  await h.sleep(900);
  await press("again");
  h.check("PLAY AGAIN starts a new game", await h.until(() => window.__game._S.screen === "play"));

  // and Mops wins the same way: his piece at 28 jumps Squatch's at 35, landing on 42
  await page.evaluate(() => { const b = new Array(64).fill(0); b[28] = -1; b[35] = 1; window.__game._setBoard(b, -1); });
  await idle(-1);
  await tapCell(28);
  h.check("Mops's winning piece is selected", await h.until(() => window.__game._S.selected === 28, 3000));
  await tapCell(42);
  h.check("Mops's capture ends the game with the end card, Mops the winner", await h.until(() => window.__game._S.screen === "end" && window.__game._S.result.winner === -1, 8000), await S());
  await h.sleep(300);
  await h.shot("two-end-mops");
}
