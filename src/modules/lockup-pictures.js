/**
 * The LOCKUP card's picture rotates (Brian 2026-11-28: "I'll trust you to make decision without me. Maybe we have a few
 * different drawings and sayings to mix things up?"; DECISIONS, round 9 group C): the holding pen "Nice try, fuzzy.",
 * the mugshot "Smile for the camera!", the lost-and-found "Lost and found. Again.", in that order, then again. Sayings
 * approved by the coordinator under Brian's delegation ("No need for me to approve if you review carefully."). The three
 * drawings are new, PENDING his yes.
 *
 * The older program draws the card (src/game/60-frame-draw.js, "jail"): the dark page, the cell, the bars, LOCKUP, the
 * cause and "Holding pen. This part starts over."; for a catch with no picture of its own it asks for this one,
 * passing its Squatch drawing (`sq(x, y, k, opts)`, the room's Squatch at k times his card size).
 */
export const LOCKUP_SAYINGS = Object.freeze([
  Object.freeze({ id: "lockup-pen", picture: "pen", text: "Nice try, fuzzy.", status: "approved", source: "the coordinator under Brian's delegation, 2026-11-28 (\"No need for me to approve if you review carefully.\")" }),
  Object.freeze({ id: "lockup-mugshot", picture: "mugshot", text: "Smile for the camera!", status: "approved", source: "the coordinator under Brian's delegation, 2026-11-28" }),
  Object.freeze({ id: "lockup-lost", picture: "lost", text: "Lost and found. Again.", status: "approved", source: "the coordinator under Brian's delegation, 2026-11-28" }),
]);
const LK_INK = "#1e2430";
// the cell the card draws (60-frame-draw.js): x 200 to 760, y 180 to 520
const CELL = Object.freeze({ x: 200, y: 180, w: 560, h: 340 });
// the holding pen: his middle in the gap between the 4th and 5th bars (462 to 518)
export const PEN = Object.freeze({ x: 490, feet: 462, k: 3.3 }); // (feet above the saying, so it never covers him)
let caught = 0;
const seen = new WeakMap();

/** Which picture a card shows: each new card the next one, in order (the same card keeps its picture every frame). */
export function lockupPictureFor(card) {
  if (!card || typeof card !== "object") return LOCKUP_SAYINGS[0];
  seen.has(card) || seen.set(card, caught++ % LOCKUP_SAYINGS.length);
  return LOCKUP_SAYINGS[seen.get(card)];
}
/** Tests: start the order again. */
export function resetLockupPictures() {
  caught = 0;
}

function lkRound(ctx, x, y, w, h, r, fill, line, lw = 3) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  fill && ((ctx.fillStyle = fill), ctx.fill());
  line && ((ctx.lineWidth = lw), (ctx.strokeStyle = line), ctx.stroke());
}

/** Draws the card's picture and its saying; returns which one (for the tests). */
export function drawLockupPicture(ctx, card, sq) {
  const P = lockupPictureFor(card);
  ctx.save();
  if (P.picture === "mugshot") {
    // the wall with its height lines, the flash, Squatch facing front holding a blank board
    lkRound(ctx, CELL.x, CELL.y, CELL.w, CELL.h, 0, "#e8ebf2");
    ctx.strokeStyle = "#9aa3b5";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) (ctx.beginPath(), ctx.moveTo(CELL.x + 20, CELL.y + 40 + i * 48), ctx.lineTo(CELL.x + CELL.w - 20, CELL.y + 40 + i * 48), ctx.stroke());
    sq(480, 505, 2.4, { f: 1 });
    lkRound(ctx, 440, 452, 80, 40, 6, "#2a3348", "#ffffff", 3);
    // the camera's flash, top right
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        r = i % 2 ? 14 : 34;
      ctx.lineTo(700 + Math.cos(a) * r, 230 + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (P.picture === "lost") {
    // a big cardboard box, odd things sticking out, his head and a paw among them
    lkRound(ctx, CELL.x, CELL.y, CELL.w, CELL.h, 0, "#3a4560");
    sq(480, 505, 2.2, { f: 1 });
    lkRound(ctx, 360, 430, 240, 80, 4, "#c9955a", LK_INK, 3);
    ctx.beginPath();
    ctx.moveTo(360, 430);
    ctx.lineTo(330, 400);
    ctx.lineTo(380, 400);
    ctx.lineTo(400, 430);
    ctx.moveTo(600, 430);
    ctx.lineTo(630, 402);
    ctx.lineTo(580, 402);
    ctx.lineTo(560, 430);
    ctx.fillStyle = "#b5824a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = LK_INK;
    ctx.stroke();
    // an umbrella handle and a striped sock
    ctx.beginPath();
    ctx.arc(392, 382, 14, Math.PI, 0);
    ctx.moveTo(406, 382);
    ctx.lineTo(406, 434);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#e5533d";
    ctx.stroke();
    lkRound(ctx, 552, 390, 22, 46, 8, "#ffffff", LK_INK, 2.5);
    ctx.fillStyle = "#3f7fd6";
    for (const y of [400, 414]) ctx.fillRect(553, y, 20, 5);
  } else {
    // the holding pen: asleep behind the bars. Brian 2026-11-29: "I don't like the picture of him behind bars because
    // he's in front of the bars and he looks so tiny": he is drawn at the other pictures' size, his face in the gap
    // between two bars, and the card's bars (60-frame-draw.js "jail": x 230 + 72 i, y 190, 16 by 310) are drawn again
    // over him, so he is behind them.
    sq(PEN.x, PEN.feet, PEN.k, { f: 1, eyes: "closed" });
    for (let i = 0; i < 7; i++) lkRound(ctx, 230 + i * 72, 190, 16, 310, 4, "#d5dbe6", LK_INK, 2);
  }
  // the saying, at the bottom of the cell
  ctx.font = "800 26px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 6;
  ctx.strokeStyle = LK_INK;
  ctx.strokeText(P.text, 480, CELL.y + CELL.h - 22);
  ctx.fillStyle = "#ffffff"; // (white, Brian 2026-11-29: "make the sayings white"; yellow means only "go here and act")
  ctx.fillText(P.text, 480, CELL.y + CELL.h - 22);
  ctx.restore();
  return P.id;
}
