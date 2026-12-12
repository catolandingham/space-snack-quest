/* Squatch and Mops for every ship page. One copy, loaded by each page.
 * Brian, 2026-12-11: the poses are approved, except Mops sitting (his legs were floating under his body).
 * Sitting now folds the legs up onto the belly. Do not add a pose here without a still for him.
 */
function drawSquatch(ctx, x, y, size, mood) {
  const INK = "#1e2430";
  const q = { fur: "#6b4428", dark: "#55351f", mask: "#f4c39a", ear: "#d98c62", head: 15, bodyW: 11.5, bodyH: 14, arm: 12, leg: 7, out: 2, amp: 2.2 };
  const w = " " + String(mood || "idle").toLowerCase() + " ", has = (s) => w.indexOf(" " + s + " ") >= 0;
  const t = performance.now() / 1000;
  const k = size / 53;
  const o = Math.min(q.out, 6.5 / k), so = o / q.out; // the outline thins a little when he is drawn big (squatch-art.js)
  const T = q.leg, R = q.bodyH, P = -T - R - q.head * 0.75, sh = -T - R + 3;
  const walk = has("walk"), cheer = has("cheer"), face = has("facepalm"), lap = has("fidget") || has("lap");
  const scratch = has("scratch"), think = has("think"), worry = has("worry"), sad = has("sad"), sit = has("sit");
  const happy = has("happy"), peek = has("peek");
  const plain = has("plain"); // (no disguise at all: only for checking him against the plain approved drawing)
  const beardOn = !lap && !has("nobeard") && !plain, jacket = !has("nojacket") && !plain;
  // engine helpers: a wavy furry outline (XV), fill+stroke (wV), a limb (St), a dot (F)
  const XV = (cx, cy, rx, ry, n, amp, st) => {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = st + (i / n) * Math.PI * 2, px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
      if (i === 0) { ctx.moveTo(px, py); continue; }
      const m = st + ((i - 0.5) / n) * Math.PI * 2;
      ctx.quadraticCurveTo(cx + Math.cos(m) * (rx + amp * 1.6), cy + Math.sin(m) * (ry + amp * 1.6), px, py);
    }
    ctx.closePath();
  };
  const wV = (fill, lw) => { ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = "round"; ctx.stroke(); } };
  const St = (x0, y0, x1, y1, lw, col, out) => {
    ctx.lineCap = "round";
    if (out) { ctx.strokeStyle = INK; ctx.lineWidth = lw + out * 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  };
  const F = (cx, cy, r, col) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = col; ctx.fill(); };
  // one arm (as squatch-art.js draws a posed arm: one line through the elbow, then the paw). spec: {a} hangs at
  // angle a from straight down (the engine's way), or {to:[x,y], bend:+1/-1} reaches for a point (elbow out that way)
  const armPts = (sx, spec) => {
    const s0 = { x: sx, y: sh };
    if (spec.to) {
      const [tx, ty] = spec.to, dx = tx - sx, dy = ty - sh, d = Math.min(Math.hypot(dx, dy), q.arm - 0.01), half = q.arm / 2;
      const ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1);
      const hand = { x: sx + ux * d, y: sh + uy * d }, h = Math.sqrt(Math.max(0, half * half - (d / 2) * (d / 2)));
      const elbow = { x: sx + ux * d / 2 - uy * h * (spec.bend || 1), y: sh + uy * d / 2 + ux * h * (spec.bend || 1) };
      return { s: s0, e: elbow, h: hand };
    }
    const hand = { x: sx + Math.sin(spec.a) * q.arm, y: sh + Math.cos(spec.a) * q.arm };
    return { s: s0, e: hand, h: hand };
  };
  const drawArm = (a, col, paw) => {
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const [lw, c] of [[3.6 + o * 2, INK], [3.6, col]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(a.s.x, a.s.y); ctx.lineTo(a.e.x, a.e.y); ctx.lineTo(a.h.x, a.h.y); ctx.stroke(); }
    if (paw !== false) F(a.h.x, a.h.y, 2.2, q.mask);
  };
  // Mops's beard shape (pickup-people-art.js drawMopsBeardShape), chin-top at (bx, by)
  const beard = (bx, by, sx, sy, rot, line) => {
    ctx.save(); ctx.translate(bx, by); ctx.rotate(rot); ctx.scale(sx, 1); ctx.translate(-19, 25);
    const Y = (v) => (v <= -3 ? -25 + (v + 25) * sy : -25 + 22 * sy + (v + 3));
    ctx.beginPath();
    ctx.moveTo(14.5, Y(-25)); ctx.quadraticCurveTo(12.5, Y(-12), 14, Y(-2));
    ctx.lineTo(15, Y(1)); ctx.lineTo(16.5, Y(-2.5)); ctx.lineTo(18, Y(1.5)); ctx.lineTo(19.5, Y(-2)); ctx.lineTo(21, Y(1)); ctx.lineTo(22.5, Y(-3));
    ctx.quadraticCurveTo(25, Y(-13), 23.5, Y(-25)); ctx.closePath();
    ctx.fillStyle = "#f4f5f8"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = line / sx; ctx.lineJoin = "round"; ctx.stroke();
    ctx.lineCap = "round"; ctx.strokeStyle = "#c9ced8"; ctx.lineWidth = 0.8 / sx;
    ctx.beginPath(); ctx.moveTo(17, Y(-18)); ctx.lineTo(17.5, Y(-5)); ctx.moveTo(20.5, Y(-16)); ctx.lineTo(20, Y(-5)); ctx.stroke();
    ctx.restore();
  };
  // a toy boomerang worn as a horn (disguise-art.js drawBoomerang)
  const boomerang = (s, col) => {
    ctx.save(); ctx.scale(s, 1); ctx.lineCap = "round"; ctx.lineJoin = "round";
    const path = () => { ctx.beginPath(); ctx.moveTo(4, -39.5); ctx.lineTo(8, -50); ctx.lineTo(15.5, -46.5); };
    path(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2 + 1.8 * so; ctx.stroke();
    path(); ctx.strokeStyle = col; ctx.lineWidth = 3.2; ctx.stroke();
    ctx.strokeStyle = "#f7f7f2"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(5.6, -43.7); ctx.lineTo(7.9, -44.6); ctx.moveTo(14, -49.2); ctx.lineTo(13.4, -46.8); ctx.stroke();
    ctx.restore();
  };

  // ---- the pose ----
  const d = walk ? t * 11 : 0, A = Math.sin(d) * 0.5;
  let bob = 0, tilt = 0, sq = 1;
  let far = { a: -0.35 - A * 0.4 }, near = { a: 0.35 + A * 0.4 }, eyes = "", mouth = "smile", pawOverFace = false;
  if (cheer) { far = { a: -(Math.PI - 0.6) + Math.sin(t * 9) * 0.12 }; near = { a: Math.PI - 0.5 - Math.sin(t * 9) * 0.12 }; bob = -Math.abs(Math.sin(t * 7)) * 4; eyes = "closed"; mouth = "open"; }
  if (happy) { eyes = "closed"; bob = -Math.abs(Math.sin(t * 5)) * 1.5; }
  if (face) { near = { to: [5, P + q.head * 0.12], bend: -1 }; tilt = 0.08; eyes = "flat"; mouth = "frown"; pawOverFace = true; sq = 0.97; }
  if (scratch) { near = { to: [4 + Math.sin(t * 16) * 1.4, -22], bend: -1 }; eyes = "flat"; mouth = "wobble"; }
  if (think) { near = { to: [3, -23], bend: -1 }; eyes = "up"; tilt = -0.05; }
  if (lap) { far = { to: [-8, -12.5], bend: 1 }; near = { to: [7 + Math.sin(t * 10) * 0.5, -12.5], bend: -1 }; eyes = "down"; }
  if (worry) { far = { to: [-3, -14], bend: 1 }; near = { to: [3, -14], bend: -1 }; eyes = "worry"; mouth = "frown"; }
  if (sad) { eyes = "worry"; mouth = "frown"; sq = 0.96; tilt = 0.04; }
  if (peek) eyes = "wide";

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.lineJoin = "round";
  // shadow, then legs and feet (Re)
  ctx.beginPath(); ctx.ellipse(0, 1, q.bodyW + 5, 3, 0, 0, 7); ctx.fillStyle = "rgba(30,36,48,.15)"; ctx.fill();
  if (sit) ctx.translate(0, T * 0.8);
  ctx.translate(0, bob);
  ctx.rotate(tilt);
  ctx.scale(1, sq);
  if (sit) { F(-4.5, -T * 0.8 + 1, 2.4, q.mask); F(4.5, -T * 0.8 + 1, 2.4, q.mask); }
  else {
    St(-3, -T, -3 + A * 6, 0, 4.2, q.dark, o); St(3, -T, 3 - A * 6, 0, 4.2, q.dark, o);
    F(-3 + A * 6 + 0.5, 0, 2.4, q.mask); F(3 - A * 6 + 0.5, 0, 2.4, q.mask);
  }
  // far arm, body, near arm (Re)
  const fa = armPts(-q.bodyW + 1, far), na = armPts(q.bodyW - 1, near);
  drawArm(fa, q.dark);
  XV(0, -T - R / 2, q.bodyW, R / 2 + 1, 11, q.amp * 0.8, 0.3); wV(q.fur, o);
  drawArm(na, q.fur, !pawOverFace);
  // ears, furry head, heart-shaped face mask (Re, G2)
  for (const ex of [-q.head * 0.95, q.head * 0.95]) { ctx.beginPath(); ctx.arc(ex, P + 1, 3.4, 0, 7); wV(q.ear, o); }
  XV(0, P, q.head * 0.92, q.head * 0.85, 14, q.amp, -Math.PI / 2); wV(q.fur, o);
  { const mx = 0, my = P + q.head * 0.18, mw = q.head * 1.25, mh = q.head * 1.05;
    ctx.beginPath(); ctx.moveTo(mx, my - mh * 0.28);
    ctx.bezierCurveTo(mx - mw * 0.15, my - mh * 0.62, mx - mw * 0.62, my - mh * 0.55, mx - mw * 0.5, my - mh * 0.05);
    ctx.bezierCurveTo(mx - mw * 0.45, my + mh * 0.4, mx - mw * 0.2, my + mh * 0.52, mx, my + mh * 0.52);
    ctx.bezierCurveTo(mx + mw * 0.2, my + mh * 0.52, mx + mw * 0.45, my + mh * 0.4, mx + mw * 0.5, my - mh * 0.05);
    ctx.bezierCurveTo(mx + mw * 0.62, my - mh * 0.55, mx + mw * 0.15, my - mh * 0.62, mx, my - mh * 0.28);
    ctx.closePath(); wV(q.mask, 1.5 * so); }
  // eyes: the engine's dots, "closed" arcs and "wide" eyes; plus small shifts of the dots (looking up/down) and
  // a flat line, drawn with the same pen
  const ex = q.head * 0.27, ey = P + q.head * 0.12;
  ctx.strokeStyle = INK; ctx.lineWidth = 1.1 * so; ctx.lineCap = "round";
  if (eyes === "closed") for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * ex, P + q.head * 0.1, 1.6, 0.1, Math.PI - 0.1); ctx.stroke(); }
  else if (eyes === "wide") { F(-q.head * 0.28, P + q.head * 0.1, 3.4, "#ffffff"); F(q.head * 0.28, P + q.head * 0.1, 3.4, "#ffffff"); F(-q.head * 0.28, P + q.head * 0.14, 1.7, INK); F(q.head * 0.28, P + q.head * 0.14, 1.7, INK); }
  else if (eyes === "flat") for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * ex - 1.6, ey); ctx.lineTo(s * ex + 1.6, ey); ctx.stroke(); }
  else {
    const dy = eyes === "up" ? -0.9 : eyes === "down" ? 0.8 : 0, dx = eyes === "up" ? 0.6 : 0;
    F(-ex + dx, ey + dy, 1.5, INK); F(ex + dx, ey + dy, 1.5, INK);
    if (eyes === "worry") { ctx.beginPath(); ctx.moveTo(-ex - 1.8, ey - 3); ctx.lineTo(-ex + 1.2, ey - 3.8); ctx.moveTo(ex + 1.8, ey - 3); ctx.lineTo(ex - 1.2, ey - 3.8); ctx.stroke(); }
  }
  // mouth: the engine's smile arc or its round singing mouth; a frown is the same arc turned over
  const my = P + q.head * 0.38;
  if (mouth === "open") { ctx.beginPath(); ctx.ellipse(0, my + 1.2, 1.8, 2.2 + Math.sin(t * 12) * 0.5, 0, 0, 7); ctx.fillStyle = INK; ctx.fill(); }
  else if (mouth === "frown") { ctx.beginPath(); ctx.arc(0, my + 2.4, 2.2, Math.PI + 0.35, Math.PI * 2 - 0.35); ctx.stroke(); }
  else if (mouth === "wobble") { ctx.beginPath(); ctx.moveTo(-2, my + 1); ctx.lineTo(-0.7, my + 1.6); ctx.lineTo(0.7, my + 0.6); ctx.lineTo(2, my + 1.3); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(0, my, 2.2, 0.2, Math.PI - 0.2); ctx.stroke(); }
  // what he wears (ball-wear.js order): the spare jacket, then Mops's beard, then the boomerangs
  if (jacket) {
    const wd = q.bodyW, top = -T - R + 2, hem = -T + 3;
    const paint = (fill, lw) => { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw * so; ctx.strokeStyle = INK; ctx.stroke(); };
    ctx.beginPath(); ctx.moveTo(-wd * 0.55, top - 1); ctx.quadraticCurveTo(-wd * 1.04, top, -wd * 1.04, top + 5); ctx.lineTo(-wd * 1.1, hem); ctx.lineTo(wd * 1.1, hem); ctx.lineTo(wd * 1.04, top + 5); ctx.quadraticCurveTo(wd * 1.04, top, wd * 0.55, top - 1); ctx.closePath(); paint("#3478f6", 1.3);
    ctx.beginPath(); ctx.moveTo(-wd * 0.26, top - 1); ctx.lineTo(-wd * 0.1, hem); ctx.lineTo(wd * 0.1, hem); ctx.lineTo(wd * 0.26, top - 1); ctx.closePath(); paint(q.fur, 1);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * wd * 0.26, top - 1); ctx.lineTo(s * wd * 0.62, top - 0.5); ctx.lineTo(s * wd * 0.2, top + R * 0.26); ctx.closePath(); paint("#3478f6", 1); }
    ctx.beginPath(); ctx.rect(wd * 0.36, top + R * 0.3, wd * 0.4, R * 0.2); paint("#2456b0", 0.9);
    for (const kk of [0.45, 0.72]) F(-wd * 0.2, top + R * kk, 0.9, "#ffffff");
    // the sleeve over the upper part of his near arm, and over the far arm the same way when it is raised in front
    const sleeve = (a) => {
      const bent = a.e !== a.h, ex2 = bent ? a.e.x : a.s.x + (a.h.x - a.s.x) * 0.6, ey2 = bent ? a.e.y : a.s.y + (a.h.y - a.s.y) * 0.6;
      ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.lineWidth = 4.2 + 2.2 * so; ctx.beginPath(); ctx.moveTo(a.s.x, a.s.y); ctx.lineTo(ex2, ey2); ctx.stroke();
      ctx.strokeStyle = "#3478f6"; ctx.lineWidth = 4.2; ctx.stroke();
    };
    sleeve(na);
    if (pawOverFace) F(na.h.x, na.h.y, 2.2, q.mask);
  } else if (pawOverFace) F(na.h.x, na.h.y, 2.2, q.mask);
  if (beardOn) {
    ctx.save();
    if (scratch) { ctx.translate(0, -22.5); ctx.rotate(Math.sin(t * 16) * 0.08); ctx.translate(0, 22.5); }
    beard(0, -22.5, 1, 0.6, 0, 2 * so);
    ctx.restore();
    if (scratch) F(na.h.x, na.h.y, 2.2, q.mask);
  } else if (lap && !plain) { // plain: no lap-beard either (the disguise is gone after Leg 1)
    beard(7, -13, 1, 0.6, Math.PI / 2, 2 * so);
    F(fa.h.x, fa.h.y, 2.2, q.mask); F(na.h.x, na.h.y, 2.2, q.mask);
  }
  if (!plain) { boomerang(-1, "#e23b3b"); boomerang(1, "#3d8cf0"); }
  ctx.restore();
}

