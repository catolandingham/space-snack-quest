/**
 * Mops (the goat janitor, "the Ganitor"): every pose of him, drawn here (Brian 2026-11-28: the full set, after the
 * standing test on art/mops-redraw-test). He matches the Employee of the Month photos
 * (docs/approved-art/employee-of-the-month/, photos 01 and 03): thick tan horns curling down at their tips, a fluffy
 * round head with a muzzle, a pink nose, a happy closed eye, a smile and a pink cheek, leaf ears with pink insides, a
 * long narrow white beard (his mop; never a separate mop), the blue jacket with its two collar points, pocket and
 * GANITOR tag, white near legs and light grey far legs with dark hooves, and a tail tuft curling up. The game's thick
 * dark ink outline and flat colours stay, so he fits the rooms.
 *
 * The older program's Fe (src/game/60-frame-draw.js) hands every Mops drawing here through window.SSQ.drawMopsArt
 * (the engine's drawMops / drawMopsOn); without this module it draws a small plain Mops of its own. The pose options
 * are the ones Fe always took, with the same meaning, so every pose keeps its size, feet and timing:
 *   f facing (1 right, -1 left), walk (leg phase), sway (a tilt), eyes ("closed": asleep, a flat line; otherwise his
 *   happy closed eye), mouth ("o" or "open": a round mouth; otherwise a smile), headDown (head 6 lower) or headDrop
 *   (head that much lower), sweep (how far the beard's end swings), noBeard (the snipped beard is drawn over him by
 *   pickup-people-art.js drawSnippedBeard), and the chef hat in the kitchen wash.
 *
 * His shapes are path builders in his own units (facing right, feet at 0, 0), so the morning's close-up
 * (cutaway.js), the snipped beard and the dirty beard (party-cleanup-art.js) draw the same Mops at any size.
 */

export const MOPS_INK = "#1e2430";
export const MOPS_LOOK = Object.freeze({
  white: "#ffffff",
  farLeg: "#dfe3e8",
  hoof: "#4a505c",
  jacket: "#3478f6",
  horn: "#c9a273",
  earPink: "#f6b3c2",
  nose: "#f2a7b6",
  blush: "rgba(244,150,172,.6)",
  beard: "#f4f5f8",
  strand: "#c9ced8",
});

// ---------- his shapes (paths only, his units) ----------

/** A fluffy scalloped oval: the engine's own fluff (XV in 60-frame-draw.js), point for point, in his units. */
function mopsPuffPath(c, cx, cy, rx, ry, bumps, out) {
  for (let t = 0; t <= bumps; t++) {
    const a = (t / bumps) * Math.PI * 2,
      px = cx + Math.cos(a) * rx,
      py = cy + Math.sin(a) * ry;
    if (t === 0) {
      c.moveTo(px, py);
      continue;
    }
    const h = ((t - 0.5) / bumps) * Math.PI * 2;
    c.quadraticCurveTo(cx + Math.cos(h) * (rx + out * 1.6), cy + Math.sin(h) * (ry + out * 1.6), px, py);
  }
  c.closePath();
}
/** His tail tuft, curling up behind. */
export function mopsTailPath(c) {
  mopsPuffPath(c, -19, -24.6, 2.8, 4.4, 7, 0.9);
}
/** His round fluffy body (the same size as ever). */
export function mopsBodyPath(c) {
  mopsPuffPath(c, 0, -17, 17, 9, 14, 2);
}
/** The blue jacket over his back, its hem straight, the white belly fluff below it. */
export function mopsJacketPath(c) {
  c.moveTo(-16.4, -20.6);
  c.quadraticCurveTo(-15, -27.6, -4, -27.4);
  c.quadraticCurveTo(8, -27.2, 13.6, -24.6);
  c.lineTo(15.8, -19);
  c.quadraticCurveTo(16.8, -14.6, 15.6, -11.2);
  c.quadraticCurveTo(0, -9.8, -16, -11.4);
  c.quadraticCurveTo(-17.6, -16, -16.4, -20.6);
  c.closePath();
}
/** The jacket's two collar points at his neck. */
export const MOPS_COLLAR = Object.freeze([Object.freeze([8.8, -25.8, 11.2, -21.4, 13.2, -25.4]), Object.freeze([12.4, -25.4, 14.6, -21.6, 16.2, -24.8])]);
export function mopsCollarPath(c, i) {
  const p = MOPS_COLLAR[i];
  c.moveTo(p[0], p[1]);
  c.lineTo(p[2], p[3]);
  c.lineTo(p[4], p[5]);
  c.closePath();
}
/** The chest pocket under the GANITOR tag. */
export function mopsPocketPath(c) {
  c.moveTo(2.4, -19.4);
  c.lineTo(10, -19.4);
  c.lineTo(10, -15.4);
  c.quadraticCurveTo(6.2, -13.4, 2.4, -15.4);
  c.closePath();
}
/**
 * His long beard (his mop), scalloped down its sides with a ragged end. Its anchors are the old drawing's exactly
 * (Brian 2026-11-28: held items, the snipped beard, bubbles and hearts are placed from them): the chin corners
 * (14.5, -25 + A) and (23.5, -25 + A), the end's points at x 14 to 22.5 between y -3 and 1.5, `sw` moving the end
 * sideways (the mopping sweep) as it always did.
 */
