/**
 * Easter egg 3, Mops's mop bucket (Brian approved the idea and the lines, 2026-11-28). Tap the bucket in the home room:
 * Squatch climbs in like a bath, a rubber duck pops up, he wiggles; Mops: "Why are you wiggling?" then "No. No no no.
 * OUT! Not in my bucket! Not AGAIN!"; Squatch scrambles out; Mops peers into the bucket and shudders.
 *
 * An optional tap for curious players: no yellow outline, no glow, no chip. It plays only when Mops is standing in the
 * room, and never takes a tap on the goal's yellow thing (the morning's bucket line, say).
 *
 * POSES THE GAME DOES NOT HAVE, so NOT invented (HARD RULE: Squatch and Mops are drawn only by the game's own drawing):
 *   - Squatch SITTING IN THE BUCKET like a bath (head and shoulders over the rim, the water to his chest, arms on the
 *     rim). Stand-in: the game's own rolled-up pose (sqPose "ball", the approved L2 ball the lunch sneak ducks into),
 *     only moved: he walks up behind the bucket, rolls up and hops in, and the bucket's front is drawn over the ball
 *     (as the room draws it over Squatch standing behind it), so a fuzzy ball with ears and eyes peeks over the rim.
 *   - Squatch WIGGLING in the water. Stand-in: the bucket and the duck wiggle (props: only moved); the ball does not.
 *   - Squatch SCRAMBLING OUT (clambering over the rim). Stand-in: the ball hops out behind the bucket, he stands up in
 *     his standing pose and runs off with the game's walk.
 *   TODO(Brian): approve a Squatch bath pose, a wiggle and a scramble-out (or these stand-ins), then replace them.
 * Mops's two beats use poses the game already has, only moved: "peers" is his head-down pose ("mop", beside the
 * bucket, the beard hanging), "shudders" is his beard-shake pose ("shake", the beard shaken fluffy), and the shout is
 * his round-mouth face ("yawn"). Brian should confirm that those read as peering and shuddering.
 *
 * PENDING BRIAN'S YES: the rubber duck is a new small prop (flat style: yellow body, orange beak, dark outline).
 *
 * It changes nothing else: both poses, places and facings are put back, control comes back, the bucket stands still.
 */
import { EGG_LINES } from "./egg-lines.js";
import { eggHomeReady, eggOn, eggYields, startEgg, settleEgg, eggPause, eggWalk } from "./egg-run.js";
import { HOME_BUCKET, setHomeBucketWiggle } from "./mop-bucket.js";

/**
 * The bucket's tap box (game positions): its body, rim and handle in the home room, as drawn (mop-bucket.js draws the
 * body 521 to 597 across, rim 508 to floor 568; the handle rises to 484). No finger margin: a tap on the floor beside the
 * bucket (walking up to Mops in the morning, say) is a walk, not the egg (tests/morning-order.mjs taps 600, 570).
 */
export const BUCKET_TAP = Object.freeze({ x0: 522, y0: 484, x1: 596, y1: 568 });
/** Pending Brian's yes (the new prop). */
export const EGG_BUCKET_PENDING = true;
/** Where Squatch goes in and comes out: just behind the bucket. */
export const BUCKET_IN = Object.freeze({ x: HOME_BUCKET.cx, y: 492 });
/** Where Mops stands to peer in: beside it, on the side he is on, the floor clear of its solid. */
export const BUCKET_PEER = Object.freeze({ right: Object.freeze({ x: 633, y: 580, f: -1 }), left: Object.freeze({ x: 485, y: 580, f: 1 }) });
const RIM_Y = 512; // the bucket's rim, where the duck comes up out of the water
const DUCK = Object.freeze({ pop: 0.45, sink: 0.35, rise: 24 });
const SCRAMBLE_SPEED = 400;
/** Where the ball sits in the bucket (its feet-point for the game's ball, which draws 16 px up): left of the duck. */
export const BUCKET_NEST = Object.freeze({ x: 545, y: 516 });
/** Where the duck comes up: the right of the ball. */
const DUCK_X = 582;
const HOP = Object.freeze({ seconds: 0.45, height: 34 });

