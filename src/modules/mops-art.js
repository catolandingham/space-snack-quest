/**
 * Mops (the goat janitor, "the Ganitor"): his whole drawing, moved here from Fe in src/game/60-frame-draw.js
 * (the older program calls window.SSQ.drawMopsArt; Fe keeps only the warm cone).
 *
 * TEST (branch art/mops-redraw-test, asked for by Brian): his plain standing / walking look is redrawn to match the
 * Employee of the Month photos (docs/approved-art/employee-of-the-month/, photos 01 and 03): thick tan curled horns,
 * a fluffy round head with a muzzle, pink nose, closed happy eye, smile and blush, leaf ears, a long narrow white
 * beard (his mop; never a separate mop), the blue jacket with its collar, pocket and GANITOR tag, a curled tail tuft.
 * Same size, four legs, side view, feet where they were. The game's dark ink outline and flat colours stay.
 *
 * Every other pose (asleep, turned, bleating, eating, mopping, snipped beard, the small HUD faces) draws exactly as
 * before: drawMopsClassic is the old Fe drawing, unchanged line for line.
 *
 * Units: Mops units, facing right, feet at y 0 (the caller's scale and facing are applied here, as Fe did).
 */

const MOPS_INK = "#1e2430";

/** The older program's drawing helpers (XV, wV, St, F, m, X, r, C), bound to one context, same maths. */
function mopsPen(e) {
  const y = MOPS_INK;
  function XV(l, o, i, s, q, d, A = 0) {
    e.beginPath();
    for (let T = 0; T <= q; T++) {
      let R = A + (T / q) * Math.PI * 2,
        P = l + Math.cos(R) * i,
        _ = o + Math.sin(R) * s;
      if (T === 0) {
        e.moveTo(P, _);
        continue;
      }
      let $ = A + ((T - 0.5) / q) * Math.PI * 2;
      e.quadraticCurveTo(l + Math.cos($) * (i + d * 1.6), o + Math.sin($) * (s + d * 1.6), P, _);
    }
    e.closePath();
  }
  function wV(l, o) {
    ((e.fillStyle = l), e.fill(), o && ((e.lineWidth = o), (e.strokeStyle = y), (e.lineJoin = "round"), e.stroke()));
  }
  function St(l, o, i, s, q, d, A) {
    ((e.lineCap = "round"),
      A && ((e.strokeStyle = y), (e.lineWidth = q + A * 2), e.beginPath(), e.moveTo(l, o), e.lineTo(i, s), e.stroke()),
      (e.strokeStyle = d),
      (e.lineWidth = q),
      e.beginPath(),
      e.moveTo(l, o),
      e.lineTo(i, s),
      e.stroke());
  }
  function F(l, o, i, s) {
    (e.beginPath(), e.arc(l, o, i, 0, 7), (e.fillStyle = s), e.fill());
  }
  function m(l, o, i, s, q) {
    let d = Math.max(0, Math.min(q, i / 2, s / 2));
    (e.beginPath(),
      e.moveTo(l + d, o),
      e.arcTo(l + i, o, l + i, o + s, d),
      e.arcTo(l + i, o + s, l, o + s, d),
      e.arcTo(l, o + s, l, o, d),
      e.arcTo(l, o, l + i, o, d),
      e.closePath());
  }
  function X(l, o, i, s) {
    (e.beginPath(), e.ellipse(l, o, Math.abs(i), Math.abs(s), 0, 0, Math.PI * 2));
  }
  function r(l, o = 2) {
    (l && ((e.fillStyle = l), e.fill()),
      o && ((e.strokeStyle = y), (e.lineWidth = o), (e.lineJoin = "round"), (e.lineCap = "round"), e.stroke()));
  }
  function C(l, o, i) {
    e.beginPath(), e.moveTo(l[0], l[1]);
    for (let s = 2; s < l.length; s += 2) e.lineTo(l[s], l[s + 1]);
    ((e.strokeStyle = o), (e.lineWidth = i), (e.lineCap = "round"), (e.lineJoin = "round"), e.stroke());
  }
  return { e, XV, wV, St, F, m, X, r, C };
}

