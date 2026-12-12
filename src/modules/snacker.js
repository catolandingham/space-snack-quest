/**
 * Card night at the snack bar (the midnight snacker, fix 50, plus Brian 2026-11-29, round 2). On the night walk
 * through the main hall (evening step backhall), three players are at the hall's own snack counter: a party guest
 * (the party's octopus, guests.js "octopus-guest", drawn by party-octopus-art.js drawOctopusPosed; Brian 2026-12-12: "Guest looks like
 * guard. Could it be one of the actual party guests?" then "The octopus is fine if you're confident you can draw him. Let's go!") sits on the lower customer stool, still
 * eating; the bartender (party-art.js LOOKS.bartender, the one from the party) stands on the east side of the counter's
 * long vertical edge (the bar runs north-south), level with the guest and the guard and facing them, standing and
 * leaning on the counter with his hands on its east edge, no stool (Brian t261u / t264u). Only the part of him under
 * the counter (his west edge) is hidden. The party security guard (party-art.js drawPerson, LOOKS.guard, flashlight in
 * his hand: the one who talks with Mops after the party, party-after-alarm.js) sits on the upper customer stool, facing
 * the bartender. A fan of community
 * cards and chips, plus a face-down hand in front of each player, sits on the counter top (the only new props; Brian:
 * cards and chips, three players). No new table. The guard's room-side place is a named constant, easy to move
 * if Brian wants this player somewhere else.
 *
 * WHO PLAYS (Brian 2026-12-12). The three alien janitors, Dot, Bob and Lou, leave on the postal ship in the loading
 * bay on Day 2's afternoon (loading-bay.js, beats 30 to 32), so none of them can be here that evening. Brian: "They
 * all clearly leave. They physically walk off and load on the plane." His pick: "1 and 2, guard, bartender and a party
 * guest." The guard stays where he was; the bartender takes the standing place Bob had; the guest takes the stool Lou
 * had, and he still eats. Everything else (seats, poses, cones, thunk timing, the capture rule, the secret) is as it was.
 *
 * Every cone is on the whole time, aimed still at the cards. A thunk is the warning: each player looks up on his own
 * clock and his cone sweeps a longer arc into the room, out of step with the others, so getting through takes timing.
 * At the start of each cycle every cone is still on the cards for a guaranteed gap on the door-to-door walk. Nobody's
 * sweep reaches the home door. HIDE · bar (893, 470) is the earlier evening 'hide' beat, not used during card night
 * (SNACKER.step); card-night players never draw or catch on that step. Cones are drawn only when
 * Squatch is near. Seen, the one capture rule: the LOCKUP card names who saw him, by the lines the party already has
 * ("A guard", "The bartender", "A tourist" for the guest; who-guard / who-bartender / who-tourist, where-bar).
 *
 * The guest keeps his eating: while his cone is still at the cards he eats a snack from the counter (hand to mouth, chomp
 * chomp chomp). When it is his turn to look, a thunk, he stops eating. No words. He is drawn at the hall's adult-guest
 * height. Brian 2026-11-28: "people out late night for a snack ... more cones that they always have to hide from."
 * Brian 2026-11-29 (phone shot): no vending machine; they play at the bar counter
 * the hall already has. Brian 2026-11-29: "His cone isn't everywhere" (cones stay on, they are only a wedge). Brian
 * 2026-11-29: poker at the counter, with the guard who talks with Mops; "Cards and chips"; "Three
 * players". Brian 2026-11-29: "We need to spread out the players. One of them should be behind the bar. The other
 * should maybe sitting in the stools. It should be obvious that they're playing a game of poker, and the cones should
 * be moving more around so that you have to really time getting through."
 */
import { drawPerson, LOOKS, TORCH } from "./party-art.js";
import { createGuestArt } from "./guests.js";
import { drawOctopusPosed, drawOctopusArmsOut, octopusUnit } from "./party-octopus-art.js";
import { EYE_ABOVE_FEET, BUSY_LEN } from "./party-watch.js";
import { tableAdultPx } from "./room-scale.js";

const HALL_ADULT = tableAdultPx("hall");

/** The party guest at the table is the party's octopus (guests.js "octopus-guest", his approved picture). */
export const CARD_GUEST_ID = "octopus-guest";
/**
 * Seated, his head is the size of a person's and his eyes sit where a seated person's do (0.5 of a grown-up's height
 * above the seat): his picture is 0.69 of the teal guest's height from feet to eyes, so he is drawn at this share.
 */
export const OCTOPUS_SEATED = 0.725;
let octArt = null;
/** His picture, loaded once (the hall and the cutaway both draw from it). */
export function octopusArt() {
  return (octArt = octArt || createGuestArt());
}

