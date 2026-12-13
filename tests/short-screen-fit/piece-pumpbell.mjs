// Pump Bell (Chapter 2): the intro GO, the play screen (the round BELL, the strip, SKIP), and the end cards (won, lost, lockup).
// The piece lists the buttons it is drawing in api.U.buttons, and the bell's circle in api.U.buttonsBell (a button only while the round is on).
import { ready, start, reader } from "../short-screen-fit-piece.mjs";
export const url = "/pieces/pumpbell.html?host=1";
export { ready };
export const controls = reader(() => { const U = window.__pc.U; return U.buttons.concat(U.buttonsBell && window.__pc.S.phase === "play" ? [{ id: "bell", ...U.buttonsBell }] : []); });
export async function run(h) {
  const { page } = h;
  const P = (f, a) => page.evaluate(f, a);
  await start(page);
  await h.checkpoint("start (GO, SKIP)", { need: ["go", "skip"] });
  await P(() => { window.__pc.U.lockUntil = 0; window.__pc.click("go"); });
  await h.until(() => window.__pc.S.phase === "play", 4000);
  await h.checkpoint("playing (bell, SKIP)", { need: ["bell", "skip"], settle: 500 });
  const card = async (phase, step, need) => {
    await P((phase) => { const a = window.__pc, S = a.S; S.phase = phase; S.endAt = S.t - 99; a.U.lockAt = -99; a.U.waitSince = performance.now() - 99999; }, phase);
    await h.until(() => !!window.__pc.U.card, 4000);
    await h.checkpoint(step, { need, settle: 500 });
  };
  await card("won", "end card, won (PLAY AGAIN, BACK TO STORY)", ["again", "back"]);
  await P(() => { const a = window.__pc; a.U.card = null; a.S.phase = "play"; });
  await card("lost", "end card, lost", ["again", "back"]);
  await P(() => { const a = window.__pc; a.U.card = null; a.S.phase = "play"; });
  await card("lockup", "end card, lockup (TRY AGAIN)", ["again", "skip"]);
}
