<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<title>Space Snack Quest · Ship trip · Leg 1</title>
<style>
  html, body { margin: 0; padding: 0; height: 100%; background: #10152b; overflow: hidden; }
  #leg { display: block; width: 100vw; height: 100vh; height: 100dvh; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }
</style>
</head>
<body>
<canvas id="leg"></canvas>
<script>
"use strict";
/* =====================================================================================================
   Space Snack Quest: the ship trip, Leg 1 (Stormtop Station to the gas stop).
   Start it with startLeg(canvas, { leg, onEnd, onSecret }). Every number worth changing is in TUNING.
   All drawing of Squatch is in drawSquatch() and all drawing of Mops is in drawMops(); nothing else draws them.
   Every word on screen is in WORDS (one place), so lines can be changed without touching code.
   ===================================================================================================== */
const TUNING = {
  takeoffSeconds: 3.2,        // the wordless take-off cutaway
  landingSeconds: 3.6,        // the wordless landing cutaway
  nextButtonDelay: 0.7,       // the arrival's last frame shows its NEXT button after this long
  cruiseSeconds: 120,         // time in the cabin for the gas stop to grow to its largest in the window
  cruiseMaxProgress: 0.82,    // how far the trip gets in the cabin (the landing does the rest)
  walkSpeed: 2.3,             // Squatch's walking speed, in his own heights per second
  mopsWalkSpeed: 1.9,         // Mops's walking speed, in his own heights per second
  charSizePortrait: 0.165,    // character height as a share of screen height (phone upright)
  charSizeLandscape: 0.20,    // character height as a share of screen height (sideways / desktop)
  reactBubbleSeconds: 2.8,    // a short reaction bubble (not the talk) fades after this long, or at the next tap
  talkTapDelay: 0.35,         // a talk bubble must be up this long before a tap moves it on
  starCount: 80,              // drifting stars in the window
  starSpeed: 0.035,           // how fast the stars drift past (window widths per second, nearest layer)
  fixedStarCount: 22,         // faint stars that do not drift (the ostrich hides among them)
  ostrichStarAlpha: 0.42,     // how faint the ostrich's stars are (0 = invisible, 1 = bright)
  ostrichHitRadius: 30,       // how close a tap must be to an ostrich star, in screen points
  ostrichBothWays: true,      // the dots can be tapped head-to-foot or foot-to-head
  ostrichRunSeconds: 2.8,     // how long the ostrich takes to run across the window
  cueColor: "#ffcf33",        // the ONLY yellow in the file: the game's approved "go here and act" gold (see APPROVED YELLOW)
  volume: 0.55,               // sound volume, 0 to 1
  minTextPx: 16,              // no text is drawn smaller than this (the rule is 14)
  minButtonPx: 48,            // no button is smaller than this (the rule is 44)
};

/* Every word on screen. All PROPOSED until Brian approves them. */
const WORDS = {
  card: "Heading for Mars, to find Squatch's family.", // PROPOSED (the repo names the gas stop and Phobos only later: first-mention rule, REVIEW-RULES 20)
  ok: "OK",
  skip: "SKIP · trip",          // the repo's SKIP words are "SKIP · thing" (skip.js)
  skipScene: "SKIP · scene",    // in the cutscene: skips to the landing
  nameSq: "Squatch", nameMops: "Mops", // the name tags over the bubbles (the repo's names)
  next: "NEXT",
  walkAway: "WALK AWAY",
  done: "DONE",
  games: ["TIC-TAC-TOE", "STACK FOUR", "MANCALA", "CHECKERS", "DOTS AND BOXES", "BACKGAMMON"],
  talk: [ // PROPOSED, Dec 10: hopeful but not sure the family is there (they only saw a brochure, and Mars once said NO record)
    ["sq", "Mops? What if nobody's there?", "worry"],
    ["mops", "Maybe not. But maybe so.", "think"],
    ["sq", "And this beard itches!", "scratch"],
    ["mops", "That's MY beard. Show some respect.", "gloat"],
    ["mops", "We'll look together. Every stop.", "talk"],
    ["sq", "Weent!", "cheer"],
  ],
  crate: "Those cakes are cargo. Paws off.",
  sign: "Relax. Today you're a goat.",
  panel: "Two goats. Very convincing.",
  bleat: "Weeee-eenn-nnttt!",
  gameWon: "Beginner's luck, kiddo.",
  gameLost: "The goat stays champion!",
  donePlaying: "DONE PLAYING",
  // The end-of-trip cutscene (Dec 10, Brian's story): one line per tap. All PROPOSED. Lines marked (repo) are the repo's own.
  cutNames: { isfred: "Isfred Bar Neshuman", pilot: "UPS", crew: "UPS", speaker: "UPS", mops: "Mops", sq: "Squatch" }, // UPS: the repo's tag for the ship's crew
  cut: [
    ["mops", "Be right back. Goat business."],
    ["none", ""],                                        // PROPOSED: no words. Mops walks to the bathroom, goes in, the door shuts
    ["card", "Meanwhile, back on Stormtop..."],          // PROPOSED card, in the repo's card style ("Later that evening...")
    ["isfred", "That is not a goat."],                    // (repo)
    ["isfred", "A Wookiee!"],                             // (repo)
    ["isfred", "Get me that ship."],                      // (repo) on the phone to the ship
    ["pilot", "Call from Stormtop."],                     // (repo, the ship's speaker "UPS"; ear icon) the call screen rings
    ["isfred", "A Wookiee kidnapped my Ganitor!"],        // PROPOSED (ear icon)
    ["mops", "That sounds like Isfred."],                 // PROPOSED: Mops, inside the bathroom, ear to the door
    ["pilot", "Your janitor is a goat?"],                 // PROPOSED (ear)
    ["isfred", "He is my best worker!"],                  // PROPOSED, the repo's "My best worker." idea (ear)
    ["isfred", "Find him! Bring him back!"],              // PROPOSED (ear)
    ["pilot", "We are stopping to search."],              // (repo) (ear)
    ["mops", "Uh-oh."],                                   // PROPOSED, in the bathroom
    ["speaker", "A Wookiee snuck on board."],             // (repo, the ship's speaker, ear icon) heard in the cabin as Mops runs back
    ["sq", "A Wookiee? Where?!"],                         // (repo)
    ["mops", "...They mean you."],                        // (repo)
    ["sq", "I'm a SASQUATCH."],                           // (repo, Brian's Nov 8 words)
    ["mops", "Back in the crate. Go!"],                   // PROPOSED
    ["crew", "Out of the way, goat."],                    // (repo)
    ["mops", "Weeee-eenn-nnttt!"],                        // (repo, Mops's bleat)
    ["crew", "Nice try."],                                // (repo)
    ["crew", "Found him."],                               // (repo)
    ["mops", "He's with me."],                            // (repo)
    ["crew", "Then you're both off."],                    // (repo)
  ],
  standaloneEnd: "Leg 1 is done.",
  playAgain: "PLAY AGAIN",
};

/* The five games on the shelf. A real game plugs in by putting its startShipGame into window.SHIP_GAMES[id]
   (or startLeg's opts.games[id]); until then the slot runs the stub. The folder is where its own file lives. */
const SHIP_GAME_SLOTS = [
  { id: "tictactoe", folder: "game1-tictactoe", color: "#e5533d", icon: "ttt" },
  { id: "connect4", folder: "game2-connect4", color: "#3d7be0", icon: "c4" },
  { id: "mancala", folder: "game3-mancala", color: "#2fae6b", icon: "mancala" },
  { id: "checkers", folder: "game4-checkers", color: "#8b5cf6", icon: "checkers" },
  { id: "dots", folder: "game5-dots", color: "#14a3b8", icon: "dots" },
  { id: "backgammon", folder: "game6-backgammon", color: "#c2410c", icon: "bg" },
];

const INK = "#1e2430";

/* ---------------------------------------------- small helpers ---------------------------------------------- */
function rrPath(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}
function fillStroke(ctx, fill, lw) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
}
function ell(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2); }
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function easeIn(t) { t = clamp(t, 0, 1); return t * t; }
function easeOut(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); }
function seeded(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// a woolly / furry outline: bumps around an ellipse
function woolPath(ctx, cx, cy, rx, ry, bumps, depth) {
  ctx.beginPath();
  for (let i = 0; i <= bumps * 4; i++) {
    const a = (i / (bumps * 4)) * Math.PI * 2;
    const k = 1 + depth * Math.abs(Math.sin((a * bumps) / 2));
    const px = cx + Math.cos(a) * rx * k, py = cy + Math.sin(a) * ry * k;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}

/* ===== CUTSCENE ART START (pictures rendered from github.com/catolandingham/space-snack-quest by cutscene/assets.mjs) =====
   hold: pickup-art.js drawHold (the cargo hold; a PLACEHOLDER picture in the repo itself). office: docs/locked-rooms/office-room-empty-v3.png (the poster's little yellow sun turned orange: gold is only for the cue).
   tape: pickup-art.js drawTapeScreen, the very tall goat on the ramp (zoom 'tall'), the screen only. crate / crateEyes / crateOpen:
   pickup-art.js drawPkCrate (label on; bucket left off, it is yellow). isfredR/L: the engine's drawIsfred. crewR/L: pickup-people-art.js drawCrew. */
const CUT_ART = {
  hold: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAA8AAA...[base64 cut]
  office: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAABQA...[base64 cut]
  tape: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/...[base64 cut]
  crate: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAVwA...[base64 cut]
  crateEyes: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...[base64 cut]
  crateOpen: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...[base64 cut]
  isfredR: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAK...[base64 cut]
  isfredL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAK...[base64 cut]
  crewR: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIcA...[base64 cut]
  crewL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIcA...[base64 cut]
};
/* ===== CUTSCENE ART END ===== */

/* ===== APPROVED ART START (same in all six ship files; from art-port/characters.js) ===== */
/* ==================================================================================================================
   SQUATCH AND MOPS — the approved art from github.com/catolandingham/space-snack-quest, ported as-is.
   Squatch: the engine's Squatch (function Re, src/game/60-frame-draw.js, look m5), wearing the pickup-day disguise:
     the spare jacket (src/modules/squatch-jacket.js drawSquatchJacket), Mops's beard worn short
     (src/modules/pickup-people-art.js drawMopsBeardShape, WORN_BEARD sx 1 sy 0.6, at WORN_BEARD_AT 0,-22.5) and the
     two toy boomerangs as horns (src/modules/disguise-art.js drawBoomerang, red left, blue right).
   Mops: the engine's Mops (function Fe, src/game/60-frame-draw.js), blue work shirt with the pocket tag
     (src/modules/ganitor.js drawGanitorTag, small = two pencil lines), his beard snipped to half length once he gave
     it to Squatch (src/modules/mops-beard.js SNIPPED_BEARD_LEN 0.5, the engine's beardLen; Brian 2026-12-08).
   Same shapes, colours, outline widths and proportions. Moods only pose that art (arms, head tilt, bounce, the
   engine's own eye and mouth options); nothing is redrawn.
   drawSquatch(ctx, x, y, size, mood): feet at (x, y), size = his height to the top of the boomerangs. Faces us.
   drawMops(ctx, x, y, size, mood):    hooves at (x, y). Given the same size as Squatch he comes out at the
     engine's own ratio (1.15 times Squatch's scale). Faces LEFT unless mood has "right".
   mood: words separated by spaces. Squatch: idle/stand, walk, cheer, happy, facepalm, fidget/lap (beard off, in his
     paws), scratch (paw at the itchy beard), think, worry, sad, peek, sit, nobeard, nojacket, plain (no disguise).
     Mops: idle/stand, walk, talk, think, gloat, groan, rear/win, bow/lose, shrug, sit, bleat, headbutt, longbeard,
     plus left/right.
   ================================================================================================================== */
function drawSquatch(ctx, x, y, size, mood) {
  const INK = "#1e2430";
  const q = { fur: "#6b4428", dark: "#55351f", mask: "#f4c39a", ear: "#d98c62", head: 15, bodyW: 11.5, bodyH: 14, arm: 12, leg: 7, out: 2, amp: 2.2 };
  const w = " " + String(mood || "idle").toLowerCase() + " ", has = (s) => w.indexOf(" " + s + " ") >= 0;
  const t = performance.now() / 1000;
  const k = size / 53;
  const o = Math.min(q.out, 6.5 / k), so = o / q.out; // the outline thins a little when he is drawn big (squatch-art.js)
  const T = q.leg, R = q.bodyH, P = -T - R - q.head * 0.75, sh = -T - R + 3;
  const walk = has("walk"), cheer = has("cheer"), face = has("facepalm"), lap = has("fidget") || has("lap");
  const scratch = has("scratch"), think = has("think"), worry = has("worry"), sad = has("sad"), sit = has("sit");
  const happy = has("happy"), peek = has("peek");
  const plain = has("plain"); // (no disguise at all: only for checking him against the plain approved drawing)
  const beardOn = !lap && !has("nobeard") && !plain, jacket = !has("nojacket") && !plain;
  // engine helpers: a wavy furry outline (XV), fill+stroke (wV), a limb (St), a dot (F)
  const XV = (cx, cy, rx, ry, n, amp, st) => {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = st + (i / n) * Math.PI * 2, px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
      if (i === 0) { ctx.moveTo(px, py); continue; }
      const m = st + ((i - 0.5) / n) * Math.PI * 2;
      ctx.quadraticCurveTo(cx + Math.cos(m) * (rx + amp * 1.6), cy + Math.sin(m) * (ry + amp * 1.6), px, py);
    }
    ctx.closePath();
  };
  const wV = (fill, lw) => { ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = "round"; ctx.stroke(); } };
  const St = (x0, y0, x1, y1, lw, col, out) => {
    ctx.lineCap = "round";
    if (out) { ctx.strokeStyle = INK; ctx.lineWidth = lw + out * 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  };
  const F = (cx, cy, r, col) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = col; ctx.fill(); };
  // one arm (as squatch-art.js draws a posed arm: one line through the elbow, then the paw). spec: {a} hangs at
  // angle a from straight down (the engine's way), or {to:[x,y], bend:+1/-1} reaches for a point (elbow out that way)
  const armPts = (sx, spec) => {
    const s0 = { x: sx, y: sh };
    if (spec.to) {
      const [tx, ty] = spec.to, dx = tx - sx, dy = ty - sh, d = Math.min(Math.hypot(dx, dy), q.arm - 0.01), half = q.arm / 2;
      const ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1);
      const hand = { x: sx + ux * d, y: sh + uy * d }, h = Math.sqrt(Math.max(0, half * half - (d / 2) * (d / 2)));
      const elbow = { x: sx + ux * d / 2 - uy * h * (spec.bend || 1), y: sh + uy * d / 2 + ux * h * (spec.bend || 1) };
      return { s: s0, e: elbow, h: hand };
    }
    const hand = { x: sx + Math.sin(spec.a) * q.arm, y: sh + Math.cos(spec.a) * q.arm };
    return { s: s0, e: hand, h: hand };
  };
  const drawArm = (a, col, paw) => {
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const [lw, c] of [[3.6 + o * 2, INK], [3.6, col]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(a.s.x, a.s.y); ctx.lineTo(a.e.x, a.e.y); ctx.lineTo(a.h.x, a.h.y); ctx.stroke(); }
    if (paw !== false) F(a.h.x, a.h.y, 2.2, q.mask);
  };
  // Mops's beard shape (pickup-people-art.js drawMopsBeardShape), chin-top at (bx, by)
  const beard = (bx, by, sx, sy, rot, line) => {
    ctx.save(); ctx.translate(bx, by); ctx.rotate(rot); ctx.scale(sx, 1); ctx.translate(-19, 25);
    const Y = (v) => (v <= -3 ? -25 + (v + 25) * sy : -25 + 22 * sy + (v + 3));
    ctx.beginPath();
    ctx.moveTo(14.5, Y(-25)); ctx.quadraticCurveTo(12.5, Y(-12), 14, Y(-2));
    ctx.lineTo(15, Y(1)); ctx.lineTo(16.5, Y(-2.5)); ctx.lineTo(18, Y(1.5)); ctx.lineTo(19.5, Y(-2)); ctx.lineTo(21, Y(1)); ctx.lineTo(22.5, Y(-3));
    ctx.quadraticCurveTo(25, Y(-13), 23.5, Y(-25)); ctx.closePath();
    ctx.fillStyle = "#f4f5f8"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = line / sx; ctx.lineJoin = "round"; ctx.stroke();
    ctx.lineCap = "round"; ctx.strokeStyle = "#c9ced8"; ctx.lineWidth = 0.8 / sx;
    ctx.beginPath(); ctx.moveTo(17, Y(-18)); ctx.lineTo(17.5, Y(-5)); ctx.moveTo(20.5, Y(-16)); ctx.lineTo(20, Y(-5)); ctx.stroke();
    ctx.restore();
  };
  // a toy boomerang worn as a horn (disguise-art.js drawBoomerang)
  const boomerang = (s, col) => {
    ctx.save(); ctx.scale(s, 1); ctx.lineCap = "round"; ctx.lineJoin = "round";
    const path = () => { ctx.beginPath(); ctx.moveTo(4, -39.5); ctx.lineTo(8, -50); ctx.lineTo(15.5, -46.5); };
    path(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2 + 1.8 * so; ctx.stroke();
    path(); ctx.strokeStyle = col; ctx.lineWidth = 3.2; ctx.stroke();
    ctx.strokeStyle = "#f7f7f2"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(5.6, -43.7); ctx.lineTo(7.9, -44.6); ctx.moveTo(14, -49.2); ctx.lineTo(13.4, -46.8); ctx.stroke();
    ctx.restore();
  };

  // ---- the pose ----
  const d = walk ? t * 11 : 0, A = Math.sin(d) * 0.5;
  let bob = 0, tilt = 0, sq = 1;
  let far = { a: -0.35 - A * 0.4 }, near = { a: 0.35 + A * 0.4 }, eyes = "", mouth = "smile", pawOverFace = false;
  if (cheer) { far = { a: -(Math.PI - 0.6) + Math.sin(t * 9) * 0.12 }; near = { a: Math.PI - 0.5 - Math.sin(t * 9) * 0.12 }; bob = -Math.abs(Math.sin(t * 7)) * 4; eyes = "closed"; mouth = "open"; }
  if (happy) { eyes = "closed"; bob = -Math.abs(Math.sin(t * 5)) * 1.5; }
  if (face) { near = { to: [5, P + q.head * 0.12], bend: -1 }; tilt = 0.08; eyes = "flat"; mouth = "frown"; pawOverFace = true; sq = 0.97; }
  if (scratch) { near = { to: [4 + Math.sin(t * 16) * 1.4, -22], bend: -1 }; eyes = "flat"; mouth = "wobble"; }
  if (think) { near = { to: [3, -23], bend: -1 }; eyes = "up"; tilt = -0.05; }
  if (lap) { far = { to: [-8, -12.5], bend: 1 }; near = { to: [7 + Math.sin(t * 10) * 0.5, -12.5], bend: -1 }; eyes = "down"; }
  if (worry) { far = { to: [-3, -14], bend: 1 }; near = { to: [3, -14], bend: -1 }; eyes = "worry"; mouth = "frown"; }
  if (sad) { eyes = "worry"; mouth = "frown"; sq = 0.96; tilt = 0.04; }
  if (peek) eyes = "wide";

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.lineJoin = "round";
  // shadow, then legs and feet (Re)
  ctx.beginPath(); ctx.ellipse(0, 1, q.bodyW + 5, 3, 0, 0, 7); ctx.fillStyle = "rgba(30,36,48,.15)"; ctx.fill();
  if (sit) ctx.translate(0, T * 0.8);
  ctx.translate(0, bob);
  ctx.rotate(tilt);
  ctx.scale(1, sq);
  if (sit) { F(-4.5, -T * 0.8 + 1, 2.4, q.mask); F(4.5, -T * 0.8 + 1, 2.4, q.mask); }
  else {
    St(-3, -T, -3 + A * 6, 0, 4.2, q.dark, o); St(3, -T, 3 - A * 6, 0, 4.2, q.dark, o);
    F(-3 + A * 6 + 0.5, 0, 2.4, q.mask); F(3 - A * 6 + 0.5, 0, 2.4, q.mask);
  }
  // far arm, body, near arm (Re)
  const fa = armPts(-q.bodyW + 1, far), na = armPts(q.bodyW - 1, near);
  drawArm(fa, q.dark);
  XV(0, -T - R / 2, q.bodyW, R / 2 + 1, 11, q.amp * 0.8, 0.3); wV(q.fur, o);
  drawArm(na, q.fur, !pawOverFace);
  // ears, furry head, heart-shaped face mask (Re, G2)
  for (const ex of [-q.head * 0.95, q.head * 0.95]) { ctx.beginPath(); ctx.arc(ex, P + 1, 3.4, 0, 7); wV(q.ear, o); }
  XV(0, P, q.head * 0.92, q.head * 0.85, 14, q.amp, -Math.PI / 2); wV(q.fur, o);
  { const mx = 0, my = P + q.head * 0.18, mw = q.head * 1.25, mh = q.head * 1.05;
    ctx.beginPath(); ctx.moveTo(mx, my - mh * 0.28);
    ctx.bezierCurveTo(mx - mw * 0.15, my - mh * 0.62, mx - mw * 0.62, my - mh * 0.55, mx - mw * 0.5, my - mh * 0.05);
    ctx.bezierCurveTo(mx - mw * 0.45, my + mh * 0.4, mx - mw * 0.2, my + mh * 0.52, mx, my + mh * 0.52);
    ctx.bezierCurveTo(mx + mw * 0.2, my + mh * 0.52, mx + mw * 0.45, my + mh * 0.4, mx + mw * 0.5, my - mh * 0.05);
    ctx.bezierCurveTo(mx + mw * 0.62, my - mh * 0.55, mx + mw * 0.15, my - mh * 0.62, mx, my - mh * 0.28);
    ctx.closePath(); wV(q.mask, 1.5 * so); }
  // eyes: the engine's dots, "closed" arcs and "wide" eyes; plus small shifts of the dots (looking up/down) and
  // a flat line, drawn with the same pen
  const ex = q.head * 0.27, ey = P + q.head * 0.12;
  ctx.strokeStyle = INK; ctx.lineWidth = 1.1 * so; ctx.lineCap = "round";
  if (eyes === "closed") for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * ex, P + q.head * 0.1, 1.6, 0.1, Math.PI - 0.1); ctx.stroke(); }
  else if (eyes === "wide") { F(-q.head * 0.28, P + q.head * 0.1, 3.4, "#ffffff"); F(q.head * 0.28, P + q.head * 0.1, 3.4, "#ffffff"); F(-q.head * 0.28, P + q.head * 0.14, 1.7, INK); F(q.head * 0.28, P + q.head * 0.14, 1.7, INK); }
  else if (eyes === "flat") for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * ex - 1.6, ey); ctx.lineTo(s * ex + 1.6, ey); ctx.stroke(); }
  else {
    const dy = eyes === "up" ? -0.9 : eyes === "down" ? 0.8 : 0, dx = eyes === "up" ? 0.6 : 0;
    F(-ex + dx, ey + dy, 1.5, INK); F(ex + dx, ey + dy, 1.5, INK);
    if (eyes === "worry") { ctx.beginPath(); ctx.moveTo(-ex - 1.8, ey - 3); ctx.lineTo(-ex + 1.2, ey - 3.8); ctx.moveTo(ex + 1.8, ey - 3); ctx.lineTo(ex - 1.2, ey - 3.8); ctx.stroke(); }
  }
  // mouth: the engine's smile arc or its round singing mouth; a frown is the same arc turned over
  const my = P + q.head * 0.38;
  if (mouth === "open") { ctx.beginPath(); ctx.ellipse(0, my + 1.2, 1.8, 2.2 + Math.sin(t * 12) * 0.5, 0, 0, 7); ctx.fillStyle = INK; ctx.fill(); }
  else if (mouth === "frown") { ctx.beginPath(); ctx.arc(0, my + 2.4, 2.2, Math.PI + 0.35, Math.PI * 2 - 0.35); ctx.stroke(); }
  else if (mouth === "wobble") { ctx.beginPath(); ctx.moveTo(-2, my + 1); ctx.lineTo(-0.7, my + 1.6); ctx.lineTo(0.7, my + 0.6); ctx.lineTo(2, my + 1.3); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(0, my, 2.2, 0.2, Math.PI - 0.2); ctx.stroke(); }
  // what he wears (ball-wear.js order): the spare jacket, then Mops's beard, then the boomerangs
  if (jacket) {
    const wd = q.bodyW, top = -T - R + 2, hem = -T + 3;
    const paint = (fill, lw) => { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw * so; ctx.strokeStyle = INK; ctx.stroke(); };
    ctx.beginPath(); ctx.moveTo(-wd * 0.55, top - 1); ctx.quadraticCurveTo(-wd * 1.04, top, -wd * 1.04, top + 5); ctx.lineTo(-wd * 1.1, hem); ctx.lineTo(wd * 1.1, hem); ctx.lineTo(wd * 1.04, top + 5); ctx.quadraticCurveTo(wd * 1.04, top, wd * 0.55, top - 1); ctx.closePath(); paint("#3478f6", 1.3);
    ctx.beginPath(); ctx.moveTo(-wd * 0.26, top - 1); ctx.lineTo(-wd * 0.1, hem); ctx.lineTo(wd * 0.1, hem); ctx.lineTo(wd * 0.26, top - 1); ctx.closePath(); paint(q.fur, 1);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * wd * 0.26, top - 1); ctx.lineTo(s * wd * 0.62, top - 0.5); ctx.lineTo(s * wd * 0.2, top + R * 0.26); ctx.closePath(); paint("#3478f6", 1); }
    ctx.beginPath(); ctx.rect(wd * 0.36, top + R * 0.3, wd * 0.4, R * 0.2); paint("#2456b0", 0.9);
    for (const kk of [0.45, 0.72]) F(-wd * 0.2, top + R * kk, 0.9, "#ffffff");
    // the sleeve over the upper part of his near arm, and over the far arm the same way when it is raised in front
    const sleeve = (a) => {
      const bent = a.e !== a.h, ex2 = bent ? a.e.x : a.s.x + (a.h.x - a.s.x) * 0.6, ey2 = bent ? a.e.y : a.s.y + (a.h.y - a.s.y) * 0.6;
      ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.lineWidth = 4.2 + 2.2 * so; ctx.beginPath(); ctx.moveTo(a.s.x, a.s.y); ctx.lineTo(ex2, ey2); ctx.stroke();
      ctx.strokeStyle = "#3478f6"; ctx.lineWidth = 4.2; ctx.stroke();
    };
    sleeve(na);
    if (pawOverFace) F(na.h.x, na.h.y, 2.2, q.mask);
  } else if (pawOverFace) F(na.h.x, na.h.y, 2.2, q.mask);
  if (beardOn) {
    ctx.save();
    if (scratch) { ctx.translate(0, -22.5); ctx.rotate(Math.sin(t * 16) * 0.08); ctx.translate(0, 22.5); }
    beard(0, -22.5, 1, 0.6, 0, 2 * so);
    ctx.restore();
    if (scratch) F(na.h.x, na.h.y, 2.2, q.mask);
  } else if (lap) {
    beard(7, -13, 1, 0.6, Math.PI / 2, 2 * so);
    F(fa.h.x, fa.h.y, 2.2, q.mask); F(na.h.x, na.h.y, 2.2, q.mask);
  }
  if (!plain) { boomerang(-1, "#e23b3b"); boomerang(1, "#3d8cf0"); }
  ctx.restore();
}

