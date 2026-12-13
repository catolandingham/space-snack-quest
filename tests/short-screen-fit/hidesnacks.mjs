// Hide the Snacks: start, rules card, placement (the owner's case), shooting, DONE after a shot and the pass screens (2 PLAYER), end card.
export const url = "/ship/hidesnacks.html";
export async function run(h) {
  const { page } = h;
  const S = (f) => page.evaluate(f);
  await h.checkpoint("start screen", { need: ["mode-mops", "mode-two", "lvl-normal", "lvl-hard", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await h.press("mode-mops");
  await h.until(() => window.__game._S.screen === "place");
  await h.checkpoint("placement (HIDE YOUR CRATES)", { need: ["shuffle", "ready", "help"] });
  await h.press("ready");
  await h.until(() => window.__game._S.screen === "play");
  await h.checkpoint("shooting against Mops", { need: ["skip", "help"] });
  // 2 PLAYER
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game); await h.sleep(300);
  await h.press("mode-two");
  await h.until(() => window.__game._S.screen === "pass");
  await h.checkpoint("2 PLAYER pass screen", { need: ["imready"] });
  await h.press("imready");
  await h.until(() => window.__game._S.screen === "place");
  await h.checkpoint("2 PLAYER placement", { need: ["shuffle", "ready"] });
  await h.press("ready"); await h.until(() => window.__game._S.screen === "pass");
  await h.press("imready"); await h.until(() => window.__game._S.screen === "place");
  await h.press("ready"); await h.until(() => window.__game._S.screen === "pass");
  await h.press("imready"); await h.until(() => window.__game._S.screen === "play");
  const c = await page.evaluate(() => window.__game._cell("big", 0));
  const r = await h.controls();
  await h.tapAt(r.ox + c.x * r.k, r.oy + c.y * r.k);
  await h.until(() => window.__game._S.shotDone, 4000);
  await h.checkpoint("2 PLAYER after a shot (DONE)", { need: ["done"], settle: 800 });
  await page.evaluate(() => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.result = S.result || { winner: 1, mode: S.mode, shots: { 1: 3, "-1": 2 }, points: 0 }; S.bubble = S.bubble || { text: "Well played.", until: Infinity, prio: 9 }; });
  await h.checkpoint("end card", { need: ["again", "switch", "back"] });
}
