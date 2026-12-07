/**
 * The dress-up with seven spots and the meter as the share of his fur covered (Brian 2026-12-06, docs/BRIAN-ASKS-OPEN.md
 * N10 and N11: "make sure it can be dragged onto right parts of him"; "What if it's percent of fur?" then yes):
 *   - each piece, dragged onto its home spot, lands there (head, eyes, mouth, neck, body, legs, feet);
 *   - the bow tie sits at the neck right under his face, small; the mustache sits over his lips inside the peach face;
 *   - any piece may go on any spot (a hat on the legs);
 *   - the meter is the sum of the weights of the covered spots, and GO · party shows at the threshold with no shirt;
 *   - a save from before (head, face, body, legs) loads as seven spots.
 *   node tests/dress-up-fur.mjs
 */
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const g = await startGame({ port: 9346, name: "dress-up-fur" });
const M = (f) => import(join(root, "src", "modules", f));
const spots = await M("outfit-spots.js");
const dress = await M("dress-up.js");
const outfitMod = await M("party-outfit.js");
const { SQUATCH_LOOK: Q } = await M("squatch-art.js");
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

// ---------- the numbers ----------
const W = spots.FUR_WEIGHT;
g.check("seven spots, and the weights add up to 1", spots.SPOT_LIST.length === 7 && near(Object.values(W).reduce((a, b) => a + b, 0), 1) && spots.SPOT_LIST.every((s) => W[s] > 0), W);
g.check("the threshold is 0.6 (the pin) and no piece is required", dress.DISGUISE_READY === 0.6 && !("MUST_WEAR" in dress) && !("shirtOn" in dress));
const empty = dress.newOutfit();
g.check("a fresh outfit has nothing on and covers none of his fur", spots.SPOT_LIST.every((s) => empty[s] === "") && dress.meter(empty) === 0 && !dress.ready(empty), empty);
const sumOf = (o) => spots.SPOT_LIST.reduce((k, s) => k + (o[s] ? W[s] : 0), 0);
let allSums = true;
for (let m = 0; m < 128; m++) {
  const o = dress.newOutfit();
  spots.SPOT_LIST.forEach((s, i) => m & (1 << i) && (o[s] = "pants"));
  allSums = allSums && near(dress.meter(o), Math.min(1, sumOf(o))) && dress.ready(o) === (sumOf(o) >= 0.6 - 1e-9);
}
g.check("the meter is the sum of the weights of the covered spots, for all 128 ways of covering them; ready at 0.6 and over", allSums);
g.check("a piece on a foreign spot still covers that spot (pants on the head: the head's 0.1)", near(dress.meter({ ...empty, head: "pants" }), 0.1));
g.check("no shirt: a dress and shorts reach the line (0.4 + 0.25), and the line is inclusive (body, head, eyes, mouth = 0.6)", dress.ready({ ...empty, body: "dress", legs: "shorts" }) && dress.ready({ ...empty, body: "dress", head: "tophat", eyes: "shades", mouth: "stache" }));
g.check("just under the line is not ready (body, eyes, mouth, neck = 0.57)", !dress.ready({ ...empty, body: "shirt", eyes: "shades", mouth: "stache", neck: "bow" }));

// ---------- where pieces sit, against his face ----------
const P = -Q.leg - Q.bodyH - Q.head * 0.75, // the middle of his head
  faceBottom = P + Q.head * 0.85,
  lips = P + Q.head * 0.38,
  maskHalf = (Q.head * 1.25) / 2;
const bow = spots.placeOf("neck", "bow"),
  stache = spots.placeOf("mouth", "stache"),
  shades = spots.placeOf("eyes", "shades"),
  scarf = spots.placeOf("neck", "scarf");
const { PIECES } = await M("party-art.js");
const hOf = (id) => PIECES.find((q) => q.id === id).h;
g.check("the bow tie is small and sits at the neck, right under his face", bow.w <= 11 && bow.w < scarf.w && Math.abs(bow.y - faceBottom) <= 3, { bow, faceBottom });
g.check("the mustache sits over his lips and inside his peach face", Math.abs(stache.y - lips) <= 1.5 && stache.w / 2 < maskHalf && stache.y + (stache.w * hOf("stache")) / 2 < faceBottom, { stache, lips, maskHalf });
g.check("the shades sit on his eyes", Math.abs(shades.y + shades.w * hOf("shades") * 0.075 - (P + Q.head * 0.12)) <= 1.5, { shades, eyes: P + Q.head * 0.12 });
g.check("on a foreign spot a piece is sized to fit the spot, not its own size (the bow tie on the body is the body's width)", spots.placeOf("body", "bow").w === spots.BODY_SPOTS.body.w && spots.placeOf("neck", "bow").w !== spots.BODY_SPOTS.neck.w);
g.check("every piece has a home spot, and the seven spots are all somebody's home", PIECES.every((p) => spots.SPOT_LIST.includes(spots.HOME_SPOT[p.id])) && spots.SPOT_LIST.every((s) => Object.values(spots.HOME_SPOT).includes(s)));