function drawMops(ctx, x, y, size, mood) {
  const INK = "#1e2430";
  const w = " " + String(mood || "idle").toLowerCase() + " ", has = (s) => w.indexOf(" " + s + " ") >= 0;
  const t = performance.now() / 1000;
  const k = (size / 53) * 1.15; // the engine draws Mops at 1.15 times Squatch's scale
  const q = Math.min(2, 6.5 / k), so = q / 2; // outline (2 units), thinner when drawn big
  const f = has("right") ? 1 : -1;
  const walk = has("walk"), sit = has("sit"), rear = has("rear") || has("win"), bow = has("bow") || has("lose");
  const think = has("think"), gloat = has("gloat"), groan = has("groan"), talk = has("talk"), bleat = has("bleat");
  const shrug = has("shrug"), butt = has("headbutt");
  const beardLen = has("longbeard") ? 1 : 0.5; // snipped to half once he gave his beard to Squatch (mops-beard.js)
  const XV = (cx, cy, rx, ry, n, amp, st) => {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = st + (i / n) * Math.PI * 2, px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
      if (i === 0) { ctx.moveTo(px, py); continue; }
      const m = st + ((i - 0.5) / n) * Math.PI * 2;
      ctx.quadraticCurveTo(cx + Math.cos(m) * (rx + amp * 1.6), cy + Math.sin(m) * (ry + amp * 1.6), px, py);
    }
    ctx.closePath();
  };
  const wV = (fill, lw) => { ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = "round"; ctx.stroke(); } };
  const r = (fill, lw) => { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); } };
  const St = (x0, y0, x1, y1, lw, col, out) => {
    ctx.lineCap = "round";
    if (out) { ctx.strokeStyle = INK; ctx.lineWidth = lw + out * 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  };
  const C = (pts, col, lw) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(); };
  const F = (cx, cy, rr, col) => { ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.fillStyle = col; ctx.fill(); };

  // ---- the pose: head tilt (about his neck), head drop (the engine's headDrop), body lean, bounce ----
  let A = 0, headRot = 0, bodyRot = 0, bob = 0, pivotX = -12, eyes = "", mouth = "smile", lunge = 0;
  if (think) { headRot = 0.16 + Math.sin(t * 2) * 0.03; A = 1.5; }
  if (gloat) { headRot = -0.18; bob = -Math.abs(Math.sin(t * 4)) * 0.8; }
  if (groan) { A = 5; eyes = "closed"; mouth = "o"; headRot = 0.08; }
  if (bow) { A = 6; bodyRot = 0.1; pivotX = -12; eyes = "closed"; }
  if (rear) { bodyRot = -0.42 + Math.sin(t * 6) * 0.04; pivotX = -12; mouth = "o"; headRot = -0.1; }
  if (talk) mouth = Math.sin(t * 12) > 0 ? "o" : "smile";
  if (bleat) { headRot = -0.3; mouth = "o"; }
  if (shrug) { headRot = Math.sin(t * 3) * 0.12; bob = -Math.abs(Math.sin(t * 3)) * 1.2; }
  if (butt) { headRot = 0.35; lunge = Math.max(0, Math.sin(t * 6)) * 3; }
  const d = walk ? Math.sin(t * 8) * 2 : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * f, k);
  // shadow
  ctx.beginPath(); ctx.ellipse(0, 1, 22, 3.5, 0, 0, 7); ctx.fillStyle = "rgba(30,36,48,.15)"; ctx.fill();
  ctx.translate(lunge + (rear ? 6 : 0), bob + (sit ? 7 : 0)); // (rearing: step forward so his tail stays where it was)
  if (bodyRot) { ctx.translate(pivotX, 0); ctx.rotate(bodyRot); ctx.translate(-pivotX, 0); }
  // legs: near legs white, far legs light grey, dark hooves (Fe)
  [[-12, d], [-6, -d], [6, d], [12, -d]].forEach(([lx, dd], i) => {
    const front = lx > 0, top = sit ? -4 : -10;
    let ex = lx + dd, ey = 0;
    if (rear && front) { ex = lx + 6 + (i === 3 ? 2 : 0); ey = -5; } // front legs lifted off the floor
    St(lx, top, ex, ey, 3.4, i % 2 ? "#ffffff" : "#dfe3e8", q);
    St(lx + (ex - lx) * 0.75, ey - 2.5 * (sit ? 0.4 : 1), ex, ey, 3.4, "#4a505c", 0);
  });
  // tail, body, blue work shirt, collar, pocket, pocket tag (Fe, ganitor.js)
  XV(-19, -24, 3, 4.5, 6, 1, 0); wV("#ffffff", q);
  XV(0, -17, 17, 9, 14, 2, 0); wV("#ffffff", q);
  ctx.beginPath(); ctx.ellipse(0, -17, 18, 10, 0, Math.PI * 1.09, Math.PI * 1.91); ctx.lineTo(16, -12); ctx.quadraticCurveTo(0, -10, -16, -12); ctx.closePath(); r("#3478f6", 1.2 * so);
  [[4, -24.6, 8, -18.6, 10.5, -23.8], [9.5, -24.2, 12.5, -18.8, 14.5, -24.6]].forEach(([a, b, c2, d2, f2, g2]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c2, d2); ctx.lineTo(f2, g2); ctx.closePath(); r("#3478f6", 1 * so); });
  ctx.beginPath(); ctx.moveTo(4.5, -19); ctx.arcTo(9, -19, 9, -13, 1.5); ctx.arcTo(9, -13, 3, -13, 1.5); ctx.arcTo(3, -13, 3, -19, 1.5); ctx.arcTo(3, -19, 9, -19, 1.5); ctx.closePath(); r("#3478f6", 1 * so);
  ctx.beginPath(); ctx.moveTo(1.2 + 0.9, -21.9); ctx.arcTo(10.8, -21.9, 10.8, -17.5, 0.9); ctx.arcTo(10.8, -17.5, 1.2, -17.5, 0.9); ctx.arcTo(1.2, -17.5, 1.2, -21.9, 0.9); ctx.arcTo(1.2, -21.9, 10.8, -21.9, 0.9); ctx.closePath();
  ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 0.8 * so; ctx.strokeStyle = "#1d4fb8"; ctx.stroke();
  ctx.lineWidth = Math.max(0.35, 0.48 * so); ctx.strokeStyle = "rgba(30,36,48,.6)"; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(2.8, -20.4); ctx.lineTo(9.2, -20.4); ctx.moveTo(2.8, -18.8); ctx.lineTo(7.15, -18.8); ctx.stroke();
  // head (beard, ears, fluff, horns, eye, cheek, mouth), tilted about his neck
  ctx.save();
  ctx.translate(13, -22); ctx.rotate(headRot); ctx.translate(-13, 22);
  const bs = (beardLen * 26.5 - 4.5) / 22, bY = (v) => (v <= -3 ? -25 + (v + 25) * bs : v - 22 + 22 * bs);
  ctx.beginPath();
  ctx.moveTo(14.5, -25 + A); ctx.quadraticCurveTo(12.5, bY(-12), 14, bY(-2));
  ctx.lineTo(15, bY(1)); ctx.lineTo(16.5, bY(-2.5)); ctx.lineTo(18, bY(1.5)); ctx.lineTo(19.5, bY(-2)); ctx.lineTo(21, bY(1)); ctx.lineTo(22.5, bY(-3));
  ctx.quadraticCurveTo(25, bY(-13), 23.5, -25 + A); ctx.closePath(); wV("#f4f5f8", q);
  C([17, bY(-18), 17.5, bY(-5)], "#c9ced8", 0.8); C([20.5, bY(-16), 20, bY(-5)], "#c9ced8", 0.8);
  [[8.5, -0.35, -1], [25.5, 0.35, 1]].forEach(([x0, rot, kk]) => { ctx.beginPath(); ctx.ellipse(x0, -31 + A, 5, 2.4, rot, 0, 7); wV("#ffffff", 1.6 * so); ctx.beginPath(); ctx.ellipse(x0 + kk * 0.8, -30.8 + A, 3, 1.1, rot, 0, 7); ctx.fillStyle = "#f6b3c2"; ctx.fill(); });
  XV(17, -29 + A, 7, 7, 10, 1.6, 0); wV("#ffffff", q);
  ctx.beginPath();
  ctx.moveTo(13, -34 + A); ctx.quadraticCurveTo(10, -44 + A, 5, -44 + A); ctx.quadraticCurveTo(2, -43 + A, 3, -40 + A);
  ctx.moveTo(20, -35 + A); ctx.quadraticCurveTo(22, -45 + A, 27, -45 + A); ctx.quadraticCurveTo(30, -44 + A, 29, -41 + A);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6 + 2 * so; ctx.lineCap = "round"; ctx.stroke();
  ctx.strokeStyle = "#c9ad84"; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(17.5, -29 + A);
  eyes === "closed" ? ctx.lineTo(21, -29 + A) : ctx.quadraticCurveTo(19.25, -30.4 + A, 21, -29 + A);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.2 * so; ctx.lineCap = "round"; ctx.stroke();
  F(23.5, -26.5 + A, 1.1, "#f2a7b6");
  if (mouth === "o") { ctx.beginPath(); ctx.ellipse(22, -24 + A, 1.4, 1.9, 0, 0, 7); ctx.fillStyle = INK; ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(19.5, -25 + A); ctx.quadraticCurveTo(21.3, -23.4 + A, 23.2, -24.8 + A); ctx.strokeStyle = INK; ctx.lineWidth = 1 * so; ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}
/* ===== APPROVED ART END ===== */



/* ================================================ places and things ================================================ */
/* ===== APPROVED YELLOW START (Dec 10, v2: the rubber band) =====
   The game's one "go here and act" highlight, ported from github.com/catolandingham/space-snack-quest:
   src/modules/outline.js (OUTLINE, bandPoints, bandOutline, hull, shrink) as it is really drawn by src/modules/bridge.js
   drawGoalOutline (DECISIONS.md "The yellow highlight is a rubber band round the thing", Brian 2026-12-05, picked "Band"):
     - the shape: a RUBBER BAND, the convex hull of the thing's own drawn pixels (read from the drawing, never a typed box),
       padded 4 px, cut down to at most 12 straight sides, corners slightly rounded (radius 7). Never wavy, never a circle or arrow.
     - the line: gold #ffcf33, 7.5 px wide on the game's 960-wide picture, dashes 12 on / 8.4 off, ROUND dash ends and
       round corners (what the game really draws: probed in the running game, lineCap and lineJoin "round"), no glow.
     - the motion: none but a gentle fade in and out (alpha 0.85 + 0.15 sin 4t). The dashes do not march.
     - whoever stands in front of the thing covers its line (draw it before the people).
   Our screens are smaller than 960, so width, dashes and padding scale with the screen (same ratios), never under 3 px wide. */
