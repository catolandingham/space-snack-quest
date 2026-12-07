/**
 * The catch moment, before every LOCKUP card (Brian 2026-11-28: "We should have them be able to actually catch you,
 * and maybe we can have more of a like actual catch scene"). The one capture flow (src/game 25-capture.js capture())
 * puts it in front of the card: whoever caught him steps up and puts a hand on Squatch's shoulder, and Squatch
 * freezes with a startled face (wide eyes, open mouth). About 1.2 seconds, wordless, nothing to tap (rule 3's
 * exception), then the LOCKUP card as before. No words.
 * Who caught him: the rebuilt beat that is on answers `catcher()` with { obj (the person it draws, feet x and y and
 * look angle a, moved here as he steps up), tall (how tall it draws him) }; with none (an older-program catch) a
 * guard steps up from behind Squatch, drawn here.
 * The moment ends itself once the story queue no longer shows it (a restart, the chapter reset).
 */
import { drawPerson, drawOutfit, LOOKS } from "./party-art.js";
import { partyWornNow } from "./party-outfit.js";
import { setCatchReach } from "./catch-reach.js";
import { adultPxFor } from "./room-sizes.js";
import { ROOM_SCALE } from "./room-scale.js";

// PLACEHOLDERS for Brian: how long the moment lasts, how long the step up takes, and how far beside Squatch the
// catcher stops (in his own heights).
// `edge`: the nearest he stops to the picture's side, in his own heights. (beside 0.3 since the art audit: his own arm reaches)
export const CATCH_MOMENT = Object.freeze({ secs: 1.2, stepIn: 0.35, beside: 0.3, edge: 0.75 });
// every room picture is drawn 960 wide
const PICTURE_W = 960;
const CATCH_ID = "catch";
// Squatch's head in his own units (60-frame-draw.js Re: leg 7, body 14, head 15): its middle, and his shoulder line.
const SQ_HEAD = Object.freeze({ y: -32.25, r: 15, shoulder: -19, half: 11.5 });

let moment = null;

/** The story steps of the moment, for capture(): one wordless step that plays itself. */
export function catchMomentSteps(E, findCatcher) {
  if (!E || !E.until) return [];
  const step = E.until((dt) => {
    moment = moment || beginMoment(E, findCatcher);
    moment.t += dt;
    stepUp(moment);
    const done = moment.t >= CATCH_MOMENT.secs;
    done && (moment = null);
    return done;
  });
  step.id = CATCH_ID;
  return [step];
}

function beginMoment(E, findCatcher) {
  const sq = E.pos("sq"),
    room = E.room(),
    found = (findCatcher && findCatcher()) || null;
  let who = found && found.obj ? found : null;
  if (!who) {
    // (no beat drew him: a guard steps up from behind Squatch, drawn here)
    const tall = (adultPxFor(room) || 120) * 1.02,
      side = -(sq.f || 1);
    who = { obj: { x: sq.x + side * tall * 1.1, y: sq.y + 1, a: side > 0 ? Math.PI : 0 }, tall, own: true };
  }
  let side = who.obj.x < sq.x ? -1 : 1;
  // (round 9, fix 34, Brian's photo of the hallway: Squatch caught by the hall's doorway had the guard squeezed in
  // against the picture's left edge, on top of him and Mops) he steps up on the side with floor to stand on, and not
  // onto Mops
  const fits = (k) => {
    const x = sq.x + k * who.tall * CATCH_MOMENT.beside,
      mo = E.pos && !(E.get && E.get("moPose") === "hidden") ? E.pos("mops") : null;
    return x > who.tall * CATCH_MOMENT.edge && x < PICTURE_W - who.tall * CATCH_MOMENT.edge && !(mo && Math.abs(mo.x - x) < who.tall * 0.4 && Math.abs(mo.y - sq.y) < who.tall * 0.4);
  };
  !fits(side) && fits(-side) && (side = -side);
  return { t: 0, sq: { x: sq.x, y: sq.y, f: sq.f || 1 }, scale: ROOM_SCALE[room] || 3, who, from: { x: who.obj.x, y: who.obj.y }, to: { x: sq.x + side * who.tall * CATCH_MOMENT.beside, y: sq.y + 1 }, side };
}

