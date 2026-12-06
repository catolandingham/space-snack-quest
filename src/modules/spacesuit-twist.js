/**
 * Twisted System still. The cap of the tower is the opening card's Stormtop
 * dome. The cylinder under it matches that dome. A stair wraps the outside.
 */
import { drawMiniOctopus, drawMiniSquatch, drawStormtop } from "./spacesuit-parkour-art.js";

const INK = "#1e2430";
const JUPITER = ["#ffe9c9", "#f2a65a", "#ffd9a8", "#e98a4a", "#ffe9c9", "#f2a65a"];

function viewOf(w, h) {
  const phone = h > w * 1.05;
  const controls = (phone ? 96 : 104) + 28;
  const ground = h - controls;
  const cx = w * 0.5;
  const rx = Math.min(w * 0.18, ground * 0.13);
  const domeR = rx * 0.98;
  const equator = ground * 0.3;
  const foot = ground * 0.86;
  const outer = rx * 2.05;
  const inner = rx * 1.02;
  return { w, h, phone, ground, cx, rx, domeR, equator, foot, outer, inner, rise: 20 };
}

function corner(v, i, rad) {
  const ang = i * 0.58;
  return {
    x: v.cx + Math.sin(ang) * rad,
    y: v.foot - i * v.rise + Math.cos(ang) * 10,
    ang,
    cos: Math.cos(ang),
  };
}

function drawStep(ctx, v, i) {
  const a = corner(v, i, v.outer);
  const b = corner(v, i + 1, v.outer);
  const c = corner(v, i + 1, v.inner);
  const d = corner(v, i, v.inner);
  const drop = v.rise - 2;
  quad(ctx, a, b, { x: b.x, y: b.y + drop }, { x: a.x, y: a.y + drop }, "#8b97a3");
  quad(ctx, a, b, c, d, i % 2 === 0 ? "#f7f8fb" : "#d5dde6");
}

function quad(ctx, a, b, c, d, color) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function drawJupiter(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const band = (2 * r) / JUPITER.length;
  JUPITER.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(cx - r, cy - r + i * band, r * 2, band + 1);
  });
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.35, cy + r * 0.22, r * 0.18, r * 0.09, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#e5533d";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function drawTower(ctx, v) {
  const top = v.equator;
  const bot = v.foot + v.rx * 0.15;
  const g = ctx.createLinearGradient(v.cx - v.rx, 0, v.cx + v.rx, 0);
  g.addColorStop(0, "#c5d4e8");
  g.addColorStop(0.42, "#f7fbff");
  g.addColorStop(1, "#d5e2f2");
  ctx.fillStyle = g;
  ctx.fillRect(v.cx - v.rx, top, v.rx * 2, bot - top);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(v.cx - v.rx, top, v.rx * 2, bot - top);
  const winW = v.domeR * (12 / 66);
  const winH = v.domeR * (14 / 66);
  const row = [438, 466, 494, 522].map((x) => (x - 480) / 66);
  for (let i = 0; i < 5; i++) {
    const y = top + v.domeR * 0.55 + i * (winH + 18);
    if (y > bot - winH - 8) break;
    for (const u of row) {
      const x = v.cx + u * v.domeR - winW / 2;
      ctx.fillStyle = "#ffcf33";
      ctx.fillRect(x, y, winW, winH);
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.strokeRect(x, y, winW, winH);
    }
  }
  drawStormtop(ctx, v.cx, v.equator, v.domeR, 0);
}

function drawRod(ctx, v, rod) {
  const mid = corner(v, rod.step, (v.inner + v.outer) / 2);
  const left = corner(v, rod.step, v.inner + 6);
  const right = corner(v, rod.step, v.outer - 4);
  const x = Math.min(left.x, right.x);
  const w = Math.abs(right.x - left.x);
  if (rod.kind === "low") {
    const h = 14;
    roundBar(ctx, x, mid.y - h, w, h, true);
    return;
  }
  const thick = 16;
  const y = mid.y - 86;
  ctx.beginPath();
  ctx.moveTo(v.cx + Math.sin(mid.ang) * (v.rx + 2), mid.y - 8);
  ctx.lineTo(v.cx + Math.sin(mid.ang) * (v.rx + 2), y + thick / 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.strokeStyle = "#c5ced6";
  ctx.lineWidth = 3;
  ctx.stroke();
  roundBar(ctx, x, y, w, thick, true);
}

function roundBar(ctx, x, y, w, h, stripes) {
  const r = h * 0.5;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(8, w), h, r);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, "#f7f8fb");
  g.addColorStop(0.45, "#9aa7b4");
  g.addColorStop(1, "#5c6b7a");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  if (!stripes) return;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(8, w), h, r);
  ctx.clip();
  for (let i = 0; i < w; i += 14) {
    ctx.fillStyle = i % 28 === 0 ? "#e5533d" : "rgba(247,248,251,0.0)";
    if (i % 28 === 0) ctx.fillRect(x + i, y, 7, h);
  }
  ctx.restore();
}