const GO_YELLOW = "#ffcf33";
function goScale(screenW) { return Math.max(0.4, Math.min(1, (screenW || 960) / 960)); }
function goLine(ctx, tSec, screenW) {
  const k = goScale(screenW);
  ctx.globalAlpha = 0.85 + 0.15 * Math.sin((tSec || 0) * 4);
  ctx.setLineDash([12 * k, 12 * 0.7 * k]); ctx.lineDashOffset = 0;
  ctx.lineWidth = 7.5 * k; ctx.strokeStyle = GO_YELLOW; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.shadowBlur = 0;
}
const goCross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function goHull(p) { // (outline.js hull)
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && goCross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of [...p].reverse()) { while (up.length > 1 && goCross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function goShrink(p, n) { // (outline.js shrink: cut a convex polygon down to n corners, only ever growing it)
  p = [...p];
  while (p.length > n) {
    const L = p.length; let best = -1, bq = null, ba = Infinity;
    for (let i = 0; i < L; i++) {
      const a = p[(i + L - 1) % L], b = p[i], c = p[(i + 1) % L], d = p[(i + 2) % L];
      const r = [b[0] - a[0], b[1] - a[1]], t = [c[0] - d[0], c[1] - d[1]], den = r[0] * t[1] - r[1] * t[0];
      if (Math.abs(den) < 1e-9) continue;
      const u = ((d[0] - a[0]) * t[1] - (d[1] - a[1]) * t[0]) / den, v = ((d[0] - a[0]) * r[1] - (d[1] - a[1]) * r[0]) / den;
      if (u < 1 || v < 1) continue;
      const q = [a[0] + r[0] * u, a[1] + r[1] * u], area = Math.abs(goCross(b, q, c)) / 2;
      if (area < ba) { ba = area; best = i; bq = q; }
    }
    if (best < 0) break;
    p[best] = bq; p.splice((best + 1) % L, 1);
  }
  return p;
}
// the band's corners round a set of points (the thing's edge pixels or its corners): hull, padded, at most 12 corners (outline.js bandPoints)
function goBandPoints(pts, screenW) {
  if (!pts.length) return [];
  const pad = Math.max(2, 4 * goScale(screenW)), pp = [];
  for (const [x, y] of goHull(pts)) for (let k = 0; k < 16; k++) pp.push([x + pad * Math.cos((k * Math.PI) / 8), y + pad * Math.sin((k * Math.PI) / 8)]);
  return goShrink(goHull(pp), 12);
}
// strokes the band round P (outline.js bandOutline: straight dashed sides, corners rounded with radius 7)
function goBand(ctx, P, tSec, screenW) {
  const n = P.length; if (n < 3) return;
  const r = 7 * goScale(screenW);
  ctx.save(); goLine(ctx, tSec, screenW); ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n];
    const q = (o, f) => [b[0] + (o[0] - b[0]) * f, b[1] + (o[1] - b[1]) * f];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), ld = Math.hypot(d[0] - b[0], d[1] - b[1]);
    const p1 = q(a, Math.min(0.4, r / la)), p2 = q(d, Math.min(0.4, r / ld));
    i ? ctx.lineTo(p1[0], p1[1]) : ctx.moveTo(p1[0], p1[1]);
    ctx.quadraticCurveTo(b[0], b[1], p2[0], p2[1]);
  }
  ctx.closePath(); ctx.stroke(); ctx.restore();
}
// a flat box (a square, a button): the band round its corners (round dash ends, like the game)
function goBox(ctx, x, y, w, h, tSec, screenW) { goBand(ctx, goBandPoints([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], screenW), tSec, screenW); }
// a round thing: the band round its circle
function goRound(ctx, cx, cy, rad, tSec, screenW) { const P = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; P.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]); } goBand(ctx, goBandPoints(P, screenW), tSec, screenW); }
// a pill-shaped thing (a rounded rect of corner radius rr): the band round its real outline
function goPill(ctx, x, y, w, h, rr, tSec, screenW) {
  rr = Math.min(rr, w / 2, h / 2); const P = [];
  for (const [cx, cy, a0] of [[x + w - rr, y + rr, -Math.PI / 2], [x + w - rr, y + h - rr, 0], [x + rr, y + h - rr, Math.PI / 2], [x + rr, y + rr, Math.PI]])
    for (let k = 0; k <= 6; k++) { const a = a0 + (k / 6) * (Math.PI / 2); P.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
  goBand(ctx, goBandPoints(P, screenW), tSec, screenW);
}
// a line between two points (the dots game): the band round the line as it is drawn (halfWidth thick)
function goSegment(ctx, ax, ay, bx, by, halfWidth, tSec, screenW) {
  const P = []; for (const [cx, cy] of [[ax, ay], [bx, by]]) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; P.push([cx + halfWidth * Math.cos(a), cy + halfWidth * Math.sin(a)]); }
  goBand(ctx, goBandPoints(P, screenW), tSec, screenW);
}
// The thing's own pixels -> its band. `draw(c)` draws just the thing (in screen units) on a spare canvas; its set pixels are the thing.
// `key` says when to read them again (the thing moved or changed).
const GO_CACHE = new Map();
function goThingDrawn(ctx, key, box, draw, tSec, screenW) {
  let P = GO_CACHE.get(key);
  if (!P) {
    const dpr = (ctx.getTransform && ctx.getTransform().a) || 1, s = Math.min(dpr, 2);
    const w = Math.max(1, Math.ceil(box.w * s)), h = Math.max(1, Math.ceil(box.h * s));
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true }); c.setTransform(s, 0, 0, s, -box.x * s, -box.y * s); draw(c);
    const d = c.getImageData(0, 0, w, h).data, pts = [];
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 24;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y) && !(on(x + 1, y) && on(x - 1, y) && on(x, y + 1) && on(x, y - 1))) pts.push([box.x + x / s, box.y + y / s], [box.x + (x + 1) / s, box.y + (y + 1) / s]);
    P = goBandPoints(pts, screenW);
    if (GO_CACHE.size > 60) GO_CACHE.clear();
    GO_CACHE.set(key, P);
  }
  goBand(ctx, P, tSec, screenW);
}
// The thing as it is on screen right now (drawn before the people): reads the canvas inside `box` (a little bigger than the thing),
// takes the colours on the box's edge as the floor and wall, and the rest as the thing (outline.js thingMask, without gap closing).
function goThingOnScreen(ctx, key, box, tSec, screenW) {
  let P = GO_CACHE.get(key);
  if (!P) {
    const m = ctx.getTransform(), X = Math.round(box.x * m.a + m.e), Y = Math.round(box.y * m.d + m.f), w = Math.max(1, Math.round(box.w * m.a)), h = Math.max(1, Math.round(box.h * m.d));
    let d; try { d = ctx.getImageData(X, Y, w, h).data; } catch (e) { return goBox(ctx, box.x, box.y, box.w, box.h, tSec, screenW); }
    const at = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; }, near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= 38;
    const bg = []; const addBg = (c) => { if (!bg.some((b) => near(b, c))) bg.push(c); };
    for (let x = 0; x < w; x++) (addBg(at(x, 0)), addBg(at(x, h - 1))); for (let y = 0; y < h; y++) (addBg(at(0, y)), addBg(at(w - 1, y)));
    const out = new Uint8Array(w * h), st = [];
    const push = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const k = y * w + x; if (out[k] || !bg.some((b) => near(b, at(x, y)))) return; out[k] = 1; st.push(k); };
    for (let x = 0; x < w; x++) (push(x, 0), push(x, h - 1)); for (let y = 0; y < h; y++) (push(0, y), push(w - 1, y));
    while (st.length) { const k = st.pop(), x = k % w, y = (k - x) / w; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
    const pts = [], on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !out[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y) && !(on(x + 1, y) && on(x - 1, y) && on(x, y + 1) && on(x, y - 1))) pts.push([box.x + x / m.a, box.y + y / m.d], [box.x + (x + 1) / m.a, box.y + (y + 1) / m.d]);
    P = pts.length ? goBandPoints(pts, screenW) : goBandPoints([[box.x, box.y], [box.x + box.w, box.y + box.h], [box.x, box.y + box.h], [box.x + box.w, box.y]], screenW);
    if (GO_CACHE.size > 60) GO_CACHE.clear();
    GO_CACHE.set(key, P);
  }
  goBand(ctx, P, tSec, screenW);
}
/* ===== APPROVED YELLOW END ===== */
/* ===== SHIP UI START (Dec 10: approved speech bubble, approved SKIP, rules card, pause; same in all seven ship files) =====
   Ported from github.com/catolandingham/space-snack-quest:
   - Speech bubble: src/game/60-frame-draw.js (the bubble: white, dark outline 4 (3 when small), corners 18, width
     max(110, text + 44), height lines x (size + 6) + 32 with a name tag (18 without), 24 above the speaker's head, never
     above y 24; the name tag on its top edge at (x + 16, y - 24), 30 high, corners 12, outline 3, 17 px 800, colours from
     the engine's Ds table (00-core.js): Squatch #b5562a, Mops #2bc48a (dark words), Isfred #e5533d, UPS #2b3a67) and
     src/modules/bubble-tail.js (the tail: a thin wedge, half width 10, from the bubble's edge facing the speaker to his
     head box, drawn AFTER the bubble, with a patch over the seam so the tail opens into it; no line across it).
     No "more" dots (docs/MORNING-LINES-FOR-BRIAN.md line 18: removed; the button is the only cue). No pop/scale.
   - SKIP: src/modules/skip.js (SKIP_BUTTON_CSS): 44 px high, at least 44 wide, padding 14, white #fff, words #1e2430,
     2 px #1e2430 border, corners 14, 14 px weight 800, top right 6 px in, words "SKIP · thing", never yellow; on a
     watch-only stretch it comes up 3 s in (DECISIONS.md "SKIP at 3 seconds"; CLAUDE.md "up 3 s in, white, top right"),
     a tap jumps to where the stretch would have ended. No tap-anywhere skip.
   - Rules card: the repo's card look (60-frame-draw.js switch card: #1e2430, white title 800, light-blue #8fdcff lines
     700); it waits for its button, like every card. The "?" button uses the SKIP button's look. PROPOSED. */
const SS_INK = "#1e2430";
const SS_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
const SS_NAMES = { sq: ["Squatch", "#b5562a", "#ffffff"], mops: ["Mops", "#2bc48a", "#1e2430"], official: ["Isfred Bar Neshuman", "#e5533d", "#ffffff"], ups: ["UPS", "#2b3a67", "#ffffff"], pilot: ["Pilot", "#2b3a67", "#ffffff"] };
const SS_TAIL = { half: 10, inset: 3, edgeKeep: 24, sideKeep: 16 };
const SS_SKIP = { after: 3, target: 44 };
function ssClamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function ssRR(ctx, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function ssPaint(ctx, fill, lw) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = SS_INK; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); } }
// bubble-tail.js tailPlan + drawBubbleTail (speech), as-is
function ssTail(ctx, b, t, fill, lw) {
  const cx = (t.x0 + t.x1) / 2, cy = (t.y0 + t.y1) / 2, below = t.y0 >= b.y + b.h - 4, above = t.y1 <= b.y + 4;
  const side = below ? "bottom" : above ? "top" : cx > b.x + b.w ? "right" : cx < b.x ? "left" : "bottom";
  const ek = Math.min(SS_TAIL.edgeKeep, b.w / 2), sk = Math.min(SS_TAIL.sideKeep, b.h / 2);
  const base = side === "bottom" ? { x: ssClamp(cx, b.x + ek, b.x + b.w - ek), y: b.y + b.h } : side === "top" ? { x: ssClamp(cx, b.x + ek, b.x + b.w - ek), y: b.y }
    : side === "right" ? { x: b.x + b.w, y: ssClamp(cy, b.y + sk, b.y + b.h - sk) } : { x: b.x, y: ssClamp(cy, b.y + sk, b.y + b.h - sk) };
  const i = SS_TAIL.inset, tip = { x: ssClamp(base.x, Math.min(t.x0 + i, cx), Math.max(t.x1 - i, cx)), y: ssClamp(base.y, Math.min(t.y0 + i, cy), Math.max(t.y1 - i, cy)) };
  const out = side === "bottom" ? { x: 0, y: 1 } : side === "top" ? { x: 0, y: -1 } : side === "right" ? { x: 1, y: 0 } : { x: -1, y: 0 }, along = { x: Math.abs(out.y), y: Math.abs(out.x) };
  const h = SS_TAIL.half;
  ctx.save(); ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(base.x - along.x * h, base.y - along.y * h); ctx.lineTo(tip.x, tip.y); ctx.lineTo(base.x + along.x * h, base.y + along.y * h); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = SS_INK; ctx.stroke();
  const k = h - lw * 0.7, inn = lw + 1.5, o = 1.5;
  ctx.beginPath();
  ctx.moveTo(base.x - along.x * k - out.x * inn, base.y - along.y * k - out.y * inn); ctx.lineTo(base.x + along.x * k - out.x * inn, base.y + along.y * k - out.y * inn);
  ctx.lineTo(base.x + along.x * k * 0.8 + out.x * o, base.y + along.y * k * 0.8 + out.y * o); ctx.lineTo(base.x - along.x * k * 0.8 + out.x * o, base.y - along.y * k * 0.8 + out.y * o);
  ctx.closePath(); ctx.fill(); ctx.restore();
  return { side, base, tip };
}
function ssWrap(ctx, text, maxW) { const words = String(text).split(" "), lines = []; let cur = ""; for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } cur && lines.push(cur); return lines; }
/* ssBubble(ctx, o): o.text; o.who ("sq", "mops", "official", "ups", "pilot") or o.name/o.color/o.nameInk; o.head = the
   speaker's head box { x0, y0, x1, y1 } (the tail ends in it); o.W, o.H the screen; o.px the words' size; o.maxW;
   o.small (outline 3); o.alpha; o.minY (keep its top below this); o.ear (an overheard line: the repo's ear icon, 30 wider); o.at(w, h) -> { x, y } to place it yourself (beside someone, say); o.minX/o.maxX to keep
   it in part of the screen. Returns { x, y, w, h }. */
function ssBubble(ctx, o) {
  const px = o.px || 20, lw = o.small ? 3 : 4, nm = o.who && SS_NAMES[o.who], name = o.name != null ? o.name : nm ? nm[0] : "";
  const color = o.color || (nm ? nm[1] : "#59657d"), nameInk = o.nameInk || (nm ? nm[2] : "#ffffff");
  ctx.save(); ctx.globalAlpha *= o.alpha == null ? 1 : Math.max(0, Math.min(1, o.alpha));
  ctx.font = "800 " + px + "px " + SS_FONT;
  const maxW = Math.max(150, Math.min(o.maxW || 470, (o.W || 960) - 20));
  const lines = ssWrap(ctx, o.text, maxW - 44), tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  let nw = 0; if (name) { ctx.font = "800 17px " + SS_FONT; nw = ctx.measureText(name).width + 26; }
  const EAR = o.ear ? 30 : 0, w = Math.min(maxW + EAR, Math.max(110, tw + 44, name ? nw + 32 : 0) + EAR), h = lines.length * (px + 6) + (name ? 32 : 18);
  const hd = o.head, cx = (hd.x0 + hd.x1) / 2, lo = o.minX != null ? o.minX : 10, hi = (o.maxX != null ? o.maxX : (o.W || 960) - 10) - w;
  let x = ssClamp(cx - w / 2, lo, Math.max(lo, hi)), y = Math.max(o.minY != null ? o.minY : name ? 34 : 10, hd.y0 - h - 24);
  if (o.at) { const p = o.at(w, h, nw); x = p.x; y = p.y; }
  if (o.H) y = Math.min(y, o.H - h - 6);
  ssRR(ctx, x, y, w, h, 18); ssPaint(ctx, "#ffffff", lw);
  const bx = { x, y, w, h };
  const overlaps = hd.x1 > x && hd.x0 < x + w && hd.y1 > y && hd.y0 < y + h;
  // a tail out of the top must clear the name tag (Brian, Dec 10: "a line ... cuts through red talk box"): aim it at the part of
  // the head box right of the tag
  let th = hd; if (name && hd.y1 <= y + 4) { const k = x + 16 + nw + SS_TAIL.half + 8; if (k > (hd.x0 + hd.x1) / 2 - SS_TAIL.half && k <= hd.x1 - SS_TAIL.inset && k <= x + w - SS_TAIL.edgeKeep) th = { x0: k, y0: hd.y0, x1: Math.max(k, Math.min(hd.x1, 2 * k - hd.x0)), y1: hd.y1 }; }
  if (!overlaps) ssTail(ctx, bx, th, "#ffffff", lw);
  if (name) {
    ssRR(ctx, x + 16, y - 24, nw, 30, 12); ssPaint(ctx, color, 3);
    ctx.font = "800 17px " + SS_FONT; ctx.fillStyle = nameInk; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(name, x + 16 + nw / 2, y - 9);
  }
  ctx.font = "800 " + px + "px " + SS_FONT; ctx.fillStyle = SS_INK; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (EAR) { ctx.beginPath(); ctx.arc(x + 22, y + h / 2 - 2, 9, Math.PI * 0.9, Math.PI * 2.3); ctx.strokeStyle = SS_INK; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.stroke(); } // the repo's ear icon (60-frame-draw.js ~1279)
  lines.forEach((l, i) => ctx.fillText(l, x + EAR + (w - EAR) / 2, y + (name ? 16 : 9) + (px + 6) / 2 + i * (px + 6)));
  ctx.restore();
  return bx;
}
// SKIP: skip.js's button, drawn in the canvas. label "SKIP · thing".
function ssSkipRect(ctx, W, label) { ctx.save(); ctx.font = "800 14px " + SS_FONT; const w = Math.max(SS_SKIP.target, Math.ceil(ctx.measureText(label).width) + 32); ctx.restore(); return { x: W - w - 6, y: 6, w, h: SS_SKIP.target }; }
function ssDrawSkip(ctx, r, label) { ctx.save(); ssRR(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 14); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = SS_INK; ctx.stroke(); ctx.font = "800 14px " + SS_FONT; ctx.fillStyle = SS_INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1); ctx.restore(); }
// the "?" (rules) button: the same look, left of SKIP
function ssHelpRect(skipR) { return { x: skipR.x - SS_SKIP.target - 8, y: skipR.y, w: SS_SKIP.target, h: SS_SKIP.target }; }
function ssDrawHelp(ctx, r) { ctx.save(); ssRR(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 14); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = SS_INK; ctx.stroke(); ctx.font = "900 20px " + SS_FONT; ctx.fillStyle = SS_INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", r.x + r.w / 2, r.y + r.h / 2 + 1); ctx.restore(); }
// a menu button in the same white look (HOW TO PLAY on the start screens)
function ssDrawWhiteButton(ctx, r, label, px) { ctx.save(); ssRR(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 14); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = SS_INK; ctx.stroke(); ctx.font = "800 " + (px || 16) + "px " + SS_FONT; ctx.fillStyle = SS_INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1); ctx.restore(); }
// ---- buttons, as the real game draws them (repo: 90-input-shell.js big button, scoreboard.js NEXT, continue.js, spacesuit-parkour.js) ----
// "go": the green go-on button (OK, NEXT, PLAY AGAIN, GOT IT): flat #2bc48a, 3px dark border, white 800 words, a pill; pressed = darker (#1f9a6c), never smaller, no drop shadow.
// "plain": every other button (a choice, BACK, a mode): flat white, 2px dark border, corner 14, dark 800 words (the SKIP look).
// A button is never outlined in yellow. The one yellow thing on a button is the soft pulsing ring the real big button gets when
// it has waited 3 s for a tap ("!NEXT": box-shadow 0 to 14px of rgba(255,207,51,.9) fading, 0.9 s, ease-in-out).
function ssDrawBtn(ctx, r, label, o) {
  o = o || {}; const go = o.kind === "go", px = o.px || 18, rad = go ? r.h / 2 : (o.rad || 14), bw = go ? 3 : (o.bw || 2);
  ctx.save(); if (o.dim) ctx.globalAlpha = 0.4;
  ssRR(ctx, r.x + bw / 2, r.y + bw / 2, r.w - bw, r.h - bw, rad);
  ctx.fillStyle = go ? (o.pressed ? "#1f9a6c" : "#2bc48a") : (o.pressed ? "#dfe5ef" : (o.fill || "#ffffff")); ctx.fill();
  ctx.lineWidth = bw; ctx.strokeStyle = go ? SS_INK : SS_INK; ctx.stroke();
  if (label) { ctx.font = "800 " + px + "px " + SS_FONT; ctx.fillStyle = go ? "#ffffff" : SS_INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1); }
  ctx.restore();
}
function ssPulseRing(ctx, r, tSec, rad) {
  const p = (tSec % 0.9) / 0.9, h = p < 0.5 ? p / 0.5 : 1 - (p - 0.5) / 0.5, k = h * h * (3 - 2 * h), sp = 14 * k;
  if (sp < 0.5) return; rad = rad == null ? r.h / 2 : rad;
  ctx.save(); ctx.beginPath(); ctx.roundRect(r.x - sp, r.y - sp, r.w + 2 * sp, r.h + 2 * sp, rad + sp); ctx.roundRect(r.x, r.y, r.w, r.h, rad);
  ctx.fillStyle = "rgba(255,207,51," + (0.9 * (1 - k)).toFixed(3) + ")"; ctx.fill("evenodd"); ctx.restore();
}
/* The rules card. R = { open, title, lines, button, diagram(ctx, x, y, w, h) }. Draws it over everything; returns the
   close button's rect (also kept in R.closeRect). Nothing moves on while it is open (the game is paused: ssPauser). */
