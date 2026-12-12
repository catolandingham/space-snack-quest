// Snack Cake Mancala: start screen, rules card, VS MOPS and 2 PLAYERS play (with the help card and the pits), both end cards.
export const url = "/ship/mancala.html";
export async function run(h) {
  const { page } = h;
  const G = (f, a) => page.evaluate(f, a);
  const toEnd = () => G(() => { const g = window.__game._g; g.result = { sq: 24, mo: 18, winner: 0 }; g.phase = "over"; g.screen = "over"; });
  const waitPlay = () => h.until(() => { const g = window.__game._g; return g.screen === "play" && g.phase === "await"; }, 12000);
  await h.checkpoint("start screen", { need: ["VS MOPS", "2 PLAYERS", "lvl-normal", "lvl-hard", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await h.press("VS MOPS");
  await waitPlay();
  await h.checkpoint("VS MOPS play", { need: ["skip", "help", "board-pit-0", "board-pit-5"], settle: 600 });
  await h.press("help");
  await h.checkpoint("help card in a game", { need: ["rules-close"] });
  await h.press("rules-close");
  await toEnd();
  await h.checkpoint("end card VS MOPS", { need: ["PLAY AGAIN", "2 PLAYERS", "BACK TO SHIP", "help"], settle: 700 });
  // 2 PLAYERS
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game); await h.sleep(500);
  await h.press("2 PLAYERS");
  await waitPlay();
  await h.checkpoint("2 PLAYERS play", { need: ["skip", "help", "board-pit-0", "board-pit-12"], settle: 600 });
  await toEnd();
  await h.checkpoint("end card 2 PLAYERS", { need: ["PLAY AGAIN", "VS MOPS", "BACK TO SHIP", "help"], settle: 700 });
}
