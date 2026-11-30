/**
 * The goat disguise's two props on Squatch, drawn from this module over the older program's own Squatch drawing
 * (Brian 2026-11-29: "I kind of feel like the horn should be something else other than horns, but used as horns." Then:
 * "I like the boomerangs."): two toy boomerangs standing up on his head like goat horns, curving back the way Mops's
 * do, and Mops's own beard (pickup-people-art.js drawMopsBeardShape) under his chin. Never a new Squatch: the engine
 * draws him with `horns` and `goatBeard` left out, and these are drawn on top in his own units (feet at (x, y), head
 * at -32, chin at -24: the engine's m5 numbers). Approved by Brian.
 */
import { drawMopsBeardShape, WORN_BEARD } from "./pickup-people-art.js";
import { ballHidesWear, noteWorn } from "./ball-wear.js";

const DG_INK = "#1e2430",
  DG_RED = "#e23b3b",
  DG_BLUE = "#3d8cf0",
  DG_WHITE = "#f7f7f2";
/** Where the boomerangs stand on his head, in his units: the end in his fur, the bend, the tip curving back. */
export const BOOMERANG_HORN = Object.freeze({ base: { x: 4, y: -39.5 }, bend: { x: 8, y: -50 }, tip: { x: 15.5, y: -46.5 } });
/** Where Mops's beard hangs on Squatch, in his units (chin top). */
export const WORN_BEARD_AT = Object.freeze({ x: 0, y: -22.5 });
/** The colours the two boomerangs wear: red on his left, blue on his right (no yellow: yellow means "go here and act"). */
export const BOOMERANG_COLORS = Object.freeze([DG_RED, DG_BLUE]);

/** One chunky toy boomerang, a V bent at `bend`, in units where the caller has set the scale; `s` -1 mirrors it. */
export function drawBoomerang(ctx, s, color, lw = 1) {
  const { base, bend, tip } = BOOMERANG_HORN;
  ctx.save();
  ctx.scale(s, 1);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(bend.x, bend.y);
    ctx.lineTo(tip.x, tip.y);
  };
  path();
  ctx.strokeStyle = DG_INK;
  ctx.lineWidth = 5 * lw;
  ctx.stroke();
  path();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2 * lw;
  ctx.stroke();
  // a white stripe across each arm, like a toy
  ctx.strokeStyle = DG_WHITE;
  ctx.lineWidth = 1 * lw;
  ctx.beginPath();
  ctx.moveTo(base.x + 1.6, base.y - 4.2);
  ctx.lineTo(base.x + 3.9, base.y - 5.1);
  ctx.moveTo(bend.x + 6, bend.y + 0.8);
  ctx.lineTo(bend.x + 5.4, bend.y + 3.2);
  ctx.stroke();
  ctx.restore();
}

/** The two boomerangs on his head, the base of the pair at (0, 0)-ish in his units (origin = his feet). */
export function drawBoomerangHorns(ctx) {
  drawBoomerang(ctx, -1, BOOMERANG_COLORS[0]);
  drawBoomerang(ctx, 1, BOOMERANG_COLORS[1]);
}

/** Last prop drawn, for tests: { boomerangs, beard }. */
const propsDrawn = { boomerangs: 0, beard: 0 };
export function disguiseDrawn() {
  return { ...propsDrawn };
}

/**
 * Squatch in the disguise: the engine's drawSquatch with its own horns and goat beard left out, then the two boomerangs
 * and Mops's beard drawn over him. `o` is the engine's options (`horns` and `goatBeard` mean the props). While he is a
 * ball neither prop is drawn, like everything else he wears; `o.picture` (a tape, a reflection) keeps them.
 */
export function drawDisguisedSquatch(engine, ctx, x, y, k, o = {}) {
  const { horns, goatBeard, ...rest } = o;
  engine.drawSquatch(ctx, x, y, k, { ...rest, horns: false, goatBeard: false });
  if (!horns && !goatBeard) return;
  // While he is a ball, nothing he wears is drawn (ball-wear.js). A picture of him standing passes picture:true.
  const hidden = ballHidesWear(o.picture);
  horns && noteWorn("horns", !hidden);
  goatBeard && noteWorn("goatBeard", !hidden);
  if (hidden) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * (o.f < 0 ? -1 : 1), k);
  drawDisguiseProps(ctx, { horns, goatBeard });
  ctx.restore();
}

/**
 * The props alone, in his units with the context already at his feet (the older program's drawSquatch reaches this
 * through window.SSQ.drawBallWear, ball-wear.js, wherever it draws him with `horns` or `goatBeard`: the office, the
 * hall, the hallway; never while he is a ball).
 */
export function drawDisguiseProps(ctx, o) {
  ctx.save();
  if (o.goatBeard) (drawMopsBeardShape(ctx, WORN_BEARD_AT.x, WORN_BEARD_AT.y, WORN_BEARD.sx, WORN_BEARD.sy, 0, 2), propsDrawn.beard++);
  if (o.horns) (drawBoomerangHorns(ctx), propsDrawn.boomerangs++);
  ctx.restore();
}