function ssDrawRules(ctx, W, H, R) {
  if (!R.open) return null;
  ctx.save();
  ctx.fillStyle = "rgba(10,14,30,0.72)"; ctx.fillRect(0, 0, W, H);
  const cw = Math.min(W - 24, 560), pad = 22, tp = 26, lp = W < 500 ? 17 : 19, lh = lp * 1.35;
  ctx.font = "700 " + lp + "px " + SS_FONT;
  const rows = []; R.lines.forEach((l, i) => ssWrap(ctx, (i + 1) + ". " + l, cw - pad * 2).forEach((r, k) => rows.push({ r, first: k === 0 })));
  const dh = R.diagram ? Math.min(130, H * 0.16) : 0, bh = 52;
  const ch = Math.min(H - 24, pad + tp + 18 + rows.length * lh + (dh ? dh + 16 : 0) + 16 + bh + pad);
  const cx = (W - cw) / 2, cy = Math.max(12, (H - ch) / 2);
  ssRR(ctx, cx, cy, cw, ch, 22); ssPaint(ctx, "#1e2430", 0); ctx.lineWidth = 4; ctx.strokeStyle = "#ffffff"; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "800 " + tp + "px " + SS_FONT;
  ctx.fillText(R.title, W / 2, cy + pad + tp / 2);
  let y = cy + pad + tp + 18;
  if (dh) { R.diagram(ctx, cx + pad, y, cw - pad * 2, dh); y += dh + 16; }
  ctx.font = "700 " + lp + "px " + SS_FONT; ctx.fillStyle = "#8fdcff"; ctx.textAlign = "left";
  for (const row of rows) { ctx.fillText(row.r, cx + pad + (row.first ? 0 : 22), y + lh / 2); y += lh; }
  const bw = Math.min(200, cw - pad * 2), br = { x: W / 2 - bw / 2, y: cy + ch - pad - bh, w: bw, h: bh };
  ssDrawBtn(ctx, br, R.button || "GOT IT", { kind: "go", px: 20, pressed: R.pressed });
  ctx.restore();
  R.closeRect = br; R.cardRect = { x: cx, y: cy, w: cw, h: ch }; R.linePx = lp; return br;
}
// a tap while the card is open: only its button does anything. Returns true if the tap belonged to the card.
function ssRulesTap(R, x, y, onClose) {
  if (!R.open) return false;
  const b = R.closeRect; if (b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { R.open = false; onClose && onClose(); }
  return true;
}
/* A pausable clock for one game: inside startShipGame, `performance`, `setTimeout`, `clearTimeout` and
   `requestAnimationFrame` are this pauser's, so nothing in the game moves on while the rules card is open. */
function ssPauser() {
  let paused = false, off = 0, at = 0, n = 0, frames = 0; const ids = new Map(), held = [];
  const real = () => window.performance.now();
  const P = {
    now: () => (paused ? at : real()) - off,
    get paused() { return paused; },
    get frames() { return frames; },
    pause() { if (!paused) { paused = true; at = real(); } },
    resume() { if (!paused) return; off += real() - at; paused = false; held.splice(0).forEach(([id, fire]) => { if (ids.has(id)) ids.set(id, window.setTimeout(fire, 250)); }); },
  };
  P.perf = { now: P.now };
  P.setTimeout = (fn, ms, ...a) => { const id = ++n; const fire = () => { if (!ids.has(id)) return; if (paused) { held.push([id, fire]); return; } ids.delete(id); fn(...a); }; ids.set(id, window.setTimeout(fire, ms)); return id; };
  P.clearTimeout = (id) => { const r = ids.get(id); if (r !== undefined) window.clearTimeout(r); ids.delete(id); };
  P.raf = (cb) => window.requestAnimationFrame(() => { frames++; cb(P.now()); });
  return P;
}
/* ===== SHIP UI END ===== */

/* ===== APPROVED SCENERY START (Leg 1; from art-port-style port of the repo's own drawings, Dec 10) ===== */
/* ==================================================================================================================
   SCENERY from github.com/catolandingham/space-snack-quest, ported as drawn there (shapes, colors, outline weights).
   - Stormtop: the opening card's picture (src/game/60-frame-draw.js, the "jupiter" card in function M5): a white dome
     with a red flag on white clouds above a banded Jupiter (Ut in src/game/00-core.js).
   - The ship: the UPS ship docked in the loading bay's window (docs/locked-rooms/delivery_room.py, _window).
   - The gas stop: Chapter 2's Gloop's Gas & Grub lot (src/game/20-ch2.js, function JA): dark sky, tan ground, cream
     building with a navy sign, red pump, the ship on its pedestal.
   - Mars: the title screen's Mars (Ut "mars").
   - The window: the bay window's look (delivery_room.py): flat navy sky with white dots, dark frame, a sill.
   PROPOSED (nothing like it is drawn in the repo): the gas stop seen from space as a small rock; the ship's flames;
   the ship leaving from beside the dome; the whole cabin. A change from the repo: the dome's four windows are the
   ship's porthole blue (#8fdcff), not the card's gold (#ffcf33), because yellow is only for "go here".
   ================================================================================================================== */
const SC_INK = "#1e2430";
// Ut() in 00-core.js: a banded planet, outlined. (cx, cy, r) in the current units.
function drawBandedPlanet(ctx, kind, cx, cy, r, lw) {
  const bands = kind === "jupiter" ? ["#ffe9c9", "#f2a65a", "#ffd9a8", "#e98a4a", "#ffe9c9", "#f2a65a"] : kind === "mars" ? ["#e56b3d", "#d85a2f", "#ee7f52"] : ["#c9ced8", "#b5bcc8"];
  const d = (2 * r) / bands.length;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(cx - r, cy - r + i * d, 2 * r, d + 1); });
  if (kind === "jupiter") { ctx.beginPath(); ctx.ellipse(cx + r * 0.35, cy + r * 0.25, r * 0.2, r * 0.1, 0, 0, Math.PI * 2); ctx.fillStyle = "#e5533d"; ctx.fill(); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.lineWidth = lw; ctx.strokeStyle = SC_INK; ctx.stroke();
}
// the dome with its flag, in card units (origin: the card's own coordinates)
function drawDome(ctx, lw) {
  ctx.beginPath(); ctx.arc(480, 384, 66, Math.PI, 0); ctx.closePath(); fillStroke(ctx, "#eaf2ff", lw(3.5));
  rrPath(ctx, 404, 380, 152, 20, 6); fillStroke(ctx, "#ffffff", lw(3));
  for (const wx of [438, 466, 494, 522]) { rrPath(ctx, wx - 6, 352, 12, 14, 3); fillStroke(ctx, "#8fdcff", lw(2)); } // (the card's windows are gold, #ffcf33)
  ctx.beginPath(); ctx.moveTo(480, 318); ctx.lineTo(480, 288); ctx.lineWidth = lw(2.5); ctx.strokeStyle = SC_INK; ctx.lineCap = "round"; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(480, 288); ctx.lineTo(514, 295); ctx.lineTo(480, 302); ctx.closePath(); fillStroke(ctx, "#e5533d", lw(2));
}
// The opening card's picture. Origin = the middle of the dome's flat base-line (card point 480,384); s = scale (1 = the card's own size).
function drawStormtopOnJupiter(ctx, x, y, s) {
  const lw = (w) => Math.max(w, 2.2 / s);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-480, -384);
  drawBandedPlanet(ctx, "jupiter", 480, 1000, 560, lw(2.5));
  ctx.fillStyle = "#ffffff";
  for (const [cx, cy, r] of [[370, 440, 50], [440, 420, 62], [530, 422, 58], [600, 446, 44], [480, 456, 70]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); }
  drawDome(ctx, lw);
  ctx.restore();
}
// The UPS ship in the bay's window (delivery_room.py _window), hull centre (cx, cy), hull width W. Facing: the picture is front-on, so
// "dir" only says which side the flame is on. opts: flame (0..1, PROPOSED), down (0..1, PROPOSED), legs (0..1: the pedestal of the gas stop).
function drawShip(ctx, cx, cy, size, flame, down, legs, t) {
  const W = size * 1.3, k = W / 460, lw = (w) => Math.max(2, w * k * 1.6);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); // hull picture units: 460 x 184, centre (0, 0)
  const hx = -230, hy = -92;
  if (flame > 0) { // PROPOSED: a small flame from the back
    const f = flame * (110 + Math.sin(t * 40) * 14);
    ctx.beginPath(); ctx.moveTo(hx + 4, -40); ctx.lineTo(hx - f, 0); ctx.lineTo(hx + 4, 40); ctx.closePath(); fillStroke(ctx, "#f2a65a", lw(5) / k);
    ctx.beginPath(); ctx.moveTo(hx + 4, -20); ctx.lineTo(hx - f * 0.55, 0); ctx.lineTo(hx + 4, 20); ctx.closePath(); ctx.fillStyle = "#ffe9c9"; ctx.fill();
  }
  if (down > 0) for (const fx of [-130, 130]) { // PROPOSED: belly flames while landing
    const f = down * (60 + Math.sin(t * 44 + fx) * 10);
    ctx.beginPath(); ctx.moveTo(fx - 26, 92); ctx.lineTo(fx, 92 + f); ctx.lineTo(fx + 26, 92); ctx.closePath(); fillStroke(ctx, "#f2a65a", lw(5) / k);
  }
  if (legs > 0) { // the gas stop's pedestal (20-ch2.js JA): a grey trapezoid under the hull, the same shape stretched to this hull's size
    const ph = 177 * legs;
    ctx.beginPath(); ctx.moveTo(-60, 80); ctx.lineTo(60, 80); ctx.lineTo(88, 92 + ph); ctx.lineTo(-88, 92 + ph); ctx.closePath(); fillStroke(ctx, "#b5bcc8", lw(3) / k);
  }
  rrPath(ctx, hx, hy, 460, 184, 70); fillStroke(ctx, "#c4c8d2", lw(5) / k);
  rrPath(ctx, hx + 8, hy + 184 - 40, 460 - 16, 34, 20); ctx.fillStyle = "#969caa"; ctx.fill();
  for (const px of [70, 150, 310, 390]) {
    const x = hx + px, y = -6;
    ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); fillStroke(ctx, "#78aadc", lw(4) / k);
    ctx.beginPath(); ctx.ellipse(x - 6, y - 10, 4, 4, 0, 0, Math.PI * 2); ctx.fillStyle = "#c8dcf0"; ctx.fill();
  }
  rrPath(ctx, -36, 58, 72, 48, 8); fillStroke(ctx, "#28303a", lw(4) / k); // the door
  rrPath(ctx, -35, hy + 18, 70, 28, 6); fillStroke(ctx, "#ffffff", lw(3) / k); // the UPS plate (its letters are too small to read here)
  if (legs >= 1) { // the fuel box on the hull's side (JA): grey box, a light that blinks red until the tank is full
    rrPath(ctx, -230 + 4, 40, 57, 57, 10); fillStroke(ctx, "#59657d", lw(3) / k);
    rrPath(ctx, -230 + 15, 54, 35, 28, 4); fillStroke(ctx, Math.sin(t * 5) > 0 ? "#e5533d" : "#59657d", lw(2) / k);
  }
  ctx.restore();
}
// the gas stop seen from space. PROPOSED: a small rock carrying the repo's building and pump (the repo only draws it from the ground)
function drawGasStop(ctx, cx, cy, r, t) {
  ctx.save(); ctx.translate(cx, cy);
  const lw = Math.max(1.5, r * 0.04), rnd = seeded(7);
  ctx.beginPath();
  for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 2, kk = 1 + (i === 18 ? 0 : (rnd() - 0.5) * 0.12); const px = Math.cos(a) * r * kk, py = Math.sin(a) * r * kk * 0.92; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fillStyle = "#9c8f80"; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = SC_INK; ctx.lineJoin = "round"; ctx.stroke();
  for (const [x, y, kk] of [[-0.35, 0.2, 0.16], [0.3, 0.35, 0.12], [0.05, 0.55, 0.09], [-0.5, -0.1, 0.08]]) { ell(ctx, x * r, y * r, kk * r, kk * r * 0.3); ctx.fillStyle = "#8a7f74"; ctx.fill(); }
  const top = -r * 0.86, u = r / 100;
  // the building (JA: cream body, navy sign, red door, blue window)
  rrPath(ctx, -52 * u, top - 34 * u, 56 * u, 36 * u, 3 * u); fillStroke(ctx, "#ffe3c4", lw);
  rrPath(ctx, -50 * u, top - 46 * u, 52 * u, 10 * u, 3 * u); fillStroke(ctx, "#2b3a67", lw * 0.8);
  rrPath(ctx, -38 * u, top - 28 * u, 16 * u, 12 * u, 2 * u); fillStroke(ctx, "#8fdcff", lw * 0.7);
  rrPath(ctx, -14 * u, top - 22 * u, 10 * u, 22 * u, 2 * u); fillStroke(ctx, "#e5533d", lw * 0.7);
  // the pump (JA: red body, cream panel)
  rrPath(ctx, 14 * u, top - 36 * u, 14 * u, 36 * u, 3 * u); fillStroke(ctx, "#e5533d", lw);
  rrPath(ctx, 17 * u, top - 30 * u, 8 * u, 9 * u, 1.5 * u); fillStroke(ctx, "#fff3d6", lw * 0.6);
  ctx.restore();
}
// The gas stop's lot, Chapter 2 (20-ch2.js function JA), in its own 960 x 640 units, without Gloop in the window (a character). Text only where it is big enough to read.
function drawGasLot(ctx, s, t, fontFn) {
  const lw = (w) => Math.max(w, 1.6 / s);
  ctx.save();
  // ground, with its line, and craters
  ctx.fillStyle = "#9c8f80"; ctx.fillRect(-2000, 370, 4960, 2000);
  ctx.beginPath(); ctx.moveTo(-2000, 370); ctx.lineTo(2960, 370); ctx.lineWidth = lw(4); ctx.strokeStyle = SC_INK; ctx.stroke();
  for (let A = 0; A < 8; A++) { ell(ctx, 60 + A * 120, 600 - (A % 3) * 40, 22, 6); ctx.fillStyle = "#8a7f74"; ctx.fill(); }
  // building: body, sign, window, red door, kitchen door
  rrPath(ctx, 30, 120, 340, 260, 10); fillStroke(ctx, "#ffe3c4", lw(5));
  rrPath(ctx, 46, 66, 308, 50, 10); fillStroke(ctx, "#2b3a67", lw(4));
  const blink = Math.sin(t * 3) > -0.6;
  fontFn("GLOOP'S GAS & GRUB", 200, 92, 22, blink ? "#ff5fa8" : "#9c4f78", 900);
  rrPath(ctx, 140, 170, 120, 80, 6); fillStroke(ctx, "#8fdcff", lw(4));
  rrPath(ctx, 270, 290, 60, 90, 4); fillStroke(ctx, "#e5533d", lw(4));
  fontFn("OPEN", 300, 318, 12, "#ffffff", 900);
  rrPath(ctx, 57, 300, 56, 80, 4); fillStroke(ctx, "#a8743a", lw(4));
  fontFn("KITCHEN", 85, 290, 10, SC_INK, 900);
  // the pump
  rrPath(ctx, 510, 300, 60, 120, 8); fillStroke(ctx, "#e5533d", lw(4));
  rrPath(ctx, 520, 314, 40, 30, 4); fillStroke(ctx, "#fff3d6", lw(2.5));
  fontFn("GAS", 540, 329, 14, "#e5533d", 900); fontFn("COINS ONLY", 540, 364, 8, "#ffffff", 900);
  ctx.beginPath(); ctx.moveTo(570, 350); ctx.quadraticCurveTo(557, 440, 574, 370); ctx.strokeStyle = SC_INK; ctx.lineWidth = lw(6); ctx.lineCap = "round"; ctx.stroke();
  rrPath(ctx, 568, 360, 12, 20, 3); fillStroke(ctx, "#59657d", lw(2));
  ctx.restore();
}
/* ===== APPROVED SCENERY END ===== */

// the running ostrich (the secret)
function drawOstrich(ctx, x, y, size, t) {
  const s = size / 100;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const LW = 4, PINK = "#f6b7c4";
  const run = t * 16;
  for (const ph of [0, Math.PI]) { // legs
    const a = Math.sin(run + ph) * 0.8;
    const kx = Math.sin(a) * 20, ky = -32 + Math.cos(a) * 4;
    ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(kx, ky); ctx.lineTo(kx - 12 + Math.cos(run + ph) * 10, -4 + Math.max(0, Math.sin(run + ph)) * -8);
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = PINK; ctx.lineWidth = 4; ctx.stroke();
  }
  // body
  woolPath(ctx, -4, -62, 26, 16, 7, 0.12); fillStroke(ctx, "#3a3f4d", LW);
  ctx.beginPath(); ctx.moveTo(-26, -66); ctx.lineTo(-44, -76); ctx.lineTo(-38, -62); ctx.lineTo(-46, -58); ctx.lineTo(-26, -56); ctx.closePath(); fillStroke(ctx, "#ffffff", LW);
  // neck and head (leaning forward as it runs)
  ctx.beginPath(); ctx.moveTo(16, -66); ctx.quadraticCurveTo(30, -84, 30, -106); ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = PINK; ctx.lineWidth = 6.5; ctx.stroke();
  ell(ctx, 33, -110, 9, 8); fillStroke(ctx, PINK, LW);
  ctx.beginPath(); ctx.moveTo(40, -112); ctx.lineTo(52, -108); ctx.lineTo(40, -105); ctx.closePath(); fillStroke(ctx, "#ff9f6b", 3);
  ctx.fillStyle = INK; ell(ctx, 35, -112, 1.8, 2); ctx.fill();
  ctx.restore();
}
function drawGameIcon(ctx, kind, cx, cy, r) {
  ctx.save(); ctx.translate(cx, cy);
  const lw = Math.max(2, r * 0.12);
  ctx.lineWidth = lw; ctx.strokeStyle = "#ffffff"; ctx.lineCap = "round";
  if (kind === "ttt") {
    ctx.beginPath(); for (const k of [-1, 1]) { ctx.moveTo(k * r / 3, -r); ctx.lineTo(k * r / 3, r); ctx.moveTo(-r, k * r / 3); ctx.lineTo(r, k * r / 3); } ctx.stroke();
  } else if (kind === "c4") {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { ell(ctx, (i - 1) * r * 0.66, (j - 1) * r * 0.66, r * 0.24, r * 0.24); ctx.fillStyle = (i + j) % 2 ? "#ffffff" : "#ff8fa0"; ctx.fill(); }
  } else if (kind === "mancala") {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { ell(ctx, (i - 1) * r * 0.62, (j - 0.5) * r * 0.7, r * 0.24, r * 0.24); ctx.fillStyle = "#ffffff"; ctx.fill(); }
  } else if (kind === "checkers") {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { ctx.fillStyle = "#ffffff"; ctx.fillRect(-r + i * r / 2, -r + j * r / 2, r / 2, r / 2); }
  } else if (kind === "dots") {
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { ell(ctx, (i - 1) * r * 0.8, (j - 1) * r * 0.8, r * 0.12, r * 0.12); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-r * 0.8, -r * 0.8); ctx.lineTo(0, -r * 0.8); ctx.lineTo(0, 0); ctx.stroke();
  } else if (kind === "bg") { // backgammon: the board's long points, top and bottom (no yellow)
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 3; i++) { const x = -r + i * (2 * r / 3);
      ctx.beginPath(); ctx.moveTo(x, -r); ctx.lineTo(x + r / 3, -r * 0.1); ctx.lineTo(x + 2 * r / 3, -r); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, r); ctx.lineTo(x + r / 3, r * 0.1); ctx.lineTo(x + 2 * r / 3, r); ctx.closePath(); ctx.stroke(); }
  }
  ctx.restore();
}

