/**
 * Card night at the snack bar (the midnight snacker, fix 50, plus Brian 2026-11-29). On the night walk through the
 * main hall (evening step backhall), three players stand around the hall's own snack counter: Lou (the round orange
 * janitor, alien-workers.js), Bob (the tall thin blue janitor), and the party security guard (party-art.js drawPerson,
 * LOOKS.guard, flashlight in his hand: the one who talks with Mops after the party, party-after-alarm.js). A small
 * pile of cards and chips sits on the counter (the only new props; Brian: cards and chips, three players). No new
 * table, no seated poses (workers tip, the guard leans), no new words.
 *
 * Every cone is on the whole time, aimed still at the cards. A thunk is the warning: one player at a time looks up
 * and his cone sweeps a short arc into the room, then swings back to the cards; the others stay on the cards. They
 * take turns (Lou, then Bob, then the guard). Nobody's sweep reaches the home door. The straight door-to-door walk
 * stays outside every cone in every phase; the floor just off that line (between it, the counter's front end and the
 * bottom wall) does not. Cones are drawn only when Squatch is near. Seen, the one capture rule: a worker's catch
 * card or a guard's (who-worker / who-guard, where-bar). The aisle behind the bar stays clear, so HIDE · bar still
 * works once an alarm is on.
 *
 * Lou keeps his eating: while his cone is still at the cards he eats a snack from the counter (hand to mouth, chomp
 * chomp chomp). When it is his turn to look, a thunk, he stops eating, and over the warning his cone swings down to
 * the start of his sweep; then it sweeps; then it swings back as he starts eating again. No words. He is drawn at the
 * hall's adult-guest height. Brian 2026-11-28: "people out late night for a snack ... more cones that they always have
 * to hide from." Brian 2026-11-29 picked H for Lou ("it's H, go with H"). Lou was replaced that afternoon, so he is
 * the replaced janitor at cards. Brian 2026-11-29 (phone shot): no vending machine; they stand at the bar counter the
 * hall already has. Brian 2026-11-29: "His cone isn't everywhere" (cones stay on, they are only a wedge). Brian
 * 2026-11-29: poker at the counter, with the janitors and the guard who talks with Mops; "Cards and chips"; "Three
 * players".
 */
import { drawAlienWorker } from "./alien-workers.js";
import { drawPerson, LOOKS } from "./party-art.js";
import { EYE_ABOVE_FEET } from "./party-watch.js";

/** The numbers (one table): the clock, the cards, and each player's feet, still look and sweep. */
export const SNACKER = Object.freeze({
  id: "snacker",
  step: "backhall",
  who: "lou", // the alien janitor (alien-workers.js), drawn at the hall's adult-guest height
  // his feet: at the bar counter's left side (party-hall.js HALL_COUNTER, from x 806), by its front end (548) and the
  // cards on it, below its lower stool (room-model.js stool-low, drawn down to 472, so it still shows over his head)
  x: 780,
  y: 550,
  quiet: 2.8, // seconds the looker's cone is still at the cards (after the previous looker's `back` swing)
  warn: 0.7, // after the thunk: the looker stops (Lou stops eating), his cone swings from still down to a0
  sweep: 1.6, // the looker's cone sweeps from a0 to a1
  still: 0.3, // Lou, while not looking: to his right and a little down, at the cards (radians)
  back: 0.5, // seconds at the start of the next cycle for the last looker's cone to swing back from a1 to still
  a0: 1.8, // Lou: down along the counter's front end, toward the bottom wall
  a1: 2.4, // Lou: down and to his left, along the bottom wall (the straight walk stays outside this, about 36 px clear)
});

const CYCLE = SNACKER.quiet + SNACKER.warn + SNACKER.sweep;

// The cards sit on the counter, on Lou's still look (0.3 rad from his eyes), so his eating cone aims at them.
const CARDS = Object.freeze({
  x: 830,
  y: SNACKER.y - EYE_ABOVE_FEET + Math.tan(SNACKER.still) * (830 - SNACKER.x),
});

function stillAt(x, y) {
  return Math.atan2(CARDS.y - (y - EYE_ABOVE_FEET), CARDS.x - x);
}

export const CARD_PLAYERS = Object.freeze([
  Object.freeze({ id: SNACKER.id, who: "lou", kind: "worker", x: SNACKER.x, y: SNACKER.y, still: SNACKER.still, a0: SNACKER.a0, a1: SNACKER.a1 }),
  // Bob: a little left of Lou, still aimed at the cards; a short downward sweep, short of the door-to-door walk
  Object.freeze({ id: "snacker-bob", who: "bob", kind: "worker", x: 730, y: 545, still: stillAt(730, 545), a0: 1.15, a1: 1.7 }),
  // the party guard: below the low stool, flashlight in hand, still at the cards; a short downward sweep
  Object.freeze({ id: "snacker-guard", who: "guard", kind: "guard", x: 750, y: 500, still: stillAt(750, 500), a0: 1.2, a1: 1.8 }),
]);

