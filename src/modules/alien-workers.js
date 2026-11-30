/**
 * The three alien workers in grey work jumpsuits from the Employee of the Month photos Brian approved (photos 07, 15
 * and 17; C11: "The current alien sprites are fine for the workers and the manager"): Dot, Bob and Lou, the janitors
 * the robots replace in the loading bay (beat 30). They stay out of the party (Brian 2026-11-28).
 *   Dot  a green alien with one big eye and two antennae (Dot's voice is the women's voice, speech-voice.js)
 *   Bob  the tall thin blue one, two antennae (the deep voice)
 *   Lou  the round orange one, two antennae (his brown furry trapper hat sits on his round head, loading-bay-art.js drawFuzzyHat)
 * Brian 2026-11-29, "Yes": Dot's and Bob's drawings are approved, with the line "Dot. Bob. Lou." Lou's drawing is approved
 * with the new hat as his pick: a brown furry trapper hat with ear flaps (the white fuzzy band read like the robot behind
 * him; loading-bay-art.js drawFuzzyHat, FUZZY_HAT).
 * The photos do not say which is which and nothing in the code did; this pairing is the builder's (pending Brian's yes).
 *
 * Drawn in the game's own way (the approved guests, docs/approved-art/guests/): flat fills, one thick dark ink outline,
 * a small white shine on the eyes. Approved by Brian 2026-11-29 ("Yes"; Lou with his trapper hat).
 *
 * Each draws standing with feet at (x, y), `px` tall to the top of the head (antennae above that), so a worker is as
 * tall as a grown-up where `px` is the room's grown-up height. The art is drawn in units where the head top is 100.
 */
const AW_INK = "#1d2129";
const AW_SUIT = "#8a8c98"; // the grey jumpsuit (sampled from photo 07)
const AW_SUIT_DARK = "#6c6e7a";
const AW_SUIT_LIGHT = "#a9abb5";

// Each worker's look: skin colour, how much taller than a grown-up (Bob is tall, Lou is short and round), body widths.
export const ALIEN_WORKERS = Object.freeze({
  dot: Object.freeze({ name: "Dot", skin: "#7ccbb5", tall: 1, head: Object.freeze({ rx: 19, ry: 19 }), body: 15, leg: 5.5, eyes: 1, stalks: 8 }),
  bob: Object.freeze({ name: "Bob", skin: "#53a5df", tall: 1.1, head: Object.freeze({ rx: 12.5, ry: 21 }), body: 12, leg: 4.8, eyes: 2, stalks: 5 }),
  lou: Object.freeze({ name: "Lou", skin: "#ec883c", tall: 0.94, head: Object.freeze({ rx: 21, ry: 20 }), body: 17, leg: 6, eyes: 2, stalks: 9 }),
});
export const ALIEN_WORKER_IDS = Object.freeze(["dot", "bob", "lou"]);

/** How many game pixels above the feet the top of worker `who`'s head is, drawn `px` tall. */
export function alienWorkerHeadTop(who, px) {
  return px * ((ALIEN_WORKERS[who] || ALIEN_WORKERS.dot).tall || 1);
}

/** How far, in the worker's own units, the seated pose moves the hips down onto the seat (standing hips were at -30). */
export const AW_SIT_HIP = 30;

/**
 * How many game pixels above the feet (or, when sitting, above the seat) worker `who`'s eyes are, drawn `px` tall.
 * Used for card-night cones so a worker on a stool looks from his seated eyes, not a standing height.
 */
export function alienWorkerEyeAbove(who, px, sit = false) {
  const W = ALIEN_WORKERS[who] || ALIEN_WORKERS.dot,
    k = (px * (W.tall || 1)) / 100,
    hy = -100 + W.head.ry,
    eye = (W.eyes === 1 ? hy - 2 : hy - 3) + (sit ? AW_SIT_HIP : 0);
  return -eye * k;
}

function awPath(ctx, fill, lw = 3.4) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = AW_INK;
  ctx.stroke();
}
function awLimb(ctx, x0, y0, x1, y1, width, fill) {
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = width + 6;
  ctx.strokeStyle = AW_INK;
  ctx.stroke();
  ctx.lineWidth = width;
  ctx.strokeStyle = fill;
  ctx.stroke();
}
function awDisc(ctx, x, y, r, fill, lw = 3) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  awPath(ctx, fill, lw);
}

