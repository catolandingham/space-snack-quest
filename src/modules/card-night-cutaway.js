/**
 * Card night's short wordless cutaway (Brian 2026-11-29): the three players at the snack counter, clearly playing
 * poker. It plays by itself (cutaway.js AUTO, Brian 30a), ends on a still last frame, and a tap does not skip it.
 * Triggered the first time Squatch walks into the hall on the way home (evening backway → backhall).
 *
 * Easter egg (no yellow, no finger margin, CLAUDE.md): a tap on a player's face-down hand shows a close-up of that
 * Texas Hold'em hand. Bob's hand is a royal flush (two hole cards plus the board). Then Bob's thought and Lou's line
 * (egg-lines.js, Brian-approved 2026-11-29, exact words). The other two hands are ordinary and have no commentary.
 */
import { drawAlienWorker } from "./alien-workers.js";
import { drawPerson, LOOKS } from "./party-art.js";
import { EGG_LINES } from "./egg-lines.js";
import { CARD_NIGHT } from "./snacker.js";

export const POKER_ID = "poker";
export const POKER_AUTO = 3.6;
const STILL_FROM = 2.9; // the last stretch is still, a clear last frame

const WOOD = "#d7c4a3",
  WOOD_FRONT = "#b08968",
  WOOD_DARK = "#8a6a4a",
  INK = "#1d2129",
  WALL = "#f4f1ea",
  FLOOR = "#ebe6da",
  BACK = "#3a5ea8",
  BACK_IN = "#2a4a88";

// The close-up picture: where the thinker (Bob) and the speaker (Lou) sit, for bubble tails.
const CLOSE = Object.freeze({
  bob: Object.freeze({ x: 250, y: 560 }),
  lou: Object.freeze({ x: 780, y: 280 }),
  board: Object.freeze({ x: 480, y: 250 }),
  hole: Object.freeze({ x: 400, y: 470 }),
});

// Face-down hands in the table picture (game positions, no finger margin).
const HANDS = Object.freeze({
  lou: Object.freeze({ x0: 300, x1: 390, y0: 470, y1: 535, who: "lou" }),
  bob: Object.freeze({ x0: 250, x1: 345, y0: 300, y1: 370, who: "bob" }),
  guard: Object.freeze({ x0: 620, x1: 715, y0: 175, y1: 245, who: "guard" }),
});

const HOLE = Object.freeze({
  bob: Object.freeze(["AH", "KH"]),
  lou: Object.freeze(["7D", "2C"]),
  guard: Object.freeze(["9S", "8S"]),
});
const BOARD = Object.freeze(["QH", "JH", "TH", "4C", "9D"]); // TH = 10 of hearts

let shown = null; // { who } once a hand close-up is open, or null
let last = null;

function rr(ctx, x, y, w, h, r, fill, line) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  if (fill) ((ctx.fillStyle = fill), ctx.fill());
  if (line) ((ctx.lineWidth = line), (ctx.strokeStyle = INK), ctx.stroke());
}
function oval(ctx, x, y, rx, ry, fill, line) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
  if (fill) ((ctx.fillStyle = fill), ctx.fill());
  if (line) ((ctx.lineWidth = line), (ctx.strokeStyle = INK), ctx.stroke());
}

function pipColor(s) {
  return s === "H" || s === "D" ? "#e5533d" : INK;
}
function drawPip(ctx, suit, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  if (suit === "H") {
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-8, -2, -5, -9, 0, -5);
    ctx.bezierCurveTo(5, -9, 8, -2, 0, 4);
  } else if (suit === "D") {
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-5, 0);
    ctx.closePath();
  } else if (suit === "S") {
    ctx.moveTo(0, -7);
    ctx.bezierCurveTo(8, -1, 4, 4, 0, 2);
    ctx.bezierCurveTo(-4, 4, -8, -1, 0, -7);
    ctx.moveTo(0, 2);
    ctx.lineTo(3, 7);
    ctx.lineTo(-3, 7);
    ctx.closePath();
  } else {
    ctx.arc(-2.2, -2, 3.2, 0, Math.PI * 2);
    ctx.arc(2.2, -2, 3.2, 0, Math.PI * 2);
    ctx.arc(0, 2.4, 3.2, 0, Math.PI * 2);
    ctx.moveTo(0, 2);
    ctx.lineTo(3, 7);
    ctx.lineTo(-3, 7);
    ctx.closePath();
  }
  ctx.fillStyle = pipColor(suit);
  ctx.fill();
  ctx.restore();
}

