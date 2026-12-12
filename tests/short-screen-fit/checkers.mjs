// Checkers: start screen, rules card, help card in a game, 2 PLAYER play, the end card (VS MOPS and 2 PLAYER).
export const url = "/ship/checkers.html";
export async function run(h) {
  const { page } = h;
  await h.checkpoint("start screen", { need: ["mode-mops", "mode-two", "lvl-normal", "lvl-hard", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await h.press("mode-mops");
  await h.until(() => window.__game._S.screen === "play");
  await h.checkpoint("VS MOPS play", { need: ["skip", "help"], settle: 700 });
  await h.press("help");
  await h.checkpoint("help card in a game", { need: ["rules-close"] });
  await h.press("rules-close");
  await page.evaluate(() => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.result = { winner: 1, points: 5, mode: S.mode }; });
  await h.checkpoint("end card VS MOPS", { need: ["again", "switch", "back"], settle: 900 });
  // 2 PLAYER
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game); await h.sleep(300);
  await h.press("mode-two");
  await h.until(() => window.__game._S.screen === "play" && window.__game._S.mode === "two");
  await h.checkpoint("2 PLAYER play", { need: ["skip", "help"], settle: 700 });
  await page.evaluate(() => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.result = { winner: -1, points: 0, mode: S.mode }; });
  await h.checkpoint("end card 2 PLAYER", { need: ["again", "switch", "back"], settle: 900 });
}
