/**
 * The bucket Easter egg's flashback pictures (egg-bucket.js; Brian approved the outline 2026-11-28, t195u): the bath, back
 * when Squatch was a baby, shown exactly as the bedtime story shows its crate memory (Brian t191u: "Same as the one when
 * they're remembering finding him in the crate"): full screen, on the story's pale background, in its memory look (the
 * faded warm old-photo tint and soft cloud edge, bedtime-story-art.js storyPicture), with its Mops (the engine's own
 * drawing), its baby Squatch (the room's Squatch drawn small, bedtime-story-art.js baby) and its mop bucket picture
 * (BUCKET_PIC, mop-bucket.js). No caption, no "Years ago" card, no new words: only Mops's two approved lines.
 *   bath    the baby in the bucket, his head and shoulders over the rim (the crate picture's way: drawn, then the
 *           bucket's front drawn over him), the rubber duck popping up beside him; wordless, plays by itself
 *   poop    the same, the baby bouncing and waving one arm; baby Squatch: "I go poop in the bucket" (waits for NEXT).
 *           Brian 2026-11-29, replacing Mops's "Why are you wiggling?"
 *   lift    the janitor (Mops, the engine's drawing) has lifted him out: the baby (the bedtime story's baby) is up
 *           beside him, out of the bucket; Mops: "Oh no, not again." (waits for NEXT).
 *           Brian 2026-11-29, replacing "No. No no no. OUT! Not in my bucket! Not AGAIN!"
 *   empty   the bucket alone, Mops beside it, no baby; wordless, plays by itself
 * PENDING BRIAN'S YES: the rubber duck (a new small prop, drawn here in the game's flat style).
 * Drawn here: only the duck. Squatch and Mops come from the bedtime story's own drawing code.
 */
import { storyPicture, shadow, mops as storyMops, baby as storyBaby, BUCKET_PIC, BED_STORY } from "./bedtime-story-art.js";
import { MOP_BUCKET, drawMopBucketBack, drawMopBucketFront } from "./mop-bucket.js";
import { bubble } from "./tv-story-art.js";
import { EGG_LINES } from "./egg-lines.js";

/** Seconds the two wordless pictures play by themselves (Brian 30a: 2 to 4 s, ending on a clear last frame). */
export const EGG_BATH_AUTO = Object.freeze({ bath: 2.6, empty: 2.4 });
// the baby's feet below the rim (the crate picture puts his feet 39 under its top; the bucket is shallower at the rim, so 26 shows his head, shoulders and waving arm)
const BATH = Object.freeze({ feetUnder: 26, duckDx: 58, duckScale: 2.2, duckRise: 22, duckPop: 0.6, bounce: 5, wave: 7 });

/** The rubber duck, its bottom `up` px (in its own size) above the water at (x, rim), `k` times its own size. */
export function drawRubberDuck(ctx, x, rim, up, t, k = 1) {
  if (up <= 0.5) return null;
  const bob = Math.sin(t * 9) * 1.5;
  ctx.save();
  ctx.translate(x, rim);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.rect(-30, -60, 60, 60); // only what is above the water
  ctx.clip();
  ctx.translate(0, -up + BATH.duckRise + bob - 3);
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
  return { x, rim, k };
}

const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

// The bucket picture: Mops beside the bucket; `inBath` the baby in it (bouncing and waving when `wiggle`), and the duck.
function bathScene(ctx, engine, t, { inBath, wiggle, duckUp }) {
  const B = BUCKET_PIC;
  shadow(ctx, B.cx, MOP_BUCKET.wTop + 10);
  const box = drawMopBucketBack(ctx, B.cx, BED_STORY.floor, 1);
  let kid = null;
  if (inBath) {
    // the beard picture's bounce and arm wave (bedtime-story-art.js beardScene), as the wiggle
    const by = box.top + BATH.feetUnder - (wiggle ? Math.abs(Math.sin(t * BATH.wave)) * BATH.bounce : 0);
    kid = storyBaby(ctx, B.cx - 18, by, { shadow: false, arms: wiggle ? [{ a: 0.35 }, { a: Math.PI - 0.45 + Math.sin(t * BATH.wave) * 0.15 }] : null });
  }
  drawMopBucketFront(ctx, B.cx, BED_STORY.floor, 1, { water: true });
  const duck = duckUp > 0 ? drawRubberDuck(ctx, B.cx + BATH.duckDx, box.top + 2, duckUp, t, BATH.duckScale) : null;
  const m = storyMops(ctx, engine, B.mops, 1);
  return { cast: inBath ? ["mops", "baby"] : ["mops"], mopsHead: m.head, mouth: m.mouth, baby: kid ? kid.box || true : null, babyMouth: kid && kid.mouth ? kid.mouth : null, duck: !!duck, wiggle: !!(inBath && wiggle), inBath: !!inBath, lifted: false, mopBucket: { x0: Math.round(box.x0), x1: Math.round(box.x1), top: Math.round(box.top) } };
}
const says = (ctx, engine, d, text) => bubble(ctx, engine, text, d.mouth.x - 8, d.mopsHead.y, 28, 340, "", "", 70);
const sayAt = (ctx, engine, text, x, y) => bubble(ctx, engine, text, x, y, 28, 340, "", "", 70);

