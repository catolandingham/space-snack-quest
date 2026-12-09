/**
 * P5, the dress-up (party plan P5; Brian 2026-11-23: "let's try to have them snap but be okay with absurdist
 * results, for instance, pants on the head"). Full screen: the whole phone screen, with the stick and the
 * action button hidden (fullscreen.js). The open closet on the left holds every piece as a big real thing
 * on its shelves, no round buttons and no labels; Squatch stands big on white on the right.
 *   - Drag a piece and drop it: it snaps to the body spot (head, face, body, legs) nearest where it was
 *     dropped, sized to fit, whatever it is (flippers dropped by his head go on his head). Dropped on the
 *     closet, it goes back.
 *   - Pieces stack. Whatever went on a spot first is the bottom layer; a later piece draws on top of it
 *     and the old one stays on him (Brian 2026-12-07). Drag a piece off to take the top one back.
 *   - The "Disguised enough" meter is the share of his fur covered (Brian 2026-12-04, "1A"; party-fur.js): each
 *     spot holds part of his fur, each piece hides part of the spot it is on, stacked pieces add up to at most the
 *     whole spot. Nothing is required (Brian 2026-12-06: the shirt does not have to be on his body). The dress is
 *     the one piece that covers two spots: on the body or the legs it is drawn from the shoulders to the knees, so
 *     both of those spots count. On the head or the face it only covers that spot. The bar shows the share, a mark
 *     at ENOUGH and the bare number with a "%".
 *   - At ENOUGH: a ta-da hop, and one big GO · party button under him (never on him).
 * No yellow on this screen except the rain boots, which Brian put back yellow on purpose (2026-12-07).
 * Yellow anywhere else still means only "go here and act".
 * The layout works for any screen: `layout(w, h)` places everything in screen pixels. Portrait is 2 columns,
 * landscape is 4, so every piece is on the screen and still big enough to grab.
 *
 * Shared (Brian 2026-12-08, about pickup day's dress-up in the vent room: "the way he puts on clothes should be the
 * same as how it's done for party"): the drag, the drop, the snap, the stacking, taking a piece off, the meter and the
 * screen are all here, once. A "kit" says what differs: the pieces, the body spots, what holds the pieces (the party's
 * open closet, or pickup day's tan panel), how a piece is drawn, how full the meter is, and whether a full meter shows
 * GO · party. The party's kit is the default (PARTY_KIT); pickup day's is pickup-art.js COSTUME_KIT.
 */
import { partyLine } from "./party-lines.js";
import { drawSquatchArt } from "./squatch-art.js";
import { PIECES, BODY_SPOTS, drawPiece, drawOutfit, pieceStack, words, INK } from "./party-art.js";
import { furPercent, ENOUGH } from "./party-fur.js";

export const SPOT_NAMES = Object.freeze(["head", "face", "body", "legs"]);
// The ta-da sparkles. Sky blue, never the action yellow.
const SPARK = "#3aa0ff";

/** The spots an outfit has (every key but `order`). */
const spotsOf = (outfit) => Object.keys(outfit || {}).filter((k) => k !== "order");

/** Where everything sits on a `w` x `h` screen (pixels). `kit` is what is dressed up (the party's closet by default). */
export function layout(w, h, kit = PARTY_KIT) {
  const portrait = h > w,
    PIECES = kit.pieces,
    n = PIECES.length,
    cols = kit.cols(portrait),
    rows = Math.ceil(n / cols),
    top = Math.round(h * (portrait ? 0.12 : 0.14)),
    closet = { x0: Math.round(w * 0.02), x1: Math.round(w * (portrait ? 0.42 : 0.46)), y0: top, y1: Math.round(h * (portrait ? 0.9 : 0.96)) },
    right = { x0: closet.x1 + w * 0.01, x1: w * 0.99 },
    scale = Math.min((right.x1 - right.x0) / 40, (h * (portrait ? 0.4 : 0.58)) / 60),
    sq = { x: (right.x0 + right.x1) / 2, y: top + (portrait ? h * 0.46 : h * 0.62), scale },
    pad = Math.max(8, (closet.x1 - closet.x0) * 0.06),
    cw = (closet.x1 - closet.x0 - pad * 2) / cols,
    ch = (closet.y1 - closet.y0 - pad * 2) / rows,
    // One width for every piece, small enough that a grab box stays inside its own cell.
    slotW = Math.min(cw, ch) * 0.7,
    slots = PIECES.map((p, i) => ({ id: p.id, x: closet.x0 + pad + cw * (i % cols) + cw / 2, y: closet.y0 + pad + ch * Math.floor(i / cols) + ch / 2, w: slotW })),
    go = { w: Math.min(w * 0.42, 260), h: Math.max(56, h * 0.07) };
  go.x = sq.x - go.w / 2;
  go.y = Math.min(h - go.h - h * 0.02, sq.y + scale * 8);
  const meter = { x0: w * 0.2, x1: w * 0.8, y: Math.round(h * (portrait ? 0.075 : 0.08)), title: Math.round(h * (portrait ? 0.038 : 0.042)) };
  return { w, h, portrait, closet, sq, slots, go, meter, cols, rows, kit };
}

