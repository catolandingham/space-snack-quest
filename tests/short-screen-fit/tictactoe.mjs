// Tic-tac-toe: start screen (CLASSIC / BIG, NORMAL / HARD, modes), rules card, classic play VS MOPS and 2 PLAYER (help card, squares),
// both classic end cards, Big (all boards, one board up close, end card).
export const url = "/ship/tictactoe.html";
export async function run(h) {
  const { page } = h;
  const D = (f, a) => page.evaluate(f, a);
  const fast = () => D(() => { const T = window.startShipGame.ai.TUNING; T.endCardDelayMs = 300; T.mopsThinkMin = 100; T.mopsThinkMax = 150; T.bigZoomDelayMs = 100; });
  const reopen = async () => { await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForFunction(() => !!window.__game); await h.sleep(500); await fast(); };
  const st = () => D(() => { const s = window.__game.debug().st; return { screen: s.screen, mode: s.mode, turn: s.turn, board: s.board.slice(), zoom: s.zoom, variant: s.variant }; });
  const toCard = (res) => D((r) => { const s = window.__game.debug().st; s.result = r; s.screen = "card"; s.cardT = performance.now() - 1500; s.endT = s.endT || performance.now(); }, res);
  await fast();
  await h.checkpoint("start screen", { need: ["varClassic", "varBig", "lvl-normal", "lvl-hard", "pickMops", "pickTwo", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await h.press("varBig");
  await h.checkpoint("start screen with BIG chosen", { need: ["varClassic", "varBig", "pickMops", "pickTwo"] });
  await h.press("varClassic");
  // classic, VS MOPS
  await h.press("pickMops");
  await h.until(() => window.__game.debug().st.screen === "play");
  await h.sleep(500);
  await h.checkpoint("classic VS MOPS play", { need: ["skip", "help", "cell0", "cell4", "cell8"], settle: 500 });
  await h.press("help");
  await h.checkpoint("help card in a game", { need: ["rules-close"] });
  await h.press("rules-close");
  for (let g = 0; g < 40; g++) {
    const s = await st();
    if (s.screen === "card") break;
    if (s.screen === "play" && s.turn === "S") { const i = s.board.findIndex((c) => !c); if (i >= 0) await h.press("cell" + i); }
    await h.sleep(120);
  }
  await h.until(() => window.__game.debug().st.screen === "card", 4000);
  await h.checkpoint("end card VS MOPS", { need: ["again", "switch", "back", "help"], settle: 900 });
  // classic, 2 PLAYERS: Squatch takes the top row
  await reopen();
  await h.press("pickTwo");
  await h.until(() => window.__game.debug().st.screen === "play" && window.__game.debug().st.mode === "two");
  await h.sleep(500);
  await h.checkpoint("classic 2 PLAYER play", { need: ["skip", "help", "cell0", "cell4", "cell8"], settle: 500 });
  for (const [who, cell] of [["S", 0], ["M", 3], ["S", 1], ["M", 4], ["S", 2]]) {
    await h.until((w) => window.__game.debug().st.turn === w && window.__game.debug().st.screen === "play", 4000, who);
    await h.sleep(250);
    await h.press("cell" + cell);
  }
  await h.until(() => window.__game.debug().st.screen === "card", 4000);
  await h.checkpoint("end card 2 PLAYER", { need: ["again", "switch", "back", "help"], settle: 900 });
  // and again with Mops winning: turned round for the far player, he rears up and says his longest line
  await reopen();
  await h.press("pickTwo");
  await h.until(() => window.__game.debug().st.screen === "play" && window.__game.debug().st.mode === "two");
  await h.sleep(500);
  for (const [who, cell] of [["S", 0], ["M", 3], ["S", 1], ["M", 4], ["S", 8], ["M", 5]]) {
    await h.until((w) => window.__game.debug().st.turn === w && window.__game.debug().st.screen === "play", 4000, who);
    await h.sleep(250);
    await h.press("cell" + cell);
  }
  await h.until(() => window.__game.debug().st.screen === "card", 4000);
  await h.checkpoint("end card 2 PLAYER, Mops wins", { need: ["again", "switch", "back", "help"], settle: 900 });
  // Big, VS MOPS
  await reopen();
  await h.press("varBig");
  await h.press("pickMops");
  await h.until(() => window.__game.debug().st.screen === "play");
  await h.sleep(700);
  await h.checkpoint("Big VS MOPS, all boards", { need: ["skip", "help", "board4"], settle: 600 });
  await h.press("board4");
  await h.until(() => window.__game.debug().st.zoom === 4);
  await h.checkpoint("Big VS MOPS, one board up close", { need: ["skip", "help", "allBoards", "bcell36", "bcell44"], settle: 1200 });
  await toCard("S");
  await h.checkpoint("Big end card VS MOPS", { need: ["again", "switch", "back"], settle: 900 });
  // Big, 2 PLAYERS
  await reopen();
  await h.press("varBig");
  await h.press("pickTwo");
  await h.until(() => window.__game.debug().st.screen === "play" && window.__game.debug().st.mode === "two");
  await h.sleep(700);
  await h.checkpoint("Big 2 PLAYER, all boards", { need: ["skip", "help", "board4"], settle: 600 });
  await h.press("board4");
  await h.until(() => window.__game.debug().st.zoom === 4);
  await h.checkpoint("Big 2 PLAYER, one board up close", { need: ["skip", "help", "allBoards", "bcell36"], settle: 1200 });
  await toCard("M");
  await h.checkpoint("Big end card 2 PLAYER", { need: ["again", "switch", "back"], settle: 900 });
}
