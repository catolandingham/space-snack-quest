/* =====================================================================
   THE FIVE CLOSING PICTURES (wordless; each loops quietly in place and waits for a tap on NEXT; tapping things in it makes them react).
   World is 400 x 520 units. Each scene: draw(c, t, st, e), hot(t, st) -> [{id, x, y, r}], tap(id, st, x, y).
   st.ev collects sound events for the page. e = { L, R, B } the world's visible edges.
   ===================================================================== */
const TE_SIZE = { sq: 98, mom: 112, dad: 122, mops: 98 };
const teSq = (c, x, y, mood, size) => drawSquatch(c, x, y, size || TE_SIZE.sq, (TUNING.disguiseOn ? "" : "plain ") + mood);
function teSky(c, e, c0, c1, y1) { const g = c.createLinearGradient(0, e.T, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); c.fillStyle = g; c.fillRect(e.L, e.T, e.R - e.L, y1 - e.T + 1); }
function teGround(c, e, y, col) { c.fillStyle = col; c.fillRect(e.L, y, e.R - e.L, e.B - y); c.beginPath(); c.moveTo(e.L, y); c.lineTo(e.R, y); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); }
const teEase = (u) => u * u * (3 - 2 * u);
const teEyes = (c, list, t, pulse) => list.forEach(([x, y], i) => drawWarmEye(c, x, y, Math.max(0, Math.sin(t * 3 + i * 1.7)) * 0.5 + (pulse || 0)));
function teHearts(c, st, t) { st.hearts = (st.hearts || []).filter((h) => t - h.t < 1.2); for (const h of st.hearts) { const k = (t - h.t) / 1.2; c.save(); c.globalAlpha = 1 - k; drawHeart(c, h.x + Math.sin(k * 6) * 6, h.y - 60 * k, 9 + 3 * Math.sin(k * 4), "#ff5fa8", INK); c.restore(); } }
function teStand(c, x, y, k) { // the family's CAKES stand (the repo's Crater Row stand colours: cream body, red awning, brown counter); base-centre at (x, y)
  c.save(); c.translate(x, y); c.scale(k, k);
  rrPath(c, -130, -170, 260, 170, 8); fillStroke(c, "#fff3d6", 5);
  c.beginPath(); c.moveTo(-148, -166); c.lineTo(148, -166); c.lineTo(122, -212); c.lineTo(-122, -212); c.closePath(); fillStroke(c, "#e5533d", 5);
  c.font = "900 28px " + SS_FONT; c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(WORDS.signCakes, 0, -189);
  rrPath(c, -100, -150, 60, 40, 5); fillStroke(c, "#8fdcff", 3.5); rrPath(c, 40, -150, 60, 40, 5); fillStroke(c, "#8fdcff", 3.5);
  c.restore();
}

