/**
 * Octopus Chase, a side game. Squatch runs up the party hall to the yellow exit door
 * while the octopus guest chases him from behind.
 *
 *   const game = startOctopusChase(canvas, { onEnd, outfit });
 *   game.stop();
 *
 * `onEnd({ won, seconds })` runs when the player presses NEXT on the end card.
 * `outfit` is what he is wearing right now. Leave it out and, if the game is running
 * on this page, he wears whatever that game has on him.
 *
 *   outfit: {
 *     head, face, body, legs   dress-up piece ids (party-art.js), or ""
 *     jacket                    the spare blue jacket
 *     horns                     the toy boomerangs he wears as horns
 *     beard                     Mops's beard glued on his chin
 *     costume: true             the whole party disguise (jacket, horns and beard)
 *   }
 *
 * Squatch, the guests and the octopus are the game's own drawings. The floor colours
 * are the party hall's. Yellow is only the exit door.
 */
import { drawSquatchArt, drawSquatchHead, armEnds, SQUATCH_LOOK } from "./squatch-art.js";
import { drawOutfit, drawPiece } from "./party-art.js";
import { walkArms } from "./party-shirt-art.js";
import { drawSquatchJacket } from "./squatch-jacket.js";
import { drawDisguiseProps, drawBoomerangHorns } from "./disguise-art.js";
import { createGuestArt } from "./guests.js";
import { adultPxFor } from "./room-sizes.js";
import { wornNow } from "./party-outfit.js";
import { drawSpill } from "./party-cleanup-art.js";

// The card uses these words and no others. Yellow is only the door.
const WORDS = Object.freeze({
  title: "OCTOPUS CHASE",
  sub: "Run for the door. JUMP over stuff.",
  start: "START",
  win: "Made it out!",
  lose: "The octopus got your hat!",
  next: "NEXT",
});

const FLOOR = "#eae5da"; // party hall floor (docs/locked-rooms/hall_room.py)
const WALL = "#f4f1ea"; // party hall wall
const RUG = "#e3dcd0"; // a flat rug, close to the floor, not a counter
const INK = "#22242c"; // the hall's dark line
const DOOR_YELLOW = "#ffd43b"; // yellow means the door, and nothing else
const GRAPE = "#8e5bd0"; // sticky grape soda (party-cleanup.js SPILLS)
const BERRY = "#c2557f"; // the other sticky spill in that same cleanup
const WALKERS = Object.freeze(["teal", "camera", "backpack", "stilt", "robot"]);
const OBSTACLE_KINDS = Object.freeze(["chair", "tray", "cake"]);

const W = 960;
const H = 640;

/** What he is wearing: the passed outfit, or the running game's, or nothing. */
function outfitFrom(options) {
  const given = options && options.outfit;
  if (given) return normalOutfit(given);
  const eng = typeof window !== "undefined" && window.SSQ && window.SSQ.engine && window.SSQ.engine();
  if (!eng || !eng.get) return normalOutfit(null);
  const party = eng.get("ch1PartyNow");
  const worn = party && party.outfit ? wornNow(party) : {};
  const costume = !!eng.get("costumeOn");
  return normalOutfit({
    head: worn.head,
    face: worn.face,
    body: worn.body,
    legs: worn.legs,
    jacket: costume,
    horns: costume,
    beard: costume,
  });
}

function normalOutfit(g) {
  g = g || {};
  const costume = !!(g.costume || g.costumeOn);
  return {
    head: g.head || "",
    face: g.face || "",
    body: g.body || "",
    legs: g.legs || "",
    jacket: !!(g.jacket || costume),
    horns: !!(g.horns || costume),
    beard: !!(g.beard || g.goatBeard || costume),
  };
}

/** The hat or headpiece the octopus can take. Glasses on his face are not a hat. */
function headpieceOf(outfit) {
  if (outfit.head) return { kind: "piece", id: outfit.head };
  if (outfit.horns) return { kind: "horns", id: "horns" };
  return null;
}