const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/** The duck, its bottom `up` px above the water (0: under, DUCK.rise: fully up), at (x, rim) on `ctx`. */
export function drawRubberDuck(ctx, x, rim, up, t) {
  if (up <= 0.5) return;
  const bob = Math.sin(t * 9) * 1.5;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 30, rim - 60, 60, 60); // only what is above the water
  ctx.clip();
  ctx.translate(x, rim - up + DUCK.rise + bob - 3);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#1e2430";
  ctx.lineJoin = "round";
  // tail, body, head, beak, eye
  ctx.beginPath();
  ctx.moveTo(-9, -4);
  ctx.lineTo(-14, -9);
  ctx.lineTo(-6, -8);
  ctx.closePath();
  ctx.fillStyle = "#ffe45c";
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -3, 10.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(6, -13, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10.5, -13.5);
  ctx.lineTo(16, -12);
  ctx.lineTo(10.8, -10.2);
  ctx.closePath();
  ctx.fillStyle = "#ff8a3d";
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(7.6, -14.6, 0.95, 0, Math.PI * 2);
  ctx.fillStyle = "#1e2430";
  ctx.fill();
  ctx.restore();
}

let drawn = null;
/** Tests: what the egg last drew: { up, wiggle }, or null. */
export function eggBucketDrawn() {
  return drawn;
}

