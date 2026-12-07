/**
 * P5, the dress-up (party plan P5; Brian 2026-11-23: "let's try to have them snap but be okay with absurdist
 * results, for instance, pants on the head"; G 603 and S 996). Full screen: the whole phone screen, with the
 * stick and the action button hidden (fullscreen.js). The open closet on the left holds eleven pieces as big real
 * things on its shelves, no round buttons and no labels; Squatch stands big on white on the right.
 *   - Drag a piece and drop it: it snaps to the body spot (head, eyes, mouth, neck, body, legs, feet; outfit-spots.js)
 *     nearest where it was dropped. On its own spot it is drawn at its proper size, on another spot it is sized to fit
 *     that spot, whatever it is (boots dropped by his head go on his head). Dropped on the closet, it goes back.
 *   - A new piece on a taken spot sends the old one back to the closet.
 *   - The "Disguised enough" meter is the share of his fur the pieces cover (Brian 2026-12-06: "What if it's percent of
 *     fur?" then yes): each spot has a weight (outfit-spots.js FUR_WEIGHT, adding up to 1). No piece is required (Brian
 *     2026-12-04: "the shirt is not required"). No timer, no fail, no SHUFFLE.
 *   - Once the share reaches DISGUISE_READY: a ta-da hop, and one big GO · party button under him (never on him).
 * The layout works for any screen: `layout(w, h)` places everything in screen pixels.
 */
import { partyLine } from "./party-lines.js";
import { drawSquatchArt } from "./squatch-art.js";
import { PIECES, drawPiece, drawOutfit, words, INK } from "./party-art.js";
import { SPOT_LIST, BODY_SPOTS, placeOf, emptyOutfit, furCovered } from "./outfit-spots.js";

export const SPOT_NAMES = SPOT_LIST;
/** The share of his fur that must be covered for GO · party to show (placeholder, needs Brian's yes). */
export const DISGUISE_READY = 0.6;

/** Where everything sits on a `w` x `h` screen (pixels). */
export function layout(w, h) {
  const portrait = h > w,
    top = Math.round(h * (portrait ? 0.13 : 0.15)),
    closet = { x0: Math.round(w * 0.02), x1: Math.round(w * (portrait ? 0.42 : 0.44)), y0: top, y1: Math.round(h * (portrait ? 0.84 : 0.94)) },
    right = { x0: closet.x1 + w * 0.01, x1: w * 0.99 },
    scale = Math.min((right.x1 - right.x0) / 40, (h * (portrait ? 0.42 : 0.62)) / 60),
    sq = { x: (right.x0 + right.x1) / 2, y: top + (portrait ? h * 0.52 : h * 0.68), scale },
    cols = portrait ? 2 : 3,
    rows = Math.ceil(PIECES.length / cols),
    pad = (closet.x1 - closet.x0) * 0.08,
    cw = (closet.x1 - closet.x0 - pad * 2) / cols,
    ch = (closet.y1 - closet.y0 - pad * 2) / rows,
    slots = PIECES.map((p, i) => ({ id: p.id, x: closet.x0 + pad + cw * (i % cols) + cw / 2, y: closet.y0 + pad + ch * Math.floor(i / cols) + ch / 2, w: Math.min(cw * 0.78, (ch * 0.78) / p.h) })),
    go = { w: Math.min(w * 0.42, 260), h: Math.max(56, h * 0.07) };
  go.x = sq.x - go.w / 2;
  go.y = Math.min(h - go.h - h * 0.025, sq.y + scale * 6);
  const meter = { x0: w * 0.2, x1: w * 0.8, y: Math.round(h * (portrait ? 0.085 : 0.095)), title: Math.round(h * (portrait ? 0.04 : 0.045)) };
  return { w, h, portrait, closet, sq, slots, go, meter, rows };
}

/** Screen position of a body spot (its middle) on the big Squatch. */
export function spotAt(L, spot) {
  const s = BODY_SPOTS[spot];
  return { x: L.sq.x + s.x * L.sq.scale, y: L.sq.y + s.y * L.sq.scale };
}
/** The body spot nearest (x, y). */
export function nearestSpot(L, x, y) {
  let best = SPOT_NAMES[0],
    d = Infinity;
  for (const s of SPOT_NAMES) {
    const p = spotAt(L, s),
      k = Math.hypot(p.x - x, p.y - y);
    k < d && ((d = k), (best = s));
  }
  return best;
}

/** A fresh dress-up: nothing on. */
export function newOutfit() {
  return emptyOutfit();
}
/** How much of his fur the outfit covers, 0 to 1 (the meter's fill): the weights of the spots with a piece on. */
export function meter(outfit) {
  return furCovered(outfit);
}
/** True once enough of his fur is covered: GO · party shows. */
export function ready(outfit) {
  return meter(outfit) >= DISGUISE_READY - 1e-9;
}
/** Puts `id` on `spot`; whatever was there goes back to the closet (and the piece leaves any other spot). */
export function wear(outfit, id, spot) {
  for (const s of SPOT_NAMES) outfit[s] === id && (outfit[s] = "");
  outfit[spot] = id;
  return outfit;
}
/** True when the piece is on him (not in the closet). */
export function worn(outfit, id) {
  return SPOT_NAMES.some((s) => outfit[s] === id);
}

/**
 * The dress-up's pointer: "down" picks up the piece under the finger (from the closet or off Squatch), "move"
 * drags it, "up" drops it. `st` is { outfit, drag: { id, x, y } | null, pop: { spot, t } }. Returns "go" when the
 * GO · party button is pressed once the meter is past the line.
 */
