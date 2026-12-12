// Reversi: start screen, rules card, VS MOPS play, help card, a PASS (2 PLAYER, the player to move has no move), end cards.
export const url = "/ship/reversi.html";
export async function run(h) {
  const { page } = h;
  const tapPage = async (x, y) => { const r = await h.controls(); await h.tapAt(r.ox + x * r.k, r.oy + y * r.k); };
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
  await page.evaluate(() => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.result = { winner: 1, mode: S.mode, points: 5, counts: { 1: 40, "-1": 24 } }; });
  await h.checkpoint("end card VS MOPS", { need: ["again", "switch", "back"], settle: 900 });
  // 2 PLAYER
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game); await h.sleep(300);
  await h.press("mode-two");
  await h.until(() => window.__game._S.screen === "play" && window.__game._S.mode === "two");
  await page.evaluate(() => { TUNING.mopsThinkMs = 50; TUNING.dropMs = 40; TUNING.flipMs = 30; TUNING.overDelayMs = 100; });
  await h.checkpoint("2 PLAYER play", { need: ["skip", "help", "board-grid"], settle: 700 });
  // a pass: after Squatch plays square 2, Mops has no move, so PASS shows at his edge
  await page.evaluate(() => { const b = new Array(64).fill(0); b[0] = 1; b[1] = -1; b[56] = 1; b[57] = -1; window.__game._setBoard(b, 1); });
  await h.sleep(250);
  const c = await page.evaluate(() => window.__game._cell(2));
  await tapPage(c.x, c.y);
  await h.until(() => window.__game._S.passFor === -1, 4000);
  await h.checkpoint("2 PLAYER pass (Mops has no move)", { need: ["pass", "skip", "help"], settle: 900 });
  await h.press("pass");
  await h.until(() => window.__game._S.passFor === 0);
  await page.evaluate(() => { const b = new Array(64).fill(0); b[0] = -1; b[1] = 1; b[56] = -1; b[57] = 1; window.__game._setBoard(b, -1); });
  await h.sleep(250);
  const c2 = await page.evaluate(() => window.__game._cell(2));
  await tapPage(c2.x, c2.y);
  await h.until(() => window.__game._S.passFor === 1, 4000);
  await h.checkpoint("2 PLAYER pass (Squatch has no move)", { need: ["pass", "skip", "help"], settle: 900 });
  await page.evaluate(() => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.passFor = 0; S.result = { winner: -1, mode: "two", points: 0, counts: { 1: 20, "-1": 44 } }; });
  await h.checkpoint("end card 2 PLAYER", { need: ["again", "switch", "back"], settle: 900 });
}
