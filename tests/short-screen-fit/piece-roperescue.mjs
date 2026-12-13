// Rope Rescue (Chapter 3): the intro GO, the play screen (LET GO, SKIP) and the end cards (won, lost). Buttons are read from api.U.buttons.
import { ready, start, reader } from "../short-screen-fit-piece.mjs";
export const url = "/pieces/roperescue.html?host=1";
export { ready };
export const controls = reader(() => window.__pc.U.buttons);
export async function run(h) {
  const { page } = h;
  const P = (f, a) => page.evaluate(f, a);
  await start(page);
  await h.checkpoint("start (GO, SKIP)", { need: ["go", "skip"] });
  await P(() => window.__pc.click("go"));
  await h.until(() => window.__pc.S.phase === "play", 4000);
  await h.checkpoint("playing (LET GO, SKIP)", { need: ["letgo", "skip"], settle: 500 });
  const card = async (phase, step) => {
    await P((phase) => { const a = window.__pc, S = a.S; S.phase = phase; S.endAt = S.t - 99; a.U.waitSince = performance.now() - 99999; }, phase);
    await h.until(() => !!window.__pc.U.card, 4000);
    await h.checkpoint(step, { need: ["again", "back"], settle: 500 });
  };
  await card("won", "end card, won (PLAY AGAIN, BACK TO STORY)");
  await P(() => { const a = window.__pc; a.U.card = null; a.S.phase = "play"; });
  await card("lost", "end card, lost");
}