/** The kitchen wash's chef hat (in his units, inside his transform). */
function drawMopsChefHat(P) {
  const { e, m, r } = P;
  (e.beginPath(),
    e.ellipse(16, -70, 9, 16, 0, 0, 7),
    (e.fillStyle = "#fffaf0"),
    e.fill(),
    e.beginPath(),
    e.moveTo(16, -84),
    e.lineTo(16, -56),
    (e.strokeStyle = "#d5d0c6"),
    (e.lineWidth = 1.4),
    e.stroke(),
    m(6, -54, 20, 7, 2),
    r("#e5533d", 1));
}

/** True for his plain standing / walking look (the one the rooms use), which gets the redrawn art. */
export function mopsStandingPose(ctx, s = {}) {
  return (
    !s.eyes &&
    !s.mouth &&
    !s.noBeard &&
    s.headDrop == null &&
    !s.headDown &&
    !s.sweep &&
    // the small HUD / switch-card faces (58 px canvases) keep their old look
    !!ctx.canvas &&
    ctx.canvas.width > 64
  );
}

/** The older program's Mops (Fe): x, y = his feet, k = scale, s = pose options, chefHat = the kitchen wash hat. */
export function drawMopsArt(ctx, x, y, k, s = {}, chefHat = false) {
  if (mopsStandingPose(ctx, s)) return (drawMopsStanding(ctx, x, y, k, s, chefHat), "standing");
  return (drawMopsClassic(ctx, x, y, k, s, chefHat), "classic");
}

