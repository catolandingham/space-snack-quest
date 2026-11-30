/**
 * Card night at the snack bar (the midnight snacker, fix 50, plus Brian 2026-11-29, round 2). On the night walk
 * through the main hall (evening step backhall), three players are at the hall's own snack counter: Lou (the round
 * orange janitor, alien-workers.js) sits on the lower customer stool, still eating; Bob (the tall thin blue janitor)
 * stands just east of the counter's far edge, facing Lou and the guard, his torso, shoulders, arms and uniform
 * drawn at the same grown-up scale, the counter overlapping only his waist and legs (Brian t255u); and the party security guard (party-art.js drawPerson,
 * LOOKS.guard, flashlight in his hand: the one who talks with Mops after the party, party-after-alarm.js) sits
 * on the upper customer stool, facing Bob, so his cone never
 * catches Squatch at the hide spot (EV_BAR.hidden 893, 470), including Squatch's outline (Brian t253u). A fan of community
 * cards and chips, plus a face-down hand in front of each player, sits on the counter top (the only new props; Brian:
 * cards and chips, three players). No new table. The guard's room-side place is a named constant, easy to move
 * if Brian wants this player somewhere else. Brian 2026-11-29 agreed to move him off the hide (t223u).
 *
 * Every cone is on the whole time, aimed still at the cards. A thunk is the warning: each player looks up on his own
 * clock and his cone sweeps a longer arc into the room, out of step with the others, so getting through takes timing.
 * At the start of each cycle every cone is still on the cards for a guaranteed gap on the door-to-door walk. Nobody's
 * sweep reaches the home door. The aisle behind the bar, and the hide spot, stay clear of every cone (including
 * Squatch's outline). Cones are drawn only when
 * Squatch is near. Seen, the one capture rule: a worker's catch card or a guard's (who-worker / who-guard, where-bar).
 *
 * Lou keeps his eating: while his cone is still at the cards he eats a snack from the counter (hand to mouth, chomp
 * chomp chomp). When it is his turn to look, a thunk, he stops eating. No words. He is drawn at the hall's adult-guest
 * height. Brian 2026-11-28: "people out late night for a snack ... more cones that they always have to hide from."
 * Brian 2026-11-29 picked H for Lou. Brian 2026-11-29 (phone shot): no vending machine; they play at the bar counter
 * the hall already has. Brian 2026-11-29: "His cone isn't everywhere" (cones stay on, they are only a wedge). Brian
 * 2026-11-29: poker at the counter, with the janitors and the guard who talks with Mops; "Cards and chips"; "Three
 * players". Brian 2026-11-29: "We need to spread out the players. One of them should be behind the bar. The other
 * should maybe sitting in the stools. It should be obvious that they're playing a game of poker, and the cones should
 * be moving more around so that you have to really time getting through."
 */
import { drawAlienWorker, alienWorkerEyeAbove } from "./alien-workers.js";
import { drawPerson, LOOKS } from "./party-art.js";
import { EYE_ABOVE_FEET } from "./party-watch.js";
import { tableAdultPx } from "./room-scale.js";

const HALL_ADULT = tableAdultPx("hall");

/** The numbers (one table): Lou at the front of the counter, his eating, and (compat) his first warning time. */
export const SNACKER = Object.freeze({
  id: "snacker",
  step: "backhall",
  who: "lou", // the alien janitor (alien-workers.js), drawn at the hall's adult-guest height
  // his seat: the lower customer-side stool (room-model.js stool-low back), facing Bob across the counter
  x: 786,
  y: 438,
  sit: true,
  quiet: 1.2, // seconds from the cycle start until Lou's warning (the all-still gap); also CARD_CLOCK.gap
  warn: 0.45, // after the thunk: the looker stops (Lou stops eating), his cone swings from still to a0
  sweep: 2.0, // the looker's cone sweeps from a0 to a1
  still: 1.16, // Lou, while not looking: at the cards on the counter; hide and the sneak path stay outside this wedge
  back: 0.7, // seconds after the sweep for the cone to swing back from a1 to still (long enough that the ease never pops)
  a0: 1.31, // Lou: further down, into the room
  a1: 2.65, // Lou: down-left across the mid door-to-door walk; the hide and the home door stay outside
  coneLen: 130, // a short wedge to the cards, so the hide behind the bar stays out of range
});

