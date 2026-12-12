// Crazy Eights: start screen, rules card, VS MOPS play (hand, deck, suit pick), 2 PLAYER pass-the-phone cover and hands, end card.
export const url = "/ship/crazyeights.html";
export async function run(h) {
  const { page } = h;
  const setup = (mode, turn, extra) => page.evaluate((o) => window.__game._setup(o), { mode, turn, top: ["donut", 3], suit: "donut", s: [["donut", 5], ["cookie", 7], ["pickle", 2], ["icepop", 8]], m: [["donut", 9], ["icepop", 4], ["pickle", 6]], draw: [["cookie", 2], ["cookie", 3]], ...extra });
  await h.checkpoint("start screen", { need: ["mode-mops", "mode-two", "lvl-normal", "lvl-hard", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await h.press("mode-mops");
  await h.until(() => window.__game._S.screen === "play");
  await setup("mops", "s");
  await h.checkpoint("VS MOPS your turn", { need: ["skip", "help", "deck"], settle: 900 });
  await page.evaluate(() => { const S = window.__game._S; S.phase = "suit"; S.busy = false; });
  await h.checkpoint("pick the snack after an 8", { need: ["suit-donut", "suit-cookie", "suit-pickle", "suit-icepop"], settle: 400 });
  await setup("mops", "s", { s: Array.from({ length: 25 }, (_, i) => [["donut", "cookie", "pickle", "icepop"][i % 4], 2 + (i % 5)]) });
  await h.checkpoint("VS MOPS big hand (25 cards)", { need: ["skip", "help", "deck", "board-hand-0"], settle: 900 });
  await page.evaluate(() => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.result = { winner: 1, mode: "mops", points: 5 }; });
  await h.checkpoint("end card VS MOPS", { need: ["again", "switch", "back"], settle: 900 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game); await h.sleep(300);
  await h.press("mode-two");
  await h.until(() => window.__game._S.mode === "two" && window.__game._S.screen === "play");
  await setup("two", "s");
  await h.sleep(600);
  await h.checkpoint("2 PLAYER pass cover", { need: ["ready"], settle: 500 });
  await h.press("ready");
  await h.until(() => window.__game._S.phase === "turn");
  await h.checkpoint("2 PLAYER player 1 hand", { need: ["skip", "help"], settle: 600 });
  await page.evaluate(() => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.result = { winner: -1, mode: "two", points: 0 }; });
  await h.checkpoint("end card 2 PLAYER", { need: ["again", "switch", "back"], settle: 900 });
}
