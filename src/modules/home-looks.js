/**
 * Home looks (Brian, 2026-11-30, Snack Quest Chat: "if I click on [the snack's name] poster, it should explain briefly what it
 * is, yeah? And maybe a funny line if I click on anything else in room or an explanation."): in Squatch's room, a tap on
 * one of his things, or LOOK · <thing> on the big button where he stands by it, and Squatch says a line about it. All
 * optional, like OPEN · closet and FLOP · bed: no yellow anywhere, no goal chip, nothing waits on them.
 *   - The things, their tap boxes (the thing's real drawn box, no finger margin), where he stands for the button, what
 *     glows while each line is up (rule 4, named-glow.js), and which lines they have: homeLookTable(), one table.
 *   - The chart over his bed (cake-chart.js) opens close up first (the same drawing as on the wall; a tap closes it, as
 *     the home morning's LOOK · chart did since fix 63), then his two lines in the room.
 *   - Where: only while the kid walks Squatch freely at home (homeLookStretch): Day 1 home alone (home-alone.js), Day 2's
 *     home morning once he is up (home-morning.js: the gift, the closet, the box, the way to the bag, the lunch), and
 *     Day 2's evening home alone (evening.js: the box, the bite, the crate). Not in cutscenes, not while the player is
 *     Mops, not in the morning song (Mops sings; a tap there walks up to him, tests/morning-order.mjs), not in the
 *     fight or at bedtime, not on the party night, not in the escape (its home scenes have their own LOOKs,
 *     escape-lines.js).
 *   - Only what is there: the TV while it is off, the desk while the homework is not the goal.
 *   - Goals first: a look whose thing overlaps the goal's thing is not offered; its button comes after the goal's in the
 *     list (the first spot in reach wins the button); a tap on the goal's thing is the goal's. Easter eggs (egg-*.js)
 *     are asked first: this module's tap is added after them (main.js).
 *   - The FRAGILE label (Brian 2026-11-30: "fragile label should be anywhere on the bed, and poop is what requires
 *     specfiic double tap"): on Day 2 a tap anywhere on the crate bed is the label's look, the glow on the label. The
 *     crate's POOP scratch is on the bed and is the crate egg's (HL_EGG_SPOTS): one tap there waits out the double-tap
 *     time (egg-run.js) and then gives the label's line; a double tap that plays the egg is the egg's alone. Day 1 home
 *     alone has no label look (Brian, "Agreed": the bed there is FLOP · bed's, as on main).
 *   - The snack tin on the desk (Brian 2026-12-08, "1, 2, 13, 14, 16": the old room's "Mops's emergency <snack>!" comes
 *     back as a look): a tap on the tin, or LOOK · tin where he stands just right of the desk (clear of the tin, so it shows), and he says it, the tin glowing. A look
 *     only: nothing is taken or counted. Not where the desk is the goal (Day 1's homework), like the desk's own look.
 *   - No bucket look (Brian 2026-11-30: "let's drop the bucket line then - too confusing"): a tap on Mops's bucket is
 *     the bucket egg's alone, as on main. The bucket's line of 2026-12-08 ("My baby bed! ...") is the bucket secret's,
 *     said after its flashback (egg-bucket.js).
 *   - It plays as story steps (the engine's queue, egg-run.js startEgg): one bubble at a time over Squatch, NEXT moves
 *     on; then control is back with the same goal and step. ↺ or the chapter reset clears the steps; settleEgg then ends
 *     the look (the close-up shuts, the glow goes), as CLAUDE.md asks of anything a module keeps outside the game state.
 * Words come only from home-looks-lines.js.
 */
import { HOME_THINGS, HOME_SPOTS } from "./home-alone.js";
import { homeBucketAway } from "./mop-bucket.js";
import { CAKE_CHART, drawCakeChart } from "./cake-chart.js";
import { openFullScreen, fullScreenOpen } from "./fullscreen.js";
import { drawNamedGlow } from "./named-glow.js";
import { startEgg, settleEgg, eggFree, eggOn, EGG_DOUBLE_TAP } from "./egg-run.js";
import { CRATE_POOP } from "./egg-crate-art.js";
import { tapThingBox, TAP_FINGER } from "./thing-tap.js";
import { homeLookLine } from "./home-looks-lines.js";

