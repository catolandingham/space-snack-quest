/**
 * The ship between chapters (Brian, D18: a ride with a window and a shelf of games).
 * Each leg is the page in ship/ (startLeg). The shelf opens that leg's games (startShipGame),
 * each in its own page so their drawings do not overwrite each other.
 * The story's tally card is the door: Chapter 1's tally, then Leg 1, then Chapter 2;
 * Chapter 2's tally, then Leg 2, then Chapter 3; Chapter 3's tally, then Leg 3, then Chapter 4.
 * (Chapter 3 has nothing to count today, so it shows no card and opens Leg 3 itself: chapter-tally.js tallyHasRows.)
 * Nothing here is added to src/game/. The music tick already runs every frame, so the watch rides that.
 *
 * PROPOSED choices are marked in this file and in docs/SHIP-TRIP-LINES.md. Brian has not approved them.
 */
import { menuScreen } from "./menu-screen.js";

/** Where each leg sits, and which tally card opens it. */
export const SHIP_LEGS = Object.freeze({
  1: Object.freeze({ file: "ship/leg1.html", panel: "tally", chapter: "sceneG0", from: "Stormtop Station", to: "the gas stop" }),
  2: Object.freeze({ file: "ship/leg2.html", panel: "tally2", chapter: "sceneP0", from: "the gas stop", to: "Phobos", ship: "Zip's pretzel ship" }),
  3: Object.freeze({ file: "ship/leg3.html", panel: "tally3", chapter: "sceneM0", from: "Phobos", to: "Mars" }),
});

/** The shelf games, in the order the legs name them. Leg 1 uses the first five, Leg 2 the first eight and the riddles, Leg 3 all thirteen.
 * Backgammon is on Leg 3's shelf only (Brian, 2026-12-12: "Add backgammon wherever you think"); Leg 1 and Leg 2 do not list it. */
export const SHIP_GAMES = Object.freeze({
  tictactoe: "ship/tictactoe.html",
  connect4: "ship/connect4.html",
  mancala: "ship/mancala.html",
  checkers: "ship/checkers.html",
  dots: "ship/dots.html",
  hidesnacks: "ship/hidesnacks.html",
  codebreaker: "ship/codebreaker.html",
  crazyeights: "ship/crazyeights.html",
  reversi: "ship/reversi.html",
  morris: "ship/morris.html",
  yacht: "ship/yacht.html",
  backgammon: "ship/backgammon.html",
  riddles: "ship/riddles.html",
});

const TRIP_KEY = "ssq-ship-leg";
/** PROPOSED: Brian decides whether finding the ostrich opens Battle Ostriches. Off: the find is only recorded. */
export const OSTRICH_CARD_ON = false;
const LIVE = "squatch.onrender.com";
// PROPOSED. Brian has not approved these words. The address is the one he kept for Battle Ostriches
// (ostriches.onrender.com, G Bot, 2026-11-05). The sister game is still parked (OPEN-ASKS E16).
const SECRET_CARD = Object.freeze({
  line: "An ostrich ran past the window.",
  open: "OPEN BATTLE OSTRICHES",
  stay: "STAY ON THE SHIP",
  url: "https://ostriches.onrender.com",
});

let trip = null;
let booted = false;
let secretCard = null;

function story() {
  return typeof window !== "undefined" && window.__ss && window.__ss.op;
}

/** The goat disguise is off. The rip in Chapter 1's hold turns it off first (pickup.js, Brian 2026-12-11); the end of
 * Leg 1 calls this again in case an old save reaches the ride still dressed. */
export function shipDisguiseOff() {
  const n = story();
  if (n) n.costumeOn = false;
}

/** Chapters 2, 3 and 4 draw him plain, including when the ride or its cutscene was skipped. */
function plainFromChapter2() {
  const n = story();
  if (!n || !n.scene) return;
  const letter = n.scene[0];
  if (letter === "G" || letter === "P" || letter === "M") n.costumeOn = false;
}

function liveSite() {
  try {
    return (location.hostname || "") === LIVE;
  } catch (e) {
    return false;
  }
}

/** The same key split the rest of the game uses: ssq- on the live site and on this computer, ssq-day2- on a preview. */
function saveKey(name) {
  let host = "";
  try {
    host = location.hostname || "";
  } catch (e) {}
  const home = host === LIVE || host === "localhost" || host === "127.0.0.1" || host === "";
  return (home ? "ssq-" : "ssq-day2-") + name;
}

/** True only when the player has turned the one speaker button on. */
export function shipSoundOn() {
  try {
    const a = window.__ss && window.__ss.audio && window.__ss.audio();
    return !!(a && !a.muted && Number(a.vol) > 0);
  } catch (e) {
    return false;
  }
}