/**
 * The shared clock (seconds). `gap` at the start of each cycle is the guaranteed window when every cone is still on
 * the cards and the door-to-door walk is clear. Then each player warns, sweeps and comes back on his own `start`,
 * out of step, so two may look at once. `cycle` is one full loop (the last player's back ends as the next gap starts).
 */
export const CARD_CLOCK = Object.freeze({
  gap: 1.2,
  warn: SNACKER.warn,
  sweep: SNACKER.sweep,
  back: SNACKER.back,
  start: Object.freeze({ snacker: 1.2, "snacker-bob": 1.9, "snacker-guard": 2.6 }),
  cycle: 5.75,
});

const CLOCK = CARD_CLOCK;

/**
 * Where the three stand or sit, the community cards on the counter top, and each face-down hand. `stoolLow` and
 * `stoolTop` are the two customer-side stools (room-model.js). Lou sits on the lower one, the guard on the upper one,
 * both facing Bob. `behind` is Bob's post just east of the counter's far edge, facing them; he stands at the same
 * grown-up scale, his torso over and just east of the edge, and the hall bar is painted back only from his waist down
 * so the counter hides his legs. The aisle hide (893, 470) stays clear.
 */
export const CARD_NIGHT = Object.freeze({
  step: SNACKER.step,
  stoolLow: Object.freeze({ x: 786, y: 438 }),
  stoolTop: Object.freeze({ x: 786, y: 384 }),
  guard: Object.freeze({ x: 786, y: 384 }),
  behind: Object.freeze({ x: 862, y: 398 }),
  stand: Object.freeze({ x: SNACKER.x, y: SNACKER.y }),
  cards: Object.freeze({ x: 834, y: 452 }),
  hands: Object.freeze({
    lou: Object.freeze({ x: 822, y: 448 }),
    bob: Object.freeze({ x: 838, y: 430 }),
    guard: Object.freeze({ x: 822, y: 400 }),
  }),
  hide: Object.freeze({ x: 893, y: 470 }),
  // the hall picture's bar, cut out and painted over Bob (edge is floor; picture-cutout.js keeps only the bar's pixels)
  barBox: Object.freeze({ x0: 814, y0: 354, x1: 860, y1: 548 }),
  // the hall bar is painted back from this line down (Bob's standing hips), so it covers only his waist and legs
  bobWaistY: 374,

  // a slight tip / lean toward the cards while they play; less while they look up
  tip: 0.1,
  tipLook: 0.04,
  // sort the props with the counter top, not with feet on the floor
  propsY: 520,
});

const CARDS = CARD_NIGHT.cards;

function stillAt(x, y, eye) {
  return Math.atan2(CARDS.y - (y - eye), CARDS.x - x);
}

function eyeAboveFor(q) {
  if (q.kind === "guard") return EYE_ABOVE_FEET;
  return alienWorkerEyeAbove(q.who, HALL_ADULT, !!q.sit);
}