export function startOctopusChase(canvas, options) {
  "use strict";

  // ---------------------------------------------------------------
  // TUNING: every number that changes how the game feels lives here.
  // ---------------------------------------------------------------
  const TUNING = {
    // The three main difficulty knobs
    guestSpeed: 1.0, // 1 = normal. Lower = guests walk slower (easier). Higher = faster (harder).
    octopusSpeed: 96, // A little slower than a run, so a clean run pulls ahead. Faster than a spill, so a slip lets him close. Nothing snaps him forward.
    bumpCost: 70, // Ground he gains when Squatch bumps a guest, trips, or walks into a blocker.
    // Squatch
    runSpeed: 124, // Walking speed. A clean run up the hall takes the better part of a minute.
    jumpTime: 0.58, // Up and down. A short hop, not a float.
    jumpHop: 80, // Forward reach of one hop. Capped at a run, so mashing is not faster.
    jumpRest: 0.2, // Short rest after landing before he can jump again.
    bumpKnockback: 46, // How far a bump or a blocker pushes him back, so the octopus visibly gains.
    stunTime: 0.35, // How long he is stopped after a bump or a blocker (seconds).
    safeTime: 1.1, // How long after that he can't be bumped again (seconds).
    spillSlow: 0.5, // Speed in a sticky spill. Half speed, slower than the octopus, so the gap closes while he slips.

    // Octopus. No max-gap clamp: he is not pegged beside Squatch. He only creeps at octopusSpeed.
    octopusStartGap: 250, // How far behind he starts. A visible stretch of hall, on screen.
    catchGap: 40, // A bump can bring him up to Squatch's heels. It cannot push him through, so the tentacle is still the catch.
    grabReach: 150, // Inside this gap he can reach a tentacle.
    grabWind: 0.7, // Wind-up before the tentacle arrives, so a dodge is fair.
    grabStrike: 0.22, // How long the reach is checked.
    grabWidth: 56, // Sidestep this far off the tentacle and it misses.
    grabRest: 0.85, // Pause after a miss before he reaches again.
    doorBeat: 0.85, // How long he is shown going into the door before the end card.

    // The hall, from bottom to top.
    // R = rug (safe), G = walking guests, O = chairs, trays and cake boxes (jump these),
    // S = a sticky spill he can walk through, slower.
    rowHeight: 64,
    layout:
      "RGGORGOGGROGGGSOGOGRGGOGRGGGOSGOGGRGGOGR" +
      "GOGGSGGOGRGGGORGOGGSGOGGROGGGRGGOGSOGGGR" +
      "GGOGSGGOGR",
  };

  const onEnd = (options && options.onEnd) || function () {};
  const onTick = (options && options.onTick) || null;
  const drive = (options && options.drive) || null;
  const outfit = outfitFrom(options);
  const headpiece = headpieceOf(outfit);

  // The hall's own sizes: a grown-up, and Squatch at 80% of that (the same ratio as the party hall).
  const adult = adultPxFor("hall");
  const sqScale = (adult * 0.8) / 45;
  const guestArt = createGuestArt();

  const ctx = canvas.getContext("2d");
  const RH = TUNING.rowHeight;

  if (!canvas.style.width) {
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
  }

  // ---------------------------------------------------------------
  // Build the hall: one entry per row, bottom (row 0) to top.
  // ---------------------------------------------------------------
  const rows = [];
  for (let i = 0; i < TUNING.layout.length; i++) {
    const type = TUNING.layout[i];
    const row = { type: type, y: i * RH, guests: [], obstacles: [], spills: [], dir: 1, speed: 0, span: 0 };

    if (type === "G") {
      row.dir = i % 2 === 0 ? 1 : -1;
      row.speed = 55 + ((i * 37) % 5) * 18;
      row.span = W + 240;
      const count = 3 + (i % 2);
      for (let k = 0; k < count; k++) {
        row.guests.push({
          x: -120 + (k * row.span) / count + ((i * 53) % 90),
          id: WALKERS[(i + k) % WALKERS.length],
          step: k * 1.7,
        });
      }
    }

    if (type === "O") {
      // Still stuff fills the row. The gaps are too narrow to squeeze through, so he must jump.
      let x = 0;
      let kind = i % OBSTACLE_KINDS.length;
      while (x < W) {
        let w = 80 + ((x * 7 + i * 13) % 40);
        if (W - (x + w) < 100) w = W - x;
        row.obstacles.push({ kind: OBSTACLE_KINDS[kind % OBSTACLE_KINDS.length], x: x, w: w });
        kind++;
        x += w + 28;
      }
    }

    if (type === "S") {
      // One sticky spill. On even rows it sits on the middle, with a clear lane to either side.
      // On odd rows it sits off to one side, so the middle is the clear lane.
      const onMiddle = i % 2 === 0;
      row.spills.push({
        x: onMiddle ? W / 2 : i % 4 === 1 ? 250 : 710,
        r: 130,
        color: i % 4 === 0 ? BERRY : GRAPE,
      });
    }
    rows.push(row);
  }
  const DOOR_ROW_Y = rows.length * RH;
  const DOOR_HALF = 90;

  const player = {
    x: W / 2,
    y: 32,
    f: 1,
    walk: 0,
    jumpT: 0,
    restT: 0,
    stunT: 0,
    safeT: 0,
    pieceOff: false,
  };
  const octo = { x: W / 2, y: 32 - TUNING.octopusStartGap };
  if (options && options.place) {
    if (options.place.x != null) player.x = Math.max(40, Math.min(W - 40, options.place.x));
    if (options.place.y != null) player.y = Math.max(20, options.place.y);
    octo.x = player.x;
    octo.y = player.y - TUNING.octopusStartGap;
  }

  let phase = "title"; // title -> play -> caught -> lose, or play -> door -> win
  let playTime = 0;
  let cardTime = 0;
  let caughtT = 0;
  let doorT = 0;
  let cam = 0;
  let clock = 0;
  let result = null;
  let running = true;
  let rafId = 0;
  let lastNow = 0;
  let slowNow = 1;
  let taken = null; // the headpiece the octopus has, once the grab happens
  let grab = null; // { t, aimX, phase: "wind" | "strike" } a tentacle reach
  let grabCool = 0;
  let grabTries = 0;

  const keys = {};
  let joy = null;
  let jumpHeld = false;
  const JOY_HOME = { x: 130, y: 520 };

  function cssScale() {
    const rect = canvas.getBoundingClientRect();
    return (rect.width || W) / W;
  }
  // Finger targets stay at least 44px on the screen the canvas is actually drawn on.
  function metrics() {
    const css = cssScale();
    const min = 44 / css;
    const knob = Math.max(36, min / 2);
    const jumpR = Math.max(74, min / 2);
    return {
      css: css,
      knob: knob,
      jumpR: jumpR,
      joyR: Math.max(78, knob + 28),
      card: { w: Math.max(300, min * 2.4), h: Math.max(110, min) },
    };
  }
  function cardBox(m) {
    return { x: (W - m.card.w) / 2, y: 400, w: m.card.w, h: m.card.h };
  }
  function jumpCenter() {
    return { x: 845, y: 512 };
  }

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }
  function inCardButton(p) {
    const b = cardBox(metrics());
    return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  }
  function onPointerDown(e) {
    if (e.cancelable) e.preventDefault();
    const p = toLogical(e);
    if (phase === "title" || phase === "win" || phase === "lose") {
      if (inCardButton(p)) pressCardButton();
      return;
    }
    if (phase !== "play") return;
    const m = metrics();
    const j = jumpCenter();
    if (Math.hypot(p.x - j.x, p.y - j.y) < m.jumpR + 8) {
      jumpHeld = true;
      tryJump();
    } else if (p.x < W / 2 && !joy) {
      joy = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y };
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {
        /* older browsers */
      }
    }
  }
  function onPointerMove(e) {
    if (joy && e.pointerId === joy.id) {
      const p = toLogical(e);
      joy.x = p.x;
      joy.y = p.y;
    }
  }
  function onPointerUp(e) {
    if (joy && e.pointerId === joy.id) joy = null;
    jumpHeld = false;
  }
  const MOVE_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "Space", "Enter"];
  function onKeyDown(e) {
    if (MOVE_KEYS.indexOf(e.code) >= 0) e.preventDefault();
    keys[e.code] = true;
    if (e.repeat) return;
    if (phase === "play" && e.code === "Space") tryJump();
    // The end cards wait for the NEXT button. Space and Enter do not skip them.
    if (phase === "title" && (e.code === "Space" || e.code === "Enter")) pressCardButton();
  }
  function onKeyUp(e) {
    keys[e.code] = false;
  }
  function onBlur() {
    for (const k in keys) keys[k] = false;
    joy = null;
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  function readMove() {
    let x = 0;
    let y = 0;
    if (keys.ArrowLeft || keys.KeyA) x -= 1;
    if (keys.ArrowRight || keys.KeyD) x += 1;
    if (keys.ArrowUp || keys.KeyW) y += 1;
    if (keys.ArrowDown || keys.KeyS) y -= 1;
    if (joy) {
      let dx = (joy.x - joy.ox) / 60;
      let dy = -(joy.y - joy.oy) / 60;
      const len = Math.hypot(dx, dy);
      if (len < 0.2) {
        dx = 0;
        dy = 0;
      }
      x = dx;
      y = dy;
    }
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x: x, y: y };
  }

  function pressCardButton() {
    if (cardTime < 0.5) return;
    if (phase === "title") {
      phase = "play";
      cardTime = 0;
    } else if (phase === "win" || phase === "lose") {
      const r = result;
      stop();
      onEnd(r);
    }
  }

  function tryJump() {
    if (phase === "play" && player.jumpT <= 0 && player.restT <= 0 && player.stunT <= 0) player.jumpT = TUNING.jumpTime;
  }

  function obstacleAt(x, y) {
    // Wide enough that the gaps stay shut. Short enough that a brief hop lands past the chair.
    const idx = Math.floor(y / RH);
    for (let i = idx - 1; i <= idx + 1; i++) {
      const row = rows[i];
      if (!row || row.type !== "O") continue;
      const top = row.y + 18;
      const bottom = row.y + 46;
      for (const o of row.obstacles) {
        const cx = Math.max(o.x, Math.min(x, o.x + o.w));
        const cy = Math.max(top, Math.min(y, bottom));
        const dx = (x - cx) / 16;
        const dy = (y - cy) / 6;
        if (dx * dx + dy * dy <= 1) return row;
      }
    }
    return null;
  }

  function spillAt(x, y) {
    for (const row of rows) {
      if (row.type !== "S") continue;
      const cy = row.y + RH / 2;
      for (const s of row.spills) {
        if (inEllipse(x, y, s.x, cy, s.r, s.r * 0.5)) return s;
        // the smaller lobe the spill drawing adds on the right
        if (inEllipse(x, y, s.x + s.r * 0.55, cy + s.r * 0.18, s.r * 0.4, s.r * 0.22)) return s;
      }
    }
    return null;
  }
  function inEllipse(x, y, cx, cy, rx, ry) {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    return dx * dx + dy * dy <= 1;
  }

  function octopusGains() {
    octo.y += TUNING.bumpCost;
    // He can surge up to Squatch's heels. He does not pass through him, so a jump or a sidestep can still beat the tentacle.
    if (player.y - octo.y < TUNING.catchGap) octo.y = player.y - TUNING.catchGap;
  }
  function stopShort() {
    player.jumpT = 0;
    player.stunT = TUNING.stunTime;
    player.safeT = TUNING.safeTime;
    octopusGains();
  }
  function bump() {
    const ny = Math.max(20, player.y - TUNING.bumpKnockback);
    if (!obstacleAt(player.x, ny)) player.y = ny;
    stopShort();
  }
  function trip(row) {
    // Bounce him off the blocker, back down the hall, so the octopus's gain is on screen.
    const back = Math.max(20, row.y + 12 - 17 - TUNING.bumpKnockback);
    if (!obstacleAt(player.x, back)) player.y = back;
    else player.y = row.y + 12 - 17;
    stopShort();
  }

  function updatePlay(dt) {
    playTime += dt;
    let mv = readMove();
    if (drive) {
      const cmd = drive(snapshot()) || {};
      const len = Math.hypot(cmd.x || 0, cmd.y || 0) || 1;
      const cap = Math.min(1, len);
      mv = { x: ((cmd.x || 0) / len) * cap, y: ((cmd.y || 0) / len) * cap };
      if (cmd.jump) tryJump();
    }
    // A jump pressed this frame is already in the air. Checking before tryJump made a hop trip on the chair.
    const airborne = player.jumpT > 0;
    if (player.stunT > 0) {
      mv = { x: 0, y: 0 };
      player.stunT -= dt;
    }
    if (player.safeT > 0) player.safeT -= dt;
    if (mv.x > 0.2) player.f = 1;
    else if (mv.x < -0.2) player.f = -1;
    if (Math.hypot(mv.x, mv.y) > 0.1) player.walk += dt * 10;

    slowNow = !airborne && spillAt(player.x, player.y) ? TUNING.spillSlow : 1;
    let vx = mv.x * TUNING.runSpeed * slowNow;
    let vy = mv.y * TUNING.runSpeed * slowNow;
    // A jump carries him over the row, but his total speed never beats running. A stun stops the hop.
    if (airborne && player.stunT <= 0) {
      const carry = Math.min(TUNING.runSpeed, TUNING.jumpHop / TUNING.jumpTime);
      vy = Math.max(vy, carry);
      const sp = Math.hypot(vx, vy);
      if (sp > TUNING.runSpeed) {
        vx *= TUNING.runSpeed / sp;
        vy *= TUNING.runSpeed / sp;
      }
    }
    if (player.restT > 0) player.restT -= dt;

    let nx = Math.max(36, Math.min(W - 36, player.x + vx * dt));
    if (!airborne && obstacleAt(nx, player.y)) nx = player.x;
    player.x = nx;
    let ny = Math.max(20, player.y + vy * dt);
    const walkedInto = !airborne ? obstacleAt(player.x, ny) : null;
    if (walkedInto) {
      // Touching a blocker costs time and ground, the same as a trip. Once per bump.
      if (player.stunT <= 0 && player.safeT <= 0) trip(walkedInto);
      ny = player.y;
    }

    if (ny >= DOOR_ROW_Y - 6) {
      if (Math.abs(player.x - W / 2) <= DOOR_HALF - 18) {
        player.y = DOOR_ROW_Y - 6;
        result = { won: true, seconds: Math.round(playTime * 10) / 10 };
        phase = "door";
        doorT = 0;
        return;
      }
      ny = DOOR_ROW_Y - 6;
    }
    player.y = ny;

    if (player.jumpT > 0) {
      player.jumpT -= dt;
      if (player.jumpT <= 0) {
        player.jumpT = 0;
        player.restT = TUNING.jumpRest;
        const row = obstacleAt(player.x, player.y);
        if (row) trip(row);
      }
    }

    for (const row of rows) {
      if (row.type !== "G") continue;
      for (const g of row.guests) {
        g.x += row.dir * row.speed * TUNING.guestSpeed * dt;
        g.step += dt * 8;
        if (row.dir > 0 && g.x > W + 120) g.x -= row.span;
        if (row.dir < 0 && g.x < -120) g.x += row.span;
      }
    }

    if (player.safeT <= 0) {
      const idx = Math.floor(player.y / RH);
      for (let i = idx - 1; i <= idx + 1 && player.safeT <= 0; i++) {
        const row = rows[i];
        if (!row || row.type !== "G") continue;
        for (const g of row.guests) {
          if (Math.hypot(g.x - player.x, row.y + RH / 2 - player.y) < 36) {
            bump();
            break;
          }
        }
      }
    }

    // He only creeps at his own speed. A clean run pulls ahead. Nothing snaps him up to a fixed gap.
    octo.y += TUNING.octopusSpeed * dt;
    octo.x += (player.x - octo.x) * Math.min(1, dt * 1.2);
    updateGrab(dt);
  }

  function loseGrab() {
    phase = "caught";
    caughtT = 0;
    player.jumpT = 0;
    grab = null;
    result = { won: false, seconds: Math.round(playTime * 10) / 10 };
  }

  function updateGrab(dt) {
    if (phase !== "play") return;
    if (player.jumpT > 0 && grab) grab.jumped = true;
    // The wind-up waits while he is stunned, so a bump costs ground but the reach is still fair.
    if (player.stunT > 0) return;
    if (grabCool > 0) grabCool -= dt;
    const gap = player.y - octo.y;
    if (!grab) {
      if (grabCool <= 0 && gap < TUNING.grabReach) {
        grabTries += 1;
        grab = { t: 0, aimX: player.x, phase: "wind", jumped: false };
      }
      return;
    }
    grab.t += dt;
    const aside = Math.abs(player.x - grab.aimX) > TUNING.grabWidth;
    if (grab.phase === "wind" && grab.t >= TUNING.grabWind) {
      grab.phase = "strike";
      grab.t = 0;
      return;
    }
    if (grab.phase === "strike" && (grab.jumped || aside)) {
      grab = null;
      grabCool = TUNING.grabRest;
      return;
    }
    if (grab.phase === "strike" && grab.t >= TUNING.grabStrike) loseGrab();
  }

  function updateDoor(dt) {
    doorT += dt;
    player.y += TUNING.runSpeed * dt;
    if (doorT >= TUNING.doorBeat) {
      phase = "win";
      cardTime = 0;
    }
  }

  function updateCaught(dt) {
    caughtT += dt;
    octo.y += (player.y - 24 - octo.y) * Math.min(1, dt * 4);
    octo.x += (player.x - octo.x) * Math.min(1, dt * 4);
    if (caughtT > 0.35 && headpiece) {
      player.pieceOff = true;
      taken = headpiece;
    }
    if (caughtT > 1.4) {
      phase = "lose";
      cardTime = 0;
    }
  }

  function roundRect(x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function ellipse(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
  }
  function paint(fill, line) {
    ctx.fillStyle = fill;
    ctx.fill();
    if (line !== false) {
      ctx.lineWidth = line || 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }
  function screenY(worldY) {
    return H - (worldY - cam);
  }
  function doorScaleNow() {
    const dist = Math.max(0, DOOR_ROW_Y - player.y);
    const t = 1 - Math.min(1, dist / 520);
    return 0.38 + 0.9 * t;
  }

  // Follow Squatch, and once the exit is in view drop the camera enough that the whole door sits under the bar.
  function cameraTarget() {
    // Squatch sits up the picture so the hall behind him, and the octopus standing in it, stay on screen.
    const follow = Math.min(DOOR_ROW_Y + 40 - H + 110, player.y - 380);
    const dh = 176 * doorScaleNow();
    const hudClear = 72;
    const wall = H - (DOOR_ROW_Y - follow);
    const doorTop = wall - dh;
    if (wall > -20 && wall < H && doorTop < hudClear) return follow + (hudClear - doorTop);
    return follow;
  }

  function drawFloor() {
    ctx.fillStyle = FLOOR;
    ctx.fillRect(0, 0, W, H);
    // thin side edges, the hall's dark frame
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, 10, H);
    ctx.fillRect(W - 10, 0, 10, H);
    for (const row of rows) {
      if (row.type !== "R") continue;
      const sy = screenY(row.y + RH);
      if (sy > H + 8 || sy + RH < -8) continue;
      // A flat mat on the floor. No dark outline, so it does not read as a counter to jump.
      ctx.fillStyle = RUG;
      ctx.fillRect(36, sy + 16, W - 72, RH - 32);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(120,108,90,0.35)";
      ctx.strokeRect(36.5, sy + 16.5, W - 73, RH - 33);
    }
    for (const row of rows) {
      if (row.type !== "S") continue;
      const cy = screenY(row.y + RH / 2);
      if (cy < -160 || cy > H + 160) continue;
      for (const s of row.spills) drawSpill(ctx, s.x, cy, s.r, 1, s.color);
    }
    const wy = screenY(DOOR_ROW_Y);
    if (wy < H + 40) {
      ctx.fillStyle = WALL;
      ctx.fillRect(10, wy - 420, W - 20, 420);
      ctx.fillStyle = INK;
      ctx.fillRect(10, wy - 8, W - 20, 8);
      const sc = doorScaleNow();
      const dw = 210 * sc;
      const dh = 176 * sc;
      roundRect(W / 2 - dw / 2, wy - dh, dw, dh, 16 * sc);
      paint(DOOR_YELLOW, Math.max(3, 4 * sc));
      ctx.beginPath();
      ctx.moveTo(W / 2, wy - dh + 8 * sc);
      ctx.lineTo(W / 2, wy - 6);
      ctx.lineWidth = Math.max(2, 3 * sc);
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2 - dw * 0.12, wy - dh * 0.48, Math.max(4, 6 * sc), 0, Math.PI * 2);
      ctx.arc(W / 2 + dw * 0.12, wy - dh * 0.48, Math.max(4, 6 * sc), 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    }
  }

  function drawObstacle(o, rowY) {
    const top = screenY(rowY + 54);
    const h = 42;
    const x = o.x;
    const w = o.w;
    if (o.kind === "chair") {
      roundRect(x + 8, top + 2, w - 16, 14, 4);
      paint("#deb280");
      roundRect(x + 14, top + 16, w - 28, h - 20, 4);
      paint("#b07e56");
      roundRect(x + 18, top + h - 8, 8, 10, 2);
      paint("#7a5438", 2);
      roundRect(x + w - 26, top + h - 8, 8, 10, 2);
      paint("#7a5438", 2);
    } else if (o.kind === "tray") {
      ellipse(x + w / 2, top + h / 2, w / 2 - 6, h / 2 - 2);
      paint("#96969e");
      ellipse(x + w / 2, top + h / 2, w / 2 - 16, h / 2 - 10);
      paint("#ececf0", 2);
      ellipse(x + w * 0.38, top + h / 2 - 2, 8, 6);
      paint("#f4f1ea", 2);
      ellipse(x + w * 0.62, top + h / 2 + 2, 8, 6);
      paint(BERRY, 2);
    } else {
      // A cake box: a pink carton with a ribbon and a bow on top.
      roundRect(x + 8, top + 10, w - 16, h - 12, 4);
      paint("#ffb3d1");
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(x + w / 2 - 4, top + 12, 8, h - 16);
      roundRect(x + 8, top + 10, w - 16, h - 12, 4);
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ellipse(x + w / 2 - 7, top + 8, 7, 5);
      paint("#ff8fba", 2);
      ellipse(x + w / 2 + 7, top + 8, 7, 5);
      paint("#ff8fba", 2);
    }
  }

  function drawSquatchAt(sx, sy, floorShadow) {
    const arms = walkArms(player.walk);
    const dress = {
      head: player.pieceOff && headpiece && headpiece.kind === "piece" ? "" : outfit.head,
      face: outfit.face,
      body: outfit.body,
      legs: outfit.legs,
    };
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(player.f < 0 ? -1 : 1, 1);
    drawSquatchArt(ctx, 0, 0, sqScale, { line: Math.max(2, 2 * sqScale), arms: arms, shadow: !floorShadow });
    ctx.save();
    ctx.scale(sqScale, sqScale);
    if (outfit.jacket) {
      const q = SQUATCH_LOOK;
      const T = q.leg;
      const R = q.bodyH;
      const shoulderY = -T - R + 3;
      const near = armEnds(arms)[1];
      drawSquatchJacket(ctx, q, T, R, shoulderY, near.hand.x, near.hand.y);
    }
    const hornsOn = outfit.horns && !(player.pieceOff && headpiece && headpiece.kind === "horns");
    if (hornsOn || outfit.beard) drawDisguiseProps(ctx, { horns: hornsOn, goatBeard: !!outfit.beard });
    ctx.restore();
    drawOutfit(ctx, 0, 0, sqScale, dress, 1, { arms: arms, picture: true });
    ctx.restore();
  }

  function drawPeople() {
    const things = [];
    for (const row of rows) {
      const sy = screenY(row.y);
      if (sy < -180 || sy > H + 180) continue;
      for (const o of row.obstacles) things.push({ y: row.y + 32, draw: drawObstacle.bind(null, o, row.y) });
      for (const g of row.guests) {
        things.push({
          y: row.y + RH,
          draw: function () {
            guestArt.drawId(ctx, g.id, g.x, screenY(row.y + RH - 2), adult, clock);
          },
        });
      }
    }
    const airborne = player.jumpT > 0;
    const t = airborne ? 1 - player.jumpT / TUNING.jumpTime : 0;
    const arc = airborne ? Math.sin(Math.PI * t) : 0;
    const lift = arc * 62;
    things.push({
      y: player.y,
      draw: function () {
        const floorY = screenY(player.y);
        if (airborne) {
          // Stays on the floor under him and shrinks a little as he rises.
          const shrink = 1 - 0.32 * arc;
          ctx.beginPath();
          ctx.ellipse(player.x, floorY + 1, 17 * shrink, 5.5 * shrink, 0, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(34,36,44,0.2)";
          ctx.fill();
        }
        drawSquatchAt(player.x, floorY - lift, airborne);
      },
    });
    things.sort(function (a, b) {
      return b.y - a.y;
    });
    for (const item of things) item.draw();
  }

  function octopusHeight() {
    const h = guestArt.height("octopus-guest", adult);
    return h > 0 ? h : adult;
  }

  function octopusFeet(height) {
    let feet = screenY(octo.y - height);
    const head = feet - height;
    // Far behind: only the top of his head peeks at the bottom. Do not pull his whole body up next to Squatch.
    if ((phase === "play" || phase === "door") && head > H - 16) feet -= head - (H - 52);
    return feet;
  }

  function drawReach(feet, height) {
    if (!grab || phase !== "play") return;
    const k = grab.phase === "wind" ? Math.max(0.18, Math.min(0.68, grab.t / TUNING.grabWind)) : 1;
    const x0 = octo.x + 8;
    const y0 = feet - height * 0.55;
    const x1 = x0 + (grab.aimX - x0) * k;
    const y1 = y0 + (screenY(player.y) - y0) * k;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#22242c";
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2 + 16, (y0 + y1) / 2, x1, y1);
    ctx.stroke();
    ctx.strokeStyle = "#dc7896";
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.fillStyle = "#ffb4be";
    for (const u of [0.45, 0.78]) {
      ctx.beginPath();
      ctx.arc(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawOctopus() {
    const height = octopusHeight();
    const feet = octopusFeet(height);
    guestArt.drawId(ctx, "octopus-guest", octo.x, feet, adult, clock);
    drawReach(feet, height);
    if (!taken) return;
    // The headpiece sits in a tentacle, under the collar, so it has left Squatch.
    const headScreen = feet - height;
    const hx = octo.x + Math.min(26, height * 0.2);
    const hy = headScreen + height * 0.72;
    if (taken.kind === "piece") drawPiece(ctx, taken.id, hx, hy, 34, 0.55);
    else {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(0.35);
      ctx.scale(sqScale, sqScale);
      // The horns are drawn about 45 units above the origin. Drop them onto the tentacle.
      ctx.translate(0, 47);
      drawBoomerangHorns(ctx);
      ctx.restore();
    }
  }

  function drawHud() {
    const prog = Math.max(0, Math.min(1, player.y / DOOR_ROW_Y));
    const barX = 300;
    const barW = 300;
    const barY = 18;
    const barH = 18;
    roundRect(barX, barY, barW, barH, 9);
    paint("#2a2824");
    if (prog > 0.02) {
      roundRect(barX, barY, Math.max(18, barW * prog), barH, 9);
      paint("#1f7a72");
    }
    const iconX = barX + 16 + prog * (barW - 36);
    drawSquatchHead(ctx, iconX, barY + barH / 2 + 1, 15);
    // the door icon at the end of the bar. Yellow, like the real door, with one knob.
    roundRect(barX + barW + 8, barY - 8, 26, 36, 4);
    paint(DOOR_YELLOW, 3);
    ctx.beginPath();
    ctx.arc(barX + barW + 26, barY + 10, 3, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();

    const gap = Math.max(0, Math.min(1, (player.y - octo.y) / TUNING.octopusStartGap));
    guestArt.drawId(ctx, "octopus-guest", 34, 48, 36, clock);
    roundRect(58, 16, 160, 18, 9);
    paint("#2a2824");
    if (gap > 0.02) {
      roundRect(58, 16, Math.max(18, 160 * gap), 18, 9);
      paint(gap < 0.35 ? "#d64545" : "#3c9a55");
    }
  }

  function drawControls() {
    const m = metrics();
    const base = joy ? { x: joy.ox, y: joy.oy } : JOY_HOME;
    ctx.beginPath();
    ctx.arc(base.x, base.y, m.joyR, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(34,36,44,0.18)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    let kx = base.x;
    let ky = base.y;
    if (joy) {
      const dx = joy.x - joy.ox;
      const dy = joy.y - joy.oy;
      const d = Math.hypot(dx, dy);
      const reach = Math.min(d, m.joyR - m.knob * 0.4);
      if (d > 0) {
        kx += (dx / d) * reach;
        ky += (dy / d) * reach;
      }
    }
    ctx.beginPath();
    ctx.arc(kx, ky, m.knob, 0, Math.PI * 2);
    paint("rgba(244,241,234,0.92)", 3);
    const j = jumpCenter();
    ctx.beginPath();
    ctx.arc(j.x, j.y, m.jumpR, 0, Math.PI * 2);
    paint(jumpHeld || keys.Space ? "#3a3d48" : INK, 4);
    ctx.fillStyle = WALL;
    ctx.font = "bold 34px Trebuchet MS, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("JUMP", j.x, j.y + 2);
  }

  function drawCard(title, line, button) {
    ctx.fillStyle = "rgba(34,36,44,0.45)";
    ctx.fillRect(0, 0, W, H);
    roundRect(150, 100, 660, 450, 24);
    paint(WALL, 5);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = INK;
    ctx.font = "bold " + (title.length > 16 ? 44 : 64) + "px Trebuchet MS, Arial, sans-serif";
    ctx.fillText(title, W / 2, 200);
    if (line) {
      ctx.font = "bold 32px Trebuchet MS, Arial, sans-serif";
      ctx.fillText(line, W / 2, 290);
    }
    const ready = cardTime >= 0.5;
    const b = cardBox(metrics());
    roundRect(b.x, b.y, b.w, b.h, 24);
    paint(ready ? "#3c9a55" : "#6a8f74", 5);
    ctx.fillStyle = WALL;
    ctx.font = "bold 46px Trebuchet MS, Arial, sans-serif";
    ctx.fillText(button, b.x + b.w / 2, b.y + b.h / 2 + 2);
  }

  function draw() {
    drawFloor();
    drawPeople();
    drawOctopus();
    if (phase === "play" || phase === "caught" || phase === "door") drawHud();
    // The door moment and the grab play themselves. The joystick and JUMP are not drawn, so nothing looks tappable.
    if (phase === "play") drawControls();
    if (phase === "title") drawCard(WORDS.title, WORDS.sub, WORDS.start);
    if (phase === "win") drawCard(WORDS.win, result.seconds.toFixed(1) + " seconds", WORDS.next);
    if (phase === "lose") drawCard(WORDS.lose, "", WORDS.next);
  }

  function squatchHeight() {
    const q = SQUATCH_LOOK;
    const units = q.leg + q.bodyH + q.head * 0.75 + q.head * 0.85 + q.amp * 1.6;
    return units * sqScale;
  }

  function snapshot() {
    const spills = [];
    const blocks = [];
    const guests = [];
    for (const row of rows) {
      if (row.type === "O") blocks.push(row.y);
      if (row.type === "S") for (const s of row.spills) spills.push({ x: s.x, y: row.y + RH / 2, r: s.r });
      if (row.type === "G") {
        const vx = row.dir * row.speed * TUNING.guestSpeed;
        for (const g of row.guests) guests.push({ id: g.id, x: g.x, y: row.y + RH / 2, vx: vx });
      }
    }
    const guestH = {};
    for (const id of WALKERS) guestH[id] = guestArt.height(id, adult);
    guestH["octopus-guest"] = guestArt.height("octopus-guest", adult);
    const m = metrics();
    const b = cardBox(m);
    const j = jumpCenter();
    const css = m.css;
    return {
      phase: phase,
      x: player.x,
      y: player.y,
      f: player.f,
      octoY: octo.y,
      playTime: playTime,
      jumping: player.jumpT > 0,
      jumpReady: player.jumpT <= 0 && player.restT <= 0 && player.stunT <= 0,
      stunned: player.stunT > 0,
      slow: slowNow,
      gap: player.y - octo.y,
      reach: grab ? grab.phase : "",
      grabTries: grabTries,
      pieceOff: player.pieceOff,
      headpiece: headpiece ? headpiece.kind : "",
      result: result,
      doorScale: doorScaleNow(),
      doorY: DOOR_ROW_Y,
      card: phase === "title" ? WORDS.title : phase === "win" ? WORDS.win : phase === "lose" ? WORDS.lose : "",
      artReady: guestArt.height("camera", adult) < adult - 0.5,
      adult: adult,
      squatchH: squatchHeight(),
      guestH: guestH,
      spills: spills,
      blocks: blocks,
      guests: guests,
      targets: {
        jump: m.jumpR * 2 * css,
        knob: m.knob * 2 * css,
        cardW: b.w * css,
        cardH: b.h * css,
        cardX: (b.x + b.w / 2) * css,
        cardY: (b.y + b.h / 2) * css,
        jumpX: j.x * css,
        jumpY: j.y * css,
        joyX: JOY_HOME.x * css,
        joyY: JOY_HOME.y * css,
      },
    };
  }

  function fitCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const cw = Math.max(1, Math.round((canvas.clientWidth || W) * dpr));
    const ch = Math.max(1, Math.round((canvas.clientHeight || H) * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    ctx.setTransform(cw / W, 0, 0, ch / H, 0, 0);
  }

  function chaseFrame(now) {
    if (!running) return;
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now;
    clock += dt;
    cardTime += dt;
    if (phase === "play") updatePlay(dt);
    else if (phase === "caught") updateCaught(dt);
    else if (phase === "door") updateDoor(dt);
    const target = cameraTarget();
    cam += (target - cam) * Math.min(1, dt * 6 || 1);
    fitCanvas();
    draw();
    if (onTick) onTick(snapshot());
    rafId = requestAnimationFrame(chaseFrame);
  }
  cam = cameraTarget();
  rafId = requestAnimationFrame(chaseFrame);

  function stop() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(rafId);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
  }

  return { stop: stop };
}