function stepUp(m) {
  const k = Math.min(1, m.t / CATCH_MOMENT.stepIn),
    g = m.who.obj;
  g.x = m.from.x + (m.to.x - m.from.x) * k;
  g.y = m.from.y + (m.to.y - m.from.y) * k;
  // he faces Squatch, and his light with him (along the floor)
  g.a = m.side > 0 ? Math.PI : 0;
}

/** Drawn over the picture each frame while the moment is up: the catcher's hand on Squatch's shoulder, his face. */
export function drawCatchMoment(ctx, E) {
  const cur = E && E.current && E.current();
  if (!cur || cur.id !== CATCH_ID) moment = null;
  if (!moment) return void setCatchReach(null);
  const m = moment,
    g = m.who.obj,
    k = m.who.tall / 100,
    s = m.scale,
    f = -m.side; // the way the catcher faces (toward Squatch)
  // One of his own arms reaches to Squatch's near shoulder (the other holds his flashlight), drawn by his own drawing
  // (round 9 art audit, D1: a third arm was drawn over his body). In his own units: the far shoulder at (-17.5, -68).
  const reach = Math.max(0, Math.min(1, (m.t - CATCH_MOMENT.stepIn * 0.6) / 0.2)),
    hx = m.sq.x + m.side * (SQ_HEAD.half - 3) * s,
    hy = m.sq.y + SQ_HEAD.shoulder * s,
    lx = ((hx - g.x) / k) * (f < 0 ? -1 : 1) + 17.5,
    ly = (hy - g.y) / k + 68,
    want = Math.atan2(-lx, ly),
    arm = reach > 0 ? { a: want * reach, len: 30 + (Math.min(48, Math.hypot(lx, ly)) - 30) * reach } : null;
  // (a guard a beat draws itself gets the same arm through catch-reach.js; this frame's drawing of him comes after)
  setCatchReach(g, arm);
  // (tests: where his hand is, and where it reaches for)
  const fs = f < 0 ? -1 : 1;
  m.hand = arm ? { x: g.x + (-17.5 * fs - Math.sin(arm.a) * arm.len * fs) * k, y: g.y + (-68 + Math.cos(arm.a) * arm.len) * k, tx: hx, ty: hy, reach } : null;
  m.who.own && drawPerson(ctx, g.x, g.y, m.who.tall, LOOKS.guard, f, 0);
  // Squatch startled: his own wide-eyed face (his drawing's "wide" eyes), his head drawn again over itself
  if (E.drawSquatch) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(m.sq.x, m.sq.y + SQ_HEAD.y * s, SQ_HEAD.r * s * 1.05, 0, Math.PI * 2);
    ctx.clip();
    E.drawSquatch(ctx, m.sq.x, m.sq.y, s, { f: m.sq.f || 1, eyes: "wide" });
    m.wide = true;
    // the face pieces he wears go back over the redrawn bare face (Brian 2026-12-04: every picture draws what he wears)
    const w = partyWornNow(E);
    w && (w.eyes || w.mouth) && drawOutfit(ctx, m.sq.x, m.sq.y, s, { eyes: w.eyes, mouth: w.mouth }, m.sq.f || 1, { picture: true });
    ctx.restore();
  }
}

/** Tests: the moment up now ({ t, catcher x and y, Squatch's x and y }), or null. */
export function catchMomentNow() {
  return moment ? { t: moment.t, x: moment.who.obj.x, y: moment.who.obj.y, sx: moment.sq.x, sy: moment.sq.y, own: !!moment.who.own, hand: moment.hand || null, wide: !!moment.wide, side: moment.side, toX: moment.to.x, tall: moment.who.tall } : null;
}
