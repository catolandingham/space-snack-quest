/**
 * SKIP on every long stretch where the player only watches (Brian 2026-12-04, "A": "a SKIP button on every stretch over
 * 8 s where the player only watches"; 2026-11-29 "B": it comes up 3 seconds in, the first viewing too; 2026-12-08 he
 * picked the word "SKIP", the same everywhere). The button and its rule are skip.js's (the sing-along's own); this file
 * only says which stretches have one and how a press gets to their end.
 *
 * Watching only: the player has no control and nothing on screen waits for a tap (no bubble or card waiting for NEXT, no
 * picture to tap; a line or a picture that moves on by itself is still watching). A stretch is one unbroken run of that,
 * and it is one of the stretches below when its `starts` test holds at some frame of the run (a test reads the game
 * state; `last` is the last line or card the game showed). It ends the moment the player can act again: a line waiting
 * for NEXT, a card, a switch card, or control back. Every run of watching that matches none of them has no SKIP (the
 * others measured under 8 s: README "SKIP on long watch-only stretches").
 *
 * A press plays the rest of the stretch out at once (the engine's own frame update, `advance`, a twentieth of a second at
 * a time, until the stretch ends), so it lands exactly where watching it would have: every flag the stretch sets is set,
 * everyone stands where the stretch leaves them, the room and the music are the ones that follow. The sound is hushed for
 * a moment so the stretch's sounds do not all play at once. Nothing here is game state: a run lives only as long as the
 * game state shows it (CLAUDE.md "Code").
 */
import { line } from "./morning-lines.js";
import { bayWords } from "./loading-bay-lines.js";
import { pickupWords } from "./pickup-lines.js";

/** How far a press plays ahead at most (game seconds), and its step; the hush after it (seconds). */
export const SKIP_PLAY = Object.freeze({ most: 90, step: 0.05, hush: 0.5 });

// Steps that wait for a tap (00-core.js de(): a bubble, a card, a panel, a flashback, a tap wait, a cutaway picture),
// unless marked to move on by themselves (`auto`: auto-line.js, cutaway.js).
const TAP_STEPS = new Set(["bub", "card", "panel", "fb", "wait", "cutaway"]);
export const waitsForTap = (c) => !!c && TAP_STEPS.has(c.k) && !c.auto;
/** The player can only watch: no control, and nothing up that waits for a tap. */
export const watchOnly = (e) => !!e && !e.get("ctrl") && !waitsForTap(e.get("cur"));

/** The last line (or card) the game showed: its words. */
export function lastShown(e) {
  const log = (e && e.get("log")) || [];
  for (let i = log.length - 1; i >= 0; i--) if (log[i].k === "bub" || log[i].k === "card") return log[i].text || "";
  return "";
}

const st = (e, field) => e.get(field) || {};
/**
 * The stretches, in the order a player meets them. `len`: game seconds from its start to where the player can act again,
 * as measured by the kid robot (tests/ch1-kid-play.mjs) on 2026-12-08; tests/skip-stretches.mjs measures each again.
 */