/* ---- 1. Crater Row, morning: Harry sings out loud, the guests sway ---- */
const TE_G1 = [["teal", 34, 462], ["camera", 92, 474], ["octopus", 148, 466], ["backpack", 258, 468], ["stilt", 314, 462], ["robot", 368, 474]];
const teScene1 = {
  draw(c, t, st, e) {
    teSky(c, e, "#e0875a", "#f6c79a", 300);
    ell(c, 330, 84, 30, 30); c.fillStyle = "#fff3d6"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.moveTo(e.L, 300); c.bezierCurveTo(60, 250, 140, 280, 220, 262); c.bezierCurveTo(300, 244, 360, 280, e.R, 262); c.lineTo(e.R, 310); c.lineTo(e.L, 310); c.closePath(); c.fillStyle = "#c96a43"; c.fill();
    teGround(c, e, 300, "#b5623e");
    teStand(c, 200, 300, 1.0);
    drawFamily(c, 110, 306, TE_SIZE.mom, "mom", "happy"); drawFamily(c, 292, 306, TE_SIZE.dad, "dad", "happy");
    rrPath(c, 40, 262, 320, 56, 6); fillStroke(c, "#8b4a1c", 4); // the counter in front of them
    const loud = st.loud || 0, sing = Math.sin(t * 5) > 0;
    const hops = st.hops || (st.hops = []);
    TE_G1.forEach(([k, x, y], i) => { const h = TUNING.guestHeights[k]; const hop = Math.max(0, Math.sin(t * 4 + i * 0.9)) * (3 + loud * 6) + (hops[i] || 0) * 12; drawGuest(c, k, x, y, h, Math.sin(t * 2.4 + i) * 0.06, hop, i >= 3); });
    teSq(c, 200, 450, sing || loud > 0.2 ? "cheer" : "happy");
    for (let i = 0; i < 6; i++) { const p = (t * (0.7 + loud * 0.7) + i / 6) % 1; c.save(); c.globalAlpha = 1 - p; drawMusicNote(c, 206 + 34 * Math.sin(p * 7 + i * 2), 380 - p * 160, 7, ["#ff5fa8", "#8fdcff", "#2bc48a", "#ff8a3d", "#8b5cf6", "#ffffff"][i], Math.sin(p * 5 + i) * 0.3); c.restore(); }
    for (let i = 0; i < hops.length; i++) hops[i] = Math.max(0, (hops[i] || 0) - 0.04);
    st.loud = Math.max(0, loud - 0.004);
    // everyone who can see him: a warm eye over their heads, popping a heart now and then
    teEyes(c, [[110, 306 - TE_SIZE.mom * 1.08], [292, 306 - TE_SIZE.dad * 1.08]].concat(TE_G1.map(([k, x, y]) => [x, y - TUNING.guestHeights[k] - 12])), t, loud);
    teHearts(c, st, t);
  },
  hot() { return [{ id: "sq", x: 200, y: 400, r: 62 }].concat(TE_G1.map(([k, x, y], i) => ({ id: "g" + i, x, y: y - TUNING.guestHeights[k] / 2, r: 38 }))); },
  tap(id, st, x, y, t) { st.hearts = st.hearts || []; if (id === "sq") { st.loud = 1; st.ev.push("sing"); for (let i = 0; i < 3; i++) st.hearts.push({ x: 90 + i * 110, y: 330, t: t + i * 0.1 }); } else { const i = +id.slice(1); st.hops = st.hops || []; st.hops[i] = 1; st.hearts.push({ x: TE_G1[i][1], y: TE_G1[i][2] - TUNING.guestHeights[TE_G1[i][0]], t }); st.ev.push("heart"); } },
};