/** Screen position of a body spot (its middle) on the big Squatch. */
export function spotAt(L, spot) {
  const s = (L.kit || PARTY_KIT).spots[spot];
  return { x: L.sq.x + s.x * L.sq.scale, y: L.sq.y + s.y * L.sq.scale };
}
/** The body spot nearest (x, y). */
export function nearestSpot(L, x, y) {
  const names = Object.keys((L.kit || PARTY_KIT).spots);
  let best = names[0],
    d = Infinity;
  for (const s of names) {
    const p = spotAt(L, s),
      k = Math.hypot(p.x - x, p.y - y);
    k < d && ((d = k), (best = s));
  }
  return best;
}

/** A fresh dress-up: nothing on. Each spot is a list, bottom layer first. `order` is every piece, first worn first. */
export function newOutfit(kit = PARTY_KIT) {
  return { ...Object.fromEntries(Object.keys(kit.spots).map((s) => [s, []])), order: [] };
}
/** How full the "Disguised enough" meter is, 0 to 1: the share of his fur covered (party-fur.js), in whole percent. */
export function meter(outfit) {
  return furPercent(outfit) / 100;
}
/** True when the meter has reached the kit's "enough" (the party: ENOUGH percent; a kit without one: full). */
export function enough(outfit, kit = PARTY_KIT) {
  return kit.meter(outfit) >= (kit.enough || 1) - 1e-9;
}
/** Puts `id` on `spot`, on top of whatever is already there. It leaves any other spot. */
export function wear(outfit, id, spot) {
  for (const s of spotsOf(outfit)) outfit[s] = pieceStack(outfit, s).filter((x) => x !== id);
  outfit[spot] = [...pieceStack(outfit, spot), id];
  outfit.order = [...(Array.isArray(outfit.order) ? outfit.order.filter((x) => x !== id) : []), id];
  return outfit;
}
/** Takes the top piece off `spot`. Returns its id, or "". */
function unwearTop(outfit, spot) {
  const stack = pieceStack(outfit, spot);
  if (!stack.length) return "";
  const id = stack[stack.length - 1];
  outfit[spot] = stack.slice(0, -1);
  if (Array.isArray(outfit.order)) outfit.order = outfit.order.filter((x) => x !== id);
  return id;
}
/** True when the piece is on him (not in the closet). */
export function worn(outfit, id) {
  return spotsOf(outfit).some((s) => pieceStack(outfit, s).includes(id));
}

/**
 * The dress-up's pointer: "down" picks up the top piece under the finger (from the closet or off Squatch),
 * "move" drags it, "up" drops it. `st` is { outfit, drag: { id, x, y } | null, pop: { spot, t } }. Returns
 * "go" when the GO · party button is pressed with the meter full (a kit with a GO button), "wear" or "back" on a drop.
 */
