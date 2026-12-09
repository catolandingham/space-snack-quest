/**
 * D1 (zoomed-out audit 2026-12-08): after an alarm, "Party on" at the closet hands back only what he did not lose.
 * Brian, 2026-12-04: "only what he didn't lose". Brian, 2026-11-28 (the hat that "magically reappeared" after hiding
 * under the bed): a piece that fell stays off until he picks it up.
 * Node-only: the real "Party on" path (party-after-alarm.js back, then the party's resume) runs on a hand-built
 * outfit with the hat lost; the hat is still off, still lies where it fell, and the pieces he kept are still on.
 *   node tests/party-after-alarm-lost.mjs
 */
import { createAfterAlarm } from "../src/modules/party-after-alarm.js";
import { createFreePlay } from "../src/modules/party-free.js";
import { knockNext, tickPieces, wornNow } from "../src/modules/party-outfit.js";
import { HOME_ROOM } from "../src/modules/party-hall.js";

const fails = [];
const check = (label, ok, d) => (console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok || d === undefined ? "" : " " + JSON.stringify(d)}`), ok || fails.push(label));

const noop = () => {};
const sq = { x: 400, y: 500, f: 1 };
let P;
const log = { wardrobe: [], sq: [] };
// A tiny engine: queue runs each step in order (an `until` repeats until it says it is done).
const E = {
  forgetSaved: noop, hallSizes: () => ({ squatch: 1, adult: 1 }), sfx: noop, walkOff: noop, trail: noop, still: noop, face: noop, place: noop, enterRoom: noop,
  get: () => 0,
  set: (k, v) => k === "wardrobe" && log.wardrobe.push(v),
  time: () => 0,
  run: (fn) => ({ run: fn }),
  until: (fn) => ({ until: fn }),
  step: () => true,
  queue(steps) {
    for (const s of steps) {
      if (s.run) s.run();
      else for (let i = 0; i < 1000 && !s.until(0.1); i++) P && (P.pt = (P.pt || 0) + 0.1);
    }
  },
};
const h = { E: () => E, P: () => P, sq: () => sq, chip: noop, control: noop, say: noop, sound: { song: noop, one: noop }, bridge: {}, homeRoom: HOME_ROOM, pace: { walk: 240 }, guests: {}, finish: noop };
const free = createFreePlay(h);
h.resume = (p) => free.resume(p);
const after = createAfterAlarm(h);

P = { scene: "P7", phase: "free", pose: "bed", song: 1, songT: 5, outfit: { head: "tophat", face: "shades", body: "shirt", legs: "boots" }, lostPieces: [], fallen: [], flying: [], snacks: { bag: 0, taken: [], toppled: false, chain: -1 }, people: {}, done: {}, alarm: { phase: "home" } };
check("the hat is knocked off in the hall", knockNext(P, sq, 1) === "head");
tickPieces(P, 1);
check("before the alarm he has lost the hat and kept the shades, shirt and boots", wornNow(P).head === "" && wornNow(P).face === "shades" && wornNow(P).body === "shirt" && wornNow(P).legs === "boots", wornNow(P));
const fallenBefore = JSON.stringify(P.fallen);

after.back(P); // the card's "Party on"
check("the party carries on (resume ran)", P.scene === "P6" && P.phase === "free", { scene: P.scene, phase: P.phase });
check("the closet door never opens: nothing is handed back from it", !log.wardrobe.includes("open"), log.wardrobe);
check("the lost hat is still off him", wornNow(P).head === "" && P.lostPieces.includes("head"), { worn: wornNow(P), lost: P.lostPieces });
check("it still lies in the hall where it fell", JSON.stringify(P.fallen) === fallenBefore && P.fallen.length === 1, P.fallen);
check("what he did not lose is still on him", wornNow(P).face === "shades" && wornNow(P).body === "shirt" && wornNow(P).legs === "boots", wornNow(P));

if (fails.length) (console.error("Failed:", fails.join(", ")), process.exit(1));
console.log("party-after-alarm-lost checks passed");