/* ---- 2. Mops mops the stand, badly: a puddle, suds, and a guest who finds it ---- */
const teScene2 = {
  draw(c, t, st, e) {
    c.fillStyle = "#fff0dc"; c.fillRect(e.L, e.T, e.R - e.L, 350 - e.T);
    for (const x of [90, 310]) { rrPath(c, x - 50, 70, 100, 80, 6); fillStroke(c, "#151a2c", 4); for (const [sx, sy] of [[-20, 20], [10, 40], [28, 18]]) { ell(c, x + sx, 70 + sy, 1.8, 1.8); c.fillStyle = "#fff"; c.fill(); } }
    rrPath(c, 150, 120, 100, 60, 5); fillStroke(c, "#fff3d6", 3.5); c.font = "900 20px " + SS_FONT; c.fillStyle = "#e5533d"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(WORDS.signCakes, 200, 150);
    teGround(c, e, 300, "#d9a874");
    // the puddle
    const pw = 96 + 8 * Math.sin(t * 0.7); ell(c, 300, 450, pw, 18); c.fillStyle = "rgba(143,220,255,.62)"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    ell(c, 270, 444, 22, 4); c.fillStyle = "rgba(255,255,255,.7)"; c.fill();
    // the robot guest, on a nine-second loop
    const u = t % 9; let rx, rr = 0, rhop = 0, rface = 0;
    if (u < 2.2) rx = 470 - (u / 2.2) * 140; else if (u < 2.9) { const k = (u - 2.2) / 0.7; rx = 330 - 40 * teEase(k); rr = -1.5 * teEase(k); rhop = Math.sin(k * Math.PI) * 26; }
    else if (u < 4.4) { rx = 290; rr = -1.5; } else if (u < 5.2) { rx = 290; rr = -1.5 * (1 - teEase((u - 4.4) / 0.8)); rhop = Math.sin((u - 4.4) / 0.8 * Math.PI) * 10; }
    else if (u < 6.5) { rx = 290; rr = Math.sin((u - 5.2) * 9) * 0.07; } else { rx = 290 + ((u - 6.5) / 2.5) * 200; }
    if (st.lastU < 2.2 && u >= 2.2) st.ev.push("slip"); if (st.lastU < 2.9 && u >= 2.9) st.ev.push("thud"); st.lastU = u;
    const lying = u >= 2.9 && u < 4.4;
    // Mops, swishing his short beard back and forth
    const mx = 160 + 58 * Math.sin(t * 1.8), dir = Math.cos(t * 1.8) > 0;
    for (let k = 0; k < 16; k++) { const tt = t - k * 0.16, x = 160 + 58 * Math.sin(tt * 1.8), a = 1 - k / 16; c.save(); c.globalAlpha = a * 0.9; ell(c, x + (k % 3 - 1) * 7, 436 + (k % 4) * 3, 7 + (k % 3) * 2, 6 + (k % 3)); c.fillStyle = "#ffffff"; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.restore(); }
    const bt = st.butt || 0; st.butt = Math.max(0, bt - 0.02);
    c.save(); c.translate(30, 452); c.rotate(-bt * 0.5 * Math.sin(t * 20)); rrPath(c, -22, -40, 44, 40, 5); fillStroke(c, "#3478f6", 3); rrPath(c, -22, -40, 44, 8, 3); ctxFill(c, "#8fdcff"); c.restore();
    drawMops(c, mx, 458, TE_SIZE.mops, "walk" + (dir ? " right" : "") + (bt > 0.2 ? " headbutt" : ""));
    drawGuest(c, "robot", rx, 452, TUNING.guestHeights.robot, rr, rhop, false);
    // the family, watching from the back
    drawFamily(c, 322, 332, TE_SIZE.dad, "dad", lying ? "facepalm" : "worry"); drawFamily(c, 78, 332, TE_SIZE.mom, "mom", "cheer");
    teSq(c, 190, 350, lying ? "cheer" : "happy", 84);
    teEyes(c, [[322, 332 - TE_SIZE.dad * 1.08], [78, 332 - TE_SIZE.mom * 1.08], [190, 350 - 84 * 1.0], [rx, 452 - TUNING.guestHeights.robot - 14 - rhop]], t, lying ? 0.4 : 0);
    teHearts(c, st, t);
  },
  hot(t) { const mx = 160 + 58 * Math.sin(t * 1.8); return [{ id: "mops", x: mx, y: 410, r: 50 }, { id: "bucket", x: 30, y: 430, r: 34 }]; },
  tap(id, st, x, y, t) { st.hearts = st.hearts || []; st.butt = 1; st.ev.push("baa"); st.hearts.push({ x: id === "mops" ? 160 : 30, y: 380, t }); },
  init(st) { st.lastU = 0; },
};
function ctxFill(c, col) { c.fillStyle = col; c.fill(); }

