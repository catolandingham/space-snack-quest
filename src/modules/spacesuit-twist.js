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

function buttonsOf(w, h) {
  const phone = h > w * 1.05;
  const btn = phone ? 96 : 104;
  const margin = 16;
  const y = h - margin - btn;
  return {
    phone,
    duck: { x: margin, y, w: btn, h: btn },
    jump: { x: w - margin - btn, y, w: btn, h: btn },
    give: { x: margin, y: 8, w: 118, h: 48 },
  };
}

function drawButtons(ctx, v, glow) {
  const b = buttonsOf(v.w, v.h);
  roundButton(ctx, b.duck, "DUCK", glow === "duck");
  roundButton(ctx, b.jump, "JUMP", glow === "jump");
  const g = b.give;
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
  const hero = corner(v, 0.12, v.outer - 10);
  const octo = corner(v, pose.octo == null ? -1.15 : pose.octo, v.outer - 16);
  const octoSc = (v.phone ? 0.46 : 0.6) * (pose.lunge || 1);
  ctx.save();
  ctx.translate(octo.x, octo.y - 2);
  ctx.scale(octoSc, octoSc);
  drawMiniOctopus(ctx, pose.reach == null ? 0.55 : pose.reach, pose.stride || 0);
  ctx.restore();
  ctx.save();
  ctx.translate(hero.x + (pose.lean || 0), hero.y - (pose.jump || 0));
  const duck = pose.duck ? 0.58 : 1;
  const body = v.phone ? 0.5 : 0.64;
  ctx.scale(body, body * duck);
  drawMiniSquatch(ctx, pose.stride ? "run" : "stand", pose.stride || 0);
  ctx.restore();
  for (const pick of pose.picks || []) {
    const at = corner(v, pick.step, (v.inner + v.outer) / 2);
    star(ctx, at.x, at.y - (pick.jump ? 48 : 24), 10);
  }
  for (const fly of pose.flies || []) {
    star(ctx, fly.x, fly.y, 12);
  }
  ctx.fillStyle = "#f1f3f6";
  ctx.fillRect(0, v.ground, w, h - v.ground);
  if (pose.card) return;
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
      picks: [{ step: 3.1, jump: false }],
    });
  }
  frame();
  window.addEventListener("resize", frame);
  return { stop() { window.removeEventListener("resize", frame); } };
}

const VISIBLE = 2.7;
const JUMP_T = 0.42;
const BEST_TIME = "ssq_twist_best_time";
const BEST_STARS = "ssq_twist_best_stars";
const KINDS = ["low", "high", "low", "star", "high", "low", "high", "star"];

function twistClock(t) {
  const s = Math.max(0, Math.round(t));
  return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
}

function readStore(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null || raw === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch (e) {
    return null;
  }
}

function writeStore(key, value) {
  try { localStorage.setItem(key, String(value)); } catch (e) { /* private mode */ }
}

