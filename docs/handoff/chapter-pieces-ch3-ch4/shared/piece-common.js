/* ===== PIECE COMMON (one shared source for all nine pieces: chapter-pieces/shared/piece-common.js) =====
   Brian's decisions of 2026-12-10 say the pieces must follow Chapter 1 of the core game exactly for: how a sight cone looks
   (calm / seen), when it shows (the distance fade), what happens when Squatch is seen (security comes, he can hide, else the
   LOCKUP card and the section restarts), and stars (a find tally plus "Never caught! +250", never a 1-to-3 rating).
   Everything here is copied from the repo: src/modules/party-watch.js (drawCones, coneShowFor, coneShow, CONE_FADE, CONE_NEAR),
   src/game/25-capture.js (capture, qSec, drawSec) and src/game/60-frame-draw.js (the jail card). Sizes scale with Squatch's drawn size
   (the repo's numbers are for a Squatch about 75 game pixels tall in the party hall). */

/* ---- the disguise: after the pilot rips it off (PROPOSED STORY beat, AUDIT.md) Squatch is plain in every piece. TUNING.disguiseOn = true puts it back. ---- */
(function () {
  if (typeof drawSquatch !== "function") return;
  const orig = drawSquatch;
  drawSquatch = function (ctx, x, y, size, mood) {
    const m = String(mood || "idle"), on = typeof TUNING !== "undefined" && TUNING.disguiseOn === true;
    return orig(ctx, x, y, size, on || /(^| )plain( |$)/.test(m) ? m : "plain " + m);
  };
})();

/* ---- the speech-bubble tail, without the gray seam (Brian, Dec 10, 10:52 PM: "get rid of line in speech bubble").
   ship-ui.js's ssTail paints a small white patch over the bubble's outline where the tail joins it. The patch stopped 1.5 px past
   the bubble's line, but the line is 4 px wide (2 px each side), so a thin half-covered gray strip stayed across the tail's mouth.
   This copy is the same function with the patch reaching just past the outline (lw / 2 + 1.2). One change, no other difference. ---- */
function ssTail(ctx, b, t, fill, lw) {
  const cx = (t.x0 + t.x1) / 2, cy = (t.y0 + t.y1) / 2, below = t.y0 >= b.y + b.h - 4, above = t.y1 <= b.y + 4;
  const side = below ? "bottom" : above ? "top" : cx > b.x + b.w ? "right" : cx < b.x ? "left" : "bottom";
  const ek = Math.min(SS_TAIL.edgeKeep, b.w / 2), sk = Math.min(SS_TAIL.sideKeep, b.h / 2);
  const base = side === "bottom" ? { x: ssClamp(cx, b.x + ek, b.x + b.w - ek), y: b.y + b.h } : side === "top" ? { x: ssClamp(cx, b.x + ek, b.x + b.w - ek), y: b.y }
    : side === "right" ? { x: b.x + b.w, y: ssClamp(cy, b.y + sk, b.y + b.h - sk) } : { x: b.x, y: ssClamp(cy, b.y + sk, b.y + b.h - sk) };
  const i = SS_TAIL.inset, tip = { x: ssClamp(base.x, Math.min(t.x0 + i, cx), Math.max(t.x1 - i, cx)), y: ssClamp(base.y, Math.min(t.y0 + i, cy), Math.max(t.y1 - i, cy)) };
  const out = side === "bottom" ? { x: 0, y: 1 } : side === "top" ? { x: 0, y: -1 } : side === "right" ? { x: 1, y: 0 } : { x: -1, y: 0 }, along = { x: Math.abs(out.y), y: Math.abs(out.x) };
  const h = SS_TAIL.half;
  ctx.save(); ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(base.x - along.x * h, base.y - along.y * h); ctx.lineTo(tip.x, tip.y); ctx.lineTo(base.x + along.x * h, base.y + along.y * h); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = SS_INK; ctx.stroke();
  const k = h - lw * 0.7, inn = lw + 1.5, o = Math.min(lw / 2 + 1.2, Math.max(1.5, Math.hypot(tip.x - base.x, tip.y - base.y) * 0.35));
  ctx.beginPath();
  ctx.moveTo(base.x - along.x * k - out.x * inn, base.y - along.y * k - out.y * inn); ctx.lineTo(base.x + along.x * k - out.x * inn, base.y + along.y * k - out.y * inn);
  ctx.lineTo(base.x + along.x * k * 0.8 + out.x * o, base.y + along.y * k * 0.8 + out.y * o); ctx.lineTo(base.x - along.x * k * 0.8 + out.x * o, base.y - along.y * k * 0.8 + out.y * o);
  ctx.closePath(); ctx.fill(); ctx.restore();
  return { side, base, tip };
}

