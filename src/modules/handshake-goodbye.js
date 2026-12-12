/**
 * The secret handshake at the goodbyes (Brian, 2026-12-11, Snack Quest Chat: "i thought we agreed to have it be triggered by
 * double clicking ganitor during goodby"; "that it randomly chooses what in each morning"; "if you miss one, you miss it").
 *
 *   - While Mops is at the door and the goodbye's lines are up (from his half, goodbyes.js, until Squatch's answer is tapped
 *     away), a DOUBLE TAP on Mops (the double-tap rule, egg-run.js eggDoubleTap) plays one handshake between Mops and Squatch as
 *     a wordless picture that plays by itself (cutaway "handshake", drawn by handshake-play.js from the approved prototype),
 *     then the goodbye line that was up comes back and the goodbye goes on exactly as before (the engine's cutIn).
 *   - A single tap on Mops does what any tap on a line does, a moment later (after the double-tap window): the line goes on.
 *     Mops is drawn by the older program, so there is no wobble.
 *   - Which handshake: picked at random when the goodbye starts, from the ones this device has not found yet (all found: any),
 *     never one missed earlier this playthrough. Kept in the game-state field ch1Shake ({ day1, pickup }: { n, st }), st
 *     "open", "played" or "missed". The chapter reset clears it.
 *   - Miss it and it is gone: once the goodbye is over without the double tap (Mops on his way out), that morning's handshake is
 *     "missed". A ↺ that goes back to before the goodbye keeps the same pick open (kept in this module too: memo below).
 *   - A tap on Mops while a handshake is open never moves the line on at once: it waits out the double-tap window. A double tap
 *     before the pictures have loaded waits for them (up to ART_WAIT seconds) and then plays.
 *   - Found handshakes stay on the device across playthroughs: localStorage ssqKey("handshakes-found"), a sibling of the
 *     secrets' own keys. They are not secrets on the scoreboard (no count, no word there changes).
 *   - Day 2: Squatch answers asleep in bed, and the moves need both of them standing, so Day 2 has no handshake.
 *   - The pictures start loading once Chapter 1 is at home. If they fail to load, the double tap does nothing.
 *   - VERSION 2 SEAM (not built; docs/MASTER-BACKLOG.md): allHandshakesFound() says when every handshake is found on this device,
 *     for the mini-game Brian asked for ("if someone gets all of them then it becomes a mini game that can be played anytime").
 */
import { goodbyeFor } from "./goodbyes.js";
import { eggDoubleTap, eggTapForget, EGG_DOUBLE_TAP } from "./egg-run.js";
import { personBox } from "./room-model.js";
import { adultPxFor } from "./room-sizes.js";
import { HANDSHAKE_IDS, loadHandshakeArt, handshakeArtReady, handshakeArtFailed, startHandshakePlay, stopHandshakePlay } from "./handshake-play.js";

export const SHAKE_DAYS = Object.freeze(["day1", "pickup"]);
const SAVE = "handshakes-found";
/** Seconds after Squatch's answer is gone before the goodbye counts as over (a ↺ puts the lines back within a frame or two). */
const MISS_AFTER = 0.5;
/** The longest a handshake picture can stay up (its real length is set when its moves end). */
const MAX_SECONDS = 15;
/** Seconds a double tap waits for the pictures if they are still loading; then the goodbye goes on without it. */
const ART_WAIT = 5;

/**
 * Each morning's pick and how it went, this playthrough: { day1, pickup }: { n, st }. Mirrored in ch1Shake, but kept here too,
 * because ↺ (the step restart) puts ch1Shake back to what it was when the goodbye's step began, before the pick (2026-12-11
 * follow-up: ↺ during the handshake must replay the same one). The chapter reset clears it (bridge.js chapterScoreStart, which
 * ch1ResetState calls).
 */
let memo = {};
export function handshakeChapterReset() {
  memo = {};
}