export const SKIP_STRETCHES = Object.freeze([
  // Day 1, the morning: Mops says goodbye, butts his bucket out of the door and goes after it (bucket-butt.js)
  { id: "mops-leaves", len: 9.5, what: "Mops butts his bucket out and leaves for work", starts: (e) => ["butt", "leave"].includes(st(e, "ch1Morning").step) },
  // the party (P3): after Isfred's "...the band!": the band walks on, the croc close-up, the guests pair off and dance
  { id: "band-plays", len: 11.5, what: "the band walks on and plays, the Croc Boy close-up, the guests dance", starts: (e) => st(e, "ch1PartyNow").scene === "P3" && !!st(e, "ch1PartyNow").lights },
  // the clean-up, Mops: the first WRING · beard plays the morning's beard pictures
  { id: "first-wring", len: 9.2, what: "the first WRING · beard: the beard pictures", starts: (e) => ((c) => !!c && !c.done && c.wrung === 0)(st(e, "ch1PartyNow").clean) && e.room() === "hall" },
  // home after the clean-up: Mops butts the bucket in and comes to his place, up to "Squatch."
  { id: "bucket-home", len: 15.7, what: "Mops comes home and butts his bucket in", starts: (e) => ["P9b", "P8b"].includes(st(e, "ch1PartyNow").scene) && e.room() === "closet" && !st(e, "ch1PartyNow").truthPick },
  // the end of Day 1, Mops: after STAMP · note he walks back, nods off, the room fades, up to the switch card
  { id: "gift-sleep", len: 19.1, what: "after STAMP · note: Mops walks back to bed and falls asleep", starts: (e) => st(e, "ch1MopsGift").step === "stamping" },
  // Day 2, the bay: the three workers come in, up to "Dot. Bob. Lou."
  { id: "workers-come-in", len: 8.7, what: "the three workers come into the bay", starts: (e) => st(e, "ch1Bay").step === "talk" && [bayWords("sq-was-me"), bayWords("isfred-tapes")].includes(lastShown(e)) },
  // the tools handed over, the workers climb the ramp, the scanner stops Lou ("FUR. STOP.", by itself) up to "It's made of hair."
  { id: "workers-board", len: 9.1, what: "the robots take the tools, the workers board, the scanner stops Lou", starts: (e) => st(e, "ch1Bay").step === "talk" && lastShown(e) === bayWords("dot-toaster") },
  // after the code: the robot rolls off with the form, the ramp goes up, the ship leaves, Isfred goes, up to the switch card
  { id: "ship-leaves", len: 11.7, what: "the robot takes the form away and the ship leaves", starts: (e) => st(e, "ch1Bay").step === "form" && lastShown(e) === bayWords("isfred-code") },
  // the evening, as Mops behind the bar: the family comes in and walks to the window, up to "Whoa. It's SO red." (the robots
  // rolling out before the switch card is under 8 s: no SKIP)
  { id: "family-to-window", len: 11.9, what: "the family comes in and walks to the window", starts: (e) => st(e, "ch1Evening").step === "window" },
  // after the brochure: the family leaves, up to the switch card
  { id: "family-leaves", len: 11.0, what: "the family leaves the hall", starts: (e) => st(e, "ch1Evening").step === "leaving" },
  // night one: SLEEP · bed, the lights go down, Mops falls asleep, his snores, the idea in pictures, up to his thought
  { id: "lights-out", len: 20.1, what: "lights out: Mops falls asleep and the idea comes in pictures", starts: (e) => st(e, "ch1Evening").step === "asleep" },
  // the escape: rolled up at the vent, the robot docks, the picture goes inside, up to the switch card
  { id: "robot-docks", len: 11.5, what: "rolled up at the vent: the robot docks", starts: (e) => st(e, "ch1Escape").step === "rolled" },
  // pickup day: after "They LOOK inside now.", the new robot carries a crate to the scanner, sends it up the ramp and comes
  // back to the row, up to SPILL · bucket (the robot's walk in before it, to "NO FUR. PROCEED.", is under 8 s: no SKIP)
  { id: "robot-checks", len: 13.3, what: "the new robot scans a crate and sends it up the ramp", starts: (e) => st(e, "ch1Pickup").step === "watch" && lastShown(e) === pickupWords("sq-look-inside") },
  // in the mailbox: his crate is read, opened, scanned and sent up the ramp, up to "ARS CAKES. LOADING."
  { id: "crate-sent", len: 13.8, what: "from the mailbox: his crate is scanned and sent up the ramp", starts: (e) => st(e, "ch1Pickup").step === "held" },
  // the vent room: Mops steps out in front of the desk and bites off his beard, up to "Take it. You need it more."
  { id: "beard-off", len: 8.7, what: "Mops bites off his beard", starts: (e) => st(e, "ch1Pickup").step === "stroke" },
]);

export function createSkipStretches(bridge) {
  let run = null, // { id, at } the stretch on now
    watching = false,
    seenT = null;
  const E = () => bridge.engine();
  // Once a frame (the first key() asked that frame): the run of watching, and which stretch it is.
  function update() {
    const e = E();
    if (!e) return void ((run = null), (watching = false));
    const t = e.time();
    if (t === seenT) return;
    seenT = t;
    if (!watchOnly(e)) return void ((run = null), (watching = false));
    watching = true;
    if (!run) {
      const s = SKIP_STRETCHES.find((q) => q.starts(e));
      s && (run = { id: s.id, at: t });
    }
  }
  // Plays the rest of the stretch out (see the top of this file).
  function playOut(id, key) {
    const e = E();
    if (!e || !e.advance) return;
    hush(e);
    for (let i = 0; i < SKIP_PLAY.most / SKIP_PLAY.step; i++) {
      update();
      if (!run || run.id !== id || id + "@" + run.at !== key) return;
      e.advance(SKIP_PLAY.step);
    }
  }
  let hushTo = null,
    hushTimer = 0;
  function hush(e) {
    const c = e.audioCtx && e.audioCtx(),
      g = e.masterGain && e.masterGain();
    if (!c || !g) return;
    const t = c.currentTime,
      v = hushTo != null ? hushTo : g.gain.value;
    hushTo = v;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0, t);
    g.gain.setValueAtTime(0, t + SKIP_PLAY.hush);
    g.gain.linearRampToValueAtTime(v, t + SKIP_PLAY.hush + 0.25);
    clearTimeout(hushTimer); // (a second press inside the hush keeps the volume from before the first)
    hushTimer = setTimeout(() => (hushTo = null), (SKIP_PLAY.hush + 0.3) * 1000);
  }
  for (const s of SKIP_STRETCHES) {
    const key = () => (update(), run && run.id === s.id ? s.id + "@" + run.at : null);
    bridge.skip.register({ id: s.id, label: line("button-skip"), key, jump: () => playOut(s.id, key()) });
  }
  return {
    /** Tests: the stretch on now ({ id, at }) or null, and whether the player can only watch. */
    now: () => (update(), run ? { ...run, watching } : null),
  };
}