/* ======================================================= sound ======================================================= */
function makeSound() {
  let ac = null, master = null, rumble = null;
  const S = {
    unlock() {
      if (ac) { if (ac.state === "suspended") ac.resume(); return; }
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = TUNING.volume; master.connect(ac.destination); } catch (e) { ac = null; }
    },
    blip(f, dur, type, vol, slideTo) {
      if (!ac) return;
      const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
      o.type = type || "square"; o.frequency.setValueAtTime(f, n);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, n + dur);
      g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(vol || 0.12, n + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, n + dur);
      o.connect(g); g.connect(master); o.start(n); o.stop(n + dur + 0.02);
    },
    noise(dur, vol, freq) {
      if (!ac) return;
      const len = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = b; f.type = "lowpass"; f.frequency.value = freq || 800; g.gain.value = vol || 0.2;
      src.connect(f); f.connect(g); g.connect(master); src.start();
    },
    bleat() { // a wobbly goat "Weeee-eenn-nnttt"
      if (!ac) return;
      const o = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), n = ac.currentTime;
      o.type = "sawtooth"; o.frequency.setValueAtTime(520, n); o.frequency.linearRampToValueAtTime(430, n + 0.5); o.frequency.linearRampToValueAtTime(360, n + 0.8);
      lfo.frequency.value = 22; lg.gain.value = 30; lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(0.09, n + 0.04); g.gain.setValueAtTime(0.09, n + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.85);
      o.connect(g); g.connect(master); o.start(n); lfo.start(n); o.stop(n + 0.9); lfo.stop(n + 0.9);
    },
    talkMops() { S.blip(330, 0.07, "triangle", 0.1); setTimeout(() => S.blip(280, 0.08, "triangle", 0.09), 70); },
    talkSq() { S.blip(620, 0.06, "sine", 0.1); setTimeout(() => S.blip(760, 0.06, "sine", 0.08), 60); },
    tap() { S.blip(880, 0.05, "square", 0.05); },
    step() { S.blip(160, 0.04, "triangle", 0.04); },
    rumbleOn() { if (!ac || rumble) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = "sawtooth"; o.frequency.value = 48; g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.06, ac.currentTime + 0.4); o.connect(g); g.connect(master); o.start(); rumble = { o, g }; },
    rumbleOff() { if (!ac || !rumble) return; const r = rumble; rumble = null; r.g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.4); r.o.stop(ac.currentTime + 0.45); },
    whoosh() { S.noise(0.9, 0.25, 1200); },
    thump() { S.noise(0.3, 0.4, 300); S.blip(90, 0.25, "sine", 0.2, 50); },
    click() { S.blip(1200, 0.03, "square", 0.08); setTimeout(() => S.blip(900, 0.04, "square", 0.08), 60); },
    star(i) { S.blip(700 + i * 90, 0.12, "sine", 0.08); },
    secret() { [660, 880, 990, 1320].forEach((f, i) => setTimeout(() => S.blip(f, 0.16, "triangle", 0.1), i * 110)); },
    lid() { S.blip(240, 0.08, "square", 0.07, 420); },
    close() { if (ac) { try { S.rumbleOff(); } catch (e) {} } },
  };
  return S;
}