export const CARD_NIGHT = Object.freeze({
  step: SNACKER.step,
  cards: CARDS,
  // a slight tip / lean toward the cards while they play; less while they look up
  tip: 0.1,
  tipLook: 0.04,
});

const AISLE = Object.freeze({ x0: 862, x1: 924, y0: 352, y1: 548 });

/** The player record for `id`, or null. */
export function cardPlayer(id) {
  return CARD_PLAYERS.find((q) => q.id === id) || null;
}

/** True when `id` is one of the three card players. */
export function isCardPlayer(id) {
  return !!cardPlayer(id);
}

/** The lockup card's who-id for this witness: "who-worker" or "who-guard". */
export function cardPlayerWho(id) {
  const q = cardPlayer(id);
  return q && q.kind === "guard" ? "who-guard" : "who-worker";
}

/** A fresh table (kept on the evening's own state, so ↺ and the chapter reset clear it). */
export function newSnacker() {
  return { t: 0, thunk: -1 };
}

/** Who looks up this cycle (Lou, then Bob, then the guard, repeating). */
export function snackerLooker(p) {
  const n = Math.floor(((p && p.t) || 0) / CYCLE);
  return CARD_PLAYERS[((n % CARD_PLAYERS.length) + CARD_PLAYERS.length) % CARD_PLAYERS.length].id;
}

/** "quiet", "warn" (the thunk has played, this player has not begun to sweep), or "sweep". Defaults to Lou. */
export function snackerPhase(p, id = SNACKER.id) {
  if (!p) return "quiet";
  if (snackerLooker(p) !== id) return "quiet";
  const u = p.t % CYCLE;
  if (u < SNACKER.quiet) return "quiet";
  if (u < SNACKER.quiet + SNACKER.warn) return "warn";
  return "sweep";
}

/** A smooth 0-to-1 ease (no pop at either end). */
function snackerEase(k) {
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
}

/**
 * Which way player `id`'s cone points (defaults to Lou). Still at the cards while they play; the looker's cone swings
 * from still down to a0 over the warning, then from a0 to a1 in the sweep; at the start of the next cycle it swings
 * back to the cards over `back`. The swings go through "down" (pi / 2), never across the straight walk above them.
 */
export function snackerAngle(p, id = SNACKER.id) {
  const q = cardPlayer(id) || CARD_PLAYERS[0],
    S = SNACKER,
    t = (p && p.t) || 0,
    n = Math.floor(t / CYCLE),
    u = t - n * CYCLE,
    looker = CARD_PLAYERS[((n % CARD_PLAYERS.length) + CARD_PLAYERS.length) % CARD_PLAYERS.length].id,
    prev = n > 0 ? CARD_PLAYERS[(((n - 1) % CARD_PLAYERS.length) + CARD_PLAYERS.length) % CARD_PLAYERS.length].id : null;
  if (id === looker) {
    if (u < S.quiet) return q.still;
    if (u < S.quiet + S.warn) return q.still + (q.a0 - q.still) * snackerEase((u - S.quiet) / S.warn);
    return q.a0 + (q.a1 - q.a0) * Math.max(0, Math.min(1, (u - S.quiet - S.warn) / S.sweep));
  }
  if (id === prev && u < S.back) return q.a1 + (q.still - q.a1) * snackerEase(u / S.back);
  return q.still;
}

/** One step. `onThunk` plays once each time the warning starts. The players do not move. */
export function snackerTick(p, dt, onThunk) {
  if (!p) return;
  p.t += dt;
  const n = Math.floor(p.t / CYCLE),
    u = p.t - n * CYCLE;
  if (u >= SNACKER.quiet && p.thunk !== n) ((p.thunk = n), onThunk && onThunk());
}

/** Lou's cone (coneFrom's shape), in every phase. `nearOnly`: drawn only when Squatch is near. */
export function snackerCone(p, coneFrom, size) {
  return { ...coneFrom(SNACKER.id, SNACKER.x, SNACKER.y, snackerAngle(p), size), nearOnly: true };
}

/** All three cones, always on, each near-only. */
export function snackerCones(p, coneFrom, size) {
  return CARD_PLAYERS.map((q) => ({ ...coneFrom(q.id, q.x, q.y, snackerAngle(p, q.id), size), nearOnly: true }));
}

/** Which way player `id` faces (defaults to Lou): toward his cone. */
export function snackerFacing(p, id = SNACKER.id) {
  return Math.cos(snackerAngle(p, id)) < 0 ? -1 : 1;
}

/** How fast Lou eats while his cone is still (Brian 2026-11-29, "voraciously snacking"): one bite every `bite` seconds. */
export const SNACKER_EATING = Object.freeze({ bite: 0.8, up: 0.14, down: 0.14, chomps: 3 });

