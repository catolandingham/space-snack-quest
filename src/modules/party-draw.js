/**
 * Draws the party hall at night from one description of what is on screen (a "view"), so the game (party.js)
 * and the picture sheet for Brian (tools/party-sheet.mjs) draw it the same way. The locked hall picture is drawn
 * first and never changed; everything else goes on top of it.
 *   view = { t, picture, banner: { glow }, lights: { dim } | null, isfred: { x, y, f }, band: { playing }, guests: [{ id, x, y, dance, lean, arms (the octopus's, out for a chase) }], bartender: { x, y, f }, guards: [{ x, y, f }],
 *            tripod: { x, y, aim, counting }, mic: { x, y, carried } | null (the mic stand), cones: [cone], allCones, squatch: { x, y, f, walk, pose ("stand",
 *            "peek" or "hidden"), outfit, flyer, shake, hop } | null, eyes: { x, y } | null, marks: [{ x, y,
 *            mark }], shout: { x, y } | null, alarm: bool, vent: bool, tufts: [{ x, y, s, rot }],
 *            warning: { k } | null (the vent's fur sign), unseen (nobody can see him now), fooled (in a whole
 *            disguise: a cone that holds him stays a dashed outline), floor (ctx) (drawn under
 *            everyone), extra: [{ y, f }] (more people, sorted by their feet: Mops at closing time) }
 * Returns the cones as drawn (party-watch.js drawCones).
 */
import { HALL, BANNER, CAST, DANCE_SPOT } from "./party-hall.js";
import { drawVentPull, VENTS } from "./vent-pull.js";
import { HALL_BASELINES, depthItems } from "./room-model.js";
import { cutoutDepthItems } from "./picture-cutout.js";
import { OUTLINE, highlightLine } from "./outline.js";
import { drawCones } from "./party-watch.js";
import { STARE } from "./party-stare.js";
import { armEnds } from "./squatch-art.js";
import { drawOctopusArmsOut, drawHug } from "./party-octopus-art.js";
import { walkArms } from "./party-shirt-art.js";
import { drawBanner, drawBand, drawPerson, LOOKS, drawTripod, drawAlarmFlash, drawPartyLights, drawOutfit, drawFlyer, drawTuft, drawMark, drawShout, drawWarning, drawMicStand } from "./party-art.js";
import { ballHidesWear } from "./ball-wear.js";

