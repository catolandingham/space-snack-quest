/**
 * Feel test. Temple Run camera: behind Squatch, down the catwalk on the
 * outside rim of the station. A short fixed course, the same every run.
 */
import { drawPiece } from "./party-art.js";
import { drawSquatchHead } from "./squatch-art.js";

const WORDS = Object.freeze({
  win: "Made it out!",
  lose: "The octopus got your hat!",
  next: "NEXT",
  again: "PLAY AGAIN",
  giveUp: "GIVE UP",
  jump: "JUMP",
  duck: "DUCK",
});

const BEST_TIME = "ssq_parkour_best_time";
const BEST_STARS = "ssq_parkour_best_stars";

const FOCAL = 520;
const CAM_H = 148;
const PLAYER_Z = 280;
const SPEED_SLOW = 180;
const SPEED_FAST = 215;
const SLOW_UNTIL = 2100;
const HALF = 50;
const LANE = 28;
const JUMP_T = 0.7;
const LENGTH = 8050;

const PIECES = Object.freeze([
  { id: "low0", kind: "low", s: 820, lane: null },
  { id: "high1", kind: "high", s: 1780, lane: null },
  { id: "gap2", kind: "gap", s: 2680, lane: null },
  { id: "block3", kind: "block", s: 3400, lane: 0 },
  { id: "crate4", kind: "crate", s: 4180, lane: null },
  { id: "high5", kind: "high", s: 4980, lane: null },
  { id: "gap6", kind: "gap", s: 5780, lane: null },
  { id: "block7", kind: "block", s: 6480, lane: 1 },
  { id: "low8", kind: "low", s: 7240, lane: null },
]);

const STARS = Object.freeze([
  { s: 340, lane: 0, h: 14 },
  { s: 430, lane: 0, h: 14 },
  { s: 520, lane: 0, h: 14 },
  { s: 740, lane: 0, h: 34 },
  { s: 1120, lane: -1, h: 14 },
  { s: 1210, lane: -1, h: 14 },
  { s: 1300, lane: -1, h: 14 },
  { s: 1660, lane: 0, h: 14 },
  { s: 2140, lane: 1, h: 14 },
  { s: 2230, lane: 1, h: 14 },
  { s: 2320, lane: 1, h: 14 },
  { s: 2580, lane: 0, h: 34 },
  { s: 3050, lane: -1, h: 14 },
  { s: 3140, lane: -1, h: 14 },
  { s: 3980, lane: 0, h: 14 },
  { s: 4080, lane: 0, h: 32 },
  { s: 4700, lane: 1, h: 14 },
  { s: 4790, lane: 1, h: 14 },
  { s: 5600, lane: 0, h: 34 },
  { s: 6200, lane: -1, h: 14 },
  { s: 6290, lane: -1, h: 14 },
  { s: 7050, lane: 0, h: 14 },
]);

const TEACH_JUMP = "low0";
const TEACH_DUCK = "high1";

function feelClock(t) {
  const s = Math.max(0, Math.round(t));
  return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
}

