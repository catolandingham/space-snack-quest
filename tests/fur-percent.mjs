/**
 * The disguise is a share of his fur (Brian 2026-12-04, "1A"; 2026-12-08, "Yes, propose the number").
 *   - Nothing on is 0 and fur shows; a whole costume is 100 and fur does not (as before).
 *   - At ENOUGH he is disguised; one percent under, fur shows.
 *   - Losing one piece from the default costume (the hat, the first big moment) shows fur, as before.
 *   - The dress-up's GO · party waits for ENOUGH, not a full bar.
 * No browser.
 *   node tests/fur-percent.mjs
 */
import { join } from "node:path";
import { root } from "./game-page.mjs";

const fur = await import(join(root, "src", "modules", "party-fur.js"));
const art = await import(join(root, "src", "modules", "party-art.js"));
const outfit = await import(join(root, "src", "modules", "party-outfit.js"));
const dress = await import(join(root, "src", "modules", "dress-up.js"));
const { PARTY_DEFAULT_OUTFIT } = await import(join(root, "src", "modules", "party-outfit-save.js"));

let failed = 0;
const check = (name, ok, info) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) (failed++, info !== undefined && console.log("  " + JSON.stringify(info)));
};
const party = (o, lostPieces = [], lostIds = []) => ({ outfit: o, lostPieces, lostIds });
const build = (pairs) => {
  const o = dress.newOutfit();
  for (const [id, spot] of pairs) dress.wear(o, id, spot);
  return o;
};

check("the spots' fur shares add up to 100", Object.values(fur.FUR_AT_SPOT).reduce((a, b) => a + b, 0) === 100, fur.FUR_AT_SPOT);
check("the spots are his four body spots", Object.keys(fur.FUR_AT_SPOT).join(",") === Object.keys(art.BODY_SPOTS).join(","));
check("every closet piece has a cover share between 0 and 1", art.PIECES.every((p) => fur.PIECE_COVER[p.id] > 0 && fur.PIECE_COVER[p.id] <= 1), art.PIECES.map((p) => p.id).filter((id) => !(id in fur.PIECE_COVER)));
check("ENOUGH is a whole percent between 1 and 100", Number.isInteger(fur.ENOUGH) && fur.ENOUGH > 0 && fur.ENOUGH <= 100, fur.ENOUGH);
check("the tables and ENOUGH are marked PLACEHOLDER for Brian", (await import("node:fs")).readFileSync(join(root, "src", "modules", "party-fur.js"), "utf8").split("PLACEHOLDER").length - 1 >= 3);

// none
const none = dress.newOutfit();
check("nothing on: 0% and fur shows", fur.furPercent(none) === 0 && outfit.furShows(party(none)) === true);
check("nothing on: the meter is empty and there is no GO", dress.meter(none) === 0 && !dress.enough(none));

// a whole costume
const whole = build([
  ["beanie", "head"],
  ["stache", "face"],
  ["shades", "face"],
  ["shirt", "body"],
  ["pants", "legs"],
]);
check("a whole costume: 100% and no fur shows", fur.furPercent(whole) === 100 && outfit.furShows(party(whole)) === false, fur.furCovered(whole));
check("a whole costume: the meter is full and GO shows", dress.meter(whole) === 1 && dress.enough(whole));
const dressed = build([
  ["tophat", "head"],
  ["snorkel", "face"],
  ["patch", "face"],
  ["dress", "body"],
]);
check("the dress on his body covers body and legs: 100%", fur.furPercent(dressed) === 100 && !outfit.furShows(party(dressed)));
check("the dress on his head covers only his head", fur.furPercent(build([["dress", "head"]])) === fur.FUR_AT_SPOT.head);
check("an old save's piece the table does not know covers its whole spot", fur.furPercent({ head: "boots", face: "shades", body: "tutu", legs: "scarf" }) === 15 + 15 + 35 + 25);

// the threshold's edges
const at = { head: ["tophat"], face: ["shades"], body: ["shirt"], legs: [] };
check(`at ENOUGH (${fur.ENOUGH}%): disguised, fur does not show`, fur.furPercent(at) === fur.ENOUGH && !outfit.furShows(party(at)) && dress.enough(at), fur.furCovered(at));
const under = { head: ["patch"], face: [], body: ["shirt"], legs: ["pants"] };
check(`just under ENOUGH (68%): fur shows, no GO`, fur.furPercent(under) === fur.ENOUGH - 2 && outfit.furShows(party(under)) && !dress.enough(under), fur.furCovered(under));
const over = { head: ["beanie"], face: ["bow"], body: ["cape"], legs: ["slippers"] };
check(`just over ENOUGH (71%): disguised`, fur.furPercent(over) === 71 && !outfit.furShows(party(over)), fur.furCovered(over));
check("stacked pieces add up, never past the whole spot", fur.furPercent({ head: ["beanie", "tophat", "frog"] }) === fur.FUR_AT_SPOT.head);

// the default costume, and one piece lost
const def = PARTY_DEFAULT_OUTFIT;
check("the default costume is disguised enough", fur.furPercent(def) >= fur.ENOUGH && !outfit.furShows(party(def)), fur.furPercent(def));
check("the default costume losing its hat (the first big moment) shows fur", outfit.furShows(party(def, ["head"])) === true, fur.furPercent({ ...def, head: "" }));
check("the default costume losing its shirt shows fur", outfit.furShows(party(def, ["body"])) === true);
const pk = { outfit: { head: ["tophat"], face: ["shades"], body: ["shirt"], legs: ["boots"] }, lostPieces: [], lostIds: [], flying: [], fallen: [] };
check("before the knock, fur does not show", outfit.furShows(pk) === false);
outfit.knockNext(pk, { x: 100, y: 200, f: 1 }, 3);
check("one piece knocked off (the hat) shows fur", pk.lostPieces.join(",") === "head" && outfit.furShows(pk) === true, pk.lostPieces);
const stacked = { outfit: { head: ["beanie", "tophat"], face: ["shades"], body: ["shirt"], legs: ["boots"] }, lostPieces: [], lostIds: [], flying: [], fallen: [] };
outfit.knockNext(stacked, { x: 100, y: 200, f: 1 }, 3);
check("a knocked top layer leaves the one under it, so the head is still covered", outfit.furShows(stacked) === false && stacked.lostIds.join(",") === "tophat");

if (failed) {
  console.error(failed + " fur-percent checks failed");
  process.exit(1);
}
console.log("fur-percent: all passed");
