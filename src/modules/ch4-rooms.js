/**
 * Chapter 4's old rooms, moved out of src/game/40-ch4.js when that file was retired. They are still on screen: after a
 * SKIP in a piece, or if a piece cannot open, the story says the lines not yet seen over the old stand (M2 to M4) or the
 * old port (M0, M1, M5), so nothing is lost (ch4-game.js openers). The can, the gate, the towers, Zip's ship and the stand are
 * the pieces' own drawings (ch4-art.js), so a thing looks the same after a SKIP.
 *   drawPort      the port: sky, the three cans, the gate, the guard bot, Mom and Dad when they are there
 *   drawStand     the stand: the snack stand's front, the poster, the menu, Mom and Dad when they are there
 *   speakerAt     where a speaker's bubble points in a Chapter 4 scene (Zip, Mom, Dad, the guard bot), or null
 * The older program hands over what it needs once (`deps`, src/game/90-input-shell.js); `deps.e` is the canvas it draws on
 * now, read at each draw (the older program swaps it for the sheet tool's pictures).
 */
import { XF, VO, P0 } from "./ch4-game.js";
import { drawCh4Can, drawCh4Gate, drawCh4Ship, drawCh4Stand, drawCh4Tower } from "./ch4-art.js";

export function createCh4Rooms(deps) {
  const { C, F, H, L, Pt, Re, Ut, X, b, c, g, ga, he, m, n, r, ringOf, x, y, yn } = deps;
  const xf = XF, vo = VO;
  function speakerAt(l) {
    if (!n.scene.startsWith("M")) return null;
    if (l === "pbot") {
      let o = H.bot;
      return o ? { x: o.x, y: o.y - 90 } : { x: c / 2, y: 200 };
    }
    return l === "zip" ? { x: vo.x + 60, y: 300 } : l === "mom" ? { x: H.momX, y: 330 } : l === "dad" ? { x: H.dadX, y: 320 } : null;
  }
  function drawParent(l, o, i, s, q) {
    (Re(l, o, he * i, { f: s }), q && (X(l - 14, o - 150 * i, 12, 7), r("#ff5fa8", 2), X(l + 6, o - 150 * i, 12, 7), r("#ff5fa8", 2)));
  }
  function drawBot(l) {
    let { x: i, y: s, f: q } = l;
    (X(i, s, 30, 8),
      r("rgba(30,36,48,.18)", 0),
      m(i - 26, s - 70, 52, 62, 10),
      r("#dfe4ea", 3),
      m(i - 18, s - 60, 36, 18, 6),
      r("#1e2430", 2),
      F(i + q * 6, s - 51, 4, l.look > 0 ? "#ffcf33" : "#e5533d"),
      g("PORT", i, s - 26, 10, y, "center", 900),
      L(i - 14, s - 4, 7),
      r("#59657d", 2),
      L(i + 14, s - 4, 7),
      r("#59657d", 2));
  }
  function drawCan(l, o, i) {
    (i === 0 && ringOf("can"),
      drawCh4Can(deps.e, l, o, 1),
      n.sqPose === "hidden" && x.spot === 90 + i && ga(l, o - 70),
      x.sing && x.spot === 90 + i && Pt(l + 34, o - 120 - ((n.T * 30) % 30)));
  }
  function drawPort() {
    const e = deps.e;
    let l = H.phase.startsWith("m5");
    if (((e.fillStyle = l ? "#0d1020" : "#c96a43"), e.fillRect(0, 0, c, b), l))
      for (let s = 0; s < 40; s++) F((s * 131) % c, (s * 41) % 300, 1.6, "#ffffff");
    ((e.fillStyle = l ? "#4a3a3a" : "#a8553a"),
      e.fillRect(0, 380, c, b - 380),
      C([0, 380, c, 380], y, 4),
      drawCh4Ship(e, 110, 350, 1.2, { ramp: 0.5 }));
    for (let s of [270, 750]) drawCh4Tower(e, s, 388, 1.7, { ax: s > 500 ? -0.7 : 0.7 });
    drawCh4Gate(e, P0.x - 25, 380, 1, { sx: -64, sy: -184 });
    let o = [];
    xf.forEach((s, q) => o.push({ y: s.y, d: () => drawCan(s.x, s.y, q) }));
    let i = H.bot;
    (i && o.push({ y: i.y, d: () => drawBot(i) }),
      H.mom && o.push({ y: 540, d: () => drawParent(H.momX, 540, 1.15, -1, !0) }),
      H.dad && o.push({ y: 541, d: () => drawParent(H.dadX, 541, 1.25, -1, !1) }),
      yn(o),
      x.sing &&
        n.sqPose !== "hidden" &&
        o.push({
          y: 999,
          d: () => Pt(n.sq.x + 30, n.sq.y - 170 - ((n.T * 30) % 30)),
        }),
      o.sort((s, q) => s.y - q.y).forEach((s) => s.d()));
  }
  function drawStand() {
    const e = deps.e;
    ((e.fillStyle = "#e0875a"),
      e.fillRect(0, 0, c, b),
      Ut("mars", 120, 90, 40),
      (e.fillStyle = "#b5623e"),
      e.fillRect(0, 380, c, b - 380),
      C([0, 380, c, 380], y, 4),
      drawCh4Stand(e, 620, 390, 1.2));
    let l = [];
    (H.mom && l.push({ y: 520, d: () => drawParent(H.momX, 520, 1.15, -1, !0) }),
      H.dad && l.push({ y: 521, d: () => drawParent(H.dadX, 521, 1.25, -1, !1) }),
      yn(l),
      l.sort((o, i) => o.y - i.y).forEach((o) => o.d()));
  }
  return { speakerAt, drawPort, drawStand };
}