/** How far above the seat (or the feet) a person's eyes are, drawn `h` tall (party-art.js drawPerson: his eyes are 84 up, 34 less when he sits). */
function personEyeAbove(h, sit) {
  return ((84 - (sit ? 34 : 0)) * h) / 100;
}

/** The numbers (one table): the guest at the front of the counter, his eating, and (compat) his first warning time. */
export const SNACKER = Object.freeze({
  id: "snacker",
  step: "backhall",
  who: "tourist", // a party guest (the game's speaker name for one: "Tourist"), drawn at the hall's adult-guest height
  // his seat: the lower customer-side stool (room-model.js stool-low back), facing the bartender across the counter
  x: 786,
  y: 500,
  sit: true,
  quiet: 1.2, // seconds from the cycle start until the guest's warning (the all-still gap); also CARD_CLOCK.gap
  warn: 0.45, // after the thunk: the looker stops (the guest stops eating), his cone swings from still to a0
  sweep: 2.0, // the looker's cone sweeps from a0 to a1
  still: -0.24, // the guest, while not looking: at the cards on the counter (from the lower stool, up-right across the bar)
  back: 0.7, // seconds after the sweep for the cone to swing back from a1 to still (long enough that the ease never pops)
  a0: -0.09, // the guest: the warning turns a little further right, toward the mid walk
  a1: 0.90, // the guest: further right-down across the mid door-to-door walk; the home door stays outside
  coneLen: 130, // a short wedge to the cards, so the usual 210-length cone does not cover the door-to-door gap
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
  start: Object.freeze({ snacker: 1.2, "snacker-bartender": 1.9, "snacker-guard": 2.6 }),
  cycle: 5.75,
});

const CLOCK = CARD_CLOCK;

/**
 * Where the three stand or sit, the community cards on the counter top, and each face-down hand. `stoolLow` and
 * `stoolTop` are the two customer-side stools (the hall picture's own stools). The guest sits on the lower one, shifted further south along the bar so the two don't stack, the guard on the upper one,
 * both facing the bartender. `behind` is the bartender's post on the east side of the long vertical edge, level with the cards, standing
 * and leaning slightly west toward it, with a very small gap so none of him is under the counter. HIDE · bar is not used on this step.
 */
export const CARD_NIGHT = Object.freeze({
  step: SNACKER.step,
  stoolLow: Object.freeze({ x: 786, y: 500 }),
  stoolTop: Object.freeze({ x: 786, y: 384 }),
  guard: Object.freeze({ x: 786, y: 384 }),
  behind: Object.freeze({ x: 886, y: 452 }),
  stand: Object.freeze({ x: SNACKER.x, y: SNACKER.y }),
  cards: Object.freeze({ x: 834, y: 452 }),
  hands: Object.freeze({
    guest: Object.freeze({ x: 822, y: 492 }),
    bartender: Object.freeze({ x: 858, y: 448 }),
    guard: Object.freeze({ x: 822, y: 400 }),
  }),
  hide: Object.freeze({ x: 893, y: 470 }),
  // the hall picture's bar, cut out and painted over the bartender (edge is floor; picture-cutout.js keeps only the bar's pixels)
  barBox: Object.freeze({ x0: 814, y0: 354, x1: 860, y1: 548 }),
  // a slight tip / lean toward the counter (west) while they play; less while they look up
  tip: 0.10,
  tipLook: 0.05,
  // sort the props with the counter top, not with feet on the floor
  propsY: 520,
});

const CARDS = CARD_NIGHT.cards;

function stillAt(x, y, eye) {
  return Math.atan2(CARDS.y - (y - eye), CARDS.x - x);
}

function eyeAboveFor(q) {
  if (q.kind === "guard") return EYE_ABOVE_FEET;
  return personEyeAbove(HALL_ADULT, !!q.sit);
}

