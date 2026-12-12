/* Seats for the ship board games' 2 PLAYER mode. One copy, loaded by each page that uses it (after characters.js).
 *
 * Two people sit facing each other with the phone flat between them (Brian, 2026-12-12: "in two-player Mancala, you have to
 * think about the fact that one person will be seeing the top of the phone and the other person will be seeing the bottom.
 * And so we need to invert the way the animal's facing and the numbers."). Seat 0 is the bottom edge, seat 1 the top edge.
 * Everything that belongs to the top player is drawn turned 180 degrees so it reads the right way up from the top edge.
 * Hit boxes stay in screen coordinates: only the drawing turns.
 *
 *   SEATS.begin(two)                    once at the start of each frame; two = true only in 2 PLAYER mode
 *   SEATS.draw(ctx, seat, cx, cy, fn, id)  runs fn() turned 180 degrees about (cx, cy) when seat is 1 and two is true
 *   SEATS.frame(ctx, seat, W, H, fn, id)   the same, about the middle of the screen (a whole per-player strip)
 *   SEATS.pt(W, H, x, y), SEATS.rect(W, H, r)  where a point or box lands when turned about the middle of the screen
 *   window.__seats()                    for tests: { two, items: [{ id, seat, x, y, rot }] } from the last full frame;
 *                                       rot is read from the canvas transform the drawing really ran under (0 or 180)
 */
(function () {
  const S = { two: false, cur: [], last: [], lastTwo: false };
  S.begin = function (two) { S.last = S.cur; S.lastTwo = S.two; S.cur = []; S.two = !!two; };
  S.flipped = (seat) => S.two && seat === 1;
  function run(ctx, seat, cx, cy, fn, id) {
    const m0 = ctx.getTransform(), k = Math.hypot(m0.a, m0.b) || 1;
    ctx.save();
    if (S.flipped(seat)) { ctx.translate(cx, cy); ctx.rotate(Math.PI); ctx.translate(-cx, -cy); }
    const m = ctx.getTransform();
    const rot = Math.abs(Math.round((Math.atan2(m.b, m.a) - Math.atan2(m0.b, m0.a)) * 180 / Math.PI));
    S.cur.push({ id: id || "", seat, x: Math.round(((m0.a * cx + m0.c * cy + m0.e) / k) * 10) / 10, y: Math.round(((m0.b * cx + m0.d * cy + m0.f) / k) * 10) / 10, rot: rot % 360 });
    try { fn(); } finally { ctx.restore(); }
  }
  S.draw = run;
  S.frame = function (ctx, seat, W, H, fn, id) { run(ctx, seat, W / 2, H / 2, fn, id); };
  S.pt = (W, H, x, y) => ({ x: W - x, y: H - y });
  S.rect = (W, H, r) => ({ x: W - r.x - r.w, y: H - r.y - r.h, w: r.w, h: r.h });
  window.SEATS = S;
  window.__seats = () => ({ two: S.lastTwo, items: S.last.slice() });
})();
