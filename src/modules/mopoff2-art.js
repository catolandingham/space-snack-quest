/**
 * Drawing for the swipe-to-clean Mop-Off (mopoff2-rules.js has the rules). One big clean floor of shiny tiles in the bay
 * floor's cool grey-blue, a painted white and blue Stormtop star split by a painted line (ROBOTS left, MOPS right), and over all
 * of it the grime, drawn pixel by pixel from the rules' buffers, so the clean path has a hard edge exactly under the
 * finger. The robots are three mop heads (a placeholder drawing, no robot bodies); Mops is only his beard under the finger,
 * the same shape his drawing uses (src/game/60-frame-draw.js, the beard path), enlarged.
 * Nothing here is yellow. Every number is a PLACEHOLDER for Brian.
 */
import { WASH, washBuf, washTakeBox, washTileBox } from "./mopoff2-rules.js";
import { escapeWords } from "./escape-lines.js";

const WGA = WASH;
const WASH_INK_A = "#1e2430",
  NAVY = "#17306b",
  BLUE = "#2f6fd8",
  RED = "#ff3b30";
const WASH_TAU = Math.PI * 2;
export const WASH_ART = Object.freeze({
  crew: 112, // room under the board for Mops and the robots
  robotK: 1.1,
  mopsK: 1.25,
  gap: 10, // the clear gap between the board and them
  top: 124, // the page's HUD (the clock and the two scores) over this much of a tall screen
  star: Object.freeze({ x: 196, y: 372, R: 168, r: 70 }),
  brush: Object.freeze({ s: 5.4 }), // the beard's drawing units to field units
  tile: 49,
});
const A = WASH_ART;

/** Where the field sits on a w by h screen: { x, y, k } (k: screen px per field unit), and the HUD's height. */
export function washLayout(w, h) {
  const top = Math.min(A.top, Math.round(h * 0.16)),
    crew = Math.round(Math.min(A.crew, h * 0.14)),
    k = Math.min(w / WGA.W, (h - top - crew) / WGA.H),
    fw = WGA.W * k,
    fh = WGA.H * k,
    y = top + Math.max(0, (h - top - crew - fh) / 2);
  // the crew (Mops under his half, the robots under theirs) below the board, with a gap
  return { x: (w - fw) / 2, y, k, top, fw, fh, crewTop: y + fh + A.gap, crewH: Math.max(40, h - (y + fh + A.gap)), bottom: y + fh };
}
/** Screen point to field units. */
export const washToField = (w, h, x, y) => {
  const L = washLayout(w, h);
  return { x: (x - L.x) / L.k, y: (y - L.y) / L.k };
};

