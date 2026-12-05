/**
 * Spacesuit Parkour. A side game on its own page. Not wired into the story.
 *
 *   const game = startSpacesuitParkour(canvas, { onEnd, outfit, speed, skipOpen, drive });
 *   game.stop();
 *
 * onEnd({ won, passed, points, seconds }) runs when NEXT is pressed on the win
 * card, and when NEXT is pressed on the lose card. `passed` matches `won`.
 * A clean win is 100 points. Each bump costs 15, and a tipped hat costs 25.
 * A loss is 0. A win then stops. A loss shows the start card again so he can
 * retry. The story, later, would call stop() itself if it does not want the retry.
 *
 * How it would hook in (not done):
 * The party hug already plays in party-octopus.js. When that hug lets go
 * (the "letgo" return, after OCT.squeeze), the story would hide the hall
 * and call startSpacesuitParkour on the game canvas. Pass the outfit he is
 * wearing. On { won: true }, return to the party at the snack bar. The
 * goodbye has already played, so the story should not say it again. On
 * { won: false }, this game has put the start card back up; leave it, or
 * call stop() to abandon the run. Do not remove the top-down chase until
 * Brian says this replaces it.
 *
 * Words on screen are only: the card words, JUMP, SLIDE, "I gotta juke this foo",
 * and "That was such a fun game. I'm thirsty!".
 *
 * The new rooms and both suits are drawn by spacesuit-parkour-art.js.
 * Swap that file for a real art pass. This file does not care how they look.
 */
import { drawSquatchArt, armEnds } from "./squatch-art.js";
import { drawOutfit, drawPiece, BODY_SPOTS } from "./party-art.js";
import { walkArms } from "./party-shirt-art.js";
import { createGuestArt, TEAL_PX } from "./guests.js";
import { drawOctopusArmsOut, drawHug } from "./party-octopus-art.js";
import { drawBubbleTail } from "./bubble-tail.js";
import { HALL_PICTURE } from "./party-hall.js";
import {
  drawParkourPlace,
  drawParkourSuit,
  drawParkourOctoSuit,
  drawParkourCabinet,
  drawParkourPiece,
  drawParkourTentacle,
  CABINET,
} from "./spacesuit-parkour-art.js";

const WORDS = Object.freeze({
  title: "OCTOPUS CHASE",
  sub: "Run for the door. JUMP over stuff.",
  start: "START",
  win: "Made it out!",
  lose: "The octopus got your hat!",
  next: "NEXT",
  jump: "JUMP",
  slide: "SLIDE",
  juke: "I gotta juke this foo",
  bye: "That was such a fun game. I'm thirsty!",
});

const W = 960;
const H = 640;
const GROUND = 400;

// Feel numbers. PROPOSED: a short hop, a slide that is one press, a gate
// you wait at, and a clean run of about 50 seconds. Not a tuning pin.
// A hop covers enough ground that a chunky box still has a wide press window.
const RUN = 186;
const JUMP_TIME = 0.78;
const JUMP_H = 148;
const SLIDE_TIME = 0.72;
const GATE_WAIT = 2.4;
const START_X = 200;
const DOOR_X = 9050;
const OCTO_SPEED = 170;
const START_GAP = 223;
const GRAB_GAP = 120;
const QUIET = 8;
const WIND = 0.9;
const STRIKE = 0.24;
const CLIMB = 0.85;

// lo / hi: press while the front of the thing is this many pixels ahead.
// The white pulse uses the same range. A press at hi still clears; a press
// well before hi (a mash) does not.
const COURSE = Object.freeze([
  Object.freeze({ id: "box1", kind: "crate", x: 1100, w: 52, h: 56, clear: 44, lo: 20, hi: 78 }),
  Object.freeze({ id: "bar1", kind: "bar", x: 2400, w: 36, h: 64, lo: 18, hi: 90 }),
  Object.freeze({ id: "gap1", kind: "gap", x: 3900, w: 44, lo: 14, hi: 64 }),
  Object.freeze({ id: "gate1", kind: "gate", x: 5300, w: 28 }),
  Object.freeze({ id: "box2", kind: "crate", x: 6800, w: 56, h: 60, clear: 48, lo: 22, hi: 74 }),
  Object.freeze({ id: "bar2", kind: "bar", x: 8000, w: 36, h: 64, lo: 18, hi: 84 }),
  Object.freeze({ id: "door", kind: "door", x: DOOR_X, w: 64, h: 150 }),
]);

const OPEN = Object.freeze([
  ["hug", 2],
  ["line", 3],
  ["run", 1.8],
  ["cabinet", 1.5],
  ["tunnel", 2.4],
  ["airlock", 2.1],
  ["suit", 2],
  ["outside", 1.7],
  ["octopus", 2.8],
]);
const BACK = Object.freeze([
  ["outside-in", 1.6],
  ["cabinet-out", 1.6],
  ["cabinet-shut", 1.2],
]);

