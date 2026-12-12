// Tic-tac-toe. Squatch (paws) is player 1 at the bottom edge; Mops (horns) is player 2 at the top edge. The board is shared.
// Per-player things: each animal (and its turn arrow), each mark (turned for the player who owns it), the end-card result
// (shown at both edges), Mops's speech bubble (turned), and in Big the ALL BOARDS button (at the edge of whoever's turn it is).
export async function run(h) {
  const { page } = h;
  const info = () => page.evaluate(() => { const d = window.__game.debug(); return { s: d.st.screen, mode: d.st.mode, turn: d.st.turn, board: d.st.board.slice(), zoom: d.st.zoom, variant: d.st.variant, bs: d.st.bs && d.st.bs.cells.slice(), bturn: d.st.bs && d.st.bs.turn, hits: d.hits.map((x) => ({ id: x.id, x: x.x, y: x.y, w: x.w, h: x.h })) }; });
  const hit = async (id) => { const i = await info(); return i.hits.find((x) => x.id === id); };
  const tapId = async (id) => { const b = await hit(id); if (!b) return false; await h.tap(b.x + b.w / 2, b.y + b.h / 2); return true; };
  const fast = () => page.evaluate(() => { const T = window.startShipGame.ai.TUNING; T.endCardDelayMs = 300; T.mopsThinkMin = 100; T.mopsThinkMax = 150; T.bigZoomDelayMs = 100; });
  const centre = (b) => [b.x + b.w / 2, b.y + b.h / 2];
  const byId = (s, id) => s && s.items.find((i) => i.id === id);
  const MOPS_AT_TOP = (s) => { const a = byId(s, "animal-1"); return a && a.y < 60 && a.rot === 180; };

  // ---- VS MOPS: nothing is turned
  await fast();
  await tapId("pickMops");
  h.check("VS MOPS starts", await h.until(() => window.__game.debug().st.screen === "play"));
  await h.sleep(500);
  await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1"] });
  const vsA = byId(await h.seats(), "animal-1");
  h.check("VS MOPS: Mops stays on the bottom edge area (not moved to the top)", vsA && vsA.y > h.H / 2, vsA);
  await h.shot("vs");

  // ---- 2 PLAYERS, classic board
  await h.reopen(); await fast();
  await tapId("pickTwo");
  h.check("2 PLAYERS starts, Squatch first", await h.until(() => { const d = window.__game.debug().st; return d.screen === "play" && d.mode === "two" && d.turn === "S"; }));
  await h.sleep(500);
  let s = await h.seatRules("2 PLAYER, player 1's turn", { two: true, anyHalf: ["mark", "bubble"], must: ["animal-0", "animal-1"] });
  h.check("Mops stands on the top edge, turned 180", MOPS_AT_TOP(s), byId(s, "animal-1"));
  const a0 = byId(s, "animal-0");
  h.check("Squatch stands on the bottom edge, upright", a0 && a0.y > h.H - 60 && a0.rot === 0, a0);
  const cells = (await info()).hits.filter((x) => /^cell\d$/.test(x.id));
  h.check("all nine squares are tap targets on the board", cells.length === 9, cells.length);
  const ml = (await info()).hits.find((x) => x.id === "skip");
  h.check("Mops (top-left) does not sit under SKIP / ?", a0 && byId(s, "animal-1").x < 200 && ml.x >= 200);
  await h.shot("two-p1-turn");

  // a tap on Mops (player 2's side) or on the board's edge gap does nothing
  const before = (await info()).board.join();
  await h.tap(100, 90); await h.sleep(150);
  h.check("a tap on Mops's area does nothing", (await info()).board.join() === before);
  // player 1 taps the centre
  await h.tap(...centre(cells[4]));
  h.check("player 1's tap on the middle square lands a paw", await h.until(() => window.__game.debug().st.board[4] === "S" && window.__game.debug().st.turn === "M"));
  await h.sleep(500);
  h.check("a tap on the taken square does nothing", await (async () => { await h.tap(...centre(cells[4])); await h.sleep(150); const i = await info(); return i.board[4] === "S" && i.turn === "M"; })());
  s = await h.seatRules("2 PLAYER, player 2's turn", { two: true, anyHalf: ["mark", "bubble"], must: ["mark-4"] });
  const m4 = byId(s, "mark-4"), c4 = centre(cells[4]);
  h.check("Squatch's paw is upright and sits on the middle square", m4 && m4.seat === 0 && m4.rot === 0 && Math.abs(m4.x - c4[0]) < 3 && Math.abs(m4.y - c4[1]) < 3, m4);
  await h.shot("two-p2-turn");
  // player 2 taps the top-left square (as seen on the screen)
  await h.tap(...centre(cells[0]));
  h.check("player 2's tap on the top-left square lands horns", await h.until(() => window.__game.debug().st.board[0] === "M" && window.__game.debug().st.turn === "S"));
  await h.sleep(500);
  s = await h.seatRules("2 PLAYER, player 1's turn again", { two: true, anyHalf: ["mark", "bubble"], must: ["mark-0"] });
  const m0 = byId(s, "mark-0"), c0 = centre(cells[0]);
  h.check("Mops's horns are turned 180 and sit on the square he chose", m0 && m0.seat === 1 && m0.rot === 180 && Math.abs(m0.x - c0[0]) < 3 && Math.abs(m0.y - c0[1]) < 3, m0);
  // finish: S 1, M 2, S 7 wins the middle column
  for (const [who, c] of [["S", 1], ["M", 2], ["S", 7]]) {
    await h.tap(...centre(cells[c]));
    h.check(`${who} takes square ${c}`, await h.until((a) => window.__game.debug().st.board[a[0]] === a[1], 3000, [c, who]));
    await h.sleep(120);
  }
  h.check("Squatch's three in a row ends the game", await h.until(() => window.__game.debug().st.screen === "card", 6000));
  await h.sleep(500);
  s = await h.seats();
  const res = s.items.filter((i) => i.id === "result");
  h.check("the end card shows the result at each edge: player 2's turned at the top, player 1's upright at the bottom", res.length === 2 && res.some((i) => i.seat === 1 && i.rot === 180 && i.y < h.H / 2) && res.some((i) => i.seat === 0 && i.rot === 0 && i.y > h.H / 2), res);
  await h.shot("two-end");
  h.check("PLAY AGAIN (shared, in the middle) starts a new game", (await tapId("again"), await h.until(() => { const d = window.__game.debug().st; return d.screen === "play" && d.board.every((x) => !x); }, 4000)));

  // ---- 2 PLAYERS, Big variant (nine boards)
  await h.reopen(); await fast();
  await tapId("varBig");
  await tapId("pickTwo");
  h.check("Big 2 PLAYERS starts", await h.until(() => { const d = window.__game.debug().st; return d.screen === "play" && d.mode === "two" && d.variant === "big"; }));
  await h.sleep(500);
  // Squatch: tap board 4 (it comes up close by itself or by the tap), then a square in it
  await tapId("board4");
  h.check("player 1 goes up close on board 4", await h.until(() => window.__game.debug().st.zoom === 4, 3000));
  await h.sleep(800);
  s = await h.seatRules("Big, player 1 up close", { two: true, anyHalf: ["mark", "bmark", "bwon", "bubble"], must: ["allboards"] });
  const ab0 = byId(s, "allboards");
  h.check("ALL BOARDS is at player 1's edge, upright", ab0 && ab0.seat === 0 && ab0.rot === 0 && ab0.y > h.H / 2, ab0);
  await h.shot("two-big-p1-closeup");
  await tapId("bcell40");
  h.check("player 1's tap lands a paw in board 4's middle (square 40)", await h.until(() => window.__game.debug().st.bs.cells[40] === "S" && window.__game.debug().st.bs.turn === "M"));
  // it sends Mops to board 4 (the centre); wait for him to come up close
  h.check("player 2 is taken up close on board 4", await h.until(() => window.__game.debug().st.zoom === 4 && window.__game.debug().st.turn === "M", 4000));
  await h.sleep(800);
  s = await h.seatRules("Big, player 2 up close", { two: true, anyHalf: ["mark", "bmark", "bwon", "bubble"], must: ["allboards", "bmark-40"] });
  const ab1 = byId(s, "allboards");
  h.check("ALL BOARDS moved to player 2's edge, turned 180", ab1 && ab1.seat === 1 && ab1.rot === 180 && ab1.y < h.H / 2, ab1);
  const bm = byId(s, "bmark-40");
  h.check("the paw in square 40 stays upright (it is Squatch's)", bm && bm.seat === 0 && bm.rot === 0, bm);
  await h.shot("two-big-p2-closeup");
  // player 2 taps ALL BOARDS where it is drawn on the screen (the turned button), then a board, then a square
  await tapId("allBoards");
  h.check("player 2's tap on the turned ALL BOARDS button shows every board", await h.until(() => window.__game.debug().st.zoom === -1, 3000));
  await h.sleep(500);
  await tapId("board4");
  h.check("player 2 goes up close again", await h.until(() => window.__game.debug().st.zoom === 4, 3000));
  await h.sleep(500);
  await tapId("bcell36");
  h.check("player 2's tap lands horns in square 36", await h.until(() => window.__game.debug().st.bs.cells[36] === "M" && window.__game.debug().st.bs.turn === "S"));
  await h.sleep(500);
  s = await h.seatRules("Big, back to player 1", { two: true, anyHalf: ["mark", "bmark", "bwon", "bubble"], must: ["bmark-36"] });
  const bh = byId(s, "bmark-36");
  h.check("Mops's horns in square 36 are turned 180", bh && bh.seat === 1 && bh.rot === 180, bh);
  await h.shot("two-big-boards");
}