// The home picture (1280 x 830) is drawn to the game's 960 x 640.
const HL_PIC = Object.freeze({ kx: 960 / 1280, ky: 640 / 830 });
const hlFromPicture = (b) => Object.freeze({ x0: b.x0 * HL_PIC.kx, x1: b.x1 * HL_PIC.kx, y0: b.y0 * HL_PIC.ky, y1: b.y1 * HL_PIC.ky });
// The chart's sheet as drawn (turned by its tilt about its middle), in the picture's pixels.
function hlChartBox() {
  const K = CAKE_CHART,
    c = Math.cos(K.tilt),
    s = Math.abs(Math.sin(K.tilt)),
    hw = (K.w / 2) * c + (K.h / 2) * s + 1.25,
    hh = (K.h / 2) * c + (K.w / 2) * s + 1.25,
    cx = K.x0 + K.w / 2,
    cy = K.y0 + K.h / 2;
  return hlFromPicture({ x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh });
}
// The FRAGILE · THIS SIDE UP label on the crate bed's front, traced from the locked picture
// (docs/locked-rooms/home-room-empty-closed-v7.png: its lettering and arrow, x 176 to 318, y 659 to 672).
const HL_LABEL_PICTURE = Object.freeze({ x0: 176, x1: 318, y0: 659, y1: 672 });
// The snack tin on the desk, beside the homework (the blue tin with its darker lid), traced from the same picture's pixels
// (its blue and its ink outline, x 591 to 640, y 321 to 357). The old home room's tin stood on the desk too (OPEN · tin,
// removed in 29e72eb5); Brian 2026-12-08 brought its line back ("1, 2, 13, 14, 16"). It sits inside the desk's box, so it is
// listed before the desk: a tap on the tin is the tin's, a tap anywhere else on the desk the desk's.
const HL_TIN_PICTURE = Object.freeze({ x0: 591, x1: 640, y0: 321, y1: 357 });
// The whole crate bed, traced from the same picture's pixels (everything not floor: posts, mattress, crate, feet), x 111 to
// 383, y 517 to 707. Brian, 2026-11-30: "fragile label should be anywhere on the bed, and poop is what requires specfiic
// double tap": on Day 2 a tap anywhere on the bed is the label's look (Day 1 keeps the label alone, until he decides).
const HL_BED_PICTURE = Object.freeze({ x0: 111, x1: 383, y0: 517, y1: 707 });
// The crate bed's floor line (room-model.js HOME_BASELINES.bed.back): who stands in front of the crate covers its glow.
const HL_CRATE_FLOOR = 526.02;

let hlTable = null;
/**
 * The one table (game positions; built on first use, so modules that load in a ring never read each other's constants
 * while loading). For each look: `box` the thing's drawn box (the tap area, no margin); `glow` the boxes its lines name,
 * in line order, each with the floor line it stands on (`floor`: whoever stands lower is drawn over the glow); `stand`
 * where the big button offers LOOK · <thing> (a circle, or the desk's box); `lines` the line ids; `button` its words.
 */
export function homeLookTable() {
  if (hlTable) return hlTable;
  const T = HOME_THINGS,
    chart = hlChartBox(),
    label = hlFromPicture(HL_LABEL_PICTURE),
    tin = hlFromPicture(HL_TIN_PICTURE),
    bed = hlFromPicture(HL_BED_PICTURE),
    g = (box, floor) => Object.freeze({ box, floor });
  hlTable = Object.freeze({
    chart: { box: chart, stand: { x: 340, y: 385, r: 45 }, lines: ["sq-chart-1", "sq-chart-2"], glow: [g(chart, chart.y1), g(T.bed, HL_CRATE_FLOOR)], button: "button-chart", closeUp: true },
    poster: { box: T.poster, stand: { x: 840, y: 420, r: 35 }, lines: ["sq-poster"], glow: [g(T.poster, T.poster.y1)], button: "button-poster" },
    tv: { box: T.tv, stand: { x: 665, y: 385, r: 45 }, lines: ["sq-tv"], glow: [g(T.tv, T.tv.y1)], button: "button-tv" },
    speaker: { box: T.speaker, stand: { x: 770, y: 385, r: 30 }, lines: ["sq-speaker"], glow: [g(T.speaker, T.speaker.y1)], button: "button-speaker" },
    // (before the desk: its button where he stands just right of the desk, x 575 to 625, so he does not cover the tin;
    // the desk's button everywhere else at the desk, its own spot at x 550 included)
    tin: { box: tin, stand: { x: 600, y: 400, r: 25 }, lines: ["sq-tin"], glow: [g(tin, T.desk.y1)], button: "button-tin" },
    desk: { box: T.desk, stand: { x: HOME_SPOTS.homework.x, y: HOME_SPOTS.homework.y, box: HOME_SPOTS.homework.box }, lines: ["sq-desk"], glow: [g(T.desk, T.desk.y1)], button: "button-desk" },
    label: { box: label, area: bed, stand: { x: 185, y: 565, r: 35 }, lines: ["sq-label"], glow: [g(label, HL_CRATE_FLOOR)], button: "button-label" },
  });
  return hlTable;
}