const PARTY = Object.freeze({ head: "", face: "shades", body: "shirt", legs: "boots" });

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
  const speed = opts.speed > 0 ? opts.speed : 1;
  const skipOpen = !!opts.skipOpen;
  const outfit = {
    head: "",
    face: (opts.outfit && opts.outfit.face) || "shades",
    body: (opts.outfit && opts.outfit.body) || "shirt",
    legs: (opts.outfit && opts.outfit.legs) || "boots",
    hat: (opts.outfit && opts.outfit.head) || "tophat",
  };

  const ctx = canvas.getContext("2d");
  canvas.style.touchAction = "none";
  // Screen size. The run is drawn in world pixels, then scaled so the picture
  // fills the phone the way the dance does: big, edge to edge, controls in the thumb band.
  let V = { w: W, h: H, dpr: 1, zoom: 1, vis: W, ground: GROUND, phone: false };

  function syncView() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(320, r.width || W);
    const h = Math.max(480, r.height || H);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.max(1, Math.round(w * dpr));
    const bh = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const phone = h > w * 1.05;
    // Same pixels across, then scaled evenly, so a tall phone does not squash the run.
    const vis = phone ? 400 : W;
    const zoom = w / vis;
    const stick = phone ? 120 : 128;
    const lip = Math.min(36, 30 * zoom);
    const controls = stick + 32;
    V = { w, h, dpr, zoom, vis, ground: h - controls - lip, phone, lip, stick };
    return V;
  }

  const hall = new Image();
  hall.src = HALL_PICTURE;
  const guestArt = createGuestArt();
  const probe = document.createElement("canvas");
  const pctx = probe.getContext("2d");

  let phase = "title";
  let running = true;
  let raf = 0;
  let last = 0;
  let bank = 0;
  let cardTime = 0;
  let openT = 0;
  let backT = 0;
  let playTime = 0;
  let finishTime = 0;
  let cam = START_X - 360;
  let gateWait = 0;
  let gateOpen = false;
  let gateLift = 0;
  let climbT = 0;
  let grab = null;
  let grabCool = 0;
  let grabs = 0;
  let hatTaken = false;
  let caughtT = 0;
  let landT = 0;
  let jumpBuf = 0;
  let slideBuf = 0;
  let wasJ = false;
  let wasS = false;
  let jumpQueued = false;
  let slideQueued = false;
  let driveX = 0;
  let usingDrive = false;
  const hits = [];
  const keys = {};
  let joy = null;

  const player = { x: START_X, y: 0, jumpT: 0, slideT: 0, restT: 0, walk: 0, hatTip: 0 };
  const octo = { x: START_X - START_GAP };

  function resetRun() {
    player.x = START_X;
    player.y = 0;
    player.jumpT = 0;
    player.slideT = 0;
    player.restT = 0;
    player.walk = 0;
    player.hatTip = 0;
    player.bad = false;
    octo.x = START_X - START_GAP;
    cam = START_X - 360;
    playTime = 0;
    gateWait = 0;
    gateOpen = false;
    gateLift = 0;
    climbT = 0;
    grab = null;
    grabCool = 0;
    grabs = 0;
    hatTaken = false;
    caughtT = 0;
    landT = 0;
    jumpBuf = 0;
    slideBuf = 0;
    hits.length = 0;
  }

  function layout() {
    const v = V;
    // The main game's sizes: stick 120 on a phone and 128 on a computer,
    // round buttons 96 and 104. JUMP on the right, SLIDE just to its left.
    let btn = v.phone ? 96 : 104;
    let joyD = v.stick || (v.phone ? 120 : 128);
    const gap = 14;
    const margin = 16;
    const need = margin * 2 + joyD + gap + btn + gap + btn;
    if (need > v.w) {
      const scale = (v.w - margin * 2 - gap * 2) / (joyD + btn + btn);
      btn = Math.max(44, Math.floor(btn * scale));
      joyD = Math.max(72, Math.floor(joyD * scale));
    }
    const joyR = joyD / 2;
    const joyY = v.h - margin - joyR;
    const jump = { x: v.w - margin - btn, y: joyY - btn / 2, w: btn, h: btn };
    const slide = { x: jump.x - gap - btn, y: jump.y, w: btn, h: btn };
    const card = Math.max(96, Math.min(v.phone ? 112 : 120, v.w * 0.34));
    const panelH = Math.min(v.h * 0.62, 440);
    const panelTop = Math.max(24, (v.h - panelH) / 2 - 10);
    return {
      btn,
      joyR,
      joy: { x: margin + joyR, y: joyY },
      jump,
      slide,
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

  function score(won) {
    const bumps = hits.length;
    const points = won ? Math.max(10, 100 - bumps * 15 - (grabs > 0 ? 25 : 0)) : 0;
    return { won: !!won, passed: !!won, points, seconds: Math.round(finishTime * 10) / 10 };
  }

  function hitRect(p, b) {
    return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  }

  function showButton() {
    return phase === "title" || phase === "win" || phase === "lose" || phase === "goodbye";
  }

  function cooled() {
    // The long rest is a whiff. The tiny one after a good hop does not block the next press.
    return player.restT > 0.2 || climbT > 0 || phase !== "play";
  }

  function tryJump(fromBuffer) {
    if (cooled()) return;
    if (player.jumpT <= 0 && player.slideT <= 0 && player.y < 1) {
      player.jumpT = JUMP_TIME;
      player.y = 0;
      jumpBuf = 0;
      const act = actNow();
      // A hop while something is coming, but before the white pulse, is a whiff.
      player.bad = !!(soonNow() && !(act && act.kind !== "bar"));
    } else if (!fromBuffer && player.jumpT <= 0 && jumpBuf <= 0) jumpBuf = 0.16;
  }

  function trySlide(fromBuffer) {
    if (cooled()) return;
    if (player.slideT <= 0 && player.jumpT <= 0 && player.y < 1) {
      player.slideT = SLIDE_TIME;
      slideBuf = 0;
      const act = actNow();
      player.bad = !!(soonNow() && !(act && act.kind === "bar"));
    } else if (!fromBuffer && player.slideT <= 0 && slideBuf <= 0) slideBuf = 0.16;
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

  const recent = [];
  function fresh(p) {
    const now = performance.now();
    for (let i = recent.length - 1; i >= 0; i--) if (now - recent[i].t > 60) recent.splice(i, 1);
    for (const r of recent) if (Math.hypot(r.x - p.x, r.y - p.y) < 22) return false;
    recent.push({ t: now, x: p.x, y: p.y });
    return true;
  }

  function downAt(id, p) {
    syncView();
    if (!fresh(p)) return;
    if (showButton()) {
      if (hitRect(p, layout().button)) pressCard();
      return;
    }
    if (phase !== "play") return;
    const m = layout();
    if (hitRect(p, m.jump)) {
      jumpQueued = true;
      return;
    }
    if (hitRect(p, m.slide)) {
      slideQueued = true;
      return;
    }
    if (!joy && Math.hypot(p.x - m.joy.x, p.y - m.joy.y) <= m.joyR + 6) joy = { id, x: p.x, y: p.y };
  }

  function moveAt(id, p) {
    const m = layout();
    if (phase === "play" && hitRect(p, m.jump)) {
      jumpQueued = true;
      return;
    }
    if (phase === "play" && hitRect(p, m.slide)) {
      slideQueued = true;
      return;
    }
    if (!joy || id !== joy.id) return;
    joy.x = p.x;
    joy.y = p.y;
  }

  function upAt(id) {
    if (joy && joy.id === id) joy = null;
  }

  function onPointerDown(e) {
    if (e.cancelable) e.preventDefault();
    downAt(e.pointerId, toLogical(e));
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      /* a test tap has nothing to capture */
    }
  }
  function onPointerMove(e) {
    if (joy && e.pointerId === joy.id) moveAt(e.pointerId, toLogical(e));
  }
  function onPointerUp(e) {
    upAt(e.pointerId);
  }
  function onTouchStart(e) {
    if (e.cancelable) e.preventDefault();
    for (const t of e.changedTouches) downAt("t" + t.identifier, toLogical(t));
  }
  function onTouchMove(e) {
    if (e.cancelable) e.preventDefault();
    for (const t of e.changedTouches) moveAt("t" + t.identifier, toLogical(t));
  }
  function onTouchEnd(e) {
    for (const t of e.changedTouches) upAt("t" + t.identifier);
  }

  const MOVE_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "Space", "Enter"];
  function onKeyDown(e) {
    if (MOVE_KEYS.indexOf(e.code) >= 0) e.preventDefault();
    keys[e.code] = true;
    if (e.repeat) return;
    if (phase === "play" && (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW")) jumpQueued = true;
    if (phase === "play" && (e.code === "ArrowDown" || e.code === "KeyS")) slideQueued = true;
    if (phase === "title" && (e.code === "Space" || e.code === "Enter")) pressCard();
  }
  function onKeyUp(e) {
    keys[e.code] = false;
    if ((e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "KeyA" || e.code === "KeyD") && joy == null) {
      /* stick released */
    }
  }
  function onBlur() {
    for (const k in keys) keys[k] = false;
    joy = null;
  }
  function onMenu(e) {
    e.preventDefault();
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("touchstart", onTouchStart, { passive: false });
  canvas.addEventListener("touchmove", onTouchMove, { passive: false });
  canvas.addEventListener("touchend", onTouchEnd);
  canvas.addEventListener("touchcancel", onTouchEnd);
  canvas.addEventListener("contextmenu", onMenu);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  function readX() {
    if (usingDrive) return Math.max(-1, Math.min(1, driveX || 0));
    let x = 0;
    if (keys.ArrowLeft || keys.KeyA) x -= 1;
    if (keys.ArrowRight || keys.KeyD) x += 1;
    if (joy) {
      const m = layout();
      let dx = (joy.x - m.joy.x) / (m.joyR * 0.72);
      if (Math.abs(dx) < 0.18) dx = 0;
      x = dx;
    }
    return Math.max(-1, Math.min(1, x));
  }

  function knock(o) {
    // Bounce him back into the white-pulse zone, so a missed jump can be tried again.
    const back = o.lo && o.hi ? Math.min(o.hi - 8, Math.max(o.lo + 10, 36)) : 40;
    player.x = o.x - back;
    player.jumpT = 0;
    player.y = 0;
    if (hits[hits.length - 1] !== o.id) hits.push(o.id);
  }

  function tickPlay(dt) {
    playTime += dt;
    grabCool = Math.max(0, grabCool - dt);
    player.restT = Math.max(0, player.restT - dt);
    player.hatTip = Math.max(0, player.hatTip - dt * 0.8);
    landT = Math.max(0, landT - dt);
    if (jumpBuf > 0) jumpBuf -= dt;
    if (slideBuf > 0) slideBuf -= dt;
    if (jumpBuf > 0) tryJump(true);
    if (slideBuf > 0) trySlide(true);

    if (climbT > 0) {
      climbT -= dt;
      player.y = 0;
      moveOcto(dt);
      const want = player.x - V.vis * 0.38;
      cam += (want - cam) * (1 - Math.exp(-10 * dt));
      return;
    }

    if (player.jumpT > 0) {
      player.jumpT -= dt;
      const u = 1 - Math.max(0, player.jumpT) / JUMP_TIME;
      player.y = Math.sin(Math.min(1, u) * Math.PI) * JUMP_H;
      if (player.jumpT <= 0) {
        player.y = 0;
        player.restT = player.bad ? 0.7 : 0.1;
        player.bad = false;
        if (player.restT > 0.2) {
          jumpBuf = 0;
          slideBuf = 0;
        }
        landT = 0.08;
      }
    } else player.y = 0;

    if (player.slideT > 0) {
      player.slideT -= dt;
      if (player.slideT <= 0 && player.bad) {
        player.restT = 0.7;
        player.bad = false;
        jumpBuf = 0;
        slideBuf = 0;
      }
    }

    let ix = readX();
    let spd = RUN * (ix < 0 ? ix * 0.7 : ix);
    if (player.slideT > 0 && ix >= 0) spd = RUN;
    player.x += spd * dt;
    if (spd > 8) player.walk += dt * 11;

    for (const o of COURSE) {
      if (o.kind === "door") continue;
      const over = o.kind === "gap" ? player.x > o.x && player.x < o.x + o.w : o.kind === "gate" ? player.x > o.x - 140 && player.x < o.x + o.w + 8 : player.x > o.x - 8 && player.x < o.x + o.w;
      if (!over) continue;
      if (o.kind === "crate" && player.y < (o.clear || 44)) knock(o);
      else if (o.kind === "bar" && player.slideT <= 0) knock(o);
      else if (o.kind === "gap" && player.y < 8 && player.jumpT <= 0) {
        climbT = CLIMB;
        player.x = o.x - 36;
        player.y = 0;
        player.jumpT = 0;
        if (hits[hits.length - 1] !== o.id) hits.push(o.id);
      } else if (o.kind === "gate" && !gateOpen) {
        // Stop short of the panel so it stays in front of him, not hidden behind his body.
        player.x = Math.min(player.x, o.x - 110);
        gateWait += dt;
        if (gateWait >= GATE_WAIT) gateOpen = true;
      }
    }
    const gate = COURSE[3];
    if (player.x < gate.x - 90) gateWait = Math.max(0, gateWait - dt * 0.25);
    gateLift += ((gateOpen ? 1 : 0) - gateLift) * Math.min(1, dt * 8);

    moveOcto(dt);
    tickGrab(dt);
    const want = player.x - V.vis * 0.38;
    cam += (want - cam) * (1 - Math.exp(-10 * dt));
    if (player.x >= DOOR_X) {
      finishTime = playTime;
      phase = "back";
      backT = 0;
      cardTime = 0;
    }
  }

  function moveOcto(dt) {
    octo.x = Math.min(player.x - 46, octo.x + OCTO_SPEED * dt);
  }

  function tickGrab(dt) {
    const gap = player.x - octo.x;
    if (grab) {
      grab.t += dt;
      if (grab.phase === "wind" && grab.t >= WIND) {
        grab.phase = "strike";
        grab.t = 0;
      } else if (grab.phase === "strike" && grab.t >= STRIKE) {
        const missed = player.y > 22;
        grab = null;
        if (missed) grabCool = 0.8;
        else if (grabs === 0) {
          grabs = 1;
          player.hatTip = 1;
          octo.x = player.x - 200;
          grabCool = 5;
        } else {
          hatTaken = true;
          finishTime = playTime;
          phase = "caught";
          caughtT = 0;
        }
      }
      return;
    }
    if (playTime < QUIET || grabCool > 0 || gap > GRAB_GAP) return;
    grab = { t: 0, phase: "wind" };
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
    else if (phase === "caught") {
      caughtT += dt;
      if (caughtT > 1.05) {
        phase = "lose";
        cardTime = 0;
      }
    } else if (phase === "back") {
      backT += dt;
      let sum = 0;
      for (const b of BACK) sum += b[1];
      if (backT >= sum) {
        phase = "goodbye";
        cardTime = 0;
      }
    }
  }

  function sampleDrive() {
    usingDrive = !!drive;
    if (!drive || phase !== "play") return;
    const d = drive(snapshot()) || {};
    driveX = d.x || 0;
    if (d.jump && !wasJ) jumpQueued = true;
    if (d.slide && !wasS) slideQueued = true;
    wasJ = !!d.jump;
    wasS = !!d.slide;
  }

  function actNow() {
    if (phase !== "play") return null;
    let best = null;
    for (const o of COURSE) {
      if (o.kind === "door" || o.kind === "gate") continue;
      if (o.kind === "gate") continue;
      const d = o.x - player.x;
      if (d <= o.hi && d >= o.lo) {
        if (!best || d < best.d) best = { id: o.id, kind: o.kind, d, lo: o.lo, hi: o.hi };
      }
    }
    return best;
  }

  function soonNow() {
    if (phase !== "play") return null;
    for (const o of COURSE) {
      if (!o.hi) continue;
      const d = o.x - player.x;
      if (d < 170 && d > o.hi) return { id: o.id, kind: o.kind, d };
    }
    return null;
  }

  function artReady() {
    return !!(hall.complete && hall.naturalWidth && guestArt.drawId(pctx, "octopus-guest", 30, 50, 40, 0));
  }

  function snapshot() {
    const beat = phase === "open" ? beatAt(OPEN, openT) : phase === "back" ? beatAt(BACK, backT) : { id: "", u: 0 };
    const m = layout();
    const line = phase === "open" && beat.id === "line" ? WORDS.juke : phase === "goodbye" ? WORDS.bye : "";
    const card = phase === "title" ? WORDS.title : phase === "win" ? WORDS.win : phase === "lose" ? WORDS.lose : "";
    const sub = phase === "title" ? WORDS.sub : phase === "win" ? clock(finishTime) : "";
    let door = null;
    const ds = (DOOR_X - cam) * V.zoom;
    if (ds > -40 && ds < V.w) door = { x: Math.round(ds + 20 * V.zoom), y: Math.round(V.ground - 70 * V.zoom) };
    return {
      phase,
      beat: beat.id,
      beatU: beat.u,
      line,
      card,
      sub,
      playTime,
      seconds: phase === "play" ? playTime : finishTime,
      x: player.x,
      y: player.y,
      jumping: player.jumpT > 0,
      sliding: player.slideT > 0,
      gap: player.x - octo.x,
      gateOpen,
      waiting: phase === "play" && !gateOpen && player.x > COURSE[3].x - 140 && player.x < COURSE[3].x - 40,
      act: actNow(),
      soon: soonNow(),
      hits: hits.slice(),
      grab: grab ? grab.phase : "",
      grabs,
      hatTaken,
      artReady: artReady(),
      suited: phase === "play" || phase === "caught" || phase === "back",
      nearDoor: phase === "play" && DOOR_X - player.x < 220,
      door,
      dpr: V.dpr,
      hero: phase === "play" || phase === "caught" ? { x: (player.x - cam) * V.zoom, y: V.ground - player.y * V.zoom, scale: 4.2 * V.zoom } : null,
      targets: {
        cardX: m.button.x + m.button.w / 2,
        cardY: m.button.y + m.button.h / 2,
        cardW: m.button.w,
        cardH: m.button.h,
        jumpX: m.jump.x + m.jump.w / 2,
        jumpY: m.jump.y + m.jump.h / 2,
        jumpW: m.jump.w,
        slideX: m.slide.x + m.slide.w / 2,
        slideY: m.slide.y + m.slide.h / 2,
        slideW: m.slide.w,
        joyX: m.joy.x,
        joyY: m.joy.y,
        joyR: m.joyR,
      },
    };
  }

  function paintHall(focusX) {
    ctx.fillStyle = "#eae5da";
    ctx.fillRect(0, 0, V.w, V.h);
    if (!(hall.complete && hall.naturalWidth)) return;
    const m = coverAt(focusX == null ? 480 : focusX);
    ctx.drawImage(hall, m.ox, m.oy, W * m.s, H * m.s);
  }

  function paintSquatch(x, y, scale, o) {
    const suited = !!(o && o.suited);
    const sliding = !!(o && o.slide);
    const arms = walkArms((o && o.walk) || 0);
    ctx.save();
    ctx.translate(x, y);
    if (sliding) ctx.rotate(0.95);
    if (landT > 0 && !sliding) ctx.scale(1.04, 0.94);
    ctx.translate(-x, -y);
    drawSquatchArt(ctx, x, y, scale, { line: Math.max(2.4, scale * 0.7), arms, shadow: false });
    drawOutfit(ctx, x, y, scale, suited ? PARTY : { ...PARTY, face: outfit.face, body: outfit.body, legs: outfit.legs }, 1, { arms });
    if (suited) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      drawParkourSuit(ctx, armEnds(arms));
      ctx.restore();
    }
    if (!hatTaken) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const s = BODY_SPOTS.head;
      const hh = s.w * 0.95;
      drawPiece(ctx, outfit.hat || "tophat", s.x, s.sit ? s.y - hh / 2 + 3 : s.y, s.w, (player.hatTip || 0) * 0.5, false);
      ctx.restore();
    }
    ctx.restore();
  }

  function paintOcto(x, feet, adult, o) {
    const t = playTime + openT;
    const g = { id: "octopus-guest", x, y: feet, arms: { k: 1, hug: !!(o && o.hug), toward: -1, tired: 0, bored: false } };
    if (o && o.hug) {
      drawOctopusArmsOut(ctx, guestArt, g, adult, t);
    } else {
      guestArt.drawId(ctx, "octopus-guest", x, feet, adult, t);
    }
    if (o && o.suit) {
      const h = (583 / TEAL_PX) * adult;
      drawParkourOctoSuit(ctx, x, feet, h);
    }
    if (hatTaken && o && o.holdHat) {
      drawPiece(ctx, "tophat", x + 10, feet - adult * 0.75, 36, -0.4, false);
    }
  }

  function sayScreen(text) {
    ctx.font = 'bold 20px "Trebuchet MS", Arial, sans-serif';
    const parts = text.split(". ");
    const lines = parts.length > 1 ? [parts[0] + ".", parts.slice(1).join(". ")] : [text];
    const tw = Math.max(...lines.map((line) => ctx.measureText(line).width));
    const w = Math.min(V.w - 20, tw + 32);
    const h = 16 + lines.length * 28;
    const x = (V.w - w) / 2;
    const y = Math.max(16, V.h * 0.06);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 16);
    ctx.fillStyle = "#fffdf8";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#22242c";
    ctx.stroke();
    ctx.fillStyle = "#22242c";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    lines.forEach((line, i) => ctx.fillText(line, V.w / 2, y + 22 + i * 28));
  }

  function say(text, mouth) {
    ctx.font = 'bold 22px "Trebuchet MS", Arial, sans-serif';
    const tw = ctx.measureText(text).width;
    const w = Math.min(620, tw + 36);
    const h = 58;
    const x = Math.max(12, Math.min(W - w - 12, mouth.x - w * 0.35));
    const y = Math.max(12, mouth.y - h - 36);
    const bubble = { x, y, w, h };
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 16);
    ctx.fillStyle = "#fffdf8";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#22242c";
    ctx.stroke();
    ctx.fillStyle = "#22242c";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + w / 2, y + h / 2 + 1);
    drawBubbleTail(ctx, bubble, { x0: mouth.x - 8, y0: mouth.y - 8, x1: mouth.x + 8, y1: mouth.y + 8 }, "speech", "#fffdf8", "#22242c", 3);
  }

  function paintControls() {
    const m = layout();
    ctx.save();
    ctx.beginPath();
    ctx.arc(m.joy.x, m.joy.y, m.joyR, 0, Math.PI * 2);
    ctx.fillStyle = "#f1f3f6";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    const max = m.joyR * 0.55;
    let kx = m.joy.x;
    let ky = m.joy.y;
    if (joy) {
      const dx = joy.x - m.joy.x;
      const dy = joy.y - m.joy.y;
      const len = Math.hypot(dx, dy) || 1;
      const reach = Math.min(max, len);
      kx += (dx / len) * reach;
      ky += (dy / len) * reach;
    }
    ctx.beginPath();
    ctx.arc(kx, ky, m.joyR * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = "#8fdcff";
    ctx.fill();
    ctx.stroke();
    roundButton(m.slide, WORDS.slide);
    roundButton(m.jump, WORDS.jump);
    ctx.restore();
  }

  function roundButton(b, label) {
    const r = b.w / 2;
    ctx.beginPath();
    ctx.arc(b.x + r, b.y + r, r - 1.5, 0, Math.PI * 2);
    ctx.fillStyle = "#2bc48a";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e2430";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = 'bold ' + Math.max(14, Math.round(b.w * (label.length > 5 ? 0.16 : 0.2))) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, b.x + r, b.y + r + 1);
  }

  function paintBars() {
    const gap = Math.max(0, player.x - octo.x);
    const close = 1 - Math.max(0, Math.min(1, (gap - 46) / 520));
    const far = Math.max(0, Math.min(1, (player.x - START_X) / (DOOR_X - START_X)));
    const pinkW = Math.min(96, V.w * 0.24);
    const tealW = Math.min(176, V.w * 0.44);
    bar(12, 14, pinkW, close, "#e56b8a");
    bar(V.w - 12 - tealW, 14, tealW, far, "#2bb8a0");
  }

  function bar(x, y, w, k, color) {
    ctx.fillStyle = "rgba(244,241,234,0.9)";
    ctx.fillRect(x, y, w, 12);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * k, 12);
    ctx.strokeStyle = "#22242c";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, 12);
  }

  function fitLines(text, maxW, size) {
    ctx.font = 'bold ' + size + 'px "Trebuchet MS", Arial, sans-serif';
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
    const ch = Math.min(V.h * 0.62, 440);
    const x = (V.w - cw) / 2;
    const y = Math.max(24, (V.h - ch) / 2 - 10);
    ctx.fillStyle = "#fffdf8";
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, 24);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#22242c";
    ctx.stroke();
    const maxW = cw - 48;
    const titleSize = V.phone ? 24 : 32;
    const subSize = V.phone ? 18 : 24;
    const titleLines = fitLines(title, maxW, titleSize);
    const subLines = sub ? fitLines(sub, maxW, subSize) : [];
    ctx.fillStyle = "#22242c";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    let ty = y + 36;
    ctx.font = 'bold ' + titleSize + 'px "Trebuchet MS", Arial, sans-serif';
    for (const line of titleLines) {
      ctx.fillText(line, V.w / 2, ty);
      ty += titleSize + 6;
    }
    ty += 10;
    ctx.font = 'bold ' + subSize + 'px "Trebuchet MS", Arial, sans-serif';
    for (const line of subLines) {
      ctx.fillText(line, V.w / 2, ty);
      ty += subSize + 6;
    }
    const b = layout().button;
    roundButton(b, label);
  }

  // Puts a 960x640 picture on the whole screen, kept on `focusX` so the person stays in view.
  function coverAt(focusX) {
    const s = Math.max(V.w / W, V.h / H);
    const minOx = V.w - W * s;
    const ox = Math.max(minOx, Math.min(0, V.w / 2 - focusX * s));
    const oy = (V.h - H * s) / 2;
    return { s, ox, oy };
  }
  function withCover(focusX, draw) {
    const m = coverAt(focusX);
    ctx.save();
    ctx.translate(m.ox, m.oy);
    ctx.scale(m.s, m.s);
    draw();
    ctx.restore();
  }

  function paintCourse() {
    ctx.fillStyle = "#1b2430";
    ctx.fillRect(0, 0, V.w, V.h);
    const bandTop = V.ground + (V.lip || 0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, V.w, bandTop);
    ctx.clip();
    ctx.save();
    ctx.translate(0, V.ground - GROUND * V.zoom);
    ctx.scale(V.zoom, V.zoom);
    drawParkourPlace(ctx, "catwalk", { t: playTime, cam });
    const act = actNow();
    for (const o of COURSE) {
      const sx = o.x - cam;
      if (sx < -120 || sx > W + 120) continue;
      const piece = {
        kind: o.kind,
        x: sx,
        y: GROUND,
        w: o.w,
        h: o.h || 120,
        lift: o.kind === "gate" ? gateLift : 0,
        lamp: o.kind === "gate" && gateWait > 0.2,
      };
      drawParkourPiece(ctx, piece);
      if (act && act.id === o.id) {
        ctx.save();
        ctx.globalAlpha = 0.5 + 0.35 * Math.sin(playTime * 10);
        ctx.strokeStyle = "#f7f8fb";
        ctx.lineWidth = 5;
        const pulse = o.kind === "bar"
          ? [sx - 6, GROUND - 66, o.w + 12, 26]
          : o.kind === "gap"
            ? [sx - 4, GROUND - 8, o.w + 8, 36]
            : [sx - 6, GROUND - (o.h || 80) - 6, o.w + 12, (o.h || 80) + 10];
        ctx.strokeRect(pulse[0], pulse[1], pulse[2], pulse[3]);
        ctx.restore();
      }
    }
    const osc = octo.x - cam;
    const hx = player.x - cam;
    if (grab) {
      const pull = grab.phase === "wind" ? 0.22 : Math.min(1, grab.t / STRIKE);
      drawParkourTentacle(ctx, osc + 20, GROUND - 150, hx, GROUND - player.y - 150, pull);
    }
    paintOcto(osc, GROUND, 250, { suit: true, holdHat: true });
    ctx.beginPath();
    ctx.ellipse(hx, GROUND + 4, 28 - player.y * 0.08, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(20,24,32,0.28)";
    ctx.fill();
    paintSquatch(hx, GROUND - player.y, 4.2, { suited: true, slide: player.slideT > 0, walk: player.walk });
    ctx.restore();
    ctx.restore();
    ctx.fillStyle = "#f1f3f6";
    ctx.fillRect(0, bandTop, V.w, V.h - bandTop);
    paintBars();
    if (phase === "play") paintControls();
  }

  function paintOpen() {
    const b = beatAt(OPEN, openT);
    const hallBeat = b.id === "hug" || b.id === "line" || b.id === "run" || b.id === "cabinet";
    if (hallBeat) {
      const run = b.id === "run" ? b.u : b.id === "cabinet" ? 1 : 0;
      const focus = b.id === "hug" || b.id === "line" ? 490 : b.id === "run" ? 400 + (CABINET.x - 400) * run : CABINET.x;
      paintHall(focus);
      withCover(focus, () => {
      const sx = 400 + (CABINET.x - 400) * run;
      const sy = 500 + (CABINET.y - 470) * run;
      const sc = 3.2 - run * 1.6 - (b.id === "cabinet" ? b.u * 1.2 : 0);
      if (b.id === "cabinet" || run > 0.4) drawParkourCabinet(ctx, b.id === "cabinet" ? b.u : 0);
      const adult = 176;
      const og = { id: "octopus-guest", x: 560, y: 520, arms: { k: 1, hug: true, toward: -1, tired: 0, bored: false } };
      if (b.id === "hug" || b.id === "line") {
        drawOctopusArmsOut(ctx, guestArt, og, adult, openT);
        paintSquatch(430, 520, 3.2, { suited: false, walk: 0 });
        drawHug(ctx, og, { x: 430, y: 520 }, 3.2, adult, openT, Math.min(1, openT / 1.2));
      } else if (sc > 0.35) {
        paintOcto(560 - run * 40, 520, adult, { suit: false });
        paintSquatch(sx, sy, Math.max(0.4, sc), { suited: false, walk: openT * 8 });
      }
      if (b.id === "line") say(WORDS.juke, { x: 430, y: 520 - 150 });
      });
      return;
    }
    if (b.id === "tunnel") {
      const x = 200 + b.u * 520;
      withCover(x, () => {
        drawParkourPlace(ctx, "tunnel", { t: openT });
        paintSquatch(x, 500, 3.4, { suited: false, walk: openT * 10 });
      });
      return;
    }
    if (b.id === "airlock") {
      withCover(400, () => {
        drawParkourPlace(ctx, "airlock", { t: openT, slam: b.u < 0.45 ? b.u / 0.45 : 1, wheel: b.u });
        paintSquatch(280, 500, 3.3, { suited: false, walk: 0 });
      });
      return;
    }
    if (b.id === "suit") {
      withCover(480, () => {
        drawParkourPlace(ctx, "suitroom", { t: openT });
        paintSquatch(480, 520, 3.6, { suited: b.u > 0.35, walk: 0 });
      });
      return;
    }
    if (b.id === "outside") {
      withCover(500, () => {
        drawParkourPlace(ctx, "outside", { t: openT, cam: 0 });
        drawParkourPiece(ctx, { kind: "door", x: 640, y: GROUND, w: 50, h: 140 });
        paintSquatch(360 + b.u * 220, GROUND, 4, { suited: true, walk: openT * 8 });
      });
      return;
    }
    if (b.id === "octopus") {
      const step = b.u < 0.25 ? "tunnel" : b.u < 0.5 ? "airlock" : b.u < 0.75 ? "suitroom" : "outside";
      withCover(480, () => {
        if (step === "outside") {
          drawParkourPlace(ctx, "outside", { t: openT, cam: 0 });
          drawParkourPiece(ctx, { kind: "door", x: 700, y: GROUND, w: 50, h: 140 });
        } else drawParkourPlace(ctx, step, { t: openT, slam: 1, wheel: b.u });
        paintOcto(420, step === "outside" ? GROUND : 520, 200, { suit: b.u > 0.55 });
      });
    }
  }

  function paintBack() {
    const b = beatAt(BACK, backT);
    if (b.id === "outside-in") {
      withCover(640, () => {
        drawParkourPlace(ctx, "outside", { t: backT, cam: 0 });
        drawParkourPiece(ctx, { kind: "door", x: 620, y: GROUND, w: 50, h: 140 });
        paintSquatch(760 - b.u * 200, GROUND, 4, { suited: true, walk: backT * 8 });
      });
      return;
    }
    const open = b.id === "cabinet-shut" ? 1 - b.u : 1;
    paintHall(CABINET.x);
    withCover(CABINET.x, () => {
      drawParkourCabinet(ctx, open);
      const up = b.id === "cabinet-out" ? b.u : 1;
      paintSquatch(CABINET.x + 20, CABINET.y + 20 - up * 80, 1.2 + up * 1.8, { suited: false, walk: 0 });
    });
  }

  function paint() {
    syncView();
    ctx.clearRect(0, 0, V.w, V.h);
    if (phase === "title") {
      paintHall();
      paintCard(WORDS.title, WORDS.sub, WORDS.start);
    } else if (phase === "open") paintOpen();
    else if (phase === "play") paintCourse();
    else if (phase === "caught") {
      paintCourse();
    } else if (phase === "back") paintBack();
    else if (phase === "goodbye") {
      paintHall(660);
      withCover(660, () => {
        drawParkourCabinet(ctx, 0);
        paintSquatch(560, 520, 3, { suited: false, walk: 0 });
        paintOcto(760, 530, 176, { suit: false });
      });
      sayScreen(WORDS.bye);
      roundButton(layout().button, WORDS.next);
    } else if (phase === "win") {
      paintHall();
      paintCard(WORDS.win, clock(finishTime), WORDS.next);
    } else if (phase === "lose") {
      paintCourse();
      paintCard(WORDS.lose, "", WORDS.next);
    }
  }

  function frame(now) {
    if (!running) return;
    syncView();
    const real = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    bank += real * speed;
    let n = 0;
    const step = 1 / 60;
    while (bank >= step && n++ < 90 && running) {
      bank -= step;
      if (phase === "play") {
        if (jumpQueued) {
          tryJump();
          jumpQueued = false;
        }
        if (slideQueued) {
          trySlide();
          slideQueued = false;
        }
        sampleDrive();
      }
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
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
    canvas.removeEventListener("touchstart", onTouchStart);
    canvas.removeEventListener("touchmove", onTouchMove);
    canvas.removeEventListener("touchend", onTouchEnd);
    canvas.removeEventListener("touchcancel", onTouchEnd);
    canvas.removeEventListener("contextmenu", onMenu);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
  }

  resetRun();
  paint();
  raf = requestAnimationFrame(frame);
  return { stop };
}
