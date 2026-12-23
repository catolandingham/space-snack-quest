/**
 * The secret handshake at the goodbyes (Brian, 2026-12-11, Snack Quest Chat: "i thought we agreed to have it be triggered by
 * double clicking ganitor during goodby"; "that it randomly chooses what in each morning"; "if you miss one, you miss it").
 *
 *   - While Mops is at the door and the goodbye's lines are up (from his half, goodbyes.js, until Squatch's answer is tapped
 *     away), a DOUBLE TAP on Mops (the double-tap rule, egg-run.js eggDoubleTap) opens Grok's handshake game (side-games/
 *     handshake.html, from branch side/handshake-proto, Brian: "I tested grok", the moves "are ready to go") full screen over the
 *     game, on the morning's move: Mops shows it with its words, the player copies it on Squatch, picks the line, gets the heart.
 *     When the page says it is done (postMessage "ssq-handshake"), it closes, and the goodbye line that was up comes back and the
 *     goodbye goes on exactly as before (the engine's cutIn holds the line while the page is up). A ✕ (top right, after 3 s)
 *     closes it early. Brian 2026-12-11: "Handshake doesn't work!!! You didn't actually make it what grok built" (the first
 *     version only played the moves back).
 *   - Day 1 only: the window also covers his walk out (Brian, 2026-12-12: "Double clicking goat when he is walking out on morning 1
 *     does nothing"): from the end of the goodbye lines, through the bucket butting and the walk to the door (morning.js steps
 *     "butt" and "leave"), until he is out of it (the morning on "home", him hidden). A double tap then opens the same page; the walk
 *     waits where it is while the page is up (morning.js reads egg.holding()) and goes on when it closes. A single tap in the walk
 *     does nothing. Pickup day has no walk-out window: his walk there is the player's own, through several rooms, pushing the crate.
 *   - A single tap on Mops does what any tap on a line does, a moment later (after the double-tap window): the line goes on.
 *     Mops is drawn by the older program, so there is no wobble.
 *   - Which handshake: picked at random when the goodbye starts, from the ones this device has not found yet (all found: any),
 *     never one missed earlier this playthrough. Kept in the game-state field ch1Shake ({ day1, pickup }: { n, st }), st
 *     "open", "played" or "missed". The chapter reset clears it.
 *   - Miss it and it is gone: once the goodbye is over without the double tap and he is gone (out of the door on Day 1; on pickup day, once the lines are over), that morning's handshake is
 *     "missed". A ↺ that goes back to before the goodbye keeps the same pick open (kept in this module too: memo below).
 *   - A tap on Mops while a handshake is open never moves the line on at once: it waits out the double-tap window.
 *   - Found = the page gave its heart. Closed early with ✕: not found, and taps do not open it again for the rest of that goodbye
 *     (Day 1's walk out included): a child tapping fast to hurry the lines opened it again after every ✕ (2026-12-23). The next
 *     goodbye, or the same one said again after a ↺, opens it as before. A page that never loaded and closed itself can still be opened again.
 *   - Found handshakes stay on the device across playthroughs: localStorage ssqKey("handshakes-found"), a sibling of the
 *     secrets' own keys. They are not secrets on the scoreboard (no count, no word there changes).
 *   - Day 2: Squatch answers asleep in bed, and the moves need both of them standing, so Day 2 has no handshake.
 *   - The page is fetched once Chapter 1 is at home, so it comes from the cache at the goodbye. If it never loads (12 s), it closes.
 *   - VERSION 2 (handshake-anytime.js; docs/MASTER-BACKLOG.md): allHandshakesFound() says when every handshake is found on this device;
 *     then the title screen shows a button that opens the page stand-alone ("if someone gets all of them then it becomes a mini game
 *     that can be played anytime").
 */
import { goodbyeFor } from "./goodbyes.js";
import { eggDoubleTap, eggTapForget, EGG_DOUBLE_TAP } from "./egg-run.js";
import { personBox } from "./room-model.js";
import { adultPxFor } from "./room-sizes.js";
import { menuScreen } from "./menu-screen.js";