function drawButtons(ctx, v, glow) {
  const btn = v.phone ? 96 : 104;
  const margin = 16;
  const y = v.h - margin - btn;
  roundButton(ctx, { x: margin, y, w: btn, h: btn }, "DUCK", glow === "duck");
  roundButton(ctx, { x: v.w - margin - btn, y, w: btn, h: btn }, "JUMP", glow === "jump");
  const g = { x: margin, y: 8, w: 118, h: 48 };
  ctx.beginPath();
  ctx.roundRect(g.x, g.y, g.w, g.h, 16);
  ctx.fillStyle = "#243044";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#f7f8fb";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = 'bold 16px "Trebuchet MS", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("GIVE UP", g.x + g.w / 2, g.y + g.h / 2);
}

function roundButton(ctx, b, label, glow) {
  const r = b.w / 2;
  const cx = b.x + r;
  const cy = b.y + r;
  if (glow) {
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#8fdcff";
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.fillStyle = "#2bc48a";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold " + Math.max(14, Math.round(b.w * 0.2)) + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, cx, cy + 1);
}

function drawClock(ctx, v, label, stars) {
  ctx.font = "bold " + (v.phone ? 36 : 42) + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f7f8fb";
  const y = v.phone ? 78 : 64;
  const tw = ctx.measureText(label).width;
  const x = v.w / 2 - tw / 2;
  ctx.fillText(label, x, y);
  star(ctx, x + tw + 18, y, 10);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold " + (v.phone ? 28 : 32) + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillText(String(stars), x + tw + 34, y);
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const b = a + Math.PI / 5;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
    ctx.lineTo(x + Math.cos(b) * r * 0.42, y + Math.sin(b) * r * 0.42);
  }
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/**
 * One frame of the spiral. `pose` is { spin, stride, duck, jump, rods, clock, stars, glow }.
 * Rods use an angle: 0 is the front step under Squatch. Larger angles are further around the tower.
 */
export function paintTwist(ctx, w, h, pose) {
  const v = viewOf(w, h);
  const poseSpin = pose.spin || 0;
  ctx.fillStyle = "#1b2140";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f7f8fb";
  for (let i = 0; i < 48; i++) ctx.fillRect((i * 97) % w, (i * 61) % (v.ground * 0.55), 1.6, 1.6);
  drawJupiter(ctx, w * 0.78, v.ground * 0.08, Math.min(w, h) * 0.22);
  const steps = [];
  for (let i = -2; i <= 14; i++) steps.push(i + poseSpin);
  const behind = (i) => corner(v, i, v.outer).cos < 0.05;
  for (const i of steps) {
    if (!behind(i)) continue;
    drawStep(ctx, v, i);
  }
  for (const rod of pose.rods || []) {
    if (!behind(rod.step)) continue;
    drawRod(ctx, v, rod);
  }
  drawTower(ctx, v);
  for (const i of steps) {
    if (behind(i)) continue;
    drawStep(ctx, v, i);
  }
  for (const rod of pose.rods || []) {
    if (behind(rod.step)) continue;
    drawRod(ctx, v, rod);
  }
  const hero = corner(v, 0.15, v.outer - 10);
  const octo = corner(v, -1.15, v.outer - 16);
  ctx.save();
  ctx.translate(octo.x, octo.y - 2);
  ctx.scale(v.phone ? 0.48 : 0.62, v.phone ? 0.48 : 0.62);
  drawMiniOctopus(ctx, 0.55, pose.stride || 0);
  ctx.restore();
  ctx.save();
  ctx.translate(hero.x, hero.y - (pose.jump || 0));
  const duck = pose.duck ? 0.62 : 1;
  const sc = (v.phone ? 0.5 : 0.64) * duck;
  ctx.scale(v.phone ? 0.5 : 0.64, sc);
  drawMiniSquatch(ctx, pose.stride ? "run" : "stand", pose.stride || 0);
  ctx.restore();
  const starAt = corner(v, 3.2, (v.inner + v.outer) / 2);
  star(ctx, starAt.x, starAt.y - 22, 10);
  ctx.fillStyle = "#f1f3f6";
  ctx.fillRect(0, v.ground, w, h - v.ground);
  drawClock(ctx, v, pose.clock || "0:00", pose.stars || 0);
  drawButtons(ctx, v, pose.glow || "");
}

export function paintTwistStill(canvas) {
  const ctx = canvas.getContext("2d");
  function frame() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(320, r.width || 375);
    const h = Math.max(480, r.height || 812);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.max(1, Math.round(w * dpr));
    const bh = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintTwist(ctx, w, h, {
      spin: 0.15,
      stride: 0.35,
      rods: [
        { step: 1.05, kind: "low" },
        { step: 2.35, kind: "high" },
      ],
      clock: "0:12",
      stars: 1,
      glow: "jump",
    });
  }
  frame();
  window.addEventListener("resize", frame);
  return { stop() { window.removeEventListener("resize", frame); } };
}