export function pointer(st, L, kind, x, y) {
  if (kind === "down") {
    if (ready(st.outfit) && x > L.go.x && x < L.go.x + L.go.w && y > L.go.y && y < L.go.y + L.go.h) return "go";
    const inCloset = L.slots.find((s) => !worn(st.outfit, s.id) && Math.abs(x - s.x) < s.w * 0.6 && Math.abs(y - s.y) < s.w * 0.6);
    if (inCloset) return void (st.drag = { id: inCloset.id, x, y, from: "" });
    // a piece already on him can be pulled off again
    // (the spot whose piece is nearest the touch, inside the piece's own size)
    let on = "",
      best = Infinity;
    for (const s of SPOT_NAMES) {
      if (!st.outfit[s]) continue;
      const pl = placeOf(s, st.outfit[s]),
        d = Math.hypot(L.sq.x + pl.x * L.sq.scale - x, L.sq.y + pl.y * L.sq.scale - y);
      d < Math.max(pl.w * L.sq.scale * 0.6, L.sq.scale * 3) && d < best && ((best = d), (on = s));
    }
    if (on) {
      st.drag = { id: st.outfit[on], x, y, from: on };
      st.outfit[on] = "";
    }
    return;
  }
  if (!st.drag) return;
  st.drag.x = x;
  st.drag.y = y;
  if (kind !== "up") return;
  const c = L.closet,
    id = st.drag.id;
  st.drag = null;
  // dropped on the closet: back on its shelf
  if (x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1) return "back";
  const spot = nearestSpot(L, x, y);
  wear(st.outfit, id, spot);
  st.pop = { spot, t: 0.35 };
  return "wear";
}

/** Draws the whole dress-up screen. `t` is the clock; `tada` (0 to 1) the hop when the meter fills. */
export function draw(ctx, L, st, t, tada = 0) {
  const { w, h, closet: c } = L;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  // the meter
  const m = L.meter,
    full = meter(st.outfit),
    done = ready(st.outfit);
  words(ctx, partyLine("meter-disguised"), w / 2, m.title, Math.max(20, Math.round(h * 0.03)), INK);
  ctx.beginPath();
  ctx.roundRect(m.x0, m.y - 9, m.x1 - m.x0, 18, 9);
  ctx.fillStyle = "#e6e0d4";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  if (full > 0) {
    ctx.beginPath();
    ctx.roundRect(m.x0 + 3, m.y - 6, (m.x1 - m.x0 - 6) * full, 12, 6);
    ctx.fillStyle = done ? "#2bc48a" : "#3478f6";
    ctx.fill();
  }
  // the open closet: a wooden frame, both doors swung open, shelves, the pieces on them
  const dw = (c.x1 - c.x0) * 0.12;
  ctx.fillStyle = "#c98f5a";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (const [x0, x1] of [
    [c.x0 - dw * 0.2, c.x0 + dw * 0.6],
    [c.x1 - dw * 0.6, c.x1 + dw * 0.2],
  ]) {
    ctx.beginPath();
    ctx.roundRect(x0, c.y0 + 6, x1 - x0, c.y1 - c.y0 - 12, 4);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.roundRect(c.x0 + dw * 0.6, c.y0, c.x1 - c.x0 - dw * 1.2, c.y1 - c.y0, 6);
  ctx.fillStyle = "#f3e3c8";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let r = 1; r <= L.rows; r++) {
    const y = c.y0 + ((c.y1 - c.y0) * r) / (L.rows + 0.05);
    ctx.beginPath();
    ctx.moveTo(c.x0 + dw * 0.6, y);
    ctx.lineTo(c.x1 - dw * 0.6, y);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#8b5a3c";
    ctx.stroke();
  }
  for (const s of L.slots) worn(st.outfit, s.id) || (st.drag && st.drag.id === s.id) || drawPiece(ctx, s.id, s.x, s.y, s.w);
  // Squatch big on white, with what he has on; a ta-da hop when he is disguised enough
  const hop = tada > 0 ? Math.sin(Math.min(1, tada) * Math.PI) * h * 0.03 : 0,
    pop = st.pop && st.pop.t > 0 ? st.pop : null;
  drawSquatchArt(ctx, L.sq.x, L.sq.y - hop, L.sq.scale, { line: Math.max(2, L.sq.scale * 0.9) });
  drawOutfit(ctx, L.sq.x, L.sq.y - hop, L.sq.scale, st.outfit, 1, pop ? { spot: pop.spot, a: Math.sin(pop.t * 30) * 0.15, picture: true } : { picture: true });
  if (done) {
    // sparkles round him, and the one big GO · party button below him
    for (let i = 0; i < 6; i++) {
      const a = t * 1.5 + (i * Math.PI) / 3,
        r = L.sq.scale * 30;
      words(ctx, "✦", L.sq.x + Math.cos(a) * r, L.sq.y - L.sq.scale * 28 + Math.sin(a) * r * 0.8, Math.max(18, L.sq.scale * 5), "#ffcf33");
    }
    const g = L.go;
    ctx.beginPath();
    ctx.roundRect(g.x, g.y, g.w, g.h, g.h / 2);
    ctx.fillStyle = "#2bc48a";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    words(ctx, partyLine("button-go"), g.x + g.w / 2, g.y + g.h / 2 + 1, Math.max(22, Math.round(g.h * 0.42)), "#ffffff");
  }
  if (st.drag) {
    const p = PIECES.find((q) => q.id === st.drag.id),
      sw = L.slots.find((s) => s.id === st.drag.id).w;
    drawPiece(ctx, st.drag.id, st.drag.x, st.drag.y - sw * (p ? p.h : 0.5) * 0.6, sw * 1.05);
  }
}