function parseCard(id) {
  const suit = id[id.length - 1],
    rank = id.slice(0, -1) === "T" ? "10" : id.slice(0, -1);
  return { rank, suit };
}

/** One face-up playing card, centred at (x, y), `k` its scale. Ranks are large so a royal flush reads clearly. */
function drawFace(ctx, id, x, y, rot, k = 1) {
  const { rank, suit } = parseCard(id),
    w = 64 * k,
    h = 90 * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  rr(ctx, -w / 2, -h / 2, w, h, 6 * k, "#fffdf8", 2.2 * k);
  ctx.fillStyle = pipColor(suit);
  ctx.font = `700 ${22 * k}px ui-rounded, system-ui, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(rank, -w / 2 + 6 * k, -h / 2 + 5 * k);
  drawPip(ctx, suit, -w / 2 + 14 * k, -h / 2 + 38 * k, 1.15 * k);
  drawPip(ctx, suit, 0, 10 * k, 1.8 * k);
  ctx.restore();
}

function drawBack(ctx, x, y, rot, k = 1) {
  const w = 36 * k,
    h = 50 * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  rr(ctx, -w / 2, -h / 2, w, h, 4 * k, BACK, 2 * k);
  rr(ctx, -w / 2 + 4 * k, -h / 2 + 5 * k, w - 8 * k, h - 10 * k, 2 * k, BACK_IN, 0);
  ctx.restore();
}

function drawChips(ctx, x, y, k = 1) {
  const stacks = [
    { dx: -14, dy: 6, fill: "#fffdf8", n: 3 },
    { dx: -4, dy: 8, fill: "#3478f6", n: 4 },
    { dx: -22, dy: 9, fill: "#e5533d", n: 3 },
  ];
  for (const s of stacks) {
    for (let i = 0; i < s.n; i++) oval(ctx, x + s.dx * k, y + s.dy * k - i * 2.2 * k, 6 * k, 3.2 * k, s.fill, 1.3 * k);
  }
}

/**
 * The table picture at `t` seconds (already clamped to a still last frame by cutaway.js). Motion is a slight tip and
 * Lou eating, then still. Returns what it drew (tests, lastCutaway).
 */
export function drawPokerTable(ctx, t) {
  if (shown) return drawHandCloseUp(ctx, shown.who, t);
  const motion = t < STILL_FROM,
    u = motion ? t : STILL_FROM,
    tip = motion ? Math.sin(u * 1.6) * 0.04 : 0,
    chomp = motion ? 0.55 + 0.45 * Math.abs(Math.sin(u * 6)) : 0.2;
  // the hall, cropped in on the counter
  ctx.fillStyle = WALL;
  ctx.fillRect(0, 0, 960, 420);
  ctx.fillStyle = FLOOR;
  ctx.fillRect(0, 420, 960, 220);
  ctx.strokeStyle = "rgba(30,36,48,.18)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.lineTo(960, 420);
  ctx.stroke();
  // the snack counter, big, wood on top
  rr(ctx, 200, 140, 620, 360, 10, WOOD_FRONT, 5);
  rr(ctx, 210, 150, 600, 200, 8, WOOD, 4);
  ctx.fillStyle = WOOD_DARK;
  ctx.fillRect(214, 338, 592, 8);

  // community cards and chips, clearly on the wood
  drawChips(ctx, 430, 250, 1.3);
  drawFace(ctx, "QH", 500, 230, -0.12, 0.72);
  drawFace(ctx, "JH", 545, 224, -0.02, 0.72);
  drawFace(ctx, "TH", 590, 230, 0.1, 0.72);

  // the three: guard behind the bar (right), Bob on a stool (left), Lou at the front, eating
  drawPerson(ctx, 700, 210, 130, { ...LOOKS.guard, lean: 0.08 + tip, sit: false }, -1, u);
  drawAlienWorker(ctx, "bob", 280, 340, 150, { f: 1, tip: 0.1 + tip, sit: true });
  drawAlienWorker(ctx, "lou", 360, 560, 145, { f: 1, arms: "eat", chomp });

  // face-down hole cards in front of each player, on the wood
  const places = [
    { who: "bob", x: 298, y: 335, rot: -0.1 },
    { who: "guard", x: 668, y: 210, rot: 0.5 },
    { who: "lou", x: 345, y: 502, rot: 0.2 },
  ];
  for (const h of places) {
    drawBack(ctx, h.x - 12, h.y, h.rot - 0.12, 1);
    drawBack(ctx, h.x + 12, h.y + 2, h.rot + 0.1, 1);
  }

  last = { id: POKER_ID, close: false, motion, hands: Object.keys(HANDS), t };
  return { poker: last };
}

/** The royal-flush (or ordinary) close-up for player `who`. */
export function drawHandCloseUp(ctx, who, t) {
  ctx.fillStyle = WOOD_FRONT;
  ctx.fillRect(0, 0, 960, 640);
  rr(ctx, 40, 40, 880, 560, 16, WOOD, 5);
  const hole = HOLE[who] || HOLE.bob,
    royal = who === "bob";
  // the board always reads as Texas Hold'em: five community cards
  const bx = CLOSE.board.x,
    by = CLOSE.board.y;
  BOARD.forEach((id, i) => drawFace(ctx, id, bx - 200 + i * 100, by, (i - 2) * 0.03, 1.15));
  // the two hole cards, closer, this player's hand
  drawFace(ctx, hole[0], CLOSE.hole.x - 20, CLOSE.hole.y, -0.12, 1.35);
  drawFace(ctx, hole[1], CLOSE.hole.x + 70, CLOSE.hole.y + 8, 0.1, 1.35);
  // a bit of the holder and, for the royal flush, a bit of Lou for the speech
  if (who === "bob") {
    drawAlienWorker(ctx, "bob", CLOSE.bob.x, CLOSE.bob.y + 40, 180, { f: 1, sit: true, tip: 0.08 });
    drawAlienWorker(ctx, "lou", CLOSE.lou.x, CLOSE.lou.y + 80, 130, { f: -1, arms: "eat", chomp: 0.3 });
  } else if (who === "lou") {
    drawAlienWorker(ctx, "lou", 260, 600, 200, { f: 1, arms: "eat", chomp: 0.3 });
  } else {
    drawPerson(ctx, 240, 600, 200, { ...LOOKS.guard, lean: 0.06 }, 1, t || 0);
  }
  last = { id: POKER_ID, close: true, who, royal, hole: hole.slice(), board: BOARD.slice(), t: t || 0 };
  return { poker: last };
}

/** The hand under (x, y) in the table picture, or null. No finger margin. */
export function pokerHandAt(x, y) {
  if (shown) return null;
  for (const h of Object.values(HANDS)) {
    if (x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1) return h.who;
  }
  return null;
}

/** Brian's two approved lines, or null. Used when Bob's royal flush is shown. */
export function pokerEggLines() {
  return EGG_LINES.poker || null;
}

/** Open the close-up of `who`'s hand. Returns true when this is the royal-flush egg (Bob). */
export function openPokerHand(who) {
  shown = { who };
  return who === "bob";
}

export function pokerHandShown() {
  return shown && shown.who;
}

export function resetPokerCutaway() {
  shown = null;
  last = null;
}

export function lastPokerCutaway() {
  return last;
}

/** Where a speaker's bubble points in the royal-flush close-up, or null. */
export function pokerSpeakerAt(who) {
  if (!shown) return null;
  if (who === "bob") return { x: CLOSE.bob.x + 10, y: CLOSE.bob.y - 90 };
  if (who === "lou") return { x: CLOSE.lou.x - 10, y: CLOSE.lou.y - 70 };
  return null;
}

export { HANDS as POKER_HANDS, CLOSE as POKER_CLOSE, BOARD as POKER_BOARD, HOLE as POKER_HOLE, STILL_FROM as POKER_STILL_FROM };