function drawMops(ctx, x, y, size, mood) {
  const INK = "#1e2430";
  const w = " " + String(mood || "idle").toLowerCase() + " ", has = (s) => w.indexOf(" " + s + " ") >= 0;
  const t = performance.now() / 1000;
  const k = (size / 53) * 1.15; // the engine draws Mops at 1.15 times Squatch's scale
  const q = Math.min(2, 6.5 / k), so = q / 2; // outline (2 units), thinner when drawn big
  const f = has("right") ? 1 : -1;
  const walk = has("walk"), sit = has("sit"), rear = has("rear") || has("win"), bow = has("bow") || has("lose");
  const think = has("think"), gloat = has("gloat"), groan = has("groan"), talk = has("talk"), bleat = has("bleat");
  const shrug = has("shrug"), butt = has("headbutt");
  const beardLen = has("longbeard") ? 1 : 0.5; // snipped to half once he gave his beard to Squatch (mops-beard.js)
  const XV = (cx, cy, rx, ry, n, amp, st) => {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = st + (i / n) * Math.PI * 2, px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
      if (i === 0) { ctx.moveTo(px, py); continue; }
      const m = st + ((i - 0.5) / n) * Math.PI * 2;
      ctx.quadraticCurveTo(cx + Math.cos(m) * (rx + amp * 1.6), cy + Math.sin(m) * (ry + amp * 1.6), px, py);
    }
    ctx.closePath();
  };
  const wV = (fill, lw) => { ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = "round"; ctx.stroke(); } };
  const r = (fill, lw) => { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); } };
  const St = (x0, y0, x1, y1, lw, col, out) => {
    ctx.lineCap = "round";
    if (out) { ctx.strokeStyle = INK; ctx.lineWidth = lw + out * 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  };
  const C = (pts, col, lw) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(); };
  const F = (cx, cy, rr, col) => { ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.fillStyle = col; ctx.fill(); };

  // ---- the pose: head tilt (about his neck), head drop (the engine's headDrop), body lean, bounce ----
  let A = 0, headRot = 0, bodyRot = 0, bob = 0, pivotX = -12, eyes = "", mouth = "smile", lunge = 0;
  if (think) { headRot = 0.16 + Math.sin(t * 2) * 0.03; A = 1.5; }
  if (gloat) { headRot = -0.18; bob = -Math.abs(Math.sin(t * 4)) * 0.8; }
  if (groan) { A = 5; eyes = "closed"; mouth = "o"; headRot = 0.08; }
  if (bow) { A = 6; bodyRot = 0.1; pivotX = -12; eyes = "closed"; }
  if (rear) { bodyRot = -0.42 + Math.sin(t * 6) * 0.04; pivotX = -12; mouth = "o"; headRot = -0.1; }
  if (talk) mouth = Math.sin(t * 12) > 0 ? "o" : "smile";
  if (bleat) { headRot = -0.3; mouth = "o"; }
  if (shrug) { headRot = Math.sin(t * 3) * 0.12; bob = -Math.abs(Math.sin(t * 3)) * 1.2; }
  if (butt) { headRot = 0.35; lunge = Math.max(0, Math.sin(t * 6)) * 3; }
  const d = walk ? Math.sin(t * 8) * 2 : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * f, k);
  // shadow
  ctx.beginPath(); ctx.ellipse(0, 1, 22, 3.5, 0, 0, 7); ctx.fillStyle = "rgba(30,36,48,.15)"; ctx.fill();
  ctx.translate(lunge + (rear ? 6 : 0), bob + (sit && !rear ? 4 : 0)); // sitting: the folded legs rest on the floor shadow, not above it and not through it
  if (bodyRot) { ctx.translate(pivotX, 0); ctx.rotate(bodyRot); ctx.translate(-pivotX, 0); }
  // legs: near legs white, far legs light grey, dark hooves (Fe)
  // Sitting used to start the legs below the body, so they floated. They fold up onto the belly instead.
  [[-12, d], [-6, -d], [6, d], [12, -d]].forEach(([lx, dd], i) => {
    const front = lx > 0, top = -10;
    let ex = lx + dd, ey = 0;
    if (sit && !rear) { ex = lx + 8; ey = -6; }
    else if (rear && front) { ex = lx + 6 + (i === 3 ? 2 : 0); ey = -5; } // front legs lifted off the floor
    St(lx, top, ex, ey, 3.4, i % 2 ? "#ffffff" : "#dfe3e8", q);
    St(lx + (ex - lx) * 0.75, ey - 2.5 * (sit ? 0.4 : 1), ex, ey, 3.4, "#4a505c", 0);
  });
  // tail, body, blue work shirt, collar, pocket, pocket tag (Fe, ganitor.js)
  XV(-19, -24, 3, 4.5, 6, 1, 0); wV("#ffffff", q);
  XV(0, -17, 17, 9, 14, 2, 0); wV("#ffffff", q);
  ctx.beginPath(); ctx.ellipse(0, -17, 18, 10, 0, Math.PI * 1.09, Math.PI * 1.91); ctx.lineTo(16, -12); ctx.quadraticCurveTo(0, -10, -16, -12); ctx.closePath(); r("#3478f6", 1.2 * so);
  [[4, -24.6, 8, -18.6, 10.5, -23.8], [9.5, -24.2, 12.5, -18.8, 14.5, -24.6]].forEach(([a, b, c2, d2, f2, g2]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c2, d2); ctx.lineTo(f2, g2); ctx.closePath(); r("#3478f6", 1 * so); });
  ctx.beginPath(); ctx.moveTo(4.5, -19); ctx.arcTo(9, -19, 9, -13, 1.5); ctx.arcTo(9, -13, 3, -13, 1.5); ctx.arcTo(3, -13, 3, -19, 1.5); ctx.arcTo(3, -19, 9, -19, 1.5); ctx.closePath(); r("#3478f6", 1 * so);
  ctx.beginPath(); ctx.moveTo(1.2 + 0.9, -21.9); ctx.arcTo(10.8, -21.9, 10.8, -17.5, 0.9); ctx.arcTo(10.8, -17.5, 1.2, -17.5, 0.9); ctx.arcTo(1.2, -17.5, 1.2, -21.9, 0.9); ctx.arcTo(1.2, -21.9, 10.8, -21.9, 0.9); ctx.closePath();
  ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 0.8 * so; ctx.strokeStyle = "#1d4fb8"; ctx.stroke();
  ctx.lineWidth = Math.max(0.35, 0.48 * so); ctx.strokeStyle = "rgba(30,36,48,.6)"; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(2.8, -20.4); ctx.lineTo(9.2, -20.4); ctx.moveTo(2.8, -18.8); ctx.lineTo(7.15, -18.8); ctx.stroke();
  // head (beard, ears, fluff, horns, eye, cheek, mouth), tilted about his neck
  ctx.save();
  ctx.translate(13, -22); ctx.rotate(headRot); ctx.translate(-13, 22);
  const bs = (beardLen * 26.5 - 4.5) / 22, bY = (v) => (v <= -3 ? -25 + (v + 25) * bs : v - 22 + 22 * bs);
  ctx.beginPath();
  ctx.moveTo(14.5, -25 + A); ctx.quadraticCurveTo(12.5, bY(-12), 14, bY(-2));
  ctx.lineTo(15, bY(1)); ctx.lineTo(16.5, bY(-2.5)); ctx.lineTo(18, bY(1.5)); ctx.lineTo(19.5, bY(-2)); ctx.lineTo(21, bY(1)); ctx.lineTo(22.5, bY(-3));
  ctx.quadraticCurveTo(25, bY(-13), 23.5, -25 + A); ctx.closePath(); wV("#f4f5f8", q);
  C([17, bY(-18), 17.5, bY(-5)], "#c9ced8", 0.8); C([20.5, bY(-16), 20, bY(-5)], "#c9ced8", 0.8);
  [[8.5, -0.35, -1], [25.5, 0.35, 1]].forEach(([x0, rot, kk]) => { ctx.beginPath(); ctx.ellipse(x0, -31 + A, 5, 2.4, rot, 0, 7); wV("#ffffff", 1.6 * so); ctx.beginPath(); ctx.ellipse(x0 + kk * 0.8, -30.8 + A, 3, 1.1, rot, 0, 7); ctx.fillStyle = "#f6b3c2"; ctx.fill(); });
  XV(17, -29 + A, 7, 7, 10, 1.6, 0); wV("#ffffff", q);
  ctx.beginPath();
  ctx.moveTo(13, -34 + A); ctx.quadraticCurveTo(10, -44 + A, 5, -44 + A); ctx.quadraticCurveTo(2, -43 + A, 3, -40 + A);
  ctx.moveTo(20, -35 + A); ctx.quadraticCurveTo(22, -45 + A, 27, -45 + A); ctx.quadraticCurveTo(30, -44 + A, 29, -41 + A);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6 + 2 * so; ctx.lineCap = "round"; ctx.stroke();
  ctx.strokeStyle = "#c9ad84"; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(17.5, -29 + A);
  eyes === "closed" ? ctx.lineTo(21, -29 + A) : ctx.quadraticCurveTo(19.25, -30.4 + A, 21, -29 + A);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.2 * so; ctx.lineCap = "round"; ctx.stroke();
  F(23.5, -26.5 + A, 1.1, "#f2a7b6");
  if (mouth === "o") { ctx.beginPath(); ctx.ellipse(22, -24 + A, 1.4, 1.9, 0, 0, 7); ctx.fillStyle = INK; ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(19.5, -25 + A); ctx.quadraticCurveTo(21.3, -23.4 + A, 23.2, -24.8 + A); ctx.strokeStyle = INK; ctx.lineWidth = 1 * so; ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}