export function createEggBucket(bridge) {
  const E = () => bridge.engine();
  let run = null;
  const homeScene = (e) => e.room() === "closet" && /^(Q|O1)/.test(e.get("scene") || "");
  // The duck and the wiggle, from the run's own times (draw time): the duck is drawn right after the bucket in the room's
  // back-to-front list (the bucket's floor line, a hair on).
  bridge.addDepthSource((room, ctx) => {
    const e = E();
    if (!e || !ctx) return [];
    settleEgg(e, run);
    const live = run && !run.ended && run.ws;
    // (a run that is over, or never was: the bucket stands still)
    if (!live) {
      setHomeBucketWiggle(0, 0);
      drawn = null;
      return [];
    }
    if (!homeScene(e)) return [];
    const t = e.time(),
      w = run.ws,
      up = DUCK.rise * (w.popAt == null ? 0 : ease((t - w.popAt) / DUCK.pop)) * (w.sinkAt == null ? 1 : 1 - ease((t - w.sinkAt) / DUCK.sink)),
      wig = w.wiggle ? 1 : 0;
    setHomeBucketWiggle(wig * Math.sin(t * 31) * 2.6, wig * Math.sin(t * 27) * 0.045);
    drawn = { up, wiggle: wig, ball: w.inBucket };
    return [
      // the bucket's body over the ball in it (the room's way: over whoever is behind it, here without the handle), then the duck
      { y: HOME_BUCKET.floor - 0.2, d: () => w.inBucket && bridge.drawHomeBucketBody(ctx) },
      { y: HOME_BUCKET.floor + 0.5, d: () => drawRubberDuck(ctx, DUCK_X, RIM_Y, up, t) },
    ];
  });
  const egg = {
    id: "bucket",
    tapAt(e, x, y) {
      if (!homeScene(e) || !eggOn(BUCKET_TAP, x, y, 0) || eggYields(e, x, y) || !eggHomeReady(e) || (run && !run.ended)) return false;
      const sq = e.pos("sq"),
        mo = e.pos("mops"),
        sqf = sq.f,
        side = mo.x >= HOME_BUCKET.cx ? BUCKET_PEER.right : BUCKET_PEER.left,
        // where he runs to when he is out: back where he was (not into the bucket's own place)
        home = Math.abs(sq.x - HOME_BUCKET.cx) < 50 && sq.y < 580 && sq.y > 480 ? { x: sq.x, y: 600 } : { x: sq.x, y: sq.y };
      const saved = { sq: { x: sq.x, y: sq.y, f: sqf }, mo: { x: mo.x, y: mo.y, f: mo.f }, moPose: e.get("moPose"), sqPose: e.get("sqPose") };
      run = startEgg(e, saved, (r) => {
        // everything back as it was
        e.set("sqPose", r.saved.sqPose);
        e.set("moPose", r.saved.moPose);
        r.ws = null;
        setHomeBucketWiggle(0, 0);
      });
      run.ws = { popAt: null, sinkAt: null, wiggle: false, inBucket: false };
      const ws = run.ws,
        r = run,
        L = EGG_LINES.bucket;
      e.set("ctrl", false);
      // a hop of the ball from `a` to `b` (an arc), `done()` once it has landed
      const hop = (a, b, done) => {
        let t = 0;
        return e.until((dt) => {
          t = Math.min(HOP.seconds, t + dt);
          const k = t / HOP.seconds;
          e.place("sq", a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - Math.sin(Math.PI * k) * HOP.height);
          return t >= HOP.seconds && (e.place("sq", b.x, b.y), done(), true);
        });
      };
      const stepsList = [
        // Squatch walks up behind the bucket
        eggWalk(e, "sq", BUCKET_IN.x, BUCKET_IN.y, 230),
        e.run(() => (e.face("sq", mo.x < HOME_BUCKET.cx ? -1 : 1), e.face("mops", mo.x > HOME_BUCKET.cx ? -1 : 1))),
        eggPause(e, 0.4),
        // STAND-IN for "climbs in like a bath": he rolls up into the game's ball pose and hops into the bucket; the duck
        // pops up and the bucket wiggles
        e.run(() => e.set("sqPose", "ball")),
        hop(BUCKET_IN, BUCKET_NEST, () => ((ws.inBucket = true), (ws.popAt = e.time()), (ws.wiggle = true))),
        eggPause(e, 1.4),
        e.say(L[0].who, L[0].text, L[0].style),
        e.run(() => e.set("moPose", "yawn")), // the round-mouth shout face
        e.say(L[1].who, L[1].text, L[1].style),
        // STAND-IN for "scrambles out": the ball hops out, he stands up and is off at a run
        e.run(() => ((ws.wiggle = false), (ws.inBucket = false))),
        hop(BUCKET_NEST, BUCKET_IN, () => (e.set("moPose", "stand"), e.set("sqPose", "stand"))),
        eggWalk(e, "sq", home.x, home.y, SCRAMBLE_SPEED),
        // Mops goes to the bucket, peers in (head down), shudders (beard shaken), and goes back
        e.run(() => e.moWalking(true)),
        eggWalk(e, "mops", side.x, side.y, 170),
        e.run(() => (e.moWalking(false), e.still("mops"), e.face("mops", side.f), e.set("moPose", "mop"))),
        eggPause(e, 1.5),
        e.run(() => e.set("moPose", "shake")),
        eggPause(e, 1.3),
        e.run(() => (e.set("moPose", "stand"), (ws.sinkAt = e.time()), e.moWalking(true))),
        eggWalk(e, "mops", saved.mo.x, saved.mo.y, 170),
        e.run(() => {
          e.place("sq", saved.sq.x, saved.sq.y);
          e.face("sq", saved.sq.f);
          e.place("mops", saved.mo.x, saved.mo.y);
          e.face("mops", saved.mo.f);
          r.end(true);
        }),
      ];
      run.play(stepsList);
      return true;
    },
    running: () => !!run && !run.ended,
    /** Tests: what this egg last drew (a count, or what the bucket's duck and wiggle were). */
    drawn: eggBucketDrawn,
  };
  bridge.addEgg(egg);
  return egg;
}