export const CARD_PLAYERS = Object.freeze([
  Object.freeze({
    id: SNACKER.id,
    who: "lou",
    kind: "worker",
    role: "stool-low",
    x: CARD_NIGHT.stoolLow.x,
    y: CARD_NIGHT.stoolLow.y,
    sit: true,
    still: SNACKER.still,
    a0: SNACKER.a0,
    a1: SNACKER.a1,
    eye: alienWorkerEyeAbove("lou", HALL_ADULT, true),
    coneLen: SNACKER.coneLen,
  }),
  // Bob stands just east of the counter's far edge, facing Lou and the guard; the counter covers only his waist and legs
  Object.freeze({
    id: "snacker-bob",
    who: "bob",
    kind: "worker",
    role: "behind",
    x: CARD_NIGHT.behind.x,
    y: CARD_NIGHT.behind.y,
    sit: false,
    still: 2.20, // at the cards, biased a little left so Squatch's outline at the hide stays outside the whole look
    a0: 2.35, // the warning turns further left, toward the mid walk
    a1: 2.90, // down-left across the mid door-to-door walk; the hide and the home door stay outside
    eye: alienWorkerEyeAbove("bob", HALL_ADULT, false),
    // a short wedge to the cards: from this post the usual 210-length cone would overshoot the board
    // and cover the hide or the door-to-door line during the guaranteed gap
    coneLen: 140,
  }),
  // the party guard: sits on the upper customer stool, facing Bob; flashlight in hand
  Object.freeze({
    id: "snacker-guard",
    who: "guard",
    kind: "guard",
    role: "stool-top",
    x: CARD_NIGHT.stoolTop.x,
    y: CARD_NIGHT.stoolTop.y,
    sit: true,
    still: 1.36, // at the cards, biased a little down so Squatch's outline at the hide stays outside the whole look
    a0: 1.51, // the warning turns further down, toward the mid walk
    a1: 2.56, // down-left across the mid door-to-door walk; the hide and the home door stay outside
    eye: 37, // seated eyes, not a standing height
    // a short wedge to the cards: from this stool the usual 210-length cone would overshoot the board
    // and cover the hide
    coneLen: 125,
  }),
]);

const AISLE = Object.freeze({ x0: 862, x1: 924, y0: 352, y1: 548 });

/** How many game pixels above this player's feet (or seat) his eyes are. */
export function cardPlayerEyeAbove(q) {
  return (q && q.eye) || eyeAboveFor(q);
}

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

/** Seconds into the current cycle. */
function cycleU(t) {
  const c = CLOCK.cycle,
    x = ((t % c) + c) % c;
  return x;
}

/** Who is mid-warning or mid-sweep now (the first such player, or Lou when all are still). */
export function snackerLooker(p) {
  const t = (p && p.t) || 0;
  const active = CARD_PLAYERS.filter((q) => snackerPhase(p, q.id) !== "quiet");
  return (active[0] || CARD_PLAYERS[0]).id;
}

/** Every player currently warning or sweeping (may be more than one: the clocks are out of step). */
export function snackerLookers(p) {
  return CARD_PLAYERS.filter((q) => snackerPhase(p, q.id) !== "quiet").map((q) => q.id);
}

/** "quiet", "warn" (the thunk has played, this player has not begun to sweep), or "sweep". Defaults to Lou. */
export function snackerPhase(p, id = SNACKER.id) {
  if (!p) return "quiet";
  const u = cycleU(p.t || 0),
    start = CLOCK.start[id];
  if (start == null) return "quiet";
  if (u < start || u >= start + CLOCK.warn + CLOCK.sweep) return "quiet";
  if (u < start + CLOCK.warn) return "warn";
  return "sweep";
}

/** A smooth 0-to-1 ease (no pop at either end). */
function snackerEase(k) {
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
}

function lerpAng(a, b, k) {
  return a + (b - a) * snackerEase(k);
}

/**
 * Which way player `id`'s cone points (defaults to Lou). Still at the cards while they play; on their turn the cone
 * swings from still to a0 over the warning, then from a0 to a1 in the sweep, then back to the cards over `back`.
 */