// Peeking, the top of his head shows this far above the doorway gap's top edge.
const PEEK_OVER_DOOR = 13;
/** Squatch peeking: only his head and his paws on the door frame show in the doorway gap (Brian S 1372). */
function drawPeek(ctx, E, sq, scale) {
  const d = HALL.homeDoor,
    // however big the hall draws him, the top of his head comes just over the doorway's top edge and no higher
    y = d.y0 - PEEK_OVER_DOOR + 50 * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(d.x0 + 3, d.y0 - 30, d.x1 - d.x0 - 6, 80);
  ctx.clip();
  E.drawSquatch(ctx, sq.x, y, scale, { f: 1, eyes: "wide" });
  ctx.restore();
  // his paws round the door frame
  for (const px of [d.x0 + 6, d.x1 - 6]) {
    ctx.beginPath();
    ctx.ellipse(px, y - 38 * scale, 4.2 * scale, 3.4 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#6b4428";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(px, y - 37 * scale, 2.2 * scale, 1.8 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f4c39a";
    ctx.fill();
  }
}

/** Where the flyer is in his paw (held out in front of him, where it can be seen), for his feet, facing and size. */
export const flyerInPaw = (x, y, f, scale) => ({ x: x + f * 13 * scale, y: y - 17 * scale, size: 13 * scale, rot: f * 0.15 });
// Tests: the costume piece the vent tugged in the last frame drawn ({ spot, k } or null; party-vent.js ventTug).
let tugDrawn = null;
export const hallTugDrawn = () => tugDrawn;
// (for the tests: how far the stare's fur tuft was drawn out of his paw last frame, 0 when not drawn)
let stareTuftDrawn = 0;
export const hallStareTuft = () => stareTuftDrawn;
let hallDepthDrawn = [];
/** Tests: which of the hall's things were painted over whom in the last frame (room-model.js HALL_BASELINES). */
export const hallDepthNow = () => hallDepthDrawn.slice();
/** Squatch standing in the hall, with what he wears, the flyer in his paw and a warning shake. */
export function drawSquatchInHall(ctx, E, sq, scale, t) {
  tugDrawn = sq.outfit && sq.tug ? { spot: sq.tug.spot, k: Math.round(sq.tug.k * 100) / 100 } : null;
  const shake = sq.shake > 0 ? Math.sin(t * 60) * 2.5 : 0,
    y = sq.y - (sq.hop || 0); // a bump lifts him off the floor for a moment (the hallway doorway's push back)
  E.drawSquatch(ctx, sq.x + shake, y, scale, { f: sq.f || 1, walk: sq.walk || 0 });
  sq.outfit && drawOutfit(ctx, sq.x + shake, y, scale, sq.outfit, sq.f || 1, { arms: walkArms(sq.walk || 0), hatTip: sq.hatTip || 0, tug: sq.tug || null });
  // the stare's step 2 (party-stare.js, Brian 2026-11-28): a small tuft of fur pokes out of his near paw, with a shine
  stareTuftDrawn = sq.stare > 0 ? Math.round(sq.stare * 100) / 100 : 0;
  if (sq.stare > 0) {
    const hand = armEnds(walkArms(sq.walk || 0))[1].hand,
      f = sq.f || 1,
      hx = sq.x + shake + hand.x * scale * f,
      hy = y + hand.y * scale,
      ts = STARE.tuft * scale * sq.stare;
    drawTuft(ctx, hx + 2 * scale * f, hy - ts * 0.3, ts, 0.3 * f);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(hx + 2 * scale * f + ts * 0.15, hy - ts * 0.55, Math.max(1, ts * 0.12), 0, 7);
    ctx.fill();
  }
  // the flyer he carries: in his paw, in front of him
  if (sq.flyer) {
    const at = flyerInPaw(sq.x + shake, y, sq.f || 1, scale);
    drawFlyer(ctx, at.x, at.y, at.size, at.rot);
  }
}

export function drawHall(ctx, E, guestArt, view) {
  const t = view.t || 0,
    sizes = E.hallSizes(),
    adult = sizes.adult,
    sqScale = sizes.squatch;
  stareTuftDrawn = 0;
  const pic = view.picture;
  if (pic && pic.complete && pic.naturalWidth) ctx.drawImage(pic, 0, 0, 960, 640);
  else ((ctx.fillStyle = "#e2e5ed"), ctx.fillRect(0, 0, 960, 640));
  // the floor vent is on: its pull is drawn (Brian 2026-11-28: "the vents were never turned on to suck in air")
  view.vent !== false && drawVentPull(ctx, VENTS.hall, t, "hall");
  // (banner: false, the day after the party: the lunch sneak's hall has no party banner)
  view.banner !== false && drawBanner(ctx, BANNER, view.banner ? view.banner.glow || 0 : 0, t);
  view.alarm && drawAlarmFlash(ctx, HALL.alarm, t);
  view.lights && drawPartyLights(ctx, DANCE_SPOT, t, view.lights.dim, view.lights.color);
  // the dance spot's gold dashed outline, pulsing gently like every usable thing's, whenever he can dance there
  view.danceRing && drawDanceRing(ctx, t);
  const sq = view.squatch;
  // (round 9, fix 39: "tucked", no ordinary person's cone, only while he is hidden or rolled up)
  const drawn = drawCones(ctx, view.cones || [], sq || { x: -999, y: -999 }, !sq || sq.pose !== "stand" || !!view.unseen, !!view.allCones, view.noteCone, !!view.fooled, !!sq && ["hidden", "ball", "under"].includes(sq.pose));
  // On the floor, under everyone: what P6 to P8 leave there (fallen pieces, Mops's wet streak, his heart cone).
  view.floor && view.floor(ctx);
  // A cone that shows only as Squatch comes near (the late-night obstacles): drawn after the night tint, under the people.
  const nearDrawn = view.nearCones && view.nearCones.length ? drawCones(ctx, view.nearCones, sq || { x: -999, y: -999 }, !sq || sq.pose !== "stand" || !!view.unseen, false, view.noteCone, !!view.fooled) : [];
  // Everyone, back to front.
  const people = [];
  for (const g of view.guests || []) {
    // the octopus with his arms out for a chase (party-octopus-art.js); everyone else is their approved picture
    people.push({ y: g.y, f: () => (g.arms ? drawOctopusArmsOut(ctx, guestArt, g, adult, t) : guestArt.drawId(ctx, g.id, g.x, g.y, adult, t, g.dance || 0, g.lean || 0, g.stare || null)) });
    // his hug: two arms round Squatch, drawn over both of them
    g.arms && g.arms.hug && sq && sq.pose === "stand" && people.push({ y: Math.max(g.y, sq.y) + 0.5, f: () => drawHug(ctx, g, sq, sqScale, adult, t, g.arms.hugK) });
  }
  view.isfred && people.push({ y: view.isfred.y, f: () => E.drawIsfred(ctx, view.isfred.x, view.isfred.y, view.isfred.f || 1) });
  if (view.band) {
    const spots = view.band.spots || CAST.band;
    people.push({ y: spots[0].y, f: () => drawBand(ctx, spots, adult * 0.98, t, !!view.band.playing, view.band.looks, view.band.gone, !!view.band.pose, view.band.beat) });
  }
  view.mic && people.push({ y: view.mic.y, f: () => drawMicStand(ctx, view.mic.x, view.mic.y, adult, view.mic.carried) });
  view.bartender && people.push({ y: view.bartender.y, f: () => drawPerson(ctx, view.bartender.x, view.bartender.y, adult, view.bartender.stare ? { ...LOOKS.bartender, lean: STARE.lean * view.bartender.stare, squint: true } : LOOKS.bartender, view.bartender.f || -1, t) });
  for (const g of view.guards || []) people.push({ y: g.y, f: () => drawPerson(ctx, g.x, g.y, adult * 1.02, LOOKS.guard, g.f || 1, t) });
  view.tripod && people.push({ y: view.tripod.y, f: () => drawTripod(ctx, view.tripod.x, view.tripod.y, view.tripod.aim) });
  // (a ball only where the view has him standing: "hidden" or "peek" never paints one, the review of PR #117)
  const rolled = !!(sq && sq.pose === "stand" && ballHidesWear());
  if (sq && sq.pose === "stand" && !rolled) people.push({ y: sq.y, f: () => drawSquatchInHall(ctx, E, sq, sqScale, t) });
  else if (rolled && E.ball) people.push({ y: sq.y, f: () => E.ball.drawOn(ctx, sq.x, sq.y - 16 * (sqScale / 1.65), sqScale / 1.65) });
  for (const x of view.extra || []) people.push(x);
  // The plants and the stools of the picture, painted again over whoever stands behind them, and what other modules
  // put in this room's list (room-model.js depthItems: held things go with their holder). Round 9, Brian 2026-11-28.
  const feet = [...(view.guests || []).map((g) => ({ who: g.id, x: g.x, y: g.y, half: 18 })), ...(view.guards || []).map((g) => ({ who: "guard", x: g.x, y: g.y, half: 18 }))];
  view.isfred && feet.push({ who: "isfred", x: view.isfred.x, y: view.isfred.y, half: 18 });
  view.bartender && feet.push({ who: "bartender", x: view.bartender.x, y: view.bartender.y, half: 18 });
  sq && (sq.pose === "stand" || rolled) && feet.push({ who: "sq", x: sq.x, y: sq.y, half: 22 * sqScale });
  hallDepthDrawn = [];
  const tint = view.lights ? (g) => drawPartyLights(g, DANCE_SPOT, t, view.lights.dim, view.lights.color) : null;
  const bases = view.skipCutouts
    ? Object.fromEntries(Object.entries(HALL_BASELINES).filter(([id]) => !view.skipCutouts.includes(id)))
    : HALL_BASELINES;
  for (const q of cutoutDepthItems(bases, feet, pic, hallDepthDrawn, tint)) people.push({ y: q.y, f: () => q.d(ctx) });
  for (const q of depthItems([], null, null, ctx)) people.push({ y: q.y, f: () => q.d() });
  // (tufts stuck on the vent's grate lie on the floor: everyone draws over them; the ones in the air go over everything, below)
  for (const tf of view.tufts || []) tf.stuck && people.push({ y: tf.y - 12, f: () => drawTuft(ctx, tf.x, tf.y, tf.s || 10, tf.rot || 0) });
  drawOrder(people).forEach((p) => p.f());
  sq && sq.pose === "peek" && drawPeek(ctx, E, sq, sqScale);
  view.eyes && E.drawEyes(ctx, view.eyes.x, view.eyes.y);
  for (const tf of view.tufts || []) tf.stuck || drawTuft(ctx, tf.x, tf.y, tf.s || 10, tf.rot || 0);
  // Over everything: the "?" and "!" over watchers, the shout, and the warning sign over Squatch.
  for (const m of view.marks || []) drawMark(ctx, m.x, m.y, m.mark, m.size || 30, t, m.q || null);
  view.shout && drawShout(ctx, view.shout.x, view.shout.y, t);
  // The vent's warning: a big fur tuft over him, wobbling.
  if (view.warning && sq) drawWarning(ctx, sq.x, sq.y - 50 * sqScale - 46 * 0.75, 46, (c, s) => drawTuft(c, 0, 0, s * 0.85, Math.sin(t * 6) * 0.3), view.warning.k, t);
  return [...drawn, ...nearDrawn];
}

/**
 * The order people are drawn in: by their feet, front last; two on the same feet line keep the order they were listed
 * in, every frame (Brian 2026-11-25, showing-5 note 11: ties always resolve the same way).
 */
export function drawOrder(people) {
  return people.map((p, i) => ({ p, i })).sort((a, b) => a.p.y - b.p.y || a.i - b.i).map((x) => x.p);
}

/**
 * The dance spot on the floor outlined the way the game outlines every usable thing (outline.js OUTLINE: gold,
 * dashed, outside the spot, pulsing gently as bridge.js drawGoalOutline does). Brian 2026-11-25, showing-5 note 4.
 */
export function drawDanceRing(ctx, t) {
  ctx.save();
  highlightLine(ctx, t);
  ctx.beginPath();
  ctx.ellipse(DANCE_SPOT.x, DANCE_SPOT.y, DANCE_SPOT.rx + OUTLINE.width, DANCE_SPOT.ry + OUTLINE.width, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
