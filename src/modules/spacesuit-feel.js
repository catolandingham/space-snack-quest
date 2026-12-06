/**
 * A short feel test for the spacesuit run. Its own page. Not the story,
 * and not the other parkour page.
 *
 * Flat walkway in open space. He is already running.
 * JUMP, DUCK, white stars, a clock, then the yellow door.
 * The course list is fixed, so every run is the same course.
 */
import { drawMiniOctopus, drawMiniSquatch } from "./spacesuit-parkour-art.js";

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

const JUMP_T = 0.68;
const DIPS = Object.freeze([2050, 3300]);
const SLOW_UNTIL = 1500;
const SPEED_SLOW = 142;
const SPEED_FAST = 186;
const GAP_NEAR = 6;
const GAP_FAR = 28;
const LENGTH = 5050;

const PIECES = [];
const PLAN = [
  ["low", 520],
  ["high", 1100],
  ["gap", 1760],
  ["vault", 2480, true],
  ["low", 3050],
  ["high", 3520],
  ["gap", 4100, true],
  ["vault", 4580],
];
for (let i = 0; i < PLAN.length; i++) {
  PIECES.push(Object.freeze({
    id: PLAN[i][0] + i,
    kind: PLAN[i][0],
    s: PLAN[i][1],
    clumsy: !!PLAN[i][2],
  }));
}
const TEACH_JUMP = PIECES[0].id;
const TEACH_DUCK = PIECES[1].id;

const STARS = Object.freeze([
  { s: 220, h: 18 },
  { s: 340, h: 54 },
  { s: 430, h: 18 },
  { s: 505, h: 52 },
  { s: 740, h: 18 },
  { s: 900, h: 52 },
  { s: 1040, h: 18 },
  { s: 1420, h: 18 },
  { s: 1705, h: 48 },
  { s: 2088, h: 16 },
  { s: 2136, h: 36 },
  { s: 2184, h: 54 },
  { s: 2232, h: 32 },
  { s: 2680, h: 18 },
  { s: 2900, h: 52 },
  { s: 3005, h: 18 },
  { s: 3336, h: 16 },
  { s: 3384, h: 38 },
  { s: 3432, h: 54 },
  { s: 3476, h: 28 },
  { s: 3780, h: 34 },
  { s: 3920, h: 52 },
  { s: 4045, h: 44 },
]);

function dipAt(s) {
  let h = 0;
  let slope = 0;
  for (const c of DIPS) {
    const u = (s - c) / 260;
    if (u <= -1 || u >= 1) continue;
    h += -34 * Math.cos(u * Math.PI);
    slope += (34 * Math.PI / 260) * Math.sin(u * Math.PI);
  }
  return { h, slope };
}

