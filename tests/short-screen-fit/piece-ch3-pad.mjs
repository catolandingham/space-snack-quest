// Zip's pad (Chapter 3): its first part, stepped to its first line (NEXT, SKIP) and to its must-do. Buttons are read from the piece's U.buttons.
import { ready, start, reader } from "../short-screen-fit-piece.mjs";
export const url = "/pieces/ch3-pad.html?host=1";
export { ready };
// no viewport-fit=cover on this page, so the visible area is its whole layout viewport (in the game, the game's frame ends above the browser's bar)
export const sizes = (s) => !s.inset;
export const controls = reader(() => window.__pc.U.buttons);
export async function run(h) {
  const until = (what) => h.page.evaluate((what) => { const a = window.__pc; for (let n = 0; n < 4000; n++) { if (what === "line" ? a.core.waiting() : a.core.goal()) return true; if (a.core.waiting()) a.click("next"); else a.tick(0.05); } return false; }, what);
  await start(h.page);
  if (!(await until("line"))) throw new Error("no line came");
  await h.checkpoint("a line (NEXT, SKIP)", { need: ["next", "skip"] });
  if (!(await until("goal"))) throw new Error("no must-do came");
  await h.checkpoint("the poster (SKIP)", { need: ["skip"] });
}
