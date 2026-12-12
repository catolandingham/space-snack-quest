// Zip finds them (Chapter 3): one scene, NEXT and SKIP are page buttons.
import { ready, start, dom } from "../short-screen-fit-piece.mjs";
export const url = "/pieces/ch3-found.html?host=1";
export { ready };
export const controls = (page) => dom(page);
export const sizes = (s) => !s.inset; // no viewport-fit=cover here
export async function run(h) {
  await start(h.page);
  await h.checkpoint("start (NEXT, SKIP)", { need: ["next", "skip"] });
  await h.page.evaluate(() => document.getElementById("next").click());
  await h.until(() => !!window.__end);
}
