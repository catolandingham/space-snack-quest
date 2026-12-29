// Boarding Zip's pretzel ship (the end of Chapter 2): NEXT, then BOARD, then two more NEXT lines. A scene to watch, so SKIP comes
// up 3 seconds in (the game's rule, src/modules/skip.js) and stays. All page buttons.
import { ready, start, dom } from "../short-screen-fit-piece.mjs";
export const url = "/pieces/zip-ride.html?host=1";
export { ready };
export const controls = (page) => dom(page);
export const sizes = (s) => !s.inset; // no viewport-fit=cover here
export async function run(h) {
  const click = (id) => h.page.evaluate((id) => document.getElementById(id).click(), id);
  await start(h.page);
  await h.checkpoint("line, SKIP not up yet (NEXT)", { need: ["next"] });
  await h.until(() => !document.getElementById("skip").hidden, 5000);
  await h.checkpoint("line (NEXT, SKIP)", { need: ["next", "skip"] });
  await click("next");
  await h.checkpoint("board (BOARD, SKIP)", { need: ["board", "skip"] });
  await click("board");
  await h.checkpoint("Phobos line (NEXT, SKIP)", { need: ["next", "skip"] });
  await click("next");
  await h.checkpoint("Mars line (NEXT, SKIP)", { need: ["next", "skip"] });
}
