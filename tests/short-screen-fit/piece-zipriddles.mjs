// Zip's riddles (Chapter 3): intro NEXT, the riddle with its answer buttons and TYPE IT, the typing tiles (DEL, SAY IT, back to choices),
// the answer shown with NEXT, and the end cards (won, lost, lockup). The piece lists the buttons it is drawing in api.U.buttons.
import { ready, start, reader } from "../short-screen-fit-piece.mjs";
export const url = "/pieces/zipriddles.html?host=1";
export { ready };
export const controls = reader(() => window.__pc.U.buttons);
export async function run(h) {
  const { page } = h;
  const P = (f, a) => page.evaluate(f, a);
  await start(page);
  await h.checkpoint("start (intro NEXT, SKIP)", { need: ["next", "skip"] });
  // through the intro and the first meeting until a riddle is asked that can be typed
  for (let i = 0; i < 30 && !(await P(() => { const S = window.__pc.S; return S.phase === "ask" && window.__pc.core.canType(S.cur); })); i++) {
    await P(() => { const a = window.__pc, S = a.S; if (S.phase === "ask") a.pick(0); else a.click("next"); });
    await h.sleep(30);
  }
  await P(() => window.__pc.U.lockUntil = 0);
  await h.until(() => window.__pc.S.phase === "ask" && window.__pc.S.mode === "pick");
  await h.checkpoint("riddle, answer buttons (TYPE IT)", { need: ["choice0", "choice1", "choice2", "type", "skip"] });
  await P(() => window.__pc.click("type"));
  await h.checkpoint("riddle, typing (DEL, SAY IT)", { need: ["del", "say", "choices", "tile0", "skip"], settle: 400 });
  // a real tap on a tile lands on it, whatever the scale (ship/fit.js maps the finger to the page's units)
  await h.press("tile0");
  if ((await P(() => window.__pc.S.slots.length)) !== 1) throw new Error("a tap on the first letter tile did not put it in a slot");
  await P(() => window.__pc.click("choices"));
  await P(() => window.__pc.pick(0));
  await h.checkpoint("answer shown (NEXT)", { need: ["next", "skip"], settle: 500 });
  const card = async (phase, step, need = ["again", "back"]) => {
    await P((phase) => { const a = window.__pc; a.S.phase = phase; a.U.card = phase; a.U.cardAt = a.U.t - 9; a.U.lockUntil = 0; }, phase);
    await h.checkpoint(step, { need, settle: 500 });
  };
  await card("won", "end card, won (PLAY AGAIN, BACK TO STORY)");
  await card("lost", "end card, lost");
  await card("lockup", "end card, lockup (TRY AGAIN)", ["again", "skip"]);
}
