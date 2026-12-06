/**
 * A short feel test for the spacesuit run. Its own page. Not the story,
 * and not the other parkour page.
 *
 * Flat walkway, close to the station hull. He is already running.
 * JUMP, DUCK, a clock, then the yellow door.
 */
import { drawMiniOctopus, drawMiniSquatch } from "./spacesuit-parkour-art.js";

const WORDS = Object.freeze({
  win: "Made it out!",
  lose: "The octopus got your hat!",
  next: "NEXT",
  again: "PLAY AGAIN",
  jump: "JUMP",
  duck: "DUCK",
});

const JUMP_T = 0.68;
const DIPS = Object.freeze([3600, 7000]);

const PIECES = [];
const PLAN = [
  ["high", 780],
  ["low", 1680],
  ["gap", 2620],
  ["vault", 3520],
  ["high", 5200],
  ["low", 6100],
  ["gap", 7900],
  ["vault", 8800],
];
for (let i = 0; i < PLAN.length; i++) {
  PIECES.push(Object.freeze({ id: PLAN[i][0] + i, kind: PLAN[i][0], s: PLAN[i][1] }));
}
const LENGTH = 9800;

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

  let phase = "ready";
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
  let flash = 0;
  let landPuff = 0;
  let wasAir = false;
  let usingDrive = false;
  let driveDuck = false;
  let wasJ = false;
  const hits = [];
  const cleared = new Set();
  const keys = {};
  let pointerDuck = false;
  const puffs = [];

  function resetRun() {
    progress = 0;
    gap = 118;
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
    flash = 0;
    landPuff = 0;
    wasAir = false;
    hits.length = 0;
    cleared.clear();
    puffs.length = 0;
  }

  function layout() {
    const v = V;
    let btn = v.phone ? 96 : 104;
    const margin = 16;
    if (margin * 2 + btn * 2 + 24 > v.w) btn = Math.max(44, Math.floor((v.w - margin * 2 - 24) / 2));
    const y = v.h - margin - btn;
    const card = Math.max(120, Math.min(v.phone ? 168 : 190, v.w * 0.52));
    const panelH = Math.min(v.h * 0.5, 360);
    const panelY = Math.max(24, (v.h - panelH) / 2 - 30);
    return {
      duck: { x: margin, y, w: btn, h: btn },
      jump: { x: v.w - margin - btn, y, w: btn, h: btn },
      button: { x: (v.w - card) / 2, y: panelY + panelH - 74, w: card, h: 56 },
      panelY,
      panelH,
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

  function begin() {
    if (phase !== "ready") return;
    resetRun();
    phase = "play";
    cardTime = 0;
  }

  function pressCard() {
    if (cardTime < 0.25) return;
    if (phase === "win") {
      const result = score(true);
      phase = "ready";
      cardTime = 0;
      onEnd(result);
      return;
    }
    if (phase === "lose") {
      const result = score(false);
      resetRun();
      phase = "play";
      cardTime = 0;
      onEnd(result);
    }
  }

  function score(won) {
    const bumps = hits.length;
    return {
      won,
      passed: won,
      points: won ? Math.max(10, 100 - bumps * 15) : 0,
      seconds: Math.round(finishTime * 10) / 10,
    };
  }

  function downAt(p) {
    syncView();
    if (phase === "win" || phase === "lose") {
      if (hitRect(p, layout().button)) pressCard();
      return;
    }
    if (phase === "ready") begin();
    const m = layout();
    if (hitRect(p, m.jump)) jumpQueued = true;
    if (hitRect(p, m.duck)) pointerDuck = true;
  }
  function upAt(p) {
    if (phase !== "play" && phase !== "ready") return;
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
    if (phase === "ready") begin();
    if (phase === "play" && (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW")) jumpQueued = true;
    if ((phase === "win" || phase === "lose") && (e.code === "Space" || e.code === "Enter")) pressCard();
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

  function runSpeed() {
    let v = 250 + Math.min(70, playTime * 2.4);
    if (tuckTime > 0.06 && dipAt(progress).slope < -0.1) v *= 1.28;
    if (boostT > 0) v *= 1.18;
    if (stun > 0) v *= 0.4;
    return v;
  }

  function bump(id) {
    if (hits[hits.length - 1] !== id) hits.push(id);
    stun = 0.38;
    shake = 0.22;
    jumpT = 0;
    launchT = 0;
    squash = 0.12;
    gap = Math.max(16, gap - 42);
  }

  function tickPlay(dt) {
    playTime += dt;
    boostT = Math.max(0, boostT - dt);
    stun = Math.max(0, stun - dt);
    shake = Math.max(0, shake - dt);
    flash = Math.max(0, flash - dt);
    squash = Math.max(0, squash - dt);
    landPuff = Math.max(0, landPuff - dt);
    const duck = duckDown();
    const slope = dipAt(progress).slope;
    const down = slope < -0.1;
    const up = slope > 0.12;
    if (duck && down) tuckTime += dt;
    else if (!duck) tuckTime = Math.max(0, tuckTime - dt * 2);
    if (wasDuck && !duck && up && tuckTime > 0.1) {
      launchT = 0.42;
      boostT = 0.9;
      flash = 0.16;
      gap = Math.min(220, gap + 30);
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
      puffs.push({ life: 0.32 });
    }
    wasAir = air;
    if (jumpT > 0) jumpT -= dt;
    if (launchT > 0) launchT -= dt;
    const spd = runSpeed();
    progress += spd * dt;
    runPhase += spd * dt * 0.02;
    for (const puff of puffs) puff.life -= dt;
    while (puffs.length && puffs[0].life <= 0) puffs.shift();

    for (const piece of PIECES) {
      if (cleared.has(piece.id)) continue;
      const ahead = piece.s - progress;
      if (piece.kind === "gap") {
        if (ahead > 6 || ahead < -46) continue;
        if (air || launchT > 0) {
          if (ahead < -40) {
            cleared.add(piece.id);
            gap = Math.min(220, gap + 10);
          }
          continue;
        }
        bump(piece.id);
        cleared.add(piece.id);
        continue;
      }
      if (ahead > 12) continue;
      const low = duck || (tuckTime > 0.05 && down);
      const ok = piece.kind === "high" ? low && !air : air;
      if (!ok) bump(piece.id);
      else if (piece.kind === "vault") flash = Math.max(flash, 0.12);
      else gap = Math.min(220, gap + 8);
      cleared.add(piece.id);
    }
    if (progress >= LENGTH) {
      finishTime = playTime;
      phase = "win";
      cardTime = 0;
      return;
    }
    if (down && duck && stun <= 0) gap += 16 * dt;
    gap -= 2.4 * dt;
    if (stun > 0.15) gap -= 22 * dt;
    gap = Math.max(0, Math.min(220, gap));
    if (playTime > 4 && gap < 28) {
      finishTime = playTime;
      phase = "lose";
      cardTime = 0;
    }
  }

  function nearest() {
    const spd = phase === "play" ? runSpeed() : 260;
    let best = null;
    for (const piece of PIECES) {
      const ahead = piece.s - progress;
      if (ahead < -30 || ahead > spd * 0.7) continue;
      if (!best || ahead < best.ahead) best = { id: piece.id, kind: piece.kind, ahead };
    }
    return best;
  }

  function tick(dt) {
    if (phase === "win" || phase === "lose") cardTime += dt;
    else if (phase === "play") tickPlay(dt);
    else runPhase += dt * 2.2;
  }

  function sampleDrive() {
    usingDrive = !!drive;
    if (!drive) return;
    const snap = snapshot();
    const d = drive(snap) || {};
    driveDuck = !!(d.duck || d.slide);
    if (phase === "ready" && (d.jump || d.duck || d.go)) begin();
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
    return V.ground - (V.phone ? 108 : 120) + dipAt(world).h;
  }

  function groundY() {
    return deckAt(progress);
  }

  function heroScale() {
    return V.phone ? 0.5 : 0.58;
  }

  function snapshot() {
    const m = layout();
    const near = nearest();
    const spd = phase === "play" ? runSpeed() : 260;
    const jumpWin = spd * 0.46;
    const act = near && near.ahead < (near.kind === "high" ? 110 : jumpWin) ? { id: near.id, kind: near.kind, ahead: near.ahead } : null;
    const soon = near && !act ? { id: near.id, kind: near.kind, ahead: near.ahead } : null;
    const sc = heroScale();
    return {
      phase,
      clock: clock(phase === "play" ? playTime : finishTime),
      playTime,
      seconds: phase === "play" ? playTime : finishTime,
      x: progress,
      slope: dipAt(progress).slope,
      jumping: jumpT > 0,
      launching: launchT > 0,
      ducking: duckDown(),
      gap,
      hits: hits.slice(),
      act,
      soon,
      speed: spd,
      dpr: V.dpr,
      hero: { x: heroScreenX(), y: groundY(), scale: sc },
      targets: {
        cardX: m.button.x + m.button.w / 2,
        cardY: m.button.y + m.button.h / 2,
        cardW: m.button.w,
        cardH: m.button.h,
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

  function roundButton(b, label, held) {
    const r = b.w / 2;
    ctx.beginPath();
    ctx.arc(b.x + r, b.y + r, r - 1.5, 0, Math.PI * 2);
    ctx.fillStyle = held ? "#1f9a6c" : "#2bc48a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + Math.max(14, Math.round(b.w * (label.length > 6 ? 0.14 : 0.2))) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, b.x + r, b.y + r + 1);
  }

  function paintWorld() {
    const w = V.w;
    const h = V.h;
    const band = V.ground;
    const jx = ((shake > 0 ? Math.sin(shake * 80) * 5 : 0));
    ctx.save();
    ctx.translate(jx, 0);
    const hx = heroScreenX();
    const skyH = Math.max(46, band * 0.1);
    ctx.fillStyle = "#1b2140";
    ctx.fillRect(-8, 0, w + 16, h);
    ctx.fillStyle = "#f7f8fb";
    for (let i = 0; i < 36; i++) {
      const x = ((i * 97 - progress * 0.03) % (w + 20) + w + 20) % (w + 20) - 8;
      const y = (i * 29) % skyH;
      ctx.fillRect(x, y, i % 4 === 0 ? 2.2 : 1.2, i % 4 === 0 ? 2.2 : 1.2);
    }
    const jR = Math.min(w, band) * 0.34;
    const jcx = w * 0.86 - (progress * 0.05) % 30;
    const jcy = skyH * 0.2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(jcx, jcy, jR, 0, Math.PI * 2);
    ctx.clip();
    const bands = ["#ffe9c9", "#f2a65a", "#ffd9a8", "#e98a4a", "#ffe9c9", "#f2a65a"];
    const bh = (2 * jR) / bands.length;
    bands.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(jcx - jR, jcy - jR + i * bh, jR * 2, bh + 1);
    });
    ctx.restore();
    const hullTop = skyH - 4;
    const hullBot = band + 8;
    const hull = ctx.createLinearGradient(0, hullTop, w, hullBot);
    hull.addColorStop(0, "#d5e2f0");
    hull.addColorStop(0.55, "#f4f8fc");
    hull.addColorStop(1, "#9eb4c8");
    ctx.fillStyle = hull;
    ctx.fillRect(0, hullTop, w, hullBot - hullTop);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(w * 1.05, (hullTop + hullBot) / 2, w * 0.28, (hullBot - hullTop) * 0.55, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(30,36,48,0.18)";
    ctx.fill();
    ctx.restore();
    const scroll = progress * 0.28;
    ctx.strokeStyle = "#7f93a8";
    ctx.lineWidth = 2;
    for (let row = 0; row < 5; row++) {
      const y = hullTop + 18 + row * ((hullBot - hullTop - 36) / 5);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let i = -1; i < 8; i++) {
      const x = ((i * 150 - scroll) % (w + 160) + w + 160) % (w + 160) - 40;
      ctx.beginPath();
      ctx.moveTo(x, hullTop + 8);
      ctx.lineTo(x, hullBot - 16);
      ctx.stroke();
    }
    const winH = Math.max(70, (hullBot - hullTop) * 0.22);
    for (let i = -1; i < 5; i++) {
      const x = ((i * (w * 0.55) - scroll) % (w + 80) + w + 80) % (w + 80) - 60;
      ctx.beginPath();
      ctx.roundRect(x, hullTop + 28, Math.min(150, w * 0.34), winH, 8);
      ctx.fillStyle = "#e7f2fb";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#1e2430";
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fillRect(x + 10, hullTop + 38, 18, winH * 0.45);
    }
    ctx.strokeStyle = "#5c6b7a";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, hullTop + winH + 50);
    ctx.lineTo(w, hullTop + winH + 46);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w * 0.72, hullTop + 10);
    ctx.lineTo(w * 0.78, hullTop - 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.78, hullTop - 22, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#d5dde6";
    ctx.fill();
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "rgba(247,248,251,0.75)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const x = ((i * 70 + progress * 0.8) % (w + 40)) - 10;
      const y = hullTop + 24 + (i % 4) * 28;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 22, y);
      ctx.stroke();
    }
    const gy = groundY();
    const deckDeep = V.phone ? 96 : 108;
    ctx.fillStyle = "#8b97a3";
    ctx.beginPath();
    ctx.moveTo(0, gy);
    for (let x = 0; x <= w; x += 8) {
      const world = progress + (x - hx);
      const y = deckAt(world);
      const gapHere = PIECES.some((p) => p.kind === "gap" && world > p.s - 6 && world < p.s + 46);
      if (gapHere) ctx.lineTo(x, gy + deckDeep + 30);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(w, gy + deckDeep);
    ctx.lineTo(0, gy + deckDeep);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c5ced6";
    ctx.beginPath();
    ctx.moveTo(0, gy);
    for (let x = 0; x <= w; x += 8) {
      const world = progress + (x - hx);
      const y = deckAt(world);
      const gapHere = PIECES.some((p) => p.kind === "gap" && world > p.s - 6 && world < p.s + 46);
      if (gapHere) ctx.lineTo(x, gy + 18);
      else ctx.lineTo(x, y);
    }
    for (let x = w; x >= 0; x -= 8) {
      const world = progress + (x - hx);
      const y = deckAt(world);
      const gapHere = PIECES.some((p) => p.kind === "gap" && world > p.s - 6 && world < p.s + 46);
      if (gapHere) ctx.lineTo(x, gy + 18);
      else ctx.lineTo(x, y + 16);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 5;
    ctx.beginPath();
    let drawing = false;
    for (let x = 0; x <= w; x += 8) {
      const world = progress + (x - hx);
      const gapHere = PIECES.some((p) => p.kind === "gap" && world > p.s - 6 && world < p.s + 46);
      if (gapHere) { drawing = false; continue; }
      const y = deckAt(world);
      if (!drawing) { ctx.moveTo(x, y); drawing = true; }
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.lineWidth = 3;
    drawing = false;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const world = progress + (x - hx);
      const gapHere = PIECES.some((p) => p.kind === "gap" && world > p.s - 6 && world < p.s + 46);
      if (gapHere) { drawing = false; continue; }
      const y = deckAt(world) + 16;
      if (!drawing) { ctx.moveTo(x, y); drawing = true; }
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#5c6b7a";
    for (let i = -1; i < 14; i++) {
      const x = ((i * 36 - progress) % (w + 36) + w + 36) % (w + 36) - 8;
      const y = deckAt(progress + (x - hx)) + 6;
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const piece of PIECES) {
      const x = hx + (piece.s - progress);
      if (x < -90 || x > w + 90) continue;
      const y = deckAt(piece.s);
      ctx.save();
      ctx.translate(x, y);
      if (piece.kind === "low") {
        ctx.fillStyle = "#8d97a1";
        ctx.fillRect(-28, -16, 56, 16);
        ctx.strokeStyle = "#1e2430";
        ctx.lineWidth = 3;
        ctx.strokeRect(-28, -16, 56, 16);
      } else if (piece.kind === "high") {
        for (let i = 0; i < 7; i++) {
          ctx.fillStyle = i % 2 ? "#f7f8fb" : "#d64545";
          ctx.fillRect(-42 + i * 12, -64, 12, 16);
        }
        ctx.strokeStyle = "#1e2430";
        ctx.lineWidth = 3;
        ctx.strokeRect(-42, -64, 84, 16);
        ctx.fillStyle = "#5c6b7a";
        ctx.fillRect(-4, -64, 8, 36);
      } else if (piece.kind === "vault") {
        ctx.fillStyle = "#d7cec2";
        ctx.fillRect(-24, -34, 48, 34);
        ctx.strokeStyle = "#1e2430";
        ctx.lineWidth = 3;
        ctx.strokeRect(-24, -34, 48, 34);
      }
      ctx.restore();
    }
    const doorX = hx + (LENGTH - progress);
    if (doorX > -40 && doorX < w + 40) {
      const y = deckAt(LENGTH);
      ctx.fillStyle = "#ffd43b";
      ctx.fillRect(doorX - 18, y - 78, 36, 78);
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 3;
      ctx.strokeRect(doorX - 18, y - 78, 36, 78);
    }
    const sep = 52 + gap * 0.22;
    const reach = Math.max(0.55, Math.min(1, (160 - gap) / 100));
    const sc = heroScale();
    const octoSc = sc * 3.15;
    const lift = jumpT > 0 ? Math.sin((1 - jumpT / JUMP_T) * Math.PI) * 64 : launchT > 0 ? Math.sin((1 - launchT / 0.42) * Math.PI) * 36 : 0;
    const sy = 1 + (squash > 0.04 ? -0.14 : lift > 40 ? 0.1 : 0);
    const crouch = poseNow() === "duck" ? 0.58 : 1;
    ctx.save();
    ctx.translate(hx - sep, gy);
    ctx.scale(octoSc, octoSc);
    drawMiniOctopus(ctx, reach, runPhase);
    ctx.restore();
    ctx.save();
    ctx.translate(hx, gy - lift);
    ctx.scale(sc * sy, (sc * crouch) / sy);
    drawMiniSquatch(ctx, poseNow(), runPhase);
    ctx.restore();
    if (boostT > 0 || phase === "ready") {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (let i = 0; i < 5; i++) ctx.fillRect(hx - 36 - i * 16, gy - 28 - i * 8, 14, 5);
    }
    for (const puff of puffs) {
      ctx.globalAlpha = Math.max(0, puff.life * 3);
      ctx.fillStyle = "#f7f8fb";
      ctx.beginPath();
      ctx.arc(hx - 16, gy - 2, 10, 0, Math.PI * 2);
      ctx.arc(hx + 18, gy + 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (flash > 0) {
      ctx.globalAlpha = flash * 3;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hx, gy - 46, 36 + (0.16 - flash) * 80, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    ctx.fillStyle = "#f7f8fb";
    ctx.font = "bold " + (V.phone ? 28 : 34) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(clock(phase === "play" ? playTime : finishTime), w / 2, V.phone ? 22 : 28);
    ctx.fillStyle = "#f1f3f6";
    ctx.fillRect(0, V.ground, w, h - V.ground);
    const m = layout();
    roundButton(m.duck, WORDS.duck, duckDown());
    roundButton(m.jump, WORDS.jump, false);
  }

  function paintCard(title, label) {
    paintWorld();
    ctx.fillStyle = "rgba(27, 30, 38, 0.45)";
    ctx.fillRect(0, 0, V.w, V.h);
    const cw = Math.min(V.w - 28, 520);
    const ch = Math.min(V.h * 0.5, 360);
    const x = (V.w - cw) / 2;
    const y = Math.max(24, (V.h - ch) / 2 - 30);
    ctx.fillStyle = "#fffdf8";
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, 22);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#1e2430";
    ctx.textAlign = "center";
    ctx.font = "bold " + (V.phone ? 26 : 32) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillText(title, V.w / 2, y + 70);
    if (phase === "win") {
      ctx.font = "bold " + (V.phone ? 22 : 26) + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText(clock(finishTime), V.w / 2, y + 114);
    }
    const b = layout().button;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 28);
    ctx.fillStyle = "#2bc48a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + (V.phone ? 18 : 20) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textBaseline = "middle";
    ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2);
  }

  function paint() {
    syncView();
    if (phase === "win") paintCard(WORDS.win, WORDS.next);
    else if (phase === "lose") paintCard(WORDS.lose, WORDS.again);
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

  syncView();
  raf = requestAnimationFrame(frame);
  return { stop, snapshot };
}