/** The old drawing from Fe, unchanged (every pose but the plain standing one). */
function drawMopsClassic(e, l, o, i, s, chefHat) {
  const P = mopsPen(e),
    { XV, wV, St, F, m, X, r, C } = P,
    y = MOPS_INK;
  let q = 2;
  (e.save(), e.translate(l, o), e.scale(i * (s.f || 1), i), s.sway && e.rotate(s.sway));
  let d = Math.sin(s.walk || 0) * 2;
  (e.beginPath(),
    e.ellipse(0, 1, 22, 3.5, 0, 0, 7),
    (e.fillStyle = "rgba(30,36,48,.15)"),
    e.fill(),
    [
      [-12, d],
      [-6, -d],
      [6, d],
      [12, -d],
    // Near legs white, far legs light grey, each with a dark hoof (mops-approved-nov8.png).
    ].forEach(([T, R], i) => (St(T, -10, T + R, 0, 3.4, i % 2 ? "#ffffff" : "#dfe3e8", q), St(T + R * 0.75, -2.5, T + R, 0, 3.4, "#4a505c", 0))),
    // His short tail, up at the rump (mops-approved-nov8.png). Drawn first so the body covers its root.
    XV(-19, -24, 3, 4.5, 6, 1, 0),
    wV("#ffffff", q),
    XV(0, -17, 17, 9, 14, 2, 0),
    wV("#ffffff", q),
    // His blue work shirt (Brian's Nov 8 picture): over the back, white belly below, a two-point collar at
    // the neck, a chest pocket with a white oval name patch. No badge. Squatch wears the spare from the wardrobe.
    e.beginPath(),
    e.ellipse(0, -17, 18, 10, 0, Math.PI * 1.09, Math.PI * 1.91),
    e.lineTo(16, -12),
    e.quadraticCurveTo(0, -10, -16, -12),
    e.closePath(),
    r("#3478f6", 1.2),
    [
      [4, -24.6, 8, -18.6, 10.5, -23.8],
      [9.5, -24.2, 12.5, -18.8, 14.5, -24.6],
    ].forEach(([a, b, c2, d2, f2, g2]) => (e.beginPath(), e.moveTo(a, b), e.lineTo(c2, d2), e.lineTo(f2, g2), e.closePath(), r("#3478f6", 1))),
    m(3, -19, 6, 6, 1.5),
    r("#3478f6", 1),
    // His GANITOR name tag on the pocket (Brian 2026-11-26; src/modules/ganitor.js); without it, the old name patch.
    window.SSQ && window.SSQ.drawGanitorTag ? window.SSQ.drawGanitorTag(e, i) : (X(6, -19, 2.2, 1.1), r("#ffffff", 0.8)));
  // headDrop lowers his head (the morning cutaway); sweep swings the beard's ragged end (mopping);
  // noBeard leaves the beard to the caller (the cutaway draws it dunking and twisting).
  let A = s.headDrop != null ? s.headDrop : s.headDown ? 6 : 0,
    sw = s.sweep || 0;
  // The beard is his mop: narrow, from his chin to the floor in front of his chest, ragged at the ends.
  (s.noBeard ||
    (e.beginPath(),
    e.moveTo(14.5, -25 + A),
    e.quadraticCurveTo(12.5 + sw * 0.4, -12, 14 + sw, -2),
    e.lineTo(15 + sw, 1),
    e.lineTo(16.5 + sw, -2.5),
    e.lineTo(18 + sw, 1.5),
    e.lineTo(19.5 + sw, -2),
    e.lineTo(21 + sw, 1),
    e.lineTo(22.5 + sw, -3),
    e.quadraticCurveTo(25 + sw * 0.4, -13, 23.5, -25 + A),
    e.closePath(),
    wV("#f4f5f8", q),
    C([17, -18, 17.5 + sw * 0.7, -5], "#c9ced8", 0.8),
    C([20.5, -16, 20 + sw * 0.7, -5], "#c9ced8", 0.8)),
    // Floppy ears with pink insides, one each side of the head, under it so the fluff covers their roots.
    [
      [8.5, -0.35, -1],
      [25.5, 0.35, 1],
    ].forEach(([x0, rot, k]) => (e.beginPath(), e.ellipse(x0, -31 + A, 5, 2.4, rot, 0, 7), wV("#ffffff", 1.6), e.beginPath(), e.ellipse(x0 + k * 0.8, -30.8 + A, 3, 1.1, rot, 0, 7), (e.fillStyle = "#f6b3c2"), e.fill())),
    XV(17, -29 + A, 7, 7, 10, 1.6, 0),
    wV("#ffffff", q),
    e.beginPath(),
    e.moveTo(13, -34 + A),
    e.quadraticCurveTo(10, -44 + A, 5, -44 + A),
    e.quadraticCurveTo(2, -43 + A, 3, -40 + A),
    e.moveTo(20, -35 + A),
    e.quadraticCurveTo(22, -45 + A, 27, -45 + A),
    e.quadraticCurveTo(30, -44 + A, 29, -41 + A),
    (e.strokeStyle = y),
    (e.lineWidth = 4.6),
    (e.lineCap = "round"),
    e.stroke(),
    (e.strokeStyle = "#c9ad84"),
    (e.lineWidth = 2.6),
    e.stroke(),
    // Eyes closed, as in the picture: a soft smiling arc, or a flat line when he is asleep.
    e.beginPath(),
    e.moveTo(17.5, -29 + A),
    s.eyes === "closed" ? e.lineTo(21, -29 + A) : e.quadraticCurveTo(19.25, -30.4 + A, 21, -29 + A),
    (e.strokeStyle = y),
    (e.lineWidth = 1.2),
    (e.lineCap = "round"),
    e.stroke(),
    F(23.5, -26.5 + A, 1.1, "#f2a7b6"),
    // "o" (yawn, pant, shout) and "open" (singing) draw the round mouth; otherwise he smiles.
    s.mouth === "o" || s.mouth === "open"
      ? (e.beginPath(), e.ellipse(22, -24 + A, 1.4, 1.9, 0, 0, 7), (e.fillStyle = y), e.fill())
      : (e.beginPath(), e.moveTo(19.5, -25 + A), e.quadraticCurveTo(21.3, -23.4 + A, 23.2, -24.8 + A), (e.strokeStyle = y), (e.lineWidth = 1), e.stroke()),
    // No mop stick: his beard is his mop (DECISIONS C2). Callers still pass `mop`; it draws nothing.
    chefHat && drawMopsChefHat(P),
    e.restore());
}

// ---------- the redrawn standing look (Employee of the Month photos) ----------