function prepPiece(win) {
  if (!win) return;
  win.SHIP_SOUND_ALLOWED = shipSoundOn;
  win.SHIP_DEBUG = /(?:^|[?&])debug=1(?:&|$)/.test(location.search);
}

/** Squatch is plain on every leg (the rip is in Chapter 1's hold). The ride's own drawing looks up drawSquatch on the page. */
function plainSquatch(win) {
  if (!win || win.__shipPlainSquatch || typeof win.drawSquatch !== "function") return;
  const orig = win.drawSquatch;
  win.drawSquatch = function (ctx, x, y, size, mood) {
    const m = String(mood || "");
    return orig(ctx, x, y, size, m.split(" ").indexOf("plain") >= 0 ? m : (m + " plain").trim());
  };
  win.__shipPlainSquatch = true;
}

export function closePieceAudio(win) {
  const list = win && win.__shipOpenAudio ? win.__shipOpenAudio.slice() : [];
  for (const ac of list) {
    try {
      ac.close();
    } catch (e) {}
  }
}

export function liftSound(on) {
  const btn = typeof document !== "undefined" && document.getElementById("ss-sound");
  if (!btn) return;
  if (on) {
    if (btn.dataset.shipLift == null) btn.dataset.shipLift = btn.getAttribute("style") || "";
    btn.style.position = "fixed";
    btn.style.zIndex = "2147483006";
    btn.style.left = "calc(58px + env(safe-area-inset-left, 0px))";
    btn.style.top = "calc(6px + env(safe-area-inset-top, 0px))";
  } else if (btn.dataset.shipLift != null) {
    if (document.getElementById("ssq-ship-leg") || document.getElementById("ssq-piece")) return;
    btn.setAttribute("style", btn.dataset.shipLift);
    delete btn.dataset.shipLift;
  }
}

function rememberLeg(leg) {
  try {
    sessionStorage.setItem(TRIP_KEY, String(leg));
  } catch (e) {}
}

function forgetLeg() {
  try {
    sessionStorage.removeItem(TRIP_KEY);
  } catch (e) {}
}

/** The ostrich find is a secret. A chapter reset forgets it. A step restart (↺) keeps it. */
function forgetOstrich() {
  try {
    localStorage.removeItem(saveKey("ship-ostrich"));
  } catch (e) {}
}

/**
 * ↺ and the chapter reset do not know the ride: it lives in `trip`, not in a ch1* field.
 * End it here so the page does not stay over the restarted story, and so a reload does not
 * open it again. Do not start the next chapter (that is the ride's own ending).
 */
function cancelTrip(kind) {
  forgetLeg();
  if (kind === "chapter") forgetOstrich();
  if (!trip) {
    const stray = document.getElementById("ssq-ship-leg");
    if (stray) stray.remove();
    const game = document.getElementById("ssq-ship-game");
    if (game) game.remove();
    menuScreen("ship-trip", false);
    liftSound(false);
    return;
  }
  const frame = trip.frame;
  trip = null;
  if (frame) {
    closePieceAudio(frame.contentWindow);
    frame.remove();
  }
  const game = document.getElementById("ssq-ship-game");
  if (game) {
    closePieceAudio(game.contentWindow);
    game.remove();
  }
  menuScreen("ship-trip", false);
  liftSound(false);
}

let resetsWrapped = false;
function watchReset() {
  wrapResets();
  const ss = window.__ss;
  const hold = ss && ss.ch2 && ss.ch2.resetHold;
  if (hold && hold.fired && !hold._ship) {
    hold._ship = 1;
    cancelTrip("step");
  }
  const n = story();
  if (trip && n && trip.scene && n.scene && n.scene !== trip.scene) cancelTrip("chapter");
}
function wrapResets() {
  const ss = window.__ss;
  if (resetsWrapped || !ss) return;
  resetsWrapped = true;
  const wrap = (name, kind) => {
    const orig = ss[name];
    if (typeof orig !== "function") return;
    ss[name] = function shipResetWrap() {
      cancelTrip(kind);
      return orig.apply(this, arguments);
    };
  };
  wrap("sectionReset", "step");
  wrap("reSec", "step");
  wrap("startOpening", "chapter");
}

function jumpToChapter(leg) {
  const name = SHIP_LEGS[leg] && SHIP_LEGS[leg].chapter;
  const fn = name && window.__ss && window.__ss[name];
  if (typeof fn === "function") fn();
}

function endTrip() {
  if (!trip) return;
  const done = trip.onEnd;
  const leg = trip.leg;
  const frame = trip.frame;
  trip = null;
  if (leg === 1) shipDisguiseOff();
  forgetLeg();
  if (frame) {
    closePieceAudio(frame.contentWindow);
    frame.remove();
  }
  const game = document.getElementById("ssq-ship-game");
  if (game) {
    closePieceAudio(game.contentWindow);
    game.remove();
  }
  menuScreen("ship-trip", false);
  liftSound(false);
  if (typeof done === "function") done();
}

