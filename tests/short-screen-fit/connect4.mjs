// Stack Four (connect4): start screen, rules card, 1 PLAYER and 2 PLAYERS play (with the help card), end cards, the page's own START AGAIN card.
export const url = "/ship/connect4.html";
export async function run(h) {
  const { page } = h;
  const G = (f, a) => page.evaluate(f, a);
  const toEnd = (res) => G((r) => { const g = window.__game._g; g.result = r; g.screen = "over"; g.cardAt = performance.now() - 2000; g.screenAt = performance.now() - 2000; g.busy = false; }, res);
  await h.checkpoint("start screen", { need: ["vs", "two", "lvl-normal", "lvl-hard", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await h.press("vs");
  await h.until(() => window.__game.getState().screen === "play");
  await h.sleep(300);
  await h.checkpoint("1 PLAYER play", { need: ["skip", "help"], settle: 600 });
  await h.press("help");
  await h.checkpoint("help card in a game", { need: ["rules-close"] });
  await h.press("rules-close");
  await toEnd("S");
  await h.checkpoint("end card 1 PLAYER", { need: ["again", "switch", "back", "help"], settle: 700 });
  // 2 PLAYERS
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game); await h.sleep(500);
  await h.press("two");
  await h.until(() => { const s = window.__game.getState(); return s.screen === "play" && s.mode === "two"; });
  await h.sleep(300);
  await h.checkpoint("2 PLAYERS play", { need: ["skip", "help"], settle: 600 });
  await toEnd("M");
  await h.checkpoint("end card 2 PLAYERS", { need: ["again", "switch", "back", "help"], settle: 700 });
}