// Day 2's home-morning steps and the evening's home-alone steps where he walks freely (home-morning.js, evening.js).
const HL_DAY2_MORNING = Object.freeze(["rocket", "closet", "box", "toBag", "lunch"]);
const HL_DAY2_EVENING = Object.freeze(["box", "bite", "crate"]);

let hlBridge = null;
let hlRun = null; // the look playing now (egg-run.js startEgg), or null
let hlChartView = null; // the chart's close-up while it is open
let hlPending = null; // a single tap on an egg's spot, waiting out the double-tap time: { t, state, look, x, y }
let hlGlowDrawn = null; // tests: the glow drawn last frame ({ id, box }), or null
let hlLast = null; // tests: the look last started ({ id, how })
const hlSaid = new WeakMap(); // each of its bubbles (story steps) -> { id, glow }
const hlE = () => (hlBridge ? hlBridge.engine() : null);

/** Which free-walking home stretch this is ("day1-home", "day2-morning", "day2-evening"), or "" (no looks here). */
export function homeLookStretch(e = hlE()) {
  const B = hlBridge;
  if (!B || !e || e.room() !== "closet" || !/^Q/.test(e.get("scene") || "") || (e.playing && e.playing() !== "sq")) return "";
  const am = B.beat("ch1-morning");
  if (am && am.homeAlone && am.homeAlone()) return "day1-home";
  const hm = B.beat("ch1-home-morning"),
    h = e.get("ch1HomeMorning");
  if (e.get("ch1Day2") && hm && hm.active() && h && HL_DAY2_MORNING.includes(h.step)) return "day2-morning";
  const ev = B.beat("ch1-evening"),
    s = e.get("ch1Evening");
  if (e.get("ch1Day2") && ev && ev.active() && s && !s.alarm && HL_DAY2_EVENING.includes(s.step)) return "day2-evening";
  return "";
}

/**
 * The game-state field of the stretch on now (ch1Morning, ch1HomeMorning or ch1Evening), or null. ↺ brings back an
 * earlier copy of it (a new object), so a pending egg-spot tap made before a ↺ can tell it is stale.
 */
function hlStretchState(e) {
  const k = { "day1-home": "ch1Morning", "day2-morning": "ch1HomeMorning", "day2-evening": "ch1Evening" }[homeLookStretch(e)];
  return k ? e.get(k) || null : null;
}

const hlIsLook = (o) => !!o && typeof o.id === "string" && o.id.startsWith("look-");
const hlOverlap = (a, b) => !!a && !!b && a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const hlInside = (b, x, y, pad = 0) => !!b && x >= b.x0 - pad && x <= b.x1 + pad && y >= b.y0 - pad && y <= b.y1 + pad;

/** The goal's thing now (what its yellow line goes round): the first usable spot that is not a look. */
function hlGoalBox(e, list) {
  const spots = list || (e.spotsQ ? e.spotsQ() : []) || [];
  const s = spots.find((o) => o && !hlIsLook(o) && o.when !== false && (o.verb || o.walk || o.thing));
  return s ? tapThingBox(e.room(), s) : null;
}

/** Where a tap starts look `id`: its thing's box; the label's is the whole crate bed (Brian 2026-11-30, above). */
function hlTapBox(id) {
  const L = homeLookTable()[id];
  return L.area || L.box;
}

/** True while look `id` is there to use: in a home stretch, the thing in the room, and not on the goal's thing. */
function hlOn(e, id, stretch, goalBox) {
  const L = homeLookTable()[id];
  if (!L || !stretch) return false;
  if (id === "tv" && e.get("tvOn")) return false;
  if (id === "label" && stretch === "day1-home") return false; // (the bed there is FLOP · bed's: Brian, "Agreed")
  if ((id === "desk" || id === "tin") && stretch === "day1-home") return false; // (the homework is the goal there: the desk, tin and all, is its spot)
  return !hlOverlap(hlTapBox(id), goalBox);
}

