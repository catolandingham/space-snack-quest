// Backgammon: start, rules card, VS MOPS (the dice that you tap to roll, then a move), help card, 2 PLAYER (the dice sit at the
// edge of whoever's turn it is: one control "dice" read from the page's own _diceBox), and the end card. The board spots are not
// controls here (ignored for overlap by name); the dice are added to the page's button list as "dice".
export const url = "/ship/backgammon.html";
export const controls = (page) => page.evaluate(() => {
  const o = window.__game;
  const r = o._controls();
  if (!r) return r;
  const S = o._S;
  if (S.screen === "play") { const d = o._diceBox(); if (d) r.controls.push({ id: "dice", x: r.ox + d.x * r.k, y: r.oy + d.y * r.k, w: d.w * r.k, h: d.h * r.k }); }
  return r;
});
export async function run(h) {
  const { page } = h;
  const fast = () => page.evaluate(() => { const t = window.__game._tuning; Object.assign(t, { rollMs: 60, mopsThinkMs: 30, mopsAfterRollMs: 30, mopsMoveGapMs: 20, slideMs: 40, hitFlyMs: 40, turnEndMs: 30, passMs: 80, endCardDelayMs: 60, endCardTapGuardMs: 80 }); });
  const idle = (turn) => h.until((t) => { const s = window.__game._S; return s.screen === "play" && s.turn === t && !s.busy && !s.anims.length && s.phase === "roll"; }, 8000, turn);
  const forceEnd = (winner) => page.evaluate((w) => { const S = window.__game._S; S.screen = "end"; S.endShownAt = 0; S.busy = false; S.result = { winner: w, gammon: false, points: w === 1 ? 5 : 0, mode: S.mode }; }, winner);
  await h.checkpoint("start screen", { need: ["mode-mops", "mode-two", "lvl-normal", "lvl-hard", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await fast();
  await h.press("mode-mops");
  await idle(1);
  await h.checkpoint("VS MOPS, your roll (dice)", { need: ["dice", "skip", "help"], settle: 700 });
  await h.press("dice");
  await h.until(() => window.__game._S.phase === "move" || window.__game._S.phase === "nomove", 4000);
  await h.checkpoint("VS MOPS, dice rolled", { need: ["help"], settle: 700 });
  await h.press("help");
  await h.checkpoint("help card in a game", { need: ["rules-close"] });
  await h.press("rules-close");
  await forceEnd(1);
  await h.checkpoint("end card VS MOPS", { need: ["again", "switch", "back"], settle: 900 });
  // 2 PLAYER
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game); await h.sleep(300);
  await fast();
  await h.press("mode-two");
  await idle(1);
  await h.checkpoint("2 PLAYER, player 1's roll", { need: ["dice", "skip", "help"], settle: 700 });
  await h.press("dice");
  await h.until(() => window.__game._S.phase === "move" || window.__game._S.phase === "nomove", 4000);
  await h.checkpoint("2 PLAYER, dice rolled", { need: ["help"], settle: 700 });
  await forceEnd(-1);
  await h.checkpoint("end card 2 PLAYER", { need: ["again", "switch", "back"], settle: 900 });
}
