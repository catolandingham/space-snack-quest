/**
 * The Chapter 1 parts a player can continue from, in the order the story reaches them.
 * Each one is a section-restart checkpoint: starting it calls the same jump (or start) the
 * section restart uses, so the game state is the state of arriving at that part.
 * Parts that cannot start cleanly are listed in CONTINUE_LEFT_OUT and are not tiles.
 */
import { LUNCH_STEPS } from "./lunch-sneak.js";
import { BAY_STEPS } from "./loading-bay-place.js";
import { EVENING_STEPS, STEP_ROOM } from "./evening.js";
import { ESCAPE_STEPS, RESTART_TO } from "./escape.js";
import { PICKUP_STEPS, PK_RESTART_TO } from "./pickup.js";

const PARTY = Object.freeze(["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8a", "P8b", "P8c", "P9"]);
const HOME = Object.freeze(["night", "rocket", "closet", "box", "toBag", "lunch"]);
// The lunch's opening (↺ during the walk-in calls start()), then each step the player controls.
const LUNCH = Object.freeze(["open", ...LUNCH_STEPS]);
// Story order. "after" is not here: ↺ in those lines jumps to walkby.
// walkby is left out: jump("walkby") stands him on the home step and only reaches the walk after a queued walk.
const BAY = Object.freeze(["pa", "counter", "hallway", "arrive", "cargo", "robots", "sneak", "talk", "promise", "peek", "form", "back", "take", "eat", "orders", "talkto", "spit", "box", "give", "home", "hall"]);
// box is left out: jump("box") is sent to the closet step.
const ESCAPE = Object.freeze(["start", ...ESCAPE_STEPS.filter((step) => step !== "box")]);

// Where an in-between step restarts (the same maps as each beat's restart()).
const LUNCH_TO = Object.freeze({ walkin: "open", tohall: "give", arrive: "give", given: "give", mopsBack: "back", tocounter: "snack", one: "snack", grab: "snack", chew: "snack", handoff: "snack" });
// The walk between the PA and the counter restarts at the hallway, which is still ahead, so it stays the PA part.
const BAY_TO = Object.freeze({ walk: "pa", after: "home", walkby: "home", hallout: "hall" });
const HOME_TO = Object.freeze({ night: "night", pa: "night", mopsUp: "night", mopsOut: "night", wake: "night" });
// evening.js restart(), the back map for steps the player does not control.
const EVENING_TO = Object.freeze({ walkin: "wall", gallery: "wall", tohall: "wall", tostorm: "hide", storm: "hide", window: "greet", pet: "greet", talk: "ask", read: "ask", leaving: "ask", pass: "gohome", homein: "box", hold: "crate", mars: "crate", evening: "show", fight: "show", fightend: "choose", asleep: "bed", idea: "bed", choosing: "bin", order: "bin", posted: "post", sleep: "tobed" });

const ESCAPE_PIC = Object.freeze({
  start: "home-closed", show: "home-closed", crate: "home-closed", cal: "home-closed", drawplan: "home-closed", sneak: "home-closed", closet: "home-closed", box: "home-closed",
  mop: "delivery-day", mopoff: "delivery-day", walkhome: "delivery-day",
  ball: "delivery-night", grab: "delivery-night", tohall: "delivery-night",
  pad: "hallway",
  computer: "office", duck: "office", site: "office", label: "office", tobar: "office",
  tunnel: "vent", lamp: "vent", wall: "vent", toys: "vent", stubs: "vent", note: "vent", slip: "vent",
  snacks: "hall", food: "hall", gohome: "hall",
});
const PICKUP_HOME = new Set(["note", "mop", "poster", "pack", "bucket", "snacks", "walls", "label", "getin", "push", "snip", "lastwalk"]);
const PICKUP_OPEN = new Set(["box", "packnote", "dress", "practice"]);
const PICKUP_OFFICE = new Set(["tape"]);

function picture(kind, step) {
  if (kind === "morning" || kind === "home") return step === "box" ? "home-open" : "home-closed";
  if (kind === "party") return ["P1", "P5", "P8a", "P8c"].includes(step) ? "home-closed" : "hall";
  if (kind === "lunch") return step === "give" || step === "back" ? "hallway" : "hall";
  if (kind === "bay") return step === "pa" || step === "counter" || step === "hall" ? "hall" : step === "hallway" ? "hallway" : "delivery-day";
  if (kind === "evening") {
    const room = STEP_ROOM[step];
    if (room === "passage") return "hallway";
    if (room === "hall") return "hall";
    if (room === "hangar") return "delivery-night";
    return "home-closed";
  }
  if (kind === "escape") return ESCAPE_PIC[step] || "home-closed";
  if (kind === "pickup") {
    if (PICKUP_OPEN.has(step)) return "home-open";
    if (PICKUP_HOME.has(step)) return "home-closed";
    if (PICKUP_OFFICE.has(step)) return "office";
    return "delivery-pickup";
  }
  return "home-closed";
}

function rows(kind, steps) {
  return steps.map((step) => Object.freeze({ id: kind === "morning" ? "morning" : kind + ":" + step, kind, step, picture: picture(kind, step) }));
}

