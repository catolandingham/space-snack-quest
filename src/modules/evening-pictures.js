/**
 * New drawings for the rebuilt evening (story pass 2026-11-26, beats 37 to 42c; evening.js). Every one is a
 * PLACEHOLDER for Brian's eye, drawn as a layer over a locked room picture or in a close-up; none changes a locked
 * picture's file.
 *   Jupiter's big red storm rolling past the hall's big window, and the red glow it gives the hall (38a)
 *   the bin of the don't-send ending's cutaway (42b)
 *   the two things on the stand's counter in the brochure (39): one cake box stamped with his family's name (the
 *     brochure's only words) and the cut-open cake that fizzes
 *   the Guardians' little box with its tag, and this week's cake (39b)
 *   the thought pictures (41: the idea; 42b: the choice) and the "years later" picture of the don't-send ending
 *   the crate beside the loading bay's big wall vent (42c)
 */
import { FAMILY, SNACK } from "./snack-name.js";
import { drawFatLetters } from "./crate-stamp.js";
import { LOCKED_LOOK, lookRound, lookFill } from "./locked-look.js";
import { NAMED_GLOW } from "./named-glow.js";
import { drawSquatchHead } from "./squatch-art.js";
import { drawRobot } from "./loading-bay-art.js";
import { ROBOT_SIZE } from "./loading-bay-place.js";

const INK = "#1e2430",
  TAU = Math.PI * 2,
  FUR = "#6b4428";