/**
 * Draws worker `who` ("dot", "bob" or "lou") with feet at (x, y), `px` tall to the top of the head (times the worker's
 * own `tall`). Options: `f` (-1 faces left; the art is symmetrical apart from the eye's look), `walk` (a phase: the legs
 * step and the body bobs), `arms` ("down", or "up" cheering as in photo 07, or "eat": the arm on the side he faces
 * brings a snack to his mouth, `chomp` 0 down to 1 at the mouth; the midnight snacker, snacker.js, Brian 2026-11-29),
 * `squint` (0 to 1, the stare's narrowed eyes, party-stare.js), `tip` (radians, leaning in),
 * `sit` (a seated pose, built from the same legs, body, arms and head: the thighs bend forward and the shins go
 * down; `(x, y)` is the seat, where the hips sit). Workers and the guard may sit (Brian 2026-11-29, card night on
 * a stool). Never used for Squatch or Mops.
 */
export function drawAlienWorker(ctx, who, x, y, px, o = {}) {
  const W = ALIEN_WORKERS[who] || ALIEN_WORKERS.dot,
    k = (px * W.tall) / 100,
    f = o.f < 0 ? -1 : 1,
    step = o.walk ? Math.sin(o.walk) : 0,
    bob = o.walk ? -Math.abs(Math.cos(o.walk)) * 1.5 : 0,
    B = W.body,
    H = W.head,
    hy = -100 + H.ry; // the head's middle
  ctx.save();
  ctx.translate(x, y);
  // the shadow on the floor
  ctx.beginPath();
  ctx.ellipse(0, 1, B * 1.3 * k, 3.5 * k, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(30,36,48,.16)";
  ctx.fill();
  ctx.scale(k * f, k);
  ctx.rotate(o.tip || 0);
  ctx.lineJoin = "round";
  // legs (grey trouser legs) and feet (skin coloured, as in the photos)
  if (o.sit) {
    // hips at the seat (y = 0): long almost-horizontal thighs (a clear lap), shins straight down,
    // the same feet dangling off the floor / on a stool rung. Body then sits on the seat.
    for (const s of [-1, 1]) {
      const hx = s * (B * 0.45),
        kx = 32 + s * 3,
        ky = 5,
        fx = 34 + s * 4,
        fy = 28;
      awLimb(ctx, hx, -2, kx, ky, W.leg * 2, AW_SUIT);
      awLimb(ctx, kx, ky, fx, fy - 3, W.leg * 2, AW_SUIT);
      ctx.beginPath();
      ctx.ellipse(fx + 2.5, fy - 2, W.leg * 1.35, 4, 0, 0, Math.PI * 2);
      awPath(ctx, W.skin, 3);
    }
    // standing hips were at -30: move the body and head down so the hips sit on the seat
    ctx.translate(0, AW_SIT_HIP);
  } else {
    for (const s of [-1, 1]) {
      const lx = s * (B * 0.5),
        lift = s * step * 3;
      awLimb(ctx, lx, -30 + bob, lx + s * 0.5, -6 - Math.max(0, lift), W.leg * 2, AW_SUIT);
      ctx.beginPath();
      ctx.ellipse(lx + s * 2.5, -3.5 - Math.max(0, lift), W.leg * 1.35, 4, 0, 0, Math.PI * 2);
      awPath(ctx, W.skin, 3);
    }
    ctx.translate(0, bob);
  }
  // arms: down at the sides, or up cheering (eating: the arm on his facing side is drawn last, in front of his face)
  const up = o.arms === "up",
    eat = o.arms === "eat";
  for (const s of eat ? [-1] : [-1, 1]) {
    const sx = s * (B - 2),
      hx = s * (up ? B + 10 : B + 5),
      hyy = up ? -96 : -34;
    // `pat` (a time): one hand pats the top of his head (Lou, patting his hat, loading-bay.js)
    const patting = o.pat && s === 1;
    awLimb(ctx, sx, -58, patting ? B + 2 : hx, patting ? -84 : hyy, 9.5, AW_SUIT);
    awDisc(ctx, patting ? B + 2 : hx, patting ? -86 : hyy + (up ? -2 : 2), 4.6, W.skin);
  }
  // the jumpsuit's body: collar, zip, chest pocket and belt
  ctx.beginPath();
  ctx.roundRect(-B, -62, B * 2, 36, [7, 7, 4, 4]);
  awPath(ctx, AW_SUIT);
  ctx.fillStyle = AW_SUIT_DARK;
  ctx.fillRect(-B + 1.7, -34, B * 2 - 3.4, 4);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = AW_INK;
  ctx.beginPath();
  ctx.moveTo(0, -57);
  ctx.lineTo(0, -28);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(B * 0.25, -54, B * 0.5, 7, 1.5);
  ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -61);
    ctx.lineTo(s * B * 0.62, -63);
    ctx.lineTo(s * B * 0.3, -54);
    ctx.closePath();
    awPath(ctx, AW_SUIT_LIGHT, 2.2);
  }
  // the neck and the antennae (behind the head). A trapper hat skips these stalks so they can be
  // redrawn through the dome (card night, Brian t275u).
  ctx.beginPath();
  ctx.roundRect(-4, hy + H.ry - 4, 8, 8, 2);
  awPath(ctx, W.skin, 2.6);
  if (o.hat !== "trapper") {
    for (const s of [-1, 1]) {
      const bx = s * W.stalks,
        by = -100 + 3,
        tx = s * (W.stalks + 6),
        ty = -100 - 14;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + s * 1, ty + 4, tx, ty);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = AW_INK;
      ctx.stroke();
      awDisc(ctx, tx, ty, 3.6, W.skin, 2.6);
    }
  }
  // the head
  ctx.beginPath();
  ctx.ellipse(0, hy, H.rx, H.ry, 0, 0, Math.PI * 2);
  awPath(ctx, W.skin);
  // eyes (with the stare's squint: skin comes down over the top, with a slanting dark lid)
  const sq = Math.max(0, Math.min(1, o.squint || 0)),
    eyes = W.eyes === 1 ? [[0, hy - 2, 8.5, true]] : [[-H.rx * 0.38, hy - 3, 2.6, false], [H.rx * 0.38, hy - 3, 2.6, false]];
  for (const [ex, ey, r, big] of eyes) {
    if (big) {
      awDisc(ctx, ex, ey, r, "#ffffff", 2.6);
      awDisc(ctx, ex + 1.2, ey + 0.5, r * 0.5, AW_INK, 0.1);
    } else {
      ctx.beginPath();
      ctx.ellipse(ex, ey, r, r * 1.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = AW_INK;
      ctx.fill();
    }
    awDisc(ctx, ex + (big ? 3 : 0.8), ey - (big ? 2.5 : 1.3), big ? 1.8 : 0.9, "#ffffff", 0.1);
    if (sq > 0) {
      const rr = big ? r + 1.5 : r * 1.5 + 0.8,
        lid = ey - rr + 1.2 * rr * sq,
        slant = big ? 0 : 0.3 * rr * (ex < 0 ? 1 : -1);
      ctx.fillStyle = W.skin;
      ctx.fillRect(ex - rr - 0.5, ey - rr - 1, 2 * rr + 1, lid - (ey - rr - 1));
      ctx.beginPath();
      ctx.moveTo(ex - rr, lid - slant);
      ctx.lineTo(ex + rr, lid + slant);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = AW_INK;
      ctx.stroke();
    }
  }
  // the smile
  ctx.beginPath();
  const my = W.eyes === 1 ? hy + 11 : hy + 8,
    mw = W.eyes === 1 ? 6 : H.rx * 0.38;
  ctx.moveTo(-mw, my - 1.5);
  ctx.quadraticCurveTo(0, my + 3.5, mw, my - 1.5);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = AW_INK;
  ctx.lineCap = "round";
  ctx.stroke();
  eat && awEatArm(ctx, W, B, my, Math.max(0, Math.min(1, o.chomp || 0)));
  ctx.restore();
}