let keyFn = null; // the engine's ssqKey (the same key rule as every saved thing)
const key = () => (keyFn ? keyFn(SAVE) : "ssq-" + SAVE);
/** The handshakes found on this device (move numbers). */
export function handshakesFound() {
  try {
    return (localStorage.getItem(key()) || "").split(",").map(Number).filter((n) => HANDSHAKE_IDS.includes(n));
  } catch {
    return [];
  }
}
function saveFound(n) {
  try {
    const list = [...new Set([...handshakesFound(), n])].sort((a, b) => a - b);
    localStorage.setItem(key(), list.join(","));
  } catch {
    /* a blocked store still plays */
  }
}
/** Version 2's seam: every handshake has been found on this device. */
export function allHandshakesFound() {
  const f = handshakesFound();
  return HANDSHAKE_IDS.every((n) => f.includes(n));
}
/** The pick for a new goodbye: not found on this device and not missed this playthrough; all found: any not missed. */
export function pickHandshake(found, missed, rnd = Math.random) {
  let pool = HANDSHAKE_IDS.filter((n) => !found.includes(n) && !missed.includes(n));
  if (!pool.length) pool = HANDSHAKE_IDS.filter((n) => !missed.includes(n));
  if (!pool.length) pool = HANDSHAKE_IDS.slice();
  return pool[Math.floor(rnd() * pool.length) % pool.length];
}

