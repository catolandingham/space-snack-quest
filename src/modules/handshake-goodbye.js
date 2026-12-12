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
 *   - Miss it and it is gone: once the goodbye is over without the double tap, that morning's handshake is "missed".
 *   - Found handshakes stay on the device across playthroughs: localStorage ssqKey("handshakes-found"), a sibling of the
 *     secrets' own keys. They are not secrets on the scoreboard (no count, no word there changes).
 *   - Day 2: Squatch answers asleep in bed, and the moves need both of them standing, so Day 2 has no handshake.
 *   - Until the pictures have loaded (or if they fail), the double tap does nothing.
 *   - VERSION 2 SEAM (not built; docs/MASTER-BACKLOG.md): allHandshakesFound() says when every handshake is found on this device,
 *     for the mini-game Brian asked for ("if someone gets all of them then it becomes a mini game that can be played anytime").
 */
import { goodbyeFor } from "./goodbyes.js";
import { eggDoubleTap, eggTapForget, EGG_DOUBLE_TAP } from "./egg-run.js";
import { personBox } from "./room-model.js";
import { adultPxFor } from "./room-sizes.js";
import { HANDSHAKE_IDS, loadHandshakeArt, handshakeArtReady, startHandshakePlay, stopHandshakePlay } from "./handshake-play.js";

export const SHAKE_DAYS = Object.freeze(["day1", "pickup"]);
const SAVE = "handshakes-found";
/** Seconds after Squatch's answer is gone before the goodbye counts as over (a ↺ puts the lines back within a frame or two). */
const MISS_AFTER = 0.5;
/** The longest a handshake picture can stay up (its real length is set when its moves end). */
const MAX_SECONDS = 15;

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
    return s && typeof s === "object" ? s : {};
  };
  const put = (e, day, v) => e.set("ch1Shake", { ...shake(e), [day]: { ...(shake(e)[day] || {}), ...v } });

  function tick() {
    const e = E();
    if (!e) return;
    keyFn = keyFn || e.ssqKey || null;
    // (the picture went away from outside, a ↺ or a restart: the handshake stops and the morning's pick is open again)
    if (step && !isPic(e.get("cur")) && !(e.get("q") || []).includes(step) && !(e.get("q") || []).includes(step.done) && e.get("cur") !== step.done) {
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
    const s = shake(e)[open];
    s && s.st === "open" && (put(e, open, { st: "missed" }), log.push({ day: open, missed: s.n }));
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
      if (!s || s.st !== "open" || !isLine(e.get("cur"), open) || !handshakeArtReady()) return false;
      const b = mopsBox(e);
      if (!(x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1)) return false;
      if (eggDoubleTap(e, "shake") !== "double") return ((pending = { at: e.time(), cur: e.get("cur") }), true);
      pending = null;
      const day = open,
        n = s.n;
      const pic = { k: "cutaway", id: "handshake", panel: 0, auto: MAX_SECONDS, day, n };
      step = pic;
      put(e, day, { st: "playing" });
      const done = e.run(() => {
        if (step !== pic) return;
        step = null;
        saveFound(n);
        put(e, day, { st: "played" });
        log.push({ day, found: n });
      });
      pic.done = done;
      e.cutIn([pic, done]);
      log.push({ day, play: n });
      const run = startHandshakePlay(n, () => (e.audioCtx && e.soundState && e.soundState() === "on" ? { ctx: e.audioCtx(), out: e.fxGain ? e.fxGain() : null } : null));
      // (its picture stays up until the moves end, then the line comes back)
      run && run.then(() => step === pic && (pic.auto = Math.min(MAX_SECONDS, (pic.el || 0) + 0.05)));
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
