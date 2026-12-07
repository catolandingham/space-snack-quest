/**
 * Spacesuit Parkour. A side game on its own page. Not wired into the story.
 *
 *   const game = startSpacesuitParkour(canvas, { onEnd, outfit, speed, skipOpen, drive });
 *
 * onEnd({ won, passed, points, seconds }) runs when NEXT is pressed on a card.
 * A clean win is 100 points. Each bump costs 15. A loss is 0.
 *
 * He runs on his own around the station tower. JUMP clears a low rod.
 * DUCK gets under a high rod, and holding DUCK down a dip then letting go
 * on the rise is the speed. The octopus stays big and behind him.
 *
 * Words on screen: the card words, JUMP, DUCK, the two approved lines,
 * and the stopwatch numbers.
 */
import { drawSquatchArt } from "./squatch-art.js";
import { drawOutfit } from "./party-art.js";
import { createGuestArt } from "./guests.js";
import { drawOctopusArmsOut, drawHug } from "./party-octopus-art.js";
import { drawBubbleTail } from "./bubble-tail.js";
import { HALL_PICTURE } from "./party-hall.js";
import { drawMiniSquatch, drawSpiralFrame, spiralAnchors, SPIRAL } from "./spacesuit-parkour-art.js";

const WORDS = Object.freeze({
  title: "OCTOPUS CHASE",
  sub: "Run for the door. JUMP over stuff.",
  start: "START",
  win: "Made it out!",
  lose: "The octopus got your hat!",
  next: "NEXT",
  jump: "JUMP",
  duck: "DUCK",
  juke: "I gotta juke this fool",
  bye: "That was such a fun game. I'm thirsty!",
});

const W = 960;
const H = 640;
const DIP = SPIRAL.dip;

function hillAt(s) {
  return Math.sin(s * DIP);
}
function slopeAt(s) {
  return Math.cos(s * DIP);
}
function phaseS(s, want) {
  const base = want < 0 ? Math.PI * 1.5 : Math.PI * 0.5;
  const turn = Math.PI * 2;
  const k = Math.round((s * DIP - base) / turn);
  return (base + k * turn) / DIP;
}

const RODS = [];
for (let i = 0, s = 980; s < 11000; i++, s += 860) {
  if (i % 2 === 0) RODS.push(Object.freeze({ id: "h" + i, kind: "high", s: phaseS(s, -1) }));
  else RODS.push(Object.freeze({ id: "l" + i, kind: "low", s: phaseS(s, 1) }));
}
const LENGTH = phaseS(11800, 1);

const OPEN = Object.freeze([
  ["hug", 2],
  ["line", 2.6],
  ["chamber", 0.9],
  ["seal", 0.9],
  ["vent", 1.1],
  ["hatch", 0.9],
  ["float", 1.2],
]);

function beatAt(list, t) {
  let at = 0;
  for (const [id, dur] of list) {
    if (t < at + dur) return { id, u: (t - at) / dur };
    at += dur;
  }
  return { id: "done", u: 1 };
}

function clock(t) {
  const s = Math.max(0, Math.round(t));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ":" + (r < 10 ? "0" : "") + r;
}