/* ---- 3. The crayon menu: GOATS EAT FREE ---- */
function teCrayon(c, text, x, y, size, col, seed, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.font = "900 " + size + "px " + SS_FONT; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  for (let p = 0; p < 3; p++) { c.fillStyle = col; c.globalAlpha = p === 2 ? 0.9 : 0.4; const jx = Math.sin(seed * 7 + p * 2.3) * 1.6, jy = Math.cos(seed * 5 + p * 1.7) * 1.6; c.fillText(text, jx, jy); }
  c.restore();
}
const teScene3 = {
  draw(c, t, st, e) {
    c.fillStyle = "#fff0dc"; c.fillRect(e.L, e.T, e.R - e.L, 350 - e.T);
    teGround(c, e, 330, "#d9a874");
    rrPath(c, 26, 30, 348, 290, 10); fillStroke(c, "#2a2030", 5); rrPath(c, 34, 38, 332, 274, 6); c.lineWidth = 2; c.strokeStyle = "rgba(255,255,255,.55)"; c.stroke();
    teCrayon(c, WORDS.signMenu[0], 200, 88, 64, "#ffffff", 1, -0.03); teCrayon(c, WORDS.signMenu[1], 150, 158, 54, "#ff5fa8", 2, 0.02); teCrayon(c, WORDS.signMenu[2], 245, 222, 70, "#8fdcff", 3, -0.02);
    // crayon doodles: a goat's head with horns, hearts, a star
    c.save(); c.translate(326, 278); c.scale(0.8, 0.8); c.strokeStyle = "#ffffff"; c.lineWidth = 3.5; c.lineCap = "round"; ell(c, 0, 0, 16, 12); c.stroke();
    c.beginPath(); c.moveTo(-8, -10); c.quadraticCurveTo(-18, -26, -6, -30); c.moveTo(8, -10); c.quadraticCurveTo(18, -26, 6, -30); c.stroke(); c.beginPath(); c.moveTo(-3, 12); c.lineTo(0, 30); c.lineTo(3, 12); c.stroke(); c.restore();
    drawHeart(c, 70, 270, 12, "#ff5fa8", null); drawHeart(c, 98, 290, 8, "#8fdcff", null); drawStar5(c, 66, 120, 12, "#ffffff", null, 0.2);
    for (const s of st.stars || []) { const k = Math.min(1, (t - s.t) / 0.25); drawStar5(c, s.x, s.y, 12 * teEase(k), ["#ff5fa8", "#8fdcff", "#2bc48a", "#ff8a3d", "#ffffff"][s.c % 5], null, s.t); }
    // Mops, eating a cake with his short beard full of crumbs; Harry drawing with a crayon
    drawMops(c, 130, 470, TE_SIZE.mops, "sit" + (Math.sin(t * 2.4) > 0.7 ? " bleat" : ""));
    drawCake(c, 58, 484, 1.5);
    for (let i = 0; i < 5; i++) { const p = (t * 0.8 + i / 5) % 1; c.save(); c.globalAlpha = 1 - p; ell(c, 96 + i * 5 + Math.sin(p * 5) * 5, 425 + p * 45, 2.4, 2.4); c.fillStyle = "#c98a4b"; c.fill(); c.restore(); }
    const arm = Math.sin(t * 6) * 8;
    teSq(c, 300, 470, "cheer");
    c.save(); c.translate(262 + arm * 0.3, 392 + arm); c.rotate(-0.5); rrPath(c, -3, -18, 6, 26, 2); fillStroke(c, "#ff5fa8", 2); c.restore();
    teEyes(c, [[130, 470 - TE_SIZE.mops * 1.18], [300, 470 - TE_SIZE.sq * 1.04]], t, 0);
    teHearts(c, st, t);
  },
  hot() { return [{ id: "board", x: 200, y: 175, r: 150 }, { id: "mops", x: 130, y: 430, r: 50 }]; },
  tap(id, st, x, y, t) { st.hearts = st.hearts || []; if (id === "mops") { st.ev.push("baa"); st.hearts.push({ x: 130, y: 380, t }); return; } st.stars = st.stars || []; st.stars.push({ x, y, t, c: st.stars.length }); if (st.stars.length > 14) st.stars.shift(); st.ev.push("scribble"); },
};