/**
 * One shelf game, in its own page over the cabin. onEnd is the leg's, so Mops still reacts
 * and the cabin comes back. SKIP in the game is that page's own SKIP.
 */
function startShelfGame(id, _canvas, opts) {
  const file = SHIP_GAMES[id];
  const back = opts && opts.onEnd;
  if (!file) {
    if (typeof back === "function") back({ won: false, passed: true, points: 0 });
    return;
  }
  const old = document.getElementById("ssq-ship-game");
  if (old) old.remove();
  const frame = document.createElement("iframe");
  frame.id = "ssq-ship-game";
  frame.title = id;
  frame.src = file + "?host=1";
  frame.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483001;background:#1c2a55";
  let done = false;
  const finish = (res) => {
    if (done) return;
    done = true;
    closePieceAudio(frame.contentWindow);
    frame.remove();
    if (typeof back === "function") back(res || { won: false, passed: true, points: 0 });
  };
  frame.addEventListener("error", () => finish({ won: false, passed: true, points: 0 }));
  frame.addEventListener("load", () => {
    const w = frame.contentWindow;
    prepPiece(w);
    // The rip is in Chapter 1's hold, before every leg (Brian 2026-12-11), so no shelf game draws him dressed.
    if (w) w.SHIP_SQUATCH_DRESSED = false;
    const canvas = w && w.document && w.document.querySelector("canvas");
    if (!w || typeof w.startShipGame !== "function" || !canvas) {
      finish({ won: false, passed: true, points: 0 });
      return;
    }
    try {
      w.startShipGame(canvas, { onEnd: finish });
    } catch (e) {
      console.error(e);
      finish({ won: false, passed: true, points: 0 });
    }
  });
  document.body.appendChild(frame);
}

function gamesForLeg() {
  const map = {};
  for (const id of Object.keys(SHIP_GAMES)) map[id] = (canvas, opts) => startShelfGame(id, canvas, opts);
  return map;
}

function beginShipLeg(leg, onEnd) {
  const spec = SHIP_LEGS[leg];
  if (!spec || trip) {
    if (!trip && typeof onEnd === "function") onEnd();
    return;
  }
  rememberLeg(leg);
  menuScreen("ship-trip", true);
  liftSound(true);
  const frame = document.createElement("iframe");
  frame.id = "ssq-ship-leg";
  frame.title = "The ship";
  frame.src = spec.file + "?host=1";
  frame.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483000;background:#10152b";
  let started = false;
  trip = { leg, frame, onEnd, scene: (story() && story().scene) || "" };
  const giveUp = () => {
    if (started || !trip || trip.frame !== frame) return;
    endTrip();
  };
  const wait = window.setTimeout(giveUp, 12000);
  frame.addEventListener("error", giveUp);
  frame.addEventListener("load", () => {
    if (!trip || trip.frame !== frame) return;
    window.clearTimeout(wait);
    const w = frame.contentWindow;
    prepPiece(w);
    plainSquatch(w); // every leg, Leg 1 included (Brian 2026-12-11: the rip is in Chapter 1's hold)
    const canvas = w && w.document && w.document.querySelector("canvas");
    if (!w || typeof w.startLeg !== "function" || !canvas) {
      giveUp();
      return;
    }
    started = true;
    try {
      w.startLeg(canvas, {
        leg,
        games: gamesForLeg(),
        onEnd: () => endTrip(),
        onSecret: () => onShipOstrichSecret(leg),
      });
    } catch (e) {
      console.error(e);
      endTrip();
    }
  });
  document.body.appendChild(frame);
}

/**
 * The ostrich secret. The leg calls this once, after the ostrich runs.
 * The find is remembered on this device. The card that can open Battle Ostriches shows only when
 * OSTRICH_CARD_ON is true (PROPOSED, off until Brian decides); with it off, nothing shows and the ride goes on.
 * No stars: the scoreboard's secrets are Chapter 1's, and Brian has not said this one pays.
 */
export function onShipOstrichSecret(leg) {
  try {
    const key = saveKey("ship-ostrich");
    const got = (localStorage.getItem(key) || "").split(",").filter(Boolean);
    const id = String(leg || "");
    if (id && !got.includes(id)) {
      got.push(id);
      localStorage.setItem(key, got.join(","));
    }
  } catch (e) {}
  if (OSTRICH_CARD_ON) showSecretCard();
}

