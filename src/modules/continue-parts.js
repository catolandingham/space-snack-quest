/**
 * One tile per Chapter 1 part, in play order. A part is one of the chapter's stretches
 * (the morning, the party, Day 2's morning, the lunch, the bay, the evening, the escape,
 * pickup day). The tile and Continue both start at that part's first section-restart
 * checkpoint. The tile's picture is the locked room where most of that part happens
 * (`tile`); Continue still shows the room where the part starts (`picture`).
 */
export const CONTINUE_PARTS = Object.freeze([
  Object.freeze({ id: "morning", kind: "morning", step: "start", picture: "home-closed", tile: "docs/locked-rooms/home-room-empty-closed-v6.png" }),
  Object.freeze({ id: "party", kind: "party", step: "P1", picture: "home-closed", tile: "docs/locked-rooms/hall-room-empty-v3.png" }),
  Object.freeze({ id: "home", kind: "home", step: "night", picture: "home-closed", tile: "docs/locked-rooms/home-room-empty-closed-v6.png" }),
  Object.freeze({ id: "lunch", kind: "lunch", step: "open", picture: "hall", tile: "docs/locked-rooms/hall-room-empty-v3.png" }),
  Object.freeze({ id: "bay", kind: "bay", step: "pa", picture: "hall", tile: "docs/locked-rooms/delivery-room-empty-day-v3.png" }),
  Object.freeze({ id: "evening", kind: "evening", step: "wall", picture: "hallway", tile: "docs/locked-rooms/hallway-room-empty-v7.png" }), // (v7: the office opening, round 9 fix 59)
  Object.freeze({ id: "escape", kind: "escape", step: "start", picture: "home-closed", tile: "docs/locked-rooms/vent-room-empty-v1.png" }),
  Object.freeze({ id: "pickup", kind: "pickup", step: "note", picture: "home-closed", tile: "docs/locked-rooms/delivery-room-empty-pickup-v4.png" }),
]);

const INDEX = new Map(CONTINUE_PARTS.map((p, i) => [p.id, i]));

/** A part id, or a checkpoint id from an older save ("lunch:plant"), as a part index. */
export function continuePartIndex(id) {
  if (!id) return -1;
  if (INDEX.has(id)) return INDEX.get(id);
  const kind = String(id).split(":")[0];
  return INDEX.has(kind) ? INDEX.get(kind) : -1;
}

/**
 * The part the player is in now, or "" between parts. `get` reads a game-state field.
 * `room` is the room on screen.
 */
export function continuePartNow(get, room) {
  if (!get) return "";
  const scene = String(get("scene") || "");
  const pk = get("ch1Pickup");
  if (pk && pk.step && pk.step !== "done") return "pickup";
  const es = get("ch1Escape");
  if (es && es.step && es.step !== "done" && get("ch1Day2")) return "escape";
  const ev = get("ch1Evening");
  // (36b, the bay's hall sneak: the evening is waiting, and the bay still has the player)
  if (ev && ev.step && ev.step !== "done" && ev.step !== "hallsneak") return "evening";
  const bay = get("ch1Bay");
  if (bay && bay.step && bay.step !== "done" && get("ch1Day2")) return "bay";
  const lu = get("ch1Lunch");
  if (lu && lu.step && lu.step !== "done" && get("ch1Day2")) return "lunch";
  const hm = get("ch1HomeMorning");
  if (hm && hm.step && hm.step !== "done" && get("ch1Day2")) return "home";
  const party = get("ch1PartyNow");
  if (party && party.scene && party.scene !== "done" && scene[0] === "Q") return "party";
  const morning = get("ch1Morning");
  if (morning && room === "closet" && scene[0] === "Q") return "morning";
  return "";
}

/**
 * Not a tile. A part's later checkpoints start from that part's first checkpoint instead.
 * These cannot be a part's start on their own.
 */
export const CONTINUE_LEFT_OUT = Object.freeze([
  Object.freeze({ id: "O4, S1L, S4, S6, S7, S7b, S9, S11", why: "The title starts the redesigned chapter, which never enters these older scenes. Their checkpoints restore an in-memory check from that play." }),
  Object.freeze({ id: "Q4", why: "The old night mailbox. The redesigned night is the evening, and the chapter the title starts does not enter Q4." }),
  Object.freeze({ id: "morning after it starts", why: "The morning tile starts the morning from asleep. Later morning steps restore a snapshot that exists only in that play." }),
  Object.freeze({ id: "TV story, bedtime story", why: "They play inside the party. The party tile starts at the peek (P1)." }),
  Object.freeze({ id: "party:P9b", why: "jump(\"P9b\") with no cleanup finished restarts the cleanup. The party tile starts at P1." }),
  Object.freeze({ id: "checkpoints inside a part", why: "Each tile is the part's first checkpoint. Continue resumes that start, not a later step in the same part." }),
]);
