// Dodge Rusty (Chapter 2): the intro (NEXT, then GO, with the ROLL UP button and SKIP), play, the caught card (TRY AGAIN), the win line (NEXT)
// and the end cards (won, lost). The piece lists the buttons it is drawing in api._S.buttons.
import { ready, start, reader } from "../short-screen-fit-piece.mjs";
export const url = "/pieces/dodgerusty.html?host=1";
export { ready };
export const controls = reader(() => window.__pc._S.buttons);
export async function run(h) {
  const { page } = h;
  const P = (f, a) => page.evaluate(f, a);
  const state = async (f, a) => { await P(f, a); await h.sleep(60); };
  await start(page);
  await h.checkpoint("start (NEXT, ROLL UP, SKIP)", { need: ["next", "ball", "skip"] });
  await state(() => { window.__pc._S.introStep = 1; });
  await h.checkpoint("intro, second line (GO)", { need: ["go", "ball", "skip"] });
  await state(() => { const S = window.__pc._S; S.state = "play"; S.mopsLeaveT = 0; });
  await h.checkpoint("playing (ROLL UP, SKIP)", { need: ["ball", "skip"], settle: 500 });
  await state(() => { const S = window.__pc._S; S.state = "caught"; S.caughtStep = 1; });
  await h.checkpoint("caught card (TRY AGAIN)", { need: ["again", "skip"], settle: 500 });
  await state(() => { const S = window.__pc._S; S.stretch = 2; S.state = "won"; S.endStep = 0; });
  await h.checkpoint("win line (NEXT)", { need: ["next", "skip"], settle: 500 });
  await state(() => { const S = window.__pc._S; S.stretch = 2; S.state = "won"; S.endStep = 1; });
  await h.checkpoint("end card, won (PLAY AGAIN, BACK TO THE STORY)", { need: ["again", "back"], settle: 500 });
  await state(() => { const S = window.__pc._S; S.state = "lost"; S.endStep = 1; });
  await h.checkpoint("end card, lost", { need: ["again", "back"], settle: 500 });
}
