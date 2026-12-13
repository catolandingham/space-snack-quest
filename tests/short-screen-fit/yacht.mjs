// Yacht: start screen, rules card, VS MOPS play (ROLL, dice kept, score rows), help card, end cards, 2 PLAYER play.
export const url = "/ship/yacht.html";
export async function run(h) {
  const { page } = h;
  await h.checkpoint("start screen", { need: ["mode-mops", "mode-two", "lvl-normal", "lvl-hard", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await h.press("mode-mops");
  await h.until(() => window.__game._S.screen === "play");
  await page.evaluate(() => { window.__game._setRng && window.__game._setRng(() => 0.5); });
  await h.checkpoint("VS MOPS before the first roll", { need: ["skip", "help", "roll", "board-sheet", "board-tray"], settle: 800 });
  await h.press("roll");
  await h.until(() => window.__game._S.rolled && !window.__game._S.rolling, 6000);
  await h.checkpoint("VS MOPS after a roll (dice, rows)", { need: ["skip", "help", "roll", "die-0", "cat-choice"], settle: 800 });
  await h.press("help");
  await h.checkpoint("help card in a game", { need: ["rules-close"] });
  await h.press("rules-close");
  await page.evaluate(() => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.result = { won: true, winner: 1, mode: S.mode, points: 5, s: 188, m: 143 }; });
  await h.checkpoint("end card VS MOPS", { need: ["again", "switch", "back"], settle: 900 });
  // 2 PLAYER
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game); await h.sleep(300);
  await h.press("mode-two");
  await h.until(() => window.__game._S.screen === "play" && window.__game._S.mode === "two");
  await page.evaluate(() => { window.__game._setRng && window.__game._setRng(() => 0.5); });
  await h.checkpoint("2 PLAYER player 1 before the roll", { need: ["skip", "help", "roll", "board-sheet"], settle: 800 });
  await h.press("roll");
  await h.until(() => window.__game._S.rolled && !window.__game._S.rolling, 6000);
  await h.checkpoint("2 PLAYER player 1 after a roll", { need: ["skip", "help", "roll", "die-0", "cat-choice"], settle: 800 });
  await h.press("cat-choice");
  await h.until(() => window.__game._S.turn === -1 && !window.__game._S.busy, 8000);
  await h.sleep(500);
  await h.checkpoint("2 PLAYER player 2 before the roll", { need: ["skip", "help", "roll"], settle: 600 });
  await h.press("roll");
  await h.until(() => window.__game._S.rolled && !window.__game._S.rolling, 6000);
  await h.checkpoint("2 PLAYER player 2 after a roll", { need: ["skip", "help", "roll", "die-0", "cat-choice"], settle: 800 });
  await page.evaluate(() => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.result = { won: true, winner: -1, mode: "two", points: 0, s: 143, m: 188 }; });
  await h.checkpoint("end card 2 PLAYER", { need: ["again", "switch", "back"], settle: 900 });
}
