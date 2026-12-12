/**
 * ?play=<id>: opens the party at P6 and starts one party game straight away, for Brian's tester page (games/index.html).
 * It does what the player does: stands Squatch beside that person and presses their TALK button, so the game starts
 * through the party's own TALK path (party-game-starts.js). Only ?play= with ?ch=1 does anything (the page's links carry
 * both); nothing in the game links here. Unlike ?beat=, ?ship= and ?piece=, this works on the live site too (Brian,
 * 2026-12-12: one link to test every mini game).
 */
import { OCTOPUS_SNACKS } from "./party-hall.js";
import { startMopOffReplay } from "./mopoff2.js";

/** The ids the tester page may ask for, and who each one talks to. */
export const PLAY_IDS = Object.freeze({ dance: "teal", official: "isfred", octopus: "octopus-guest", snacks: "bartender", balloon: "robot", photo: "camera", mopoff: "" });

let phase = 0;
let at = 0;
let id = "";
let last = 0;

function wanted() {
  try {
    const q = new URLSearchParams(location.search);
    const p = q.get("play") || "";
    return p in PLAY_IDS && q.get("ch") === "1" ? p : "";
  } catch (e) {
    return "";
  }
}

/** Where his feet go: close to the person, on the room's side of them (the same places the party's tests use). */
function beside(p, who) {
  if (who === "bartender") return { x: 780, y: 497 };
  if (who === "isfred") return { x: p.isfred.x - 70, y: p.isfred.y + 30 };
  if (who === "octopus-guest") return { x: OCTOPUS_SNACKS.x - 60, y: OCTOPUS_SNACKS.y - 10 };
  // the camera tourist stands near the friend dancer: his far side keeps the dancer's TALK out of reach
  if (who === "camera") return { x: p.people[who].x + 66, y: p.people[who].y + 6 };
  return { x: p.people[who].x - 66, y: p.people[who].y + 6 };
}

function step(api) {
  const ss = window.__ss;
  const n = ss && ss.op;
  const party = api.beat && api.beat("ch1-party");
  if (!n || !party || !n.scene) return;
  const t = performance.now() / 1000;
  const dt = last ? t - last : 0;
  last = t;
  at += dt;
  if (phase === 0) {
    if (at < 1.5) return; // let the chapter's own start finish first
    // Chapter 1 has started from the link (?ch=1): open the party at P6, with nothing else queued
    phase = 1;
    at = 0;
    n.q = [];
    n.cur = null;
    n.moPose = "hidden";
    party.jump("P6");
    return;
  }
  const p = n.ch1PartyNow;
  if (!p || p.scene !== "P6") return;
  const who = PLAY_IDS[id];
  if (phase === 1) {
    if (at < 1.4) return;
    n.taught = new Set(["party-stare"]);
    // everyone stands still, so nobody walks away from him
    Object.values(p.people).forEach((q) => {
      q.task = "";
      q.wait = 9999;
    });
    if (id === "octopus") {
      p.oct.mode = "snacks";
      p.people[who].x = OCTOPUS_SNACKS.x;
      p.people[who].y = OCTOPUS_SNACKS.y;
      p.people[who].task = "octopus";
    }
    const b = beside(p, who);
    n.sq.x = b.x;
    n.sq.y = b.y;
    phase = 2;
    at = 0;
    return;
  }
  if (phase === 2) {
    const act = n.act ? n.act.verb : "";
    if (act === "TALK") {
      ss.actionDown();
      ss.actionUp();
      // the robot's and the octopus's first lines wait for a tap, so the game would never start: tap them through
      phase = id === "balloon" || id === "octopus" ? 4 : 3;
      at = 0;
    } else if (at > 12) phase = 3;
    return;
  }
  if (phase === 4) {
    if (n.cur && n.cur.k === "bub" && at > 0.4) {
      ss.opTap();
      at = 0;
    }
    if (p.balloon && p.balloon.on) phase = 3;
    if (id === "octopus" && p.oct && p.oct.mode === "parkour") phase = 3;
    if (at > 20) phase = 3;
  }
}

/** Called once, before the bridge freezes. A timer drives it (the music tick stops while a cutscene holds the game). */
export function installPlayLink(api) {
  id = wanted();
  if (!id) return;
  if (id === "mopoff") return installMopOff();
  const timer = window.setInterval(() => {
    try {
      step(api);
    } catch (e) {
      console.error(e);
      phase = 3;
    }
    if (phase === 3) window.clearInterval(timer);
  }, 100);
}

/**
 * play=mopoff: the Mop-Off straight away, the way the Continue tile starts it (startMopOffReplay: a fresh round outside
 * the story, the best kept on the device). GO ON then returns to the games page, because the story behind it is only
 * the Chapter 1 title and would strand the player (Brian, 2026-12-12: the page starts every game on its own).
 */
function installMopOff() {
  let t0 = 0;
  const timer = window.setInterval(() => {
    try {
      const ss = window.__ss;
      if (!ss || !ss.op || !ss.op.scene) return;
      t0 = t0 || performance.now();
      if (performance.now() - t0 < 1500) return; // let the chapter's own start finish first
      window.clearInterval(timer);
      startMopOffReplay({ onExit: () => location.assign(new URL("games/", location.href).href.replace(/\?.*$/, "")) });
    } catch (e) {
      window.clearInterval(timer);
      console.error(e);
    }
  }, 100);
}
