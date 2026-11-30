/**
 * Mops's beard for the sleepy head-butt's close-up (egg-kick-art.js): the game's own beard (60-frame-draw.js, the same outline,
 * white, two grey hair lines, ragged end; at rest it is point for point the older program's), drawn here only because the
 * older program cannot stretch it. The beard is part of Mops's drawing, so it is the one part scaled: along its length from
 * his chin (it grows longer and a little thinner, as hair does when it is pulled), turned about the chin toward the paw that
 * holds it, and gathered in at the paw's grip. Called inside Mops's own units (feet at 0, 0, facing right; drawMopsTurned's
 * `over` hook), after Mops is drawn without his beard, with his head's disc cut out so his head stays over it, as the game draws.
 */
const INK = "#1e2430",
  BEARD = "#f4f5f8",
  LINE = "#c9ced8";
/** Where the beard hangs from, under his chin (his units), and how long it is at rest down to the base of its ragged end. */
export const BEARD_ROOT = Object.freeze({ x: 19, y: -25 });
export const BEARD_REST = 23;
// his head's furry outline, as the older program draws it (its XV(17, -29, 7, 7, 10, 1.6)), in his units
function headPath(ctx) {
  const n = 10,
    cx = 17,
    cy = -29,
    r = 7,
    amp = 1.6 * 1.6;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2,
      px = cx + Math.cos(a) * r,
      py = cy + Math.sin(a) * r;
    if (i === 0) {
      ctx.moveTo(px, py);
      continue;
    }
    const m = ((i - 0.5) / n) * Math.PI * 2;
    ctx.quadraticCurveTo(cx + Math.cos(m) * (r + amp), cy + Math.sin(m) * (r + amp), px, py);
  }
  ctx.closePath();
}

// the engine's outline, relative to the root: the left side's curve, the ragged end, the right side's curve
const LEFT = [[-4.5, 0], [-6.5, 13], [-5, 23]];
const TEETH = [[-4, 26], [-2.5, 22.5], [-1, 26.5], [0.5, 23], [2, 26], [3.5, 22]];
const RIGHT = [[3.5, 22], [6, 12], [4.5, 0]];
const HAIR = [[[-2, 7], [-1.5, 20]], [[1.5, 9], [1, 20]]];

const quad = (p0, c, p1, k) => [(1 - k) * (1 - k) * p0[0] + 2 * (1 - k) * k * c[0] + k * k * p1[0], (1 - k) * (1 - k) * p0[1] + 2 * (1 - k) * k * c[1] + k * k * p1[1]];

/**
 * Draws the beard: `L` times its rest length (1: as the game draws it), turned `theta` (0 hangs as at rest; the beard's length
 * runs along (-sin theta, cos theta)), held at `grip` (0 to 1 along it) and gathered in there by `pinch` (0 to 1).
 */
export function drawStretchBeard(ctx, { L = 1, theta = 0, grip = 0.8, pinch = 0 }) {
  const thin = Math.pow(Math.max(1, L), -0.3),
    gy = grip * BEARD_REST * L;
  // along the beard (stretched, but its ragged end keeps its size) and across it (thinner when long, gathered at the grip)
  const along = (v) => (v >= 22 ? BEARD_REST * L + (v - BEARD_REST) : v * L);
  const at = (p) => {
    const v = along(p[1]);
    return [p[0] * thin * (1 - 0.55 * pinch * Math.exp(-(((v - gy) / 3.2) ** 2))), v];
  };
  ctx.save();
  // his head stays over his beard: leave the disc of his head out
  ctx.translate(BEARD_ROOT.x, BEARD_ROOT.y);
  ctx.save();
  ctx.translate(-BEARD_ROOT.x, -BEARD_ROOT.y);
  ctx.beginPath();
  ctx.rect(-300, -300, 600, 600);
  headPath(ctx);
  ctx.clip("evenodd");
  ctx.translate(BEARD_ROOT.x, BEARD_ROOT.y);
  ctx.rotate(theta);
  ctx.beginPath();
  // (its top edge runs up under his chin, where his head covers it, so no edge shows there)
  const pts = [at([-4.5, -3])];
  for (let i = 0; i <= 8; i++) pts.push(at(quad(LEFT[0], LEFT[1], LEFT[2], i / 8)));
  for (const p of TEETH) pts.push(at(p));
  for (let i = 0; i <= 8; i++) pts.push(at(quad(RIGHT[0], RIGHT[1], RIGHT[2], i / 8)));
  pts.push(at([4.5, -3]));
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.fillStyle = BEARD;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.stroke();
  // his head's outline over the beard's top, as the game draws his head over it
  ctx.save();
  ctx.clip();
  ctx.rotate(-theta);
  ctx.translate(-BEARD_ROOT.x, -BEARD_ROOT.y);
  ctx.beginPath();
  headPath(ctx);
  ctx.stroke();
  ctx.restore();
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = LINE;
  ctx.lineCap = "round";
  for (const h of HAIR) {
    ctx.beginPath();
    h.forEach((p, i) => {
      const q = at(p);
      i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]);
    });
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  return { grip: gy };
}