const MOPS_BEARD_END = Object.freeze([
  [14, -2],
  [15, 1],
  [16.5, -2.5],
  [18, 1.5],
  [19.5, -2],
  [21, 1],
  [22.5, -3],
]);
export function mopsBeardPath(c, A = 0, sw = 0) {
  const top = -25 + A,
    n = 4,
    off = (y) => sw * Math.max(0, Math.min(1, (y - top) / (-2 - top))) ** 2; // (the end swings, the chin stays)
  c.moveTo(14.5, top);
  // the near side down: four soft scallops inside the old curve's edge
  for (let i = 1; i <= n; i++) {
    const y0 = top + ((-2 - top) * (i - 1)) / n,
      y1 = top + ((-2 - top) * i) / n,
      ym = (y0 + y1) / 2,
      x1 = 14.5 + (14 - 14.5) * (i / n);
    c.quadraticCurveTo(12.5 + off(ym), ym, x1 + off(y1), y1);
  }
  for (const [x, y] of MOPS_BEARD_END.slice(1)) c.lineTo(x + sw, y);
  // the far side up, scalloped the same, back to the chin
  for (let i = 1; i <= n; i++) {
    const y0 = -3 + ((top + 3) * (i - 1)) / n,
      y1 = -3 + ((top + 3) * i) / n,
      ym = (y0 + y1) / 2,
      x1 = 22.5 + (23.5 - 22.5) * (i / n);
    c.quadraticCurveTo(24.9 + off(ym), ym, x1 + off(y1), y1);
  }
  c.closePath();
}
/** The two grey hair lines down his beard (where they always were). */
export function mopsBeardStrands(A = 0, sw = 0) {
  return [
    [17, -18, 17.5 + sw * 0.7, -5],
    [20.5, -16, 20 + sw * 0.7, -5],
  ];
}
// Each horn's middle line is the old drawing's, point for point (root, curl and tip, so the top of his head stays
// at y -45): two curves, root to top to tip. The horn is now thick at the root and thin at the tip.
const MOPS_HORNS = Object.freeze([
  Object.freeze([
    [13, -34],
    [10, -44],
    [5, -44],
    [2, -43],
    [3, -40],
  ]),
  Object.freeze([
    [20, -35],
    [22, -45],
    [27, -45],
    [30, -44],
    [29, -41],
  ]),
]);
/** One horn tapering along its curve (i 0 the far one, 1 the near one), `A` lower with his head. */
export function mopsHornPath(c, i, A = 0) {
  const H = MOPS_HORNS[i],
    root = 2.1,
    tip = 0.85,
    N = 24,
    pt = (t) => {
      const seg = t < 0.5 ? 0 : 1,
        u = t < 0.5 ? t * 2 : (t - 0.5) * 2,
        [a, b, d] = [H[seg * 2], H[seg * 2 + 1], H[seg * 2 + 2]],
        v = 1 - u;
      return [v * v * a[0] + 2 * v * u * b[0] + u * u * d[0], v * v * a[1] + 2 * v * u * b[1] + u * u * d[1] + A];
    },
    L = [],
    R = [];
  for (let k = 0; k <= N; k++) {
    const t = k / N,
      [x, y] = pt(t),
      [ax, ay] = pt(Math.max(0, t - 0.01)),
      [bx, by] = pt(Math.min(1, t + 0.01)),
      d = Math.hypot(bx - ax, by - ay) || 1,
      w = root + (tip - root) * t;
    L.push([x - ((by - ay) / d) * w, y + ((bx - ax) / d) * w]);
    R.push([x + ((by - ay) / d) * w, y - ((bx - ax) / d) * w]);
  }
  const P = L.concat(R.reverse());
  c.moveTo(P[0][0], P[0][1]);
  for (const [x, y] of P.slice(1)) c.lineTo(x, y);
  c.closePath();
}
/** His leaf ears (white flap, pink inside): [x, turn] each, `A` lower with his head. */
// (the old ears' places, sizes and turns: [x, turn, which way the pink sits])
export const MOPS_EARS = Object.freeze([Object.freeze([8.5, -0.35, -1]), Object.freeze([25.5, 0.35, 1])]);
export function mopsEarPath(c, i, A = 0, inner = false) {
  const [x, rot, k] = MOPS_EARS[i];
  inner ? c.ellipse(x + k * 0.8, -30.8 + A, 3, 1.1, rot, 0, Math.PI * 2) : c.ellipse(x, -31 + A, 5, 2.4, rot, 0, Math.PI * 2);
}
/** His fluffy round head: the old head's outline exactly (centre 17, -29; the top of his head where it was). */
export function mopsHeadPath(c, A = 0) {
  mopsPuffPath(c, 17, -29 + A, 7, 7, 10, 1.6);
}
/** His muzzle at the front of his head, round his mouth (filled over the head; its outline shows only outside it). */
export function mopsMuzzlePath(c, A = 0) {
  c.ellipse(21.6, -25.4 + A, 3.7, 2.7, -0.12, 0, Math.PI * 2);
}
/**
 * His face's pieces in his units, `A` lower with his head. The eye, smile and round mouth are the old drawing's,
 * point for point (his mouth is an anchor: the pink slip and the crumbs are placed from it, loading-bay.js mouthAt).
 */