/* ---- the sight cone, as Chapter 1 draws it ---- */
const SS_CONE = { full: 40 / 75, gone: 120 / 75, near: 60 / 75 }; // multiples of Squatch's drawn height (repo: CONE_FADE full 40, gone 120, CONE_NEAR 60)
function ssConeShow(d, S) { const f = SS_CONE.full * S, g = SS_CONE.gone * S; return d <= f ? 1 : d >= g ? 0 : (g - d) / (g - f); }
function ssDistToCone(px, py, ox, oy, a, half, len) { // the repo's distToCone
  const dx = px - ox, dy = py - oy; let t = Math.atan2(dy, dx) - a;
  while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI;
  if (Math.abs(t) <= half) return Math.max(0, Math.hypot(dx, dy) - len);
  const toEdge = (ang) => { const ux = Math.cos(ang), uy = Math.sin(ang), s = Math.max(0, Math.min(len, dx * ux + dy * uy)); return Math.hypot(dx - ux * s, dy - uy * s); };
  return Math.min(toEdge(a - half), toEdge(a + half));
}
/* c = { x, y (cone start), a, half, len, kind: "person" | "robot" | "guard" }
   o = { px, py (the point on Squatch that is seen), S (Squatch's drawn height), inside (he is seen by it), tucked (hidden or rolled up),
         all (draw whole: a teaching cone), path(ctx) (optional: builds the cone's outline, e.g. cut short by walls), hearts: true (Mops's cone: hearts, same look) }
   Returns how strongly it was drawn (0 to 1). Calm = a dashed dark outline, the nearer the darker; seen = the repo's yellow fill and solid brown outline
   (the one yellow the repo keeps on a cone: "yellow means only go here" has this exception, Brian 2026-12-10: copy Chapter 1 exactly). */
