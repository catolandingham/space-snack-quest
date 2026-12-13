// Dish Rush (Chapter 2): the start (SKIP, ROLL, the dish to scrub), play, the caught card (TRY AGAIN) and the end cards (won, lost).
// The piece has no button list, so this reads what its draw code uses: layout().skip and .roll, the lockup card's ui.lockBtn, endCard() and the dish circle.
import { ready, start, reader } from "../short-screen-fit-piece.mjs";
export const url = "/pieces/dishrush.html?host=1";
export { ready };
export const controls = reader(() => {
  const a = window.__pc, S = a.state(), L = a.layout(), ui = a.ui, card = a.endCard();
  if (card) return [{ id: "again", ...card.again }, { id: "back", ...card.back }];
  if (S.phase === "lockup") return [{ id: "again", ...ui.lockBtn }, { id: "skip", ...L.skip }];
  return [{ id: "skip", ...L.skip }, { id: "roll", ...L.roll }, { id: "board-dish", x: L.cx - L.R, y: L.cy - L.R, w: 2 * L.R, h: 2 * L.R }];
});
export async function run(h) {
  const { page } = h;
  const P = (f, a) => page.evaluate(f, a);
  await start(page);
  await h.checkpoint("start (SKIP, ROLL, dish)", { need: ["skip", "roll", "board-dish"] });
  await P(() => { window.__pc.state().phase = "play"; });
  await h.checkpoint("playing", { need: ["skip", "roll", "board-dish"], settle: 500 });
  await P(() => { window.drLockup(window.__pc.state()); });
  await h.checkpoint("caught card (TRY AGAIN)", { need: ["again", "skip"], settle: 500 });
  const over = async (won, step) => {
    await P((won) => { const a = window.__pc, S = a.state(); S.phase = "play"; window.drOver(S, won, won ? "dishes" : "time"); }, won);
    await h.until(() => window.__pc.ui.endAt > 0, 3000);
    await P(() => { window.__pc.ui.endAt = 0.001; });
    await h.checkpoint(step, { need: ["again", "back"], settle: 500 });
  };
  await over(true, "end card, won (PLAY AGAIN, BACK TO THE STORY)");
  await P(() => { const a = window.__pc; a.ui.endAt = 0; a.state().phase = "play"; });
  await over(false, "end card, lost");
}