export function snackerAngle(p, id = SNACKER.id) {
  const q = cardPlayer(id) || CARD_PLAYERS[0],
    t = (p && p.t) || 0,
    u = cycleU(t),
    start = CLOCK.start[id];
  if (start == null) return q.still;
  const warnEnd = start + CLOCK.warn,
    sweepEnd = warnEnd + CLOCK.sweep,
    backEnd = sweepEnd + CLOCK.back;
  if (u < start) return q.still;
  if (u < warnEnd) return lerpAng(q.still, q.a0, (u - start) / CLOCK.warn);
  if (u < sweepEnd) return q.a0 + (q.a1 - q.a0) * Math.max(0, Math.min(1, (u - warnEnd) / CLOCK.sweep));
  if (u < backEnd) return lerpAng(q.a1, q.still, (u - sweepEnd) / CLOCK.back);
  return q.still;
}

/** One step. `onThunk` plays once each time any player's warning starts. The players do not move. */
export function snackerTick(p, dt, onThunk) {
  if (!p) return;
  const prev = p.t;
  p.t += dt;
  const c = CLOCK.cycle;
  for (const q of CARD_PLAYERS) {
    const start = CLOCK.start[q.id];
    const n0 = Math.floor(prev / c),
      n1 = Math.floor(p.t / c);
    for (let n = n0; n <= n1; n++) {
      const at = n * c + start;
      if (at > prev && at <= p.t) {
        const key = n * 10 + CARD_PLAYERS.indexOf(q);
        if (p.thunk !== key) ((p.thunk = key), onThunk && onThunk());
      }
    }
  }
}

/** Lou's cone (coneFrom's shape), in every phase. `nearOnly`: drawn only when Squatch is near. */
export function snackerCone(p, coneFrom, size) {
  return snackerCones(p, coneFrom, size).find((c) => c.id === SNACKER.id);
}

/** All three cones, always on, each near-only. A sitting player's eyes are his seated eyes, not a standing height. */
export function snackerCones(p, coneFrom, size) {
  return CARD_PLAYERS.map((q) => {
    const s = q.coneLen ? { ...size, len: q.coneLen } : size;
    const c = coneFrom(q.id, q.x, q.y, snackerAngle(p, q.id), s);
    const eye = cardPlayerEyeAbove(q);
    if (Math.abs((c.oy ?? q.y - EYE_ABOVE_FEET) - (q.y - eye)) > 0.5) c.oy = q.y - eye;
    if (q.coneLen && c.len !== q.coneLen) c.len = q.coneLen;
    return { ...c, nearOnly: true };
  });
}

/** Which way player `id` faces (defaults to Lou): toward his cone. */
export function snackerFacing(p, id = SNACKER.id) {
  const q = cardPlayer(id);
  // the tucked guard faces the cards (up and a little right); the cone itself is biased left of them so the hide stays clear
  if (q && q.who === "guard") return CARD_NIGHT.cards.x >= q.x ? 1 : -1;
  return Math.cos(snackerAngle(p, id)) < 0 ? -1 : 1;
}

/** How fast Lou eats while his cone is still (Brian 2026-11-29, "voraciously snacking"): one bite every `bite` seconds. */
export const SNACKER_EATING = Object.freeze({ bite: 0.8, up: 0.14, down: 0.14, chomps: 3 });

/**
 * While Lou's cone is still at the cards he eats: how far his snack hand is up, 0 (down) to 1 (at his mouth), or null
 * when he is in warn or sweep (the thunk has played on his turn: arms down, he looks). Each bite: the hand comes up
 * fast, three quick chomps at his mouth, and down again. He keeps eating while Bob or the guard looks, if he is still.
 */
export function snackerChomp(p) {
  if (snackerPhase(p, SNACKER.id) !== "quiet") return null;
  const E = SNACKER_EATING,
    v = ((p && p.t) || 0) % E.bite,
    held = E.bite - E.up - E.down;
  if (v < E.up) return v / E.up;
  if (v < E.up + held) return 0.86 + 0.14 * Math.abs(Math.cos(((v - E.up) / held) * Math.PI * E.chomps));
  return Math.max(0, 1 - (v - E.up - held) / E.down);
}

