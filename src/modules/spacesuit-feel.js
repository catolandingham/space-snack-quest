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

const PLAYER_Z = 100;
const SPEED_SLOW = 170;
const SPEED_FAST = 196;
const SLOW_UNTIL = 2200;
const HALF = 50;
const LANE = 28;
const JUMP_T = 0.7;
const JUMP_H = 48;
const LENGTH = 8200;
const MOPS_S = 4100;
const SEE = 920;
const ENDING_LEN = 5.2;
const DANCE = 2;
const GRAB_LEN = 1.2;
const PAIR = 8;
const DANGER = "#DC2626";
const HOLE = "#0B132B";
const GRATE = "#1E293B";
const RAIL = "#475569";
const PIPE_TOP = 15;
const BEAM_BOTTOM = 56;
const BEAM_TOP = 74;
const SLIDE = 0.15;
const HATCH_S = LENGTH + 160;
const GRAB_TAKE = 0.45;
const LAND = 0.14;
const INK = "#1e2430";
const PINK = "#ee8aa0";

const PIECES = Object.freeze([
  { id: "low0", kind: "low", s: 800, lane: 0 },
  { id: "high1", kind: "high", s: 1680, lane: 0 },
  { id: "drop2", kind: "drop", s: 2580, lane: 1 },
  { id: "crate3", kind: "crate", s: 3480, lane: 0 },
  { id: "duct4", kind: "duct", s: 4280, lane: 0 },
  { id: "swing5", kind: "swing", s: 4880, lane: 0 },
  { id: "low6", kind: "low", s: 5580, lane: 0 },
  { id: "high7", kind: "high", s: 6060, lane: 0 },
  { id: "block8", kind: "block", s: 6880, lane: 0, span: 2 },
  { id: "gap9", kind: "gap", s: 7620, lane: 0 },
  { id: "boostA", kind: "boost", s: 2140, lane: -1 },
  { id: "boostB", kind: "boost", s: 5120, lane: 0 },
  { id: "boostC", kind: "boost", s: 6400, lane: 1 },
]);

function trail() {
  const out = [];
  const line = (from, to, lane) => {
    for (let s = from; s <= to; s += 150) out.push({ s, lane, h: 16 });
  };
  line(200, 1500, 0);
  line(1880, 2480, 1);
  line(2780, 5400, 1);
  line(6200, 6760, -1);
  line(7100, 7480, -1);
  const jumps = [
    { s: 800, lane: 0 },
    { s: 3480, lane: 1 },
    { s: 5580, lane: 1 },
    { s: 7620, lane: -1 },
  ];
  for (const j of jumps) {
    out.push({ s: j.s - 100, lane: j.lane, h: 18 });
    out.push({ s: j.s, lane: j.lane, h: 52, n: j.s === 800 ? 5 : 1 });
    out.push({ s: j.s + 100, lane: j.lane, h: 18 });
  }
  out.push({ s: 6840, lane: -1, h: 20, n: 5 });
  out.push({ s: 7740, lane: -1, h: 16, n: 5 });
  return Object.freeze(out);
}

const STARS = trail();

const TEACH_JUMP = "low0";
const TEACH_DUCK = "high1";

function starBank() {
  let n = 0;
  for (const s of STARS) n += s.n || 1;
  return n;
}

function feelClock(t) {
  const s = Math.max(0, Math.round(t));
  return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
}