/* ---- 4. Zip's pretzel ship comes down on Crater Row; pretzels for everyone ---- */
const teScene4 = {
  draw(c, t, st, e) {
    teSky(c, e, "#e0875a", "#f6c79a", 300); ell(c, 70, 80, 26, 26); c.fillStyle = "#fff3d6"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.moveTo(e.L, 300); c.bezierCurveTo(80, 270, 180, 290, 260, 270); c.bezierCurveTo(330, 255, 380, 285, e.R, 270); c.lineTo(e.R, 310); c.lineTo(e.L, 310); c.closePath(); c.fillStyle = "#c96a43"; c.fill();
    teGround(c, e, 300, "#b5623e");
    const u = t % 11, land = teEase(Math.min(1, u / 4.6)), y = -80 + (225 + 80) * land + (u < 4.6 ? Math.sin(t * 3) * 4 * (1 - land) : 0);
    drawZipShip(c, 292, y, 0.92, { flame: u < 4.4 ? 0.5 * (1 - land) + 0.1 : 0, belly: u < 4.6 ? 0.9 * (1 - land) : 0, legs: Math.min(1, Math.max(0, (u - 2.2) / 1.6)), door: u > 5.2 ? Math.min(1, (u - 5.2) / 0.8) : 0, ramp: 0, t });
    if (st.lastU < 4.6 && u >= 4.6) { st.ev.push("horn"); st.ev.push("thud"); } st.lastU = u;
    // pretzels pop out of the door and hop down to the crowd
    const drops = [6.2, 7.0, 7.8, 8.6, 9.4].concat(st.extra || []); const extra = st.extraAt || 0;
    drops.forEach((d0, i) => { const d = (i < 5 ? d0 : d0) , k = (i < 5 ? u - d0 : t - d0); if (k < 0 || k > 1.6) return; const p = k / 1.6, tx = [60, 120, 190, 150, 100, 220, 80][i % 7], x = 280 + (tx - 280) * p, yy = 262 + (420 - 262) * p - Math.sin(p * Math.PI) * 70 + (p > 0.8 ? -Math.abs(Math.sin((p - 0.8) * 15)) * 8 : 0); drawPretzel(c, x, yy, 0.8, "#a8743a"); if (i < 5 && st.popFor !== d0 && k > 0 && k < 0.1) { st.popFor = d0; st.ev.push("pop"); } });
    // the family on the ground, waving; two guests
    drawFamily(c, 76, 430, TE_SIZE.mom, "mom", "cheer"); drawFamily(c, 346, 440, TE_SIZE.dad, "dad", "cheer");
    teSq(c, 146, 466, Math.sin(t * 6) > 0 ? "cheer" : "happy"); drawMops(c, 262, 470, 88, Math.sin(t * 3) > 0 ? "rear" : "idle");
    drawGuest(c, "octopus", 206, 356, TUNING.guestHeights.octopus * 0.85, Math.sin(t * 3) * 0.05, 0, false);
    teEyes(c, [[76, 430 - TE_SIZE.mom * 1.08], [346, 440 - TE_SIZE.dad * 1.08], [262, 470 - 88 * 1.2], [206, 356 - TUNING.guestHeights.octopus * 0.85 - 12]], t, 0);
    teHearts(c, st, t);
  },
  hot(t) { const u = t % 11, land = teEase(Math.min(1, u / 4.6)); return [{ id: "ship", x: 292, y: -80 + 305 * land, r: 90 }]; },
  tap(id, st, x, y, t) { st.extra = st.extra || []; st.extra.push(t); if (st.extra.length > 6) st.extra.shift(); st.ev.push("horn"); st.hearts = st.hearts || []; st.hearts.push({ x: 150, y: 400, t }); },
  init(st) { st.lastU = 0; },
};