// ---------- saves from before ----------
const old = { head: "tophat", face: "shades", body: "shirt", legs: "boots" };
const worn = outfitMod.wornNow({ outfit: { ...old }, lostPieces: [] });
g.check("an old four-spot save: shades on the face go to the eyes, boots on the legs go to the feet", worn.head === "tophat" && worn.eyes === "shades" && worn.body === "shirt" && worn.feet === "boots" && !worn.legs && !worn.mouth && !worn.neck && !("face" in worn), worn);
const w2 = outfitMod.wornNow({ outfit: { head: "", face: "stache", body: "", legs: "tutu" } });
g.check("an old mustache goes to the mouth and an old tutu stays on the legs", w2.mouth === "stache" && w2.legs === "tutu" && !w2.eyes, w2);
const w3 = outfitMod.wornNow({ outfit: { head: "boots", face: "bow", body: "", legs: "" } });
g.check("an old bow tie goes to the neck, and boots on the head stay on the head", w3.neck === "bow" && w3.head === "boots", w3);
const lostRec = { outfit: { ...old }, lostPieces: ["head", "face", "legs"] };
const w4 = outfitMod.wornNow(lostRec);
g.check("the spots the alarm took in an old save follow their pieces (face to eyes, legs to feet); only the shirt is still worn", JSON.stringify(lostRec.lostPieces) === JSON.stringify(["head", "eyes", "feet"]) && w4.body === "shirt" && !w4.head && !w4.eyes && !w4.feet, { lost: lostRec.lostPieces, w4 });
g.check("a seven-spot save is left alone", JSON.stringify(outfitMod.wornNow({ outfit: { ...spots.emptyOutfit(), neck: "bow" } })) === JSON.stringify({ ...spots.emptyOutfit(), neck: "bow" }));
const ful = { outfit: { head: "tophat", eyes: "shades", body: "shirt", feet: "boots" }, lostPieces: [] };
g.check("a disguise past the line shows no fur; one piece lost shows it; a thin outfit shows it", !outfitMod.furShows(ful) && outfitMod.furShows({ ...ful, lostPieces: ["eyes"] }) && outfitMod.furShows({ outfit: { body: "shirt" }, lostPieces: [] }));
g.check("the alarm takes the hat first, then the body", outfitMod.nextSpot(ful) === "head" && outfitMod.nextSpot({ ...ful, lostPieces: ["head"] }) === "body");
g.check("boots count as on his feet only on the feet spot", outfitMod.bootsOnFeet({ feet: "boots" }) && !outfitMod.bootsOnFeet({ legs: "boots" }));

