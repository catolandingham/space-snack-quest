// Code Breaker: start, rules card, code maker's set screen (lights + LOCK IT), the look-away and pass-the-phone screens (2 PLAYER),
// the cracker's play screen (lights + CHECK, 10 rows), help card, round card (NEXT) and the end card.
export const url = "/ship/codebreaker.html";
export async function run(h) {
  const { page } = h;
  const fill = async () => { for (const id of ["light-0", "light-1", "light-2", "light-3"]) await h.press(id); };
  await h.checkpoint("start screen", { need: ["mode-mops", "mode-two", "lvl-normal", "lvl-hard", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await page.evaluate(() => { window.__game._S.timers = []; });
  await h.press("mode-mops");
  await h.until(() => window.__game._S.mode === "mops" && window.__game._S.screen !== "start");
  await h.checkpoint("VS MOPS first screen", { settle: 700 });
  // 2 PLAYER
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game); await h.sleep(300);
  await page.evaluate(() => { window.__game._S.timers = []; });
  await h.press("mode-two");
  await h.until(() => window.__game._S.screen === "hide" && window.__game._S.hideStep === "look");
  await h.checkpoint("2 PLAYER look-away", { need: ["ready"] });
  await h.press("ready");
  await h.until(() => window.__game._S.screen === "set");
  await h.checkpoint("set the code (empty)", { need: ["light-0", "light-3", "skip", "help"] });
  await fill();
  await h.checkpoint("set the code (four lights, LOCK IT)", { need: ["lock"], settle: 700 });
  await h.press("lock");
  await h.until(() => window.__game._S.screen === "hide" && window.__game._S.hideStep === "pass");
  await h.checkpoint("2 PLAYER pass the phone", { need: ["ready"] });
  await h.press("ready");
  await h.until(() => window.__game._S.screen === "play");
  await h.checkpoint("cracker's screen (empty)", { need: ["light-0", "light-3"] });
  await fill();
  await h.checkpoint("cracker's screen (four lights, CHECK)", { need: ["check"], settle: 700 });
  await h.press("check");
  await h.until(() => window.__game._S.rows.length === 1, 4000);
  await h.checkpoint("cracker's screen after a CHECK", { need: ["help"], settle: 900 });
  await h.press("help");
  await h.checkpoint("help card in a game", { need: ["rules-close"] });
  await h.press("rules-close");
  await page.evaluate(() => { const s = window.__game._S; s.timers = []; s.screen = "round"; s.done = true; s.endShownAt = performance.now() - 5000; });
  await h.checkpoint("round card (NEXT)", { need: ["next"], settle: 600 });
  await page.evaluate(() => { const s = window.__game._S; s.timers = []; s.result = { won: true, winner: 1, mode: "two", points: 10, s: 3, m: 4, bestS: 4, bestM: 4 }; s.screen = "end"; s.endShownAt = performance.now() - 5000; });
  await h.checkpoint("end card", { need: ["again", "switch", "back"], settle: 600 });
}
