/**
 * Opens a side-built piece inside the game (startPiece), the same idea as the ship's startLeg.
 *
 * The piece keeps its own play and its own words. A scene page shows the game's SKIP (skip.js: white, top right, up 3 s in;
 * tests/scene-skip.mjs); the four older mini-games still draw their own. Squatch and Mops
 * are drawn by the game's drawers (piece-cast.js), never by the copy inside the piece file.
 * Nothing here starts during Chapter 1 unless a test or a preview asks for a piece by name.
 * The live site ignores ?piece=, the same way it ignores ?ship= and ?beat=.
 */
import { menuScreen } from "./menu-screen.js";
import { shipSoundOn, liftSound, closePieceAudio } from "./ship-trip.js";
import { pieceMopsLook, pieceScale, pieceSquatchLook } from "./piece-cast.js";
import { drawSquatchArt } from "./squatch-art.js";
import { drawRobot as drawBayRobot } from "./loading-bay-art.js";
import { POSES, SPOTS, SPOT_R } from "./party-dance.js";
import { CREDITS_LINES } from "./credits-lines.js";
import { drawPkCrate } from "./pickup-art.js";
import { ch4ArtFor } from "./ch4-art.js";

/** Pieces the game may open. Later chapters add their pages here. The cast check is the proof that the drawers are the game's. */
export const PIECES = Object.freeze({
  "cast-check": "pieces/cast-check.html",
  dodgerusty: "pieces/dodgerusty.html",
  dishrush: "pieces/dishrush.html",
  soupnote: "pieces/soupnote.html",
  pumpbell: "pieces/pumpbell.html",
  "zip-ride": "pieces/zip-ride.html",
  "ch3-pad": "pieces/ch3-pad.html",
  "ch3-depot": "pieces/ch3-depot.html",
  roperescue: "pieces/roperescue.html",
  searchlight: "pieces/searchlight.html",
  "ch4-stand": "pieces/ch4-stand.html",
  "ch4-slip": "pieces/ch4-slip.html",
  "ch4-house": "pieces/ch4-house.html",
  "ch4-reunion": "pieces/reunion.html",
  "ch4-end": "pieces/theend.html",
});

const LIVE = "squatch.onrender.com";
let openPiece = null;
let asked = false;

function storyReady(api) {
  const engine = api.engine && api.engine();
  return engine && typeof engine.drawSquatch === "function" && typeof engine.drawMopsOn === "function" ? engine : null;
}

function pieceLiveSite() {
  try {
    return (location.hostname || "") === LIVE;
  } catch (e) {
    return false;
  }
}

/**
 * Replace the piece page's drawers with the game's, before the piece's startPiece runs.
 * The old functions stay on the page so a test can see they were not called.
 */
export function installPieceCast(win, engine) {
  const log = [];
  win.__pieceCastLog = log;
  win.__pieceOwnDrawSquatch = win.drawSquatch;
  win.__pieceOwnDrawMops = win.drawMops;
  win.drawSquatch = function pieceCastSquatch(ctx, x, y, size, mood) {
    log.push("squatch");
    const look = pieceSquatchLook(mood);
    const k = pieceScale(size, "squatch");
    if (look.ball && engine.ball && engine.ball.drawOn) engine.ball.drawOn(ctx, x, y, k);
    else engine.drawSquatch(ctx, x, y, k, { f: look.f, walk: look.walk ? performance.now() / 160 : 0, eyes: look.eyes || undefined, singing: look.singing || undefined, horns: false, goatBeard: false });
  };
  // Chapter 1's dance poses (party-dance.js POSES: a paw on a spot of his body, the stumble, the cheer), drawn by the game's
  // own close-up drawing (squatch-art.js), the way the party dance draws him. `pose` is a POSES id ("ready" for none).
  // Facing us, as the dance has him. `opts.eyes` "closed" or ""; `opts.rot` leans him a little more.
  win.drawSquatchPose = function pieceSquatchPose(ctx, x, y, size, pose, opts) {
    log.push("squatch-pose");
    const k = pieceScale(size, "squatch");
    const p = POSES.find((q) => q.id === pose) || POSES.find((q) => q.id === "ready");
    const o = opts || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((p.rot || 0) + (o.rot || 0));
    drawSquatchArt(ctx, 0, 0, k, { line: Math.max(2, k * 0.5), arms: p.arms, eyes: o.eyes || "" });
    ctx.restore();
  };
  // Where each dance spot is on him (his own units, feet at 0) and the spots' size: party-dance.js SPOTS and SPOT_R.
  win.SSQ_CREDITS = CREDITS_LINES.map((l) => ({ who: l.who, text: l.text })); // the credits screen's words, for the ending
  win.CH4_ART = ch4ArtFor(win); // Chapter 4's shared drawings: the crate, the can, the stand, the ship, the Guardian Box, the bubble's place
  win.danceSpots = { spots: SPOTS, r: SPOT_R, unit: (size) => pieceScale(size, "squatch") };
  win.drawMops = function pieceCastMops(ctx, x, y, size, mood) {
    log.push("mops");
    const look = pieceMopsLook(mood);
    engine.drawMopsOn(ctx, x, y, pieceScale(size, "mops"), {
      f: look.f,
      walk: look.walk,
      beardLen: look.beardLen,
      mop: false,
      noCone: true, // (the engine's lookout cone is for the old rooms; a piece draws only what it means to)
      eyes: look.eyes || undefined,
      headDown: look.headDown,
      sweep: look.headDown ? Math.sin(performance.now() / 1000 * 3.4) * 1.6 : 0,
    });
  };
  // Chapter 1's crate (its first letter scraped off after pickup day), so a side game's crate is the same one.
  win.drawPkCrate = drawPkCrate;
  // Chapter 1's cleaning robot, the same drawing the loading bay and the evening hall use (loading-bay-art.js drawRobot): the depot's.
  win.drawCleaningRobot = function pieceCleaningRobot(ctx, x, y, f, k, bob, arm) {
    log.push("robot");
    return drawBayRobot(ctx, x, y, f, k, bob, arm);
  };
  // An old full-screen picture, drawn by the game itself (the pink slip, the empty frame, the Guardian Box drawing).
  win.drawOldPicture = function pieceOldPicture(ctx, id) {
    return typeof engine.drawPanel === "function" ? engine.drawPanel(ctx, id) !== false : false;
  };
  return log;
}