/** Draws Lou (the game's own worker drawing) at `at` ({ x, y }, his feet), `h` the room's grown-up height. While his
 * cone is still and he is not running to an alarm (`f` not given) he eats his snack; else his arms are down. */
export function drawSnacker(ctx, at, h, p, f) {
  const c = f ? null : snackerChomp(p);
  const sit = { sit: !f };
  drawAlienWorker(ctx, SNACKER.who, at.x, at.y, h, c == null ? { f: f || snackerFacing(p), ...sit } : { f: snackerFacing(p), arms: "eat", chomp: c, ...sit });
  return true;
}

/**
 * Draws one card player. `at` is his feet (or, for a sitter, the seat). `f` if given is a forced facing (he is the alarm's
 * witness and running). Bob stands just east of the counter's far edge, facing Lou and the guard on the stools. Lou is drawSnacker.
 */
export function drawCardPlayer(ctx, q, at, h, p, f, t = 0) {
  const face = f || snackerFacing(p, q.id),
    looking = snackerPhase(p, q.id) !== "quiet";
  if (q.kind === "guard") {
    drawPerson(ctx, at.x, at.y, h * 1.02, { ...LOOKS.guard, lean: f ? 0 : looking ? CARD_NIGHT.tipLook : CARD_NIGHT.tip, sit: !!q.sit }, face, t);
    return true;
  }
  if (q.id === SNACKER.id) return drawSnacker(ctx, at, h, p, f);
  const tip = f ? 0 : looking ? CARD_NIGHT.tipLook : CARD_NIGHT.tip;
  // Bob is drawn in full at the adult scale; the bar is painted back over only his waist and legs (drawCardNightBar)
  drawAlienWorker(ctx, q.who, at.x, at.y, h, { f: face, tip, sit: !!q.sit });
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

function drawBack(ctx, x, y, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  rr(ctx, -6, -8.5, 12, 17, 1.6, "#3a5ea8", 1.3);
  rr(ctx, -4, -6.5, 8, 13, 1, "#2a4a88", 0);
  ctx.restore();
}

/**
 * The only new props: community cards and chips clearly on the existing counter top, plus a face-down hand in front
 * of each player (no words, no numerals). Drawn in the game's own way (flat fill, one dark outline).
 */
export function drawCardNightProps(ctx) {
  const { x, y } = CARDS;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // chips: three short stacks (cream, blue, red), on the counter just left of the community cards
  const stacks = [
    { x: x - 18, y: y + 8, fill: "#fffdf8", n: 3 },
    { x: x - 11, y: y + 10, fill: "#3478f6", n: 4 },
    { x: x - 25, y: y + 11, fill: "#e5533d", n: 3 },
  ];
  for (const s of stacks) {
    for (let i = 0; i < s.n; i++) oval(ctx, s.x, s.y - i * 1.6, 4.2, 2.3, s.fill, 1.2);
  }
  // community cards: a small fan, face up with a pip and no letters, clearly on the wood
  const fan = [
    { dx: -7, dy: -2, rot: -0.22, pip: "#e5533d" },
    { dx: 0, dy: -4, rot: -0.02, pip: "#1d2129" },
    { dx: 7, dy: -2, rot: 0.2, pip: "#e5533d" },
  ];
  for (const c of fan) {
    ctx.save();
    ctx.translate(x + 4 + c.dx, y - 2 + c.dy);
    ctx.rotate(c.rot);
    rr(ctx, -6, -8.5, 12, 17, 1.6, "#fffdf8", 1.3);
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
  // face-down hole cards in front of each player, on the counter
  const hands = [
    { ...CARD_NIGHT.hands.lou, rot: 0.18 },
    { ...CARD_NIGHT.hands.bob, rot: -0.08 },
    { ...CARD_NIGHT.hands.guard, rot: 0.55 },
  ];
  for (const h of hands) {
    drawBack(ctx, h.x - 5, h.y, h.rot - 0.12);
    drawBack(ctx, h.x + 5, h.y + 1, h.rot + 0.1);
  }
  ctx.restore();
}

/**
 * Paints the hall's snack counter back over Bob's waist and legs only, so his torso, shoulders, arms and uniform stay
 * visible just east of (and over) the far edge (Brian t255u). `img` is the hall picture already drawn under the people.
 */
export function drawCardNightBar(ctx, img) {
  if (!ctx || !img || !img.naturalWidth) return false;
  const box = CARD_NIGHT.barBox,
    y0 = Math.max(box.y0, CARD_NIGHT.bobWaistY),
    kx = img.naturalWidth / 960,
    ky = img.naturalHeight / 640;
  if (y0 >= box.y1) return false;
  // blit only the lower bar (no getImageData: some pages cannot read the picture)
  ctx.drawImage(img, box.x0 * kx, y0 * ky, (box.x1 - box.x0) * kx, (box.y1 - y0) * ky, box.x0, y0, box.x1 - box.x0, box.y1 - y0);
  return true;
}

/**
 * True when a player's solid or the cards block the hide spot, or occupy the hide lane in the aisle
 * (from Squatch's outline at the hide north-edge down to the south wall). Bob stands just east of the
 * bar and north of that lane, in the service gap, so that post is allowed.
 */
export function cardNightBlocksAisle() {
  const hidden = CARD_NIGHT.hide,
    feet = (x, y) => ({ x0: x - 25, x1: x + 25, y0: y - 14, y1: y + 8 }),
    hit = (b, p) => p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1;
  if (CARD_PLAYERS.some((q) => hit(feet(q.x, q.y), hidden))) return true;
  // Squatch's outline at the hide (EV_BAR / lunch-sneak-place); the sneak/hide lane is south of this
  const hideY0 = 406.9;
  const inHideLane = (x, y) => x > AISLE.x0 && x < AISLE.x1 && y + 8 > hideY0 && y < AISLE.y1;
  if (CARD_PLAYERS.some((q) => inHideLane(q.x, q.y))) return true;
  if (inHideLane(CARDS.x, CARDS.y)) return true;
  return false;
}

/**
 * True when the door-to-door walk (hallway door 905,320 to the home door 477,600) is outside every card-night cone
 * at time `t` (a point-at-feet test, plus `pad` extra samples). Used by tests to prove the guaranteed gap.
 */
export function cardNightPathClear(p, size = { half: 0.42, len: 210 }, pad = 8) {
  const cones = snackerCones(p, (id, x, y, a, s) => ({ id, x, y, ox: x, oy: y - cardPlayerEyeAbove(cardPlayer(id)), a, half: s.half, len: s.len }), size);
  const sees = (sq) =>
    cones.some((c) => {
      const dx = sq.x - c.ox,
        dy = sq.y - c.oy,
        d = Math.hypot(dx, dy),
        ang = Math.atan2(dy, dx),
        da = Math.atan2(Math.sin(ang - c.a), Math.cos(ang - c.a));
      return d <= c.len && Math.abs(da) <= c.half;
    });
  // the straight door-to-door line clips through the counter and the stools, and passes through the
  // sitters; those samples are not a walk (the real way goes round them).
  const blocked = (p) =>
    (p.x > 806 && p.x < 862 && p.y > 350 && p.y < 606) ||
    (p.x > 806 && p.x < 960 && p.y > 548 && p.y < 606) ||
    (p.x > 772 && p.x < 800 && p.y > 380 && p.y < 400) ||
    (p.x > 772 && p.x < 800 && p.y > 438 && p.y < 458) ||
    CARD_PLAYERS.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 52);
  for (let k = 0; k <= pad; k++) {
    const pt = { x: 905 + ((477 - 905) * k) / pad, y: 320 + ((600 - 320) * k) / pad };
    if (!blocked(pt) && sees(pt)) return false;
  }
  return true;
}
