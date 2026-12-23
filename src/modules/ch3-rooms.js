/**
 * Chapter 3's own room: what is behind the lines the story says after a SKIP, or if a page cannot open (ch3-game.js). It is
 * Zip's pad, drawn by the same code as the pages (pieces/ch3-art.js, copied here by scripts/sync-ch3-art.mjs); for the
 * depot's lines it is the depot page's own room, signs and switched-off robots, so nobody talks about something that is not there.
 * Also the MISSING poster's close-up for the same case, and what a bubble keeps off here (bubble-place.js): the stand's sign,
 * the poster, and Zip's face when somebody else is speaking.
 */
import { c3DrawBarrel, c3DrawDepot, c3DrawDepotRack, c3DrawPad, c3DrawPosterBig, C3_DEPOT, C3_PAD, C3_PAD_SIZE, drawZip } from "./ch3-art-shared.js";
import { drawRobot as drawBayRobot } from "./loading-bay-art.js";
import { pieceScale } from "./piece-cast.js";

/** The pad in the old 960 by 640 picture: where its (0, 0) goes and its scale. */
export const ROOM_VIEW = Object.freeze({ W: 960, H: 640, ox: 270, oy: 10, k: 1.05 });
/** The depot in the same picture: its middle in the middle, at the size the page draws it on a phone. */
const DEPOT_AT = Object.freeze({ s: 1, x: 285, y: 24 });
export const DEPOT_VIEW = Object.freeze({ W: 960, H: 640, ox: DEPOT_AT.x, oy: DEPOT_AT.y, k: DEPOT_AT.s, left: DEPOT_AT, right: DEPOT_AT, banner: DEPOT_AT });
const depotBox = (r) => ({ x0: DEPOT_AT.x + r.x, y0: DEPOT_AT.y + r.y, x1: DEPOT_AT.x + r.x + r.w, y1: DEPOT_AT.y + r.y + r.h });
const rx = (x) => ROOM_VIEW.ox + x * ROOM_VIEW.k,
  ry = (y) => ROOM_VIEW.oy + y * ROOM_VIEW.k,
  ZIP_SPOT = { x: rx(340), y: ry(500) };

export function createCh3Rooms(deps) {
  const { Q, n, Fe, Re } = deps;
  const inDepot = () => Q.phase === "p3";
  function depot(ctx, t) {
    c3DrawDepot(ctx, DEPOT_VIEW, t);
    c3DrawDepotRack(ctx, DEPOT_VIEW, drawBayRobot, null);
  }
  /** The room, with whoever is in it. */
  function draw() {
    const ctx = deps.e,
      t = n.T,
      items = [];
    if (inDepot()) depot(ctx, t);
    else {
      c3DrawPad(ctx, ROOM_VIEW, { t, sunset: Q.phase === "p5" ? 1 : 0 });
      items.push({ y: ry(C3_PAD.barrel.y), d: () => c3DrawBarrel(ctx, rx(C3_PAD.barrel.x), ry(C3_PAD.barrel.y), ROOM_VIEW.k) });
      Q.zip && items.push({ y: ZIP_SPOT.y, d: () => drawZip(ctx, ZIP_SPOT.x, ZIP_SPOT.y, C3_PAD_SIZE.zip * ROOM_VIEW.k, -1, "idle", t) });
    }
    // The two of them at the pages' own size. (noCone: Mops's old lookout cone is for the walking rooms.)
    const k = ROOM_VIEW.k, z = C3_PAD_SIZE;
    items.push({ y: n.sq.y, d: () => Re(n.sq.x, n.sq.y, pieceScale(z.sq * k, "squatch"), { f: n.sq.f }) });
    items.push({ y: n.mo.y, d: () => Fe(n.mo.x, n.mo.y, pieceScale(z.mops * k, "mops"), { f: n.mo.f, mop: false, noCone: true }) });
    items.sort((a, b) => a.y - b.y).forEach((it) => it.d());
  }
  /** Draws the poster's close-up and returns true, or false for any other picture. */
  function drawPicture(id) {
    if (id !== "poster3") return !1;
    return (c3DrawPosterBig(deps.e, 480, 320, 1.1, window.SSQ.snack("family")), !0);
  }
  /** Where Zip's bubble points on the pad, or null. */
  function speakerAt(who) {
    return who === "zip" && n.scene.startsWith("P") ? { x: ZIP_SPOT.x, y: ZIP_SPOT.y - 100 } : null;
  }
  return { draw, drawPicture, speakerAt };
}

/** The same room, asked by the bubble code through the bridge (registered in main.js as the beat "ch3-rooms"). */
export function createCh3RoomBubbles(bridge) {
  const state = () => (window.__ss && window.__ss.ch3) || {};
  const box = (o) => ({ x0: rx(o.x), y0: ry(o.y), x1: rx(o.x + o.w), y1: ry(o.y + o.h) });
  const face = { x0: ZIP_SPOT.x - 30, y0: ZIP_SPOT.y - 102, x1: ZIP_SPOT.x + 30, y1: ZIP_SPOT.y - 48 };
  return {
    active() {
      const e = bridge.engine();
      return !!e && e.room() === "pad" && /^P/.test(String(e.get("scene") || ""));
    },
    speakerBox: (who) => (who === "zip" && state().zip ? face : null),
    bubbleThings() {
      if (state().phase === "p3") return [C3_DEPOT.banner, C3_DEPOT.rack, C3_DEPOT.test].map(depotBox);
      return [box({ ...C3_PAD.stand, h: C3_PAD.stand.h + 20 }), box(C3_PAD.poster), ...(state().zip ? [face] : [])];
    },
  };
}