export const CONTINUE_PARTS = Object.freeze([
  ...rows("morning", ["start"]),
  ...rows("party", PARTY),
  ...rows("home", HOME),
  ...rows("lunch", LUNCH),
  ...rows("bay", BAY),
  ...rows("evening", EVENING_STEPS),
  ...rows("escape", ESCAPE),
  ...rows("pickup", PICKUP_STEPS),
]);

const INDEX = new Map(CONTINUE_PARTS.map((p, i) => [p.id, i]));

export function continuePartIndex(id) {
  return INDEX.has(id) ? INDEX.get(id) : -1;
}

/**
 * The part the player is in now, or "" when this moment is not one of the checkpoints.
 * `get` reads a game-state field. `room` is the room on screen.
 */
export function continuePartNow(get, room) {
  if (!get) return "";
  const scene = String(get("scene") || "");
  const pk = get("ch1Pickup");
  if (pk && pk.step && pk.step !== "done") {
    const step = PICKUP_STEPS.includes(pk.step) ? pk.step : PK_RESTART_TO[pk.step];
    return step ? "pickup:" + step : "";
  }
  const es = get("ch1Escape");
  if (es && es.step && es.step !== "done" && get("ch1Day2")) {
    const step = es.step === "card" || es.step === "start" ? "start" : es.step === "box" ? "closet" : ESCAPE_STEPS.includes(es.step) ? es.step : RESTART_TO[es.step];
    return step ? "escape:" + step : "";
  }
  const ev = get("ch1Evening");
  if (ev && ev.step && ev.step !== "done" && ev.step !== "hallsneak") {
    const step = EVENING_STEPS.includes(ev.step) ? ev.step : EVENING_TO[ev.step];
    return step ? "evening:" + step : "";
  }
  const bay = get("ch1Bay");
  if (bay && bay.step && bay.step !== "done" && get("ch1Day2")) {
    const step = BAY.includes(bay.step) ? bay.step : BAY_TO[bay.step];
    return step ? "bay:" + step : "";
  }
  const lu = get("ch1Lunch");
  if (lu && lu.step && lu.step !== "done" && get("ch1Day2")) {
    const step = LUNCH.includes(lu.step) ? lu.step : LUNCH_TO[lu.step];
    return step ? "lunch:" + step : "";
  }
  const hm = get("ch1HomeMorning");
  if (hm && hm.step && hm.step !== "done" && get("ch1Day2")) {
    const step = HOME.includes(hm.step) ? hm.step : HOME_TO[hm.step];
    return step ? "home:" + step : "";
  }
  const party = get("ch1PartyNow");
  if (party && party.scene && party.scene !== "done" && scene[0] === "Q" && PARTY.includes(party.scene)) return "party:" + party.scene;
  const morning = get("ch1Morning");
  if (morning && room === "closet" && scene[0] === "Q") return "morning";
  return "";
}

/** Parts with no tile, and why a fresh start cannot land on them cleanly. */
export const CONTINUE_LEFT_OUT = Object.freeze([
  Object.freeze({ id: "O4, S1L, S4, S6, S7, S7b, S9, S11", why: "The title starts the redesigned chapter, which never enters these older scenes. Their checkpoints restore an in-memory check from that play, so a fresh start cannot rebuild them." }),
  Object.freeze({ id: "Q4", why: "The old night mailbox. The redesigned night is the evening's steps, and the chapter the title starts does not enter Q4." }),
  Object.freeze({ id: "morning song and home alone", why: "Before the song, ↺ replays the morning from asleep (the morning part). After the song, ↺ restores a snapshot that exists only in that play. There is no jump to those steps." }),
  Object.freeze({ id: "TV story, bedtime story", why: "They play inside the party night's queue. They are not section-restart checkpoints of their own." }),
  Object.freeze({ id: "party:P9b", why: "jump(\"P9b\") with no cleanup already finished restarts the cleanup (P9) instead of the talk at home." }),
  Object.freeze({ id: "bay:after and bay:walkby", why: "jump(\"walkby\") stands him on the home step and only reaches the walk-by after a queued walk, so a fresh start is the home step. ↺ in the lines after the hairball calls that same jump. ↺ while he is already walking by restores a snapshot from that play." }),
  Object.freeze({ id: "escape:box", why: "jump(\"box\") is sent to the closet step, so it does not start the box. ↺ while he is on the box restores a snapshot from that play." }),
  Object.freeze({ id: "pickup:isfred", why: "jump(\"isfred\") opens the office on the photo step, and ↺ there goes to the tape step, which is the checkpoint." }),
  Object.freeze({ id: "in-between steps", why: "A step the player does not control restarts at one of the parts above (each beat's restart map). The bay's walk from the announcement to the counter stays the PA part: its restart jumps to the hallway, which the player has not reached yet." }),
]);

// A bay step the player controls must be a tile. Fail at load if one is missing (the list above is the story order).
for (const step of BAY_STEPS) {
  if (step !== "walkby" && !BAY.includes(step)) throw new Error("continue: bay step " + step + " has no part");
}
