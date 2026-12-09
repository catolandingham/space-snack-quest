/**
 * Every vent that is on visibly pulls air in (Brian, 2026-11-28: "it appears the vents were never turned on to suck in
 * air like we discussed"). One drawing for every vent in Chapter 1, laid over the locked picture (the files never
 * change):
 *   - soft swirl streaks always curling inward to the grille (R12: "Floor vents show soft swirl streaks always curling
 *     inward"); the big wall vent draws none (Brian 2026-11-28: "The big vent does not need to swirl."),
 *   - light things drifting in: dust motes and a little scrap of wrapper, round and round into the grille (D15: the
 *     vent's pull is drawn; S43: one suction pulls in fur and paper alike).
 * Drawn in the locked rooms' look (locked-look.js): flat fills, the rooms' dark ink outline, the picture's own swirl blue.
 * New drawing: final art pending Brian's yes.
 */
import { LOCKED_LOOK } from "./locked-look.js";
import { HALL } from "./party-hall.js";
import { BAY_VENT } from "./evening-place.js";

const TAU = Math.PI * 2;
/** How each kind of vent pulls: the reach of its swirl (rx across, ry = rx * squash), and the grille's own size. */
const PULL_SHAPE = Object.freeze({
  floor: Object.freeze({ inner: 22, outer: 104, squash: 0.5 }),
  wall: Object.freeze({ inner: 48, outer: 122, squash: 0.72 }),
});
// Inside the bay picture's walls (picture 45 to 1235 by 62 to 797): the pull never spills past the room's outline.
const BAY_INSIDE = Object.freeze({ x0: 36, y0: 50, x1: 924, y1: 596 });
/** The vents, by id: where each grille sits (game positions) and its kind. */
export const VENTS = Object.freeze({
  hall: Object.freeze({ x: HALL.vent.x, y: HALL.vent.y, kind: "floor" }),
  bayFloor: Object.freeze({ x: BAY_VENT.floor.x, y: BAY_VENT.floor.y, kind: "floor", clip: BAY_INSIDE }),
  bayWall: Object.freeze({ x: BAY_VENT.wall.x, y: BAY_VENT.wall.y, kind: "wall", clip: BAY_INSIDE }),
});
/** The locked pictures of the loading bay (day, no ship, pickup, night): its floor vent pulls in all of them. */
const BAY_PICTURE_IDS = new Set(["delivery-day", "delivery-noship", "delivery-pickup", "delivery-night"]);

// Tests: which vents' pull was drawn, how often, and when last (game seconds).
const pullDrawn = {};
/** Tests: a copy of the record of pull layers drawn, { ventId: { n, t } }. */
export function ventPullDrawn() {
  return JSON.parse(JSON.stringify(pullDrawn));
}

// Where a thing `k` of the way in (0 outside, 1 at the grille) on a spiral that starts at angle `a0` sits.
function spiralAt(v, sh, a0, k) {
  const r = sh.inner * 0.35 + (sh.outer - sh.inner * 0.35) * (1 - k),
    a = a0 + k * 2.6;
  return { x: v.x + Math.cos(a) * r, y: v.y + Math.sin(a) * r * sh.squash };
}

/** Draws one vent's pull at time `t` (seconds). `id` names it in the tests' record. */
export function drawVentPull(ctx, v, t, id = "vent") {
  const sh = PULL_SHAPE[v.kind] || PULL_SHAPE.floor,
    L = LOCKED_LOOK;
  ctx.save();
  if (v.clip) (ctx.beginPath(), ctx.rect(v.clip.x0, v.clip.y0, v.clip.x1 - v.clip.x0, v.clip.y1 - v.clip.y0), ctx.clip());
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // the streaks: four arms, each a train of short curls sliding in toward the grille, fading as they arrive
  for (let arm = 0; arm < 4; arm++) {
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.45 + i / 3 + arm * 0.13) % 1,
        a0 = arm * (TAU / 4) + t * 0.15;
      ctx.beginPath();
      for (let s = 0; s <= 6; s++) {
        const q = spiralAt(v, sh, a0, Math.min(1, k + s * 0.035));
        s ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
      }
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = `rgba(90,150,222,${(0.85 * Math.sin(Math.PI * Math.min(1, k * 1.15))).toFixed(3)})`;
      ctx.stroke();
    }
  }
  // the dust: small grey motes, each on its own loop, drawn in
  for (let i = 0; i < 6; i++) {
    const k = (t * 0.4 + i / 6) % 1,
      q = spiralAt(v, sh, i * 1.9 + 0.6, k),
      r = 4.5 * (1 - k * 0.5);
    ctx.globalAlpha = Math.min(1, (1 - k) * 4);
    ctx.beginPath();
    ctx.arc(q.x, q.y, r, 0, TAU);
    ctx.fillStyle = L.deskTop;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = L.ink;
    ctx.stroke();
  }
  // a little scrap of wrapper, tumbling as it goes round and in
  {
    const k = (t * 0.28 + 0.35) % 1,
      q = spiralAt(v, sh, 2.2, k),
      s = 1 - k * 0.55;
    ctx.globalAlpha = Math.min(1, (1 - k) * 4);
    ctx.translate(q.x, q.y);
    ctx.rotate(t * 5);
    ctx.scale(s, s * (0.55 + 0.45 * Math.abs(Math.cos(t * 4))));
    ctx.beginPath();
    ctx.moveTo(-8, -5);
    ctx.lineTo(7, -6);
    ctx.lineTo(8, 4);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fillStyle = L.paper;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = L.ink;
    ctx.stroke();
  }
  ctx.restore();
  const rec = pullDrawn[id] || (pullDrawn[id] = { n: 0, t: 0 });
  rec.n += 1;
  rec.t = t;
}

/**
 * The loading bay's vent pull: the floor vent only. The big wall vent draws no swirl (Brian 2026-11-28, Snack Quest
 * Chat: "The big vent does not need to swirl."); it still pulls loose paper (evening.js), and its grille is the picture's.
 */
export function drawBayVentPull(ctx, t) {
  drawVentPull(ctx, VENTS.bayFloor, t, "bayFloor");
}

/**
 * The party hall's floor vent pull, for the beats whose hall the older program draws (the escape's bar trip and walk
 * home, pickup day's push): Brian, 2026-12-04, "A", a swirl on the hall floor vents so they take fur too; 2026-12-07,
 * "there's no time they shouldn't". (The beats that draw the hall themselves draw it in party-draw.js drawHall.)
 */
export function drawHallVentPull(ctx, t) {
  drawVentPull(ctx, VENTS.hall, t, "hall");
}

/** For the older program: after it draws the locked picture `id`, the pull of the vents in that picture. */
export function ventPullForPicture(ctx, id, t) {
  BAY_PICTURE_IDS.has(id) && drawBayVentPull(ctx, t || 0);
}