// ---------- the clean floor (built once, drawn at twice its size so it stays crisp) ----------
let floorCv = null;
function floorImage() {
  if (floorCv) return floorCv;
  const sc = 2,
    cv = Object.assign(document.createElement("canvas"), { width: WGA.W * sc, height: WGA.H * sc }),
    c = cv.getContext("2d");
  c.scale(sc, sc);
  const T = A.tile;
  // tiles: grey-blue, two tints, a bevel, a slate grout line
  for (let j = 0; j * T < WGA.H; j++)
    for (let i = 0; i * T < WGA.W; i++) {
      const x = i * T,
        y = j * T,
        g = c.createLinearGradient(x, y, x + T, y + T);
      const warm = (i + j) % 2;
      g.addColorStop(0, warm ? "#e4ebf4" : "#eaf0f8");
      g.addColorStop(1, warm ? "#d3dded" : "#dae3f0");
      c.fillStyle = g;
      c.fillRect(x, y, T, T);
      // the glossy edge: light on the top and left, shade on the bottom and right
      c.fillStyle = "rgba(255,255,255,.75)";
      c.fillRect(x + 1.5, y + 1.5, T - 3, 2);
      c.fillRect(x + 1.5, y + 1.5, 2, T - 3);
      c.fillStyle = "rgba(120,126,146,.28)";
      c.fillRect(x + 1.5, y + T - 4, T - 3, 2.5);
      c.fillRect(x + T - 4, y + 1.5, 2.5, T - 3);
      // a bright shine in one corner of each tile
      const sh = c.createLinearGradient(x, y, x + T * 0.7, y + T * 0.7);
      sh.addColorStop(0, "rgba(255,255,255,.55)");
      sh.addColorStop(0.5, "rgba(255,255,255,.1)");
      sh.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = sh;
      c.beginPath();
      c.moveTo(x + 4, y + 4);
      c.lineTo(x + T * 0.62, y + 4);
      c.lineTo(x + 4, y + T * 0.62);
      c.closePath();
      c.fill();
    }
  c.strokeStyle = "#8d96ad";
  c.lineWidth = 3;
  for (let i = 0; i * T <= WGA.W; i++) (c.beginPath(), c.moveTo(i * T, 0), c.lineTo(i * T, WGA.H), c.stroke());
  for (let j = 0; j * T <= WGA.H; j++) (c.beginPath(), c.moveTo(0, j * T), c.lineTo(WGA.W, j * T), c.stroke());
  // long soft glare bands across the whole floor: it is wet-shiny, not carpet
  for (const [x0, w] of [[40, 38], [170, 20], [300, 52]]) {
    const gl = c.createLinearGradient(x0, 0, x0 + w, 0);
    gl.addColorStop(0, "rgba(255,255,255,0)");
    gl.addColorStop(0.5, "rgba(255,255,255,.26)");
    gl.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = gl;
    c.beginPath();
    c.moveTo(x0 + 150, 0);
    c.lineTo(x0 + 150 + w, 0);
    c.lineTo(x0 - 250 + w, WGA.H);
    c.lineTo(x0 - 250, WGA.H);
    c.closePath();
    c.fill();
  }
  // the painted Stormtop star: blue, with a white star inside, outlined
  const S = A.star;
  const star = (R, r, rot = -Math.PI / 2) => {
    c.beginPath();
    for (let q = 0; q < 10; q++) {
      const rr = q % 2 ? r : R,
        a = rot + (q * Math.PI) / 5;
      c.lineTo(S.x + Math.cos(a) * rr, S.y + Math.sin(a) * rr);
    }
    c.closePath();
  };
  c.lineJoin = "round";
  star(S.R, S.r);
  c.fillStyle = BLUE;
  c.fill();
  c.lineWidth = 9;
  c.strokeStyle = NAVY;
  c.stroke();
  star(S.R * 0.66, S.r * 0.66);
  c.fillStyle = "#ffffff";
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = "#cfe0fa";
  c.stroke();
  // the painted line down the middle
  c.fillStyle = NAVY;
  c.fillRect(WGA.line - 8, 0, 16, WGA.H);
  c.fillStyle = "#ffffff";
  c.fillRect(WGA.line - 5, 0, 10, WGA.H);
  floorCv = cv;
  return cv;
}

// The two sides' words, drawn over the grime so nothing covers them.
function washWords(ctx) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 38px system-ui, -apple-system, sans-serif";
  ctx.lineWidth = 8;
  ctx.lineJoin = "round";
  for (const [s, x] of [[escapeWords("score-robots"), WGA.line / 2], [escapeWords("score-mops"), WGA.line + (WGA.W - WGA.line) / 2]]) {
    ctx.strokeStyle = "#ffffff";
    ctx.strokeText(s, x, 40);
    ctx.fillStyle = NAVY;
    ctx.fillText(s, x, 40);
  }
  ctx.restore();
}