function clock(t) {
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

export function startSpacesuitFeel(canvas, options) {
  "use strict";
  const opts = options || {};
  const onEnd = opts.onEnd || function () {};
  const onTick = opts.onTick || null;
  const drive = opts.drive || null;
  const speedMul = opts.speed > 0 ? opts.speed : 1;

  const ctx = canvas.getContext("2d");
  canvas.style.touchAction = "none";
  let V = { w: 960, h: 640, dpr: 1, phone: false, ground: 520 };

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
    V = { w, h, dpr, phone, ground: h - controls };
    return V;
  }

  let phase = "play";
  let card = "";
  let reported = false;
  let running = true;
  let raf = 0;
  let last = 0;
  let bank = 0;
  let cardTime = 0;
  let playTime = 0;
  let finishTime = 0;
  let progress = 0;
  let gap = 150;
  let jumpT = 0;
  let launchT = 0;
  let boostT = 0;
  let stun = 0;
  let tuckTime = 0;
  let wasDuck = false;
  let runPhase = 0.2;
  let jumpQueued = false;
  let squash = 0;
  let shake = 0;
  let landPuff = 0;
  let wasAir = false;
  let usingDrive = false;
  let driveDuck = false;
  let wasJ = false;
  let bestTime = null;
  let bestStars = null;
  const hits = [];
  const cleared = new Set();
  const gotStars = new Set();
  const octoDone = new Set();
  const wobble = {};
  const keys = {};
  let pointerDuck = false;
  const puffs = [];
  const pops = [];

  function resetRun() {
    progress = 0;
    gap = 128;
    jumpT = 0;
    launchT = 0;
    boostT = 0;
    stun = 0;
    tuckTime = 0;
    wasDuck = false;
    runPhase = 0.2;
    playTime = 0;
    finishTime = 0;
    squash = 0;
    shake = 0;
    landPuff = 0;
    wasAir = false;
    card = "";
    cardTime = 0;
    reported = false;
    hits.length = 0;
    cleared.clear();
    gotStars.clear();
    octoDone.clear();
    for (const k in wobble) delete wobble[k];
    puffs.length = 0;
    pops.length = 0;
  }

  function layout() {
    const v = V;
    let btn = v.phone ? 96 : 104;
    const margin = 16;
    if (margin * 2 + btn * 2 + 24 > v.w) btn = Math.max(44, Math.floor((v.w - margin * 2 - 24) / 2));
    const y = v.h - margin - btn;
    const cw = Math.min(v.w - 28, 520);
    const ch = Math.min(v.h * 0.52, 380);
    const panelY = Math.max(24, (v.h - ch) / 2 - 20);
    const gapB = 12;
    const bw = Math.max(44, Math.floor((cw - 36 - gapB) / 2));
    const by = panelY + ch - 74;
    const bx = (v.w - cw) / 2 + 18;
    const nextW = Math.max(140, Math.min(cw * 0.62, 260));
    const giveW = 118;
    return {
      duck: { x: margin, y, w: btn, h: btn },
      jump: { x: v.w - margin - btn, y, w: btn, h: btn },
      button: { x: (v.w - nextW) / 2, y: by, w: nextW, h: 56 },
      again: { x: bx, y: by, w: bw, h: 56 },
      give: card === "lose"
        ? { x: bx + bw + gapB, y: by, w: bw, h: 56 }
        : { x: margin, y: 8, w: giveW, h: 48 },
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
    return { x: ((src.clientX - r.left) / Math.max(1, r.width)) * V.w, y: ((src.clientY - r.top) / Math.max(1, r.height)) * V.h };
  }

  function secondsNow() {
    return Math.round((card === "win" || card === "lose" || reported ? finishTime : playTime) * 10) / 10;
  }

  function rememberBest() {
    const t = readStore(BEST_TIME);
    const s = readStore(BEST_STARS);
    const time = Math.round(finishTime * 10) / 10;
    const stars = gotStars.size;
    bestTime = t == null ? time : Math.min(t, time);
    bestStars = s == null ? stars : Math.max(s, stars);
    writeStore(BEST_TIME, bestTime);
    writeStore(BEST_STARS, bestStars);
  }

  function endWin() {
    if (reported) return;
    reported = true;
    phase = "ended";
    onEnd({ won: true, passed: true, points: gotStars.size, seconds: secondsNow() });
  }

  function endGiveUp() {
    if (reported) return;
    finishTime = card ? finishTime : playTime;
    reported = true;
    phase = "ended";
    card = "";
    onEnd({ won: false, passed: true, points: 0, seconds: Math.round(finishTime * 10) / 10 });
  }

  function playAgain() {
    resetRun();
    phase = "play";
  }

  function downAt(p) {
    syncView();
    const m = layout();
    if (card === "win") {
      if (cardTime >= 0.25 && hitRect(p, m.button)) endWin();
      return;
    }
    if (card === "lose") {
      if (cardTime < 0.25) return;
      if (hitRect(p, m.again)) playAgain();
      else if (hitRect(p, m.give)) endGiveUp();
      return;
    }
    if (phase !== "play") return;
    if (hitRect(p, m.give)) {
      endGiveUp();
      return;
    }
    if (hitRect(p, m.jump)) jumpQueued = true;
    if (hitRect(p, m.duck)) pointerDuck = true;
  }
  function upAt(p) {
    if (phase !== "play") return;
    const m = layout();
    if (!p || hitRect(p, m.duck)) pointerDuck = false;
  }

  function onPointerDown(e) {
    if (e.cancelable) e.preventDefault();
    downAt(toLogical(e));
  }
  function onPointerUp(e) {
    upAt(toLogical(e));
  }
  function onKeyDown(e) {
    const move = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "Space", "Enter"];
    if (move.indexOf(e.code) >= 0) e.preventDefault();
    keys[e.code] = true;
    if (e.repeat) return;
    if (phase === "play" && (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW")) jumpQueued = true;
  }
  function onKeyUp(e) {
    keys[e.code] = false;
  }
  function onBlur() {
    for (const k in keys) keys[k] = false;
    pointerDuck = false;
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  function duckDown() {
    if (usingDrive) return driveDuck;
    return pointerDuck || !!(keys.ArrowDown || keys.KeyS);
  }

  function baseSpeed() {
    if (progress < SLOW_UNTIL) return SPEED_SLOW;
    const u = Math.min(1, (progress - SLOW_UNTIL) / 420);
    return SPEED_SLOW + (SPEED_FAST - SPEED_SLOW) * u;
  }

  function runSpeed() {
    let v = baseSpeed();
    if (tuckTime > 0.06 && dipAt(progress).slope < -0.1) v *= 1.22;
    if (boostT > 0) v *= 1.12;
    if (stun > 0) v *= 0.45;
    return v;
  }

  function liftNow() {
    if (jumpT > 0) return Math.sin((1 - jumpT / JUMP_T) * Math.PI) * 64;
    if (launchT > 0) return Math.sin((1 - launchT / 0.42) * Math.PI) * 40;
    return 0;
  }

  function bump(id) {
    if (hits[hits.length - 1] !== id) hits.push(id);
    stun = 0.38;
    shake = 0.28;
    jumpT = 0;
    launchT = 0;
    squash = 0.16;
    wobble[id] = 0.42;
    gap = Math.max(16, gap - 42);
    puffs.push({ s: progress, h: 28, life: 0.28, bonk: true });
  }

  function clearPuff(piece) {
    puffs.push({ s: piece.s, h: piece.kind === "high" ? 70 : 24, life: 0.32, bonk: false });
  }

  function sepNow() {
    return 58 + gap * 0.2;
  }

  function tickPlay(dt) {
    playTime += dt;
    boostT = Math.max(0, boostT - dt);
    stun = Math.max(0, stun - dt);
    shake = Math.max(0, shake - dt);
    squash = Math.max(0, squash - dt);
    landPuff = Math.max(0, landPuff - dt);
    for (const id in wobble) {
      wobble[id] -= dt;
      if (wobble[id] <= 0) delete wobble[id];
    }
    const duck = duckDown();
    const slope = dipAt(progress).slope;
    const down = slope < -0.1;
    const up = slope > 0.12;
    if (duck && down) tuckTime += dt;
    else if (!duck) tuckTime = Math.max(0, tuckTime - dt * 2);
    if (wasDuck && !duck && up && tuckTime > 0.1) {
      launchT = 0.42;
      boostT = 0.7;
      gap = Math.min(220, gap + 26);
    }
    wasDuck = duck;
    if (jumpQueued && jumpT <= 0 && launchT <= 0 && stun <= 0) {
      jumpT = JUMP_T;
      jumpQueued = false;
      squash = 0.08;
    } else jumpQueued = false;
    const air = jumpT > 0 || launchT > 0;
    if (wasAir && !air) {
      squash = 0.1;
      landPuff = 0.28;
      puffs.push({ s: progress, h: 8, life: 0.3, bonk: false });
    }
    wasAir = air;
    if (jumpT > 0) jumpT -= dt;
    if (launchT > 0) launchT -= dt;
    const spd = runSpeed();
    progress += spd * dt;
    runPhase += spd * dt * 0.02;
    for (const puff of puffs) puff.life -= dt;
    while (puffs.length && puffs[0].life <= 0) puffs.shift();
    for (const pop of pops) pop.life -= dt;
    while (pops.length && pops[0].life <= 0) pops.shift();

    const lift = liftNow();
    for (let i = 0; i < STARS.length; i++) {
      if (gotStars.has(i)) continue;
      const star = STARS[i];
      if (Math.abs(star.s - progress) < 26 && Math.abs(lift - star.h) < 24) {
        gotStars.add(i);
        pops.push({ s: star.s, h: star.h, life: 0.28 });
      }
    }

    for (const piece of PIECES) {
      if (cleared.has(piece.id)) continue;
      const ahead = piece.s - progress;
      if (piece.kind === "gap") {
        if (ahead > GAP_NEAR) continue;
        if (air) {
          if (ahead < -GAP_FAR) {
            cleared.add(piece.id);
            gap = Math.min(220, gap + 10);
            clearPuff(piece);
          }
          continue;
        }
        if (ahead < -GAP_FAR) continue;
        bump(piece.id);
        cleared.add(piece.id);
        continue;
      }
      if (ahead > 14) continue;
      const low = duck || (tuckTime > 0.05 && down);
      const ok = piece.kind === "high" ? low && !air : air;
      if (!ok) bump(piece.id);
      else {
        gap = Math.min(220, gap + 8);
        clearPuff(piece);
      }
      cleared.add(piece.id);
    }

    const ox = progress - sepNow();
    for (const piece of PIECES) {
      if (octoDone.has(piece.id)) continue;
      const ahead = piece.s - ox;
      if (ahead > 8) continue;
      octoDone.add(piece.id);
      if (piece.clumsy) {
        gap = Math.min(220, gap + 34);
        shake = Math.max(shake, 0.12);
        wobble[piece.id] = Math.max(wobble[piece.id] || 0, 0.36);
      }
    }

    if (progress >= LENGTH) {
      finishTime = playTime;
      phase = "win";
      card = "win";
      cardTime = 0;
      rememberBest();
      return;
    }
    if (down && duck && stun <= 0) gap += 14 * dt;
    gap -= 2.2 * dt;
    if (stun > 0.15) gap -= 18 * dt;
    gap = Math.max(0, Math.min(220, gap));
    if (playTime > 4 && gap < 26) {
      finishTime = playTime;
      phase = "lose";
      card = "lose";
      cardTime = 0;
    }
  }

  function nearest() {
    const spd = phase === "play" ? runSpeed() : 180;
    let best = null;
    for (const piece of PIECES) {
      if (cleared.has(piece.id)) continue;
      const ahead = piece.s - progress;
      const behind = piece.kind === "high" ? -72 : -30;
      if (ahead < behind || ahead > spd * 0.85) continue;
      if (!best || ahead < best.ahead) best = { id: piece.id, kind: piece.kind, ahead };
    }
    return best;
  }

  function glowFor() {
    if (phase !== "play") return "";
    const lead = V.w * 0.62;
    for (const piece of PIECES) {
      if (piece.id !== TEACH_JUMP && piece.id !== TEACH_DUCK) continue;
      if (cleared.has(piece.id)) continue;
      const ahead = piece.s - progress;
      if (ahead < -8 || ahead > lead) continue;
      return piece.id === TEACH_JUMP ? "jump" : "duck";
    }
    return "";
  }

  function tick(dt) {
    if (card === "win" || card === "lose") cardTime += dt;
    else if (phase === "play") tickPlay(dt);
    else runPhase += dt * 2.2;
  }

  function sampleDrive() {
    usingDrive = !!drive;
    if (!drive) return;
    const snap = snapshot();
    const d = drive(snap) || {};
    driveDuck = !!(d.duck || d.slide);
    if (d.give) endGiveUp();
    if (d.jump && !wasJ && phase === "play") jumpQueued = true;
    wasJ = !!d.jump;
  }

  function poseNow() {
    if (jumpT > 0 || launchT > 0) return "jump";
    if (duckDown() || (tuckTime > 0.05 && dipAt(progress).slope < 0)) return "duck";
    return "run";
  }

  function heroScreenX() {
    return V.w * 0.36;
  }

  function deckAt(world) {
    return V.ground - (V.phone ? 108 : 118) + dipAt(world).h;
  }

  function groundY() {
    return deckAt(progress);
  }

  function heroScale() {
    return V.phone ? 0.5 : 0.56;
  }

  function inGap(world) {
    return PIECES.some((p) => p.kind === "gap" && world > p.s - GAP_NEAR && world < p.s + GAP_FAR);
  }

  function octoLook() {
    const ox = progress - sepNow();
    let look = "run";
    let hop = 0;
    for (const piece of PIECES) {
      const d = piece.s - ox;
      if (d < -36 || d > 64) continue;
      if (piece.kind === "high") {
        look = "squash";
        hop = 0;
      } else if (piece.clumsy && d < 18) {
        look = "bonk";
        hop = Math.sin(Math.max(0, (18 - d) / 36) * Math.PI) * 16;
      } else {
        look = "hop";
        const u = 1 - Math.abs(d - 8) / 52;
        hop = Math.sin(Math.max(0, u) * Math.PI) * (piece.kind === "gap" ? 78 : 70);
      }
    }
    return { look, hop };
  }

  function nextStar() {
    let best = null;
    for (let i = 0; i < STARS.length; i++) {
      if (gotStars.has(i)) continue;
      const ahead = STARS[i].s - progress;
      if (ahead < -20) continue;
      if (!best || ahead < best.ahead) best = { ahead, h: STARS[i].h, s: STARS[i].s };
    }
    return best;
  }

  function snapshot() {
    const m = layout();
    const near = nearest();
    const spd = phase === "play" ? runSpeed() : 180;
    const jumpWin = spd * 0.42;
    const actLimit = near && near.kind === "high" ? 120 : jumpWin;
    const act = near && near.ahead < actLimit ? { id: near.id, kind: near.kind, ahead: near.ahead } : null;
    const soon = near && !act ? { id: near.id, kind: near.kind, ahead: near.ahead } : null;
    const glow = glowFor();
    const star = nextStar();
    const octo = octoLook();
    return {
      phase: card === "win" ? "win" : card === "lose" ? "lose" : phase,
      clock: clock(phase === "play" ? playTime : finishTime),
      playTime,
      seconds: phase === "play" ? playTime : finishTime,
      x: progress,
      slope: dipAt(progress).slope,
      jumping: jumpT > 0,
      lift: liftNow(),
      launching: launchT > 0,
      ducking: duckDown(),
      gap,
      hits: hits.slice(),
      stars: gotStars.size,
      starTotal: STARS.length,
      star,
      glow,
      octo: octo.look,
      octoHop: octo.hop,
      act,
      soon,
      speed: spd,
      dpr: V.dpr,
      hero: { x: heroScreenX(), y: groundY(), scale: heroScale() },
      targets: {
        cardX: m.button.x + m.button.w / 2,
        cardY: m.button.y + m.button.h / 2,
        cardW: m.button.w,
        cardH: m.button.h,
        againX: m.again.x + m.again.w / 2,
        againY: m.again.y + m.again.h / 2,
        giveX: m.give.x + m.give.w / 2,
        giveY: m.give.y + m.give.h / 2,
        giveW: m.give.w,
        giveH: m.give.h,
        jumpX: m.jump.x + m.jump.w / 2,
        jumpY: m.jump.y + m.jump.h / 2,
        jumpW: m.jump.w,
        duckX: m.duck.x + m.duck.w / 2,
        duckY: m.duck.y + m.duck.h / 2,
        duckW: m.duck.w,
        slideX: m.duck.x + m.duck.w / 2,
        slideY: m.duck.y + m.duck.h / 2,
        slideW: m.duck.w,
      },
    };
  }

  function roundButton(b, label, held, glow) {
    const r = b.w / 2;
    const cx = b.x + r;
    const cy = b.y + r;
    if (glow) {
      const pulse = 0.55 + 0.45 * Math.sin(playTime * 7);
      ctx.beginPath();
      ctx.arc(cx, cy, r + 7, 0, Math.PI * 2);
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
    ctx.font = "bold " + Math.max(14, Math.round(b.w * (label.length > 6 ? 0.14 : 0.2))) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, cy + 1);
  }

  function paintStar(x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const b = a + Math.PI / 5;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      const qx = x + Math.cos(b) * r * 0.42;
      const qy = y + Math.sin(b) * r * 0.42;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      ctx.lineTo(qx, qy);
    }
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
  }

  function paintHazard(x, y, side) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(side < 0 ? -18 : 0, -8, 18, 22);
    ctx.clip();
    for (let i = -2; i < 4; i++) {
      ctx.fillStyle = i % 2 ? "#f7f8fb" : "#d64545";
      ctx.beginPath();
      ctx.moveTo(i * 8, -10);
      ctx.lineTo(i * 8 + 8, -10);
      ctx.lineTo(i * 8 + 16, 16);
      ctx.lineTo(i * 8 + 8, 16);
      ctx.fill();
    }
    ctx.restore();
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
    ctx.ellipse(cx + r * 0.32, cy + r * 0.18, r * 0.18, r * 0.09, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#e5533d";
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
  }

  function paintDome(cx, base, r) {
    const shade = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
    shade.addColorStop(0, "#c5d4e8");
    shade.addColorStop(0.45, "#f4f8ff");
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
    const winW = Math.max(10, r * 0.16);
    const winH = Math.max(12, r * 0.2);
    for (let i = -1; i < 4; i++) {
      const x = cx - r * 0.15 + i * r * 0.34 - (progress * 0.02) % (r * 0.2);
      ctx.fillStyle = "#e7f2fb";
      ctx.fillRect(x, base - r * 0.52, winW, winH);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#1e2430";
      ctx.strokeRect(x, base - r * 0.52, winW, winH);
    }
    ctx.restore();
    const top = base - r;
    if (top > -40 && top < V.ground) {
      ctx.beginPath();
      ctx.moveTo(cx, top + 2);
      ctx.lineTo(cx, top - r * 0.28);
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, top - r * 0.28);
      ctx.lineTo(cx + r * 0.22, top - r * 0.16);
      ctx.lineTo(cx, top - r * 0.08);
      ctx.closePath();
      ctx.fillStyle = "#e5533d";
      ctx.fill();
      ctx.stroke();
    }
  }

  function paintObstacle(piece) {
    const wob = wobble[piece.id] || 0;
    ctx.save();
    ctx.translate(0, 0);
    if (wob > 0) ctx.rotate(Math.sin(wob * 40) * 0.12);
    if (piece.kind === "low") {
      ctx.fillStyle = "#5c6b7a";
      ctx.fillRect(-34, -46, 12, 46);
      ctx.fillRect(22, -46, 12, 46);
      ctx.fillStyle = "#b7c3ce";
      ctx.beginPath();
      ctx.roundRect(-40, -48, 80, 26, 8);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#1e2430";
      ctx.stroke();
      ctx.fillStyle = "#eef3f7";
      ctx.fillRect(-28, -44, 22, 6);
    } else if (piece.kind === "vault") {
      ctx.fillStyle = "#c4b29a";
      ctx.beginPath();
      ctx.roundRect(-30, -56, 60, 56, 6);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#1e2430";
      ctx.stroke();
      ctx.strokeStyle = "#8d7b66";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-30, -28);
      ctx.lineTo(30, -28);
      ctx.moveTo(0, -56);
      ctx.lineTo(0, 0);
      ctx.stroke();
    } else if (piece.kind === "high") {
      ctx.fillStyle = "#5c6b7a";
      ctx.fillRect(-8, -168, 16, 78);
      ctx.fillRect(-22, -172, 44, 12);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#1e2430";
      ctx.strokeRect(-22, -172, 44, 12);
      const stripes = 8;
      const rw = 116;
      const rh = 42;
      const top = -108;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 ? "#f7f8fb" : "#d64545";
        ctx.fillRect(-rw / 2 + (rw / stripes) * i, top, rw / stripes + 1, rh);
      }
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#1e2430";
      ctx.strokeRect(-rw / 2, top, rw, rh);
    }
    ctx.restore();
  }

  function paintWorld() {
    const w = V.w;
    const h = V.h;
    const jx = shake > 0 ? Math.sin(shake * 90) * 7 : 0;
    ctx.save();
    ctx.translate(jx, 0);
    const hx = heroScreenX();
    ctx.fillStyle = "#1b2140";
    ctx.fillRect(-8, 0, w + 16, h);
    ctx.fillStyle = "#f7f8fb";
    const skyBottom = V.ground - 20;
    for (let i = 0; i < 70; i++) {
      const x = ((i * 97 - progress * 0.035) % (w + 24) + w + 24) % (w + 24) - 8;
      const y = (i * 53) % skyBottom;
      const s = i % 6 === 0 ? 2.4 : 1.3;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
    const jR = Math.min(w, h) * (V.phone ? 0.46 : 0.42);
    const jcx = w * (V.phone ? 0.78 : 0.7) - progress * 0.025;
    const jcy = V.ground * 0.72;
    paintJupiter(jcx, jcy, jR);
    const domeR = Math.min(w, h) * (V.phone ? 0.5 : 0.4);
    const domeCx = w * 0.02 - progress * 0.015;
    const domeBase = V.ground * 0.46;
    paintDome(domeCx, domeBase, domeR);

    const gy = groundY();
    const deckDeep = V.phone ? 100 : 112;
    ctx.fillStyle = "#8b97a3";
    ctx.beginPath();
    ctx.moveTo(0, gy + 8);
    for (let x = 0; x <= w; x += 8) {
      const world = progress + (x - hx);
      if (inGap(world)) ctx.lineTo(x, gy + deckDeep + 40);
      else ctx.lineTo(x, deckAt(world));
    }
    ctx.lineTo(w, gy + deckDeep);
    ctx.lineTo(0, gy + deckDeep);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c5ced6";
    ctx.beginPath();
    let pen = false;
    for (let x = 0; x <= w; x += 8) {
      const world = progress + (x - hx);
      if (inGap(world)) {
        if (pen) ctx.lineTo(x, deckAt(world - 8) + 16);
        pen = false;
        continue;
      }
      const y = deckAt(world);
      if (!pen) { ctx.moveTo(x, y); pen = true; }
      else ctx.lineTo(x, y);
    }
    for (let x = w; x >= 0; x -= 8) {
      const world = progress + (x - hx);
      if (inGap(world)) continue;
      ctx.lineTo(x, deckAt(world) + 16);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 5;
    ctx.beginPath();
    let drawing = false;
    for (let x = 0; x <= w; x += 8) {
      const world = progress + (x - hx);
      if (inGap(world)) { drawing = false; continue; }
      const y = deckAt(world);
      if (!drawing) { ctx.moveTo(x, y); drawing = true; }
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#5c6b7a";
    for (let i = -1; i < 16; i++) {
      const x = ((i * 36 - progress) % (w + 36) + w + 36) % (w + 36) - 8;
      const world = progress + (x - hx);
      if (inGap(world)) continue;
      ctx.beginPath();
      ctx.arc(x, deckAt(world) + 7, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const piece of PIECES) {
      if (piece.kind !== "gap") continue;
      const x0 = hx + (piece.s - GAP_NEAR - progress);
      const x1 = hx + (piece.s + GAP_FAR - progress);
      if (x1 < -20 || x0 > w + 20) continue;
      const y0 = deckAt(piece.s);
      paintHazard(x0, y0, -1);
      paintHazard(x1, y0, 1);
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x0, y0 - 4);
      ctx.lineTo(x0 - 6, y0 + 18);
      ctx.moveTo(x1, y0 - 4);
      ctx.lineTo(x1 + 6, y0 + 18);
      ctx.stroke();
    }
    for (const piece of PIECES) {
      if (piece.kind === "gap") continue;
      const x = hx + (piece.s - progress);
      if (x < -120 || x > w + 120) continue;
      ctx.save();
      ctx.translate(x, deckAt(piece.s));
      paintObstacle(piece);
      ctx.restore();
    }
    for (let i = 0; i < STARS.length; i++) {
      if (gotStars.has(i)) continue;
      const star = STARS[i];
      const x = hx + (star.s - progress);
      if (x < -20 || x > w + 20) continue;
      paintStar(x, deckAt(star.s) - star.h, 12);
    }
    for (const pop of pops) {
      const x = hx + (pop.s - progress);
      const y = deckAt(pop.s) - pop.h;
      ctx.globalAlpha = Math.max(0, pop.life * 3);
      paintStar(x, y - (0.28 - pop.life) * 36, 12 + (0.28 - pop.life) * 20);
      ctx.globalAlpha = 1;
    }
    const doorX = hx + (LENGTH - progress);
    if (doorX > -40 && doorX < w + 80) {
      const y = deckAt(LENGTH);
      ctx.fillStyle = "#ffd43b";
      ctx.fillRect(doorX - 18, y - 86, 36, 86);
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 3;
      ctx.strokeRect(doorX - 18, y - 86, 36, 86);
    }
    const sep = sepNow();
    const reach = Math.max(0.55, Math.min(1, (170 - gap) / 110));
    const sc = heroScale();
    const octoSc = sc * 3.05;
    const octo = octoLook();
    const lift = liftNow();
    const sy = 1 + (squash > 0.04 ? -0.16 : lift > 40 ? 0.08 : 0);
    const crouch = poseNow() === "duck" ? 0.58 : 1;
    ctx.save();
    ctx.translate(hx - sep, gy - octo.hop);
    if (octo.look === "squash") ctx.scale(octoSc * 1.2, octoSc * 0.3);
    else if (octo.look === "bonk") ctx.scale(octoSc * 1.05, octoSc * 0.7);
    else ctx.scale(octoSc, octoSc * (octo.look === "hop" ? 1.06 : 1));
    drawMiniOctopus(ctx, octo.look === "hop" || octo.look === "bonk" ? 1 : reach, octo.look === "run" ? runPhase : runPhase * 3.2);
    ctx.restore();
    ctx.fillStyle = "rgba(30,36,48,0.28)";
    ctx.beginPath();
    ctx.ellipse(hx, gy + 2, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(hx, gy - lift + 1);
    ctx.scale(sc * sy, (sc * crouch) / sy);
    drawMiniSquatch(ctx, poseNow(), runPhase);
    ctx.restore();
    for (const puff of puffs) {
      const x = hx + (puff.s - progress);
      const y = deckAt(puff.s) - puff.h;
      ctx.globalAlpha = Math.max(0, puff.life * 3);
      ctx.fillStyle = puff.bonk ? "#d7dde6" : "#f7f8fb";
      ctx.beginPath();
      ctx.arc(x - 10, y, 9, 0, Math.PI * 2);
      ctx.arc(x + 12, y + 2, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    const timeLabel = clock(phase === "play" ? playTime : finishTime);
    ctx.fillStyle = "#f7f8fb";
    ctx.font = "bold " + (V.phone ? 28 : 34) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const tw = ctx.measureText(timeLabel).width;
    const hudY = V.phone ? 28 : 32;
    const hudX = w / 2 - tw / 2;
    ctx.fillText(timeLabel, hudX, hudY);
    paintStar(hudX + tw + 18, hudY, 9);
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + (V.phone ? 22 : 26) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillText(String(gotStars.size), hudX + tw + 32, hudY);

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
    roundButton(m.duck, WORDS.duck, duckDown(), glow === "duck");
    roundButton(m.jump, WORDS.jump, false, glow === "jump");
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
    ctx.font = "bold " + (V.phone ? 16 : 18) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2);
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
    ctx.fillText(card === "win" ? WORDS.win : WORDS.lose, V.w / 2, y + 64);
    if (card === "win") {
      ctx.font = "bold " + (V.phone ? 28 : 34) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText(clock(finishTime), V.w / 2, y + 112);
      ctx.font = "bold " + (V.phone ? 22 : 26) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText("★ " + gotStars.size + "/" + STARS.length, V.w / 2, y + 154);
      const bt = bestTime == null ? finishTime : bestTime;
      const bs = bestStars == null ? gotStars.size : bestStars;
      ctx.font = "bold " + (V.phone ? 18 : 20) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText(clock(bt) + "   ★ " + bs, V.w / 2, y + 194);
      cardButton(m.button, WORDS.next);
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
    bank += dt * speedMul;
    while (bank >= 1 / 60) {
      const step = 1 / 60;
      bank -= step;
      sampleDrive();
      tick(step);
      if (onTick) onTick(snapshot());
    }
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
    window.removeEventListener("blur", onBlur);
  }

  resetRun();
  phase = "play";
  syncView();
  raf = requestAnimationFrame(frame);
  return { stop, snapshot };
}
