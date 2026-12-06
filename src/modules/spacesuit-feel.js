/**
 * Feel-test checkpoint. Temple Run camera: behind Squatch, looking down
 * the catwalk on the outside rim of the station. One short loop, so the
 * look can be judged before the rest of the run is built.
 *
 * The old side-view try stays in git history. This file replaces it.
 */
import { drawPiece } from "./party-art.js";

const WORDS = Object.freeze({
  jump: "JUMP",
  duck: "DUCK",
  giveUp: "GIVE UP",
});

const FOCAL = 520;
const CAM_H = 148;
const PLAYER_Z = 205;
const OCTO_Z = 176;
const SPEED = 230;
const LOOP = 2300;
const HALF = 50;
const LANE = 28;
const PIPE_S = 980;
const STAR_S = Object.freeze([320, 410, 500, 590, 680]);
const JUMP_T = 0.62;

function clock(t) {
  const s = Math.max(0, Math.round(t));
  return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
}

function bend(z) {
  const ahead = z - PLAYER_Z;
  if (ahead <= 0) return 0;
  const u = ahead / 980;
  return -150 * u * u;
}

export function startSpacesuitFeel(canvas, options) {
  "use strict";
  const opts = options || {};
  const onTick = opts.onTick || null;
  const drive = opts.drive || null;
  const speedMul = opts.speed > 0 ? opts.speed : 1;
  const ctx = canvas.getContext("2d");
  canvas.style.touchAction = "none";

  let V = { w: 960, h: 640, ground: 520, phone: false };
  let running = true;
  let raf = 0;
  let last = 0;
  let bank = 0;
  let progress = 0;
  let playTime = 0;
  let lane = 0;
  let laneX = 0;
  let jumpT = 0;
  let jumpQueued = false;
  let duckHeld = false;
  let pointerDuck = false;
  let stride = 0;
  let shownStars = 0;
  let glowOn = false;
  let usingDrive = false;
  let driveDuck = false;
  let wasJ = false;
  const got = new Set();
  const flies = [];
  const keys = {};
  let swipe = null;
  let audioCtx = null;

  function syncView() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(320, r.width || 960);
    const h = Math.max(480, r.height || 640);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.max(1, Math.round(w * dpr));
    const bh = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const phone = h > w * 1.05;
    const controls = (phone ? 96 : 104) + 28;
    V = { w, h, ground: h - controls, phone };
    return V;
  }

  function layout() {
    const v = V;
    let btn = v.phone ? 96 : 104;
    const margin = 16;
    if (margin * 2 + btn * 2 + 24 > v.w) btn = Math.max(44, Math.floor((v.w - margin * 2 - 24) / 2));
    const y = v.h - margin - btn;
    return {
      duck: { x: margin, y, w: btn, h: btn },
      jump: { x: v.w - margin - btn, y, w: btn, h: btn },
      give: { x: margin, y: 8, w: 118, h: 48 },
    };
  }

  function hitRect(p, b) {
    return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  }

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    const src = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0] : e;
    return {
      x: ((src.clientX - r.left) / Math.max(1, r.width)) * V.w,
      y: ((src.clientY - r.top) / Math.max(1, r.height)) * V.h,
    };
  }

  function aheadOf(s) {
    let d = s - (progress % LOOP);
    if (d < -280) d += LOOP;
    return d;
  }

  function project(localX, y, z) {
    const zz = Math.max(40, z);
    const s = FOCAL / zz;
    const horizon = V.ground * 0.34;
    return {
      x: V.w * 0.5 + (bend(z) + localX) * s,
      y: horizon + (CAM_H - y) * s,
      s,
    };
  }

  function jumpH() {
    if (jumpT <= 0) return 0;
    return Math.sin((1 - jumpT / JUMP_T) * Math.PI) * 36;
  }

  function blip() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = "sine";
      o.frequency.value = 720;
      g.gain.setValueAtTime(0.045, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.09);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + 0.1);
    } catch (e) { /* a blocked sound still lets the star fly */ }
  }

  function tickPlay(dt) {
    playTime += dt;
    progress += SPEED * dt;
    stride += dt * 8;
    if (jumpT > 0) jumpT -= dt;
    laneX += (lane - laneX) * Math.min(1, dt * 9);
    const pipeAhead = aheadOf(PIPE_S);
    glowOn = pipeAhead > 30 && pipeAhead < 520;
    if (jumpQueued && jumpT <= 0) jumpT = JUMP_T;
    jumpQueued = false;
    const h = jumpH();
    for (let i = 0; i < STAR_S.length; i++) {
      const id = (Math.floor(progress / LOOP) * STAR_S.length) + i;
      if (got.has(id)) continue;
      const ahead = aheadOf(STAR_S[i]);
      if (Math.abs(ahead) < 28 && Math.abs(laneX) < 0.45 && Math.abs(h - 16) < 24) {
        got.add(id);
        const p = project(0, 16, PLAYER_Z + ahead);
        flies.push({ x: p.x, y: p.y, t: 0, life: 0.42 });
        blip();
      }
    }
    for (const fly of flies) fly.t += dt;
    while (flies.length && flies[0].t >= flies[0].life) {
      flies.shift();
      shownStars += 1;
    }
  }

  function duckDown() {
    if (usingDrive) return driveDuck;
    return pointerDuck || !!(keys.ArrowDown || keys.KeyS);
  }

  function snapshot() {
    const m = layout();
    return {
      phase: "play",
      x: progress,
      seconds: playTime,
      clock: clock(playTime),
      lane,
      laneX,
      stars: shownStars,
      flying: flies.length,
      glow: glowOn ? "jump" : "",
      jumping: jumpT > 0,
      pipeAhead: aheadOf(PIPE_S),
      targets: {
        jumpX: m.jump.x + m.jump.w / 2,
        jumpY: m.jump.y + m.jump.h / 2,
        duckX: m.duck.x + m.duck.w / 2,
        duckY: m.duck.y + m.duck.h / 2,
        giveX: m.give.x + m.give.w / 2,
        giveY: m.give.y + m.give.h / 2,
      },
    };
  }

  function sampleDrive() {
    usingDrive = !!drive;
    if (!drive) return;
    const d = drive(snapshot()) || {};
    driveDuck = !!(d.duck || d.slide);
    if (d.left) lane = Math.max(-1, lane - 1);
    if (d.right) lane = Math.min(1, lane + 1);
    if (d.jump && !wasJ) jumpQueued = true;
    wasJ = !!d.jump;
  }

  function nudgeLane(dir) {
    lane = Math.max(-1, Math.min(1, lane + dir));
  }

  function onKeyDown(e) {
    const move = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "Space"];
    if (move.indexOf(e.code) >= 0) e.preventDefault();
    keys[e.code] = true;
    if (e.repeat) return;
    if (e.code === "ArrowLeft" || e.code === "KeyA") nudgeLane(-1);
    if (e.code === "ArrowRight" || e.code === "KeyD") nudgeLane(1);
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") jumpQueued = true;
  }
  function onKeyUp(e) {
    keys[e.code] = false;
  }

  function onPointerDown(e) {
    if (e.cancelable) e.preventDefault();
    const p = toLogical(e);
    const m = layout();
    swipe = { x: p.x, y: p.y, jump: hitRect(p, m.jump), duck: hitRect(p, m.duck) };
    if (swipe.jump) jumpQueued = true;
    if (swipe.duck) pointerDuck = true;
  }
  function onPointerUp(e) {
    const p = toLogical(e);
    if (swipe && !swipe.jump && !swipe.duck) {
      const dx = p.x - swipe.x;
      const dy = p.y - swipe.y;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) nudgeLane(dx > 0 ? 1 : -1);
      else if (dy < -42) jumpQueued = true;
      else if (dy > 42) pointerDuck = false;
    }
    if (!p || !swipe || !swipe.duck || !hitRect(p, layout().duck)) pointerDuck = false;
    swipe = null;
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  function paintStar(x, y, r) {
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
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
  }

  function paintJupiter(cx, cy, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    const bands = ["#ffe9c9", "#f2a65a", "#ffd9a8", "#e98a4a", "#ffe9c9", "#f2a65a"];
    const bh = (2 * r) / bands.length;
    for (let i = 0; i < bands.length; i++) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(cx - r, cy - r + i * bh, r * 2, bh + 1);
    }
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.28, cy + r * 0.16, r * 0.16, r * 0.08, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#e5533d";
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
  }

  function paintDome(horizon) {
    const r = Math.min(V.w, V.h) * (V.phone ? 0.62 : 0.46);
    const cx = V.w * 0.02;
    const base = horizon + r * 0.15;
    const shade = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
    shade.addColorStop(0, "#c5d4e8");
    shade.addColorStop(0.55, "#f7fbff");
    shade.addColorStop(1, "#d5e2f2");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(cx, base, r, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, base, r - 3, Math.PI, 0);
    ctx.clip();
    for (let i = 0; i < 4; i++) {
      const x = cx + r * 0.15 + i * r * 0.22;
      ctx.fillStyle = "#e7f2fb";
      ctx.fillRect(x, base - r * 0.46, r * 0.12, r * 0.16);
      ctx.lineWidth = 2;
      ctx.strokeRect(x, base - r * 0.46, r * 0.12, r * 0.16);
    }
    ctx.restore();
    const poleX = V.w * 0.34;
    const dx = poleX - cx;
    const domeY = dx * dx < r * r ? base - Math.sqrt(r * r - dx * dx) : base - r;
    ctx.beginPath();
    ctx.moveTo(poleX, domeY + 4);
    ctx.lineTo(poleX, domeY - r * 0.18);
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(poleX, domeY - r * 0.18);
    ctx.lineTo(poleX + r * 0.14, domeY - r * 0.08);
    ctx.lineTo(poleX, domeY - r * 0.02);
    ctx.closePath();
    ctx.fillStyle = "#e5533d";
    ctx.fill();
    ctx.stroke();
  }

  function paintHull(horizon) {
    paintDome(horizon);
    const lip = project(-HALF, 0, PLAYER_Z + 30);
    const far = project(-HALF, 64, 820);
    ctx.beginPath();
    ctx.moveTo(0, horizon * 0.55);
    ctx.lineTo(far.x, far.y);
    ctx.lineTo(lip.x, lip.y);
    ctx.lineTo(0, lip.y);
    ctx.closePath();
    ctx.fillStyle = "#e7eef8";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
  }

  function quad(p0, p1, p2, p3, color) {
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function paintRoad() {
    for (let z = 1500; z > 78; z -= 36) {
      const z2 = Math.max(48, z - 36);
      const slab = Math.floor(z / 36) % 2 === 0 ? "#d5dde6" : "#c3ced8";
      const edge = "#8b97a3";
      const a = project(-HALF, 0, z);
      const b = project(HALF, 0, z);
      const c = project(HALF, 0, z2);
      const d = project(-HALF, 0, z2);
      const aL = project(-HALF, -18, z);
      const bL = project(HALF, -18, z);
      const cL = project(HALF, -18, z2);
      const dL = project(-HALF, -18, z2);
      quad(d, c, cL, dL, edge);
      quad(a, b, c, d, slab);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(d.x, d.y);
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 3;
      ctx.stroke();
      if (z > PLAYER_Z + 20 && z < 1100 && Math.floor(z / 36) % 3 === 0) {
        const w0 = project(-HALF - 2, 0, z);
        const w1 = project(-HALF - 2, 86, z);
        const w2 = project(-HALF - 2, 86, z2);
        const w3 = project(-HALF - 2, 0, z2);
        quad(w0, w1, w2, w3, Math.floor(z / 108) % 2 ? "#f4f8ff" : "#dbe7f4");
        ctx.beginPath();
        ctx.moveTo(w1.x, w1.y);
        ctx.lineTo(w2.x, w2.y);
        ctx.strokeStyle = "#1e2430";
        ctx.lineWidth = 2;
        ctx.stroke();
        const win = project(-HALF - 2, 48, (z + z2) / 2);
        const ws = Math.max(3, win.s * 6);
        ctx.fillStyle = "#e7f2fb";
        ctx.fillRect(win.x - ws, win.y - ws * 0.7, ws * 1.3, ws);
        ctx.strokeStyle = "#1e2430";
        ctx.strokeRect(win.x - ws, win.y - ws * 0.7, ws * 1.3, ws);
      }
    }
    ctx.strokeStyle = "#5c6b7a";
    ctx.lineWidth = 2;
    for (const side of [-LANE * 0.5, LANE * 0.5]) {
      ctx.beginPath();
      for (let z = 1400; z > 90; z -= 40) {
        const p = project(side, 1, z);
        if (z === 1400) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
  }

  function paintPipe() {
    const ahead = aheadOf(PIPE_S);
    const z = PLAYER_Z + ahead;
    if (z < 70 || z > 1500) return;
    const y0 = 0;
    const y1 = 24;
    const left = project(-HALF + 8, y1, z);
    const right = project(HALF - 8, y1, z);
    const leftF = project(-HALF + 8, y0, z);
    const rightF = project(HALF - 8, y0, z);
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = Math.max(4, left.s * 5);
    ctx.beginPath();
    ctx.moveTo(leftF.x, leftF.y);
    ctx.lineTo(left.x, left.y);
    ctx.moveTo(rightF.x, rightF.y);
    ctx.lineTo(right.x, right.y);
    ctx.stroke();
    ctx.lineWidth = Math.max(10, left.s * 14);
    ctx.strokeStyle = "#9aa7b3";
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(right.x, right.y);
    ctx.stroke();
    ctx.lineWidth = Math.max(2, left.s * 2);
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
  }

  function paintStars() {
    const lap = Math.floor(progress / LOOP);
    for (let i = 0; i < STAR_S.length; i++) {
      if (got.has(lap * STAR_S.length + i)) continue;
      const z = PLAYER_Z + aheadOf(STAR_S[i]);
      if (z < 80 || z > 1400) continue;
      const p = project(0, 16, z);
      paintStar(p.x, p.y, Math.max(5, p.s * 5.5));
    }
  }

  function paintBackSquatch(jumping, ducking) {
    const swing = Math.sin(stride);
    const feet = project(laneX * LANE, jumpH(), PLAYER_Z);
    ctx.save();
    ctx.translate(feet.x, feet.y);
    const sc = feet.s * 0.58;
    ctx.scale(sc, sc * (ducking ? 0.72 : 1));
    const leg = (x, a) => {
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x, -6);
      ctx.lineTo(x + a, -2);
      ctx.lineTo(x + a * 0.4, 0);
      ctx.stroke();
      ctx.strokeStyle = "#f4f6f8";
      ctx.lineWidth = 4.5;
      ctx.stroke();
    };
    leg(-5, 7 * swing);
    leg(5, -7 * swing);
    ctx.fillStyle = "#f4f6f8";
    ctx.beginPath();
    ctx.ellipse(0, -28, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#d5e2ee";
    ctx.fillRect(-6, -36, 8, 12);
    ctx.strokeRect(-6, -36, 8, 12);
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-10, -34);
    ctx.lineTo(-16, -20 + swing * 4);
    ctx.moveTo(10, -34);
    ctx.lineTo(16, -18 - swing * 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -48, 12, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(186, 220, 242, 0.35)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#6b4428";
    ctx.beginPath();
    ctx.arc(0, -46, 6, 0, Math.PI * 2);
    ctx.fill();
    drawPiece(ctx, "tophat", 0, -64, 16);
    if (jumping) {
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, -34);
      ctx.lineTo(-8, -48);
      ctx.moveTo(10, -34);
      ctx.lineTo(8, -48);
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintBackOctopus(hop) {
    const z = OCTO_Z;
    const lx = laneX * LANE * 0.15;
    const origin = project(lx, hop + 6, z);
    const tips = [
      [lx - 42, z - 8],
      [lx + 40, z - 4],
      [lx - 22, z + 36],
      [lx + 18, z + 42],
      [lx + 6, z + 18],
    ];
    for (const [tx, tz] of tips) {
      const tip = project(tx, 3, tz);
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.quadraticCurveTo((origin.x + tip.x) / 2, (origin.y + tip.y) / 2 + 8, tip.x, tip.y);
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = Math.max(7, origin.s * 2.4);
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.strokeStyle = "#ee8aa0";
      ctx.lineWidth = Math.max(4, origin.s * 1.5);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(origin.x, origin.y);
    ctx.scale(origin.s * 0.42, origin.s * 0.42);
    ctx.beginPath();
    ctx.ellipse(0, -16, 16, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f7f8fb";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -34, 16, 0, Math.PI * 2);
    ctx.fillStyle = "#ee8aa0";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -34, 20, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#1a1c22";
    ctx.fillRect(-8, -50, 16, 8);
    ctx.fillRect(-5, -58, 10, 10);
    ctx.restore();
  }

  function roundButton(b, label, held, glow) {
    const r = b.w / 2;
    const cx = b.x + r;
    const cy = b.y + r;
    if (glow) {
      ctx.beginPath();
      ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#8fdcff";
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(playTime * 7);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    ctx.fillStyle = held ? "#1f9a6c" : "#2bc48a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + Math.max(14, Math.round(b.w * 0.2)) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, cy + 1);
  }

  function paint() {
    syncView();
    const w = V.w;
    const h = V.h;
    const horizon = V.ground * 0.34;
    ctx.fillStyle = "#1b2140";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#f7f8fb";
    for (let i = 0; i < 70; i++) {
      const x = ((i * 97 - progress * 0.02) % (w + 20) + w + 20) % (w + 20);
      const y = (i * 53) % Math.max(40, horizon + 30);
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x, y, i % 5 === 0 ? 2.2 : 1.2, i % 5 === 0 ? 2.2 : 1.2);
    }
    ctx.globalAlpha = 1;
    const jR = Math.min(w, h) * (V.phone ? 0.34 : 0.28);
    paintJupiter(w * (V.phone ? 0.78 : 0.72), horizon * 0.72, jR);
    paintHull(horizon);
    paintRoad();
    paintStars();
    paintPipe();
    const pipeAhead = aheadOf(PIPE_S);
    const octoHop = pipeAhead < 16 && pipeAhead > -110
      ? Math.sin(Math.max(0, 1 - Math.abs(pipeAhead + 46) / 60) * Math.PI) * 28
      : 0;
    paintBackSquatch(jumpT > 0, duckDown());
    paintBackOctopus(octoHop);

    const m = layout();
    const timeLabel = clock(playTime);
    ctx.font = "bold " + (V.phone ? 28 : 34) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f7f8fb";
    const tw = ctx.measureText(timeLabel).width;
    const hudY = V.phone ? 28 : 32;
    const hudX = w / 2 - tw / 2;
    ctx.fillText(timeLabel, hudX, hudY);
    const starHudX = hudX + tw + 18;
    paintStar(starHudX, hudY, 9);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + (V.phone ? 22 : 26) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillText(String(shownStars), starHudX + 16, hudY);

    for (const fly of flies) {
      const u = Math.max(0, Math.min(1, fly.t / fly.life));
      const x = fly.x + (starHudX - fly.x) * u;
      const y = fly.y + (hudY - fly.y) * u - Math.sin(u * Math.PI) * 36;
      paintStar(x, y, 16 - u * 5);
    }

    ctx.beginPath();
    ctx.roundRect(m.give.x, m.give.y, m.give.w, m.give.h, 16);
    ctx.fillStyle = "#243044";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#f7f8fb";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = 'bold 16px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(WORDS.giveUp, m.give.x + m.give.w / 2, m.give.y + m.give.h / 2);

    ctx.fillStyle = "#f1f3f6";
    ctx.fillRect(0, V.ground, w, h - V.ground);
    roundButton(m.duck, WORDS.duck, duckDown(), false);
    roundButton(m.jump, WORDS.jump, false, glowOn);
  }

  function frame(now) {
    if (!running) return;
    const t = now || performance.now();
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    bank += dt * speedMul;
    let steps = 0;
    while (bank >= 1 / 60 && steps < 8) {
      bank -= 1 / 60;
      steps += 1;
      sampleDrive();
      tickPlay(1 / 60);
      if (onTick) onTick(snapshot());
    }
    if (steps === 0 && onTick) onTick(snapshot());
    paint();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
  }

  syncView();
  raf = requestAnimationFrame(frame);
  return { stop, snapshot };
}