// The snack in the eating hand: the counter's red snack bag with its yellow chip (party hall's counter), small.
const AW_SNACK_RED = "rgb(229,83,61)";
const AW_SNACK_YELLOW = "rgb(244,196,48)";
/** The eating arm: the same arm and hand as the arm at his side, swung from down (0) up to his mouth (1), holding a snack. */
function awEatArm(ctx, W, B, my, c) {
  const sx = B - 2,
    downX = B + 5,
    downY = -34,
    upX = 4,
    upY = my + 13, // the bag's top just under his eyes, over his mouth
    hx = downX + (upX - downX) * c,
    hyy = downY + (upY - downY) * c;
  awLimb(ctx, sx, -58, hx, hyy, 9.5, AW_SUIT);
  // the bag, held upright in the hand, its top at his mouth when the hand is up
  ctx.beginPath();
  ctx.roundRect(hx - 7, hyy - 18, 14, 16, 2.5);
  awPath(ctx, AW_SNACK_RED, 2);
  ctx.beginPath();
  ctx.moveTo(hx - 4, hyy - 12.5);
  ctx.lineTo(hx + 4, hyy - 12.5);
  ctx.lineTo(hx, hyy - 6);
  ctx.closePath();
  ctx.fillStyle = AW_SNACK_YELLOW;
  ctx.fill();
  awDisc(ctx, hx, hyy, 4.6, W.skin);
}