// The janitor has lifted the baby out: the same baby drawing, feet above the rim, beside Mops. No new pose.
function liftScene(ctx, engine) {
  const B = BUCKET_PIC;
  shadow(ctx, B.cx, MOP_BUCKET.wTop + 10);
  const box = drawMopBucketBack(ctx, B.cx, BED_STORY.floor, 1);
  drawMopBucketFront(ctx, B.cx, BED_STORY.floor, 1, { water: true });
  const m = storyMops(ctx, engine, B.mops, 1);
  const kid = storyBaby(ctx, B.mops + 130, box.top - 30, { shadow: false });
  return { cast: ["mops", "baby"], mopsHead: m.head, mouth: m.mouth, baby: kid ? kid.box || true : null, babyMouth: kid && kid.mouth ? kid.mouth : null, duck: false, wiggle: false, inBath: false, lifted: !!(kid && kid.box && kid.box.y1 < box.top + 8), mopBucket: { x0: Math.round(box.x0), x1: Math.round(box.x1), top: Math.round(box.top) } };
}

const PICS = [
  { pic: "bath", auto: EGG_BATH_AUTO.bath, draw: (ctx, t, engine) => storyPicture(ctx, () => bathScene(ctx, engine, t, { inBath: true, wiggle: false, duckUp: BATH.duckRise * ease(t / BATH.duckPop) }), () => ({ caption: null })) },
  {
    pic: "poop",
    draw: (ctx, t, engine) => {
      let d = null;
      return storyPicture(
        ctx,
        () => (d = bathScene(ctx, engine, t, { inBath: true, wiggle: true, duckUp: BATH.duckRise })),
        () => ({ caption: null, line: EGG_LINES.bucket[0].text, who: EGG_LINES.bucket[0].who, bubble: d && d.babyMouth ? sayAt(ctx, engine, EGG_LINES.bucket[0].text, d.babyMouth.x, d.babyMouth.y) : null }),
      );
    },
  },
  {
    pic: "lift",
    draw: (ctx, t, engine) => {
      let d = null;
      return storyPicture(ctx, () => (d = liftScene(ctx, engine)), () => ({ caption: null, line: EGG_LINES.bucket[1].text, who: EGG_LINES.bucket[1].who, lifted: true, bubble: says(ctx, engine, d, EGG_LINES.bucket[1].text) }));
    },
  },
  { pic: "empty", auto: EGG_BATH_AUTO.empty, draw: (ctx, t, engine) => storyPicture(ctx, () => bathScene(ctx, engine, t, { inBath: false, wiggle: false, duckUp: 0 }), () => ({ caption: null })) },
];

/** The flashback's pictures, in order (cutaway.js draws them as cutaway "eggbath"). */
export const EGG_BATH_PICTURES = Object.freeze(PICS.map((p) => p.pic));
/** Seconds each plays by itself (0: waits for NEXT; cutaway.js AUTO.eggbath). */
export const EGG_BATH_AUTOS = Object.freeze(PICS.map((p) => p.auto || 0));
/** The pictures as the cutaway draws them. */
export const EGG_BATH_PANELS = Object.freeze(PICS.map((p) => (ctx, t, engine) => ({ pic: p.pic, flashback: true, ...p.draw(ctx, t, engine) })));
