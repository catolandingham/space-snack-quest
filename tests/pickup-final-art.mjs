/**
 * Pickup day's final art, round 8 (placeholders 20 to 32; final art, Brian's yes 2026-11-27; src/modules/pickup-art.js and
 * pickup-people-art.js). Checks that each drawing is wired where it shows, at phone size, with no page errors: the
 * poster's pale square and the snack bag (53), the crate in the row and the upgraded
 * robot (54), the spill (55), his eyes in the mailbox (55), Mops's snipped beard everywhere (56 on: the engine leaves
 * its own beard out, mops-beard.js), the beard slipping in the hall (57), the tape (60), the hold's pocket and the crew
 * member's look and size (61). The mirror's Mops, the switch card's and the HUD face's are snipped too.
 *   node tests/pickup-final-art.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const src = (f) => readFileSync(M(f), "utf8");
const { PK_HOLD } = await import(M("pickup-place.js"));
const g = await startGame({ port: 9662, name: "pickup-final-art" });

g.check("the crew member is the ship's crew (drawCrew), not the party's guard look", /drawCrew\(ctx, l\.crewAt\.x/.test(src("pickup.js")) && !/LOOKS\.guard/.test(src("pickup.js")));
g.check("the crew member is a grown-up drawn 2.2 times the bay's size, as Mops and Squatch are in the hold", PK_HOLD.crewK === 2.2 && /sqScale\("hangar"\) \* 2\.2/.test(src("pickup.js")), PK_HOLD.crewK);
g.check("the tape shows the locked pickup-day bay picture itself (no hand-drawn ramp)", /delivery-room-empty-pickup-v4\.png/.test(src("pickup-art.js")));
g.check("the spill's bucket and the bucket on the crate are the approved mop bucket (mop-bucket.js)", /drawMopBucketFront/.test(src("pickup-art.js")));

const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true };
// One state per drawing: jump to the step, apply what that moment holds, draw a frame, read what pickup drew.
async function at(step, setup) {
  const { page, errors } = await g.open("?beat=pickup:" + step, PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate((setup) => {
    const ss = window.__ss,
      e = window.SSQ.engine(),
      B = window.SSQ.beat("ch1-pickup"),
      L = () => e.get("ch1Pickup");
    for (let i = 0; i < 12; i++) ss.tick(0.05);
    const run = () => setup && new Function("e", "L", "ss", setup)(e, L, ss);
    run();
    for (let i = 0; i < 4; i++) ss.tick(0.05);
    run();
    ss.drawFrame();
    const mb = window.SSQ.beat("ch1-morning");
    return { drew: B.debug().drew, room: e.room(), step: L().step, look: mb && mb.mopsLook ? mb.mopsLook() : "none", ssLook: window.SSQ.mopsBeardLook ? window.SSQ.mopsBeardLook() : "none", face: window.SSQ.mopsFaceSnipped ? window.SSQ.mopsFaceSnipped() : "none", over: window.SSQ.mopsBeardOver ? !!window.SSQ.mopsBeardOver(document.createElement("canvas").getContext("2d"), 100, 200, 2.6, 1) : "none" };
  }, setup);
  await page.close();
  return { ...r, errors };
}
const pack = await at("pack", "");
g.check("53: the poster eaten (its pale square) and the snack bag by the crate bed", pack.room === "closet" && pack.drew.poster === false, pack.drew);
const getin = await at("getin", "e.set('sqPose','hidden')");
g.check("53 (round 9, fix 73): no hair laid over the crate bed (the hair trick is cut; its drawing is gone)", getin.room === "closet" && getin.drew.pile === undefined && !src("pickup-people-art.js").includes("drawHairPile") && !src("pickup.js").includes("drawHairPile"), getin.drew);
const held = await at("sneak", "e.set('sqPose','hidden'); L().step = 'held'");
g.check("55: his eyes in the mailbox's slot", held.drew.eyes === "mailbox", held.drew);
const climb = await at("climb", "");
g.check("55: the spill by the floor vent", climb.drew.spill === true, climb.drew);
const last = await at("ventout", ""); // (round 9, fix 76: after the snip, the vent room)
g.check("56 on: once snipped, the engine leaves its own beard out (mopsLook noBeard) and the short beard is drawn", last.look && last.look.noBeard === true && last.drew.snipMark === true, { look: last.look, snip: last.drew.snipMark });
g.check("56 on: the HUD's Mops face shows the snipped beard too (Brian's yes to sheet 2, 2026-11-27; mops-face.js), and not before the snip", last.face === true && pack.face === false, { last: last.face, pack: pack.face });
g.check(
  "56 on: the switch card's Mops reads the same beard look and draws the snipped beard over him (60-frame-draw.js, mops-face.js)",
  /mopsBeardLook\(\)\) \}\), window\.SSQ && window\.SSQ\.mopsBeardOver/.test(readFileSync(join(root, "src", "game", "60-frame-draw.js"), "utf8")) && last.over === true && pack.over === false,
  { last: last.over, pack: pack.over },
);
g.check("56 on, in the vent room, and the older program's hall, hallway and office draws read window.SSQ.mopsBeardLook: no long beard under the short one", last.room === "duct" && last.ssLook && last.ssLook.noBeard === true && last.drew.snipMark === true && ["12-ch1-redesign.js", "14-ch1-day2.js", "50-story-frame.js"].every((f) => readFileSync(join(root, "src", "game", f), "utf8").includes("window.SSQ.mopsBeardLook()")), { look: last.ssLook, snip: last.drew.snipMark });
const tape = await at("tape", "for(let i=0;i<300&&!(L().step==='tape'&&L().cu==='tape'&&ss.op.ctrl&&!ss.op.cur);i++){ss.drawFrame();if(ss.op.cur){ss.op.bt=1;ss.opTap();}ss.tick(0.1);} L().tape.k = 0.8;");
g.check("60: the tape screen drawn", !!tape.drew.tape, tape.step);
const crew = await at("crewbleat", "");
g.check("61: the crew member drawn in the hold", !!crew.drew.crew && crew.drew.place === "hold", crew.drew);
g.check("56 on (round 9, fix 78a): at home Mops's snipped beard is drawn at the scale the room draws him (3, as evening.js), so it sits at his chin, not above it", /const moScale = \(room\) => \(room === "closet" \? sqScale\(room\) : sqScale\(room\) \* 1\.15\)/.test(src("pickup.js")) && /r === "closet" \? sqScale\("closet"\)/.test(src("evening.js")));
// Round 9 fixes 78 and 79 (after the combine): from the snip on, every Mops is the short tuft (pickup-people-art.js
// SNIP_CUT, a hand's width under his chin), never the long beard: the vent room at each step after the snip, after ↺
// there, in the shiny panel's "Two goats.", on the tape's ramp, the HUD face and the switch card.
const SNIP = "{ const r = window.SSQ.mopsBeardLook && window.SSQ.mopsBeardLook(); window.__snip = r; }";
const tuftRuns = [];
for (const step of ["horns", "jacket", "practice", "ventout"]) {
  const r = await at(step, step === "practice" ? "L().mirrorOn = true; " + SNIP : SNIP);
  const re = await at(step, "ss.op.ctrl = true; ss.sectionReset(); for (let i = 0; i < 6; i++) ss.tick(0.05);");
  tuftRuns.push({ step, r, re });
}
const cutM = src("pickup-people-art.js").match(/export const SNIP_CUT = (-?[\d.]+);/);
g.check(
  "78 and 79: after the snip Mops keeps a short tuft at his chin (SNIP_CUT within 10 of his chin at -23), not two thirds of the long beard",
  !!cutM && Number(cutM[1]) <= -13 && Number(cutM[1]) >= -18,
  cutM && cutM[1],
);
g.check(
  "78 and 79: at horns, jacket, practice and ventout (and after ↺ at each), the vent room leaves the long beard out and draws the tuft; the HUD face and switch card too",
  tuftRuns.every(({ r, re }) => r.room === "duct" && r.ssLook && r.ssLook.noBeard === true && r.drew.snipMark === true && r.face === true && r.over === true && re.ssLook && re.ssLook.noBeard === true && re.drew.snipMark === true),
  tuftRuns.map(({ step, r, re }) => ({ step, room: r.room, look: r.ssLook, snip: r.drew.snipMark, face: r.face, over: r.over, reSnip: re.drew.snipMark, reStep: re.step })),
);
const practice = tuftRuns.find((x) => x.step === "practice").r;
g.check("78 and 79: in the shiny panel (\"Two goats.\") Mops shows the tuft, not the long beard", practice.drew.panel && practice.drew.panel.show === true && practice.drew.panel.mopsTuft === true, practice.drew.panel);
g.check(
  "78 and 79: the tape's ramp (after the snip) draws Mops without the long beard and with the tuft; the Mop-Off clip (before it) keeps the long beard",
  /noBeard: true \}\), drawSnippedBeard\(ctx, p\.x, p\.y, moK, -1\)/.test(src("pickup-art.js")),
);
// Round 9 combine fix 2: at every moment of the dress-up the goal chip names the piece the big button puts on next
// (before: "Squatch: put on the spare jacket" over PUT ON · beard). Opened at the step and after ↺, then pressed through.
const dressRuns = [];
for (const viaReset of [false, true]) {
  const { page, errors } = await g.open("?beat=pickup:dress", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate((viaReset) => {
    const ss = window.__ss,
      e = window.SSQ.engine(),
      L = () => e.get("ch1Pickup");
    for (let i = 0; i < 12; i++) ss.tick(0.05);
    if (viaReset) (L().dress.on = { beard: "chin" }, ss.sectionReset(), (() => { for (let i = 0; i < 12; i++) ss.tick(0.05); })());
    const seen = [];
    for (let i = 0; i < 4 && L().step === "dress"; i++) {
      ss.drawFrame();
      const a = ss.offerNow();
      if (!a || !a.f) break;
      seen.push({ chip: e.get("ch1Chip"), button: a.verb + " · " + a.cap });
      a.f();
      for (let j = 0; j < 3; j++) ss.tick(0.05);
    }
    return { seen, stepAfter: L().step };
  }, viaReset);
  await page.close();
  dressRuns.push({ ...r, errors });
}
const thingOf = (w) => (w.match(/(beard|horns|jacket)/) || [])[1];
g.check(
  "combine fix 2: at every dress-up step (and after ↺ there) the chip names the same thing as the big button: beard, then horns, then jacket",
  dressRuns.every((r) => r.seen.length === 3 && r.seen.every((x) => /^Squatch: put on /.test(x.chip) && /^PUT ON · /.test(x.button) && thingOf(x.chip) === thingOf(x.button)) && r.seen.map((x) => thingOf(x.button)).join() === "beard,horns,jacket"),
  dressRuns.map((r) => r.seen),
);
// Brian 2026-11-29 (his phone, the vent room): the TOYS box's yellow goal outline was drawn over Squatch, who stands in front
// of it. Only the real pixels of someone whose feet are below the thing's floor line cover its line (CLAUDE.md).
{
  const { page, errors } = await g.open("?beat=pickup:horns", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss, e = window.SSQ.engine(), B = window.SSQ.beat("ch1-pickup");
    for (let i = 0; i < 12; i++) ss.tick(0.05);
    const s = e.pos("sq");
    ss.drawFrame();
    const c = document.querySelector("canvas"), k = c.width / 960, ctx = c.getContext("2d");
    const yellow = (x0, y0, x1, y1) => {
      const d = ctx.getImageData(Math.round(x0 * k), Math.round(y0 * k), Math.round((x1 - x0) * k), Math.round((y1 - y0) * k)).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) d[i] > 225 && d[i + 1] > 180 && d[i + 2] < 120 && n++;
      return n;
    };
    return { feet: { x: s.x, y: s.y }, mark: !!B.debug().drew.mark, onHim: yellow(s.x - 12, s.y - 56, s.x + 12, s.y - 24), edge: yellow(190, 372, 202, 470), box: B.debug().drew.mark };
  });
  g.check("the vent room's goal outline is covered by Squatch standing in front of the TOYS box (no yellow on his body), but is drawn round the box", r.mark && r.onHim === 0 && r.edge > 0, r);
  errors.length && g.check("no page errors (vent outline)", false, errors);
}
const all = [pack, getin, held, climb, last, tape, crew, ...dressRuns, ...tuftRuns.flatMap((x) => [x.r, x.re])].flatMap((r) => r.errors);
g.check("no page errors", all.length === 0, all.slice(0, 3));
await g.finish("pickup-final-art");