/* ===================================================== the leg ===================================================== */
function startLeg(canvas, opts) {
  opts = opts || {};
  const leg = opts.leg || 1;
  if (leg !== 1) console.warn("startLeg: only Leg 1 is built in this file; playing Leg 1.");
  const onEnd = typeof opts.onEnd === "function" ? opts.onEnd : () => {};
  const onSecret = typeof opts.onSecret === "function" ? opts.onSecret : () => {};
  const ctx = canvas.getContext("2d");
  const snd = makeSound();
  let L = null, dpr = 1, raf = 0, last = performance.now(), stopped = false;
  const st = {
    phase: "takeoff", t: 0, cabinT: 0, trip: 0,
    sq: { nx: 0.3, ny: 0.55, tx: 0.3, ty: 0.55, moving: false, mood: "stand", moodT: 0, beard: true, after: null, stepT: 0 },
    mo: { nx: 0.68, ny: 0.6, tx: 0.68, ty: 0.6, moving: false, mood: "stand", moodT: 0, face: "left", after: null },
    bubble: null, talkI: -1, talked: false, shelfSeen: false, gamesPlayed: 0, crateOpen: 0, sitT: 0,
    ostrich: { got: [], dir: 0, done: false, runT: -1, fade: 0 },
    buttons: [], landT: 0, ended: false, game: null,
  };
  const stars = [], fixed = [];
  const rnd = seeded(20261209);
  for (let i = 0; i < TUNING.starCount; i++) stars.push({ x: rnd(), y: rnd(), d: 0.25 + rnd() * 0.75, tw: rnd() * 6 });
  // the ostrich, in a square box in the window (0..1 of the box): head, neck, chest, back, tail, belly, knee, foot
  const OSTRICH = [[0.12, 0.05], [0.18, 0.28], [0.30, 0.48], [0.55, 0.40], [0.88, 0.44], [0.66, 0.62], [0.50, 0.78], [0.42, 0.98]];
  for (let i = 0; fixed.length < TUNING.fixedStarCount && i < 400; i++) {
    const x = rnd(), y = rnd();
    if (x > 0.42 && x < 0.8 && y < 0.75) continue; // keep the ostrich's patch clear so its shape reads
    fixed.push({ x, y, a: 0.25 + rnd() * 0.35, r: 0.9 + rnd() * 1.1 });
  }

  /* ---------------------------------------------- layout ---------------------------------------------- */
  function fit() {
    const W = canvas.clientWidth || window.innerWidth, H = canvas.clientHeight || window.innerHeight;
    dpr = Math.min(3, window.devicePixelRatio || 1);
    const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    if (L && L.W === W && L.H === H) return;
    const port = W / H < 0.9;
    const o = { W, H, port };
    o.win = port ? { x: W * 0.05, y: H * 0.055, w: W * 0.9, h: H * 0.34 } : { x: W * 0.17, y: H * 0.05, w: W * 0.66, h: H * 0.41 };
    o.floorTop = port ? H * 0.585 : H * 0.6;
    o.floorBot = H * (port ? 0.9 : 0.91);
    o.cs = H * (port ? TUNING.charSizePortrait : TUNING.charSizeLandscape);
    if (port) o.cs = Math.min(o.cs, W * 0.34);
    const s0 = o.win.y + o.win.h, s1 = o.floorTop, sh = s1 - s0;
    o.shelf = { x: W * 0.04, y: s0 + sh * 0.18, w: port ? W * 0.33 : W * 0.24, h: sh * 0.62 };
    const sgs = port ? Math.max(52, sh * 0.42) : Math.max(56, Math.min(W * 0.1, H * 0.1));
    o.sign = port ? { x: W * 0.5 - sgs / 2, y: s0 + sh * 0.07, w: sgs, h: sgs } : { x: W * 0.915 - sgs / 2, y: H * 0.17, w: sgs, h: sgs };
    o.panel = { x: W * (port ? 0.76 : 0.84), y: s0 + sh * 0.1, w: W * (port ? 0.2 : 0.12), h: sh * 0.8 };
    o.bench = { x: W * 0.36, y: o.floorTop - sh * 0.05, w: W * 0.3, h: (o.floorBot - o.floorTop) * 0.22 };
    o.crate = { x: W * (port ? 0.71 : 0.7), w: Math.max(56, W * (port ? 0.22 : 0.12)), h: 0 };
    o.crate.h = o.crate.w * 0.72; o.crate.y = o.floorTop + 18 - o.crate.h;
    o.skip = { x: 10, y: H - 10 - TUNING.minButtonPx, w: 72, h: TUNING.minButtonPx };
    L = o;
  }
  const fx = (nx) => nx * L.W;
  const fy = (ny) => lerp(L.floorTop + L.cs * 0.28, L.floorBot - 4, ny);
  const toNY = (py) => clamp((py - (L.floorTop + L.cs * 0.28)) / (L.floorBot - 4 - (L.floorTop + L.cs * 0.28)), 0, 1);
  // where Squatch stands to use each thing
  const spots = {
    shelf: () => [(L.shelf.x + L.shelf.w * 0.55) / L.W, 0.05],
    sign: () => [(L.sign.x + L.sign.w / 2) / L.W, 0.05],
    panel: () => [(L.panel.x + L.panel.w * 0.3) / L.W, 0.12],
    crate: () => [(L.crate.x - L.cs * 0.25) / L.W, 0.1],
    bench: () => [(L.bench.x + Math.min(L.bench.w * 0.3, L.cs * 0.3)) / L.W, 0.0],
    window: () => [0.47, 0.02],
  };

  /* ---------------------------------------------- characters ---------------------------------------------- */
  function walkSq(nx, ny, after) {
    const s = st.sq;
    s.tx = clamp(nx, 0.07, 0.93); s.ty = clamp(ny, 0, 1); s.moving = true; s.after = after || null; s.mood = "walk";
  }
  function walkMo(nx, ny, after) { const m = st.mo; m.tx = clamp(nx, 0.08, 0.92); m.ty = clamp(ny, 0, 1); m.moving = true; m.after = after || null; }
  function setSq(mood, secs) { st.sq.mood = mood; st.sq.moodT = secs || 0; }
  function setMo(mood, secs) { st.mo.mood = mood; st.mo.moodT = secs || 0; }
  function stepChar(c, speed, dt, isSq) {
    if (!c.moving) return;
    const px = fx(c.nx), py = fy(c.ny), tx = fx(c.tx), ty = fy(c.ty);
    const dx = tx - px, dy = ty - py, d = Math.hypot(dx, dy), v = speed * L.cs * dt;
    if (!isSq && Math.abs(dx) > 2) c.face = dx < 0 ? "left" : "right";
    if (d <= v || d < 1) {
      c.nx = c.tx; c.ny = c.ty; c.moving = false;
      if (isSq && c.mood === "walk") c.mood = "stand";
      const a = c.after; c.after = null; a && a();
    } else {
      c.nx = (px + (dx / d) * v) / L.W; c.ny = toNY(py + (dy / d) * v);
      if (isSq && (c.stepT += dt) > 0.22) { c.stepT = 0; snd.step(); }
    }
  }
  function sqMood() {
    const s = st.sq;
    let m = s.moving ? "walk" : s.mood;
    if (!s.beard && m.indexOf("lap") < 0 && m.indexOf("scratch") < 0) m += " nobeard";
    return m;
  }
  function moMood() { const m = st.mo; return (m.moving ? "walk" : m.mood) + " " + m.face; }
  function sqHead() { return [fx(st.sq.nx), fy(st.sq.ny) - L.cs * 1.02]; }
  function moHead() { const x = fx(st.mo.nx), dir = st.mo.face === "left" ? -1 : 1; return [x + dir * L.cs * 0.42, fy(st.mo.ny) - L.cs * 1.0]; }
  function faceMopsToSq() { st.mo.face = fx(st.sq.nx) < fx(st.mo.nx) ? "left" : "right"; }

  /* ---------------------------------------------- speech ---------------------------------------------- */
  function say(who, text, wait) {
    st.bubble = { who, text, wait: !!wait, t: 0 };
    who === "mops" ? (text === WORDS.bleat ? snd.bleat() : snd.talkMops()) : snd.talkSq();
  }
  function nextTalk() {
    st.talkI++;
    if (st.talkI >= WORDS.talk.length) {
      st.bubble = null; st.talkI = -1; st.talked = true; setSq("stand"); setMo("stand"); return;
    }
    const [who, text, mood] = WORDS.talk[st.talkI];
    if (who === "sq") { setSq(mood); setMo("stand"); } else { setMo(mood); }
    if (st.talkI === 4) { st.sq.beard = false; setSq("lap"); } // he takes the itchy beard off and holds it
    if (st.talkI === 5) setMo("stand");
    faceMopsToSq();
    say(who, text, true);
  }
  function startTalk() {
    const mx = st.mo.nx, dir = mx > 0.5 ? -1 : 1;
    walkSq(mx + dir * (L.cs * 1.15) / L.W, st.mo.ny, () => { faceMopsToSq(); nextTalk(); });
  }

  /* ---------------------------------------------- things to tap ---------------------------------------------- */
  // Mops comes along and stands beside where Squatch is going, so he never hides him
  function moBeside(nx, ny) {
    const off = (L.cs * 1.2) / L.W; // (the approved Mops is long side-on)
    let x = nx + (st.mo.nx >= nx ? off : -off);
    if (x > 0.9) x = nx - off; if (x < 0.1) x = nx + off;
    walkMo(x, clamp(Math.max(0.58, ny + 0.1), 0, 1), () => faceMopsToSq()); // in front of the props, never covering them
  }
  function useThing(id) {
    if (spots[id] && id !== "bench") moBeside(...spots[id]());
    if (id === "shelf") return walkSq(...spots.shelf(), () => {
      setSq("peek", 1);
      openShelf();
    });
    if (id === "sign") return walkSq(...spots.sign(), () => { setSq("worry", 2.2); faceMopsToSq(); setMo("talk", 1.8); say("mops", WORDS.sign); });
    if (id === "panel") return walkSq(...spots.panel(), () => { setSq("cheer", 1.6); faceMopsToSq(); setMo("gloat", 2); say("mops", WORDS.panel); });
    if (id === "crate") return walkSq(...spots.crate(), () => { st.crateOpen = 2.6; snd.lid(); setSq("peek happy", 2.2); faceMopsToSq(); setMo("think", 2); say("mops", WORDS.crate); });
    if (id === "bench") return walkSq(...spots.bench(), () => {
      if (!st.talked) { setSq("sit", 1.2); snd.tap(); return; }
      sitDown();
    });
    if (id === "mops") {
      if (!st.talked) return startTalk();
      const dir = st.mo.nx > st.sq.nx ? -1 : 1;
      return walkSq(st.mo.nx + dir * (L.cs * 1.15) / L.W, st.mo.ny, () => { faceMopsToSq(); setMo("rear", 1.4); say("mops", WORDS.bleat); setSq("cheer", 1.2); });
    }
    if (id === "squatch") {
      // he fiddles with the itchy beard: off into his lap, or pressed back on
      if (st.sq.beard) { setSq("scratch", 1.1); setTimeout(() => { if (!stopped && st.phase === "cabin") { st.sq.beard = false; setSq("lap"); } }, 1100); }
      else { st.sq.beard = true; setSq("happy", 0.8); snd.tap(); }
    }
  }
  function sitDown() {
    st.phase = "seating"; st.bubble = null;
    st.sq.mood = "sit"; snd.click();
    // he sits on Squatch's right, or on his left if there's no room on the right (the approved Mops is long side-on)
    let mx = st.sq.nx + (L.cs * 1.15) / L.W, face = "left";
    if (mx * L.W + L.cs * 0.55 > L.W) { mx = st.sq.nx - (L.cs * 1.15) / L.W; face = "right"; }
    walkMo(mx, 0.0, () => { st.mo.face = face; setMo("sit"); snd.click(); st.sitT = 0.01; });
  }

  /* ---------------------------------------------- the shelf of games ---------------------------------------------- */
  function openShelf() { st.phase = "shelf"; st.shelfSeen = true; snd.tap(); }
  function pickGame(i) {
    const slot = SHIP_GAME_SLOTS[i];
    const fn = (opts.games && opts.games[slot.id]) || (window.SHIP_GAMES && window.SHIP_GAMES[slot.id]) || null;
    st.phase = "game"; st.game = { i, stub: !fn, back: null };
    st.gamesPlayed++;
    snd.tap();
    const back = (res) => {
      if (stopped || !st.game) return;
      st.game = null; st.phase = "cabin"; L = null; fit();
      res = res || {};
      faceMopsToSq();
      if (res.won) { setMo("groan", 2.4); say("mops", WORDS.gameWon); setSq("cheer", 1.8); }
      else { setMo("rear", 2.4); say("mops", WORDS.gameLost); setSq("facepalm", 1.8); }
    };
    st.game.back = back;
    if (fn) {
      // start the game only once the finger that picked it has lifted, so that lift can't press a button in the game
      let started = false;
      const begin = () => {
        if (started || stopped || !st.game) return; started = true;
        window.removeEventListener("pointerup", lifted); window.removeEventListener("pointercancel", lifted);
        try { fn(canvas, { onEnd: back }); } catch (e) { console.error("ship game failed to start", e); st.game.stub = true; }
      };
      const lifted = () => setTimeout(begin, 30);
      window.addEventListener("pointerup", lifted); window.addEventListener("pointercancel", lifted);
      setTimeout(begin, 700);
    }
  }

  /* ---------------------------------------------- input ---------------------------------------------- */
  function inRect(p, r) { return r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
  function onDown(ev) {
    if (stopped) return;
    if (st.phase === "game" && !(st.game && st.game.stub)) return; // a real game owns the screen
    snd.unlock();
    const b = canvas.getBoundingClientRect();
    const p = { x: ev.clientX - b.left, y: ev.clientY - b.top };
    ev.preventDefault && ev.preventDefault();
    // buttons first (SKIP and whatever is on screen)
    for (const btn of st.buttons) if (inRect(p, btn)) { btn.act(); return; }
    if (st.phase === "card") { closeCard(); return; }
    if (st.phase === "cut") { cutTap(); return; }
    if (st.phase !== "cabin") return;
    if (st.bubble && st.bubble.wait) { if (st.bubble.t >= TUNING.talkTapDelay) { snd.tap(); nextTalk(); } return; }
    if (st.bubble) st.bubble = null;
    // the window: maybe an ostrich star, and Squatch goes to look out
    if (inRect(p, L.win)) { tapStar(p); walkSq(...spots.window()); return; }
    // the characters stand in front of everything, so they come first
    if (inRect(p, sqRect())) return useThing("squatch");
    if (inRect(p, moRect())) return useThing("mops");
    if (inRect(p, pad(L.shelf, 6))) return useThing("shelf");
    if (inRect(p, pad(L.sign, 8))) return useThing("sign");
    if (inRect(p, pad(L.panel, 6))) return useThing("panel");
    if (inRect(p, pad(crateRect(), 6))) return useThing("crate");
    if (inRect(p, pad(benchRect(), 4))) return useThing("bench");
    if (p.y > L.floorTop) {
      setSq("stand"); walkSq(p.x / L.W, toNY(p.y));
      if (Math.abs(fx(st.mo.nx) - p.x) < L.cs * 0.8 && Math.abs(fy(st.mo.ny) - fy(st.sq.ty)) < L.cs * 0.5) moBeside(st.sq.tx, st.sq.ty);
    }
  }
  function pad(r, k) { return { x: r.x - k, y: r.y - k, w: r.w + 2 * k, h: r.h + 2 * k }; }
  function crateRect() { return { x: L.crate.x, y: L.crate.y, w: L.crate.w, h: L.crate.h }; }
  function benchRect() { return { x: L.bench.x, y: L.bench.y - L.bench.h * 1.15, w: L.bench.w, h: L.bench.h * 1.95 }; }
  function moRect() { const x = fx(st.mo.nx), y = fy(st.mo.ny), c = L.cs, d = st.mo.face === "left" ? -1 : 1; return { x: x - c * 0.48 + d * c * 0.1, y: y - c * 0.95, w: c * 0.96, h: c * 0.95 }; }
  function sqRect() { const x = fx(st.sq.nx), y = fy(st.sq.ny), c = L.cs; return { x: x - c * 0.26, y: y - c * 0.92, w: c * 0.52, h: c * 0.92 }; }

  /* ---------------------------------------------- the ostrich secret ---------------------------------------------- */
  function ostrichPts() {
    const w = L.win, side = Math.min(w.w, w.h) * 0.62;
    const ox = w.x + w.w * 0.6 - side * 0.5, oy = w.y + w.h * 0.08;
    return OSTRICH.map(([x, y]) => [ox + x * side * 0.95, oy + y * side]);
  }
  function tapStar(p) {
    const o = st.ostrich;
    if (o.done) return;
    const pts = ostrichPts();
    let best = -1, bd = 1e9;
    pts.forEach(([x, y], i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } });
    if (bd > TUNING.ostrichHitRadius) return; // a tap on empty sky changes nothing
    const n = pts.length;
    if (o.got.length === 0) {
      if (best === 0) o.dir = 1; else if (best === n - 1 && TUNING.ostrichBothWays) o.dir = -1; else return;
      o.got.push(best); snd.star(0); o.fade = 1; return;
    }
    const want = o.got[o.got.length - 1] + o.dir;
    if (best === want) {
      o.got.push(best); snd.star(o.got.length); o.fade = 1;
      if (o.got.length === n) { o.done = true; o.runT = 0; snd.secret(); }
    } else if (o.got.indexOf(best) < 0) { o.got = []; o.dir = 0; } // wrong star: start again, quietly
  }

  /* ---------------------------------------------- cards and endings ---------------------------------------------- */
  function closeCard() { st.phase = "cabin"; snd.tap(); }
  function finish() {
    if (st.ended) return;
    st.ended = true; stop();
    onEnd();
  }
  function stop() {
    stopped = true; cancelAnimationFrame(raf);
    canvas.removeEventListener("pointerdown", onDown);
    window.removeEventListener("resize", onResize);
    snd.close();
  }
  function onResize() { L = null; }


  /* ---------------------------------------------- the end-of-trip cutscene ---------------------------------------------- */
  /* Brian, Dec 10: when the player says they're done (DONE PLAYING, or the bench), Mops pops off to the bathroom by the
     cockpit; back on Stormtop, Isfred watches the security tape and calls the pilot; Mops overhears; he runs back, they
     hide in their crate in the hold; the crew finds them and puts them off at the gas stop. One line per tap; SKIP jumps
     to the landing. Repo art: Isfred, the crew, the office picture, the tape, the hold (a placeholder in the repo too), the
     crate. PROPOSED: the cockpit, the bathroom door, the pilot being one of the crew, the call screen, all the staging. */
  const CUT_SHOTS = [ // one per WORDS.cut line: where, and who/what is where (stage units: a 960 x 640 picture)
    { place: "cabin" },                                        // 0  Mops: "Be right back." (he walks off to the right)
    { place: "hall" },                                         // 1  silent: Mops walks to the bathroom door, goes in, it shuts
    { place: "card" },                                         // 2  "Meanwhile, back on Stormtop..."
    { place: "tape", focus: 480 },                             // 3
    { place: "office", focus: 470, hop: true },                // 4
    { place: "office", focus: 470, phone: true },              // 5  Isfred on the phone to the ship
    { place: "cockpit", focus: 520, ear: true, ringing: true },// 6  back on the ship: the call screen rings
    { place: "cockpit", focus: 760, ear: true },               // 7
    { place: "bath", focus: 560 },                             // 8  Mops, inside, hears Isfred's voice through the door
    { place: "cockpit", focus: 520, ear: true },
    { place: "cockpit", focus: 760, ear: true },
    { place: "cockpit", focus: 760, hop: true, ear: true },
    { place: "cockpit", focus: 520, ear: true },               // 12
    { place: "bath", focus: 560, groan: true },                // 13 "Uh-oh."
    { place: "cabin", run: true, ear: true },                  // 14 the ship's speaker; Mops runs back in
    { place: "cabin" },                                        // 15 "A Wookiee? Where?!"
    { place: "cabin" },                                        // 16 "...They mean you."
    { place: "cabin" },                                        // 17 "I'm a SASQUATCH."
    { place: "hold", focus: 500, crate: "open", sq: "out" },   // 18
    { place: "hold", focus: 330, crate: "eyes", crew: "stairs", mops: "block" }, // 19 "Out of the way, goat."
    { place: "hold", focus: 330, crate: "eyes", crew: "stop", mops: "block" },   // 20 the bleat
    { place: "hold", focus: 330, crate: "eyes", crew: "stop", mops: "block" },   // 21 "Nice try."
    { place: "hold", focus: 430, crate: "found", crew: "lid", mops: "side" },
    { place: "hold", focus: 520, crate: "found", crew: "lid", mops: "side" },
    { place: "hold", focus: 430, crate: "found", crew: "lid", mops: "side", sad: true },
  ];
  const CUT_IMG = {};
  function cutImg(k) { if (!CUT_IMG[k]) { const im = new Image(); im.src = CUT_ART[k]; CUT_IMG[k] = im; } return CUT_IMG[k]; }
  for (const k in CUT_ART) cutImg(k); // start loading now, so the pictures are ready by the end of the trip
  // a repo sprite with its feet (bottom middle) at x, y, h tall (in whatever units ctx is in)
  function cutSprite(k, x, y, h) { const im = cutImg(k); if (!im.complete || !im.naturalWidth) return; const w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, x - w / 2, y - h, w, h); }
  const CRATE_H = 140; // the closed crate's height in the hold (stage units); the open one is the same crate, lid up
  function cutCrate(kind, x, y, h) { if (kind === "open" || kind === "found") { const im = cutImg("crateOpen"), c = cutImg("crate"); cutSprite("crateOpen", x, y, h * (im.naturalHeight || 512) / (c.naturalHeight || 237)); } else cutSprite(kind === "eyes" ? "crateEyes" : "crate", x, y, h); }
  function startCut() {
    st.phase = "cut"; st.cut = { i: -1, t: 0, camX: 480, crewT: 0, all: 0 }; st.bubble = null;
    cutGo(0);
  }
  function cutGo(i) {
    const c = st.cut; c.i = i; c.t = 0; c.shut = false;
    const [who, text] = WORDS.cut[i], sh = CUT_SHOTS[i];
    if (sh.focus != null && (i === 0 || CUT_SHOTS[i - 1].place !== sh.place)) c.camX = sh.focus;
    if (i === 0) { st.mo.mood = "stand"; walkMo(0.95, 0.25, () => { st.mo.hidden = true; }); }
    if (sh.place === "hall") { st.mo.hidden = true; c.camX = 800; snd.tap(); }
    if (sh.run) { st.mo.hidden = false; st.mo.nx = 0.97; st.mo.ny = 0.3; const tx = st.sq.nx + (L.cs * 1.2) / L.W; walkMo(Math.min(0.9, tx), 0.3, () => { st.mo.face = "left"; setMo("talk"); }); setSq("worry"); }
    if (i === 15) { setSq("worry"); setMo("think"); }
    if (sh.place === "hold" && CUT_SHOTS[i - 1].place !== "hold") c.crewT = 0;
    who === "mops" ? (text === WORDS.bleat ? snd.bleat() : snd.talkMops()) : who === "sq" ? snd.talkSq() : snd.click();
    if (sh.crate === "found" && CUT_SHOTS[i - 1].crate !== "found") snd.lid();
  }
  function cutTap() {
    const c = st.cut; if (!c || c.t < TUNING.talkTapDelay) return;
    snd.tap();
    if (c.i + 1 >= WORDS.cut.length) return endCut();
    cutGo(c.i + 1);
  }
  function endCut() { // to the landing at the gas stop (also what SKIP does)
    st.cutDone = true; st.mo.hidden = false; st.bubble = null;
    st.phase = "landing"; st.t = 0; snd.rumbleOn();
  }
  function updateCut(dt) {
    const c = st.cut; c.t += dt; c.crewT += dt; c.all += dt;
    const sh = CUT_SHOTS[c.i];
    if (sh.place === "hall") c.camX = hallX(c.t); else
    if (sh.focus != null) c.camX += (sh.focus - c.camX) * Math.min(1, dt * 3.5);
    stepChar(st.sq, TUNING.walkSpeed, dt, true); stepChar(st.mo, TUNING.mopsWalkSpeed * 1.6, dt, false);
    for (const q of [st.sq, st.mo]) if (q.moodT > 0 && (q.moodT -= dt) <= 0) { q.moodT = 0; }
  }
  // a speech bubble (the repo's: SHIP UI ssBubble), with its name tag; head = the speaker's head box on screen
  const CUT_WHO = { isfred: "official", pilot: "pilot", crew: "ups", speaker: "ups", mops: "mops", sq: "sq" };
  function cutSpeech(head, text, who, at, ear) {
    return ssBubble(ctx, { text, who: CUT_WHO[who], name: WORDS.cutNames[who], head, W: L.W, H: L.H, px: L.port ? 19 : 22, maxW: Math.min(L.W * 0.8, 400), small: L.port, at, ear });
  }
  // the stage: a 960 x 640 picture, covering the screen sideways; upright, as big as fits 60% of the height, panned to the speaker
  function cutStage(focus) {
    const { W, H } = L; let s, ox, oy;
    if (!L.port) { s = Math.max(W / 960, H / 640); oy = (H - 640 * s) / 2; }
    else { s = Math.min(H * 0.72 / 640, W / 330); oy = (H - 640 * s) * 0.42; }
    ox = clamp(W / 2 - focus * s, W - 960 * s, 0);
    return { s, ox, oy, X: (x) => ox + x * s, Y: (y) => oy + y * s };
  }
  function cutBands(S, top, bottom) { const { W, H } = L; ctx.fillStyle = top; ctx.fillRect(0, 0, W, S.oy + 2); ctx.fillStyle = bottom; ctx.fillRect(0, S.oy + 640 * S.s - 2, W, H); }
  function drawCut(t) {
    const c = st.cut, sh = CUT_SHOTS[c.i], [who, text] = WORDS.cut[c.i];
    const hop = sh.hop ? Math.max(0, Math.sin(Math.min(1, c.t / 0.45) * Math.PI)) * 34 : 0;
    let head = null, at = null; // the speaker's head box ([x0, y0, x1, y1]; stage units until turned into screen units)
    if (sh.place === "card") return drawCutCard(text);
    if (sh.place === "cabin") {
      drawRoom(t); drawCharacters();
      if (who === "speaker") { // the ship's speaker on the cabin wall (PROPOSED drawing: a round grille), sound arcs while it talks
        const w = L.win, sx = Math.min(L.W - 34, w.x + w.w + 34 > L.W - 20 ? w.x + w.w - 40 : w.x + w.w + 34), sy = Math.max(24, w.y + 26), rr = 16;
        ell(ctx, sx, sy, rr, rr); fillStroke(ctx, "#2b2f3c", 3); ctx.strokeStyle = "#8a93a8"; ctx.lineWidth = 2;
        for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(sx - 9, sy + k * 6); ctx.lineTo(sx + 9, sy + k * 6); ctx.stroke(); }
        ctx.save(); ctx.strokeStyle = "rgba(240,244,255,0.8)"; ctx.lineWidth = 3; ctx.lineCap = "round";
        for (let k = 0; k < 2; k++) { ctx.globalAlpha = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 6 - k)); ctx.beginPath(); ctx.arc(sx, sy, rr + 7 + k * 8, Math.PI * 0.3, Math.PI * 0.7); ctx.stroke(); }
        ctx.restore();
        head = { x0: sx - rr, y0: sy - rr, x1: sx + rr, y1: sy + rr };
      } else {
        const [hx, hy] = who === "mops" ? moHead() : sqHead(), r = L.cs * 0.16;
        head = { x0: hx - r, y0: hy, x1: hx + r, y1: hy + r * 1.6 };
      }
    } else {
      const S = cutStage(c.camX);
      ctx.save(); ctx.translate(S.ox, S.oy); ctx.scale(S.s, S.s);
      if (sh.place === "tape") {
        ctx.fillStyle = "#1c2030"; ctx.fillRect(-2000, -2000, 5000, 5000);
        rrPath(ctx, 96, 22, 768, 476, 26); fillStroke(ctx, "#2b2f3c", 6);
        const im = cutImg("tape"); if (im.complete && im.naturalWidth) ctx.drawImage(im, 120, 46, 720, 430);
        // the tape's own rolling band, moving
        const yb = 46 + ((t * 70) % 430); ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fillRect(120, yb, 720, 26);
        cutSprite("isfredR", 150, 650, 230); // watching, from the bottom corner
        head = [128, 440, 172, 490];
      } else if (sh.place === "office") {
        ctx.fillStyle = "#e2e5ed"; ctx.fillRect(-2000, -2000, 5000, 5000);
        const im = cutImg("office"); if (im.complete && im.naturalWidth) ctx.drawImage(im, 0, 0, 960, 960 * im.naturalHeight / im.naturalWidth);
        cutSprite("isfredR", 430, 520 - hop, 175);
        head = [405, 352 - hop, 455, 400 - hop];
        if (sh.phone) { // PROPOSED: a handset at his ear, and the ring of the call going out
          ctx.save(); ctx.translate(462, 392); ctx.rotate(0.35); rrPath(ctx, -9, -34, 18, 68, 9); fillStroke(ctx, "#2b2f3c", 3); ctx.restore();
          ctx.save(); ctx.strokeStyle = "rgba(30,36,48,0.6)"; ctx.lineWidth = 4; ctx.lineCap = "round";
          for (let k = 0; k < 3; k++) { const wob = 0.5 + 0.5 * Math.sin(t * 6 - k * 1.1); ctx.globalAlpha = 0.35 + 0.55 * wob; ctx.beginPath(); ctx.arc(468, 392, 40 + k * 16, -0.55, 0.55); ctx.stroke(); }
          ctx.restore();
        }
      } else if (sh.place === "hall") drawHall(t, c);
      else if (sh.place === "cockpit") drawCockpit(t, c, who, hop, (h) => { head = h; }, sh);
      else if (sh.place === "hold") drawHoldShot(t, c, sh, who, (h) => { head = h; });
      else if (sh.place === "bath") drawBathShot(t, c, sh, (h) => { head = h; });
      ctx.restore();
      if (sh.place === "office") cutBands(S, "#e2e5ed", "#e2e5ed");
      if (sh.place === "hold") cutBands(S, "#3a4150", "#4a5263");
      if (sh.place === "bath") cutBands(S, "#b9d3e2", "#3c4760");
      if (sh.place === "hall") cutBands(S, "#a9b8cf", "#3c4760");
      if (sh.place === "cockpit") cutBands(S, "#93a7c4", "#3c4760");
      if (head) head = { x0: S.X(head[0]), y0: S.Y(head[1]), x1: S.X(head[2]), y1: S.Y(head[3]) };
      // Isfred on the call screen: his bubble sits beside the screen (as the repo's party puts his bubble beside him), or
      // under it, with its tail clear of the name tag
      if (head && sh.place === "cockpit" && who === "isfred") at = (w, h, nw) => {
        const left = head.x0 - 26 - w;
        if (left >= 10) return { x: left, y: clamp(head.y0 + 10, 34, L.H - h - 10) };
        const cx = (head.x0 + head.x1) / 2;
        return { x: clamp(cx - 16 - nw - 34, 10, L.W - w - 10), y: head.y1 + 40 };
      };
    }
    if (head) cutSpeech(head, text, who, at, !!sh.ear);
  }
  // the walk to the bathroom (PROPOSED art, flat shapes): the passage from the cabin, the bathroom door at the far end. Mops walks
  // left to it, the door opens, he steps in and fades from view, and the door shuts. Silent; one tap goes on.
  const HALL_WALK = 2.3;
  function hallX(t) { return 800 - clamp(t / HALL_WALK, 0, 1) * 640; }
  function drawHall(t, c) {
    ctx.fillStyle = "#a9b8cf"; ctx.fillRect(-2000, -2000, 5000, 2520);
    ctx.strokeStyle = "rgba(30,36,48,0.16)"; ctx.lineWidth = 2; for (let x = 120; x < 960; x += 240) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 520); ctx.stroke(); }
    const g = ctx.createLinearGradient(0, 520, 0, 640); g.addColorStop(0, "#56647f"); g.addColorStop(1, "#3c4760"); ctx.fillStyle = g; ctx.fillRect(-2000, 520, 5000, 2000);
    ctx.beginPath(); ctx.moveTo(-2000, 520); ctx.lineTo(3000, 520); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    // the cabin's doorway at the right (warm light), where he came from
    rrPath(ctx, 820, 130, 200, 390, 14); fillStroke(ctx, "#f1e6c8", 5);
    // the bathroom door at the left: shut, then open a moment while he steps in
    const open = c.t > HALL_WALK - 0.1 && c.t < HALL_WALK + 0.75;
    rrPath(ctx, 30, 150, 170, 380, 12); fillStroke(ctx, "#2b2f3c", 4);
    if (open) { rrPath(ctx, 44, 164, 142, 356, 8); fillStroke(ctx, "#6d7f99", 4); ctx.fillStyle = "#dfe8f2"; ctx.fillRect(56, 176, 118, 332); }
    else { rrPath(ctx, 44, 164, 142, 356, 8); fillStroke(ctx, "#b9c3d3", 4); ell(ctx, 168, 350, 8, 8); fillStroke(ctx, "#2b2f3c", 3); }
    rrPath(ctx, 82, 200, 64, 64, 10); fillStroke(ctx, "#ffffff", 3);
    ctx.fillStyle = INK; rrPath(ctx, 98, 214, 32, 12, 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(96, 230); ctx.lineTo(132, 230); ctx.quadraticCurveTo(130, 248, 114, 250); ctx.lineTo(120, 256); ctx.lineTo(104, 256); ctx.lineTo(108, 249); ctx.quadraticCurveTo(98, 246, 96, 230); ctx.closePath(); ctx.fill();
    // Mops, walking (a little bounce), then stepping into the doorway
    const x = hallX(c.t), stepIn = clamp((c.t - HALL_WALK) / 0.55, 0, 1);
    if (stepIn < 1) {
      ctx.save(); ctx.globalAlpha = 1 - stepIn;
      drawMops(ctx, x - stepIn * 40, 560 - Math.abs(Math.sin(c.t * 9)) * (stepIn > 0 ? 0 : 7), 230 * (1 - stepIn * 0.25), "stand left");
      ctx.restore();
    }
    if (c.t > HALL_WALK + 0.8 && !c.shut) { c.shut = true; snd.tap(); }
  }
  // a card (the repo's: a dark full screen, big white words in the middle; a tap goes on)
  function drawCutCard(text) {
    const { W, H } = L; ctx.fillStyle = "#1e2430"; ctx.fillRect(0, 0, W, H);
    const px = font(L.port ? 30 : 44, 800); ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const lines = wrap(text, W - 60); lines.forEach((ln, i) => ctx.fillText(ln, W / 2, H / 2 + (i - (lines.length - 1) / 2) * px * 1.3));
  }
  // PROPOSED (no cockpit art in the repo): the front window, the console, the call screen with Isfred on it, the pilot
  // (drawn as the repo's crew member), and the bathroom door with Mops listening at it
  function drawCockpit(t, c, who, hop, setHead, sh) {
    ctx.fillStyle = "#93a7c4"; ctx.fillRect(-2000, -2000, 5000, 2520);
    ctx.strokeStyle = "rgba(30,36,48,0.18)"; ctx.lineWidth = 2; for (let x = 120; x < 960; x += 240) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 520); ctx.stroke(); }
    const g = ctx.createLinearGradient(0, 520, 0, 640); g.addColorStop(0, "#56647f"); g.addColorStop(1, "#3c4760"); ctx.fillStyle = g; ctx.fillRect(-2000, 520, 5000, 2000);
    ctx.beginPath(); ctx.moveTo(-2000, 520); ctx.lineTo(3000, 520); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    // the big front window, stars rushing by
    ctx.save(); rrPath(ctx, 330, 50, 600, 260, 30); ctx.clip(); ctx.fillStyle = "#323860"; ctx.fillRect(330, 50, 600, 260);
    for (const s of stars) { const x = 330 + ((s.x - t * 0.06 * s.d) % 1 + 1) % 1 * 600, y = 50 + s.y * 260; ctx.fillStyle = "rgba(255,255,255," + (0.45 + 0.5 * s.d) + ")"; ell(ctx, x, y, 2, 2); ctx.fill(); }
    ctx.restore(); rrPath(ctx, 330, 50, 600, 260, 30); fillStroke(ctx, null, 6);
    // the console
    rrPath(ctx, 330, 360, 600, 120, 18); fillStroke(ctx, "#cfd8e6", 4);
    [["#e5533d", 380], ["#3d7be0", 430], ["#2fae6b", 480], ["#e5533d", 860], ["#3d7be0", 810]].forEach(([col, x], i) => { ell(ctx, x, 405, 14, 14); fillStroke(ctx, (Math.floor(t * 2 + i) % 3) ? col : "#f4f6fb", 3); });
    rrPath(ctx, 560, 392, 140, 40, 10); fillStroke(ctx, "#2b2f3c", 3);
    // the call screen, hung in the window's corner: Isfred, on the line from Stormtop
    rrPath(ctx, 650, 70, 250, 200, 16); fillStroke(ctx, "#2b2f3c", 5);
    ctx.save(); rrPath(ctx, 662, 82, 226, 176, 10); ctx.clip(); ctx.fillStyle = "#e2e5ed"; ctx.fillRect(662, 82, 226, 176);
    if (sh && sh.ringing) { // ringing: the screen is not answered yet (PROPOSED)
      const wob = 0.5 + 0.5 * Math.sin(t * 7); ctx.fillStyle = "#c9d3e4"; ctx.fillRect(662, 82, 226, 176);
      ctx.strokeStyle = "rgba(30,36,48," + (0.4 + 0.5 * wob) + ")"; ctx.lineWidth = 6; ctx.lineCap = "round";
      for (let k = 0; k < 3; k++) { ctx.globalAlpha = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 7 - k * 1.2)); ctx.beginPath(); ctx.arc(775, 190, 22 + k * 20, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.fillStyle = INK; ell(ctx, 775, 178, 9, 9); ctx.fill();
    } else cutSprite("isfredL", 775, 400 - hop * 0.6, 300);
    ctx.restore();
    ell(ctx, 880, 92, 6, 6); fillStroke(ctx, Math.floor(t * 2) % 2 ? "#e5533d" : "#7a2a22", 0);
    // the pilot (the repo's crew member), at the console
    cutSprite("crewR", 520, 560, 260);
    // the bathroom door, SHUT (a toilet sign, no words). Mops is inside; nobody here can see him (Brian, Dec 10)
    rrPath(ctx, 30, 150, 170, 380, 12); fillStroke(ctx, "#2b2f3c", 4);
    rrPath(ctx, 44, 164, 142, 356, 8); fillStroke(ctx, "#b9c3d3", 4);
    rrPath(ctx, 82, 200, 64, 64, 10); fillStroke(ctx, "#ffffff", 3);
    ctx.fillStyle = INK; rrPath(ctx, 98, 214, 32, 12, 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(96, 230); ctx.lineTo(132, 230); ctx.quadraticCurveTo(130, 248, 114, 250); ctx.lineTo(120, 256); ctx.lineTo(104, 256); ctx.lineTo(108, 249); ctx.quadraticCurveTo(98, 246, 96, 230); ctx.closePath(); ctx.fill();
    ell(ctx, 168, 350, 8, 8); fillStroke(ctx, "#2b2f3c", 3);
    if (who === "isfred") setHead([662, 82, 888, 258]); // the call screen
    else if (who === "pilot") setHead([492, 300, 548, 352]);
    else setHead([278, 432, 322, 474]);
  }
  // PROPOSED (no bathroom art in the repo): the little bathroom beside the cockpit, from the inside. Mops has his ear to the door and
  // can hear the call; Isfred and the pilot cannot see him. Plain flat shapes, no yellow.
  function drawBathShot(t, c, sh, setHead) {
    ctx.fillStyle = "#b9d3e2"; ctx.fillRect(-2000, -2000, 5000, 2520);
    ctx.strokeStyle = "rgba(30,36,48,0.16)"; ctx.lineWidth = 2;
    for (let x = 0; x <= 960; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 520); ctx.stroke(); }
    for (let y = 60; y < 520; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(960, y); ctx.stroke(); }
    const g = ctx.createLinearGradient(0, 520, 0, 640); g.addColorStop(0, "#6d7f99"); g.addColorStop(1, "#4c5a73"); ctx.fillStyle = g; ctx.fillRect(-2000, 520, 5000, 2000);
    ctx.beginPath(); ctx.moveTo(-2000, 520); ctx.lineTo(3000, 520); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    // mirror and sink
    rrPath(ctx, 300, 130, 130, 150, 14); fillStroke(ctx, "#dfe8f2", 4);
    rrPath(ctx, 290, 340, 150, 46, 14); fillStroke(ctx, "#f4f6fb", 4);
    rrPath(ctx, 340, 386, 50, 134, 6); fillStroke(ctx, "#f4f6fb", 4);
    // toilet
    rrPath(ctx, 70, 320, 100, 110, 10); fillStroke(ctx, "#f4f6fb", 4);
    ell(ctx, 125, 470, 62, 34); fillStroke(ctx, "#f4f6fb", 4);
    rrPath(ctx, 95, 490, 60, 30, 6); fillStroke(ctx, "#f4f6fb", 4);
    // the door (shut), a pale strip of light under it
    rrPath(ctx, 640, 70, 290, 520, 12); fillStroke(ctx, "#2b2f3c", 5);
    rrPath(ctx, 656, 86, 258, 490, 8); fillStroke(ctx, "#b9c3d3", 4);
    ctx.fillStyle = "#f4f6fb"; ctx.fillRect(660, 568, 250, 5);
    ell(ctx, 688, 360, 10, 10); fillStroke(ctx, "#2b2f3c", 3);
    // the call, coming through the door
    ctx.save(); ctx.strokeStyle = "rgba(30,36,48,0.6)"; ctx.lineWidth = 4; ctx.lineCap = "round";
    for (let k = 0; k < 3; k++) { const wob = 0.5 + 0.5 * Math.sin(t * 6 - k * 1.1); ctx.globalAlpha = 0.35 + 0.55 * wob; ctx.beginPath(); ctx.arc(656, 400, 16 + k * 15, Math.PI * 0.78, Math.PI * 1.22); ctx.stroke(); }
    ctx.restore();
    // Mops, inside, leaning in with his ear to the door
    drawMops(ctx, 468, 590, 230, sh.groan ? "groan right" : "think right");
    setHead([468 + 0.25 * 230, 590 - 0.98 * 230, 468 + 0.59 * 230, 590 - 0.66 * 230]);
  }
  // the hold (the repo's picture), the crate, and the crew member coming down the stairs
  function drawHoldShot(t, c, sh, who, setHead) {
    ctx.fillStyle = "#3a4150"; ctx.fillRect(-2000, -2000, 5000, 5000);
    const im = cutImg("hold"); if (im.complete && im.naturalWidth) ctx.drawImage(im, 0, 0, 960, 640);
    const cx = 480, cy = 600, CS = 150;
    if (sh.crate === "found") drawSquatch(ctx, cx, cy - 64, CS, sh.sad ? "sad" : "worry"); // peeking up out of it
    cutCrate(sh.crate, cx, cy, CRATE_H);
    if (sh.sq === "out") drawSquatch(ctx, 320, 590, CS, "worry");
    // the crew member
    let crew = null;
    if (sh.crew === "stairs") { const k = ease(clamp(c.t / 1.4, 0, 1)); crew = [lerp(90, 210, k), lerp(330, 590, k)]; }
    else if (sh.crew === "stop") crew = [250, 596];
    else if (sh.crew === "lid") crew = [345, 596];
    if (crew) cutSprite("crewR", crew[0], crew[1], 200);
    // Mops: by the crate, in front of it to block the crew, then beside it
    const mx = sh.mops === "block" ? 375 : sh.mops === "side" ? 655 : 660;
    const mm = sh.mops === "block" ? (c.i === 20 ? "rear left" : "gloat left") : c.i === 23 ? "talk left" : c.i === 24 ? "groan left" : "talk left";
    drawMops(ctx, mx, 600, CS, mm);
    if (who === "crew" && crew) setHead([crew[0] - 26, crew[1] - 200, crew[0] + 26, crew[1] - 150]);
    else if (who === "mops") setHead([mx - 84, 452, mx - 40, 496]);
  }

  /* ---------------------------------------------- update ---------------------------------------------- */
  function update(dt) {
    st.t += dt;
    const ph = st.phase;
    if (ph === "takeoff") {
      if (st.t > 0.2) snd.rumbleOn();
      if (st.t >= TUNING.takeoffSeconds) { snd.rumbleOff(); st.phase = "card"; st.t = 0; snd.whoosh(); }
      return;
    }
    if (ph === "cut") { updateCut(dt); return; }
    if (ph === "cabin" || ph === "shelf" || ph === "card" || ph === "seating" || (ph === "game" && st.game && st.game.stub)) {
      if (ph !== "card") st.cabinT += dt;
      st.trip = Math.min(TUNING.cruiseMaxProgress, st.cabinT / TUNING.cruiseSeconds);
      stepChar(st.sq, TUNING.walkSpeed, dt, true);
      stepChar(st.mo, TUNING.mopsWalkSpeed, dt, false);
      for (const c of [st.sq, st.mo]) if (c.moodT > 0 && (c.moodT -= dt) <= 0) { c.moodT = 0; c.mood = c === st.sq ? (st.sq.beard ? "stand" : "lap") : "stand"; }
      if (st.bubble) { st.bubble.t += dt; if (!st.bubble.wait && st.bubble.t > TUNING.reactBubbleSeconds) st.bubble = null; }
      if (st.crateOpen > 0) st.crateOpen = Math.max(0, st.crateOpen - dt);
      // Mops keeps an eye on Squatch when he isn't busy
      if (!st.mo.moving && st.mo.mood === "stand" && ph === "cabin") faceMopsToSq();
      const o = st.ostrich;
      if (o.fade > 0 && !o.done && o.got.length === 0) o.fade = Math.max(0, o.fade - dt);
      if (o.runT >= 0) { o.runT += dt; if (o.runT >= TUNING.ostrichRunSeconds) { o.runT = -2; onSecret(); } }
      if (ph === "seating" && st.sitT > 0 && (st.sitT += dt) > 1.0) startCut();
      return;
    }
    if (ph === "landing") {
      st.trip = lerp(TUNING.cruiseMaxProgress, 1, clamp(st.t / TUNING.landingSeconds, 0, 1));
      if (st.t >= TUNING.landingSeconds * 0.78 && !st.thumped) { st.thumped = true; snd.rumbleOff(); snd.thump(); }
      if (st.t >= TUNING.landingSeconds) { st.phase = "arrived"; st.t = 0; }
      return;
    }
  }

  /* ---------------------------------------------- drawing ---------------------------------------------- */
  const textLog = { minPx: 999, count: 0 };
  function font(px, w) { px = Math.max(TUNING.minTextPx, px); textLog.minPx = Math.min(textLog.minPx, px); textLog.count++; ctx.font = (w || 800) + " " + px + "px system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"; return px; }
  function wrap(text, maxW) {
    const words = text.split(" "), lines = []; let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    cur && lines.push(cur); return lines;
  }
  function button(id, x, y, w, h, label, act, opt) { // the real game's two looks (SHIP UI ssDrawBtn): "go" = green pill, white words; plain = white, dark words. Flat, no shadow, never outlined in yellow.
    w = Math.max(w, TUNING.minButtonPx); h = Math.max(h, TUNING.minButtonPx);
    opt = opt || {}; const r = { x, y, w, h }, px = Math.max(TUNING.minTextPx, opt.px || 20); textLog.minPx = Math.min(textLog.minPx, px); textLog.count++;
    if (opt.kind === "go") ssDrawBtn(ctx, r, label, { kind: "go", px });
    else if (opt.icon) { // a choice tile (Continue-screen look: white, 3px dark border, corner 16), a picture at its left
      ssDrawBtn(ctx, r, "", { kind: "plain", rad: 16, bw: 3 }); opt.icon(x, y, w, h);
      font(px, 800); ctx.fillStyle = INK; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(label, x + h + 10, y + h / 2 + 1);
    } else ssDrawBtn(ctx, r, label, { kind: "plain", px, fill: opt.fill });
    st.buttons.push({ id, x, y, w, h, act, go: opt.kind === "go" });
  }
  function drawCue(cue) { // the "go here and act" outline: the approved dashed gold rubber band round the thing's own pixels (the only yellow)
    if (window.__shipLegHideCues === true) return; // (tests hide cues to check nothing else is yellow)
    const t = performance.now() / 1000;
    if (cue.kind === "mops") { // Mops himself: his own drawing, on a spare canvas (he is drawn after this, so he covers nothing of it)
      const x = fx(st.mo.nx), y = fy(st.mo.ny), m = moMood(), c = L.cs * 1.02, box = { x: x - c * 1.2, y: y - c * 1.4, w: c * 2.4, h: c * 1.6 };
      goThingDrawn(ctx, "mops|" + Math.round(x) + "|" + Math.round(y) + "|" + m + "|" + Math.round(c) + "|" + Math.floor(t * 2), box, (k) => drawMops(k, x, y, c, m), t, L.W);
    } else { // a thing in the room (the shelf, the bench): read off the screen before the people are drawn, so they cover its line
      const r = cue.box, e = 8, box = { x: r.x - e, y: r.y - e, w: r.w + 2 * e, h: r.h + 2 * e };
      goThingOnScreen(ctx, cue.kind + "|" + [box.x, box.y, box.w, box.h].map(Math.round).join("|") + "|" + L.W + "x" + L.H, box, t, L.W);
    }
  }
  // The real game's big button, when it has waited 3 s for a tap: a soft yellow ring pulses round it (90-input-shell.js "!NEXT",
  // ssPulse). A button is never outlined with the dashed band (that is for things in a picture). Dec 10 review.
  function drawCueButton(id) {
    if (window.__shipLegHideCues === true) return;
    const b = st.buttons.find((q) => q.id === id); if (!b) return;
    const now = performance.now() / 1000; if (!st.cueSince || st.cueSince.id !== id) st.cueSince = { id, t0: now };
    if (now - st.cueSince.t0 >= 3) ssPulseRing(ctx, b, now - st.cueSince.t0 - 3, b.go ? b.h / 2 : 14);
  }

  function drawWindow(t) {
    const w = L.win;
    // the bay window's look from the repo (delivery_room.py _window): flat navy pane, dark outline, a sill
    ctx.save();
    rrPath(ctx, w.x, w.y, w.w, w.h, 22); ctx.clip();
    ctx.fillStyle = "#323860"; ctx.fillRect(w.x, w.y, w.w, w.h);
    // fixed faint stars
    for (const f of fixed) { ctx.fillStyle = "rgba(235,235,245," + Math.min(1, f.a + 0.35) + ")"; ell(ctx, w.x + f.x * w.w, w.y + f.y * w.h, f.r, f.r); ctx.fill(); }
    // the ostrich's stars (faint, still), plus the joining lines while being tapped
    const o = st.ostrich, pts = ostrichPts();
    const after = o.done ? (o.runT >= 0 ? clamp(1 - o.runT / TUNING.ostrichRunSeconds, 0, 1) : 0) : 1; // fades away once it has run
    if ((o.got.length > 1 || o.done) && after > 0) {
      ctx.strokeStyle = "rgba(200,220,255," + 0.55 * after + ")"; ctx.lineWidth = 2;
      ctx.beginPath(); o.got.forEach((i, k) => { const [x, y] = pts[i]; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
    }
    pts.forEach(([x, y], i) => {
      const lit = o.got.indexOf(i) >= 0 && after > 0.2;
      const a = lit ? 0.95 : TUNING.ostrichStarAlpha * (0.85 + 0.15 * Math.sin(t * 1.3 + i));
      ctx.fillStyle = "rgba(235,240,255," + a + ")"; ell(ctx, x, y, lit ? 2.8 : 1.7, lit ? 2.8 : 1.7); ctx.fill();
    });
    // drifting stars (the ship moves to the right, so they slide left)
    for (const s of stars) {
      const x = ((s.x - (t * TUNING.starSpeed * s.d * (st.phase === "takeoff" ? 0 : 1))) % 1 + 1) % 1;
      const a = 0.35 + 0.45 * s.d * (0.7 + 0.3 * Math.sin(t * 2 + s.tw));
      ctx.fillStyle = "rgba(255,255,255," + a + ")"; ell(ctx, w.x + x * w.w, w.y + s.y * w.h, s.d * 1.6, s.d * 1.6); ctx.fill();
    }
    // Stormtop (the dome on Jupiter, from the opening card) shrinking behind (left), the gas stop growing ahead (right)
    const p = st.trip, base = Math.min(w.w, w.h);
    drawStormtopOnJupiter(ctx, w.x + w.w * lerp(0.2, 0.1, p), w.y + w.h * lerp(0.55, 0.36, p), base * lerp(0.0021, 0.0005, easeOut(p)) * (L.port ? 1 : 1), t);
    drawGasStop(ctx, w.x + w.w * lerp(0.86, 0.8, p), w.y + w.h * lerp(0.62, 0.66, p), base * lerp(0.035, 0.24, p * p * 0.4 + p * 0.6), t);
    // the ostrich runs across
    if (o.runT >= 0) {
      const k = o.runT / TUNING.ostrichRunSeconds;
      drawOstrich(ctx, lerp(w.x - base * 0.3, w.x + w.w + base * 0.3, k), w.y + w.h * 0.92, base * 0.42, o.runT);
    }
    ctx.restore();
    rrPath(ctx, w.x, w.y, w.w, w.h, 22); ctx.lineWidth = 6; ctx.strokeStyle = "#22242c"; ctx.stroke();
    rrPath(ctx, w.x - 4, w.y + w.h - 2, w.w + 8, 16, 5); fillStroke(ctx, "#d6cec0", 3); // the sill
  }
  function drawRoom(t) {
    const { W, H } = L;
    // back wall
    ctx.fillStyle = "#93a7c4"; ctx.fillRect(0, 0, W, L.floorTop);
    ctx.strokeStyle = "rgba(30,36,48,0.18)"; ctx.lineWidth = 2;
    for (let x = W * 0.125; x < W; x += W * 0.25) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, L.floorTop); ctx.stroke(); }
    ctx.fillStyle = "#7d91b0"; ctx.fillRect(0, L.floorTop - 14, W, 14);
    ctx.beginPath(); ctx.moveTo(0, L.floorTop - 14); ctx.lineTo(W, L.floorTop - 14); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    // floor
    const g = ctx.createLinearGradient(0, L.floorTop, 0, H); g.addColorStop(0, "#56647f"); g.addColorStop(1, "#3c4760"); ctx.fillStyle = g; ctx.fillRect(0, L.floorTop, W, H - L.floorTop);
    ctx.beginPath(); ctx.moveTo(0, L.floorTop); ctx.lineTo(W, L.floorTop); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = "rgba(20,25,40,0.25)"; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { const y = L.floorTop + (H - L.floorTop) * (i / 4) ** 1.3; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * W * 0.12, L.floorTop); ctx.lineTo(W / 2 + i * W * 0.3, H); ctx.stroke(); }
    // the ship hums: a gentle sway of the window light
    drawWindow(t);
    // shelf of games
    const s = L.shelf;
    rrPath(ctx, s.x, s.y + s.h - 12, s.w, 14, 4); fillStroke(ctx, "#9b5d3a", 4);
    const bw = (s.w - 16) / SHIP_GAME_SLOTS.length;
    SHIP_GAME_SLOTS.forEach((g, i) => {
      const bh = s.h - 16 - (i % 2) * 8, bx = s.x + 8 + i * bw, by = s.y + s.h - 12 - bh;
      rrPath(ctx, bx + 2, by, bw - 4, bh, 4); fillStroke(ctx, g.color, 3.5);
      drawGameIcon(ctx, g.icon, bx + bw / 2, by + bh * 0.45, Math.min(bw, bh) * 0.26);
    });
    // brackets
    ctx.fillStyle = INK; ctx.fillRect(s.x + 10, s.y + s.h, 6, 10); ctx.fillRect(s.x + s.w - 16, s.y + s.h, 6, 10);
    // the NO FUR sign: a tuft of fur crossed out, no words
    const sg = L.sign, cx = sg.x + sg.w / 2, cy = sg.y + sg.h / 2, r = sg.w / 2;
    ell(ctx, cx, cy, r, r); fillStroke(ctx, "#ffffff", 4);
    woolPath(ctx, cx, cy, r * 0.42, r * 0.36, 6, 0.25); fillStroke(ctx, "#6b4226", 2.5);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, Math.PI * 2); ctx.lineWidth = r * 0.16; ctx.strokeStyle = "#e23b3b"; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r * 0.66, cy - r * 0.66); ctx.lineTo(cx + r * 0.66, cy + r * 0.66); ctx.stroke(); ctx.restore();
    ell(ctx, cx, cy, r, r); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    // the shiny steel panel (a reflection of whoever stands near it)
    const pn = L.panel;
    rrPath(ctx, pn.x, pn.y, pn.w, pn.h, 10); fillStroke(ctx, "#cfd8e6", 4);
    ctx.save(); rrPath(ctx, pn.x + 5, pn.y + 5, pn.w - 10, pn.h - 10, 7); ctx.clip();
    ctx.fillStyle = "#b5c1d4"; ctx.fillRect(pn.x, pn.y, pn.w, pn.h);
    const near = Math.abs(fx(st.sq.nx) - (pn.x + pn.w / 2)) < pn.w * 1.4;
    if (near && st.phase !== "takeoff") { ctx.globalAlpha = 0.45; drawSquatch(ctx, pn.x + pn.w * 0.5, pn.y + pn.h * 1.02, pn.h * 0.9, sqMood()); ctx.globalAlpha = 1; }
    ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.beginPath(); ctx.moveTo(pn.x + pn.w * 0.2, pn.y); ctx.lineTo(pn.x + pn.w * 0.42, pn.y); ctx.lineTo(pn.x + pn.w * 0.05, pn.y + pn.h); ctx.lineTo(pn.x - pn.w * 0.15, pn.y + pn.h); ctx.fill();
    ctx.restore();
    // bench with two seat belts
    const b = L.bench;
    rrPath(ctx, b.x, b.y - b.h * 1.15, b.w, b.h * 0.85, 12); fillStroke(ctx, "#e5533d", 4);
    rrPath(ctx, b.x - 4, b.y - b.h * 0.5, b.w + 8, b.h * 0.7, 10); fillStroke(ctx, "#c8402c", 4);
    ctx.fillStyle = INK; ctx.fillRect(b.x + 12, b.y + b.h * 0.2, 8, b.h * 0.5); ctx.fillRect(b.x + b.w - 20, b.y + b.h * 0.2, 8, b.h * 0.5);
    ctx.strokeStyle = "#2b3448"; ctx.lineWidth = 4;
    for (const k of [0.3, 0.78]) { ctx.beginPath(); ctx.moveTo(b.x + b.w * k - 14, b.y - b.h * 1.0); ctx.lineTo(b.x + b.w * k - 14, b.y - b.h * 0.4); ctx.stroke(); }
    // the cargo crate (snack cakes inside)
    const c = L.crate;
    if (st.crateOpen > 0) { // cakes peeking out
      for (let i = 0; i < 3; i++) { const kx = c.x + c.w * (0.25 + i * 0.25), ky = c.y - 4; rrPath(ctx, kx - c.w * 0.1, ky - c.w * 0.1, c.w * 0.2, c.w * 0.13, 5); fillStroke(ctx, "#c97b4a", 3); ctx.fillStyle = "#f6f0e6"; ctx.fillRect(kx - c.w * 0.07, ky - c.w * 0.095, c.w * 0.14, c.w * 0.03); }
    }
    rrPath(ctx, c.x, c.y, c.w, c.h, 6); fillStroke(ctx, "#b07a4a", 4);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(c.x, c.y + c.h * 0.33); ctx.lineTo(c.x + c.w, c.y + c.h * 0.33); ctx.moveTo(c.x + c.w * 0.1, c.y + c.h * 0.33); ctx.lineTo(c.x + c.w * 0.9, c.y + c.h); ctx.stroke();
    const lidLift = st.crateOpen > 0 ? Math.min(1, st.crateOpen * 4) * 14 : 0;
    rrPath(ctx, c.x - 4, c.y - 10 - lidLift, c.w + 8, 14, 5); fillStroke(ctx, "#94623a", 4);
  }
  function drawCharacters() {
    const list = [
      { y: fy(st.sq.ny), d: () => drawSquatch(ctx, fx(st.sq.nx), fy(st.sq.ny) - ((st.phase === "seating" || st.phase === "cut") && st.sq.mood === "sit" ? L.bench.h * 0.4 : 0), L.cs, sqMood()) },
      { y: fy(st.mo.ny) + 0.1, d: () => drawMops(ctx, fx(st.mo.nx), fy(st.mo.ny) - (st.mo.mood === "sit" ? L.bench.h * 0.4 : 0), L.cs * 1.02, moMood()) },
    ];
    if (st.mo.hidden) list.pop(); // (in the cutscene, while he is off at the bathroom)
    list.sort((a, b) => a.y - b.y).forEach((c) => c.d());
  }
  function drawBubble() { // the repo's speech bubble (SHIP UI ssBubble): name tag, tail to the speaker's head
    const b = st.bubble; if (!b) return;
    const [hx, hy] = b.who === "mops" ? moHead() : sqHead(), r = L.cs * 0.16;
    ssBubble(ctx, { text: b.text, who: b.who === "mops" ? "mops" : "sq", name: b.who === "mops" ? WORDS.nameMops : WORDS.nameSq, head: { x0: hx - r, y0: hy, x1: hx + r, y1: hy + r * 1.6 }, W: L.W, H: L.H, px: L.port ? 19 : 21, maxW: Math.min(L.W * 0.78, 380), small: L.port });
  }
  function drawCard() {
    const { W, H } = L;
    ctx.fillStyle = "rgba(10,14,30,0.55)"; ctx.fillRect(0, 0, W, H);
    const w = Math.min(W - 40, 520), h = Math.min(H * 0.5, 330), x = (W - w) / 2, y = (H - h) / 2;
    rrPath(ctx, x, y, w, h, 24); fillStroke(ctx, "#f4f6fb", 5);
    // a little map: Stormtop, then the gas stop, then Mars (pictures for kids who don't read yet)
    const my = y + h * 0.3, r = Math.min(34, w * 0.07), t = performance.now() / 1000;
    { const mx = x + w * 0.18; drawBandedPlanet(ctx, "jupiter", mx, my + r * 0.2, r * 1.1, 2.5); ctx.save(); ctx.translate(mx, my - r * 0.9); const q = r * 0.01 * 0.5 * 2.2; ctx.scale(q, q); ctx.translate(-480, -384); drawDome(ctx, (v) => Math.max(v, 1.5 / q)); ctx.restore(); }
    drawGasStop(ctx, x + w * 0.5, my + r * 0.2, r * 0.9, t);
    drawBandedPlanet(ctx, "mars", x + w * 0.82, my, r * 0.9, 2.5);
    ctx.setLineDash([8, 9]); ctx.lineWidth = 4; ctx.strokeStyle = "#59657d";
    ctx.beginPath(); ctx.moveTo(x + w * 0.18 + r * 1.4, my); ctx.lineTo(x + w * 0.5 - r * 1.3, my); ctx.moveTo(x + w * 0.5 + r * 1.3, my); ctx.lineTo(x + w * 0.82 - r * 1.3, my); ctx.stroke(); ctx.setLineDash([]);
    drawShip(ctx, lerp(x + w * 0.18 + r * 1.4, x + w * 0.5 - r * 1.3, 0.5 + Math.sin(t * 2) * 0.15), my - r * 0.9, r * 1.1, 0.5, 0, 0, t);
    const px = font(L.port ? 20 : 24, 900);
    ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const lines = wrap(WORDS.card, w - 48);
    lines.forEach((l, i) => ctx.fillText(l, W / 2, y + h * 0.62 + i * px * 1.3 - (lines.length - 1) * px * 0.65));
    const bw = 140, bh = 60;
    button("ok", W / 2 - bw / 2, y + h - bh - 22, bw, bh, WORDS.ok, closeCard, { px: 22, kind: "go" });
    drawCueButton("ok");
  }
  function drawShelf() {
    const { W, H } = L;
    ctx.fillStyle = "rgba(10,14,30,0.6)"; ctx.fillRect(0, 0, W, H);
    const bw = Math.min(W - 48, 380), bh = 62, gap = 12, n = SHIP_GAME_SLOTS.length;
    const total = n * (bh + gap) + bh + gap * 2;
    let y = Math.max(20, (H - total) / 2);
    const x = (W - bw) / 2;
    SHIP_GAME_SLOTS.forEach((g, i) => {
      button("game" + i, x, y, bw, bh, WORDS.games[i], () => pickGame(i), {
        px: 21, icon: (bx, by, w, h) => { rrPath(ctx, bx + 8, by + 8, h - 16, h - 16, 8); fillStroke(ctx, g.color, 3); drawGameIcon(ctx, g.icon, bx + h / 2, by + h / 2, (h - 16) * 0.3); },
      });
      y += bh + gap;
    });
    y += gap;
    button("walkaway", x + bw * 0.15, y, bw * 0.7, bh, WORDS.walkAway, () => { st.phase = "cabin"; snd.tap(); }, { px: 20 });
  }
  function drawStub() {
    const { W, H } = L, g = SHIP_GAME_SLOTS[st.game.i], t = performance.now() / 1000;
    ctx.fillStyle = "#26304d"; ctx.fillRect(0, 0, W, H);
    rrPath(ctx, W * 0.08, H * 0.08, W * 0.84, H * 0.84, 28); fillStroke(ctx, "#f4f6fb", 5);
    rrPath(ctx, W / 2 - 50, H * 0.16, 100, 100, 20); fillStroke(ctx, g.color, 5); drawGameIcon(ctx, g.icon, W / 2, H * 0.16 + 50, 30);
    const px = font(L.port ? 28 : 34, 900); ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(WORDS.games[st.game.i], W / 2, H * 0.16 + 100 + px * 1.4);
    const cy = H * 0.68;
    drawSquatch(ctx, W * 0.33, cy, Math.min(L.cs, H * 0.2), "happy");
    drawMops(ctx, W * 0.67, cy, Math.min(L.cs, H * 0.2), "think left");
    void t;
    button("done", W / 2 - 80, H * 0.92 - 90, 160, 64, WORDS.done, () => st.game.back({ won: false, passed: true, points: 0 }), { px: 22, kind: "go" });
  }
  function drawSky(W, H, t, bg) {
    ctx.fillStyle = bg || "#1b2140"; ctx.fillRect(0, 0, W, H);
    for (const s of stars) { ctx.fillStyle = "rgba(255,255,255," + (0.5 + 0.5 * s.d) + ")"; ell(ctx, ((s.x - t * 0.02 * s.d) % 1 + 1) % 1 * W, s.y * H, 1.6, 1.6); ctx.fill(); }
  }
  function drawTakeoff(t) {
    const { W, H } = L, k = clamp(st.t / TUNING.takeoffSeconds, 0, 1), now = performance.now() / 1000;
    drawSky(W, H, st.t);
    // the opening card's picture: the dome on Jupiter. Cards put Jupiter low; we do too, and zoom out a little as the ship leaves.
    const sc = Math.min(W / 960 * (L.port ? 1.7 : 1.35), H / 640 * 1.5) * lerp(1, 0.72, ease(k));
    const sx = W * (L.port ? 0.3 : 0.32), sy = H * 0.6;
    drawStormtopOnJupiter(ctx, sx, sy, sc);
    // PROPOSED: the ship waits on the clouds beside the dome, shakes, then flies off to the right
    const size = Math.min(W, H) * 0.2 * lerp(1, 0.8, ease(k)) * (L.port ? 1.1 : 1);
    const dockX = sx + 190 * sc + size * 0.7, dockY = sy + 30 * sc - size * 0.3;
    const go = clamp((st.t - 0.9) / (TUNING.takeoffSeconds - 0.9), 0, 1);
    const shake = st.t < 0.9 ? Math.sin(st.t * 70) * 1.5 * (st.t / 0.9) : 0;
    const shipX = dockX + easeIn(go) * W * 0.9, shipY = dockY - easeIn(go) * H * 0.18 + shake;
    if (go > 0) for (let i = 1; i < 5; i++) { ctx.fillStyle = "rgba(255,170,130," + (0.25 - i * 0.05) + ")"; ell(ctx, shipX - size * (0.75 + i * 0.25), shipY + i * 2, size * 0.12 * (5 - i) / 4, size * 0.12 * (5 - i) / 4); ctx.fill(); }
    drawShip(ctx, shipX, shipY, size, st.t > 0.5 ? 0.4 + go * 0.8 : 0, 0, 0, now);
    void t;
  }
  function drawLanding(arrived) {
    const { W, H } = L, now = performance.now() / 1000;
    const k = arrived ? 1 : clamp(st.t / TUNING.landingSeconds, 0, 1);
    drawSky(W, H, now * 0.2, "#1e2430");
    // Mars far away, where they're headed (the title screen's Mars)
    drawBandedPlanet(ctx, "mars", W * 0.82, H * 0.14, Math.min(W, H) * 0.055, 2.5);
    // the gas stop's lot from Chapter 2 (JA), in its own 960 x 640 units
    const s = L.port ? W * 1.15 / 960 : Math.min(W / 960, H / 640);
    const ox = L.port ? W - 960 * s : (W - 960 * s) / 2, oy = L.port ? H * 0.74 - 370 * s : H - 640 * s;
    const fontFn = (txt, x, y, px, col, wt) => {
      if (px * s < 14) return; // too small to read, leave it off
      ctx.font = (wt || 800) + " " + px + "px system-ui, -apple-system, 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = col; ctx.fillText(txt, x, y);
    };
    ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s);
    drawGasLot(ctx, s, now, fontFn);
    // the ship comes down from the top and settles on its pedestal (hull centre 820, 218; ground 370)
    const hullW = 260, size = hullW / 1.3, land = ease(clamp(k / 0.78, 0, 1));
    const topY = -oy / s - 140;
    const shipX = lerp(520, 820, ease(clamp(k / 0.6, 0, 1))), shipY = lerp(topY, 218, land);
    const settle = k > 0.78 && !arrived ? Math.sin((k - 0.78) * 40) * 3 * (1 - k) : 0;
    const legs = clamp((k - 0.45) / 0.25, 0, 1);
    if (k > 0.72 && k < 1 && !arrived) for (let i = 0; i < 6; i++) { const a = (k - 0.72) / 0.28; ctx.fillStyle = "rgba(220,205,190," + (0.6 * (1 - a)) + ")"; ell(ctx, 820 + (i - 2.5) * 40 * (1 + a), 366 - a * 14, 22 * (1 + a), 10 * (1 + a)); ctx.fill(); }
    drawShip(ctx, shipX, shipY + settle, size, k < 0.55 ? 0.6 : 0, k > 0.4 && k < 0.8 ? 0.8 : 0, legs, now);
    if (arrived) { // PROPOSED: put off at the gas stop, in the crate (Squatch's eyes in the gap), Mops beside it
      const a = clamp(st.t / 0.5, 0, 1);
      ctx.globalAlpha = a; cutSprite("crateEyes", 600, 432, 120); drawMops(ctx, 770, 446, 84, "think left"); ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (arrived) {
      // the clear last frame: the ship parked on its pedestal, and the NEXT button
      if (st.t >= TUNING.nextButtonDelay) {
        const bw = 150, bh = 62, bx = W - bw - 16, by = H - bh - 16;
        button("next", bx, by, bw, bh, WORDS.next, finish, { px: 22, kind: "go" });
        drawCueButton("next");
      }
    }
  }
  function cueTarget() { // the one thing to outline: Mops first, then the shelf, then the bench
    if (st.phase !== "cabin" || st.bubble && st.bubble.wait || st.sq.moving) return null;
    if (!st.talked) return { kind: "mops" };
    if (!st.shelfSeen) return { kind: "shelf", box: L.shelf };
    return { kind: "bench", box: L.bench };
  }
  function draw() {
    fit();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    st.buttons = [];
    const t = performance.now() / 1000;
    if (st.phase === "game" && st.game && st.game.stub) { drawStub(); }
    else if (st.phase === "takeoff") drawTakeoff(t);
    else if (st.phase === "cut") drawCut(t);
    else if (st.phase === "landing") drawLanding(false);
    else if (st.phase === "arrived") drawLanding(true);
    else {
      drawRoom(t);
      const cue = cueTarget();
      if (cue) drawCue(cue);
      drawCharacters();
      drawBubble();
      // the clear "I'm done" choice (the bench does the same): it is never automatic
      if (st.phase === "cabin" && st.talked && !(st.bubble && st.bubble.wait)) {
        const bw = 196, bh = 52;
        button("doneplaying", L.W - bw - 10, L.H - bh - 10, bw, bh, WORDS.donePlaying, () => { snd.tap(); useThing("bench"); }, { px: 18 });
      }
      if (st.phase === "card") drawCard();
      if (st.phase === "shelf") drawShelf();
    }
    // SKIP, always in the bottom-left corner
    // SKIP: the repo's button (skip.js): white, top right, "SKIP · thing". On the watch-only stretches (take-off, the
    // cutscene, the landing) it comes up 3 s in; in the cabin it is there all the time (Leg 1 quits at any moment).
    if (st.phase !== "game" || (st.game && st.game.stub)) {
      const watch = st.phase === "takeoff" || st.phase === "landing" || st.phase === "cut", el = st.phase === "cut" ? st.cut.all : st.t;
      if (!watch || el >= SS_SKIP.after || st.phase === "arrived") {
        const label = st.phase === "cut" ? WORDS.skipScene : WORDS.skip, r = ssSkipRect(ctx, L.W, label);
        ssDrawSkip(ctx, r, label); st.buttons.push({ id: "skip", ...r, act: st.phase === "cut" ? endCut : finish });
      }
    }
  }
  function frame(now) {
    if (stopped) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (st.phase === "game" && !(st.game && st.game.stub)) { raf = requestAnimationFrame(frame); return; } // the real game draws
    if (!L) fit();
    update(dt);
    if (!stopped) draw();
    raf = requestAnimationFrame(frame);
  }

  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("resize", onResize);
  fit();
  raf = requestAnimationFrame(frame);

  // a read-only peek for tests: where things are on screen, the phase, the smallest text drawn
  const api = {
    stop: () => { st.ended = true; stop(); },
    debug: () => ({
      phase: st.phase, talked: st.talked, talkI: st.talkI, shelfSeen: st.shelfSeen, gamesPlayed: st.gamesPlayed, bubble: st.bubble && st.bubble.text,
      cut: st.cut && { i: st.cut.i, place: CUT_SHOTS[st.cut.i].place, who: WORDS.cut[st.cut.i][0], text: WORDS.cut[st.cut.i][1], t: st.cut.t }, cutDone: !!st.cutDone,
      ostrich: { got: st.ostrich.got.slice(), done: st.ostrich.done, runT: st.ostrich.runT }, sq: { ...st.sq, after: null }, trip: st.trip,
      buttons: st.buttons.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })), minTextPx: textLog.minPx,
      rects: L && { shelf: L.shelf, sign: L.sign, panel: L.panel, crate: crateRect(), bench: benchRect(), mops: moRect(), squatch: sqRect(), win: L.win },
      ostrichPts: L && ostrichPts(), W: L && L.W, H: L && L.H,
    }),
  };
  window.__shipLeg = api;
  return api;
}

