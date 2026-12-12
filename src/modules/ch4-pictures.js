/**
 * Chapter 4's old full-screen pictures, moved out of src/game/40-ch4.js (`v2`) when that file was retired: the empty
 * frame (photo4), the slip (slip4) and Mops added to the Guardian Box drawing (gbox4x). The van and house pieces draw
 * them through the game (`drawPanel`, window.drawOldPicture); the old story's panels draw them too. Drawn as they were.
 * `drawPicture(id)` draws one and returns true, or returns false for an id that is not one of these.
 */
export function createCh4Pictures(deps) {
  const { Fe, ah, g, m, r, y } = deps;
  function drawPicture(l) {
    const e = deps.e;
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
      return (
        e.save(),
        e.translate(480, 320),
        e.rotate(0.03),
        m(-220, -230, 440, 460, 4),
        r("#fffaf0", 5),
        g("BLEEP-BLOOP BOTS", 0, -180, 28, "#3478f6", "center", 900),
        g("ORDER RECEIPT", 0, -140, 20, "#59657d", "center", 800),
        g("Replace remaining janitors:", 0, -70, 24, y, "center", 700),
        g("[X] GANITOR: MOPS", 0, -20, 32, "#e5533d", "center", 900),
        g("(all 1 of them)", 150, 4, 14, "#59657d", "center", 700),
        g("EXPRESS DELIVERY", 0, 30, 22, y, "center", 800),
        g("Ordered by:", -60, 110, 20, "#59657d", "center", 700),
        ah(70, 100, 1.2),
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
