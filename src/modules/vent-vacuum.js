/**
 * The little robot vacuum cleans the fur off a vent (Brian, 2026-12-05: "when fur goes on vent, maybe we should have it
 * cleaned up? Either robot or something else??"; he picked "Robot vacuum after the alarm"). Once the alarm is over and
 * Squatch is off the grate, the same little vacuum as the camera feeds' (night-vacuum.js, which draws the feeds' side
 * view, camera-feeds.js drawSideVacuum) rolls in from the nearest edge of the room, stops at the vent, sucks the tufts
 * stuck on its outside one by one (each shrinks and zips into it; the game's own soft `swish`, after the vent's `suction`),
 * bumps once (the feeds' squash and turn, vacuumBumpAt) and rolls away off the screen the way it came, about 3 seconds
 * in all. It is not a person and not a target: no yellow, no prompt, no words, no cone, and nobody has to react.
 * It never blocks Squatch (it is drawn, not a wall). If he is standing on the grate when the alarm ends it waits until he
 * steps off; if he steps back on while it works, it stops and rolls away at once.
 * Its state is the vent's own (`P.vent.vac`, in the beat's own state), so ↺, the chapter reset and a scene change end it.
 */
import { drawNightVacuum } from "./night-vacuum.js";
import { ventDistance, VENT } from "./party-vent.js";

/** The numbers (seconds, world pixels). `hold`: how long the vent stays stuck with fur after the alarm, so the player sees what is left. */
export const VAC = Object.freeze({ hold: 1, rollIn: 0.8, perTuft: 0.35, suckMax: 1, bump: 0.4, rollOut: 0.7, scale: 0.8, off: 60, floorDrop: 14, intakeIn: 26, intakeUp: 9, gap: 14 });

const vacEase = (u) => u * u * (3 - 2 * u);

/** How long the sucking lasts for `n` tufts: each takes `perTuft`, the whole is never longer than `suckMax`. */
export function suckTime(n) {
  return Math.min(VAC.suckMax, n * VAC.perTuft);
}

function place(vac, at) {
  const V = VAC,
    edge = vac.dir > 0 ? -V.off : 960 + V.off,
    stop = at.x - vac.dir * (V.intakeIn + V.gap); // its front edge (the intake) stops at the near edge of the pile, so the fur is in front of it, not under it
  if (vac.ph === "in") vac.x = edge + (stop - edge) * vacEase(Math.min(1, vac.t / V.rollIn));
  else if (vac.ph === "out") vac.x = stop + (edge - stop) * vacEase(Math.min(1, vac.t / V.rollOut));
  else vac.x = stop;
  vac.y = at.y + V.floorDrop;
  vac.face = vac.ph === "out" ? -vac.dir : vac.dir;
}

/**
 * One frame. `o`: { at (the grille), here (Squatch is in this vent's room), calm (no alarm now), sq (his feet) }.
 * Returns "in" the frame it starts rolling in, "suck" as each tuft starts going in, "bump" when it bumps, "" otherwise.
 */
