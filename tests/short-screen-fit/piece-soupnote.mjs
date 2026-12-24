// The soup note (Chapter 2): the intro NEXT, the note desk (word tiles in the tray, CLEAR, FOLD IT, SKIP), a reaction line (NEXT) and the end cards
// (won, lost). The piece's own hook canvas.__sn gives its state, its buttons (S.buttons) and the word tiles in the tray (S.tiles).
import { ready, start, reader } from "../short-screen-fit-piece.mjs";
export const url = "/pieces/soupnote.html?host=1";
export { ready };
export const controls = reader(() => {
  const S = document.querySelector("canvas").__sn.S;
  const tiles = S.mode === "play" ? S.tiles.filter((t) => t.where === "tray").map((t) => ({ id: "tile" + t.id, x: t.x, y: t.y, w: t.w, h: t.h })) : [];
  return S.buttons.concat(tiles);
});
export async function run(h) {
  const { page } = h;
  const P = (f, a) => page.evaluate(f, a);
  const S = (f) => P(`(${f})(document.querySelector("canvas").__sn.S)`);
  await start(page);
  await h.checkpoint("start (NEXT, SKIP)", { need: ["next", "skip"] });
  await h.press("next");
  if ((await S((S) => S.introI)) < 1) throw new Error("a tap on NEXT did not move the intro on"); // the tap lands where the button is drawn, whatever the scale
  await S((S) => { S.mode = "play"; });
  await h.checkpoint("note desk (tiles, CLEAR, FOLD IT, SKIP)", { need: ["clear", "fold", "skip", "tile0"], settle: 600 });
  // Each game shuffles the tray, so one look is luck: 60 shuffles (the same ones every run), and no tile may rest on a button.
  const hit = await P(async () => {
    const S = document.querySelector("canvas").__sn.S, frame = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    let seed = 7;
    const next = (n) => (seed = (seed * 48271) % 2147483647) % n;
    for (let t = 0; t < 60; t++) {
      for (let i = S.order.length - 1; i > 0; i--) { const j = next(i + 1); [S.order[i], S.order[j]] = [S.order[j], S.order[i]]; }
      dispatchEvent(new Event("resize"));
      await frame();
      for (const x of S.tiles) for (const b of S.buttons) if (x.where === "tray" && x.home.x < b.x + b.w && b.x < x.home.x + x.w && x.home.y < b.y + b.h && b.y < x.home.y + x.h) return `"${x.text}" on ${b.id}, shuffle ${t}`;
    }
    return "";
  });
  if (hit) throw new Error(`a word tile rests on a button: ${hit}`);
  await S((S) => { S.mode = "react"; S.react = { ok: false, say: "Hmm.", cold: false }; S.nextAt = 0; });
  await h.checkpoint("reaction line (NEXT)", { need: ["next", "skip"], settle: 500 });
  await S((S) => { S.end = { won: true, reason: "", points: 120, best: false, note: { words: ["You", "are", "not"], sig: "Squatch" }, shownAt: 0 }; S.mode = "end"; });
  await h.checkpoint("end card, won (PLAY AGAIN, BACK TO THE STORY)", { need: ["again", "back"], settle: 500 });
  await S((S) => { S.end = { won: false, reason: "paper", points: 0, best: false, note: null, shownAt: 0 }; S.mode = "end"; });
  await h.checkpoint("end card, lost", { need: ["again", "back"], settle: 500 });
}