export const CARD_PLAYERS = Object.freeze([
  Object.freeze({
    id: SNACKER.id,
    who: SNACKER.who,
    kind: "guest",
    role: "stool-low",
    x: CARD_NIGHT.stoolLow.x,
    y: CARD_NIGHT.stoolLow.y,
    sit: true,
    still: SNACKER.still,
    a0: SNACKER.a0,
    a1: SNACKER.a1,
    eye: personEyeAbove(HALL_ADULT, true),
    coneLen: SNACKER.coneLen,
  }),
  // the bartender stands on the east side of the long vertical edge, facing the guest and the guard; no stool, he leans on the counter
  Object.freeze({
    id: "snacker-bartender",
    who: "bartender",
    kind: "bartender",
    role: "behind",
    x: CARD_NIGHT.behind.x,
    y: CARD_NIGHT.behind.y,
    sit: false,
    still: 2.24, // at the cards, biased a little left toward the mid walk
    a0: 2.39, // the warning turns further left, toward the mid walk
    a1: 2.94, // down-left across the mid door-to-door walk; the home door stays outside
    eye: personEyeAbove(HALL_ADULT, false),
    // a short wedge to the cards: from this post the usual 210-length cone would overshoot the board
    // and cover the door-to-door line during the guaranteed gap
    coneLen: 140,
  }),
  // the party guard: sits on the upper customer stool, facing the bartender; flashlight in hand
  Object.freeze({
    id: "snacker-guard",
    who: "guard",
    kind: "guard",
    role: "stool-top",
    x: CARD_NIGHT.stoolTop.x,
    y: CARD_NIGHT.stoolTop.y,
    sit: true,
    still: 1.26, // at the cards, a little down toward the mid walk; tight enough that the gap stays clear now that the guest sits further south
    a0: 1.41, // the warning turns further down, toward the mid walk
    a1: 2.56, // down-left across the mid door-to-door walk; the home door stays outside
    eye: 37, // seated eyes, not a standing height
    // his cone is the short busy beam from the flashlight in his hand (guardBeam below), half the shared length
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

/** The lockup card's who-id for this witness (party-lines.js): "who-guard", "who-bartender" or "who-tourist" (the guest). */
export function cardPlayerWho(id) {
  const q = cardPlayer(id);
  return q && q.kind === "guard" ? "who-guard" : q && q.kind === "bartender" ? "who-bartender" : "who-tourist";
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

/** Who is mid-warning or mid-sweep now (the first such player, or the guest when all are still). */
export function snackerLooker(p) {
  const t = (p && p.t) || 0;
  const active = CARD_PLAYERS.filter((q) => snackerPhase(p, q.id) !== "quiet");
  return (active[0] || CARD_PLAYERS[0]).id;
}

/** Every player currently warning or sweeping (may be more than one: the clocks are out of step). */
export function snackerLookers(p) {
  return CARD_PLAYERS.filter((q) => snackerPhase(p, q.id) !== "quiet").map((q) => q.id);
}

/** "quiet", "warn" (the thunk has played, this player has not begun to sweep), or "sweep". Defaults to the guest. */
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
 * Which way player `id`'s cone points (defaults to the guest). Still at the cards while they play; on their turn the cone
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

/** The guest's cone (coneFrom's shape), in every phase. `nearOnly`: drawn only when Squatch is near. */
export function snackerCone(p, coneFrom, size) {
  return snackerCones(p, coneFrom, size).find((c) => c.id === SNACKER.id);
}

/**
 * The seated guard's flashlight beam (Brian 2026-11-30: "the guard keeps a short flashlight beam while he plays cards").
 * He is a busy watcher (party-watch.js coneFrom's `busy`: half the shared length, the same angle and width), and the beam
 * starts at the light in his hand (the TORCH of his drawing, seated and leaning as drawCardPlayer draws him), not at his eyes.
 * The angles in CARD_PLAYERS all point down into the room, so the beam lies on the floor and never goes up the wall.
 */
export function guardBeam(p, coneFrom, size) {
  const q = cardPlayer("snacker-guard"),
    f = snackerFacing(p, q.id),
    lean = snackerPhase(p, q.id) !== "quiet" ? CARD_NIGHT.tipLook : CARD_NIGHT.tip,
    k = (HALL_ADULT * 1.02) / 100,
    // the seat is his hip: the torch sits (TORCH.x, TORCH.y + 34) from it, tipped by his lean
    rx = TORCH.x * Math.cos(lean) - (TORCH.y + 34) * Math.sin(lean),
    ry = TORCH.x * Math.sin(lean) + (TORCH.y + 34) * Math.cos(lean),
    c = coneFrom(q.id, q.x, q.y, snackerAngle(p, q.id), size, null, true);
  return { ...c, ox: q.x + f * rx * k, oy: q.y + ry * k, beam: true, onScreen: true, nearOnly: true, busy: true, len: size.len * BUSY_LEN };
}

/** All three cones, always on, each near-only. A sitting player's eyes are his seated eyes, not a standing height. The guard's is his short beam. */
export function snackerCones(p, coneFrom, size) {
  return CARD_PLAYERS.map((q) => {
    if (q.kind === "guard") return guardBeam(p, coneFrom, size);
    const s = q.coneLen ? { ...size, len: q.coneLen } : size;
    const c = coneFrom(q.id, q.x, q.y, snackerAngle(p, q.id), s);
    const eye = cardPlayerEyeAbove(q);
    if (Math.abs((c.oy ?? q.y - EYE_ABOVE_FEET) - (q.y - eye)) > 0.5) c.oy = q.y - eye;
    if (q.coneLen && c.len !== q.coneLen) c.len = q.coneLen;
    return { ...c, nearOnly: true };
  });
}

/** Which way player `id` faces (defaults to the guest): toward his cone. */
export function snackerFacing(p, id = SNACKER.id) {
  const q = cardPlayer(id);
  // the tucked guard faces the cards (up and a little right); the cone itself is biased left of them so the hide stays clear
  if (q && q.who === "guard") return CARD_NIGHT.cards.x >= q.x ? 1 : -1;
  return Math.cos(snackerAngle(p, id)) < 0 ? -1 : 1;
}

/** How fast the guest eats while his cone is still (Brian 2026-11-29, "voraciously snacking"): one bite every `bite` seconds. */
export const SNACKER_EATING = Object.freeze({ bite: 0.8, up: 0.14, down: 0.14, chomps: 3 });

/**
 * While the guest's cone is still at the cards he eats: how far his snack hand is up, 0 (down) to 1 (at his mouth), or null
 * when he is in warn or sweep (the thunk has played on his turn: arms down, he looks). Each bite: the hand comes up
 * fast, three quick chomps at his mouth, and down again. He keeps eating while the bartender or the guard looks, if he is still.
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

/**
 * The octopus's eating arm (his fifth, on the right), `c` 0 (hanging) to 1 (the little snack bag at his mouth), for him
 * seated with his seat at (x, y), `h` the room's grown-up height: the tip, the bend, and the bag's size, in game pixels.
 */
export function octopusEatArm(x, y, h, c) {
  const u = octopusUnit(h * OCTOPUS_SEATED),
    rest = { x: x + 70 * u, y: y - 20 * u },
    mouth = { x: x + 14 * u, y: y - 325 * u };
  return { x1: rest.x + (mouth.x - rest.x) * c, y1: rest.y + (mouth.y - rest.y) * c, bend: 90 * u * Math.sin(c * Math.PI * 0.5), over: true, u };
}

/** Draws the guest, the octopus, at `at` ({ x, y }, his seat), `h` the room's grown-up height. While his cone is still and
 * he is not running to an alarm (`f` not given) he sits and eats a snack with one arm; else he stands with his arms out. */
export function drawSnacker(ctx, at, h, p, f, t = 0) {
  const art = octopusArt();
  if (f) return drawOctopusArmsOut(ctx, art, { id: CARD_GUEST_ID, x: at.x, y: at.y, arms: { k: 0.8, toward: f } }, h, t);
  const c = snackerChomp(p) || 0,
    eat = snackerChomp(p) != null ? octopusEatArm(at.x, at.y, h, c) : null,
    adult = h * OCTOPUS_SEATED,
    ok = drawOctopusPosed(ctx, art, CARD_GUEST_ID, at.x, at.y, adult, t, eat ? { 4: eat } : {});
  if (ok && eat) {
    // the snack: a little red bag in his hand, its top at his mouth, the cream chip on its front (no yellow)
    const u = eat.u;
    ctx.save();
    ctx.lineWidth = Math.max(1.2, 9 * u);
    ctx.strokeStyle = "#1d2129";
    ctx.beginPath();
    ctx.roundRect(eat.x1 - 28 * u, eat.y1 - 70 * u, 56 * u, 70 * u, 9 * u);
    ctx.fillStyle = "#e5533d";
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(eat.x1 - 16 * u, eat.y1 - 52 * u, 32 * u, 22 * u);
    ctx.restore();
  }
  return ok;
}

/**
 * Draws one card player. `at` is his feet (or, for a sitter, the seat). `f` if given is a forced facing (he is the alarm's
 * witness and running). The bartender stands east of the long vertical edge, leaning on the counter, facing the guest and the guard on the stools. The guest is drawSnacker.
 */
export function drawCardPlayer(ctx, q, at, h, p, f, t = 0) {
  const face = f || snackerFacing(p, q.id),
    looking = snackerPhase(p, q.id) !== "quiet";
  if (q.kind === "guard") {
    drawPerson(ctx, at.x, at.y, h * 1.02, { ...LOOKS.guard, lean: f ? 0 : looking ? CARD_NIGHT.tipLook : CARD_NIGHT.tip, sit: !!q.sit }, face, t);
    return true;
  }
  if (q.id === SNACKER.id) return drawSnacker(ctx, at, h, p, f, t);
  // the bartender stands just east of the long edge, a very small gap, slight lean toward the bar (the way he faces), no stool
  drawPerson(ctx, at.x, at.y, h, { ...LOOKS.bartender, lean: f ? 0 : looking ? CARD_NIGHT.tipLook : CARD_NIGHT.tip }, face, t);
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
    { ...CARD_NIGHT.hands.guest, rot: 0.18 },
    { ...CARD_NIGHT.hands.bartender, rot: -0.08 },
    { ...CARD_NIGHT.hands.guard, rot: 0.55 },
  ];
  for (const h of hands) {
    drawBack(ctx, h.x - 5, h.y, h.rot - 0.12);
    drawBack(ctx, h.x + 5, h.y + 1, h.rot + 0.1);
  }
  ctx.restore();
}

/**
 * Paints the hall's vertical counter in front of the bartender's west edge only, the part that would sit under the bar
 * (Brian t261u / t264u). His body to the east of the long edge stays visible; he is not drawn on the north end.
 * `img` is the hall picture already drawn under the people.
 */

/** The hall picture's lower customer stool (room-model HALL_BASELINES "stool-low"), in game pixels. */
const STOOL_LOW_ART = Object.freeze({ x0: 764, y0: 416, x1: 808, y1: 472, back: 438 });
let stoolLowStamp = null;

/**
 * During card night only: copies the lower stool, then covers its original place with the floor to its west,
 * so it can be stamped further south (the two hall stools sit one above the other in the picture).
 */
export function cardNightHideOldLowStool(ctx) {
  if (!ctx || typeof document === "undefined") return false;
  const a = STOOL_LOW_ART,
    w = a.x1 - a.x0,
    h = a.y1 - a.y0,
    src = ctx.canvas;
  if (!src) return false;
  const copy = (sx, sy) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d").drawImage(src, sx, sy, w, h, 0, 0, w, h);
    return c;
  };
  stoolLowStamp = copy(a.x0, a.y0);
  // floor just west of the stool, already night-tinted on this canvas
  ctx.drawImage(copy(a.x0 - w, a.y0), a.x0, a.y0);
  return true;
}

/** Paints the lower customer stool at the guest's seat, further south along the bar. */
export function cardNightPaintLowStool(ctx) {
  if (!ctx || !stoolLowStamp) return false;
  const a = STOOL_LOW_ART,
    dy = CARD_NIGHT.stoolLow.y - a.back;
  ctx.drawImage(stoolLowStamp, a.x0, a.y0 + dy);
  return true;
}

export function drawCardNightBar(ctx, img) {
  if (!ctx || !img || !img.naturalWidth) return false;
  const box = CARD_NIGHT.barBox,
    kx = img.naturalWidth / 960,
    ky = img.naturalHeight / 640;
  // blit only the counter strip (no getImageData: some pages cannot read the picture)
  ctx.drawImage(img, box.x0 * kx, box.y0 * ky, (box.x1 - box.x0) * kx, (box.y1 - box.y0) * ky, box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
  return true;
}

/**
 * True when the guest, the guard, or the cards sit in the aisle behind the bar. The bartender stands on the east side of the
 * long vertical edge during card night; HIDE · bar is the earlier evening "hide" beat, so his post may occupy that lane.
 */
export function cardNightBlocksAisle() {
  const inAisle = (x, y) => x > AISLE.x0 && x < AISLE.x1 && y > AISLE.y0 && y < AISLE.y1;
  if (CARD_PLAYERS.some((q) => q.role !== "behind" && inAisle(q.x, q.y))) return true;
  if (inAisle(CARDS.x, CARDS.y)) return true;
  return false;
}

/**
 * True when the door-to-door walk (hallway door 905,320 to the home door 477,600) is outside every card-night cone
 * at time `t` (a point-at-feet test, plus `pad` extra samples). Used by tests to prove the guaranteed gap.
 */
export function cardNightPathClear(p, size = { half: 0.42, len: 210 }, pad = 8) {
  const cones = snackerCones(p, (id, x, y, a, s, d, busy) => ({ id, x, y, ox: x, oy: y - cardPlayerEyeAbove(cardPlayer(id)), a, half: s.half, len: busy ? s.len * BUSY_LEN : s.len }), size);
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
    (p.x > 772 && p.x < 800 && p.y > 500 && p.y < 520) ||
    CARD_PLAYERS.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 52);
  for (let k = 0; k <= pad; k++) {
    const pt = { x: 905 + ((477 - 905) * k) / pad, y: 320 + ((600 - 320) * k) / pad };
    if (!blocked(pt) && sees(pt)) return false;
  }
  return true;
}