export function createHandshakeGoodbye(bridge) {
  const E = () => bridge.engine();
  let open = null; // the day whose goodbye is up
  let goneAt = null; // game time the goodbye's lines were last gone
  let pending = null; // a single tap waiting out the double-tap window: { at, cur }
  let step = null; // the handshake picture now up
  const log = []; // tests: what happened
  const texts = (day) => {
    const g = goodbyeFor(day);
    return [g.mops, g.sq];
  };
  const isLine = (s, day) => !!s && !!s.b && texts(day).includes(s.b.text);
  const isPic = (s) => !!s && s.k === "cutaway" && s.id === "handshake";
  const inWin = (e, day) => {
    const q = e.get("q") || [];
    return isLine(e.get("cur"), day) || isPic(e.get("cur")) || q.some((s) => isLine(s, day) || isPic(s));
  };
  const shake = (e) => {
    const s = e.get("ch1Shake");
    return { ...(s && typeof s === "object" ? s : {}), ...memo };
  };
  const put = (e, day, v) => {
    memo = { ...memo, [day]: { ...(shake(e)[day] || {}), ...v } };
    e.set("ch1Shake", shake(e));
  };
  // the steps of a handshake now up: the wait for the pictures, the start, the picture, the found mark
  const live = (e) => !!step && step.steps.some((x) => x === e.get("cur") || (e.get("q") || []).includes(x));

  // the goodbye is over and Mops is going: Day 1, the morning has moved past its goodbye step (morning.js leave: "butt");
  // pickup day, past GET IN (pickup.js: the push)
  const BEFORE_BYE = Object.freeze({
    day1: ["asleep", "waking", "mopping", "mopped", "awake", "shake", "standup", "up", "bop", "song", "sing", "spin", "goodbye"],
    pickup: ["box", "note", "packnote", "poster", "pack", "bucket", "snacks", "label", "getin"],
  });
  function byeOver(e, day) {
    const st = e.get(day === "day1" ? "ch1Morning" : "ch1Pickup");
    return !!st && !!st.step && !BEFORE_BYE[day].includes(st.step);
  }
  function tick() {
    const e = E();
    if (!e) return;
    keyFn = keyFn || e.ssqKey || null;
    // the pictures load once Chapter 1 is at home (the morning, pickup day), so a double tap at the goodbye finds them ready
    e.room() === "closet" && /^Q/.test(e.get("scene") || "") && loadHandshakeArt();
    // (the picture went away from outside, a ↺ or a restart: the handshake stops and the morning's pick is open again)
    if (step && !live(e)) {
      const d = step.day;
      step = null;
      stopHandshakePlay();
      shake(e)[d] && shake(e)[d].st === "playing" && put(e, d, { st: "open" });
    }
    const cur = e.get("cur");
    if (!open) {
      const day = SHAKE_DAYS.find((d) => cur && cur.b && cur.b.text === goodbyeFor(d).mops);
      if (!day) return;
      open = day;
      goneAt = null;
      loadHandshakeArt();
      if (!shake(e)[day]) {
        const missed = SHAKE_DAYS.map((d) => shake(e)[d]).filter((v) => v && v.st === "missed").map((v) => v.n);
        const n = pickHandshake(handshakesFound(), missed);
        put(e, day, { n, st: "open" });
        log.push({ day, pick: n });
      }
      return;
    }
    // a single tap's window has passed: the line goes on, as the tap would have done
    if (pending && e.time() - pending.at > EGG_DOUBLE_TAP) {
      e.get("cur") === pending.cur && e.set("cur", null);
      pending = null;
    }
    if (inWin(e, open)) return void (goneAt = null);
    goneAt == null && (goneAt = e.time());
    if (e.time() - goneAt < MISS_AFTER) return;
    // missed only when the goodbye really ended (Mops on his way out); a ↺ that went back before it keeps the pick open
    const s = shake(e)[open];
    s && s.st === "open" && byeOver(e, open) && (put(e, open, { st: "missed" }), log.push({ day: open, missed: s.n }));
    open = null;
    pending = null;
    eggTapForget("shake");
  }
  // (every frame, as the eggs settle themselves: egg-kick.js)
  bridge.addDepthSource(() => (tick(), []));

  function mopsBox(e) {
    const room = e.room(),
      m = e.pos("mops"),
      k = room === "closet" ? 3 : ((adultPxFor(room) * 0.8) / 45) * 1.15;
    return personBox("mops", m.x, m.y, k);
  }

  const egg = {
    id: "shake",
    tapAt(e, x, y) {
      if (!open || step) return false;
      const s = shake(e)[open];
      // (no handshake this morning, or the pictures failed: a tap on Mops is an ordinary tap)
      if (!s || s.st !== "open" || !isLine(e.get("cur"), open) || handshakeArtFailed()) return false;
      const b = mopsBox(e);
      if (!(x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1)) return false;
      if (eggDoubleTap(e, "shake") !== "double") return ((pending = { at: e.time(), cur: e.get("cur") }), true);
      pending = null;
      const day = open,
        n = s.n;
      const pic = { k: "cutaway", id: "handshake", panel: 0, auto: MAX_SECONDS, day, n };
      let waited = 0,
        played = false;
      // still loading: wait for the pictures (up to ART_WAIT seconds); the line is off screen meanwhile, and comes back after
      const wait = e.until((dt) => handshakeArtReady() || handshakeArtFailed() || (waited += dt || 0) >= ART_WAIT);
      const begin = e.run(() => {
        const run = startHandshakePlay(n, () => (e.audioCtx && e.soundState && e.soundState() === "on" ? { ctx: e.audioCtx(), out: e.fxGain ? e.fxGain() : null } : null));
        if (!run) return void (pic.auto = 0.01); // (never loaded: no picture, the goodbye goes on)
        played = true;
        log.push({ day, play: n });
        // (its picture stays up until the moves end, then the line comes back)
        run.then(() => step === pic && (pic.auto = Math.min(MAX_SECONDS, (pic.el || 0) + 0.05)));
      });
      const done = e.run(() => {
        if (step !== pic) return;
        step = null;
        if (!played) return void put(e, day, { st: "open" });
        saveFound(n);
        put(e, day, { st: "played" });
        log.push({ day, found: n });
      });
      pic.steps = [wait, begin, pic, done];
      step = pic;
      put(e, day, { st: "playing" });
      e.cutIn(pic.steps);
      return true;
    },
    running: () => !!step,
    /** Tests: what happened, the day's goodbye up now, and the found list. */
    log: () => log.slice(),
    open: () => open,
    found: handshakesFound,
  };
  bridge.addEgg(egg);
  return egg;
}