/** True while the kid is moving him: the stick, the keys or a tap's walk (the engine's steering), or his feet still moving. */
function hlMoving(e) {
  const sq = e.get("sq");
  return !!(e.steering && e.steering()) || !!e.get("walkTo") || !!(sq && sq.moving);
}

/** Nothing is up, he stands, and the kid has him: a look may start. */
function hlFree(e) {
  return eggFree(e) && e.get("sqPose") === "stand" && !e.get("ch1Calendar") && !(hlRun && !hlRun.ended) && !hlChartView;
}

/**
 * The LOOK spots a home beat adds after its own (goal first, so the goal wins the big button where both are in reach).
 * `own` is the beat's own list: none are added unless it has a goal with a button (so the goal is never a look).
 */
export function homeLookSpots(own) {
  const e = hlE(),
    stretch = homeLookStretch(e);
  if (!stretch || !e.get("ctrl") || !(own || []).some((o) => o && o.verb && o.f && o.when !== false && !hlIsLook(o))) return [];
  const goalBox = hlGoalBox(e, own),
    T = homeLookTable(),
    avoid = Object.values(HOME_THINGS).filter((t) => t !== HOME_THINGS.bucket || !homeBucketAway());
  return Object.keys(T)
    .filter((id) => hlOn(e, id, stretch, goalBox))
    .map((id) => {
      const L = T[id],
        [verb, cap] = homeLookLine(L.button).split(" · ");
      return { id: "look-" + id, verb, cap, who: "sq", x: L.stand.x, y: L.stand.y, r: L.stand.r, box: L.stand.box, at: [(L.box.x0 + L.box.x1) / 2, L.box.y0], thing: L.box, avoid, extra: true, f: () => homeLookStart(id, "button") };
    });
}

function hlOpenChart() {
  hlChartView = openFullScreen({
    label: "chart",
    draw(ctx, w, h) {
      const K = CAKE_CHART,
        k = Math.min((w * 0.9) / K.w, (h * 0.7) / K.h);
      ctx.fillStyle = "#3a3f4f";
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(k, k);
      ctx.translate(-K.x0 - K.w / 2, -K.y0 - K.h / 2);
      drawCakeChart(ctx);
      ctx.restore();
    },
    pointer(kind) {
      kind === "down" && hlCloseChart();
    },
  });
}
function hlCloseChart() {
  const v = hlChartView;
  hlChartView = null;
  v && v.close();
}

/** Starts look `id` (how: "tap", "button" or "egg-wait" for a late single tap on an egg's spot). True when it started. */
export function homeLookStart(id, how = "tap") {
  const e = hlE(),
    L = homeLookTable()[id];
  if (!e || !L || !hlFree(e)) return false;
  e.set("walkTo", null);
  e.set("act", null);
  e.still("sq");
  e.set("ctrl", false);
  // he turns to the thing he talks about
  const at = e.pos("sq"),
    cx = (L.box.x0 + L.box.x1) / 2;
  Math.abs(cx - at.x) > 4 && e.face("sq", cx < at.x ? -1 : 1);
  hlLast = { id, how };
  hlRun = startEgg(e, { id }, () => hlCloseChart());
  const run = hlRun,
    steps = [];
  // (the wait ends when the chart is closed, or when another full-screen view took its place: nothing is left stuck)
  if (L.closeUp)
    steps.push(
      e.run(hlOpenChart),
      e.until(() => {
        hlChartView && fullScreenOpen() !== hlChartView && (hlChartView = null);
        return !hlChartView;
      }),
    );
  L.lines.forEach((lineId, i) => {
    const said = e.say("sq", homeLookLine(lineId));
    hlSaid.set(said, { id, glow: L.glow[i] || L.glow[0] });
    steps.push(said);
  });
  steps.push(e.run(() => (run.end(true), e.chipNow && e.chipNow())));
  run.play(steps);
  return true;
}

/** The look whose thing is at (x, y) now (its drawn box, no margin), or "" (none, or the goal's thing is there). */
function hlAt(e, x, y) {
  const stretch = homeLookStretch(e);
  if (!stretch || !hlFree(e)) return "";
  const goalBox = hlGoalBox(e);
  if (hlInside(goalBox, x, y, TAP_FINGER)) return "";
  const T = homeLookTable();
  return Object.keys(T).find((id) => hlInside(hlTapBox(id), x, y) && hlOn(e, id, stretch, goalBox)) || "";
}

/**
 * The places an Easter egg also answers, inside a look's tap area: the POOP scratch on the crate bed (the crate egg's word, with the egg's own finger allowance, egg-run.js eggOn). One tap there
 * waits out the double-tap time and then gives the look's line; if an egg plays instead (a double tap), the line never comes.
 */