function pRect(ctx, x, y, w, h, r, fill, line, lw = 3) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  fill && ((ctx.fillStyle = fill), ctx.fill());
  line && ((ctx.lineWidth = lw), (ctx.strokeStyle = line), ctx.stroke());
}
function pDisc(ctx, x, y, r, fill, line, lw = 3) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  fill && ((ctx.fillStyle = fill), ctx.fill());
  line && ((ctx.lineWidth = lw), (ctx.strokeStyle = line), ctx.stroke());
}
function pWords(ctx, t, x, y, size, color = INK, weight = 900, align = "center", fontFace = "system-ui, -apple-system, sans-serif") {
  ctx.font = `${weight} ${size}px ${fontFace}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
}
const EV_CRAYON_FONT = '"Comic Sans MS", "Chalkboard SE", system-ui, sans-serif';

// ---------- 38a: Jupiter's big red storm ----------
/** The hall's big window in game positions (the locked hall v2 picture's window, picture 47 to 828 by 95 to 298). */
export const HALL_WINDOW = Object.freeze({ x0: 35, y0: 73, x1: 621, y1: 230 });
/**
 * Jupiter slides into the window and its big red storm rolls past: `k` 0 (not there) to 1 (the storm in the middle),
 * `t` the time (the bands turn). Drawn over the window only. Returns where the storm's middle is.
 */
export function drawJupiterStorm(ctx, k, t) {
  const W = HALL_WINDOW,
    q = Math.max(0, Math.min(1, k)),
    e = q * q * (3 - 2 * q);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(W.x0 + 2, W.y0 + 2, W.x1 - W.x0 - 4, W.y1 - W.y0 - 4, [4, 22, 22, 4]);
  ctx.clip();
  // the planet's striped body fills the window from the right as it comes
  const left = W.x1 + 40 - e * (W.x1 - W.x0 + 120);
  const bands = ["#e9c89a", "#c98a52", "#f1dcb8", "#b8653a", "#e8c08e", "#c47a46", "#f0d6ae"];
  const bh = (W.y1 - W.y0) / bands.length;
  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    for (let x = left; x <= W.x1 + 8; x += 12) ctx.lineTo(x, W.y0 + i * bh + Math.sin(x / 40 + i + t * 0.3) * 4);
    for (let x = W.x1 + 8; x >= left; x -= 12) ctx.lineTo(x, W.y0 + (i + 1) * bh + Math.sin(x / 40 + i + 1 + t * 0.3) * 4 + 1);
    ctx.closePath();
    ctx.fill();
  });
  // the edge of the planet, curved
  ctx.beginPath();
  ctx.ellipse(left + 260, (W.y0 + W.y1) / 2, 260, 190, 0, Math.PI * 0.62, Math.PI * 1.38);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(90,40,20,.5)";
  ctx.stroke();
  // the big red storm, a swirling oval, turning
  const cx = left + 220,
    cy = W.y0 + (W.y1 - W.y0) * 0.58;
  for (let i = 5; i >= 0; i--) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34 + i * 16, 18 + i * 9, Math.sin(t * 0.6 + i) * 0.05, 0, TAU);
    ctx.fillStyle = ["#7a1a12", "#9d2418", "#bf3322", "#d9482e", "#e8673e", "#f08a58"][i];
    ctx.fill();
  }
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) {
    const a0 = t * 1.2 + i * 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 30 + i * 18, 15 + i * 10, 0, a0, a0 + 2.2);
    ctx.strokeStyle = "rgba(255,220,190,.7)";
    ctx.stroke();
  }
  ctx.restore();
  return { x: cx, y: cy };
}
/** The storm's red glow over the whole hall (`k` how far it has come). */
export function drawStormGlow(ctx, k) {
  ctx.save();
  ctx.globalAlpha = 0.16 * Math.max(0, Math.min(1, k));
  ctx.fillStyle = "#e5333d";
  ctx.fillRect(-2000, -2000, 6000, 5000);
  ctx.restore();
}

// ---------- 38b: the bin behind the counter ----------
export function drawCounterBin(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-16, -34);
  ctx.lineTo(16, -34);
  ctx.lineTo(12, 0);
  ctx.lineTo(-12, 0);
  ctx.closePath();
  ctx.fillStyle = "#8a93a6";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  pRect(ctx, -19, -38, 38, 6, 2, "#a7b0c2", INK, 2.5);
  ctx.restore();
}
// ---------- 39: the brochure's picture parts ----------
/**
 * Where the two things on the stand's counter sit on the brochure's front, as fractions of its box (evening-art.js
 * drawBrochure): the cake box stamped with his family's name, and the cake cut open.
 */
export const BROCHURE_PARTS = Object.freeze({
  box: Object.freeze({ fx: 0.36, fy: 0.56, fw: 0.42, fh: 0.13 }),
  cake: Object.freeze({ fx: 0.74, fy: 0.56, fr: 0.13 }),
});
/**
 * The things on the stand's counter, drawn over the brochure's front (x, y, w, h): the cake box stamped with his
 * family's name (snack-name.js FAMILY) in fat red letters, and the cake cut open with its red middle (`fizz` 0 to 1:
 * little sparks). `small`: the box's letters are a red bar (too small to read in a paw).
 */
export function drawBrochureExtras(ctx, x, y, w, h, fizz = 0, t = 0, small = false) {
  const B = BROCHURE_PARTS.box,
    bx = x + w * (B.fx - B.fw / 2),
    by = y + h * (B.fy - B.fh / 2),
    bw = w * B.fw,
    bh = h * B.fh;
  pRect(ctx, bx, by, bw, bh, 3, "#f6e7c8", INK, Math.max(1.2, w * 0.006));
  if (small) {
    ctx.fillStyle = "#c6261e";
    ctx.fillRect(bx + bw * 0.12, by + bh * 0.35, bw * 0.76, bh * 0.3);
  } else {
    const size = bh * 0.5;
    ctx.save();
    ctx.font = `900 ${size}px "Arial Black", Impact, system-ui, sans-serif`;
    const tw = ctx.measureText(FAMILY.NAME).width,
      sk = Math.min(1, (bw * 0.9) / tw);
    ctx.translate(bx + bw / 2 - (tw * sk) / 2, by + bh * 0.7);
    ctx.scale(sk, 1);
    drawFatLetters(ctx, FAMILY.NAME, 0, 0, size);
    ctx.restore();
  }
  // the cut-open cake, seen from the side: a round chocolate cake with a slice cut out at the front, its two cut faces
  // showing chocolate on top, sponge, and the red middle; `fizz` its little star sparks. Final art, Brian's yes 2026-11-27
  // (round 8).
  const C = BROCHURE_PARTS.cake,
    cx = x + w * C.fx,
    r = w * C.fr * 0.86,
    ry = r * 0.42,
    H = r * 0.85,
    cy = y + h * C.fy - H * 0.35,
    lw = Math.max(1.2, w * 0.006);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  // the side, then the top
  ctx.beginPath();
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx - r, cy + H);
  ctx.ellipse(cx, cy + H, r, ry, 0, Math.PI, 0, true);
  ctx.lineTo(cx + r, cy);
  ctx.closePath();
  ctx.fillStyle = "#5e3820";
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, ry, 0, 0, TAU);
  ctx.fillStyle = "#8a5228";
  ctx.fill();
  ctx.stroke();
  // the two cut faces of the missing slice: chocolate, sponge, the red middle, sponge
  const face = (ax, ay, bx, by, shade) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx, by + H);
    ctx.lineTo(ax, ay + H);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    for (const [v0, v1, col] of [[0, 0.18, "#7a4422"], [0.18, 0.45, shade], [0.45, 0.68, "#e0303a"], [0.68, 1.01, shade]]) {
      ctx.beginPath();
      ctx.moveTo(ax, ay + H * v0);
      ctx.lineTo(bx, by + H * v0);
      ctx.lineTo(bx, by + H * v1);
      ctx.lineTo(ax, ay + H * v1);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }
    ctx.restore();
    ctx.stroke();
    ctx.restore();
  };
  face(cx, cy, cx - r * 0.42, cy + ry * 0.9, "#c98b4a");
  face(cx, cy, cx + r * 0.5, cy + ry * 0.87, "#dba274");
  // a white icing squiggle across the top
  if (!small) {
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const u = i / 16,
        px = cx - r * 0.85 + r * 0.6 * u;
      ctx.lineTo(px, cy - ry * 0.1 + Math.sin(u * TAU * 1.5) * ry * 0.3);
    }
    ctx.strokeStyle = "#fffaf0";
    ctx.lineWidth = lw * 1.5;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.restore();
  if (fizz > 0)
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + t * 3,
        d = r * (1 + 0.5 * ((t * 2 + i * 0.3) % 1)),
        sx = cx + Math.cos(a) * d,
        sy = cy + Math.sin(a) * d,
        k = Math.max(1.5, w * 0.012);
      ctx.save();
      ctx.globalAlpha = fizz;
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath();
      ctx.moveTo(sx, sy - k * 1.6);
      ctx.lineTo(sx + k * 0.45, sy - k * 0.45);
      ctx.lineTo(sx + k * 1.6, sy);
      ctx.lineTo(sx + k * 0.45, sy + k * 0.45);
      ctx.lineTo(sx, sy + k * 1.6);
      ctx.lineTo(sx - k * 0.45, sy + k * 0.45);
      ctx.lineTo(sx - k * 1.6, sy);
      ctx.lineTo(sx - k * 0.45, sy - k * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
}

// ---------- 39b: the Guardians' box, this week's cake, the chart ----------
/** The little box from the Guardians (its paper tag hangs off it, scribbled: the tag's words are beat 28's), `open` 0 to 1. */
export function drawGuardiansBox(ctx, x, y, s = 1, open = 0, cake = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  pRect(ctx, -22, -26, 44, 26, 3, "#e9d3a8", INK, 2.5);
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(0, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#e5533d";
  ctx.stroke();
  // the lid, tipping back as it opens
  ctx.save();
  ctx.translate(-22, -26);
  ctx.rotate(-open * 1.9);
  pRect(ctx, 0, -6, 44, 7, 2, "#f2e0bc", INK, 2.5);
  ctx.restore();
  if (open > 0.5 && cake) {
    pDisc(ctx, 0, -28, 9, "#f0c94a", INK, 2);
    pDisc(ctx, 0, -28, 4, "#fff3c4");
  }
  // the tag on a string
  ctx.beginPath();
  ctx.moveTo(18, -20);
  ctx.lineTo(30, -8);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  pRect(ctx, 26, -10, 20, 13, 2, "#fffdf2", INK, 1.5);
  ctx.fillStyle = "#3478f6";
  ctx.fillRect(29, -6, 13, 1.6);
  ctx.fillRect(29, -2, 9, 1.6);
  ctx.restore();
}
/** This week's cake in his paw, bitten (`bite` 0 to 1: the bite's size). */
export function drawWeekCake(ctx, x, y, r, bite = 0) {
  ctx.save();
  pDisc(ctx, x, y, r, "#f0c94a", INK, 2);
  pDisc(ctx, x, y, r * 0.45, "#fff3c4");
  if (bite > 0) {
    ctx.globalCompositeOperation = "destination-out";
    for (const [dx, dy] of [[0.7, -0.5], [0.95, 0], [0.7, 0.5]]) pDisc(ctx, x + dx * r, y + dy * r, r * 0.38 * bite, "#000");
  }
  ctx.restore();
}
// ---------- 41 and 42b: the thought pictures ----------
/**
 * One small wordless picture inside a thought cloud (x, y the middle, s the size, about 100 units across): "mopping"
 * (Mops mopping, they need him), "robots" (robots mopping, Mops with nothing to do), "ship" (the two of them on a ship,
 * a red dot ahead), "form" (the pink form in the bin, its empty box glowing), "go" (robots mopping, and the two flying
 * to the red dot: MARK · box), "stay" (Mops mopping, Squatch peeking out of the home door: PUT BACK · bin).
 * `mops(ctx, x, y, scale, opts)` draws Mops (the engine's); `glow` 0 to 1 the form's box.
 */
export function drawIdeaPicture(ctx, id, x, y, s, mops, t = 0, glow = 0) {
  ctx.save();
  ctx.translate(x, y);
  const k = s / 100;
  ctx.scale(k, k);
  const floor = () => pRect(ctx, -50, 22, 100, 18, 3, "#d9d4c8", null);
  // the game's own robot (loading-bay-art.js drawRobot), small; the art audit 2026-11-28: one look everywhere
  const smallRobot = (rx, ry) => {
    drawRobot(ctx, rx, ry - 2, 0, 30 / ROBOT_SIZE.h);
    ctx.beginPath();
    ctx.moveTo(rx + 6, ry - 8);
    ctx.lineTo(rx + 16, ry + 4);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#c0c6d4";
    ctx.stroke();
  };
  // his own head (squatch-art.js): one Squatch look everywhere (round 9)
  const sqFace = (fx, fy, r) => drawSquatchHead(ctx, fx, fy, r);
  const ship = (sx, sy) => {
    pRect(ctx, sx - 26, sy - 10, 52, 20, 10, "#dfe4ee", INK, 2);
    pDisc(ctx, sx - 8, sy, 4, "#7fb6ff", INK, 1.2);
    pDisc(ctx, sx + 6, sy, 4, "#7fb6ff", INK, 1.2);
    ctx.beginPath();
    ctx.moveTo(sx - 26, sy);
    ctx.lineTo(sx - 38, sy - 6);
    ctx.lineTo(sx - 38, sy + 6);
    ctx.closePath();
    ctx.fillStyle = "#ffb347";
    ctx.fill();
  };
  if (id === "mopping" || id === "stay") {
    floor();
    mops && mops(ctx, id === "stay" ? 14 : 0, 30, 0.85, { f: Math.sin(t * 6) > 0 ? 1 : -1, walk: t * 3 });
    if (id === "stay") {
      pRect(ctx, -46, -40, 22, 62, 2, "#c9a77c", INK, 2);
      sqFace(-30, -6, 8);
    }
  } else if (id === "robots" || id === "go") {
    floor();
    smallRobot(-24 + Math.sin(t * 3) * 4, 30);
    smallRobot(18 + Math.cos(t * 3) * 4, 30);
    if (id === "robots") mops && mops(ctx, 40, 30, 0.6, { f: -1 });
    if (id === "go") {
      ship(-6, -26);
      pDisc(ctx, 40, -34, 7, "#e0303a", INK, 1.5);
      sqFace(-14, -40, 5);
    }
  } else if (id === "ship") {
    for (let i = 0; i < 10; i++) pDisc(ctx, -46 + ((i * 37) % 92), -36 + ((i * 23) % 70), 1.4, "#ffffff");
    pDisc(ctx, 38, -20, 8, "#e0303a", INK, 1.5);
    ship(-8, 6);
    sqFace(-16, -10, 6);
    pDisc(ctx, 2, -12, 6, "#ffffff", INK, 1.5);
  } else if (id === "form") {
    ctx.beginPath();
    ctx.moveTo(-20, -4);
    ctx.lineTo(20, -4);
    ctx.lineTo(15, 34);
    ctx.lineTo(-15, 34);
    ctx.closePath();
    ctx.fillStyle = "#8a93a6";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.save();
    ctx.translate(-4, -16);
    ctx.rotate(-0.2);
    pRect(ctx, -14, -18, 28, 36, 2, "#ff9ec4", INK, 2);
    pRect(ctx, -6, -6, 12, 12, 1, "#ffffff", INK, 1.5);
    if (glow > 0) {
      ctx.globalAlpha = glow;
      // (the form's box in the thought is to see, not a place to act: white, not yellow; Brian 2026-11-28, two kinds of light: "a soft white glow for things")
      pRect(ctx, -9, -9, 18, 18, 2, null, NAMED_GLOW.color, 3);
    }
    ctx.restore();
  }
  ctx.restore();
}
/**
 * A thought: one classic thought bubble, a smooth white oval with three small circles going down to (tx, ty); middle
 * (cx, cy), size (w, h). (Round 9, fix 44, Brian 2026-11-28: "I just really don't like the bubbles. They read almost
 * like gears": the ring of puffs is gone.)
 */
export function drawEveningThought(ctx, cx, cy, w, h, tx, ty, a = 1) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w / 2 + 2, h / 2 + 2, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  // the trail
  const bottom = { x: cx + (tx - cx) * 0.2, y: cy + h / 2 + 4 };
  [9, 6, 4].forEach((r, i) => {
    const u = (i + 1) / 4;
    pDisc(ctx, bottom.x + (tx - bottom.x) * u, bottom.y + (ty - bottom.y) * u, r, "#ffffff", INK, 2);
  });
  ctx.restore();
}

/**
 * A choice's picture: a plain card (rounded, white, the rooms' ink round it) sitting on its button, no trail (fix 44:
 * the choice clouds read like gears and like thoughts; a choice is a picture to pick, not a thought).
 */
export function drawPictureCard(ctx, cx, cy, w, h, a = 1) {
  ctx.save();
  ctx.globalAlpha = a;
  pRect(ctx, cx - w / 2, cy - h / 2, w, h, 14, "#ffffff", INK, 3);
  ctx.restore();
}

// ---------- 42b: the don't-send ending ----------
/**
 * Years later, the same little room: Mops's beard grey, Squatch huge and grey at the muzzle, still peeking round the
 * door under the yellowed STAY IN HERE poster. In (x, y, w, h). `mops` draws Mops.
 */
export function drawYearsLater(ctx, x, y, w, h, mops, poster) {
  ctx.save();
  pRect(ctx, x, y, w, h, 10, "#efe6d2", INK, 4);
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = "#e2d8c0";
  ctx.fillRect(x, y + h * 0.62, w, h * 0.38);
  // the yellowed poster
  pRect(ctx, x + w * 0.62, y + h * 0.14, w * 0.28, h * 0.26, 3, "#f3e3a2", INK, 2.5);
  if (poster) {
    const words = poster.split(" "),
      half = Math.ceil(words.length / 2);
    pWords(ctx, words.slice(0, half).join(" "), x + w * 0.76, y + h * 0.21, Math.round(w * 0.042), "#c84a2e", 900);
    pWords(ctx, words.slice(half).join(" "), x + w * 0.76, y + h * 0.31, Math.round(w * 0.042), "#c84a2e", 900);
  }
  // the door, and Squatch, huge, peeking round it, his muzzle grey
  pRect(ctx, x + w * 0.62, y + h * 0.42, w * 0.3, h * 0.5, 3, "#c9a77c", INK, 3);
  const fx = x + w * 0.6,
    fy = y + h * 0.56,
    r = w * 0.1;
  // (his own head, greyed: one Squatch look everywhere, round 9)
  drawSquatchHead(ctx, fx, fy, r, { grey: true });
  // Mops, old, mopping: grey all over (his beard grey)
  ctx.save();
  ctx.filter = "grayscale(1) brightness(1.08)";
  mops && mops(ctx, x + w * 0.3, y + h * 0.86, w / 260, { f: 1 });
  ctx.restore();
  ctx.restore();
}

// ---------- 42c: the crate by the big wall vent ----------
/** The crate under the loading bay's big wall vent (a hiding place): its box in game positions. */
// (round 7, q: 125: beside the floor vent, evening-place.js EV_BAY.crate.box)
export const BAY_CRATE = Object.freeze({ x0: 268, x1: 332, y0: 500, y1: 552 });
/**
 * The crate beside the floor vent, drawn the way the locked bay draws its crates (delivery_room.py _crate: the crate's
 * wood with two plank lines and a middle seam in the darker wood, a nail at each corner, the rooms' ink round it), with
 * a little shadow under it, then the night picture's own blue-grey dimming laid over it (apply_night, 20,24,60 at 120 of
 * 255), so it sits in the dark room like everything painted there. Final art, Brian's yes 2026-11-27 (round 8).
 */
export function drawVentCrate(ctx, night = true) {
  const B = BAY_CRATE,
    L = LOCKED_LOOK,
    w = B.x1 - B.x0,
    h = B.y1 - B.y0;
  ctx.save();
  ctx.fillStyle = "rgba(34,36,44,0.18)";
  ctx.beginPath();
  ctx.ellipse((B.x0 + B.x1) / 2, B.y1 + 1, w * 0.56, 5, 0, 0, TAU);
  ctx.fill();
  lookRound(ctx, B.x0, B.y0, w, h, 4.5);
  lookFill(ctx, L.crate, 3);
  ctx.lineCap = "round";
  ctx.strokeStyle = L.crateDark;
  ctx.lineWidth = 2.3;
  for (const v of [1 / 3, 2 / 3]) (ctx.beginPath(), ctx.moveTo(B.x0 + 3, B.y0 + h * v), ctx.lineTo(B.x1 - 3, B.y0 + h * v), ctx.stroke());
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(B.x0 + w / 2, B.y0 + 3);
  ctx.lineTo(B.x0 + w / 2, B.y1 - 3);
  ctx.stroke();
  for (const [nx, ny] of [[B.x0 + 6, B.y0 + 6], [B.x1 - 6, B.y0 + 6], [B.x0 + 6, B.y1 - 6], [B.x1 - 6, B.y1 - 6]]) {
    ctx.beginPath();
    ctx.arc(nx, ny, 2.3, 0, TAU);
    lookFill(ctx, L.wood, 1.4);
  }
  if (night) {
    lookRound(ctx, B.x0 - 2, B.y0 - 2, w + 4, h + 4, 5);
    ctx.fillStyle = "rgba(20,24,60,0.47)";
    ctx.fill();
  }
  ctx.restore();
}