// ---------- the grime (one canvas a round, its pixels from the rules' buffers) ----------
const WASH_GRIME = new WeakMap();
function grimeFor(S) {
  let g = WASH_GRIME.get(S);
  if (g && g.id === S.id) return g;
  const cv = Object.assign(document.createElement("canvas"), { width: WGA.W, height: WGA.H }),
    ctx = cv.getContext("2d");
  g = { id: S.id, cv, ctx, img: ctx.createImageData(WGA.W, WGA.H) };
  WASH_GRIME.set(S, g);
  paintGrime(S, g, 0, 0, WGA.W, WGA.H);
  g.ctx.putImageData(g.img, 0, 0);
  return g;
}
function paintGrime(S, g, x0, y0, x1, y1) {
  const B = washBuf(S);
  if (!B) return;
  const d = g.img.data;
  x0 = Math.max(0, x0 - 1);
  y0 = Math.max(0, y0 - 1);
  x1 = Math.min(WGA.W, x1 + 1);
  y1 = Math.min(WGA.H, y1 + 1);
  for (let j = y0; j < y1; j++)
    for (let i = x0; i < x1; i++) {
      const u = j * WGA.W + i,
        o = u * 4,
        n = B.dirt[u];
      if (!n) {
        d[o + 3] = 0;
        continue;
      }
      const sh = B.shade[u],
        kd = B.kind[u];
      let r, gg, b, a;
      if (kd === 0) {
        // mud: brown, with the darker blotches
        r = 60 + sh * 0.38;
        gg = 41 + sh * 0.28;
        b = 24 + sh * 0.18;
        a = 255;
      } else if (kd === 1) {
        // dust: pale grey-tan, thick (2) or thin (1)
        r = 168 + sh * 0.12;
        gg = 156 + sh * 0.11;
        b = 138 + sh * 0.1;
        a = n > 1 ? 238 : 135;
      } else if (sh === 255) {
        // a fizz bubble on the soda, a shine on the gum
        [r, gg, b] = kd === 3 ? [255, 226, 240] : [232, 214, 252];
        a = n > 2 ? 255 : n > 1 ? 205 : 130;
      } else {
        // grape soda (purple) or bubble gum (pink), thinner (lighter) with each pass
        const f = 0.8 + (sh / 250) * 0.3;
        [r, gg, b, a] =
          kd === 3
            ? n > 2 ? [232 * f, 84 * f, 156 * f, 255] : n > 1 ? [242 * f, 134 * f, 186 * f, 196] : [248 * f, 186 * f, 214 * f, 112]
            : n > 2 ? [112 * f, 50 * f, 168 * f, 255] : n > 1 ? [146 * f, 88 * f, 198 * f, 196] : [190 * f, 150 * f, 226 * f, 112];
      }
      // a darker lip where the grime meets clean floor: a thick layer with a hard edge
      if (kd < 2 || n > 1) {
        const ed = (i > 0 && !B.dirt[u - 1]) || (i < WGA.W - 1 && !B.dirt[u + 1]) || (j > 0 && !B.dirt[u - WGA.W]) || (j < WGA.H - 1 && !B.dirt[u + WGA.W]);
        if (ed) ((r *= 0.74), (gg *= 0.74), (b *= 0.74));
      }
      d[o] = r;
      d[o + 1] = gg;
      d[o + 2] = b;
      d[o + 3] = a;
    }
}

// ---------- the brush: Mops's own beard ----------
// The beard path of his drawing (60-frame-draw.js: from his chin down to the ragged end), in his own units, with no
// sweep. Drawn enlarged, with the upper part cut off so only the fluffy ragged end shows: white, with the grey hairs.
function drawBeardBrush(ctx, x, y, s, press) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s * (1 - 0.06 * press));
  ctx.translate(-18.5, 6); // (the beard's middle, and its ragged end a little below the finger)
  ctx.beginPath();
  ctx.roundRect(10.5, -14.5, 16, 23, 6);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(14.5, -25);
  ctx.quadraticCurveTo(12.5, -12, 14, -2);
  ctx.lineTo(15, 1);
  ctx.lineTo(16.5, -2.5);
  ctx.lineTo(18, 1.5);
  ctx.lineTo(19.5, -2);
  ctx.lineTo(21, 1);
  ctx.lineTo(22.5, -3);
  ctx.quadraticCurveTo(25, -13, 23.5, -25);
  ctx.closePath();
  ctx.fillStyle = "#f4f5f8";
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = WASH_INK_A;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.strokeStyle = "#c9ced8";
  ctx.lineWidth = 0.8;
  for (const [x0, x1] of [[17, 17.5], [20.5, 20]]) (ctx.beginPath(), ctx.moveTo(x0, -18), ctx.lineTo(x1, -5), ctx.stroke());
  ctx.restore();
}