function showSecretCard() {
  if (secretCard || typeof document === "undefined") return;
  const root = document.createElement("div");
  root.id = "ssq-ship-secret";
  root.setAttribute("role", "dialog");
  root.style.cssText = "position:fixed;inset:0;z-index:2147483004;display:flex;align-items:center;justify-content:center;background:rgba(10,14,30,.72);font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
  const card = document.createElement("div");
  card.style.cssText = "background:#1e2430;color:#ffffff;border:4px solid #ffffff;border-radius:22px;padding:22px;max-width:340px;width:calc(100% - 32px);text-align:center;box-sizing:border-box";
  const line = document.createElement("p");
  line.textContent = SECRET_CARD.line;
  line.style.cssText = "font-size:18px;font-weight:800;line-height:1.3;margin:0 0 18px";
  const open = document.createElement("a");
  open.href = SECRET_CARD.url;
  open.target = "_blank";
  open.rel = "noopener";
  open.textContent = SECRET_CARD.open;
  open.style.cssText = "display:flex;align-items:center;justify-content:center;min-height:48px;padding:8px 16px;margin:0 0 12px;border-radius:24px;border:3px solid #1e2430;background:#2bc48a;color:#ffffff;font-size:16px;font-weight:800;text-decoration:none";
  const stay = document.createElement("button");
  stay.type = "button";
  stay.textContent = SECRET_CARD.stay;
  stay.style.cssText = "display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;padding:8px 16px;border-radius:14px;border:2px solid #1e2430;background:#ffffff;color:#1e2430;font-size:16px;font-weight:800";
  stay.addEventListener("click", () => {
    root.remove();
    secretCard = null;
  });
  card.append(line, open, stay);
  root.append(card);
  document.body.appendChild(root);
  secretCard = root;
}

/** Legs found so far, for tests. */
export function shipOstrichesFound() {
  try {
    return (localStorage.getItem(saveKey("ship-ostrich")) || "").split(",").filter(Boolean);
  } catch (e) {
    return [];
  }
}

function armTally() {
  if (trip) return;
  const n = story();
  if (!n || !n.cur || n.cur.k !== "panel") return;
  const leg = Number(Object.keys(SHIP_LEGS).find((k) => SHIP_LEGS[k].panel === n.cur.id));
  if (!leg) return;
  const next = n.q && n.q[0];
  if (!next || next.k !== "do" || next._ship || typeof next.f !== "function") return;
  const orig = next.f;
  next._ship = true;
  next.f = () => beginShipLeg(leg, orig);
}

function bootOnce() {
  if (booted || !window.__ss) return;
  booted = true;
  let q;
  try {
    q = new URLSearchParams(location.search);
  } catch (e) {
    return;
  }
  const asked = parseInt(q.get("ship") || "", 10);
  // The live site ignores ?ship=, the same way it ignores ?beat=.
  if (!liveSite() && asked >= 1 && asked <= 3) {
    beginShipLeg(asked, () => jumpToChapter(asked));
    return;
  }
  if (q.get("ch") || q.get("scene") || q.get("beat")) return;
  let saved = "";
  try {
    saved = sessionStorage.getItem(TRIP_KEY) || "";
  } catch (e) {}
  const leg = parseInt(saved, 10);
  // A reload in the middle of a trip starts that leg again, then the next chapter. PROPOSED.
  if (leg >= 1 && leg <= 3) beginShipLeg(leg, () => jumpToChapter(leg));
}

function syncOpenSound(win) {
  const list = win && win.__shipOpenAudio;
  if (!list) return;
  const on = shipSoundOn();
  for (const ac of list) {
    try {
      if (!on && ac.state === "running") ac.suspend();
      else if (on && ac.state === "suspended") ac.resume();
    } catch (e) {}
  }
}

/** While a ride is up, its sound follows the speaker button, including a tap that turns it off. */
function syncShipSound() {
  if (typeof document === "undefined") return;
  const btn = document.getElementById("ss-sound");
  if (btn && !btn.dataset.shipSound) {
    btn.dataset.shipSound = "1";
    btn.addEventListener("click", () => syncShipSound());
  }
  for (const id of ["ssq-ship-leg", "ssq-ship-game", "ssq-piece"]) {
    const el = document.getElementById(id);
    if (!el) continue;
    try {
      syncOpenSound(el.contentWindow);
    } catch (e) {}
  }
}

function shipWatch() {
  try {
    bootOnce();
    armTally();
    plainFromChapter2();
    watchReset();
    syncShipSound();
  } catch (e) {
    console.error(e);
  }
}

/** Ride the music tick, which the older program already calls every frame. */
export function watchShipTrip(api) {
  api.shipDisguiseOff = shipDisguiseOff;
  api.onShipOstrichSecret = onShipOstrichSecret;
  api.shipOstrichesFound = shipOstrichesFound;
  api.shipSoundOn = shipSoundOn;
  api.shipRide = beginShipLeg; // a chapter with no score card opens its ride itself (ch3-game.js end)
  const music = api.homeMusic;
  if (!music || typeof music.tick !== "function") return;
  const orig = music.tick.bind(music);
  music.tick = function shipMusicTick(dt) {
    const out = orig(dt);
    shipWatch();
    return out;
  };
}