const HL_EGG_SPOTS = Object.freeze([
  { look: "label", on: (x, y) => eggOn(CRATE_POOP, x, y) },
]);
function hlEggSpot(e, x, y) {
  const id = hlAt(e, x, y);
  return (id && HL_EGG_SPOTS.find((q) => q.look === id && q.on(x, y))) || null;
}

/**
 * Sets the module up: its glow in the room's back-to-front list, its per-frame check, and two tap hooks for main.js
 * to add: `watch` before the Easter eggs (it only notes a tap on an egg's spot and never uses a tap), `tap` after them.
 */
export function createHomeLooks(bridge) {
  hlBridge = bridge;
  bridge.addFrameHook((e) => {
    // ↺ or the chapter reset cleared its steps: it ends (the close-up shuts)
    settleEgg(e, hlRun);
    hlRun && hlRun.ended && hlChartView && hlCloseChart();
    // a tap on an egg's spot, once the double-tap time is over and no egg is playing (a double tap was the egg's): the look's line
    // (a stale one goes: the clock went back, or ↺ or the reset brought back another copy of the stretch's state)
    hlPending && (e.time() < hlPending.t || hlStretchState(e) !== hlPending.state) && (hlPending = null);
    if (hlPending && e.time() - hlPending.t > EGG_DOUBLE_TAP) {
      const p = hlPending;
      hlPending = null;
      // (not while he walks, by stick, keys or a tap: a look that waited must not stop a walk the kid started since)
      !bridge.eggPlaying() && !hlMoving(e) && hlAt(e, p.x, p.y) === p.look && homeLookStart(p.look, "egg-wait");
    }
  });
  bridge.addDepthSource((room, ctx) => {
    const e = hlE();
    hlGlowDrawn = null;
    if (!e || !ctx || room !== "closet") return [];
    const said = hlSaid.get(e.get("cur"));
    if (!said || !hlRun || hlRun.ended) return [];
    const box = said.glow.box;
    return [{ y: said.glow.floor, d: () => ((hlGlowDrawn = { id: said.id, box }), drawNamedGlow(ctx, box, e.time(), 4)) }];
  });
  const watch = {
    id: "home-looks-watch",
    tapAt(e, x, y) {
      // (a tap anywhere else, a walk say, ends a waiting tap: the walk is not taken over by the look's line)
      const spot = hlEggSpot(e, x, y),
        now = e.time();
      if (!spot) return ((hlPending = null), false);
      // (the second tap of a double tap keeps the first's wait: the egg, if it plays, is what stops the line)
      const same = hlPending && hlPending.look === spot.look && now - hlPending.t <= EGG_DOUBLE_TAP;
      same || (hlPending = { t: now, state: hlStretchState(e), look: spot.look, x, y });
      return false;
    },
    running: () => false,
    drawn: () => null,
  };
  const tap = {
    id: "home-looks",
    /** A tap on one of his things (the eggs said no): he says its line(s). On an egg's spot it waits out the double-tap time. */
    tapAt(e, x, y) {
      const id = hlAt(e, x, y);
      if (!id) return false;
      if (hlEggSpot(e, x, y)) return !!hlPending; // (an egg's spot: the line waits out the double-tap time)
      return homeLookStart(id, "tap");
    },
    running: () => false,
    drawn: () => hlGlowDrawn,
    /** Tests: the look playing ({ id, how, line, glow }) or null. */
    now() {
      const e = hlE(),
        said = e && hlSaid.get(e.get("cur"));
      if (!hlRun || hlRun.ended) return null;
      return { ...hlLast, line: said ? e.get("cur").b && e.get("cur").b.text : "", glow: said ? said.glow.box : null, closeUp: !!hlChartView };
    },
    /** Tests: the stretch, the table and the looks there now. */
    stretch: () => homeLookStretch(),
    table: () => homeLookTable(),
    here() {
      const e = hlE(),
        stretch = homeLookStretch(e),
        goalBox = e ? hlGoalBox(e) : null;
      return Object.keys(homeLookTable()).filter((id) => !!e && hlOn(e, id, stretch, goalBox));
    },
    last: () => hlLast,
    /** Tests: the waiting tap on an egg's spot ({ t, look }), or null. */
    pending: () => (hlPending ? { t: hlPending.t, look: hlPending.look } : null),
  };
  return { watch, tap };
}