function closePiece() {
  if (!openPiece) return;
  const done = openPiece.onEnd;
  const frame = openPiece.frame;
  const result = openPiece.result;
  openPiece = null;
  if (frame) {
    closePieceAudio(frame.contentWindow);
    frame.remove();
  }
  liftSound(false);
  menuScreen("piece-host", false);
  if (typeof done === "function") done(result || { won: false, passed: true, points: 0 });
}

function beginPiece(api, id, opts) {
  const file = PIECES[id];
  const engine = storyReady(api);
  if (!file || openPiece || !engine) return false;
  menuScreen("piece-host", true);
  liftSound(true);
  const frame = document.createElement("iframe");
  frame.id = "ssq-piece";
  frame.title = id;
  frame.src = file + "?host=1";
  frame.style.cssText = "position:fixed;top:0;left:0;width:100%;height:calc(100% - env(safe-area-inset-bottom,0px));border:0;z-index:2147483002;background:#c5d4e8";
  let started = false;
  const finish = (res) => {
    if (!openPiece || openPiece.frame !== frame) return;
    openPiece.result = res;
    closePiece();
  };
  openPiece = { id, frame, onEnd: opts && opts.onEnd, result: null };
  const giveUp = () => {
    if (started || !openPiece || openPiece.frame !== frame) return;
    finish({ won: false, passed: true, points: 0 });
  };
  const wait = window.setTimeout(giveUp, 8000);
  frame.addEventListener("error", giveUp);
  frame.addEventListener("load", () => {
    if (!openPiece || openPiece.frame !== frame) return;
    window.clearTimeout(wait);
    // With no network the frame holds the browser's own error page, which the game may not read (it throws). That counts as a page
    // that did not open: give up at once, so the story goes on, instead of leaving a blank page up for good (tests/ending-never-lost.mjs).
    let w = null;
    let canvas = null;
    try {
      w = frame.contentWindow;
      canvas = w && w.document && w.document.querySelector("canvas");
      if (w && typeof w.startPiece !== "function") w = null;
    } catch (e) {
      w = null;
    }
    if (!w || !canvas) {
      giveUp();
      return;
    }
    installPieceCast(w, engine);
    w.SSQ_EMBEDDED = true;
    w.DISH_RUSH_EMBEDDED = true;
    started = true;
    try {
      // (part and won: one page with several parts, e.g. pieces/ch3-pad.html part "board" after the rope rescue)
      canvas.__pieceApi = w.startPiece(canvas, { onEnd: finish, sound: shipSoundOn, part: opts && opts.part, won: !!(opts && opts.won), data: (opts && opts.data) || null });
    } catch (e) {
      console.error(e);
      finish({ won: false, passed: true, points: 0 });
    }
  });
  document.body.appendChild(frame);
  return true;
}

function bootPieceQuery(api) {
  if (asked || openPiece || pieceLiveSite()) return;
  let q;
  try {
    q = new URLSearchParams(location.search);
  } catch (e) {
    return;
  }
  const id = q.get("piece") || "";
  if (!PIECES[id]) return;
  // A chapter or scene link wins. ?piece= is only for opening the piece on its own.
  if (q.get("ch") || q.get("scene") || q.get("beat") || q.get("ship")) return;
  if (!storyReady(api)) return;
  asked = true;
  beginPiece(api, id, { onEnd: () => {} });
}

/** Adds startPiece to the bridge, and opens ?piece= on a preview. Called once, before the bridge freezes. */
export function installPieceHost(api) {
  api.startPiece = (id, opts) => beginPiece(api, id, opts);
  api.pieceUp = () => (openPiece ? openPiece.id : "");
  const music = api.homeMusic;
  if (!music || typeof music.tick !== "function") return;
  const orig = music.tick.bind(music);
  music.tick = function pieceMusicTick(dt) {
    const out = orig(dt);
    try {
      if (openPiece && openPiece.frame && !openPiece.frame.isConnected) {
        closePiece();
      }
      bootPieceQuery(api);
    } catch (e) {
      console.error(e);
    }
    return out;
  };
}
