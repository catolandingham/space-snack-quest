/**
 * The office's opening in the hallway's front wall (round 9, fix 59, Brian 2026-11-28: "make that an opening rather
 * than have the whole door visible, and only when you walk up to the opening and try to enter, then the keypad's
 * there ... similar to the other two openings, but there's a line that closes it"). The locked hallway v7 picture
 * (docs/locked-rooms/hallway-room-empty-v7.png) paints the break in the wall and the closing line; the game draws:
 *   - the keypad beside the opening, only while Squatch stands near it (keypadNear);
 *   - the line sliding aside when the office opens (drawOpeningSlide), the office's light through the gap.
 * Game positions (the picture times 0.75: hallway_room_v7.py X0, X1, LINE_Y, B).
 */
export const OFFICE_OPENING = Object.freeze({
  x0: 431,
  x1: 529,
  lineY: 584,
  wallY: 600,
  // the keypad's place (hallway v6's painted keypad, now drawn by the game only when he is near)
  keypad: Object.freeze({ x0: 543, y0: 567, x1: 569, y1: 601 }),
  // how near his feet must be to the opening's middle for the keypad to show (PLACEHOLDER)
  near: 170,
});

/** True when feet `p` are near enough to the opening for the keypad to show. */
export function keypadNear(p) {
  const O = OFFICE_OPENING;
  return !!p && Math.hypot(p.x - (O.x0 + O.x1) / 2, (p.y - O.lineY) * 1.4) <= O.near;
}

/** The keypad beside the opening (hallway v6's look: slate box, four cyan dots). */
export function drawOpeningKeypad(ctx) {
  const k = OFFICE_OPENING.keypad,
    w = k.x1 - k.x0,
    h = k.y1 - k.y0;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(k.x0, k.y0, w, h, 3) : ctx.rect(k.x0, k.y0, w, h);
  ctx.fillStyle = "rgb(89,101,125)";
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = "rgb(34,36,44)";
  ctx.stroke();
  ctx.fillStyle = "rgb(143,220,255)";
  for (const [fx, fy] of [[0.3, 0.32], [0.7, 0.32], [0.3, 0.68], [0.7, 0.68]]) {
    ctx.beginPath();
    ctx.arc(k.x0 + w * fx, k.y0 + h * fy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return { ...k };
}

/**
 * The closing line slides aside (k: 0 shut, 1 open), into the wall on the right; the gap it leaves shows the office
 * beyond: `lit` its light on (by day), else dark. Returns how far it has slid.
 */
export function drawOpeningSlide(ctx, k, lit = false) {
  const O = OFFICE_OPENING,
    w = O.x1 - O.x0;
  k = Math.max(0, Math.min(1, k || 0));
  if (k <= 0) return 0;
  ctx.save();
  const gap = w * k;
  // the light through the gap, out across the hallway floor
  if (lit) {
    ctx.globalAlpha = 0.4 * Math.min(1, k * 1.5);
    ctx.fillStyle = "rgb(255,240,170)";
    ctx.beginPath();
    ctx.moveTo(O.x0, O.lineY);
    ctx.lineTo(O.x0 + gap, O.lineY);
    ctx.lineTo(O.x0 + gap + 40 * k, O.lineY - 60 * k);
    ctx.lineTo(O.x0 - 40 * k, O.lineY - 60 * k);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // where the line was: the office through the gap
  ctx.fillStyle = lit ? "rgb(255,246,214)" : "#2b2f3a";
  ctx.fillRect(O.x0 + 2, O.lineY - 5, gap, O.wallY - O.lineY + 5);
  // the line, pushed aside into the wall on the right
  ctx.strokeStyle = "rgb(22,26,40)";
  ctx.lineWidth = 6;
  ctx.lineCap = "butt";
  ctx.beginPath();
  ctx.moveTo(O.x0 + gap, O.lineY);
  ctx.lineTo(O.x1 + gap * 0.15, O.lineY);
  ctx.stroke();
  ctx.restore();
  return k;
}