/* Opened on its own, the page plays Leg 1 and shows a small end card. A host page sets window.SHIP_LEG_HOSTED = true
   before this script to start it itself instead. */
if (!window.SHIP_LEG_HOSTED) {
  window.addEventListener("load", () => {
    const canvas = document.getElementById("leg");
    const run = () => startLeg(canvas, {
      leg: 1,
      onSecret: () => { window.__shipLegSecret = (window.__shipLegSecret || 0) + 1; },
      onEnd: () => {
        window.__shipLegEnded = (window.__shipLegEnded || 0) + 1;
        const ctx = canvas.getContext("2d"), dpr = Math.min(3, window.devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = "#1d2557"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "900 26px system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"; ctx.fillText(WORDS.standaloneEnd, W / 2, H * 0.4);
        const bw = 200, bh = 64, bx = (W - bw) / 2, by = H * 0.5;
        rrPath(ctx, bx, by, bw, bh, 14); fillStroke(ctx, "#ffffff", 4);
        ctx.fillStyle = INK; ctx.font = "900 22px system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"; ctx.fillText(WORDS.playAgain, W / 2, by + bh / 2 + 1);
        window.__shipLegEndButton = { x: bx, y: by, w: bw, h: bh };
        const again = (ev) => {
          const b = canvas.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top;
          if (x >= bx && x <= bx + bw && y >= by && y <= by + bh) { canvas.removeEventListener("pointerdown", again); run(); }
        };
        canvas.addEventListener("pointerdown", again);
      },
    });
    run();
  });
}
</script>
</body>
</html>