// ---------- dragging in the real dress-up ----------
const { page, errors } = await g.open("?beat=party:P5", PHONE);
await sleep(1400);
await page.evaluate(() => {
  const ss = window.__ss;
  ss.op.sq.x = 140;
  ss.op.sq.y = 410;
  for (let i = 0; i < 5; i++) ss.tick(0.05);
  ss.actionDown();
  ss.actionUp();
});
await sleep(500);
const targets = () => page.evaluate(() => window.SSQ.beat("ch1-party").dressTargets());
const drag = async (a, b) => {
  await page.touchscreen.touchStart(a.x, a.y);
  for (let k = 1; k <= 6; k++) (await page.touchscreen.touchMove(a.x + ((b.x - a.x) * k) / 6, a.y + ((b.y - a.y) * k) / 6), await sleep(15));
  await page.touchscreen.touchEnd();
  await sleep(150);
};
let d = await targets();
g.check("the dress-up is open with all eleven pieces on the shelves and seven spots, nothing on", !!d && d.pieces.length === 11 && Object.keys(d.spots).length === 7 && d.meter === 0 && !d.go, d && { n: d.pieces.length, spots: Object.keys(d.spots) });
const onScreen = d && d.pieces.every((p) => p.x > 0 && p.x < 390 * 0.45 && p.y > 0 && p.y < 844 && p.w > 30);
g.check("every piece fits on the shelves on a phone and is big enough to grab", onScreen, d && d.pieces.map((p) => [p.id, Math.round(p.x), Math.round(p.y), Math.round(p.w)]));
for (const id of Object.keys(spots.HOME_SPOT)) {
  const home = spots.HOME_SPOT[id];
  d = await targets();
  const piece = d.pieces.find((p) => p.id === id);
  if (!piece) {
    g.check(`${id}: is in the closet to drag`, false, d.outfit);
    continue;
  }
  await drag(piece, d.spots[home]);
  d = await targets();
  g.check(`${id} dropped on ${home} goes on ${home}`, d.outfit[home] === id, d.outfit);
}
d = await targets();
g.check("one piece per spot: the scarf (last on the neck) sent the bow tie back to the closet", d.outfit.neck === "scarf" && d.pieces.some((p) => p.id === "bow") && !Object.values(d.outfit).includes("bow"), d.outfit);
g.check("all of him covered: the meter is full and GO · party shows", near(d.meter, 1) && !!d.go, d.meter);
// a hat on the legs: allowed (pants on the head, Brian 2026-11-23)
await drag(d.pieces.find((p) => p.id === "bow") || { x: d.spots.neck.x, y: d.spots.neck.y }, d.spots.legs);
d = await targets();
g.check("a bow tie dropped on his legs goes on his legs (absurd is allowed), and the tutu goes back", d.outfit.legs === "bow" && d.pieces.some((p) => p.id === "tutu"), d.outfit);
const hat = d.pieces.find((p) => p.id === "tophat") || { x: d.spots.head.x, y: d.spots.head.y };
await drag(hat, d.spots.legs);
d = await targets();
g.check("a hat dropped on the legs goes on the legs", d.outfit.legs === "tophat", d.outfit);
g.check("the shirt is not needed: GO · party still shows with the dress, the hat on his legs and the rest", d.outfit.body !== "shirt" && !!d.go, d);
// empty him, then cover just enough without the shirt
for (const s of spots.SPOT_LIST) {
  d = await targets();
  if (d.outfit[s]) {
    await drag(d.spots[s], { x: 40, y: 400 });
  }
}
d = await targets();
g.check("pieces dragged off him back onto the closet leave him bare", Object.values(d.outfit).every((v) => !v) && d.meter === 0 && !d.go, d.outfit);
await drag(d.pieces.find((p) => p.id === "dress"), d.spots.body);
d = await targets();
g.check("a dress alone (0.4) is not enough: no GO · party", d.outfit.body === "dress" && near(d.meter, 0.4) && !d.go, d);
await drag(d.pieces.find((p) => p.id === "pants"), d.spots.legs);
d = await targets();
g.check("the dress with pants (0.65), no shirt: GO · party shows at the threshold", d.outfit.body === "dress" && d.outfit.legs === "pants" && near(d.meter, 0.65) && !!d.go, d);
await page.touchscreen.tap(d.go.x, d.go.y);
await sleep(600);
const after = await page.evaluate(() => ({ o: window.SSQ.beat("ch1-party").outfit(), phase: window.SSQ.beat("ch1-party").now().phase }));
g.check("GO · party: he leaves the closet in what he chose, seven spots", after.phase === "out" && after.o.body === "dress" && after.o.legs === "pants" && Object.keys(after.o).length === 7, after);
g.check("no script errors", errors.length === 0, errors.slice(0, 3));

// an old save reaches the party: it draws and reads without errors
{
  const { page: p2, errors: e2 } = await g.open("?beat=party:P6", PHONE);
  await sleep(1200);
  const r = await p2.evaluate(() => {
    const p = window.__ss.op.ch1PartyNow;
    p.outfit = { head: "tophat", face: "shades", body: "shirt", legs: "boots" };
    p.lostPieces = ["face"];
    for (let i = 0; i < 30; i++) window.__ss.tick(1 / 60);
    window.__ss.drawFrame();
    return { outfit: window.SSQ.beat("ch1-party").outfit(), lost: p.lostPieces };
  });
  g.check("an old save in the party: still reads, the lost face piece is now the eyes", !r.outfit.face && r.outfit.eyes === "shades" && r.outfit.feet === "boots" && r.lost.includes("eyes"), r);
  g.check("no script errors with an old save", e2.length === 0, e2.slice(0, 3));
}
await g.finish("dress-up-fur");