function bend() {
  return 0;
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
  let chase = 160;
  let chaseGoal = 150;
  let lastHit = -10;
  let hitCount = 0;
  let endingT = 0;
  let shake = 0;
  let boostT = 0;
  let dragT = 0;
  let duckVis = 0;
  let landT = 0;
  let grabT = 0;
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

  function cam() {
    const horizon = V.h * 0.3;
    const sNear = (V.w * 0.96) / (HALF * 2);
    const focal = PLAYER_Z * sNear;
    const feetY = V.h * 0.78;
    return { horizon, focal, camH: (feetY - horizon) / sNear, sNear };
  }

  function project(localX, y, z) {
    const c = cam();
    const zz = Math.max(28, z);
    const s = c.focal / zz;
    return {
      x: V.w * 0.5 + localX * s - laneX * 8,
      y: c.horizon + (c.camH - y) * s,
      s,
    };
  }

  function runSpeed() {
    let v = SPEED_SLOW;
    if (progress >= SLOW_UNTIL) {
      const u = Math.min(1, (progress - SLOW_UNTIL) / 480);
      v = SPEED_SLOW + (SPEED_FAST - SPEED_SLOW) * u;
    }
    if (boostT > 0) v *= 1.45;
    if (dragT > 0) v *= 0.82;
    return v;
  }

  function jumpH() {
    if (jumpT <= 0) return 0;
    const u = 1 - jumpT / JUMP_T;
    return 4 * JUMP_H * u * (1 - u);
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
    return PIECES.some((p) => p.kind === "gap" && s > p.s - 14 && s < p.s + 36);
  }

  function dropAt(s) {
    return PIECES.find((p) => p.kind === "drop" && s > p.s - 20 && s < p.s + 42) || null;
  }

  function stumble(id) {
    if (hits[hits.length - 1] === id) return;
    hits.push(id);
    shake = 0.22;
    wobble[id] = 0.4;
    jumpT = 0;
    chaseGoal = Math.max(34, chase - 90);
    chase = chaseGoal;
    dragT = 1.15;
    hitCount += 1;
    const close = lastHit > 0 && playTime - lastHit < PAIR;
    lastHit = playTime;
    if (close || hitCount >= 3 || chase < 30) lose();
  }

  function lose() {
    if (phase !== "play") return;
    finishTime = playTime;
    phase = "grab";
    grabT = 0;
    chase = 30;
    chaseGoal = 30;
  }

  function win() {
    if (phase !== "play" && phase !== "ending") return;
    shownStars += flies.length;
    flies.length = 0;
    if (phase === "play") finishTime = playTime;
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
    chase = 160;
    chaseGoal = 150;
    lastHit = -10;
    hitCount = 0;
    shake = 0;
    boostT = 0;
    dragT = 0;
    duckVis = 0;
    landT = 0;
    grabT = 0;
    card = "";
    cardTime = 0;
    reported = false;
    phase = "play";
    endingT = 0;
    hits.length = 0;
    got.clear();
    cleared.clear();
    flies.length = 0;
    for (const k in wobble) delete wobble[k];
  }

  function hereLane() {
    return Math.max(-1, Math.min(1, Math.round(laneX)));
  }

  function openLane(p) {
    if (p.kind === "drop") return p.lane;
    const span = p.span || 1;
    const blocked = [];
    for (let i = 0; i < span; i++) blocked.push(p.lane + i);
    const open = [-1, 0, 1].filter((n) => blocked.indexOf(n) < 0);
    let best = open[0];
    for (const n of open) if (Math.abs(n - lane) < Math.abs(best - lane)) best = n;
    return best;
  }

  function hitsLane(p) {
    const here = hereLane();
    if (p.kind === "drop") return here !== p.lane;
    if (p.kind === "block") {
      const span = p.span || 1;
      for (let i = 0; i < span; i++) if (here === p.lane + i) return true;
      return false;
    }
    return true;
  }

  function occupied(p, ahead) {
    if (p.kind === "gap" || p.kind === "drop") return ahead <= 10 && ahead >= -30;
    return ahead <= 16 && ahead >= -16;
  }

  function bad(p) {
    const h = jumpH();
    if (p.kind === "gap" || p.kind === "drop") return p.kind === "gap" ? h < PIPE_TOP + 4 : hitsLane(p);
    if (p.kind === "block") return hitsLane(p);
    if (p.kind === "high" || p.kind === "duct" || p.kind === "swing") return !duckingNow() || h > 10;
    return h < PIPE_TOP + 3;
  }

  function tickPlay(dt) {
    playTime += dt;
    const spd = runSpeed();
    progress += spd * dt;
    stride += dt * 14;
    slideT = Math.max(0, slideT - dt);
    shake = Math.max(0, shake - dt);
    boostT = Math.max(0, boostT - dt);
    dragT = Math.max(0, dragT - dt);
    const wantDuck = duckingNow() ? 1 : 0;
    duckVis += (wantDuck - duckVis) * Math.min(1, dt * (wantDuck ? 16 : 9));
    landT = Math.max(0, landT - dt);
    if (jumpT > 0) {
      jumpT -= dt * (wantDuck ? 3 : 1);
      if (jumpT <= 0) landT = LAND;
    }
    for (const id in wobble) {
      wobble[id] -= dt;
      if (wobble[id] <= 0) delete wobble[id];
    }
    const step = Math.min(Math.abs(lane - laneX), dt / SLIDE);
    laneX += Math.sign(lane - laneX) * step;
    octoX += (laneX - octoX) * Math.min(1, dt * 3);
    if (playTime < 0.7) chaseGoal = 150;
    else if (playTime - lastHit > 6.5) chaseGoal = Math.min(190, chaseGoal + 16 * dt);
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
        flies.push({ x: p.x, y: p.y, t: 0, life: 0.36, n: star.n || 1 });
        blip();
      }
    }
    for (const fly of flies) fly.t += dt;
    while (flies.length && flies[0].t >= flies[0].life) {
      shownStars += flies[0].n || 1;
      flies.shift();
    }

    for (const p of PIECES) {
      if (cleared.has(p.id)) continue;
      const ahead = p.s - progress;
      if (ahead < -40) {
        cleared.add(p.id);
        continue;
      }
      if (p.kind === "boost") {
        if (ahead > 16) continue;
        if (Math.abs(laneX - p.lane) < 0.6) {
          boostT = 3;
          chaseGoal = Math.min(170, chase + 55);
          chase = chaseGoal;
        }
        cleared.add(p.id);
        continue;
      }
      if (!occupied(p, ahead)) continue;
      if (bad(p)) {
        if (p.kind === "gap" || p.kind === "drop") lose();
        else stumble(p.id);
      }
      cleared.add(p.id);
      if (phase !== "play") return;
    }

    if (progress >= LENGTH) beginEnding();
  }

  function beginEnding() {
    if (phase !== "play") return;
    finishTime = playTime;
    phase = "ending";
    endingT = 0;
  }

  function glowFor() {
    if (phase !== "play") return "";
    for (const p of PIECES) {
      if (p.id !== TEACH_JUMP && p.id !== TEACH_DUCK && p.id !== "drop2") continue;
      if (cleared.has(p.id)) continue;
      const ahead = p.s - progress;
      if (ahead < 24 || ahead > 520) continue;
      if (p.id === TEACH_JUMP) return "jump";
      if (p.id === TEACH_DUCK) return "duck";
      if (p.id === "drop2") return p.lane > 0 ? "right" : "left";
    }
    return "";
  }

  function nearest() {
    const spd = phase === "play" ? runSpeed() : SPEED_SLOW;
    let best = null;
    for (const p of PIECES) {
      if (p.kind === "boost") continue;
      if (cleared.has(p.id)) continue;
      const ahead = p.s - progress;
      if (ahead < -36 || ahead > spd * 1.15) continue;
      const lane = p.kind === "drop" || p.kind === "block" ? openLane(p) : p.lane;
      if (!best || ahead < best.ahead) best = { id: p.id, kind: p.kind, ahead, lane };
    }
    return best;
  }

  function snapshot() {
    const m = layout();
    const near = nearest();
    const spd = phase === "play" ? runSpeed() : SPEED_SLOW;
    let act = null;
    if (near) {
      const duck = near.kind === "high" || near.kind === "duct" || near.kind === "swing";
      const move = near.kind === "drop" || near.kind === "block";
      const lim = duck ? 180 : move ? 520 : spd * 0.36;
      if (near.ahead < lim) act = near;
    }
    const glow = glowFor();
    return {
      phase: card === "win" ? "win" : card === "lose" ? "lose" : phase,
      ending: endingT,
      x: progress,
      seconds: phase === "play" ? playTime : finishTime,
      clock: feelClock(phase === "play" ? playTime : finishTime),
      lane,
      laneX,
      stars: shownStars,
      starTotal: starBank(),
      flying: flies.length,
      glow,
      jumping: jumpT > 0,
      ducking: duckingNow(),
      chase,
      hits: hits.slice(),
      hat: lastHit > 0 ? Math.max(0, (playTime - lastHit) / 0.6) : 0,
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
    const bands = ["#ffe9c9", "#f2a65a", "#ffd9a8", "#e98a4a", "#ffe9c9", "#f2a65a", "#ffd9a8", "#e98a4a", "#ffe9c9"];
    const bh = (2 * r) / bands.length;
    for (let i = 0; i < bands.length; i++) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(cx - r, cy - r + i * bh, r * 2, bh + 1);
    }
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.42, cy + r * 0.6, r * 0.13, r * 0.06, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = "#e5533d";
    ctx.fill();
    const shade = ctx.createRadialGradient(cx + r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
    shade.addColorStop(0, "rgba(255,255,255,0.12)");
    shade.addColorStop(0.62, "rgba(0,0,0,0)");
    shade.addColorStop(0.86, "rgba(18,14,30,0.42)");
    shade.addColorStop(1, "rgba(18,14,30,0.78)");
    ctx.fillStyle = shade;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  function dome() {
    const horizon = cam().horizon;
    const r = V.phone ? V.w * 0.62 : V.h * 0.42;
    return { r, cx: -r * (V.phone ? 0.3 : 0.2), cy: horizon + r * 0.75 };
  }

  function paintDome() {
    const { r, cx, cy } = dome();
    const shade = ctx.createRadialGradient(cx + r * 0.42, cy - r * 0.45, r * 0.06, cx, cy, r);
    shade.addColorStop(0, "#ffffff");
    shade.addColorStop(0.45, "#d9e4ef");
    shade.addColorStop(0.85, "#97aabd");
    shade.addColorStop(1, "#6f849a");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = "rgba(30,36,48,0.32)";
    ctx.lineWidth = 2;
    for (const k of [-0.5, -0.1, 0.3]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * k, r * Math.sqrt(1 - k * k), r * 0.16, 0, 0, Math.PI);
      ctx.stroke();
    }
    for (const k of [0.35, 0.7]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * k, r, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    const band = -0.3;
    const bandR = r * Math.sqrt(1 - band * band);
    for (const a of [0.35, 0.75, 1.15]) {
      const x = cx + Math.sin(a) * bandR;
      const y = cy + r * band + Math.cos(a) * r * 0.16;
      const ww = r * 0.08 * Math.cos(a) + 2;
      ctx.beginPath();
      ctx.roundRect(x - ww / 2, y - r * 0.05, ww, r * 0.1, 3);
      ctx.fillStyle = "#e7f2fb";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.restore();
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

  function deckAt(s) {
    if (inGapAt(s)) return null;
    const drop = dropAt(s);
    if (!drop) return { x0: -HALF, x1: HALF, cut: null };
    if (drop.lane > 0) return { x0: 4, x1: HALF, cut: 4 };
    return { x0: -HALF, x1: -4, cut: -4 };
  }

  function paintVoid(x0, x1, zFar, zNear) {
    if (x1 - x0 < 4 || zFar - zNear < 8) return;
    const a = project(x0, 0, zFar);
    const b = project(x1, 0, zFar);
    const c = project(x1, 0, zNear);
    const d = project(x0, 0, zNear);
    quad(a, b, c, d, HOLE);
    ctx.fillStyle = "#f7f8fb";
    const sNear = progress + (zNear - PLAYER_Z);
    const sFar = progress + (zFar - PLAYER_Z);
    for (let s = Math.floor(sNear / 36) * 36; s <= sFar; s += 36) {
      const z = PLAYER_Z + (s - progress);
      if (z < zNear || z > zFar) continue;
      for (let x = x0 + 10; x < x1 - 6; x += 16) {
        const n = Math.abs((Math.floor(s / 12) * 5 + Math.floor(x) * 3) | 0);
        if (n % 4 !== 0) continue;
        const p = project(x, -2, z);
        ctx.globalAlpha = 0.9;
        const w = n % 8 === 0 ? 2.4 : 1.5;
        ctx.fillRect(p.x, p.y, w, w);
      }
    }
    ctx.globalAlpha = 1;
  }

  function paintDeck(x0, x1, zFar, zNear) {
    if (x1 - x0 < 3 || zFar - zNear < 6) return;
    const a = project(x0, 0, zFar);
    const b = project(x1, 0, zFar);
    const c = project(x1, 0, zNear);
    const d = project(x0, 0, zNear);
    quad(a, b, c, d, GRATE);
    ctx.beginPath();
    for (let x = -HALF + 100 / 6; x < HALF - 1; x += 100 / 6) {
      if (x <= x0 + 1 || x >= x1 - 1) continue;
      const f = project(x, 0, zFar);
      const n = project(x, 0, zNear);
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(n.x, n.y);
    }
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = "#2b3a50";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (const side of [-1, 1]) {
      const x = side * HALF;
      if (x < x0 - 0.5 || x > x1 + 0.5) continue;
      const inner = x - side * 4;
      const f0 = project(x, 0, zFar);
      const n0 = project(x, 0, zNear);
      const f1 = project(inner, 0, zFar);
      const n1 = project(inner, 0, zNear);
      quad(f0, n0, n1, f1, RAIL);
      ctx.beginPath();
      ctx.moveTo(f0.x, f0.y);
      ctx.lineTo(n0.x, n0.y);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function paintCutZ(x, zFar, zNear) {
    const steps = 8;
    for (let i = 0; i < steps; i++) {
      const z0 = zFar + (zNear - zFar) * (i / steps);
      const z1 = zFar + (zNear - zFar) * ((i + 1) / steps);
      const a = project(x, 0, z0);
      const b = project(x, 0, z1);
      const aL = project(x, -12, z0);
      const bL = project(x, -12, z1);
      quad(a, b, bL, aL, "#334155");
    }
    const a = project(x, 0, zFar);
    const b = project(x, 0, zNear);
    const aL = project(x, -12, zFar);
    const bL = project(x, -12, zNear);
    ctx.beginPath();
    ctx.moveTo(aL.x, aL.y);
    ctx.lineTo(bL.x, bL.y);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function paintEdgeFace(z, x0, x1) {
    const tl = project(x0, 0, z);
    const tr = project(x1, 0, z);
    const br = project(x1, -12, z);
    const bl = project(x0, -12, z);
    quad(tl, tr, br, bl, "#334155");
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.closePath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function paintEdgeLip(z, x0, x1) {
    const l = project(x0, 0, z);
    const r = project(x1, 0, z);
    ctx.beginPath();
    ctx.moveTo(l.x, l.y);
    ctx.lineTo(r.x, r.y);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  function holeOf(p) {
    const start = p.kind === "gap" ? p.s - 14 : p.s - 20;
    const end = p.kind === "gap" ? p.s + 36 : p.s + 42;
    if (p.kind === "gap") return { start, end, x0: -HALF, x1: HALF };
    return p.lane > 0 ? { start, end, x0: -HALF, x1: 4 } : { start, end, x0: -4, x1: HALF };
  }

  function paintRoad() {
    const holes = PIECES.filter((p) => p.kind === "gap" || p.kind === "drop").map(holeOf);
    paintBraces();
    for (let z = PLAYER_Z + SEE + 40; z > 50; z -= 28) {
      const z2 = Math.max(30, z - 28);
      const sFar = progress + (z - PLAYER_Z);
      const sNear = progress + (z2 - PLAYER_Z);
      const marks = [sNear, sFar];
      for (const hole of holes) {
        if (hole.start > sNear + 0.5 && hole.start < sFar - 0.5) marks.push(hole.start);
        if (hole.end > sNear + 0.5 && hole.end < sFar - 0.5) marks.push(hole.end);
      }
      marks.sort((a, b) => a - b);
      for (let i = marks.length - 2; i >= 0; i--) {
        const a = marks[i];
        const b = marks[i + 1];
        if (b - a < 1) continue;
        const mid = (a + b) / 2;
        const zA = PLAYER_Z + (b - progress);
        const zB = PLAYER_Z + (a - progress);
        const deck = deckAt(mid);
        if (!deck) paintVoid(-HALF, HALF, zA, zB);
        else {
          if (deck.x0 > -HALF + 1) paintVoid(-HALF, deck.x0, zA, zB);
          if (deck.x1 < HALF - 1) paintVoid(deck.x1, HALF, zA, zB);
          paintDeck(deck.x0, deck.x1, zA, zB);
          if (deck.cut != null) paintCutZ(deck.cut, zA, zB);
        }
        for (const hole of holes) {
          if (Math.abs(a - hole.start) > 0.5) continue;
          const zEnd = PLAYER_Z + (hole.end - progress);
          if (zEnd < PLAYER_Z + SEE + 40) paintEdgeFace(zEnd, hole.x0, hole.x1);
        }
      }
    }
    for (const hole of holes) {
      const zStart = PLAYER_Z + (hole.start - progress);
      if (zStart > 40 && zStart < PLAYER_Z + SEE) paintEdgeLip(zStart, hole.x0, hole.x1);
    }
    paintRails();
  }

  function railOpen(side, s) {
    if (inGapAt(s)) return false;
    const drop = dropAt(s);
    if (drop && ((drop.lane > 0 && side < 0) || (drop.lane < 0 && side > 0))) return false;
    return s < HATCH_S;
  }

  function paintRailLine(side, y, width) {
    ctx.beginPath();
    let moved = false;
    for (let z = PLAYER_Z + SEE; z > 40; z -= 14) {
      const s = progress + (z - PLAYER_Z);
      if (!railOpen(side, s)) { moved = false; continue; }
      const p = project(side * HALF, y, z);
      if (!moved) { ctx.moveTo(p.x, p.y); moved = true; }
      else ctx.lineTo(p.x, p.y);
    }
    ctx.lineCap = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + 2.5;
    ctx.stroke();
    ctx.strokeStyle = RAIL;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function braceSpots() {
    const step = 78;
    const out = [];
    const first = Math.floor((progress - 80) / step) * step;
    for (let s = first; s < progress + SEE; s += step) {
      const z = PLAYER_Z + (s - progress);
      if (z < 40 || z > PLAYER_Z + SEE) continue;
      out.push({ s, z });
    }
    return out;
  }

  function paintBraces() {
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      const chord = [];
      for (const { s, z } of braceSpots().reverse()) {
        if (!railOpen(side, s)) { chord.push(null); continue; }
        const low = project(side * (HALF + 24), -24, z);
        const edgeA = project(side * HALF, -2, z + 30);
        const edgeB = project(side * HALF, -2, z - 30);
        chord.push(low);
        ctx.beginPath();
        ctx.moveTo(edgeA.x, edgeA.y);
        ctx.lineTo(low.x, low.y);
        ctx.lineTo(edgeB.x, edgeB.y);
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(3, low.s * 2.6);
        ctx.stroke();
        ctx.strokeStyle = RAIL;
        ctx.lineWidth = Math.max(1.6, low.s * 1.6);
        ctx.stroke();
      }
      ctx.beginPath();
      let moved = false;
      for (const p of chord) {
        if (!p) { moved = false; continue; }
        if (!moved) { ctx.moveTo(p.x, p.y); moved = true; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.strokeStyle = RAIL;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  function paintRails() {
    for (const side of [-1, 1]) {
      paintRailLine(side, 14, 2.6);
      for (const { s, z } of braceSpots()) {
        if (!railOpen(side, s)) continue;
        const foot = project(side * HALF, 0, z);
        const top = project(side * HALF, 30, z);
        ctx.beginPath();
        ctx.moveTo(foot.x, foot.y);
        ctx.lineTo(top.x, top.y);
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(3, foot.s * 2.4);
        ctx.stroke();
        ctx.strokeStyle = RAIL;
        ctx.lineWidth = Math.max(1.6, foot.s * 1.4);
        ctx.stroke();
      }
      paintRailLine(side, 30, 4);
    }
  }

  function dropShadow(x, y, rx, ry) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(x, y + 3, Math.max(4, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function paintPieces() {
    const list = PIECES.map((p) => ({ p, z: PLAYER_Z + (p.s - progress) }))
      .filter((o) => o.z > 55 && o.z < PLAYER_Z + SEE)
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
      if (p.kind !== "gap" && p.kind !== "drop") {
        const deck = project(p.lane ? p.lane * LANE : 0, 0, z);
        dropShadow(deck.x, deck.y, Math.max(10, deck.s * 16), Math.max(4, deck.s * 5));
      }
      if (p.kind === "low") paintFloorPipe(z);
      else if (p.kind === "crate") paintCargo(z);
      else if (p.kind === "block") paintBlock(z, p.lane, p.span || 1);
      else if (p.kind === "high") paintOverhead(z);
      else if (p.kind === "duct") paintDuct(z);
      else if (p.kind === "swing") paintSwing(z);
      else if (p.kind === "boost") paintBoost(z, p.lane);
      ctx.restore();
    }
  }

  function deckSpan(z) {
    const left = project(-HALF + 2, 0, z);
    const right = project(HALF - 2, 0, z);
    return { left, right, span: Math.max(8, right.x - left.x), y: (left.y + right.y) / 2 };
  }

  function paintFloorPipe(z) {
    const topL = project(-HALF + 4, PIPE_TOP, z);
    const botL = project(-HALF + 4, 0, z);
    const topR = project(HALF - 4, PIPE_TOP, z);
    const h = Math.max(6, botL.y - topL.y);
    const x = topL.x;
    const w = Math.max(8, topR.x - topL.x);
    ctx.beginPath();
    ctx.roundRect(x, topL.y, w, h, h * 0.5);
    ctx.fillStyle = DANGER;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, topL.y + h * 0.5, h * 0.34, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#991b1b";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + w, topL.y + h * 0.5, h * 0.34, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function paintOverhead(z) {
    const topL = project(-HALF, BEAM_TOP, z);
    const botL = project(-HALF, BEAM_BOTTOM, z);
    const topR = project(HALF, BEAM_TOP, z);
    const h = Math.max(6, botL.y - topL.y);
    const x = topL.x;
    const w = Math.max(10, topR.x - topL.x);
    const post = Math.max(5, h * 0.55);
    const deckL = project(-HALF, 0, z);
    const deckR = project(HALF, 0, z);
    ctx.fillStyle = DANGER;
    ctx.fillRect(x, botL.y, post, deckL.y - botL.y);
    ctx.fillRect(x + w - post, botL.y, post, deckR.y - botL.y);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.strokeRect(x, botL.y, post, deckL.y - botL.y);
    ctx.strokeRect(x + w - post, botL.y, post, deckR.y - botL.y);
    ctx.beginPath();
    ctx.roundRect(x - 4, topL.y, w + 8, h, h * 0.4);
    ctx.fillStyle = DANGER;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  function paintCargo(z) {
    const frontL = project(-HALF + 10, PIPE_TOP, z);
    const frontR = project(HALF - 10, PIPE_TOP, z);
    const backL = project(-HALF + 16, PIPE_TOP, z + 26);
    const backR = project(HALF - 16, PIPE_TOP, z + 26);
    const deckL = project(-HALF + 10, 0, z);
    const deckR = project(HALF - 10, 0, z);
    ctx.beginPath();
    ctx.moveTo(backL.x, backL.y);
    ctx.lineTo(backR.x, backR.y);
    ctx.lineTo(frontR.x, frontR.y);
    ctx.lineTo(frontL.x, frontL.y);
    ctx.closePath();
    ctx.fillStyle = "#991b1b";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(frontL.x, frontL.y);
    ctx.lineTo(frontR.x, frontR.y);
    ctx.lineTo(deckR.x, deckR.y);
    ctx.lineTo(deckL.x, deckL.y);
    ctx.closePath();
    ctx.fillStyle = DANGER;
    ctx.fill();
    ctx.stroke();
    const band = (frontL.y + deckL.y) / 2;
    ctx.beginPath();
    ctx.moveTo(frontL.x, band);
    ctx.lineTo(frontR.x, band + (frontR.y - frontL.y));
    ctx.strokeStyle = "#7f1d1d";
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  function paintDuct(z) {
    const topL = project(-HALF - 4, BEAM_TOP, z);
    const botL = project(-HALF - 4, BEAM_BOTTOM, z);
    const topR = project(HALF + 4, BEAM_TOP, z);
    const h = Math.max(6, botL.y - topL.y);
    const x = topL.x;
    const w = Math.max(10, topR.x - topL.x);
    const hang = project(-HALF - 4, BEAM_TOP + 28, z);
    ctx.beginPath();
    ctx.moveTo(x + 8, botL.y);
    ctx.lineTo(hang.x, hang.y);
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = Math.max(3, h * 0.35);
    ctx.stroke();
    ctx.strokeStyle = "#9aa7b4";
    ctx.lineWidth = Math.max(2, h * 0.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(x, topL.y, w, h, h * 0.45);
    ctx.fillStyle = DANGER;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.strokeStyle = "#7f1d1d";
    ctx.lineWidth = Math.max(2, h * 0.16);
    ctx.beginPath();
    ctx.moveTo(x + 8, topL.y + h * 0.32);
    ctx.lineTo(x + w - 8, topL.y + h * 0.32);
    ctx.stroke();
  }

  function paintSwing(z) {
    const pivot = project(-HALF + 4, BEAM_BOTTOM, z);
    const reach = project(HALF - 6, BEAM_BOTTOM, z);
    const len = Math.max(12, reach.x - pivot.x);
    const ang = Math.sin(playTime * 2.6) * 0.2;
    ctx.save();
    ctx.translate(pivot.x, pivot.y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.roundRect(0, -7, len, 14, 7);
    ctx.fillStyle = DANGER;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#1e2430";
    ctx.fill();
  }

  function paintBoost(z, lane) {
    const p = project(lane * LANE, 16, z);
    const s = Math.max(16, p.s * 22);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(s * 0.7, 0);
    ctx.lineTo(-s * 0.2, s * 0.38);
    ctx.lineTo(-s * 0.2, -s * 0.38);
    ctx.closePath();
    ctx.fillStyle = "#f7f8fb";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-s * 0.55, -s * 0.16, s * 0.34, s * 0.32);
    ctx.strokeRect(-s * 0.55, -s * 0.16, s * 0.34, s * 0.32);
    ctx.fillStyle = "#8b97a3";
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, s * 0.16);
    ctx.lineTo(-s * 0.85, s * 0.34);
    ctx.lineTo(-s * 0.85, -s * 0.34);
    ctx.lineTo(-s * 0.55, -s * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function paintBlock(z, lane, span) {
    const x0 = lane * LANE - LANE * 0.46;
    const x1 = (lane + span - 1) * LANE + LANE * 0.46;
    const left = project(x0, 0, z);
    const right = project(x1, 0, z);
    const top = project(x0, 98, z);
    const w = Math.max(8, right.x - left.x);
    const h = Math.max(8, left.y - top.y);
    ctx.beginPath();
    ctx.roundRect(left.x, top.y, w, h, 4);
    ctx.fillStyle = DANGER;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#7f1d1d";
    ctx.fillRect(left.x, top.y + h * 0.33, w, h * 0.16);
    ctx.fillRect(left.x, top.y + h * 0.66, w, h * 0.16);
    ctx.strokeRect(left.x, top.y, w, h);
  }

  function paintStarsWorld() {
    for (let i = 0; i < STARS.length; i++) {
      if (got.has(i)) continue;
      const star = STARS[i];
      const z = PLAYER_Z + (star.s - progress);
      if (z < 70 || z > PLAYER_Z + SEE) continue;
      const p = project(star.lane * LANE, star.h, z);
      const big = (star.n || 1) > 1;
      const r = big ? Math.max(18, p.s * 16) : Math.max(10, p.s * 9);
      if (big) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(143, 220, 255, 0.4)";
        ctx.fill();
      }
      paintStar(p.x, p.y, r);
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

  function heroScale() {
    return V.h / 6 / 92;
  }

  function hatPop() {
    if (phase !== "play" || lastHit <= 0) return { x: 0, y: -78, spin: 0 };
    const u = (playTime - lastHit) / 0.6;
    if (u <= 0 || u >= 1) return { x: 0, y: -78, spin: 0 };
    return {
      x: Math.sin(u * Math.PI * 2) * 12,
      y: -78 - Math.sin(u * Math.PI) * 32,
      spin: u < 0.72 ? u * Math.PI * 5 : (1 - u) * Math.PI,
    };
  }

  function drawSuitBack(x, y, sc, o) {
    const swing = o.swing || 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(o.lean || 0);
    const flip = o.flip == null ? 1 : o.flip;
    const sq = o.squash || 0;
    ctx.scale(sc * flip * (1 + sq * 0.6), sc * (1 - (o.crouch || 0) * 0.5 - sq + (o.stretch || 0)));
    if (o.boost) {
      ctx.strokeStyle = "#f7f8fb";
      ctx.globalAlpha = 0.75;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(-8, 8 + i * 7);
        ctx.lineTo(-28 - i * 6, 10 + i * 7);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    const step = (side, ph) => {
      const hipX = side * 5.5;
      const hipY = -16;
      const kneeX = hipX + side * 1.5;
      const kneeY = -9 + ph * 2;
      const footX = hipX + side * 0.5;
      const footY = ph > 0 ? -2 - ph * 7 : 4 - ph * 2;
      suitLimb(hipX, hipY, kneeX, kneeY, footX, footY, 4.6);
      ctx.beginPath();
      ctx.ellipse(footX, footY, 3.2, 1.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#f4f6f8";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    };
    step(-1, swing);
    step(1, -swing);
    ctx.beginPath();
    ctx.ellipse(0, -32, 12, 14, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f4f6f8";
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(0, -20);
    ctx.strokeStyle = "#c5d0da";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#d5e2ee";
    ctx.fillRect(-5, -40, 10, 12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(-5, -40, 10, 12);
    const pump = (side, ph, up) => {
      const sx = side * 11;
      const sy = -44;
      const runX = sx + side * 4;
      const runY = ph > 0 ? -46 - ph * 4 : -24;
      const handX = runX + side * 6 * up;
      const handY = runY + (-86 - runY) * up;
      suitLimb(sx, sy, sx + side * (2 + up * 6), (sy + handY) / 2, handX, handY, 3.6);
    };
    pump(-1, swing, o.armL || 0);
    pump(1, -swing, o.armR || 0);
    const glance = !!o.glance;
    ctx.beginPath();
    ctx.arc(0, -60, 14, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(186, 220, 242, 0.4)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1, -60, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#6b4428";
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-14, -76, glance ? 16 : 11, 32);
    ctx.clip();
    ctx.translate(glance ? -4 : -2, -60);
    ctx.rotate(glance ? -0.7 : -0.2);
    drawSquatchHead(ctx, glance ? 2 : 8, 0, 13);
    ctx.scale(13 / 13.8, 13 / 13.8);
    drawPiece(ctx, "shades", 0, 3.1, 20);
    ctx.restore();
    if (o.hat !== false) {
      ctx.save();
      ctx.translate(o.hatX || 0, o.hatY == null ? -78 : o.hatY);
      ctx.rotate(o.hatSpin || 0);
      drawPiece(ctx, "tophat", 0, 0, 16);
      ctx.restore();
    }
    ctx.restore();
  }

  function caught() {
    return phase === "grab" || phase === "lose";
  }

  function heroPose() {
    const h = jumpH();
    const since = playTime - lastHit;
    const stum = phase === "play" && lastHit > 0 && since < 0.45 ? 1 - since / 0.45 : 0;
    const pop = hatPop();
    return {
      h,
      stum,
      swing: caught() ? 0.4 : Math.sin(stride),
      crouch: jumpT <= 0 ? duckVis : 0,
      lean: (lane - laneX) * 0.45 + Math.sin(stum * Math.PI * 3) * 0.26 * stum,
      squash: (landT / LAND) * 0.16 + stum * 0.14,
      stretch: jumpT > JUMP_T - 0.12 ? 0.12 : 0,
      glance: caught() || playTime % 8 > 7.4 || stum > 0,
      boost: boostT > 0 && !caught(),
      hat: !caught() || grabT < GRAB_TAKE,
      hatX: pop.x,
      hatY: pop.y,
      hatSpin: pop.spin,
    };
  }

  function paintSquatch() {
    if (phase === "ending" || phase === "win") return;
    const pose = heroPose();
    const feet = project(laneX * LANE, pose.h, PLAYER_Z);
    const deck = project(laneX * LANE, 0, PLAYER_Z);
    const sc = heroScale();
    const air = pose.h / JUMP_H;
    dropShadow(deck.x, deck.y, sc * 22 * (1 - air * 0.45), sc * 7 * (1 - air * 0.45));
    drawSuitBack(feet.x, feet.y + 6 + pose.stum * 10, sc, pose);
  }

  function octoArm(x0, y0, cx, cy, x1, y1, w) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.lineCap = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + 6;
    ctx.stroke();
    ctx.strokeStyle = PINK;
    ctx.lineWidth = w;
    ctx.stroke();
  }

  // The locked octopus (spacesuit-parkour-art.js drawMiniOctopus) seen from behind:
  // pink head in the round helmet, white suit and collar, the same little top hat.
  function drawOctoBack(o) {
    const run = Math.sin((o.stride || 0) * Math.PI * 2);
    octoArm(-14, -8, -30, 2, -42, 12 + run * 5, 8);
    octoArm(14, -8, 30, 2, 42, 12 - run * 5, 8);
    octoArm(-5, -6, -8, 8, -12, 18 - run * 4, 8);
    octoArm(5, -6, 8, 8, 12, 18 + run * 4, 8);
    for (const side of [-1, 1]) {
      const tip = side < 0 ? o.tipL : o.tipR;
      octoArm(side * 16, -22, side * 58, -40, tip.x, tip.y, 9);
    }
    ctx.beginPath();
    ctx.roundRect(-22, -28, 44, 22, 5);
    ctx.fillStyle = "#f7f8fb";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -58, 32, 0, Math.PI * 2);
    ctx.fillStyle = PINK;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -58, 40, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(186, 220, 242, 0.18)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -24, 28, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f7f8fb";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    const hatY = o.hatLift || 0;
    ctx.fillStyle = "#111318";
    ctx.fillRect(-7, -112 - hatY, 14, 8);
    ctx.strokeRect(-7, -112 - hatY, 14, 8);
    ctx.fillStyle = "#1a1c22";
    ctx.fillRect(-6, -132 - hatY, 12, 24);
    ctx.strokeRect(-6, -132 - hatY, 12, 24);
    ctx.fillStyle = "#f4f7fb";
    ctx.fillRect(-6, -112 - hatY, 12, 5);
  }

  function octoSurge() {
    return Math.max(0, Math.min(1, (165 - Math.max(24, chase)) / 115));
  }

  function paintOctoAt(x, y, sc, reach, aim, held, hatLift) {
    const local = (p) => ({ x: (p.x - x) / sc, y: (p.y - y) / sc });
    const rest = (side) => ({ x: side * 64, y: -66 });
    const tips = [-1, 1].map((side) => {
      const r = rest(side);
      if (!aim) return r;
      const t = local(side < 0 ? aim.l : aim.r);
      return { x: r.x + (t.x - r.x) * reach, y: r.y + (t.y - r.y) * reach };
    });
    dropShadow(x, y - 2 * sc, sc * 44, sc * 11);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    drawOctoBack({ stride: playTime * 2.2 + endingT * 2.2, tipL: tips[0], tipR: tips[1], hatLift: hatLift || 0 });
    if (held) {
      ctx.translate(tips[1].x, tips[1].y);
      ctx.rotate(held.spin);
      drawPiece(ctx, "tophat", 0, 0, held.size);
    }
    ctx.restore();
  }

  function paintOctopus() {
    const m = layout();
    const sq = heroScale();
    const feetY = project(0, 0, PLAYER_Z).y;
    const pose = heroPose();
    const hero = project(laneX * LANE, pose.h, PLAYER_Z);
    let surge = octoSurge();
    let take = 0;
    let back = 0;
    if (caught()) {
      surge = 1;
      take = Math.min(1, grabT / GRAB_TAKE);
      back = Math.max(0, Math.min(1, (grabT - GRAB_TAKE) / (GRAB_LEN - GRAB_TAKE - 0.2)));
    }
    const sc = sq * (0.5 + surge * 0.34 + take * 0.08);
    const lo = m.duck.x + m.duck.w + sc * 20;
    const hi = m.jump.x - sc * 20;
    const want = project(octoX * LANE, 0, PLAYER_Z).x;
    const x = lo < hi ? Math.max(lo, Math.min(hi, want)) : V.w / 2;
    const baseClean = V.h + sc * 4;
    const baseSurge = feetY + V.h * 0.19;
    const baseGrab = feetY + V.h * 0.15;
    const y = baseClean + (baseSurge - baseClean) * surge + (baseGrab - baseSurge) * take;
    const waist = hero.y + 6 - 34 * sq;
    let aim = { l: { x: hero.x - 16 * sq, y: waist }, r: { x: hero.x + 16 * sq, y: waist } };
    let reach = 0.08 + surge * 0.72;
    let held = null;
    if (caught()) {
      const hat = { x: hero.x, y: hero.y + 6 - 78 * sq };
      reach = 1;
      if (grabT < GRAB_TAKE) aim = { l: aim.l, r: hat };
      else {
        const hold = { x: x + 26 * sc, y: y - 150 * sc };
        aim = { l: aim.l, r: { x: hat.x + (hold.x - hat.x) * back, y: hat.y + (hold.y - hat.y) * back } };
        held = { size: (16 * sq) / sc, spin: back * 0.5 };
      }
    }
    paintOctoAt(x, y, sc, reach, aim, held);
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
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#0b132b";
    ctx.lineJoin = "round";
    const tw = ctx.measureText(timeLabel).width;
    const hudY = V.phone ? 72 : 64;
    const hudX = w / 2 - tw / 2;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.7)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.strokeText(timeLabel, hudX, hudY);
    ctx.restore();
    ctx.fillStyle = "#f7f8fb";
    ctx.fillText(timeLabel, hudX, hudY);
    const starHudX = hudX + tw + 18;
    paintStar(starHudX, hudY, 9);
    ctx.font = "bold " + (V.phone ? 22 : 26) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.strokeStyle = "#0b132b";
    ctx.lineWidth = 6;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.7)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.strokeText(String(shownStars), starHudX + 16, hudY);
    ctx.restore();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(String(shownStars), starHudX + 16, hudY);
    starHud.x = starHudX;
    starHud.y = hudY;
    paintProgress();
  }

  function paintProgress() {
    if (phase !== "play") return;
    const g = layout().give;
    const x = g.x + g.w + 10;
    const y = 14;
    const w = V.w - x - 12;
    const h = 8;
    if (w < 40) return;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fillStyle = "#243044";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#f7f8fb";
    ctx.stroke();
    const u = Math.max(0, Math.min(1, progress / LENGTH));
    const span = w - 22;
    const hx = x + w - 8;
    ctx.fillStyle = "#c5ced6";
    ctx.fillRect(hx, y - 5, 8, h + 10);
    ctx.strokeStyle = "#1e2430";
    ctx.strokeRect(hx, y - 5, 8, h + 10);
    drawSquatchHead(ctx, x + 8 + u * span, y + h / 2, 6);
    const behind = Math.max(0, Math.min(1, (progress - chase) / LENGTH));
    ctx.beginPath();
    ctx.arc(x + 8 + behind * span, y + h / 2 + 1, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#dc7896";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
  }

  function hatchZ() {
    return PLAYER_Z + (HATCH_S - progress);
  }

  function hatchOpen() {
    if (phase !== "ending") return 1;
    const k = Math.max(0, Math.min(1, (endingT - DANCE - 1.05) / 0.4));
    return 1 - k * k;
  }

  function finaleHero() {
    const t = endingT;
    const zW = hatchZ();
    const base = { z: PLAYER_Z, x: laneX * LANE, y: 0, swing: 0, lean: 0, flip: 1, armL: 0, armR: 0, glance: false, squash: 0 };
    if (t < DANCE) {
      if (t < 0.6) {
        const k = t / 0.3;
        base.y = Math.abs(Math.sin(k * Math.PI)) * 14;
        base.armL = Math.floor(k) % 2 === 0 ? 1 : 0.2;
        base.armR = Math.floor(k) % 2 === 0 ? 0.2 : 1;
      } else if (t < 1.3) {
        const k = Math.sin((t - 0.6) * 12);
        base.lean = k * 0.3;
        base.x += k * 6;
        base.armL = 0.8 + 0.2 * k;
        base.armR = 0.8 - 0.2 * k;
        base.swing = k * 0.5;
      } else if (t < 1.75) {
        const k = (t - 1.3) / 0.45;
        base.flip = Math.cos(k * Math.PI * 2);
        base.glance = Math.abs(base.flip) < 0.6;
        base.armL = 0.5;
        base.armR = 0.5;
        base.y = Math.sin(k * Math.PI) * 6;
      } else {
        const k = (t - 1.75) / 0.25;
        base.y = Math.sin(k * Math.PI) * 30;
        base.armL = 1;
        base.armR = 1;
        base.squash = k < 0.15 ? 0.12 : 0;
      }
      return base;
    }
    const run = Math.min(1, (t - DANCE) / 0.75);
    const dive = Math.max(0, Math.min(1, (t - DANCE - 0.75) / 0.3));
    if (dive >= 1) return null;
    base.z = PLAYER_Z + (zW - 34 - PLAYER_Z) * run * run + 40 * dive;
    base.x = laneX * LANE * (1 - run);
    base.swing = Math.sin(t * 16) * (1 - dive);
    base.y = Math.sin(dive * Math.PI) * 26;
    base.armL = dive;
    base.armR = dive;
    base.squash = dive * 0.25;
    return base;
  }

  function paintFinaleHero(hero, zW) {
    const feet = project(hero.x, hero.y, hero.z);
    const deck = project(hero.x, 0, hero.z);
    const sc = heroScale() * (feet.s / cam().sNear);
    const inside = hero.z > zW - 8;
    ctx.save();
    if (inside) {
      const tl = project(-22, 84, zW);
      const br = project(22, 0, zW);
      ctx.beginPath();
      ctx.rect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
      ctx.clip();
    } else dropShadow(deck.x, deck.y, sc * 22, sc * 7);
    drawSuitBack(feet.x, feet.y + 6 * (sc / heroScale()), sc, hero);
    ctx.restore();
  }

  function paintHatch() {
    const zW = hatchZ();
    if (zW > PLAYER_Z + SEE + 40 || zW < 60) return;
    const wall = [project(-HALF - 6, 0, zW), project(HALF + 6, 0, zW), project(HALF + 6, 104, zW), project(-HALF - 6, 104, zW)];
    quad(wall[0], wall[1], wall[2], wall[3], "#dfe7ef");
    ctx.beginPath();
    wall.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    const dl = project(-22, 0, zW);
    const dr = project(22, 0, zW);
    const dt = project(22, 84, zW);
    const dtl = project(-22, 84, zW);
    quad(dl, dr, dt, dtl, "#141820");
    const hero = phase === "ending" ? finaleHero() : null;
    const heroNear = hero && hero.z > zW - 40;
    if (heroNear) paintFinaleHero(hero, zW);
    const ang = hatchOpen() * 1.25;
    const fx = 22 - 44 * Math.cos(ang);
    const fz = zW - 44 * Math.sin(ang);
    const door = [project(22, 0, zW), project(22, 84, zW), project(fx, 84, fz), project(fx, 0, fz)];
    quad(door[0], door[1], door[2], door[3], "#ffd43b");
    ctx.beginPath();
    door.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.lineWidth = Math.max(2, dl.s * 1.6);
    ctx.strokeStyle = INK;
    ctx.stroke();
    if (hero && !heroNear) paintFinaleHero(hero, zW);
  }

  function paintEndingOcto() {
    const t = endingT;
    const sq = heroScale();
    const scBand = sq * 0.5;
    const band = { x: V.w / 2, y: V.h + scBand * 4 };
    const go = Math.max(0, Math.min(1, (t - DANCE - 1.2) / 0.8));
    const zW = hatchZ();
    const stop = project(0, 0, zW - 14);
    const scStop = sq * 0.84 * (stop.s / cam().sNear);
    const e = go * go;
    const x = band.x + (stop.x - band.x) * e;
    const y = band.y + (stop.y - band.y) * e;
    const sc = scBand + (scStop - scBand) * e;
    const bonk = Math.max(0, Math.min(1, (t - DANCE - 2.0) / 0.45));
    const lift = Math.sin(bonk * Math.PI) * 40;
    ctx.save();
    if (bonk > 0 && bonk < 1) {
      ctx.translate(x, y);
      ctx.scale(1 + Math.sin(bonk * Math.PI) * 0.18, 1 - Math.sin(bonk * Math.PI) * 0.16);
      ctx.translate(-x, -y);
    }
    const reach = go <= 0 ? 0.2 : go < 1 ? 0.7 : 0.5;
    const aim = { l: { x: x - 34 * sc, y: y - 150 * sc }, r: { x: x + 34 * sc, y: y - 150 * sc } };
    paintOctoAt(x, y, sc, reach, aim, null, lift);
    ctx.restore();
  }

  function paintEnding() {
    paintWorld();
  }

  // Mops, once, on the dome. The body is the locked drawing (60-frame-draw.js Fe,
  // mops-approved-nov8): white goat, blue shirt, beard that is his mop. No words.
  function paintMops() {
    const z = PLAYER_Z + (MOPS_S - progress);
    if (z < 110 || z > PLAYER_Z + SEE) return;
    const seat = project(-HALF - 46, 58, z);
    const sc = Math.max(1.7, Math.min(2.6, seat.s * 1.8));
    ctx.save();
    ctx.translate(seat.x, seat.y);
    ctx.scale(-sc, sc);
    drawMopsOnPlank(Math.sin(playTime * 3.2));
    ctx.restore();
  }

  function drawMopsOnPlank(wipe) {
    const ink = "#1e2430";
    const fluff = (x, y, rx, ry, n, bump, rot) => {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const a = rot + (i / n) * Math.PI * 2;
        const px = x + Math.cos(a) * rx;
        const py = y + Math.sin(a) * ry;
        if (i === 0) {
          ctx.moveTo(px, py);
          continue;
        }
        const m = rot + ((i - 0.5) / n) * Math.PI * 2;
        ctx.quadraticCurveTo(x + Math.cos(m) * (rx + bump * 1.6), y + Math.sin(m) * (ry + bump * 1.6), px, py);
      }
      ctx.closePath();
    };
    const paint = (color, line) => {
      if (color) {
        ctx.fillStyle = color;
        ctx.fill();
      }
      if (line) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = line;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.stroke();
      }
    };
    const limb = (x0, y0, x1, y1, w, color) => {
      ctx.lineCap = "round";
      ctx.strokeStyle = ink;
      ctx.lineWidth = w + 4;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };
    ctx.strokeStyle = "#6a645c";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.lineTo(-8, -62);
    ctx.moveTo(18, -12);
    ctx.lineTo(10, -62);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(26, -46, 22, 24, 2);
    ctx.fillStyle = "#e7f2fb";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 1, 22, 3.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(30,36,48,.15)";
    ctx.fill();
    [[-12, 1, "#dfe3e8"], [-6, -1, "#ffffff"], [6, 1, "#dfe3e8"], [12, -1, "#ffffff"]].forEach(([x, step, color]) => {
      limb(x, -10, x + step, 0, 3.4, color);
      limb(x + step * 0.75, -2.5, x + step, 0, 3.4, "#4a505c");
    });
    ctx.beginPath();
    ctx.roundRect(-18, -14, 48, 6, 1.4);
    ctx.fillStyle = "#7a4e2d";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.strokeStyle = "#5c3a22";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-16, -11);
    ctx.lineTo(28, -11);
    ctx.stroke();
    fluff(-19, -24, 3, 4.5, 6, 1, 0);
    paint("#ffffff", 2);
    fluff(0, -17, 17, 9, 14, 2, 0);
    paint("#ffffff", 2);
    ctx.beginPath();
    ctx.ellipse(0, -17, 18, 10, 0, Math.PI * 1.09, Math.PI * 1.91);
    ctx.lineTo(16, -12);
    ctx.quadraticCurveTo(0, -10, -16, -12);
    ctx.closePath();
    paint("#3478f6", 1.2);
    [[4, -24.6, 8, -18.6, 10.5, -23.8], [9.5, -24.2, 12.5, -18.8, 14.5, -24.6]].forEach(([a, b, c2, d2, f2, g2]) => {
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(c2, d2);
      ctx.lineTo(f2, g2);
      ctx.closePath();
      paint("#3478f6", 1);
    });
    ctx.beginPath();
    ctx.roundRect(3, -19, 6, 6, 1.5);
    paint("#3478f6", 1);
    ctx.beginPath();
    ctx.ellipse(6, -19, 2.2, 1.1, 0, 0, Math.PI * 2);
    paint("#ffffff", 0.8);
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
    paint("#f4f5f8", 2);
    ctx.beginPath();
    ctx.moveTo(17, -18);
    ctx.lineTo(17.5, -5);
    ctx.moveTo(20.5, -16);
    ctx.lineTo(20, -5);
    ctx.strokeStyle = "#c9ced8";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    [[8.5, -0.35, -1], [25.5, 0.35, 1]].forEach(([x0, rot, k]) => {
      ctx.beginPath();
      ctx.ellipse(x0, -31, 5, 2.4, rot, 0, Math.PI * 2);
      paint("#ffffff", 1.6);
      ctx.beginPath();
      ctx.ellipse(x0 + k * 0.8, -30.8, 3, 1.1, rot, 0, Math.PI * 2);
      ctx.fillStyle = "#f6b3c2";
      ctx.fill();
    });
    fluff(17, -29, 7, 7, 10, 1.6, 0);
    paint("#ffffff", 2);
    ctx.beginPath();
    ctx.moveTo(13, -34);
    ctx.quadraticCurveTo(10, -44, 5, -44);
    ctx.quadraticCurveTo(2, -43, 3, -40);
    ctx.moveTo(20, -35);
    ctx.quadraticCurveTo(22, -45, 27, -45);
    ctx.quadraticCurveTo(30, -44, 29, -41);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.6;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.strokeStyle = "#c9ad84";
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(17.5, -29);
    ctx.quadraticCurveTo(19.25, -30.4, 21, -29);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(23.5, -26.5, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = "#f2a7b6";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(19.5, -25);
    ctx.quadraticCurveTo(21.3, -23.4, 23.2, -24.8);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.stroke();
    const hx = 36 + wipe * 7;
    const hy = -34;
    limb(14, -22, hx, hy, 4.2, "#ffffff");
    ctx.beginPath();
    ctx.arc(hx, hy, 2.1, 0, Math.PI * 2);
    ctx.fillStyle = "#4a505c";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(hx - 2.6, hy - 10, 5.2, 20, 1.2);
    ctx.fillStyle = "#5c6770";
    ctx.fill();
    ctx.stroke();
  }

  function paintWorld() {
    const w = V.w;
    const h = V.h;
    const horizon = cam().horizon;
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
    const jR = Math.min(w, h) * (V.phone ? 1.02 : 0.84);
    paintJupiter(w + jR * 0.12, -jR * 0.22, jR);
    paintDome();
    paintMops();
    paintRoad();
    paintStarsWorld();
    paintPieces();
    paintHatch();
    paintSquatch();
    if (phase === "ending" || phase === "win") paintEndingOcto();
    else paintOctopus();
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
    const m = layout();
    const glow = glowFor();
    if (glow === "left" || glow === "right") {
      const side = glow === "right" ? 1 : -1;
      const a = project(side * HALF, 10, PLAYER_Z + 30);
      const b = project(side * HALF, 10, PLAYER_Z + 240);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = "#8fdcff";
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(playTime * 7);
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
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
      ctx.fillText("★ " + shownStars + "/" + starBank(), V.w / 2, y + 150);
      const bt = bestTime == null ? finishTime : bestTime;
      const bs = bestStars == null ? shownStars : bestStars;
      ctx.font = "bold 18px \"Trebuchet MS\", Arial, sans-serif";
      ctx.fillText(feelClock(bt) + "   ★ " + bs, V.w / 2, y + 188);
      cardButton(m.again, WORDS.again);
      cardButton(m.next, WORDS.next);
    } else {
      ctx.font = "bold " + (V.phone ? 28 : 34) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText(feelClock(finishTime), V.w / 2, y + 118);
      ctx.font = "bold " + (V.phone ? 22 : 26) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText("★ " + shownStars, V.w / 2, y + 164);
      cardButton(m.again, WORDS.again);
      cardButton(m.give, WORDS.giveUp);
    }
  }

  function paint() {
    syncView();
    if (card === "win" || card === "lose") paintCard();
    else if (phase === "ending") paintEnding();
    else paintWorld();
  }

  function frame(now) {
    if (!running) return;
    const t = now || performance.now();
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    syncView();
    if (card === "win" || card === "lose") cardTime += dt * speedMul;
    else if (phase === "grab") {
      grabT += dt * speedMul;
      if (grabT >= GRAB_LEN) {
        phase = "lose";
        card = "lose";
        cardTime = 0;
      }
      if (onTick) onTick(snapshot());
    } else if (phase === "play" || phase === "ending") {
      bank += dt * speedMul;
      if (bank > 0.45) bank = 0.45;
      let steps = 0;
      while (bank >= 1 / 60 && steps < 48) {
        bank -= 1 / 60;
        steps += 1;
        if (phase === "ending") {
          endingT += 1 / 60;
          if (endingT >= ENDING_LEN) win();
        } else if (phase === "play") {
          sampleDrive();
          tickPlay(1 / 60);
        } else break;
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