export function startSpacesuitTwist(canvas, options) {
  "use strict";
  const opts = options || {};
  const onEnd = opts.onEnd || function () {};
  const onTick = opts.onTick || null;
  const drive = opts.drive || null;
  const speedMul = opts.speed > 0 ? opts.speed : 1;
  const ctx = canvas.getContext("2d");
  canvas.style.touchAction = "none";

  let V = { w: 960, h: 640 };
  let running = true;
  let raf = 0;
  let last = 0;
  let bank = 0;
  let phase = "play";
  let reported = false;
  let cardTime = 0;
  let progress = 0;
  let playTime = 0;
  let finishTime = 0;
  let jumpT = 0;
  let jumpQueued = false;
  let pointerDuck = false;
  let stride = 0;
  let shownStars = 0;
  let sep = 1.7;
  let reach = 0.35;
  let lastHit = -10;
  let hitCount = 0;
  let shake = 0;
  let stumble = 0;
  let taughtJump = false;
  let taughtDuck = false;
  let usingDrive = false;
  let driveDuck = false;
  let wasJ = false;
  let bestTime = null;
  let bestStars = null;
  let nextAt = 3.3;
  let kindI = 0;
  let starN = 0;
  const rods = [];
  const picks = [];
  const flies = [];
  const keys = {};
  let swipe = null;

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
    V = { w, h };
  }

  function runSpeed() {
    return Math.min(2.05, 1.15 + playTime * 0.028);
  }

  function jumpH() {
    if (jumpT <= 0) return 0;
    const u = 1 - jumpT / JUMP_T;
    return Math.sin(u * Math.PI) * 62;
  }

  function ducking() {
    if (usingDrive) return driveDuck;
    if (pointerDuck || keys.ArrowDown || keys.KeyS) return true;
    return false;
  }

  function spawn() {
    while (nextAt < progress + 16) {
      const kind = KINDS[kindI % KINDS.length];
      kindI += 1;
      if (kind === "star") {
        picks.push({ step: nextAt, jump: starN % 2 === 1, got: false });
        starN += 1;
      } else {
        rods.push({ step: nextAt, kind, hit: false, passed: false });
      }
      const gap = Math.max(2.7, 4.3 - playTime * 0.035);
      nextAt += gap;
    }
  }

  function lose() {
    if (phase !== "play") return;
    finishTime = playTime;
    phase = "lose";
    cardTime = 0;
    const time = Math.round(finishTime * 10) / 10;
    const prevT = readStore(BEST_TIME);
    const prevS = readStore(BEST_STARS);
    bestTime = prevT == null ? time : Math.max(prevT, time);
    bestStars = prevS == null ? shownStars : Math.max(prevS, shownStars);
    writeStore(BEST_TIME, bestTime);
    writeStore(BEST_STARS, bestStars);
  }

  function bump() {
    shake = 0.22;
    stumble = 0.34;
    jumpT = 0;
    sep = Math.max(0.35, sep - 0.55);
    reach = 1;
    hitCount += 1;
    const close = lastHit > 0 && playTime - lastHit < 2.4;
    lastHit = playTime;
    if (close || sep <= 0.45 || hitCount >= 3) lose();
  }

  function tick(dt) {
    playTime += dt;
    const spd = runSpeed();
    progress += spd * dt;
    stride += dt * 8;
    shake = Math.max(0, shake - dt);
    stumble = Math.max(0, stumble - dt);
    reach = Math.max(0.35, reach - dt * 0.8);
    if (jumpT > 0) jumpT -= dt;
    if (jumpQueued && jumpT <= 0 && stumble <= 0) jumpT = JUMP_T;
    jumpQueued = false;
    sep = Math.min(1.8, sep + dt * 0.22);
    spawn();
    const h = jumpH();
    const duck = ducking();
    for (const rod of rods) {
      const d = rod.step - progress;
      if (rod.passed || rod.hit) continue;
      if (d < -0.32) {
        rod.passed = true;
        if (rod.kind === "low") taughtJump = true;
        if (rod.kind === "high") taughtDuck = true;
        continue;
      }
      if (d > 0.1 || d < -0.08) continue;
      const missed = rod.kind === "low" ? h < 24 : !duck;
      if (missed) {
        rod.hit = true;
        bump();
      }
    }
    for (const pick of picks) {
      if (pick.got) continue;
      const d = pick.step - progress;
      if (d < -0.35) { pick.got = true; continue; }
      if (d > 0.2 || d < -0.15) continue;
      if (pick.jump && h < 24) continue;
      pick.got = true;
      const at = { x: V.w * 0.62, y: V.h * 0.42 };
      flies.push({ x: at.x, y: at.y, t: 0, life: 0.4 });
    }
    for (const fly of flies) fly.t += dt;
    while (flies.length && flies[0].t >= flies[0].life) {
      flies.shift();
      shownStars += 1;
    }
  }

  function glowFor() {
    let jump = null;
    let duck = null;
    for (const rod of rods) {
      const d = rod.step - progress;
      if (d < 0.15 || d > 3.4) continue;
      if (rod.kind === "low" && !taughtJump && (jump == null || d < jump)) jump = d;
      if (rod.kind === "high" && !taughtDuck && (duck == null || d < duck)) duck = d;
    }
    if (jump != null && (duck == null || jump <= duck)) return "jump";
    if (duck != null) return "duck";
    return "";
  }

  function nearest() {
    let best = null;
    for (const rod of rods) {
      if (rod.passed || rod.hit) continue;
      const ahead = rod.step - progress;
      if (ahead < -0.2 || ahead > 3) continue;
      if (!best || ahead < best.ahead) best = { kind: rod.kind, ahead };
    }
    return best;
  }

  function pose() {
    const show = [];
    for (const rod of rods) {
      const step = rod.step - progress;
      if (step > -0.8 && step < 12) show.push({ step, kind: rod.kind });
    }
    const starPicks = [];
    for (const pick of picks) {
      if (pick.got) continue;
      const step = pick.step - progress;
      if (step > -0.4 && step < 12) starPicks.push({ step, jump: pick.jump });
    }
    const hudFlies = flies.map((fly) => {
      const u = Math.max(0, Math.min(1, fly.t / fly.life));
      return { x: fly.x + (V.w * 0.62 - fly.x) * u, y: fly.y + (70 - fly.y) * u };
    });
    return {
      spin: progress % 1,
      stride: stumble > 0 ? 0 : stride,
      duck: ducking() && jumpT <= 0,
      jump: jumpH(),
      lean: stumble > 0 ? 10 : 0,
      rods: show,
      picks: starPicks,
      flies: hudFlies,
      octo: -sep,
      lunge: 0.85 + reach * 0.35,
      reach,
      clock: twistClock(phase === "play" ? playTime : finishTime),
      stars: shownStars,
      glow: phase === "play" ? glowFor() : "",
    };
  }

  function cardButtons() {
    const cw = Math.min(V.w - 28, 420);
    const ch = Math.min(V.h * 0.5, 380);
    const x = (V.w - cw) / 2;
    const y = Math.max(24, (V.h - ch) / 2 - 10);
    const gap = 12;
    const bw = Math.floor((cw - 36 - gap) / 2);
    const by = y + ch - 72;
    const bx = x + 18;
    return {
      x, y, cw, ch,
      again: { x: bx, y: by, w: bw, h: 56 },
      give: { x: bx + bw + gap, y: by, w: bw, h: 56 },
    };
  }

  function paintCard() {
    const world = pose();
    world.card = true;
    paintTwist(ctx, V.w, V.h, world);
    ctx.fillStyle = "rgba(27, 30, 38, 0.45)";
    ctx.fillRect(0, 0, V.w, V.h);
    const m = cardButtons();
    ctx.fillStyle = "#fffdf8";
    ctx.beginPath();
    ctx.roundRect(m.x, m.y, m.cw, m.ch, 22);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#1e2430";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 26px \"Trebuchet MS\", Arial, sans-serif";
    ctx.fillText("The octopus got your hat!", V.w / 2, m.y + 54);
    ctx.font = "bold 32px \"Trebuchet MS\", Arial, sans-serif";
    ctx.fillText(twistClock(finishTime), V.w / 2, m.y + 108);
    ctx.font = "bold 24px \"Trebuchet MS\", Arial, sans-serif";
    ctx.fillText("★ " + shownStars, V.w / 2, m.y + 150);
    const bt = bestTime == null ? finishTime : bestTime;
    const bs = bestStars == null ? shownStars : bestStars;
    ctx.font = "bold 18px \"Trebuchet MS\", Arial, sans-serif";
    ctx.fillText(twistClock(bt) + "   ★ " + bs, V.w / 2, m.y + 190);
    for (const [b, word] of [[m.again, "PLAY AGAIN"], [m.give, "GIVE UP"]]) {
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 28);
      ctx.fillStyle = "#2bc48a";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#1e2430";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 16px \"Trebuchet MS\", Arial, sans-serif";
      ctx.fillText(word, b.x + b.w / 2, b.y + b.h / 2);
    }
  }

  function paint() {
    syncView();
    if (phase === "lose") paintCard();
    else paintTwist(ctx, V.w, V.h, pose());
  }

  function snapshot() {
    const b = buttonsOf(V.w, V.h);
    const m = cardButtons();
    const near = nearest();
    const spd = runSpeed();
    let act = null;
    if (near) {
      const lim = near.kind === "high" ? 1.15 : spd * 0.28 + 0.15;
      if (near.ahead < lim) act = near;
    }
    return {
      phase,
      seconds: phase === "play" ? playTime : finishTime,
      clock: twistClock(phase === "play" ? playTime : finishTime),
      stars: shownStars,
      speed: spd,
      warn: VISIBLE / spd,
      sep,
      hits: hitCount,
      jumping: jumpT > 0,
      ducking: ducking(),
      glow: glowFor(),
      act,
      targets: {
        jumpX: b.jump.x + b.jump.w / 2,
        jumpY: b.jump.y + b.jump.h / 2,
        duckX: b.duck.x + b.duck.w / 2,
        duckY: b.duck.y + b.duck.h / 2,
        giveX: phase === "lose" ? m.give.x + m.give.w / 2 : b.give.x + b.give.w / 2,
        giveY: phase === "lose" ? m.give.y + m.give.h / 2 : b.give.y + b.give.h / 2,
        againX: m.again.x + m.again.w / 2,
        againY: m.again.y + m.again.h / 2,
      },
    };
  }

  function endGive() {
    if (reported) return;
    reported = true;
    phase = "ended";
    onEnd({ won: false, passed: true, points: 0, seconds: Math.round((finishTime || playTime) * 10) / 10 });
  }

  function resetRun() {
    progress = 0;
    playTime = 0;
    finishTime = 0;
    jumpT = 0;
    jumpQueued = false;
    pointerDuck = false;
    stride = 0;
    shownStars = 0;
    sep = 1.7;
    reach = 0.35;
    lastHit = -10;
    hitCount = 0;
    shake = 0;
    stumble = 0;
    taughtJump = false;
    taughtDuck = false;
    cardTime = 0;
    phase = "play";
    reported = false;
    nextAt = 3.3;
    kindI = 0;
    starN = 0;
    rods.length = 0;
    picks.length = 0;
    flies.length = 0;
    spawn();
  }

  function sampleDrive() {
    if (!drive) return;
    usingDrive = true;
    const d = drive(snapshot()) || {};
    driveDuck = !!d.duck;
    if (d.jump && !wasJ && phase === "play") jumpQueued = true;
    wasJ = !!d.jump;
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

  function onKeyDown(e) {
    const move = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "Space", "Enter"];
    if (move.indexOf(e.code) >= 0) e.preventDefault();
    keys[e.code] = true;
    if (e.repeat || phase !== "play") return;
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") jumpQueued = true;
  }
  function onKeyUp(e) {
    keys[e.code] = false;
  }
  function onPointerDown(e) {
    if (e.cancelable) e.preventDefault();
    syncView();
    const p = toLogical(e);
    const b = buttonsOf(V.w, V.h);
    const m = cardButtons();
    if (phase === "lose") {
      if (cardTime < 0.25) return;
      if (hitRect(p, m.again)) resetRun();
      else if (hitRect(p, m.give)) endGive();
      return;
    }
    if (phase !== "play") return;
    if (hitRect(p, b.give)) { endGive(); return; }
    swipe = { x: p.x, y: p.y, t: playTime, jump: hitRect(p, b.jump), duck: hitRect(p, b.duck) };
    if (swipe.jump) jumpQueued = true;
    if (swipe.duck) pointerDuck = true;
  }
  function onPointerUp() {
    pointerDuck = false;
    swipe = null;
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  function frame(now) {
    if (!running) return;
    const t = now || performance.now();
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    syncView();
    if (phase === "lose") cardTime += dt * speedMul;
    else if (phase === "play") {
      bank += dt * speedMul;
      if (bank > 0.45) bank = 0.45;
      let steps = 0;
      while (bank >= 1 / 60 && steps < 48 && phase === "play") {
        bank -= 1 / 60;
        steps += 1;
        sampleDrive();
        tick(1 / 60);
        if (onTick) onTick(snapshot());
      }
    }
    if (phase !== "play" && onTick) onTick(snapshot());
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

  spawn();
  syncView();
  raf = requestAnimationFrame(frame);
  return { stop, snapshot };
}