const MOPS_LOOK = Object.freeze({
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

/** A fluffy scalloped oval (like XV), turned by rot, with its points in his units (no extra transform). */
function mopsPuff(e, cx, cy, rx, ry, rot, bumps, out) {
  const c = Math.cos(rot),
    sn = Math.sin(rot),
    at = (a, gx, gy) => [cx + Math.cos(a) * gx * c - Math.sin(a) * gy * sn, cy + Math.cos(a) * gx * sn + Math.sin(a) * gy * c];
  e.beginPath();
  for (let t = 0; t <= bumps; t++) {
    const a = (t / bumps) * Math.PI * 2,
      [px, py] = at(a, rx, ry);
    if (t === 0) {
      e.moveTo(px, py);
      continue;
    }
    const [qx, qy] = at(((t - 0.5) / bumps) * Math.PI * 2, rx + out * 1.6, ry + out * 1.6);
    e.quadraticCurveTo(qx, qy, px, py);
  }
  e.closePath();
}

/** A thick horn that tapers along a curve (root p0 to tip p3), filled tan with an ink outline. */
function mopsHorn(e, p0, p1, p2, p3, root, tip) {
  const N = 18,
    pt = (t) => {
      const u = 1 - t;
      return [0, 1].map((j) => u * u * u * p0[j] + 3 * u * u * t * p1[j] + 3 * u * t * t * p2[j] + t * t * t * p3[j]);
    },
    L = [],
    R = [];
  for (let n = 0; n <= N; n++) {
    const t = n / N,
      [x, y] = pt(t),
      [ax, ay] = pt(Math.max(0, t - 0.02)),
      [bx, by] = pt(Math.min(1, t + 0.02)),
      dx = bx - ax,
      dy = by - ay,
      len = Math.hypot(dx, dy) || 1,
      w = root + (tip - root) * t;
    L.push([x - (dy / len) * w, y + (dx / len) * w]);
    R.push([x + (dy / len) * w, y - (dx / len) * w]);
  }
  const P = L.concat(R.reverse());
  e.beginPath();
  e.moveTo(P[0][0], P[0][1]);
  for (const [x, y] of P.slice(1)) e.lineTo(x, y);
  e.closePath();
  ((e.fillStyle = MOPS_LOOK.horn), e.fill());
  ((e.strokeStyle = MOPS_INK), (e.lineWidth = 1.5), (e.lineJoin = "round"), e.stroke());
}

/** His plain standing / walking look, redrawn from the Employee of the Month photos. */
function drawMopsStanding(e, x, y0, k, s, chefHat) {
  const P = mopsPen(e),
    { wV, St, C } = P,
    L = MOPS_LOOK,
    q = 2;
  (e.save(), e.translate(x, y0), e.scale(k * (s.f || 1), k), s.sway && e.rotate(s.sway));
  const d = Math.sin(s.walk || 0) * 2;
  // shadow (as before)
  (e.beginPath(), e.ellipse(0, 1, 22, 3.5, 0, 0, 7), (e.fillStyle = "rgba(30,36,48,.15)"), e.fill());
  // legs where they were (same feet, same walk): the far pair light grey behind, the near pair white, dark hooves
  const legs = [
    [-12, d, 0],
    [-6, -d, 1],
    [6, d, 0],
    [12, -d, 1],
  ];
  for (const far of [1, 0])
    for (const [T, R, f] of legs) {
      if (f !== far) continue;
      St(T, -10, T + R * 0.8, -2.6, 3.6, far ? L.farLeg : L.white, q);
      St(T + R * 0.75, -2.6, T + R, 0, 4, L.hoof, 0);
    }
  // tail tuft, curling up behind
  (mopsPuff(e, -19.6, -25.6, 2.3, 4.3, -0.55, 7, 0.9), wV(L.white, q));
  // body (as before)
  (P.XV(0, -17, 17, 9, 14, 2, 0), wV(L.white, q));
  // the blue jacket over his back, straight hem, white belly fluff below it
  e.beginPath();
  e.moveTo(-16.4, -20.6);
  e.quadraticCurveTo(-15, -27.6, -4, -27.4);
  e.quadraticCurveTo(8, -27.2, 13.6, -24.6);
  e.lineTo(15.8, -19);
  e.quadraticCurveTo(16.8, -14.6, 15.6, -11.2);
  e.quadraticCurveTo(0, -9.8, -16, -11.4);
  e.quadraticCurveTo(-17.6, -16, -16.4, -20.6);
  e.closePath();
  P.r(L.jacket, 1.6);
  // the two collar points
  for (const c of [
    [8.8, -25.8, 11.2, -21.4, 13.2, -25.4],
    [12.4, -25.4, 14.6, -21.6, 16.2, -24.8],
  ]) {
    (e.beginPath(), e.moveTo(c[0], c[1]), e.lineTo(c[2], c[3]), e.lineTo(c[4], c[5]), e.closePath(), P.r(L.jacket, 1));
  }
  // chest pocket, and the GANITOR tag above it (ganitor.js, with the Mop-Off star)
  e.beginPath();
  e.moveTo(2.4, -19.4);
  e.lineTo(10, -19.4);
  e.lineTo(10, -15.4);
  e.quadraticCurveTo(6.2, -13.4, 2.4, -15.4);
  e.closePath();
  P.r(L.jacket, 1);
  window.SSQ && window.SSQ.drawGanitorTag && window.SSQ.drawGanitorTag(e, k);
  // the long white beard (his mop): from under his chin to the floor, ragged at the end
  e.beginPath();
  e.moveTo(15, -25.6);
  for (const [cx, cy, px, py] of [
    [12.4, -23.6, 13.8, -21.2],
    [12, -18.6, 13.4, -16.2],
    [11.8, -13.6, 13.2, -11],
    [11.8, -8.4, 13.4, -6],
    [12.2, -3.6, 14, -1.6],
  ])
    e.quadraticCurveTo(cx, cy, px, py);
  for (const [px, py] of [
    [14.6, 1],
    [16, -1.4],
    [17.3, 1.4],
    [18.6, -1.2],
    [19.8, 0.9],
    [20.6, -2.2],
  ])
    e.lineTo(px, py);
  for (const [cx, cy, px, py] of [
    [22.6, -4.4, 21.6, -6.8],
    [23, -9.4, 21.8, -11.8],
    [23.2, -14.4, 21.9, -16.8],
    [23.2, -19.6, 21.9, -22],
    [23, -24.4, 21.8, -25.8],
  ])
    e.quadraticCurveTo(cx, cy, px, py);
  e.closePath();
  wV(L.beard, q);
  (C([16.6, -20, 16.2, -12, 16.9, -4.5], L.strand, 0.8), C([19.3, -19, 19.6, -11, 18.9, -5], L.strand, 0.8));
  // thick tan horns curling back and down at the tips (behind the head's fluff)
  mopsHorn(e, [13.8, -35.2], [12.6, -44.6], [3.6, -46.8], [5.8, -39.4], 2.3, 0.8);
  mopsHorn(e, [20.4, -35.8], [22.4, -45], [31.4, -46.8], [29.2, -39.6], 2.3, 0.8);
  // leaf ears with pink insides
  for (const [ex, rot] of [
    [8.4, -0.32],
    [26.6, 0.32],
  ]) {
    (e.beginPath(), e.ellipse(ex, -31.4 + 0, 5.4, 2.4, rot, 0, 7), wV(L.white, 1.6));
    (e.beginPath(), e.ellipse(ex, -31.4, 3.3, 1.1, rot, 0, 7), (e.fillStyle = L.earPink), e.fill());
  }
  // head: a fluffy round head with a muzzle in front (the muzzle's outline only shows outside the head)
  ((e.beginPath(), e.ellipse(21.6, -26.6, 3.9, 3.1, -0.15, 0, 7)), (e.strokeStyle = MOPS_INK), (e.lineWidth = 3.2), e.stroke());
  (mopsPuff(e, 17.4, -30.4, 7.2, 7, 0, 12, 0.9), wV(L.white, q));
  (e.beginPath(), e.ellipse(21.6, -26.6, 3.9, 3.1, -0.15, 0, 7), (e.fillStyle = L.white), e.fill());
  // face: blush, closed happy eye, pink nose, smile
  (e.beginPath(), e.ellipse(19.2, -27.4, 1.9, 1.2, 0, 0, 7), (e.fillStyle = L.blush), e.fill());
  (e.beginPath(), e.moveTo(17.3, -30.6), e.quadraticCurveTo(19, -32.6, 20.7, -30.6));
  ((e.strokeStyle = MOPS_INK), (e.lineWidth = 1.2), (e.lineCap = "round"), e.stroke());
  (e.beginPath(), e.ellipse(24.9, -27.6, 1.3, 0.9, 0, 0, 7), (e.fillStyle = L.nose), e.fill());
  ((e.strokeStyle = MOPS_INK), (e.lineWidth = 0.6), e.stroke());
  (e.beginPath(), e.moveTo(21.4, -24.7), e.quadraticCurveTo(23, -23.2, 24.6, -24.6));
  ((e.strokeStyle = MOPS_INK), (e.lineWidth = 1), e.stroke());
  chefHat && drawMopsChefHat(P);
  e.restore();
}