function bend(z) {
  const ahead = z - PLAYER_Z;
  if (ahead <= 0) return 0;
  const u = ahead / 980;
  return -150 * u * u;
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

export function startSpacesuitFeel(canvas, options) {
  "use strict";
  const opts = options || {};
  const onEnd = opts.onEnd || function () {};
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
  let phase = "play";
  let card = "";
  let reported = false;
  let cardTime = 0;
  let progress = 0;
  let playTime = 0;
  let finishTime = 0;
  let lane = 0;
  let laneX = 0;
  let octoX = 0;
  let jumpT = 0;
  let jumpQueued = false;
  let pointerDuck = false;
  let slideT = 0;
  let stride = 0;
  let shownStars = 0;
  let chase = 210;
  let chaseGoal = 100;
  let lastHit = -10;
  let hitCount = 0;
  let shake = 0;
  let usingDrive = false;
  let driveDuck = false;
  let wasJ = false;
  let wasL = false;
  let wasR = false;
  let bestTime = null;
  let bestStars = null;
  const got = new Set();
  const cleared = new Set();
  const flies = [];
  const hits = [];
  const wobble = {};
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
    const cw = Math.min(v.w - 28, 520);
    const ch = Math.min(v.h * 0.52, 400);
    const panelY = Math.max(24, (v.h - ch) / 2 - 16);
    const gapB = 12;
    const bw = Math.max(44, Math.floor((cw - 36 - gapB) / 2));
    const by = panelY + ch - 72;
    const bx = (v.w - cw) / 2 + 18;
    return {
      duck: { x: margin, y, w: btn, h: btn },
      jump: { x: v.w - margin - btn, y, w: btn, h: btn },
      give: card === "lose"
        ? { x: bx + bw + gapB, y: by, w: bw, h: 56 }
        : { x: margin, y: 8, w: 118, h: 48 },
      again: { x: bx, y: by, w: bw, h: 56 },
      next: { x: bx + bw + gapB, y: by, w: bw, h: 56 },
      panelY,
      panelH: ch,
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

  function project(localX, y, z) {
    const zz = Math.max(42, z);
    const s = FOCAL / zz;
    const horizon = V.ground * 0.34;
    return {
      x: V.w * 0.5 + (bend(z) + localX) * s,
      y: horizon + (CAM_H - y) * s,
      s,
    };
  }

  function runSpeed() {
    if (progress < SLOW_UNTIL) return SPEED_SLOW;
    const u = Math.min(1, (progress - SLOW_UNTIL) / 480);
    return SPEED_SLOW + (SPEED_FAST - SPEED_SLOW) * u;
  }

  function jumpH() {
    if (jumpT <= 0) return 0;
    return Math.sin((1 - jumpT / JUMP_T) * Math.PI) * 38;
  }

  function duckingNow() {
    if (usingDrive) return driveDuck || slideT > 0;
    if (pointerDuck || keys.ArrowDown || keys.KeyS) return true;
    return slideT > 0;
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
      const now = audioCtx.currentTime;
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      o.stop(now + 0.1);
    } catch (e) { /* the star still flies */ }
  }

  function inGapAt(s) {
    return PIECES.some((p) => p.kind === "gap" && s > p.s - 22 && s < p.s + 58);
  }

  function stumble(id) {
    if (hits[hits.length - 1] === id) return;
    hits.push(id);
    shake = 0.22;
    wobble[id] = 0.4;
    jumpT = 0;
    chaseGoal = Math.max(28, chase - 46);
    chase = chaseGoal;
    hitCount += 1;
    const close = lastHit > 0 && playTime - lastHit < 8;
    lastHit = playTime;
    if (close || hitCount >= 3 || chase < 30) lose();
  }

  function lose() {
    if (phase !== "play") return;
    finishTime = playTime;
    phase = "lose";
    card = "lose";
    cardTime = 0;
  }

  function win() {
    if (phase !== "play") return;
    shownStars += flies.length;
    flies.length = 0;
    finishTime = playTime;
    phase = "win";
    card = "win";
    cardTime = 0;
    const time = Math.round(finishTime * 10) / 10;
    const prevT = readStore(BEST_TIME);
    const prevS = readStore(BEST_STARS);
    bestTime = prevT == null ? time : Math.min(prevT, time);
    bestStars = prevS == null ? shownStars : Math.max(prevS, shownStars);
    writeStore(BEST_TIME, bestTime);
    writeStore(BEST_STARS, bestStars);
  }

  function endGiveUp() {
    if (reported) return;
    finishTime = card ? finishTime : playTime;
    reported = true;
    phase = "ended";
    card = "";
    onEnd({ won: false, passed: true, points: 0, seconds: Math.round(finishTime * 10) / 10 });
  }

  function endWin() {
    if (reported) return;
    reported = true;
    phase = "ended";
    onEnd({ won: true, passed: true, points: shownStars, seconds: Math.round(finishTime * 10) / 10 });
  }

  function resetRun() {
    progress = 0;
    playTime = 0;
    finishTime = 0;
    lane = 0;
    laneX = 0;
    octoX = 0;
    jumpT = 0;
    jumpQueued = false;
    pointerDuck = false;
    slideT = 0;
    stride = 0;
    shownStars = 0;
    chase = 210;
    chaseGoal = 100;
    lastHit = -10;
    hitCount = 0;
    shake = 0;
    card = "";
    cardTime = 0;
    reported = false;
    phase = "play";
    hits.length = 0;
    got.clear();
    cleared.clear();
    flies.length = 0;
    for (const k in wobble) delete wobble[k];
  }

  function occupied(p, ahead) {
    if (p.kind === "gap") return ahead <= 6 && ahead >= -24;
    return ahead <= 18 && ahead >= -18;
  }

  function bad(p) {
    const h = jumpH();
    if (p.kind === "gap") return h < 16;
    if (p.kind === "block") return Math.abs(laneX - p.lane) < 0.58;
    if (p.kind === "high") return !duckingNow() || h > 12;
    return h < 18;
  }

  function tickPlay(dt) {
    playTime += dt;
    const spd = runSpeed();
    progress += spd * dt;
    stride += dt * 14;
    slideT = Math.max(0, slideT - dt);
    shake = Math.max(0, shake - dt);
    if (jumpT > 0) jumpT -= dt;
    for (const id in wobble) {
      wobble[id] -= dt;
      if (wobble[id] <= 0) delete wobble[id];
    }
    laneX += (lane - laneX) * Math.min(1, dt * 8);
    octoX += (laneX - octoX) * Math.min(1, dt * 5);
    if (playTime < 0.85) chaseGoal = 100;
    else if (playTime - lastHit > 0.35) chaseGoal = Math.min(108, chaseGoal + 24 * dt);
    const pull = playTime < 0.9 ? 3.4 : 2.4;
    chase += (chaseGoal - chase) * Math.min(1, dt * pull);
    if (jumpQueued && jumpT <= 0) jumpT = JUMP_T;
    jumpQueued = false;

    const h = jumpH();
    for (let i = 0; i < STARS.length; i++) {
      if (got.has(i)) continue;
      const star = STARS[i];
      const ahead = star.s - progress;
      if (Math.abs(ahead) < 26 && Math.abs(laneX - star.lane) < 0.55 && Math.abs(h - star.h) < 22) {
        got.add(i);
        const p = project(star.lane * LANE, star.h, PLAYER_Z + ahead);
        flies.push({ x: p.x, y: p.y, t: 0, life: 0.36 });
        blip();
      }
    }
    for (const fly of flies) fly.t += dt;
    while (flies.length && flies[0].t >= flies[0].life) {
      flies.shift();
      shownStars += 1;
    }

    for (const p of PIECES) {
      if (cleared.has(p.id)) continue;
      const ahead = p.s - progress;
      if (ahead < -40) {
        cleared.add(p.id);
        continue;
      }
      if (!occupied(p, ahead)) continue;
      if (bad(p)) stumble(p.id);
      cleared.add(p.id);
      if (phase !== "play") return;
    }

    if (progress >= LENGTH) win();
  }

  function glowFor() {
    if (phase !== "play") return "";
    for (const p of PIECES) {
      if (p.id !== TEACH_JUMP && p.id !== TEACH_DUCK) continue;
      if (cleared.has(p.id)) continue;
      const ahead = p.s - progress;
      if (ahead < 24 || ahead > 520) continue;
      return p.id === TEACH_JUMP ? "jump" : "duck";
    }
    return "";
  }

  function nearest() {
    const spd = phase === "play" ? runSpeed() : SPEED_SLOW;
    let best = null;
    for (const p of PIECES) {
      if (cleared.has(p.id)) continue;
      const ahead = p.s - progress;
      if (ahead < -36 || ahead > spd * 1.15) continue;
      if (!best || ahead < best.ahead) best = { id: p.id, kind: p.kind, ahead, lane: p.lane };
    }
    return best;
  }

  function snapshot() {
    const m = layout();
    const near = nearest();
    const spd = phase === "play" ? runSpeed() : SPEED_SLOW;
    let act = null;
    if (near) {
      const lim = near.kind === "high" ? 150 : near.kind === "block" ? 240 : spd * 0.55;
      if (near.ahead < lim) act = near;
    }
    const glow = glowFor();
    return {
      phase: card === "win" ? "win" : card === "lose" ? "lose" : phase,
      x: progress,
      seconds: phase === "play" ? playTime : finishTime,
      clock: feelClock(phase === "play" ? playTime : finishTime),
      lane,
      laneX,
      stars: shownStars,
      starTotal: STARS.length,
      flying: flies.length,
      glow,
      jumping: jumpT > 0,
      ducking: duckingNow(),
      chase,
      hits: hits.slice(),
      act,
      speed: spd,
      targets: {
        jumpX: m.jump.x + m.jump.w / 2,
        jumpY: m.jump.y + m.jump.h / 2,
        duckX: m.duck.x + m.duck.w / 2,
        duckY: m.duck.y + m.duck.h / 2,
        giveX: m.give.x + m.give.w / 2,
        giveY: m.give.y + m.give.h / 2,
        againX: m.again.x + m.again.w / 2,
        againY: m.again.y + m.again.h / 2,
        nextX: m.next.x + m.next.w / 2,
        nextY: m.next.y + m.next.h / 2,
        cardX: m.next.x + m.next.w / 2,
        cardY: m.next.y + m.next.h / 2,
      },
    };
  }

  function sampleDrive() {
    usingDrive = !!drive;
    if (!drive || phase !== "play") return;
    const d = drive(snapshot()) || {};
    driveDuck = !!(d.duck || d.slide);
    if (d.left && !wasL) lane = Math.max(-1, lane - 1);
    if (d.right && !wasR) lane = Math.min(1, lane + 1);
    wasL = !!d.left;
    wasR = !!d.right;
    if (d.jump && !wasJ) jumpQueued = true;
    wasJ = !!d.jump;
  }

  function nudgeLane(dir) {
    lane = Math.max(-1, Math.min(1, lane + dir));
  }

  function onKeyDown(e) {
    const move = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "Space", "Enter"];
    if (move.indexOf(e.code) >= 0) e.preventDefault();
    keys[e.code] = true;
    if (e.repeat || phase !== "play") return;
    if (e.code === "ArrowLeft" || e.code === "KeyA") nudgeLane(-1);
    if (e.code === "ArrowRight" || e.code === "KeyD") nudgeLane(1);
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") jumpQueued = true;
  }
  function onKeyUp(e) {
    keys[e.code] = false;
  }

  function onPointerDown(e) {
    if (e.cancelable) e.preventDefault();
    syncView();
    const p = toLogical(e);
    const m = layout();
    if (card === "win") {
      if (cardTime >= 0.25 && hitRect(p, m.next)) endWin();
      else if (cardTime >= 0.25 && hitRect(p, m.again)) resetRun();
      return;
    }
    if (card === "lose") {
      if (cardTime < 0.25) return;
      if (hitRect(p, m.again)) resetRun();
      else if (hitRect(p, m.give)) endGiveUp();
      return;
    }
    if (phase !== "play") return;
    if (hitRect(p, m.give)) {
      endGiveUp();
      return;
    }
    swipe = { x: p.x, y: p.y, t: playTime, jump: hitRect(p, m.jump), duck: hitRect(p, m.duck) };
    if (swipe.jump) jumpQueued = true;
    if (swipe.duck) pointerDuck = true;
  }
  function onPointerUp(e) {
    const p = toLogical(e);
    if (phase === "play" && swipe && !swipe.jump && !swipe.duck) {
      const dx = p.x - swipe.x;
      const dy = p.y - swipe.y;
      const held = playTime - swipe.t;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) nudgeLane(dx > 0 ? 1 : -1);
      else if (dy < -42) jumpQueued = true;
      else if (dy > 42 && held < 0.28) slideT = 0.22;
    }
    pointerDuck = false;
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
    ctx.lineWidth = Math.max(1.5, r * 0.16);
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
    const lip = project(-HALF, 0, PLAYER_Z + 40);
    const far = project(-HALF, 64, 900);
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
    for (let z = 1550; z > 70; z -= 34) {
      const z2 = Math.max(46, z - 34);
      const sA = progress + (z - PLAYER_Z);
      const sB = progress + (z2 - PLAYER_Z);
      const holeA = inGapAt(sA);
      const holeB = inGapAt(sB);
      const a = project(-HALF, 0, z);
      const b = project(HALF, 0, z);
      const c = project(HALF, 0, z2);
      const d = project(-HALF, 0, z2);
      if (!(holeA && holeB)) {
        const lip = holeA !== holeB;
        const slab = lip ? (Math.floor(z / 34) % 2 ? "#f7f8fb" : "#d64545") : (Math.floor(z / 34) % 2 === 0 ? "#d5dde6" : "#c3ced8");
        if (!lip) {
          const aL = project(-HALF, -16, z);
          const cL = project(HALF, -16, z2);
          const dL = project(-HALF, -16, z2);
          const bL = project(HALF, -16, z);
          quad(d, c, cL, dL, "#8b97a3");
          quad(a, b, bL, aL, "#8b97a3");
        }
        quad(a, b, c, d, slab);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(d.x, d.y);
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(c.x, c.y);
        ctx.strokeStyle = "#1e2430";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (!holeA && !holeB && z > PLAYER_Z + 30 && z < 1100 && Math.floor(z / 34) % 4 === 0) {
        const w0 = project(-HALF - 2, 0, z);
        const w1 = project(-HALF - 2, 80, z);
        const w2 = project(-HALF - 2, 80, z2);
        const w3 = project(-HALF - 2, 0, z2);
        quad(w0, w1, w2, w3, "#f4f8ff");
        ctx.beginPath();
        ctx.moveTo(w1.x, w1.y);
        ctx.lineTo(w2.x, w2.y);
        ctx.strokeStyle = "#1e2430";
        ctx.lineWidth = 2;
        ctx.stroke();
        const win = project(-HALF - 2, 44, (z + z2) / 2);
        const ws = Math.max(3, win.s * 5);
        ctx.fillStyle = "#e7f2fb";
        ctx.fillRect(win.x - ws, win.y - ws * 0.7, ws * 1.2, ws);
        ctx.strokeStyle = "#1e2430";
        ctx.strokeRect(win.x - ws, win.y - ws * 0.7, ws * 1.2, ws);
      }
    }
    ctx.strokeStyle = "#5c6b7a";
    ctx.lineWidth = 2;
    for (const side of [-LANE * 0.5, LANE * 0.5]) {
      ctx.beginPath();
      let moved = false;
      for (let z = 1400; z > 90; z -= 28) {
        const s = progress + (z - PLAYER_Z);
        if (inGapAt(s)) { moved = false; continue; }
        const p = project(side, 1, z);
        if (!moved) { ctx.moveTo(p.x, p.y); moved = true; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
  }

  function paintPieces() {
    const list = PIECES.map((p) => ({ p, z: PLAYER_Z + (p.s - progress) }))
      .filter((o) => o.z > 60 && o.z < 1500)
      .sort((a, b) => b.z - a.z);
    for (const o of list) {
      const p = o.p;
      const z = o.z;
      const wob = wobble[p.id] || 0;
      ctx.save();
      if (wob > 0) {
        const c = project(0, 12, z);
        ctx.translate(c.x, c.y);
        ctx.rotate(Math.sin(wob * 40) * 0.08);
        ctx.translate(-c.x, -c.y);
      }
      if (p.kind === "low") paintFloorPipe(z);
      else if (p.kind === "crate") paintCargo(z);
      else if (p.kind === "block") paintColumn(z, p.lane);
      else if (p.kind === "high") paintOverhead(z);
      ctx.restore();
    }
    const dz = PLAYER_Z + (LENGTH - progress);
    if (dz > 50 && dz < 1500) {
      const y1 = project(-18, 52, dz);
      const y0 = project(-18, 0, dz);
      const x1 = project(18, 52, dz);
      ctx.fillStyle = "#ffd43b";
      ctx.fillRect(y1.x, y1.y, Math.max(8, x1.x - y1.x), Math.max(8, y0.y - y1.y));
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#1e2430";
      ctx.strokeRect(y1.x, y1.y, Math.max(8, x1.x - y1.x), Math.max(8, y0.y - y1.y));
    }
  }

  function deckSpan(z) {
    const left = project(-HALF + 2, 0, z);
    const right = project(HALF - 2, 0, z);
    return { left, right, span: Math.max(8, right.x - left.x), y: (left.y + right.y) / 2 };
  }

  function paintFloorPipe(z) {
    const d = deckSpan(z);
    const thick = Math.max(22, d.span * 0.28);
    ctx.beginPath();
    ctx.roundRect(d.left.x, d.y - thick, d.span, thick, thick * 0.5);
    ctx.fillStyle = "#8ea0b0";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.strokeStyle = "#e7eef5";
    ctx.lineWidth = Math.max(3, thick * 0.16);
    ctx.beginPath();
    ctx.moveTo(d.left.x + thick * 0.4, d.y - thick * 0.68);
    ctx.lineTo(d.right.x - thick * 0.4, d.y - thick * 0.68);
    ctx.stroke();
    ctx.fillStyle = "#6e8294";
    ctx.beginPath();
    ctx.ellipse(d.left.x, d.y - thick * 0.5, thick * 0.22, thick * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function paintCargo(z) {
    const left = project(-HALF + 10, 0, z);
    const right = project(HALF - 10, 0, z);
    const span = Math.max(8, right.x - left.x);
    const h = Math.max(18, span * 0.2);
    const y = (left.y + right.y) / 2;
    ctx.fillStyle = "#c4b29a";
    ctx.beginPath();
    ctx.roundRect(left.x, y - h, span, h, 4);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.strokeStyle = "#8d7b66";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left.x, y - h * 0.45);
    ctx.lineTo(right.x, y - h * 0.45);
    ctx.stroke();
  }

  function paintOverhead(z) {
    const left = project(-HALF, 0, z);
    const right = project(HALF, 0, z);
    const span = Math.max(10, right.x - left.x);
    const lift = Math.max(78, span * 0.9);
    const thick = Math.max(16, span * 0.16);
    const y = (left.y + right.y) / 2;
    const yBar = y - lift;
    ctx.fillStyle = "#5c6b7a";
    ctx.fillRect(left.x - 2, yBar, 8, lift);
    ctx.fillRect(right.x - 6, yBar, 8, lift);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.strokeRect(left.x - 2, yBar, 8, lift);
    ctx.strokeRect(right.x - 6, yBar, 8, lift);
    ctx.beginPath();
    ctx.roundRect(left.x - 4, yBar - thick, span + 8, thick, thick * 0.45);
    ctx.fillStyle = "#9aa7b3";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "#e7eef5";
    ctx.lineWidth = Math.max(2, thick * 0.18);
    ctx.beginPath();
    ctx.moveTo(left.x + 6, yBar - thick * 0.62);
    ctx.lineTo(right.x - 6, yBar - thick * 0.62);
    ctx.stroke();
  }

  function paintColumn(z, lane) {
    const base = project(lane * LANE, 0, z);
    const laneW = Math.abs(project(lane * LANE + 14, 0, z).x - project(lane * LANE - 14, 0, z).x);
    const span = Math.max(18, laneW);
    const h = Math.max(86, span * 3.4);
    ctx.beginPath();
    ctx.roundRect(base.x - span / 2, base.y - h, span, h, span * 0.45);
    ctx.fillStyle = "#7f93a6";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(base.x, base.y - h, span / 2, Math.max(4, span * 0.22), 0, 0, Math.PI * 2);
    ctx.fillStyle = "#c5d4e2";
    ctx.fill();
    ctx.stroke();
  }

  function paintStarsWorld() {
    for (let i = 0; i < STARS.length; i++) {
      if (got.has(i)) continue;
      const star = STARS[i];
      const z = PLAYER_Z + (star.s - progress);
      if (z < 80 || z > 1450) continue;
      const p = project(star.lane * LANE, star.h, z);
      paintStar(p.x, p.y, Math.max(5, p.s * 5.2));
    }
  }

  function suitLimb(x0, y0, x1, y1, x2, y2, w) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = w + 3.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = "#f4f6f8";
    ctx.lineWidth = w;
    ctx.stroke();
  }

  function paintSquatch() {
    const feet = project(laneX * LANE, jumpH(), PLAYER_Z);
    const sc = feet.s * 0.69;
    const duck = duckingNow() && jumpT <= 0;
    const swing = Math.sin(stride);
    const glance = lastHit > 0 && playTime - lastHit < 0.55;
    ctx.save();
    ctx.translate(feet.x, feet.y + 34);
    ctx.scale(sc, sc * (duck ? 0.62 : 1));
    const step = (side, phase) => {
      const hipX = side * 5.5;
      const hipY = -16;
      const kneeX = hipX + side * 1.5;
      const kneeY = -9 + phase * 2;
      const footX = hipX + side * 0.5;
      const footY = phase > 0 ? -2 - phase * 7 : 4 - phase * 2;
      suitLimb(hipX, hipY, kneeX, kneeY, footX, footY, 4.6);
      ctx.beginPath();
      ctx.ellipse(footX, footY, 3.2, 1.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#f4f6f8";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#1e2430";
      ctx.stroke();
    };
    step(-1, swing);
    step(1, -swing);
    ctx.beginPath();
    ctx.ellipse(0, -32, 12, 14, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f4f6f8";
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(0, -20);
    ctx.strokeStyle = "#c5d0da";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#d5e2ee";
    ctx.fillRect(-5, -40, 10, 12);
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 2;
    ctx.strokeRect(-5, -40, 10, 12);
    const pump = (side, phase) => {
      const sx = side * 11;
      const sy = -44;
      const handX = sx + side * 4;
      const handY = phase > 0 ? -46 - phase * 4 : -24;
      suitLimb(sx, sy, sx + side * 2, (sy + handY) / 2, handX, handY, 3.6);
    };
    pump(-1, swing);
    pump(1, -swing);
    ctx.beginPath();
    ctx.arc(0, -60, 14, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(186, 220, 242, 0.4)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1, -60, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#6b4428";
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(glance ? -14 : -14, -76, glance ? 16 : 11, 32);
    ctx.clip();
    ctx.translate(glance ? -4 : -2, -60);
    ctx.rotate(glance ? -0.7 : -0.2);
    drawSquatchHead(ctx, glance ? 2 : 8, 0, 13);
    ctx.scale(13 / 13.8, 13 / 13.8);
    drawPiece(ctx, "shades", 0, 3.1, 20);
    ctx.restore();
    drawPiece(ctx, "tophat", 0, -78, 16);
    ctx.restore();
  }

  function paintOctopus() {
    const hero = project(laneX * LANE, jumpH(), PLAYER_Z);
    const dist = Math.max(34, chase);
    const near = Math.max(0, Math.min(1, (168 - dist) / 120));
    const burst = Math.max(0, Math.min(1, playTime / 0.6));
    const sc = (0.72 + near * 1.15) * Math.max(0.35, burst);
    const ground = V.ground;
    const headTopFar = ground - 34;
    const headTopNear = hero.y + 26;
    let headTop = headTopFar + (headTopNear - headTopFar) * near + (1 - burst) * 150;
    headTop += Math.sin(stride * 2.5) * (3 + near * 6);
    let headY = headTop + 48 * sc;
    const beam = PIECES.some((p) => {
      const at = p.s - (progress - Math.min(chase, 90));
      return p.kind === "high" && at < 26 && at > -30;
    });
    const hopPiece = PIECES.find((p) => {
      const at = p.s - (progress - Math.min(chase, 90));
      return at < 34 && at > -30 && (p.kind === "low" || p.kind === "crate" || p.kind === "gap");
    });
    if (hopPiece) {
      const at = hopPiece.s - (progress - Math.min(chase, 90));
      headY -= Math.sin(Math.max(0, 1 - Math.abs(at) / 34) * Math.PI) * (16 + near * 10);
    }
    if (headY - 48 * sc < hero.y + 20) headY = hero.y + 20 + 48 * sc;
    const squish = beam ? 0.4 : 1;
    const cx = hero.x + (octoX - laneX) * 36 + Math.sin(stride * 1.5) * (6 + near * 10);
    const tipY = near > 0.78 ? hero.y + 8 : hero.y + 58;
    const arms = [-70, -36, -12, 8, 34, 68];
    arms.forEach((dx, i) => {
      const wave = Math.sin(stride * 3.1 + i * 1.2) * (10 + near * 8);
      const reach = i === 2 || i === 3 || i === 4 ? 1 : 0.35 + (i % 2) * 0.2;
      const endY = headY + (tipY - headY) * reach * squish;
      const endX = cx + dx * (0.55 + near * 0.25) + wave;
      ctx.beginPath();
      ctx.moveTo(cx + dx * 0.15, headY + 8);
      ctx.quadraticCurveTo(cx + dx * 0.55 + wave, (headY + endY) / 2 + 16, endX, endY);
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 8 + near * 8;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.strokeStyle = "#ee8aa0";
      ctx.lineWidth = 5 + near * 5;
      ctx.stroke();
    });
    if (sc < 0.08) return;
    ctx.save();
    ctx.translate(cx, headY);
    ctx.scale(sc, sc * squish);
    ctx.beginPath();
    ctx.ellipse(0, 8, 28, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f7f8fb";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -18, 24, 0, Math.PI * 2);
    ctx.fillStyle = "#ee8aa0";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -18, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#1a1c22";
    ctx.beginPath();
    ctx.arc(-8, -24, 5, 0, Math.PI * 2);
    ctx.arc(8, -26, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f7f8fb";
    ctx.beginPath();
    ctx.arc(-9, -26, 1.6, 0, Math.PI * 2);
    ctx.arc(7, -28, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -12, 6, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.fillStyle = "#1a1c22";
    ctx.fillRect(-8, -50, 16, 12);
    ctx.fillRect(-11, -40, 22, 5);
    ctx.restore();
  }

  function roundButton(b, label, held, glow) {
    const r = b.w / 2;
    const cx = b.x + r;
    const cy = b.y + r;
    if (glow) {
      const pulse = 0.55 + 0.45 * Math.sin(playTime * 7);
      ctx.beginPath();
      ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#8fdcff";
      ctx.globalAlpha = 0.45 + 0.55 * pulse;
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
    ctx.font = "bold " + Math.max(14, Math.round(b.w * (label.length > 6 ? 0.15 : 0.2))) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, cy + 1);
  }

  function cardButton(b, label) {
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 28);
    ctx.fillStyle = "#2bc48a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px \"Trebuchet MS\", Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2);
  }

  function paintHud(starHud) {
    const w = V.w;
    const timeLabel = feelClock(phase === "play" ? playTime : finishTime);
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
    starHud.x = starHudX;
    starHud.y = hudY;
  }

  function paintWorld() {
    const w = V.w;
    const h = V.h;
    const horizon = V.ground * 0.34;
    const jx = shake > 0 ? Math.sin(shake * 80) * 6 : 0;
    ctx.save();
    ctx.translate(jx, 0);
    ctx.fillStyle = "#1b2140";
    ctx.fillRect(-8, 0, w + 16, h);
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
    paintStarsWorld();
    paintPieces();
    paintOctopus();
    paintSquatch();
    ctx.restore();
    const starHud = { x: w / 2, y: 28 };
    paintHud(starHud);
    for (const fly of flies) {
      const u = Math.max(0, Math.min(1, fly.t / fly.life));
      const x = fly.x + (starHud.x - fly.x) * u;
      const y = fly.y + (starHud.y - fly.y) * u - Math.sin(u * Math.PI) * 28;
      paintStar(x, y, 16 - u * 6);
    }
    if (phase === "play") {
      const g = layout().give;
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
      ctx.fillText(WORDS.giveUp, g.x + g.w / 2, g.y + g.h / 2);
    }
    ctx.fillStyle = "#f1f3f6";
    ctx.fillRect(0, V.ground, w, h - V.ground);
    const m = layout();
    const glow = glowFor();
    roundButton(m.duck, WORDS.duck, duckingNow(), glow === "duck");
    roundButton(m.jump, WORDS.jump, false, glow === "jump");
  }

  function paintCard() {
    paintWorld();
    ctx.fillStyle = "rgba(27, 30, 38, 0.45)";
    ctx.fillRect(0, 0, V.w, V.h);
    const m = layout();
    const cw = Math.min(V.w - 28, 520);
    const ch = m.panelH;
    const x = (V.w - cw) / 2;
    const y = m.panelY;
    ctx.fillStyle = "#fffdf8";
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, 22);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#1e2430";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold " + (V.phone ? 26 : 32) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillText(card === "win" ? WORDS.win : WORDS.lose, V.w / 2, y + 58);
    if (card === "win") {
      ctx.font = "bold " + (V.phone ? 28 : 34) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText(feelClock(finishTime), V.w / 2, y + 108);
      ctx.font = "bold " + (V.phone ? 22 : 26) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText("★ " + shownStars + "/" + STARS.length, V.w / 2, y + 150);
      const bt = bestTime == null ? finishTime : bestTime;
      const bs = bestStars == null ? shownStars : bestStars;
      ctx.font = "bold 18px \"Trebuchet MS\", Arial, sans-serif";
      ctx.fillText(feelClock(bt) + "   ★ " + bs, V.w / 2, y + 188);
      cardButton(m.again, WORDS.again);
      cardButton(m.next, WORDS.next);
    } else {
      cardButton(m.again, WORDS.again);
      cardButton(m.give, WORDS.giveUp);
    }
  }

  function paint() {
    syncView();
    if (card === "win" || card === "lose") paintCard();
    else paintWorld();
  }

  function frame(now) {
    if (!running) return;
    const t = now || performance.now();
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    syncView();
    if (card === "win" || card === "lose") cardTime += dt * speedMul;
    else if (phase === "play") {
      bank += dt * speedMul;
      if (bank > 0.45) bank = 0.45;
      let steps = 0;
      while (bank >= 1 / 60 && steps < 48) {
        bank -= 1 / 60;
        steps += 1;
        sampleDrive();
        tickPlay(1 / 60);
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

  syncView();
  raf = requestAnimationFrame(frame);
  return { stop, snapshot };
}