/* ---- 5. Night on Crater Row: a note goes up to Stormtop ---- */
const teScene5 = {
  draw(c, t, st, e) {
    c.fillStyle = "#0d1020"; c.fillRect(e.L, e.T, e.R - e.L, 400 - e.T);
    for (let i = 0; i < 60; i++) { const x = e.L + ((i * 79.3) % (e.R - e.L)), y = -20 + ((i * 47.9) % 300); ell(c, x, y, i % 6 === 0 ? 1.9 : 1.2, i % 6 === 0 ? 1.9 : 1.2); c.fillStyle = "rgba(255,255,255," + (0.45 + 0.55 * Math.sin(t * 1.3 + i)).toFixed(2) + ")"; c.fill(); }
    c.save(); c.translate(318, 106); drawStormtopOnJupiter(c, 0, 0, 0.11); c.restore();
    const u = t % 12;
    // shooting stars
    const sh = (st.shoot || []).concat([[1.5, 90, 40]]);
    sh.forEach(([t0, x0, y0], i) => { const k = i < sh.length - 1 ? (t - t0) / 0.9 : ((u - t0) / 0.9); if (k < 0 || k > 1) return; c.beginPath(); c.moveTo(x0 + k * 160, y0 + k * 90); c.lineTo(x0 + k * 160 - 46, y0 + k * 90 - 26); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255," + (1 - k).toFixed(2) + ")"; c.lineCap = "round"; c.stroke(); });
    if (st.lastU < 1.5 && u >= 1.5) st.ev.push("star"); st.lastU = u;
    c.beginPath(); c.moveTo(e.L, 330); c.bezierCurveTo(80, 300, 160, 322, 240, 310); c.bezierCurveTo(320, 298, 380, 322, e.R, 308); c.lineTo(e.R, 340); c.lineTo(e.L, 340); c.closePath(); c.fillStyle = "#2a2030"; c.fill();
    teGround(c, e, 336, "#4a3a3a");
    // the stand, small, behind them, with its lamp lit (a white window, never gold)
    teStand(c, 200, 338, 0.62); rrPath(c, 148, 246, 38, 22, 4); fillStroke(c, "#ffffff", 2.5);
    drawFamily(c, 70, 424, TE_SIZE.mom, "mom", "happy"); drawFamily(c, 356, 420, TE_SIZE.dad, "dad", "happy");
    teSq(c, 150, 452, "sit"); drawMops(c, 280, 454, TE_SIZE.mops, "sit");
    // the Guardian Box in his lap: a note goes in, the lid lifts, and the note floats up to Stormtop
    const lid = u > 2 && u < 8 ? Math.min(1, Math.min((u - 2) / 0.6, (8 - u) / 0.6)) : 0;
    drawGuardianBox(c, 152, 446, 0.9, lid);
    if (u > 3 && u < 8.6) { const k = (u - 3) / 5.6, bx = 152, by = 410, tx = 318, ty = 104, x = bx + (tx - bx) * teEase(k) + Math.sin(k * 9) * 10 * (1 - k), y = by + (ty - by) * teEase(k) - Math.sin(k * Math.PI) * 40;
      for (let j = 0; j < 6; j++) { const kk = Math.max(0, k - j * 0.025), xx = bx + (tx - bx) * teEase(kk), yy = by + (ty - by) * teEase(kk) - Math.sin(kk * Math.PI) * 40; c.save(); c.globalAlpha = 0.5 - j * 0.08; drawStar5(c, xx, yy, 4, "#ffffff", null, j); c.restore(); }
      c.save(); c.translate(x, y); c.rotate(Math.sin(k * 14) * 0.4); rrPath(c, -8, -6, 16, 12, 2); fillStroke(c, "#ffffff", 2); c.restore(); }
    if (st.lastB < 8.6 && u >= 8.6) st.ev.push("chime"); st.lastB = u;
    if (u >= 8.6 && u < 11.2) { const k = (u - 8.6) / 2.6; c.save(); c.globalAlpha = 1 - k; drawStar5(c, 318, 100, 10 + 20 * k, "#ffffff", null, k * 2); c.restore(); }
    teEyes(c, [[70, 424 - TE_SIZE.mom * 1.08], [356, 420 - TE_SIZE.dad * 1.08], [280, 454 - TE_SIZE.mops * 1.1]], t, u > 8.6 && u < 10 ? 0.6 : 0);
    teHearts(c, st, t);
  },
  hot() { return [{ id: "sky", x: 200, y: 140, r: 140 }, { id: "box", x: 152, y: 430, r: 36 }]; },
  tap(id, st, x, y, t) { st.shoot = (st.shoot || []).filter((s) => t - s[0] < 1); st.shoot.push([t, Math.max(20, x - 80), Math.max(10, y - 40)]); st.ev.push("star"); },
  init(st) { st.lastU = 0; st.lastB = 0; },
};
const TE_SCENES = [teScene1, teScene2, teScene3, teScene4, teScene5];
