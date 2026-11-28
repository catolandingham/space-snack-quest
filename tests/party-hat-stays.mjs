/**
 * Brian 2026-11-28: "his hat fell off during the party and by the octopus, but when we walked over we couldn't pick
 * it back up... when we went back to the room, somehow it magically reappeared after we'd hid underneath the bed."
 * Node-only: a knocked-off piece lies on the floor and offers PICK UP; picking it up flies it back and he wears it
 * again; resume after an alarm keeps the outfit as it was (the fallen piece is still off).
 *   node tests/party-hat-stays.mjs
 */
import { createFreePlay } from "../src/modules/party-free.js";
import { knockNext, tickPieces, wornNow, pickUpPiece } from "../src/modules/party-outfit.js";

const fails = [];
const check = (label, ok, d) => (console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok || d === undefined ? "" : " " + JSON.stringify(d)}`), ok || fails.push(label));

const sq = { x: 400, y: 500, f: 1 };
let P;
const noop = () => {};
const E = { forgetSaved: noop, hallSizes: () => ({ squatch: 1, adult: 1 }), sfx: noop, walkOff: noop, queue: noop, until: noop, run: noop, step: noop, get: () => 0, set: noop, time: () => 0 };
const h = { E: () => E, P: () => P, sq: () => sq, chip: noop, control: noop, sound: { song: noop, one: noop }, bridge: {} };
const free = createFreePlay(h);
P = { scene: "P6", phase: "free", pose: "stand", song: 1, songT: 5, outfit: { head: "tophat", face: "shades", body: "shirt", legs: "boots" }, lostPieces: [], fallen: [], flying: [], snacks: { bag: 0, taken: [], toppled: false, chain: -1 }, people: {}, done: {} };

check("a knocked-off hat is the first piece to go", knockNext(P, sq, 1) === "head");
tickPieces(P, 1);
check("the hat lies on the floor where it fell", P.fallen.length === 1 && P.fallen[0].id === "tophat" && P.fallen[0].to === "floor", P.fallen);
check("he is not wearing it", wornNow(P).head === "");
const offered = free.spots(P).filter((s) => s.id.startsWith("piece"));
check("walking to it offers PICK UP · hat", offered.length === 1 && offered[0].verb === "PICK UP" && offered[0].cap === "hat", offered.map((s) => [s.verb, s.cap]));

// an alarm, the bed, "Back to the party": the outfit is exactly what he has
P.scene = "P7";
P.alarm = { phase: "home" };
free.resume(P);
check("after the alarm and the bed, the hat is still off", wornNow(P).head === "" && P.lostPieces.includes("head"), P.lostPieces);
check("and it still lies where it fell", P.fallen.length === 1 && P.fallen[0].x > 0, P.fallen);

// PICK UP: it flies back and is worn when it lands
check("pick up finds the piece", pickUpPiece(P, P.fallen[0], sq, 1) === "head");
check("it leaves the floor and is in the air, not yet worn", P.fallen.length === 0 && P.flying.length === 1 && wornNow(P).head === "");
tickPieces(P, 1);
check("when it lands he wears the hat again, and nothing lies on the floor", wornNow(P).head === "tophat" && P.fallen.length === 0 && P.flying.length === 0, wornNow(P));

if (fails.length) (console.error("Failed:", fails.join(", ")), process.exit(1));
console.log("party-hat-stays checks passed");
