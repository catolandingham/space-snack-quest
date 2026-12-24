/**
 * Chapter 4's old full-screen pictures, moved out of src/game/40-ch4.js (`v2`) when that file was retired: the empty
 * frame (photo4), the slip (slip4) and Mops added to the Guardian Box drawing (gbox4x). The ship's hold and house pieces draw
 * them through the game (`drawPanel`, window.drawOldPicture); the old story's panels draw them too. Drawn as they were.
 * The postcard (Chapter 2's diner and the ending) is here too, with the family cake's one drawing on it.
 * The ending's two score cards go through here too (ch4-end-cards.js): the game shows them itself when the ending's page cannot open.
 * `drawPicture(id)` draws one and returns true, or returns false for an id that is not one of these.
 */
import { drawPinkSheet } from "./escape-art.js";
import { drawMarsCake } from "./ch4-cake.js";
import { FAMILY } from "./snack-name.js";
import { drawEndCard } from "./ch4-end-cards.js";

export function createCh4Pictures(deps) {
  const { Fe, g, m, r } = deps;
  function drawPicture(l) {
    const e = deps.e;
    // the ending's two score cards, shown by the game itself when the ending's page could not open: page text on the chapter board
    if (drawEndCard(l)) return !0;
    if (l === "photo4")
      return (
        e.save(),
        e.translate(480, 320),
        m(-170, -200, 340, 400, 8),
        r("#e8c38f", 5),
        m(-130, -160, 260, 280, 4),
        r("#ffffff", 3),
        g("(saved for)", 0, -10, 22, "#8a93a3", "center", 700),
        g("HARRY", 0, 160, 34, "#e5533d", "center", 900),
        e.restore(),
        !0
      );
    if (l === "slip4")
      // Chapter 1's own pink order sheet (Brian, 2026-12-12: "show Chapter 1's own pink sheet"): drawn by the one function
      // Chapter 1 draws it with (escape-art.js drawPinkSheet), with the ORDER MORE ROBOTS box ticked by his paw print and
      // the office code (office-code.js) in pen. It is the same sheet the Chapter 1 evening pictures show, not a copy of it.
      return e.save(), e.translate(480, 320), e.rotate(0.03), drawPinkSheet(e, -170, -221, 340, { t: 0, paw: !0, text: !0 }), e.restore(), !0;
    if (l === "postcard")
      return (
        e.save(),
        e.translate(480, 320),
        e.rotate(-0.04),
        m(-260, -170, 520, 340, 10),
        r("#fff3d6", 5),
        g("Greetings from MARS!", 0, -125, 34, "#e5533d", "center", 900),
        g(`Big furry ${FAMILY.name}!`, 0, -72, 26, "#1e2430", "center", 800),
        drawMarsCake(e, 0, 6, 74, !1),
        g("Wish you were here \u2014 B.", 244, 142, 20, "#59657d", "right", 700),
        e.restore(),
        !0
      );
    if (l === "gbox4x")
      return (
        e.save(),
        e.translate(530, 120),
        e.rotate(0.03),
        Fe(320, 196, 0.95, { f: -1 }),
        e.save(),
        e.translate(200, 112),
        e.rotate(-0.08),
        g("+ MOPS!", 0, 0, 26, "#2bc48a", "center", 900),
        e.restore(),
        e.restore(),
        !0
      );
    return !1;
  }
  return { drawPicture };
}