// ---------- everything, one frame ----------
/**
 * Draws the whole thing but the page's HUD. `t` is the view's clock. Returns what it drew, for the tests.
 */
export function drawWash(ctx, S, w, h, t, art = {}) {
  const L = washLayout(w, h),
    out = {};
  ctx.save();
  ctx.fillStyle = "#1d2740";
  ctx.fillRect(0, 0, w, h);
  ctx.translate(L.x, L.y);
  ctx.scale(L.k, L.k);
  ctx.beginPath();
  ctx.roundRect(0, 0, WGA.W, WGA.H, 14);
  ctx.clip();
  ctx.drawImage(floorImage(), 0, 0, WGA.W, WGA.H);
  const g = grimeFor(S),
    box = washTakeBox(S);
  if (box) {
    paintGrime(S, g, box.x0, box.y0, box.x1, box.y1);
    g.ctx.putImageData(g.img, 0, 0, Math.max(0, box.x0 - 1), Math.max(0, box.y0 - 1), Math.min(WGA.W, box.x1 + 2) - Math.max(0, box.x0 - 1), Math.min(WGA.H, box.y1 + 2) - Math.max(0, box.y0 - 1));
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(g.cv, 0, 0);
  ctx.imageSmoothingEnabled = true;
  washWords(ctx);
  // a tile of Mops's side that has just gone fully clean flashes white once
  S.tiles.forEach((T, i) => {
    if (T.flash < 0) return;
    const b = washTileBox(i),
      k = 1 - T.flash / 0.5;
    ctx.fillStyle = `rgba(255,255,255,${0.85 * k})`;
    ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    for (let q = 0; q < 5; q++) washTwinkle(ctx, b.x0 + 18 + ((q * 37 + i * 11) % (b.x1 - b.x0 - 36)), b.y0 + 24 + ((q * 61 + i * 23) % (b.y1 - b.y0 - 48)) - T.flash * 30, 12 * k + 3, k);
  });
  // the whole of Mops's half clean: it sparkles
  if (S.starAt != null) for (let q = 0; q < 9; q++) washTwinkle(ctx, WGA.line + 18 + ((q * 53 + 7) % (WGA.W - WGA.line - 36)), 30 + ((q * 97 + 41) % (WGA.H - 60)), 6 + 4 * Math.abs(Math.sin(t * 3 + q * 1.7)), 0.55 + 0.4 * Math.sin(t * 4 + q));
  // the robots' leftovers blink red twice when they are done: slime that is still there, dust in the corners
  out.blink = 0;
  if (S.robotsDoneAt != null) {
    const u = S.t - S.robotsDoneAt;
    for (const b0 of WGA.blinkAt)
      if (u >= b0 && u < b0 + 0.5) {
        out.blink = Math.sin(((u - b0) / 0.5) * Math.PI);
        redLeftovers(ctx, S, out.blink);
      }
  }
  // sparkles along the clean edge
  for (const p of S.sparks) washTwinkle(ctx, p.x + Math.cos(p.t * 9) * 6, p.y - p.t * 22, 8 * (1 - p.t / 0.6) + 3, 1 - p.t / 0.6);
  // the robots' three mop heads (their bodies are under the board)
  const list = [];
  S.robots.forEach((r, i) => list.push({ y: S.robotsDoneAt != null ? WGA.robotEnd : r.y, f: () => washDrawRobot(ctx, S, r, i) }));
  list.sort((a, b) => a.y - b.y).forEach((o) => o.f());
  // the chant, over the first robot
  out.chant = "";
  if (S.robotsDoneAt != null) {
    const u = S.t - S.robotsDoneAt;
    if (u >= WGA.chantAt && u < WGA.chantAt + 1.7) {
      out.chant = escapeWords("robot-done");
      washBubble(ctx, out.chant, S.robots[1].x, WGA.robotEnd - 84);
    }
  }
  // the beard under the finger
  if (S.brush && S.phase !== "over") (drawBeardBrush(ctx, S.brush.x, S.brush.y, A.brush.s, 1), (out.brush = true));
  for (const p of S.pops) washBigWord(ctx, "+2", p.x, p.y - p.t * 38, 38, Math.min(1, 2.4 - p.t * 1.7));
  out.pops = S.pops.length;
  ctx.restore();
  ctx.strokeStyle = WASH_INK_A;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(L.x, L.y, L.fw, L.fh, 14);
  ctx.stroke();
  out.crew = washCrew(ctx, S, L, art, t);
  out.phase = S.phase;
  out.layout = L;
  return out;
}
function redLeftovers(ctx, S, k) {
  const B = washBuf(S);
  if (!B) return;
  ctx.save();
  ctx.strokeStyle = `rgba(255,59,48,${0.35 + 0.65 * k})`;
  ctx.lineWidth = 6;
  S.spots.forEach((s) => {
    if (s.half !== 0 || s.left <= 0) return;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 36, 0, WASH_TAU);
    ctx.stroke();
  });
  for (const [cx, cy] of [[0, 0], [WGA.line, 0], [0, WGA.H], [WGA.line, WGA.H]]) {
    const sx = Math.min(WGA.line - 1, Math.max(0, cx + (cx ? -14 : 14))),
      sy = Math.min(WGA.H - 1, Math.max(0, cy + (cy ? -14 : 14)));
    if (!B.dirt[sy * WGA.W + sx]) continue;
    ctx.beginPath();
    ctx.arc(cx, cy, WGA.dustR + 4, cx ? Math.PI / 2 : 0, cx ? Math.PI * 1.5 : Math.PI / 2);
    ctx.stroke();
  }
  ctx.restore();
}
function washDrawRobot(ctx, S, r, i) {
  const done = S.robotsDoneAt != null,
    y = done ? WGA.robotEnd : r.y;
  ctx.save();
  const x = r.x,
    by = done ? -Math.abs(Math.sin(S.clock * 5 + i)) * 4 : 0;
  ctx.translate(x, y + by);
  // a mop head (placeholder drawing): a grey head with a fringe of strands; its handle runs down to the robot (washCrew)
  const w = WGA.robotR * 1.9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.roundRect(-w / 2, -16, w, 16, 7);
  ctx.fillStyle = "#b7bece";
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = WASH_INK_A;
  ctx.stroke();
  for (let q = 0; q < 8; q++) {
    const sx = -w / 2 + 4 + (q * (w - 8)) / 7;
    ctx.beginPath();
    ctx.moveTo(sx, -2);
    ctx.lineTo(sx + (q % 2 ? 2 : -2), 9);
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = "#c9cfdc";
    ctx.stroke();
  }
  ctx.restore();
}
// The crew below the board: Mops under his half, the three robots under theirs, drawn by the game's own drawing code
// (art.mops, art.robot: moved, scaled, never redrawn). Long handles run up from each robot to its mop head on the board,
// and a strand of his beard runs from Mops to the beard under his finger. Nobody stands on the board.
function washCrew(ctx, S, L, art, t) {
  const feet = L.y + L.fh + L.crewH - 10,
    mx = L.x + L.fw * 0.76,
    out = { top: L.crewTop, feet, mops: { x: mx }, robots: [] };
  const sx = (x) => L.x + x * L.k,
    sy = (y) => L.y + y * L.k;
  ctx.save();
  ctx.lineCap = "round";
  // the robots' mop handles, from the robot up to the head on the board
  S.robots.forEach((r, i) => {
    const rx = sx(WGA.robotLanes[i]),
      done = S.robotsDoneAt != null,
      head = done ? WGA.robotEnd : r.y;
    out.robots.push({ x: rx });
    if (S.phase === "ready" || S.phase === "intro" || head < -20) return;
    const hop = done ? -Math.abs(Math.sin(S.clock * 5 + i)) * 4 : 0;
    for (const [lw, c] of [[9, WASH_INK_A], [5, "#9aa2b4"]]) {
      ctx.beginPath();
      ctx.moveTo(rx, feet - 58 + hop);
      ctx.lineTo(rx, sy(head) - 6);
      ctx.lineWidth = lw;
      ctx.strokeStyle = c;
      ctx.stroke();
    }
  });
  // the beard strand from Mops to the beard under his finger
  if (S.brush && S.phase === "play") {
    const bx = sx(S.brush.x),
      by = sy(S.brush.y) + 22 * L.k;
    for (const [lw, c] of [[12, WASH_INK_A], [7.5, "#f4f5f8"]]) {
      ctx.beginPath();
      ctx.moveTo(mx - 8, feet - 44);
      ctx.quadraticCurveTo((mx + bx) / 2, Math.max(by, feet - 44) + 20, bx, by);
      ctx.lineWidth = lw;
      ctx.strokeStyle = c;
      ctx.stroke();
    }
  }
  ctx.restore();
  // the robots, then Mops (his own drawing faces the finger)
  S.robots.forEach((r, i) => {
    const hop = S.robotsDoneAt != null ? -Math.abs(Math.sin(S.clock * 5 + i)) * 5 : 0;
    art.robot && art.robot(ctx, sx(WGA.robotLanes[i]), feet + hop, A.robotK);
  });
  art.mops && art.mops(ctx, mx, feet, A.mopsK, { f: S.mops.f, walk: 0, headDown: false, sweep: S.brush ? Math.sin(t * 14) * 3 : 0, noBeard: false });
  return out;
}
function washTwinkle(ctx, x, y, s, a) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.translate(x, y);
  ctx.beginPath();
  for (let q = 0; q < 8; q++) {
    const r = q % 2 ? s * 0.35 : s;
    ctx.lineTo(Math.cos((q * WASH_TAU) / 8 - WASH_TAU / 4) * r, Math.sin((q * WASH_TAU) / 8 - WASH_TAU / 4) * r);
  }
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "rgba(47,111,216,.9)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}
function washBigWord(ctx, s, x, y, px, a) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.font = `900 ${px}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(4, px / 6);
  ctx.lineJoin = "round";
  ctx.strokeStyle = NAVY;
  ctx.fillStyle = "#ffffff";
  ctx.strokeText(s, x, y);
  ctx.fillText(s, x, y);
  ctx.restore();
}
function washBubble(ctx, s, x, y) {
  ctx.save();
  ctx.font = "900 24px system-ui, -apple-system, sans-serif";
  const tw = ctx.measureText(s).width + 28,
    bx = Math.max(6, Math.min(WGA.line - tw - 6, x - tw / 2)),
    by = Math.max(6, y - 40);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = WASH_INK_A;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw, 40, 12);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 8, by + 40);
  ctx.lineTo(x, by + 54);
  ctx.lineTo(x + 8, by + 40);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = WASH_INK_A;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s, bx + tw / 2, by + 21);
  ctx.restore();
}

/** The hint before the first swipe: a hand slides once across Mops's half, with a short trail (no words). Drawn in screen space. */
export function drawHint(ctx, w, h, t) {
  const L = washLayout(w, h),
    cyc = 3.4,
    p = (t % cyc) / 2.2;
  if (p > 1) return false;
  const e = p * p * (3 - 2 * p),
    fx = (x) => L.x + x * L.k,
    fy = (y) => L.y + y * L.k,
    x0 = 226,
    x1 = 362,
    y0 = 330,
    y1 = 330;
  const px = x0 + (x1 - x0) * e,
    py = y0 + (y1 - y0) * e;
  ctx.save();
  // the trail: white dashes where it has been
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,.85)";
  ctx.lineWidth = 12 * L.k;
  ctx.beginPath();
  ctx.moveTo(fx(x0), fy(y0));
  ctx.lineTo(fx(px), fy(py));
  ctx.stroke();
  ctx.strokeStyle = "rgba(47,111,216,.8)";
  ctx.lineWidth = 3 * L.k;
  ctx.stroke();
  // the hand
  const hx = fx(px),
    hy = fy(py),
    s = Math.max(0.9, L.k * 1.6);
  ctx.translate(hx, hy);
  ctx.scale(s, s);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = WASH_INK_A;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-6, -2, 12, 34, 6); // the finger, pointing up-left
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-14, 28, 32, 28, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  return true;
}