/**
 * While Lou's cone is still at the cards he eats: how far his snack hand is up, 0 (down) to 1 (at his mouth), or null
 * when he is the looker in warn or sweep (the thunk has played on his turn: arms down, he looks). Each bite: the hand
 * comes up fast, three quick chomps at his mouth, and down again. He keeps eating while Bob or the guard looks.
 */
export function snackerChomp(p) {
  if (snackerPhase(p, SNACKER.id) !== "quiet") return null;
  const E = SNACKER_EATING,
    v = (((p && p.t) || 0) % E.bite),
    held = E.bite - E.up - E.down;
  if (v < E.up) return v / E.up;
  if (v < E.up + held) return 0.86 + 0.14 * Math.abs(Math.cos(((v - E.up) / held) * Math.PI * E.chomps));
  return Math.max(0, 1 - (v - E.up - held) / E.down);
}

/** Draws Lou (the game's own worker drawing) at `at` ({ x, y }, his feet), `h` the room's grown-up height. While his
 * cone is still and he is not running to an alarm (`f` not given) he eats his snack; else his arms are down. */
export function drawSnacker(ctx, at, h, p, f) {
  const c = f ? null : snackerChomp(p);
  drawAlienWorker(ctx, SNACKER.who, at.x, at.y, h, c == null ? { f: f || snackerFacing(p) } : { f: snackerFacing(p), arms: "eat", chomp: c });
  return true;
}

/**
 * Draws one card player. `at` is his feet; `f` if given is a forced facing (he is the alarm's witness and running).
 * Bob tips toward the cards; the guard leans, flashlight in hand. Lou is drawSnacker.
 */
export function drawCardPlayer(ctx, q, at, h, p, f, t = 0) {
  const face = f || snackerFacing(p, q.id),
    looking = snackerPhase(p, q.id) !== "quiet";
  if (q.kind === "guard") {
    drawPerson(ctx, at.x, at.y, h * 1.02, { ...LOOKS.guard, lean: f ? 0 : looking ? CARD_NIGHT.tipLook : CARD_NIGHT.tip }, face, t);
    return true;
  }
  if (q.id === SNACKER.id) return drawSnacker(ctx, at, h, p, f);
  const tip = f ? 0 : looking ? CARD_NIGHT.tipLook : CARD_NIGHT.tip;
  drawAlienWorker(ctx, q.who, at.x, at.y, h, { f: face, tip });
  return true;
}

const INK = "#1d2129";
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

/**
 * The only new props: a small fan of playing cards and a few chips on the existing counter (no words, no numerals).
 * Drawn in the game's own way (flat fill, one dark outline).
 */
export function drawCardNightProps(ctx) {
  const { x, y } = CARDS;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // chips: three short stacks (cream, blue, red), on the counter just left of the cards
  const stacks = [
    { x: x - 16, y: y + 7, fill: "#fffdf8", n: 3 },
    { x: x - 10, y: y + 9, fill: "#3478f6", n: 4 },
    { x: x - 22, y: y + 10, fill: "#e5533d", n: 3 },
  ];
  for (const s of stacks) {
    for (let i = 0; i < s.n; i++) oval(ctx, s.x, s.y - i * 1.6, 4.2, 2.3, s.fill, 1.2);
  }
  // cards: three small white rectangles, fanned, a simple pip and no letters
  const fan = [
    { dx: -5, dy: -2, rot: -0.28, pip: "#e5533d" },
    { dx: 1, dy: -3, rot: -0.04, pip: "#1d2129" },
    { dx: 7, dy: -1, rot: 0.22, pip: "#e5533d" },
  ];
  for (const c of fan) {
    ctx.save();
    ctx.translate(x + 4 + c.dx, y - 2 + c.dy);
    ctx.rotate(c.rot);
    rr(ctx, -6, -8.5, 12, 17, 1.6, "#fffdf8", 1.3);
    // a small diamond pip (a shape, not a word)
    ctx.beginPath();
    ctx.moveTo(0, -3.4);
    ctx.lineTo(2.2, 0);
    ctx.lineTo(0, 3.4);
    ctx.lineTo(-2.2, 0);
    ctx.closePath();
    ctx.fillStyle = c.pip;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** True when a player's feet (or the cards) sit in the service aisle, which must stay clear. */
export function cardNightBlocksAisle() {
  const feet = (x, y) => ({ x0: x - 25, x1: x + 25, y0: y - 14, y1: y + 8 });
  const hit = (b) => b.x0 < AISLE.x1 && b.x1 > AISLE.x0 && b.y0 < AISLE.y1 && b.y1 > AISLE.y0;
  return CARD_PLAYERS.some((q) => hit(feet(q.x, q.y))) || (CARDS.x >= AISLE.x0 && CARDS.x <= AISLE.x1 && CARDS.y >= AISLE.y0 && CARDS.y <= AISLE.y1);
}
