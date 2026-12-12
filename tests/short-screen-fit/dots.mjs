// Dots and Boxes: start screen, rules card, VS MOPS and 2 PLAYER play (with the help card), both end cards (reached by playing the lines out).
export const url = "/ship/dots.html";
export async function run(h) {
  const { page } = h;
  const D = (fn, arg) => page.evaluate(fn, arg);
  const playOut = async (mode) => {
    for (let guard = 0; guard < 700; guard++) {
      const s = await D(() => window.__game.debug.state());
      if (s.phase === "over") return true;
      if (s.phase === "play" && (mode === "two" || s.turn === 1)) {
        const l = s.drawn.findIndex((d) => !d);
        if (l >= 0) {
          const [p, r] = [await D((i) => window.__game.debug.lineMid(i), l), await h.controls()];
          await h.tapAt(r.ox + p.x * r.k, r.oy + p.y * r.k);
        }
      }
      await h.sleep(mode === "two" ? 40 : 90);
    }
    return false;
  };
  await h.checkpoint("start screen", { need: ["ai", "two", "lvl-normal", "lvl-hard", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await h.press("ai");
  await h.until(() => window.__game.debug.state().phase === "play");
  await h.sleep(300);
  await h.checkpoint("VS MOPS play", { need: ["skip", "help"], settle: 600 });
  await h.press("help");
  await h.checkpoint("help card in a game", { need: ["rules-close"] });
  await h.press("rules-close");
  if (!(await playOut("ai"))) throw new Error("VS MOPS game did not reach the end card");
  await h.checkpoint("end card VS MOPS", { need: ["again", "switch", "back", "help"], settle: 700 });
  // 2 PLAYER
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game); await h.sleep(500);
  await h.press("two");
  await h.until(() => window.__game.debug.state().phase === "play" && window.__game.debug.state().mode === "two");
  await h.sleep(300);
  await h.checkpoint("2 PLAYER play", { need: ["skip", "help"], settle: 600 });
  if (!(await playOut("two"))) throw new Error("2 PLAYER game did not reach the end card");
  await h.checkpoint("end card 2 PLAYER", { need: ["again", "switch", "back", "help"], settle: 700 });
}
