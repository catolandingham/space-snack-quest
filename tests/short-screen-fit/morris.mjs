// Nine Men's Morris: start screen, rules card, VS MOPS play, help card, a mill (take a piece), end cards, 2 PLAYER play.
export const url = "/ship/morris.html";
export async function run(h) {
  const { page } = h;
  await h.checkpoint("start screen", { need: ["mode-mops", "mode-two", "lvl-normal", "lvl-hard", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await h.press("mode-mops");
  await h.until(() => window.__game._S.screen === "play");
  await h.checkpoint("VS MOPS play", { need: ["skip", "help", "board-grid"], settle: 700 });
  await h.press("help");
  await h.checkpoint("help card in a game", { need: ["rules-close"] });
  await h.press("rules-close");
  await page.evaluate(() => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.result = { winner: 1, mode: S.mode, points: 5 }; });
  await h.checkpoint("end card VS MOPS", { need: ["again", "switch", "back"], settle: 900 });
  // 2 PLAYER
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game); await h.sleep(300);
  await h.press("mode-two");
  await h.until(() => window.__game._S.screen === "play" && window.__game._S.mode === "two");
  await h.checkpoint("2 PLAYER play", { need: ["skip", "help", "board-grid"], settle: 700 });
  // a mill: the "MILL! TAKE ONE." sign
  await page.evaluate(() => { const S = window.__game._S; const b = new Array(24).fill(0); b[0] = -1; b[1] = -1; b[9] = 1; b[10] = 1; b[21] = 1; S.st.b = b; S.st.hand = { 1: 5, "-1": 7 }; S.turn = -1; S.busy = false; S.taking = true; S.sel = -1; S.anims = []; });
  await h.checkpoint("2 PLAYER mill (take one)", { need: ["skip", "help", "board-grid"], settle: 700 });
  await page.evaluate(() => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.taking = false; S.result = { winner: -1, mode: "two", points: 0 }; });
  await h.checkpoint("end card 2 PLAYER", { need: ["again", "switch", "back"], settle: 900 });
}