export function startSpacesuitParkour(canvas, options) {
  "use strict";
  const opts = options || {};
  const onEnd = opts.onEnd || function () {};
  const onTick = opts.onTick || null;
  const drive = opts.drive || null;
  const speedMul = opts.speed > 0 ? opts.speed : 1;
  const skipOpen = !!opts.skipOpen;

  const ctx = canvas.getContext("2d");
  canvas.style.touchAction = "none";
  let V = { w: 960, h: 640, dpr: 1, phone: false, ground: 500 };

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
    const controls = (phone ? 96 : 104) + 36;
    V = { w, h, dpr, phone, ground: h - controls - 8 };
    return V;
  }

  const hall = new Image();
  hall.src = HALL_PICTURE;
  const guestArt = createGuestArt();

  let phase = "title";
  let running = true;
  let raf = 0;
  let last = 0;
  let bank = 0;
  let cardTime = 0;
  let openT = 0;
  let playTime = 0;
  let finishTime = 0;
  let progress = 0;
  let gap = 125;
  let jumpT = 0;
  let launchT = 0;
  let boostT = 0;
  let stun = 0;
  let tuckTime = 0;
  let wasDuck = false;
  let runPhase = 0.35;
  let jumpQueued = false;
  let duckHeld = false;
  let usingDrive = false;
  let driveDuck = false;
  let wasJ = false;
  const hits = [];
  const cleared = new Set();
  const keys = {};
  let pointerDuck = false;

  function resetRun() {
    progress = 0;
    gap = 125;
    jumpT = 0;
    launchT = 0;
    boostT = 0;
    stun = 0;
    tuckTime = 0;
    wasDuck = false;
    runPhase = 0.35;
    playTime = 0;
    hits.length = 0;
    cleared.clear();
  }

  function layout() {
    const v = V;
    let btn = v.phone ? 96 : 104;
    const margin = 16;
    if (margin * 2 + btn * 2 + 24 > v.w) btn = Math.max(44, Math.floor((v.w - margin * 2 - 24) / 2));
    const y = v.h - margin - btn;
    const duck = { x: margin, y, w: btn, h: btn };
    const jump = { x: v.w - margin - btn, y, w: btn, h: btn };
    const card = Math.max(96, Math.min(v.phone ? 112 : 120, v.w * 0.34));
    const panelH = Math.min(v.h * 0.62, 440);
    const panelTop = Math.max(24, (v.h - panelH) / 2 - 10);
    return {
      duck,
      jump,
      button: {
        x: (v.w - card) / 2,
        y: phase === "goodbye" ? v.h - card - 24 : panelTop + panelH * 0.58,
        w: card,
        h: card,
      },
    };
  }

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function hitRect(p, b) {
    return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  }
  function showButton() {
    return phase === "title" || phase === "win" || phase === "lose" || phase === "goodbye";
  }
  function score(won) {
    const points = won ? Math.max(10, 100 - hits.length * 15) : 0;
    return { won: !!won, passed: !!won, points, seconds: Math.round(finishTime * 10) / 10 };
  }

  function pressCard() {
    if (cardTime < 0.35) return;
    if (phase === "title") {
      cardTime = 0;
      if (skipOpen) {
        resetRun();
        phase = "play";
      } else {
        openT = 0;
        phase = "open";
      }
      return;
    }
    if (phase === "goodbye") {
      phase = "win";
      cardTime = 0;
      return;
    }
    if (phase === "win") {
      const result = score(true);
      stop();
      onEnd(result);
      return;
    }
    if (phase === "lose") {
      const result = score(false);
      resetRun();
      phase = "title";
      cardTime = 0;
      onEnd(result);
    }
  }

  function downAt(p) {
    syncView();
    if (showButton()) {
      if (hitRect(p, layout().button)) pressCard();
      return;
    }
    if (phase === "open") {
      const b = beatAt(OPEN, openT);
      if (b.id !== "hug" && b.id !== "line" && b.id !== "done") {
        resetRun();
        phase = "play";
      }
      return;
    }
    if (phase !== "play") return;
    const m = layout();
    if (hitRect(p, m.jump)) jumpQueued = true;
    if (hitRect(p, m.duck)) pointerDuck = true;
  }
  function upAt(p) {
    if (phase === "play") {
      const m = layout();
      if (!p || hitRect(p, m.duck) || p.y > V.h * 0.7 && p.x < V.w * 0.45) pointerDuck = false;
    }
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
    if (phase === "title" && (e.code === "Space" || e.code === "Enter")) pressCard();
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
    let v = 168 + Math.min(96, playTime * 2);
    if (tuckTime > 0.08 && slopeAt(progress) < -0.12) v *= 1.34;
    if (boostT > 0) v *= 1.16;
    if (stun > 0) v *= 0.35;
    return v;
  }

  function bump(id) {
    if (hits[hits.length - 1] !== id) hits.push(id);
    stun = 0.42;
    jumpT = 0;
    launchT = 0;
    gap = Math.max(18, gap - 48);
  }

  function tickPlay(dt) {
    playTime += dt;
    boostT = Math.max(0, boostT - dt);
    stun = Math.max(0, stun - dt);
    const duck = duckDown();
    const down = slopeAt(progress) < -0.16;
    const up = slopeAt(progress) > 0.18;
    if (duck && down) tuckTime += dt;
    else if (!duck) tuckTime = Math.max(0, tuckTime - dt * 2);
    if (wasDuck && !duck && up && tuckTime > 0.12) {
      launchT = 0.48;
      boostT = 1.05;
      gap = Math.min(210, gap + 34);
    }
    wasDuck = duck;
    if (jumpQueued && jumpT <= 0 && launchT <= 0 && stun <= 0) {
      jumpT = 0.72;
      jumpQueued = false;
    } else jumpQueued = false;

    if (jumpT > 0) jumpT -= dt;
    if (launchT > 0) launchT -= dt;
    const spd = runSpeed();
    progress += spd * dt;
    runPhase += spd * dt * 0.02;

    for (const rod of RODS) {
      if (cleared.has(rod.id)) continue;
      if (progress < rod.s - 18) continue;
      const air = jumpT > 0 || launchT > 0;
      const low = duck || (tuckTime > 0.05 && down);
      const ok = rod.kind === "high" ? low && !air : air;
      if (!ok) bump(rod.id);
      cleared.add(rod.id);
    }
    if (progress >= LENGTH) {
      finishTime = playTime;
      phase = "goodbye";
      cardTime = 0;
      return;
    }

    const clean = stun <= 0;
    if (clean && down && duck) gap += 20 * dt;
    gap -= 4.6 * dt;
    if (stun > 0.2) gap -= 28 * dt;
    gap = Math.max(0, Math.min(210, gap));
    if (playTime > 7 && gap < 26) {
      finishTime = playTime;
      phase = "lose";
      cardTime = 0;
    }
  }

  function nearest() {
    let best = null;
    for (const rod of RODS) {
      const ahead = rod.s - progress;
      if (ahead < 24 || ahead > 260) continue;
      if (!best || ahead < best.ahead) best = { id: rod.id, kind: rod.kind, ahead };
    }
    return best;
  }

  function tick(dt) {
    if (phase === "title" || phase === "win" || phase === "lose" || phase === "goodbye") cardTime += dt;
    else if (phase === "open") {
      openT += dt;
      if (beatAt(OPEN, openT).id === "done") {
        resetRun();
        phase = "play";
      }
    } else if (phase === "play") tickPlay(dt);
  }

  function sampleDrive() {
    usingDrive = !!drive;
    if (!drive || phase !== "play") return;
    const snap = snapshot();
    const d = drive(snap) || {};
    driveDuck = !!(d.duck || d.slide);
    if (d.jump && !wasJ) jumpQueued = true;
    wasJ = !!d.jump;
  }

  function heroPose() {
    if (jumpT > 0 || launchT > 0) return "jump";
    if (duckDown() || (tuckTime > 0.05 && slopeAt(progress) < 0)) return "duck";
    return "run";
  }

  function chaseSep() {
    return 48 + gap * 0.92;
  }

  function liftNow() {
    if (jumpT > 0) return Math.sin((1 - jumpT / 0.72) * Math.PI) * 78;
    if (launchT > 0) return Math.sin((1 - launchT / 0.48) * Math.PI) * 54;
    return 0;
  }

  function anchors() {
    const lift = liftNow();
    return spiralAnchors({
      w: V.w,
      band: V.ground,
      spin: progress,
      sep: chaseSep(),
      lift,
      pose: heroPose(),
      heroSc: V.phone ? 1.02 : 1.2,
    });
  }

  function snapshot() {
    const beat = phase === "open" ? beatAt(OPEN, openT) : { id: "", u: 0 };
    const m = layout();
    const near = nearest();
    const act = near && near.ahead < 96 ? { id: near.id, kind: near.kind, d: near.ahead } : null;
    const soon = near && near.ahead >= 96 ? { id: near.id, kind: near.kind, d: near.ahead } : null;
    const sc = V.phone ? 1.02 : 1.2;
    const place = anchors();
    return {
      phase,
      beat: beat.id,
      beatU: beat.u,
      line: phase === "open" && beat.id === "line" ? WORDS.juke : phase === "goodbye" ? WORDS.bye : "",
      card: phase === "title" ? WORDS.title : phase === "win" ? WORDS.win : phase === "lose" ? WORDS.lose : "",
      sub: phase === "title" ? WORDS.sub : phase === "win" ? clock(finishTime) : "",
      clock: clock(phase === "play" ? playTime : finishTime),
      playTime,
      seconds: phase === "play" ? playTime : finishTime,
      x: progress,
      y: liftNow(),
      slope: slopeAt(progress),
      jumping: jumpT > 0,
      launching: launchT > 0,
      ducking: duckDown(),
      tucking: tuckTime > 0.08 && slopeAt(progress) < -0.1,
      sliding: duckDown(),
      stride: Math.abs(Math.sin(runPhase * Math.PI * 2)),
      gap,
      hits: hits.slice(),
      act,
      soon,
      artReady: !!(hall.complete && hall.naturalWidth),
      dpr: V.dpr,
      hero: { x: place.heroX, y: place.heroY, scale: sc },
      face: { x: place.faceX, y: place.faceY },
      octoX: place.octoX,
      octo: { x: place.octoX, y: place.octoY, scale: sc * 50 },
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
        joyX: 0,
        joyY: 0,
        joyR: 0,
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
    ctx.font = "bold " + Math.max(14, Math.round(b.w * 0.2)) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, b.x + r, b.y + r + 1);
  }

  function fitLines(text, maxW, size) {
    ctx.font = "bold " + size + 'px "Trebuchet MS", Arial, sans-serif';
    const words = String(text).split(" ");
    const lines = [];
    let line = "";
    for (const word of words) {
      const next = line ? line + " " + word : word;
      if (line && ctx.measureText(next).width > maxW) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  function paintCard(title, sub, label) {
    ctx.fillStyle = "rgba(27, 30, 38, 0.45)";
    ctx.fillRect(0, 0, V.w, V.h);
    const cw = Math.min(V.w - 28, 560);
    const ch = Math.min(V.h * 0.55, 420);
    const x = (V.w - cw) / 2;
    const y = Math.max(24, (V.h - ch) / 2 - 20);
    ctx.fillStyle = "#fffdf8";
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, 24);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    const maxW = cw - 48;
    const titleSize = V.phone ? 24 : 32;
    const subSize = V.phone ? 18 : 24;
    const titleLines = fitLines(title, maxW, titleSize);
    const subLines = sub ? fitLines(sub, maxW, subSize) : [];
    ctx.fillStyle = "#1e2430";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    let ty = y + 36;
    ctx.font = "bold " + titleSize + 'px "Trebuchet MS", Arial, sans-serif';
    for (const line of titleLines) {
      ctx.fillText(line, V.w / 2, ty);
      ty += titleSize + 6;
    }
    ty += 12;
    ctx.font = "bold " + subSize + 'px "Trebuchet MS", Arial, sans-serif';
    for (const line of subLines) {
      ctx.fillText(line, V.w / 2, ty);
      ty += subSize + 6;
    }
    roundButton(layout().button, label, false);
  }

  function containHall() {
    const s = Math.min(V.w / W, (V.h * 0.92) / H);
    return { s, ox: (V.w - W * s) / 2, oy: Math.max(8, (V.h - H * s) / 2) };
  }

  function paintParty(drawPeople) {
    ctx.fillStyle = "#d7d2c8";
    ctx.fillRect(0, 0, V.w, V.h);
    const m = containHall();
    if (hall.complete && hall.naturalWidth) ctx.drawImage(hall, m.ox, m.oy, W * m.s, H * m.s);
    ctx.save();
    ctx.translate(m.ox, m.oy);
    ctx.scale(m.s, m.s);
    drawPeople();
    ctx.restore();
  }

  function paintBubble(text, x, y) {
    ctx.font = 'bold 22px "Trebuchet MS", Arial, sans-serif';
    const tw = ctx.measureText(text).width;
    const bw = Math.min(520, tw + 36);
    const bh = 54;
    const bx = Math.max(12, Math.min(W - bw - 12, x - bw * 0.3));
    const by = Math.max(12, y - bh - 28);
    const bubble = { x: bx, y: by, w: bw, h: bh };
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 16);
    ctx.fillStyle = "#fffdf8";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#1e2430";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + bw / 2, by + bh / 2);
    drawBubbleTail(ctx, bubble, { x0: x - 8, y0: y - 8, x1: x + 8, y1: y + 8 }, "speech", "#fffdf8", "#1e2430", 3);
  }

  function paintAirlock(step, u) {
    const shake = step === "seal" && u > 0.62 && u < 0.88 ? Math.sin(u * 80) * 3 : 0;
    ctx.save();
    ctx.translate(shake, 0);
    ctx.fillStyle = "#1b2140";
    ctx.fillRect(-8, 0, V.w + 16, V.h);
    ctx.fillStyle = "#f7f8fb";
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 83) % V.w, (i * 47) % (V.h * 0.9), i % 5 === 0 ? 2 : 1.2, i % 5 === 0 ? 2 : 1.2);
    const hullL = V.w * 0.04;
    const hullR = V.w * 0.7;
    const hullT = V.h * 0.18;
    const hullB = V.h * 0.74;
    ctx.beginPath();
    ctx.roundRect(hullL, hullT, hullR - hullL, hullB - hullT, 18);
    ctx.fillStyle = "#eaf2ff";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hullL + 28, hullT);
    ctx.lineTo(hullL + 28, hullT - V.h * 0.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hullL + 28, hullT - V.h * 0.05);
    ctx.lineTo(hullL + 52, hullT - V.h * 0.035);
    ctx.lineTo(hullL + 28, hullT - V.h * 0.02);
    ctx.closePath();
    ctx.fillStyle = "#e5533d";
    ctx.fill();
    ctx.stroke();
    const roomL = V.w * 0.22;
    const roomR = V.w * 0.58;
    const roomT = V.h * 0.3;
    const roomB = hullB - 16;
    ctx.beginPath();
    ctx.roundRect(roomL, roomT, roomR - roomL, roomB - roomT, 8);
    ctx.fillStyle = "#141820";
    ctx.fill();
    ctx.stroke();
    const doorH = roomB - roomT;
    const shut = step === "chamber" ? 0 : step === "seal" ? Math.min(1, u / 0.45) : 1;
    const doorY = roomT - doorH * (1 - shut);
    ctx.beginPath();
    ctx.roundRect(roomL - 4, doorY, Math.max(28, V.w * 0.11), doorH, 4);
    ctx.fillStyle = "#e23b32";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
    const hatchW = Math.max(26, V.w * 0.09);
    const hingeX = roomR;
    const hingeY = roomT;
    const swing = step === "hatch" ? Math.min(1, u / 0.55) : step === "float" ? 1 : 0;
    ctx.save();
    ctx.translate(hingeX, hingeY);
    ctx.rotate(-swing * 1.35);
    ctx.beginPath();
    ctx.roundRect(-hatchW, 0, hatchW, doorH, 4);
    ctx.fillStyle = "#9aa3b2";
    ctx.fill();
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-hatchW * 0.7, doorH * 0.45, hatchW * 0.28, doorH * 0.08, 3);
    ctx.fillStyle = "#d5dbe3";
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (step === "vent" || step === "hatch" || step === "float") {
      const fade = step === "vent" ? (u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25) : step === "hatch" ? Math.max(0, 0.4 * (1 - u)) : 0;
      ctx.save();
      ctx.strokeStyle = "rgba(247,248,251," + Math.max(0, fade).toFixed(3) + ")";
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.lineCap = "butt";
      for (let i = 0; i < 10; i++) {
        const up = i < 5;
        const x = hullL + 18 + (i % 5) * ((hullR - hullL - 36) / 4);
        const y0 = up ? hullT : hullB;
        const len = (36 + (i % 3) * 16) * Math.min(1, u * 2.2);
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y0 + (up ? -len : len));
        ctx.stroke();
      }
      ctx.restore();
    }
    let sx = (roomL + roomR) / 2;
    let sy = roomB - 4;
    let pose = "stand";
    if (step === "float") {
      sx = roomR + (V.w * 0.9 - roomR) * Math.min(1, u * 1.15);
      sy = roomB - 8 - Math.sin(Math.min(1, u) * Math.PI) * V.h * 0.12;
      pose = u > 0.55 ? "rail" : "jump";
    }
    const sc = V.phone ? 0.72 : 0.85;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(sc, sc);
    drawMiniSquatch(ctx, pose, 0);
    ctx.restore();
    if (step === "float" && u > 0.45) {
      ctx.beginPath();
      ctx.moveTo(V.w * 0.78, roomB);
      ctx.lineTo(V.w * 0.96, roomB + 10);
      ctx.strokeStyle = "#c5ced6";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.strokeStyle = "#1e2430";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintPlay() {
    const rods = [];
    for (const rod of RODS) rods.push({ kind: rod.kind, ahead: rod.s - progress });
    rods.push({ kind: "door", ahead: LENGTH - progress });
    drawSpiralFrame(ctx, {
      w: V.w,
      h: V.h,
      band: V.ground,
      spin: progress,
      sep: chaseSep(),
      lift: liftNow(),
      pose: heroPose(),
      stride: runPhase,
      octoSc: V.phone ? 1.75 : 2.05,
      heroSc: V.phone ? 1.02 : 1.2,
      reach: Math.max(0.35, Math.min(1, (155 - gap) / 110)),
      rods,
    });
    ctx.fillStyle = "#f7f8fb";
    ctx.font = 'bold ' + (V.phone ? 28 : 34) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(clock(playTime), V.w / 2, V.phone ? 36 : 40);
    ctx.fillStyle = "#f1f3f6";
    ctx.fillRect(0, V.ground, V.w, V.h - V.ground);
    const m = layout();
    roundButton(m.duck, WORDS.duck, duckDown());
    roundButton(m.jump, WORDS.jump, false);
  }

  function paintOpen() {
    const b = beatAt(OPEN, openT);
    if (b.id === "hug" || b.id === "line") {
      paintParty(() => {
        const og = { id: "octopus-guest", x: 360, y: 500, arms: { k: 1, hug: true, toward: -1, tired: 0, bored: false } };
        drawOctopusArmsOut(ctx, guestArt, og, 168, openT);
        const arms = [{ a: -0.2 }, { a: 0.35 }];
        drawSquatchArt(ctx, 500, 500, 3.1, { line: 3.2, arms, shadow: true });
        drawOutfit(ctx, 500, 500, 3.1, { head: "tophat", face: "shades", body: "shirt", legs: "boots" }, 1, { arms });
        drawHug(ctx, og, { x: 500, y: 500 }, 3.1, 168, openT, Math.min(1, openT / 1.2));
        if (b.id === "line") paintBubble(WORDS.juke, 500, 340);
      });
      return;
    }
    paintAirlock(b.id, b.u);
  }

  function paintGoodbye() {
    paintParty(() => {
      guestArt.drawId(ctx, "octopus-guest", 640, 520, 176, openT);
      const arms = [{ a: -0.3 }, { a: 0.3 }];
      drawSquatchArt(ctx, 470, 510, 3.1, { line: 3.2, arms, shadow: true });
      drawOutfit(ctx, 470, 510, 3.1, { head: "tophat", face: "shades", body: "shirt", legs: "boots" }, 1, { arms });
      paintBubble(WORDS.bye, 560, 360);
    });
    roundButton(layout().button, WORDS.next, false);
  }

  function paint() {
    syncView();
    ctx.clearRect(0, 0, V.w, V.h);
    if (phase === "title") {
      paintParty(() => {});
      paintCard(WORDS.title, WORDS.sub, WORDS.start);
    } else if (phase === "open") paintOpen();
    else if (phase === "play") paintPlay();
    else if (phase === "goodbye") paintGoodbye();
    else if (phase === "win") {
      paintParty(() => {});
      paintCard(WORDS.win, clock(finishTime), WORDS.next);
    } else if (phase === "lose") {
      paintPlay();
      paintCard(WORDS.lose, "", WORDS.next);
    }
  }

  function frame(now) {
    if (!running) return;
    syncView();
    const real = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    bank += real * speedMul;
    let n = 0;
    const step = 1 / 60;
    while (bank >= step && n++ < 90 && running) {
      bank -= step;
      if (phase === "play") sampleDrive();
      tick(step);
    }
    paint();
    if (onTick) onTick(snapshot());
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (!running) return;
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
  paint();
  raf = requestAnimationFrame(frame);
  return { stop };
}
