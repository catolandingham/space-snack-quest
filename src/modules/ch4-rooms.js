/**
 * Chapter 4's old rooms, moved out of src/game/40-ch4.js when that file was retired. They are still on screen: after a
 * SKIP in a piece, or if a piece cannot open, the story says the lines not yet seen over the old stand (M2 to M4) or the
 * old port (M0, M1, M5), so nothing is lost (ch4-game.js openers). Nothing is new here: this is the old drawing, as it was.
 *   drawPort      the port: sky, the three cans, the gate, the guard bot, Mom and Dad when they are there
 *   drawStand     the stand: the snack stand's front, the poster, the menu, Mom and Dad when they are there
 *   speakerAt     where a speaker's bubble points in a Chapter 4 scene (Zip, Mom, Dad, the guard bot), or null
 * The older program hands over what it needs once (`deps`, src/game/90-input-shell.js); `deps.e` is the canvas it draws on
 * now, read at each draw (the older program swaps it for the sheet tool's pictures).
 */
import { XF, VO, P0, IN, HL, QA } from "./ch4-game.js";

export function createCh4Rooms(deps) {
  const { C, F, Fe, H, L, Mo, Pt, Re, Ut, X, XV, ah, b, c, g, ga, he, m, n, r, ringOf, wV, x, xo, y, yn } = deps;
  const xf = XF, vo = VO, In = IN, Hl = HL, Qa = QA;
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
      m(l - 36, o - 84, 72, 84, 8),
      r("#7d8a99", 3.5),
      C([l - 36, o - 56, l + 36, o - 56], "#59657d", 3),
      C([l - 36, o - 28, l + 36, o - 28], "#59657d", 3),
      m(l - 42, o - 96, 84, 14, 6),
      r("#9aa6b4", 3),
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
      m(20, 300, 140, 110, 20),
      r("#ffcf33", 4),
      g("ZIP", 90, 350, 24, "#7a4a2a", "center", 900),
      xo(130, 352, 0.6));
    for (let s of [200, 760]) (m(s - 10, 120, 20, 260, 3), r("#59657d", 3), m(s - 26, 100, 52, 30, 6), r("#dfe4ea", 3));
    (m(P0.x - 40, 260, 80, 140, 6),
      r("#59657d", 4),
      g("GATE", P0.x, 280, 14, "#ffffff", "center", 900),
      g("\u2192 CRATER ROW", P0.x, 300, 10, "#ffffff", "center", 900));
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
      m(340, 120, 560, 270, 8),
      r("#fff3d6", 5),
      e.beginPath(),
      e.moveTo(320, 130),
      e.lineTo(920, 130),
      e.lineTo(890, 90),
      e.lineTo(350, 90),
      e.closePath(),
      r("#e5533d", 4),
      g((window.SSQ && window.SSQ.snack ? window.SSQ.snack("FAMILY") : "CAKES"), 620, 112, 22, "#ffffff", "center", 900),
      Mo(380, 112, 0.6),
      m(Qa.x - 44, 240, 88, 150, 6),
      r("#8b4a1c", 4),
      F(Qa.x + 28, 320, 5, "#ffcf33"),
      m(In.x - 46, 190, 92, 112, 4),
      r("#ffffff", 3),
      g("MISSING", In.x, 206, 12, "#e5533d", "center", 900),
      XV(In.x, 252, 18, 14, 10, 3, 0),
      wV("#8b4a1c", 2),
      g("HARRY", In.x, 290, 12, y, "center", 900),
      m(Hl.x - 50, 180, 100, 120, 6),
      r(n.found.has("menu") ? "#2a2030" : "#3b414a", 3),
      g(n.found.has("menu") ? "HARRY'S" : "MENU", Hl.x, 210, 12, "#ffffff", "center", 900),
      g(n.found.has("menu") ? "BDAY STACK" : "Stack \xB7 3", Hl.x, 236, 10, "#ffcf33", "center", 800));
    let l = [];
    (H.mom && l.push({ y: 520, d: () => drawParent(H.momX, 520, 1.15, -1, !0) }),
      H.dad && l.push({ y: 521, d: () => drawParent(H.dadX, 521, 1.25, -1, !1) }),
      yn(l),
      l.sort((o, i) => o.y - i.y).forEach((o) => o.d()));
  }
  return { speakerAt, drawPort, drawStand };
}