export const mopsFace = (A = 0) => ({
  blush: [18.6, -26.6 + A, 1.7, 1.05],
  eye: [17.5, -29 + A, 19.25, -30.4 + A, 21, -29 + A], // the happy closed eye: an arc
  sleepEye: [17.5, -29 + A, 21, -29 + A], // asleep: a flat line
  nose: [23.9, -26.9 + A, 1.2, 0.85], // (where his pink dot was, 23.5, -26.5)
  smile: [19.5, -25 + A, 21.3, -23.4 + A, 23.2, -24.8 + A],
  mouth: [22, -24 + A, 1.4, 1.9], // the round "o"
});

// ---------- drawing him in the rooms ----------

/** The older program's helpers he needs (St a stroke with an ink edge, wV fill and ink, C a polyline, m a round rect). */
function mopsPen(e) {
  const St = (l, o, i, s, q, d, A) => {
    e.lineCap = "round";
    if (A) ((e.strokeStyle = MOPS_INK), (e.lineWidth = q + A * 2), e.beginPath(), e.moveTo(l, o), e.lineTo(i, s), e.stroke());
    ((e.strokeStyle = d), (e.lineWidth = q), e.beginPath(), e.moveTo(l, o), e.lineTo(i, s), e.stroke());
  };
  const wV = (fill, line) => {
    ((e.fillStyle = fill), e.fill());
    line && ((e.lineWidth = line), (e.strokeStyle = MOPS_INK), (e.lineJoin = "round"), e.stroke());
  };
  const C = (l, col, wd) => {
    e.beginPath();
    e.moveTo(l[0], l[1]);
    for (let s = 2; s < l.length; s += 2) e.lineTo(l[s], l[s + 1]);
    ((e.strokeStyle = col), (e.lineWidth = wd), (e.lineCap = "round"), (e.lineJoin = "round"), e.stroke());
  };
  const m = (l, o, i, s, q) => {
    const d = Math.max(0, Math.min(q, i / 2, s / 2));
    (e.beginPath(),
      e.moveTo(l + d, o),
      e.arcTo(l + i, o, l + i, o + s, d),
      e.arcTo(l + i, o + s, l, o + s, d),
      e.arcTo(l, o + s, l, o, d),
      e.arcTo(l, o, l + i, o, d),
      e.closePath());
  };
  return { St, wV, C, m };
}

/** The kitchen wash's chef hat (his units, as it always was). */
function drawMopsChefHat(e, P) {
  (e.beginPath(), e.ellipse(16, -70, 9, 16, 0, 0, 7), (e.fillStyle = "#fffaf0"), e.fill());
  (e.beginPath(), e.moveTo(16, -84), e.lineTo(16, -56), (e.strokeStyle = "#d5d0c6"), (e.lineWidth = 1.4), e.stroke());
  (P.m(6, -54, 20, 7, 2), P.wV("#e5533d", 1));
}

/**
 * Mops on `ctx`: (x, y) his feet, `k` his scale, `s` the pose options (above), `chefHat` the kitchen wash's hat.
 * Returns the pose's name for tests ("stand", "asleep", "mouth", "head down", "snipped").
 */