export function tickVentVacuum(P, dt, o) {
  const v = P.vent;
  if (!v) return "";
  const at = o.at,
    here = (q) => q.vx === at.x && q.vy === at.y;
  const mine = (v.stuck || []).filter(here);
  // not in this room: nobody sees it; the fur is gone when he comes back, no cause shown, nothing shown (the vacuum did it)
  if (!o.here) {
    if (o.calm) {
      v.vac && v.vac.at === at && (v.vac = null);
      mine.length && (v.stuck = v.stuck.filter((q) => !here(q)));
    }
    return "";
  }
  const off = ventDistance(o.sq, at) > VENT.near && !(v.t > 0);
  let vac = v.vac;
  if (!vac || vac.at !== at) {
    // waiting: the alarm is over, he is off the grate, nothing is in the air, something is stuck
    const ready = o.calm && off && !v.tufts.length && mine.length > 0;
    v.calmT = ready ? (v.calmT || 0) + dt : 0;
    if (v.calmT < VAC.hold) return "";
    v.calmT = 0;
    v.vac = vac = { at, dir: at.x < 480 ? 1 : -1, ph: "in", t: 0, n: mine.length, i: 0, x: 0, y: 0, face: 1, bump: 0 };
    place(vac, at);
    return "in";
  }
  // a new alarm or him back on the grate: it stops and rolls away at once, the rest of the fur stays
  if ((!o.calm || !off) && vac.ph !== "out") {
    mine.forEach((q) => (q.sk = q.sk >= 1 ? 1 : 0));
    v.stuck = v.stuck.filter((q) => !(here(q) && q.sk >= 1));
    ((vac.ph = "out"), (vac.t = 0));
  }
  vac.t += dt;
  let ev = "";
  if (vac.ph === "in" && vac.t >= VAC.rollIn) ((vac.ph = "suck"), (vac.t = 0), (vac.n = mine.length), (vac.i = -1));
  if (vac.ph === "suck") {
    const dur = suckTime(vac.n) || 0.001,
      per = dur / Math.max(1, vac.n),
      cur = Math.min(vac.n - 1, Math.floor(vac.t / per));
    // the intake is the front edge of its body, at mid-height: the tuft slides in there, under the body
    const intake = { x: vac.x + vac.dir * VAC.intakeIn, y: vac.y - VAC.intakeUp };
    if (cur > vac.i) {
      vac.i = cur;
      ev = "suck";
    }
    // the stuck ones are sucked in the order they landed: the oldest first, each shrinking toward the intake
    mine.forEach((q, j) => {
      q.sk = j < cur ? 1 : j === cur ? Math.min(1, (vac.t - cur * per) / per) : 0;
      q.ex = intake.x;
      q.ey = intake.y;
    });
    if (vac.t >= dur) ((vac.ph = "bump"), (vac.t = 0), (v.stuck = v.stuck.filter((r) => !here(r))));
  } else if (vac.ph === "bump") {
    vac.bump = Math.max(0.0001, vac.t);
    vac.bumped || ((vac.bumped = true), (ev = "bump"));
    if (vac.t >= VAC.bump) ((vac.ph = "out"), (vac.t = 0), (vac.bump = 0));
  } else if (vac.ph === "out" && vac.t >= VAC.rollOut) {
    v.vac = null;
    return ev;
  }
  place(vac, at);
  return ev;
}

/** What to draw now: the vacuum at the vent `at`, or null. { x, y (feet), face, bump (seconds into the bump, 0 if none), k (drawing scale) }. */
export function ventVacuum(P, at) {
  const vac = P && P.vent && P.vent.vac;
  return vac && vac.at === at ? { x: vac.x, y: vac.y, face: vac.face, bump: vac.bump || 0, k: VAC.scale } : null;
}

/** The feeds' own little vacuum, a bit smaller than the hallway's (it only has a vent to clean). */
export function drawVentVacuum(ctx, d) {
  if (!d) return;
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale(d.k, d.k);
  ctx.translate(-d.x, -d.y);
  drawNightVacuum(ctx, { x: d.x, y: d.y, face: d.face, a: 0, spin: 0, bump: d.bump });
  ctx.restore();
}

/**
 * Draws a vent's tufts and its vacuum in the right order: the tufts being sucked first (they go INTO the front intake, so
 * the vacuum's body is drawn over them), then the vacuum, then every other tuft over everything (Brian, 2026-12-05, "Tufts
 * go into it"). `tufts` come from ventTufts (the ones being sucked carry `sucking: true`); `draw(ctx, x, y, s, rot)` is drawTuft.
 */
export function drawVentTufts(ctx, tufts, vac, draw) {
  const list = tufts || [];
  const under = (tf) => !!vac && !!tf.stuck; // every tuft stuck on the grate is under it while it is there; only the ones in the air are over it
  for (const tf of list) under(tf) && draw(ctx, tf.x, tf.y, tf.s, tf.rot);
  drawVentVacuum(ctx, vac);
  for (const tf of list) under(tf) || draw(ctx, tf.x, tf.y, tf.s, tf.rot);
}
