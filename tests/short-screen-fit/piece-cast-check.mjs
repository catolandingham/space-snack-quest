// The cast check piece: one screen, a button at the bottom (#back).
import { ready, dom } from "../short-screen-fit-piece.mjs";
export const url = "/pieces/cast-check.html?host=1";
export { ready };
export const controls = (page) => dom(page);
// no viewport-fit=cover on this page, so the visible area is its whole layout viewport
export const sizes = (s) => !s.inset;
export async function run(h) {
  await h.checkpoint("start", { need: ["back"] });
}