export function drawMopsArt(ctx, x, y, k, s = {}, chefHat = false) {
  const e = ctx,
    P = mopsPen(e),
    L = MOPS_LOOK,
    q = 2,
    A = s.headDrop != null ? s.headDrop : s.headDown ? 6 : 0,
    sw = s.sweep || 0,
    F = mopsFace(A),
    path = (build) => (e.beginPath(), build(e));
  (e.save(), e.translate(x, y), e.scale(k * (s.f || 1), k), s.sway && e.rotate(s.sway));
  const d = Math.sin(s.walk || 0) * 2;
  // shadow
  (e.beginPath(), e.ellipse(0, 1, 22, 3.5, 0, 0, 7), (e.fillStyle = "rgba(30,36,48,.15)"), e.fill());
  // legs where they always were (same feet, same walk): the far pair light grey behind, the near pair white, dark hooves
  // (the old order: far, near, far, near, so the legs overlap as they always did)
  const legs = [
    [-12, d],
    [-6, -d],
    [6, d],
    [12, -d],
  ];
  legs.forEach(([T, R], i) => {
    const far = !(i % 2);
    // (the old legs and hooves, point for point: the hooves are anchors)
    P.St(T, -10, T + R, 0, 3.4, far ? L.farLeg : L.white, q);
    P.St(T + R * 0.75, -2.5, T + R, 0, 3.4, L.hoof, 0);
  });
  (path(mopsTailPath), P.wV(L.white, q));
  (path(mopsBodyPath), P.wV(L.white, q));
  (path(mopsJacketPath), P.wV(L.jacket, 1.6));
  for (const i of [0, 1]) (path((c) => mopsCollarPath(c, i)), P.wV(L.jacket, 1));
  (path(mopsPocketPath), P.wV(L.jacket, 1));
  window.SSQ && window.SSQ.drawGanitorTag && window.SSQ.drawGanitorTag(e, k);
  // the beard, before the head so the muzzle covers its top (snipped: pickup-people-art.js draws the short one over him)
  if (!s.noBeard) {
    (path((c) => mopsBeardPath(c, A, sw)), P.wV(L.beard, q));
    for (const l of mopsBeardStrands(A, sw)) P.C(l, L.strand, 0.8);
  }
  for (const i of [0, 1]) (path((c) => mopsHornPath(c, i, A)), P.wV(L.horn, 1.5));
  for (const i of [0, 1]) {
    (path((c) => mopsEarPath(c, i, A)), P.wV(L.white, 1.6));
    (path((c) => mopsEarPath(c, i, A, true)), (e.fillStyle = L.earPink), e.fill());
  }
  // head and muzzle: the muzzle's outline first and wide, the head over it, then the muzzle filled over the head's line
  (path((c) => mopsMuzzlePath(c, A)), (e.strokeStyle = MOPS_INK), (e.lineWidth = 3.2), e.stroke());
  (path((c) => mopsHeadPath(c, A)), P.wV(L.white, q));
  (path((c) => mopsMuzzlePath(c, A)), (e.fillStyle = L.white), e.fill());
  // face
  (e.beginPath(), e.ellipse(...F.blush, 0, 0, 7), (e.fillStyle = L.blush), e.fill());
  e.beginPath();
  s.eyes === "closed"
    ? (e.moveTo(F.sleepEye[0], F.sleepEye[1]), e.lineTo(F.sleepEye[2], F.sleepEye[3]))
    : (e.moveTo(F.eye[0], F.eye[1]), e.quadraticCurveTo(F.eye[2], F.eye[3], F.eye[4], F.eye[5]));
  ((e.strokeStyle = MOPS_INK), (e.lineWidth = 1.2), (e.lineCap = "round"), e.stroke());
  (e.beginPath(), e.ellipse(...F.nose, 0, 0, 7), (e.fillStyle = L.nose), e.fill(), (e.strokeStyle = MOPS_INK), (e.lineWidth = 0.6), e.stroke());
  const open = s.mouth === "o" || s.mouth === "open";
  open
    ? (e.beginPath(), e.ellipse(...F.mouth, 0, 0, 7), (e.fillStyle = MOPS_INK), e.fill())
    : (e.beginPath(),
      e.moveTo(F.smile[0], F.smile[1]),
      e.quadraticCurveTo(F.smile[2], F.smile[3], F.smile[4], F.smile[5]),
      (e.strokeStyle = MOPS_INK),
      (e.lineWidth = 1),
      e.stroke());
  chefHat && drawMopsChefHat(e, P);
  e.restore();
  return s.noBeard ? "snipped" : s.eyes === "closed" ? "asleep" : open ? "mouth" : A ? "head down" : "stand";
}