function ssDrawCone(ctx, c, o) {
  if (typeof TUNING !== "undefined" && TUNING.disguiseOn === true && c.kind !== "guard") return 0; // no cones in a whole disguise (R1)
  const edge = o.edge != null ? o.edge : ssDistToCone(o.px, o.py, c.x, c.y, c.a, c.half, c.len), S = o.S || 60;
  let show;
  if (c.kind === "guard" || o.all) show = 1;
  else if (o.tucked && c.kind !== "robot") show = 0; // hidden or rolled up: an ordinary person's cone is gone (robots keep the nearness rule)
  else show = ssConeShow(edge, S);
  if (o.inside) show = Math.max(show, 1); // a cone that sees him is always fully drawn (rule 8)
  if (!(show > 0)) return 0;
  ctx.save(); ctx.globalAlpha *= show;
  ctx.beginPath();
  if (o.path) o.path(ctx); else { ctx.moveTo(c.x, c.y); ctx.arc(c.x, c.y, c.len, c.a - c.half, c.a + c.half); ctx.closePath(); }
  if (o.inside) {
    ctx.fillStyle = "rgba(255,234,120,.55)"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(160,100,10,.95)"; ctx.stroke();
  } else {
    const near = Math.max(0, Math.min(1, 1 - edge / (SS_CONE.near * S)));
    ctx.setLineDash([8 + 4 * near, 7]); ctx.lineWidth = 2 + 2.5 * near;
    ctx.strokeStyle = "rgba(" + Math.round(90 - 40 * near) + "," + Math.round(96 - 40 * near) + "," + Math.round(110 - 30 * near) + "," + (0.6 + 0.35 * near).toFixed(2) + ")";
    ctx.fillStyle = "rgba(255,255,255," + (0.08 + 0.17 * near).toFixed(2) + ")"; ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  return show;
}

/* ---- security, as Chapter 2 does it (qSec): somebody sees Squatch, security walks in from the side, he has time to hide.
        hidden or rolled up: security turns round and leaves ("They lost you."); reached: the LOCKUP card ---- */
function ssSecNew(by, fromX, fromY) { return { x: fromX, y: fromY, mode: "come", hide: 0, by: by || "" }; }
/* o = { speed (170), speedY (130), reach (48), leaveSpeed (240), midX, minX, maxX } in the piece's own units. Returns "come" | "leave" | "lost" | "caught". */
function ssSecStep(sec, dt, tx, ty, hidden, o) {
  if (hidden) {
    sec.hide += dt; sec.mode = "leave"; sec.x += (sec.x < o.midX ? -1 : 1) * o.leaveSpeed * dt;
    return sec.hide > 1.6 && (sec.x < o.minX || sec.x > o.maxX) ? "lost" : "leave";
  }
  sec.hide = 0; sec.mode = "come";
  const dx = tx - sec.x, dy = ty - sec.y, d = Math.hypot(dx, dy) || 1;
  sec.x += (dx / d) * o.speed * dt; sec.y += (dy / d) * (o.speedY || o.speed) * dt;
  return d < o.reach ? "caught" : "come";
}
function ssSecDraw(ctx, sec, k) { // the repo's drawSec: a blue 32 x 54 rounded body with SEC on it (feet at sec.x, sec.y)
  k = k || 1; ctx.save(); ctx.translate(sec.x, sec.y); ctx.scale(k, k);
  ssRR(ctx, -16, -70, 32, 54, 8); ctx.fillStyle = "#3478f6"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = SS_INK; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.font = "900 12px " + SS_FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("SEC", 0, -78 + 6); ctx.restore();
}
function ssToast(ctx, W, y, text, alpha) { // "They lost you." (the repo's hudNote)
  ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, alpha == null ? 1 : alpha)); ctx.font = "800 18px " + SS_FONT;
  const w = ctx.measureText(text).width + 36, x = W / 2 - w / 2;
  ssRR(ctx, x, y, w, 38, 19); ctx.fillStyle = "#1e2430"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, W / 2, y + 20); ctx.restore();
}

/* ---- ONE end-card title size for every piece and leg (Brian/Claude, Dec 11): 24 px.
   The core game's end card (hit-balloon.html, drawCard: 'You win!' / 'Robot wins!', cardLabel size 56 on its 960-wide stage)
   shows that title at 56 x 390/960 = about 23 px on a 390 px phone; rounded to 24. ---- */
const SS_ENDTITLE = 24;

/* ---- the LOCKUP card (60-frame-draw.js "jail"): dark card, a cell with bars, LOCKUP, who saw him, the captor's joke ----
   o = { cause: "Gloop saw Squatch at the sink. Security caught him.", caption: "Seen from the window.", lines: [["Gloop", "text", "#color"], ...], label: "TRY AGAIN", pressed }
   Draws the card and returns the button rectangle. */