export function pointer(st, L, kind, x, y) {
  const kit = L.kit || PARTY_KIT;
  if (kind === "down") {
    if (kit.go && enough(st.outfit, kit) && x > L.go.x && x < L.go.x + L.go.w && y > L.go.y && y < L.go.y + L.go.h) return "go";
    const inCloset = L.slots.find((s) => !worn(st.outfit, s.id) && Math.abs(x - s.x) < s.w * 0.6 && Math.abs(y - s.y) < s.w * 0.6);
    if (inCloset) return void (st.drag = { id: inCloset.id, x, y, from: "" });
    // the top piece on the nearest spot under the finger. The body's grab reaches the legs, so the closer
    // spot wins: a tap on the flippers lifts the flippers, not the shirt.
    let on = "",
      best = Infinity;
    for (const s of Object.keys(kit.spots)) {
      if (!pieceStack(st.outfit, s).length) continue;
      const p = spotAt(L, s),
        dist = Math.hypot(p.x - x, p.y - y);
      if (dist < kit.spots[s].w * L.sq.scale * 0.6 && dist < best) ((best = dist), (on = s));
    }
    if (on) st.drag = { id: unwearTop(st.outfit, on), x, y, from: on };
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
  const { w, h } = L,
    kit = L.kit || PARTY_KIT;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  // the meter
  const m = L.meter,
    full = kit.meter(st.outfit),
    done = enough(st.outfit, kit);
  words(ctx, kit.meterWords(), w / 2, m.title, Math.max(20, Math.round(h * 0.03)), INK);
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
  if (kit.enough) {
    // the mark at "enough", and the share as a bare number with a "%" (no new words)
    const ex = m.x0 + 3 + (m.x1 - m.x0 - 6) * kit.enough;
    ctx.beginPath();
    ctx.moveTo(ex, m.y - 14);
    ctx.lineTo(ex, m.y + 14);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    words(ctx, Math.round(full * 100) + "%", (m.x1 + w) / 2, m.y + 1, Math.max(16, Math.round(h * 0.022)), INK);
  }
  // what holds the pieces (the party's open closet), and the pieces in it
  kit.drawHolder(ctx, L);
  for (const s of L.slots) worn(st.outfit, s.id) || (st.drag && st.drag.id === s.id) || kit.drawPiece(ctx, s.id, s.x, s.y, s.w);
  // Squatch big on white, with what he has on, later pieces on top; a ta-da hop when he is disguised enough
  const hop = tada > 0 ? Math.sin(Math.min(1, tada) * Math.PI) * h * 0.03 : 0;
  drawSquatchArt(ctx, L.sq.x, L.sq.y - hop, L.sq.scale, { line: Math.max(2, L.sq.scale * 0.9) });
  kit.drawWorn(ctx, L.sq.x, L.sq.y - hop, L.sq.scale, st.outfit);
  if (done) {
    // sparkles round him, and (the party) the one big GO · party button below him
    for (let i = 0; i < 6; i++) {
      const a = t * 1.5 + (i * Math.PI) / 3,
        r = L.sq.scale * 30;
      words(ctx, "✦", L.sq.x + Math.cos(a) * r, L.sq.y - L.sq.scale * 28 + Math.sin(a) * r * 0.8, Math.max(18, L.sq.scale * 5), SPARK);
    }
    if (kit.go) {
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
  }
  if (st.drag) {
    const p = kit.pieces.find((q) => q.id === st.drag.id),
      sw = L.slots.find((s) => s.id === st.drag.id).w;
    kit.drawPiece(ctx, st.drag.id, st.drag.x, st.drag.y - sw * (p ? p.h : 0.5) * 0.6, sw * 1.05);
  }
}

/** The party's open closet: a wooden frame, both doors swung open, shelves. */
function drawCloset(ctx, L) {
  const c = L.closet;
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
  const rows = L.rows || 4;
  for (let r = 1; r <= rows; r++) {
    const y = c.y0 + ((c.y1 - c.y0) * r) / (rows + 0.05);
    ctx.beginPath();
    ctx.moveTo(c.x0 + dw * 0.6, y);
    ctx.lineTo(c.x1 - dw * 0.6, y);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#8b5a3c";
    ctx.stroke();
  }
}

/**
 * The party's kit: the seventeen pieces in the open closet, his four body spots, the meter the share of his fur
 * covered, and GO · party once it reaches ENOUGH.
 */
export const PARTY_KIT = Object.freeze({
  pieces: PIECES,
  spots: BODY_SPOTS,
  cols: (portrait) => (portrait ? 2 : 4),
  meter,
  enough: ENOUGH / 100,
  meterWords: () => partyLine("meter-disguised"),
  drawHolder: drawCloset,
  drawPiece: (ctx, id, x, y, w) => drawPiece(ctx, id, x, y, w),
  drawWorn: (ctx, x, y, scale, outfit) => drawOutfit(ctx, x, y, scale, outfit, 1, { picture: true }),
  go: true,
});