/** Grok's handshake game, as it is, with its embed mode (?embed=1&move=N). */
export const HANDSHAKE_PAGE = "side-games/handshake.html";
/** The handshakes, by the page's move numbers, each named by its line in the page. */
export const HANDSHAKES = Object.freeze({
  1: "Uh-huh, totally okay (nod)",
  2: "Ooh-la-la-koala (nose pinch)",
  3: "No thanks, I'm not hungry (chin scratch)",
  4: "Attack the Kakamora (ear)",
  5: "NAR-WHALE (ocean wave)",
  6: "Indeed, apple juice cheers",
  7: "And remember, bring spoons",
  8: "Moonstone, mango, mammoth bone, moose (the M)",
  9: "Alien pizza planet oh-oh (antennas)",
  10: "Buh-buh-burrito (knees)",
  11: "Nuh-uh, nope, no way (head shake)",
  12: "Look at me, I'm on YouTube (karate)",
});
export const HANDSHAKE_IDS = Object.freeze(Object.keys(HANDSHAKES).map(Number));
let fetched = false;
function preloadPage() {
  if (fetched || typeof fetch === "undefined") return;
  fetched = true;
  fetch(HANDSHAKE_PAGE).catch(() => (fetched = false));
}

export const SHAKE_DAYS = Object.freeze(["day1", "pickup"]);
const SAVE = "handshakes-found";
/** Seconds after Squatch's answer is gone before the goodbye counts as over (a ↺ puts the lines back within a frame or two). */
const MISS_AFTER = 0.5;
/** The longest a handshake picture can stay up (its real length is set when its moves end). */
const MAX_SECONDS = 15;
/** Seconds before the page counts as never loaded, and before the ✕ shows. */
const SHAKE_FINGER = 16;
const PAGE_WAIT = 12,
  CLOSE_AFTER = 3;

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
/** The title screen (handshake-anytime.js) asks before any frame has run: take the engine's key rule if none is set yet. */
export function handshakeKeyFrom(fn) {
  keyFn = keyFn || fn;
}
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
  let closed = false; // the player closed the page with its ✕ in this goodbye: taps do not open it again until the next one
  const log = []; // tests: what happened
  const texts = (day) => {
    const g = goodbyeFor(day);
    return [g.mops, g.sq];
  };
  const isLine = (s, day) => !!s && !!s.b && texts(day).includes(s.b.text);
  const isPic = (s) => !!step && step.steps.includes(s);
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
  // Day 1 only: Mops is on his way out, from the end of the goodbye lines until he is out of the door (morning.js steps "butt", the
  // bucket butting, and "leave", the walk to the door; after them the morning is on "home" and he is hidden). Pickup day has no
  // such window: his walk there is the player's own, through several rooms, pushing the crate (pickup.js "push").
  function walkOut(e, day) {
    const st = day === "day1" && e.get("ch1Morning");
    return !!st && (st.step === "butt" || st.step === "leave") && e.get("moPose") !== "hidden";
  }
  function tick() {
    const e = E();
    if (!e) return;
    keyFn = keyFn || e.ssqKey || null;
    // the page is fetched once Chapter 1 is at home (the morning, pickup day), so at the goodbye it comes from the cache
    e.room() === "closet" && /^Q/.test(e.get("scene") || "") && preloadPage();
    // (the picture went away from outside, a ↺ or a restart: the handshake stops and the morning's pick is open again)
    if (step && !live(e)) {
      const d = step.day;
      closeFrame(null);
      step = null;
      shake(e)[d] && shake(e)[d].st === "playing" && put(e, d, { st: "open" });
    }
    const cur = e.get("cur");
    if (!open) {
      const day = SHAKE_DAYS.find((d) => cur && cur.b && cur.b.text === goodbyeFor(d).mops);
      if (!day) return;
      open = day;
      closed = false;
      goneAt = null;
      if (!shake(e)[day]) {
        const missed = SHAKE_DAYS.map((d) => shake(e)[d]).filter((v) => v && v.st === "missed").map((v) => v.n);
        const n = pickHandshake(handshakesFound(), missed);
        put(e, day, { n, st: "open" });
        log.push({ day, pick: n });
      }
      return;
    }
    // (a ↺ on Day 1 puts back a line before the goodbye, with the goodbye still to come: he says goodbye again, so it can open again)
    if (closed && cur && cur.b && !isLine(cur, open) && (e.get("q") || []).some((s) => isLine(s, open))) closed = false;
    // a single tap's window has passed: the line goes on, as the tap would have done
    if (pending && e.time() - pending.at > EGG_DOUBLE_TAP) {
      e.get("cur") === pending.cur && e.set("cur", null);
      pending = null;
    }
    if (inWin(e, open) || walkOut(e, open)) return void (goneAt = null);
    goneAt == null && (goneAt = e.time());
    if (e.time() - goneAt < MISS_AFTER) return;
    // missed only when the goodbye really ended (Mops on his way out); a ↺ that went back before it keeps the pick open
    const s = shake(e)[open];
    s && s.st === "open" && byeOver(e, open) && (put(e, open, { st: "missed" }), log.push({ day: open, missed: s.n }));
    open = null;
    pending = null;
    eggTapForget("shake");
  }
  // (every frame of the game, bubbles up or not: bridge.js frame hooks)
  bridge.addFrameHook(() => tick());

  // ---- the page, full screen over the game (as piece-host.js hosts a piece) ----
  let frame = null,
    closeBtn = null,
    timers = [];
  function closeFrame(result) {
    if (!frame) return;
    step && (step.result = result);
    frame.remove();
    closeBtn && closeBtn.remove();
    timers.forEach((t) => clearTimeout(t));
    frame = closeBtn = null;
    timers = [];
    menuScreen("handshake", false);
  }
  function openFrame(pic) {
    menuScreen("handshake", true);
    const f = document.createElement("iframe");
    f.id = "ssq-handshake";
    f.title = "handshake";
    f.src = HANDSHAKE_PAGE + "?embed=1&move=" + pic.n;
    f.allow = "autoplay";
    f.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483002;background:#2b2b2b";
    frame = f;
    let loaded = false;
    f.addEventListener("load", () => (loaded = true));
    timers.push(setTimeout(() => frame === f && !loaded && closeFrame(null), PAGE_WAIT * 1000));
    // a way out with no words: a plain ✕, top right, after a moment
    timers.push(
      setTimeout(() => {
        if (frame !== f) return;
        const b = document.createElement("button");
        b.textContent = "\u2715";
        b.setAttribute("aria-label", "close");
        b.style.cssText = "position:fixed;top:max(8px,env(safe-area-inset-top));right:8px;width:44px;height:44px;border:0;border-radius:22px;background:rgba(27,33,45,.55);color:#fff;font:700 22px system-ui,sans-serif;z-index:2147483003";
        b.addEventListener("click", () => ((closed = true), closeFrame(null)));
        closeBtn = b;
        document.body.appendChild(b);
      }, CLOSE_AFTER * 1000),
    );
    document.body.appendChild(f);
  }
  typeof window !== "undefined" &&
    window.addEventListener("message", (ev) => {
      const d = ev && ev.data;
      if (!frame || !d || d.type !== "ssq-handshake" || !d.done || ev.source !== frame.contentWindow) return;
      log.push({ msg: d });
      closeFrame({ heart: !!d.heart, move: d.move });
    });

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
      const walking = !isLine(e.get("cur"), open) && walkOut(e, open);
      if (!s || s.st !== "open" || !(isLine(e.get("cur"), open) || walking) || typeof document === "undefined") return false;
      const b = mopsBox(e);
      // (his whole drawing, and a finger's width round it: during the goodbye nothing else on the floor takes taps)
      if (!(x >= b.x0 - SHAKE_FINGER && x <= b.x1 + SHAKE_FINGER && y >= b.y0 - SHAKE_FINGER && y <= b.y1 + SHAKE_FINGER)) return false;
      // (closed with the ✕ in this goodbye: a tap on a line is an ordinary tap, and one in the walk does nothing)
      if (closed) return walking;
      // (a single tap in the walk has no line to move on: it does nothing, and the walk goes on)
      if (eggDoubleTap(e, "shake") !== "double") return (walking || (pending = { at: e.time(), cur: e.get("cur") }), true);
      pending = null;
      const day = open,
        n = s.n;
      const pic = { day, n, steps: null, result: null };
      const hold = e.until(() => !frame);
      const done = e.run(() => {
        if (step !== pic) return;
        step = null;
        const r = pic.result;
        if (!r || !r.heart) return void put(e, day, { st: "open" });
        saveFound(n);
        put(e, day, { st: "played" });
        log.push({ day, found: n });
      });
      pic.steps = [hold, done];
      step = pic;
      put(e, day, { st: "playing" });
      e.cutIn(pic.steps);
      openFrame(pic);
      log.push({ day, play: n });
      return true;
    },
    running: () => !!step,
    /** True while the page is up: morning.js holds Mops's walk-out still then (and he goes on when it closes). */
    holding: () => !!step,
    /** Tests: the page now open, or null. */
    frame: () => frame,
    /** Tests: what happened, the day's goodbye up now, and the found list. */
    log: () => log.slice(),
    open: () => open,
    found: handshakesFound,
  };
  bridge.addEgg(egg);
  return egg;
}