function ssLockupCard(ctx, W, H, o) {
  ctx.save();
  ctx.fillStyle = "#1e2430"; ctx.fillRect(0, 0, W, H);
  const pad = Math.max(10, W * 0.04), tp = Math.max(26, Math.min(44, W / 11, H / 12));
  // round 5: the whole card (title, cause, cell, lines, button) is measured first and centred top to bottom, with TRY AGAIN
  // right under the lines, instead of leaving a big empty gap above a button pinned to the bottom edge on tall screens
  const cp = Math.max(14, Math.min(22, W / 20)); ctx.font = "800 " + cp + "px " + SS_FONT;
  const cl = ssWrap(ctx, o.cause, W - pad * 2), btnH = 52, jokeLines = (o.lines || []);
  const jokeH = jokeLines.length * 34 + (jokeLines.length ? 8 : 0), headH = tp * 1.2 + cl.length * (cp + 4) + 6, btnGap = 22;
  const y0 = Math.max(8, H * 0.04), botM = Math.max(10, H * 0.025);
  const cellH = Math.max(90, Math.min(300, H - y0 - headH - btnH - jokeH - pad * 3));
  const total = headH + cellH + 10 + jokeH + btnGap + btnH;
  let y = Math.max(y0, Math.min((H - total) / 2, H - botM - total));
  ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.font = "800 " + tp + "px " + SS_FONT; ctx.fillStyle = "#ffffff"; ctx.fillText("LOCKUP", W / 2, y); y += tp * 1.2;
  ctx.font = "800 " + cp + "px " + SS_FONT; ctx.fillStyle = "#8fdcff";
  cl.forEach((t, i) => ctx.fillText(t, W / 2, y + i * (cp + 4))); y += cl.length * (cp + 4) + 6;
  const cx = pad + 6, cw = W - cx * 2;
  ssRR(ctx, cx, y, cw, cellH, 8); ctx.fillStyle = "#2a3348"; ctx.fill();
  const n = Math.max(4, Math.min(7, Math.round(cw / 64))), gap = cw / n;
  if (typeof drawSquatch === "function") drawSquatch(ctx, W / 2 + (n % 2 ? gap / 2 : 0), y + cellH - 8, Math.min(cellH * 0.8, 120), "sad closed"); // round 5: stands between two bars (an odd number of bars put one right down his middle), a bit bigger in short cells
  for (let i = 0; i < n; i++) { ssRR(ctx, cx + gap * (i + 0.5) - 8, y + 6, 16, cellH - 12, 4); ctx.fillStyle = "#d5dbe6"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = SS_INK; ctx.stroke(); }
  if (o.caption) { ctx.font = "800 14px " + SS_FONT; ctx.fillStyle = "#1e2430"; const w = ctx.measureText(o.caption).width + 20, ccx = cellH < 150 ? cx + cw - w / 2 - 12 : W / 2; /* round 5: on a short (sideways) cell the caption moves to the right so it no longer hides Squatch */ ssRR(ctx, ccx - w / 2, y + cellH - 30, w, 24, 12); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.fillStyle = "#1e2430"; ctx.textBaseline = "middle"; ctx.fillText(o.caption, ccx, y + cellH - 17); }
  y += cellH + 10;
  jokeLines.forEach((l, i) => {
    const px = 15; ctx.font = "800 " + px + "px " + SS_FONT; const name = l[0], tw = ctx.measureText(name).width + 14;
    ctx.textBaseline = "middle"; ctx.textAlign = "left";
    const full = W - pad * 2; ssRR(ctx, pad, y + i * 34, full, 30, 10); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = SS_INK; ctx.stroke();
    ssRR(ctx, pad + 4, y + i * 34 + 4, tw, 22, 8); ctx.fillStyle = l[2] || "#59657d"; ctx.fill(); ctx.fillStyle = l[3] || "#ffffff"; ctx.fillText(name, pad + 11, y + i * 34 + 16);
    ctx.font = "700 " + px + "px " + SS_FONT; ctx.fillStyle = SS_INK; ctx.fillText(l[1], pad + 4 + tw + 8, y + i * 34 + 16);
  });
  const bw = Math.min(220, W - pad * 2), r = { x: W / 2 - bw / 2, y: Math.min(H - btnH - botM, y + jokeH + btnGap - (jokeLines.length ? 8 : 0)), w: bw, h: btnH };
  ssDrawBtn(ctx, r, o.label || "TRY AGAIN", { kind: "go", px: 20, pressed: o.pressed });
  ctx.restore();
  return r;
}
const SS_NEVER_CAUGHT = "Never caught! +250"; // the repo's NEVER_CAUGHT line (25-capture.js); only a catch clears it

/* ---- round 5: no lonely last word. The ship UI's word wrap is used as is, then, if the last line is one short word
   ("Soup's cold. Oh / no."), the word before it moves down too ("Soup's cold. / Oh no."). Same words, same width limit. ---- */
const ssWrapPlain = ssWrap;
ssWrap = function (ctx, text, maxW) {
  const lines = ssWrapPlain(ctx, text, maxW);
  if (lines.length >= 2) {
    const last = lines[lines.length - 1], prev = lines[lines.length - 2].split(" ");
    if (last.indexOf(" ") < 0 && prev.length >= 3) {
      const moved = prev[prev.length - 1] + " " + last;
      if (ctx.measureText(moved).width <= maxW) { lines[lines.length - 2] = prev.slice(0, -1).join(" "); lines[lines.length - 1] = moved; }
    }
  }
  return lines;
};
