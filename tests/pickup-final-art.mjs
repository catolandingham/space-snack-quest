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
const cutM = src("pickup-people-art.js").match(/export const SNIP_CUT = (-?[\d.]+);/),
  longM = src("pickup-people-art.js").match(/export const LONG_BEARD = Object\.freeze\(\{ top: (-?[\d.]+), tip: (-?[\d.]+) \}\)/);
// Brian 2026-11-29, "Re mops, A": the tuft is clearly short, about a third of the long beard's length, keeping its ragged zigzag tip
const ratio = cutM && longM ? (Number(cutM[1]) - Number(longM[1])) / (Number(longM[2]) - Number(longM[1])) : 0;
g.check(
  "78 and 79: after the snip Mops keeps a short tuft at his chin: its length (chin to the end of its ragged tip) is about a third of the long beard's (0.28 to 0.40), not two thirds",
  ratio >= 0.28 && ratio <= 0.4,
  { cut: cutM && cutM[1], long: longM && longM.slice(1), ratio },
);
g.check("78 and 79: the tuft keeps the engine beard's ragged zigzag tip (it is drawn with drawMopsBeardShape, the same shape and colours), not a blunt cut", /drawMopsBeardShape\(ctx, 19, LONG_BEARD\.top, 1, TUFT_SQUEEZE/.test(src("pickup-people-art.js")) && !/a straight, blunt cut/.test(src("pickup-people-art.js").split("export function drawSnippedBeard")[1] || ""));
{
  // Brian 2026-11-29, "Re mops, A": in the vent room Mops looked as if he stood ON the desk: his feet are on the floor behind it
  const { PK_VENT } = await import(M("pickup-place.js"));
  const { VENT_BASELINES } = await import(M("room-model.js"));
  const D = VENT_BASELINES.desk;
  g.check("the vent room's Mops stands with his feet on the floor behind the desk: below the desk top's line, past the floor line (470), above the desk's floor line (its back), at the desk and at the mirror", [PK_VENT.mopsTo, PK_VENT.panelMops].every((p) => p.y > D.y + 30 && p.y >= 470 && p.y < D.back && p.x > D.x && p.x < D.x + D.w) && /pictureCutout\(p, /.test(src("pickup.js")), { mopsTo: PK_VENT.mopsTo, panelMops: PK_VENT.panelMops, desk: D });
}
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
// Brian 2026-12-08: "the way he puts on clothes should be the same as how it's done for party - it's not normal drag and
// drop now", and "no need for individual instructions on putting on boomerangs, etc. - obvious to just put on all 3".
// The dress-up is the party closet's own full-screen dress-up (dress-up.js) with pickup day's kit: no goal line, no
// PUT ON button; drag a piece and drop it on him, it snaps to the nearest spot; drag it off to take it back; dropped
// on the panel it goes back; the meter fills a third per piece on its own spot; all three on, a ta-da, then dressed.
const dressRuns = [];
{
  const { page, errors } = await g.open("?beat=pickup:dress", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      e = window.SSQ.engine(),
      B = window.SSQ.beat("ch1-pickup"),
      L = () => e.get("ch1Pickup"),
      tick = (n = 4) => { for (let i = 0; i < n; i++) ss.tick(0.05); };
    tick(12);
    const cv = () => document.querySelector('canvas[aria-label="dress-up"]');
    const ev = (type, p) => cv().dispatchEvent(new PointerEvent(type, { clientX: p.x, clientY: p.y, pointerId: 7, bubbles: true }));
    const drag = (a, b) => (ev("pointerdown", a), ev("pointermove", { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), ev("pointermove", b), ev("pointerup", b), tick(2));
    const T = () => B.dressTargets();
    const piece = (id) => T().pieces.find((q) => q.id === id);
    const stick = document.querySelector('[aria-label="Move"]'),
      btn = document.querySelector('[role="button"]'),
      c = cv(),
      rc = c && c.getBoundingClientRect();
    ss.drawFrame();
    const out = {
      open: !!c,
      fills: !!rc && rc.width === window.innerWidth && rc.height === window.innerHeight,
      hidden: { stick: stick && stick.style.visibility, btn: btn && btn.style.visibility },
      chip: e.get("ch1Chip") + (e.chipNow && (e.chipNow(), ss.op.chip || "")),
      offer: (() => { const a = ss.offerNow(); return a && a.f ? a.verb + " · " + a.cap : ""; })(),
      start: T(),
    };
    // the "Disguised enough" heading: nothing on the page is over it but the dress-up itself (the goal chip sat on it)
    const m = out.start.meterBox;
    out.heading = [m.x0 + 4, (m.x0 + m.x1) / 2, m.x1 - 4].flatMap((x) => [m.title - m.size * 0.4, m.title, m.title + m.size * 0.4].map((y) => document.elementFromPoint(x, y) === cv()));
    out.headingClear = m.title + m.size * 0.55 < m.y - 9;
    // silly: the beard on his head stays there, and counts for nothing
    drag(piece("beard"), T().spots.head);
    out.silly = { stacks: T().stacks, meter: T().meter };
    // drag it off his head onto his chin: it moves, and counts
    drag(T().spots.head, T().spots.chin);
    out.moved = { stacks: T().stacks, meter: T().meter };
    // the boomerangs on his head; the jacket dropped back on the panel stays on the panel
    drag(piece("horns"), T().spots.head);
    const j = piece("jacket");
    drag(j, { x: j.x, y: j.y + 30 });
    out.back = { stacks: T().stacks, meter: T().meter, onPanel: !!piece("jacket"), step: L().step };
    // ↺ while dressing: the dress-up starts over, empty, still open
    ss.sectionReset();
    tick(6);
    out.reset = { open: !!cv(), step: L().step, stacks: T() && T().stacks, pieces: T() && T().pieces.length };
    // all three on their own spots: a ta-da, then he is dressed and the story goes on
    for (const id of ["beard", "horns", "jacket"]) drag(piece(id), T().spots[piece(id).spot]);
    out.full = { meter: T() && T().meter, tada: T() && T().tada > 0, step: L().step };
    tick(30);
    out.after = { open: !!cv(), step: L().step, costume: e.get("costumeOn"), chip: e.get("ch1Chip"), steps: B.debug().steps.slice(-3) };
    return out;
  });
  await page.close();
  dressRuns.push({ errors });
  const empty = (st) => st && Object.values(st).every((v) => v.length === 0);
  g.check("the dress-up fills the phone, as the party closet does: the stick and the action button hidden", r.open && r.fills && r.hidden.stick === "hidden" && r.hidden.btn === "hidden", { open: r.open, fills: r.fills, hidden: r.hidden });
  g.check("no goal line and no PUT ON button in the dress-up (Brian 2026-12-08: \"obvious to just put on all 3\")", r.chip === "" && r.offer === "" && !/PUT ON|put on/.test(src("pickup.js").match(/function startDress[\s\S]*?\n  }\n/)[0]), { chip: r.chip, offer: r.offer });
  g.check("the three pieces lie on the panel to start, nothing on him, the meter empty", r.start.pieces.map((p) => p.id).join() === "beard,horns,jacket" && empty(r.start.stacks) && r.start.meter === 0, r.start);
  g.check("the \"Disguised enough\" heading reads clear: nothing covers it, and it sits above its bar", r.heading.every(Boolean) && r.headingClear, { heading: r.heading, clear: r.headingClear, box: r.start.meterBox });
  g.check("drag and drop, like the party: the beard dropped on his head snaps there and stays (silly), counting for nothing", r.silly.stacks.head.join() === "beard" && r.silly.meter === 0, r.silly);
  g.check("dragging a piece off him takes it: the beard moved from his head to his chin fills a third", r.moved.stacks.head.length === 0 && r.moved.stacks.chin.join() === "beard" && Math.abs(r.moved.meter - 1 / 3) < 1e-9, r.moved);
  g.check("a piece dropped on the panel goes back on it", r.back.onPanel && r.back.stacks.body.length === 0 && Math.abs(r.back.meter - 2 / 3) < 1e-9 && r.back.step === "dress", r.back);
  g.check("↺ in the dress-up starts it again, empty, the view still open", r.reset.open && r.reset.step === "dress" && empty(r.reset.stacks) && r.reset.pieces === 3, r.reset);
  g.check("all three on their own spots: the meter full and the ta-da, then he is dressed and the story goes on (PRACTICE · bleat next)", r.full.meter === 1 && r.full.tada && !r.after.open && r.after.costume === true && ["dressed", "practice"].includes(r.after.step) && r.after.steps.includes("dressed"), { full: r.full, after: r.after });
}
{
  // the same with a real finger: a touch drag from the panel onto him
  const { page, errors } = await g.open("?beat=pickup:dress", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => { for (let i = 0; i < 12; i++) window.__ss.tick(0.05); });
  const t0 = await page.evaluate(() => window.SSQ.beat("ch1-pickup").dressTargets());
  const p = t0.pieces.find((q) => q.id === "horns"),
    to = t0.spots.head;
  await page.touchscreen.touchStart(p.x, p.y);
  for (let k = 1; k <= 8; k++) await page.touchscreen.touchMove(p.x + ((to.x - p.x) * k) / 8, p.y + ((to.y - p.y) * k) / 8);
  await page.touchscreen.touchEnd();
  const t1 = await page.evaluate(() => window.SSQ.beat("ch1-pickup").dressTargets());
  await page.close();
  dressRuns.push({ errors });
  g.check("a finger's touch drag puts the boomerangs on his head", t1.stacks.head.join() === "horns" && Math.abs(t1.meter - 1 / 3) < 1e-9, t1.stacks);
}
// Brian 2026-12-08, on desktop Chrome with a mouse: "can't drag boomerangs in 205". At a wide screen the boomerangs were
// drawn over the beard, away from where they are grabbed, and a drop on his chest went to his chin. At each screen: every
// piece has its own clear place in the panel and is drawn inside the square it is grabbed by; a real drag (the mouse on a
// desktop, a finger on a phone) from the ends of the boomerangs, and from the other pieces' edges, picks them up; a drop on
// his head, chin and chest goes to head, chin and body.
for (const [name, vp, how] of [
  ["1280x900", { width: 1280, height: 900 }, "mouse"],
  ["1440x900", { width: 1440, height: 900 }, "mouse"],
  ["390x844", { width: 390, height: 844, isMobile: true, hasTouch: true }, "touch"],
]) {
  const { page, errors } = await g.open("?beat=pickup:dress", vp);
  await page.evaluate(() => window.__ss.lockedReady);
  await page.evaluate(() => { for (let i = 0; i < 12; i++) window.__ss.tick(0.05); });
  await new Promise((r) => setTimeout(r, 300));
  const T = () => page.evaluate(() => window.SSQ.beat("ch1-pickup").dressTargets());
  // the painted pixels inside the panel, and which grab square each lies in
  const panel = await page.evaluate(() => {
    const cv = document.querySelector('canvas[aria-label="dress-up"]'),
      d = window.SSQ.beat("ch1-pickup").dressTargets(),
      k = cv.width / cv.clientWidth,
      img = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data,
      P = d.panel,
      inset = 10,
      sq = d.pieces.map((q) => ({ id: q.id, x0: q.x - q.w * 0.6, x1: q.x + q.w * 0.6, y0: q.y - q.w * 0.6, y1: q.y + q.w * 0.6 })),
      box = Object.fromEntries(d.pieces.map((q) => [q.id, { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, n: 0 }]));
    let stray = 0,
      shared = 0;
    for (let y = P.y0 + inset; y < P.y1 - inset; y++)
      for (let x = P.x0 + inset; x < P.x1 - inset; x++) {
        const i = (Math.round(y * k) * cv.width + Math.round(x * k)) * 4;
        if (Math.abs(img[i] - 239) + Math.abs(img[i + 1] - 230) + Math.abs(img[i + 2] - 214) < 24) continue;
        const inn = sq.filter((s) => x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1);
        if (!inn.length) stray++;
        if (inn.length > 1) shared++;
        if (inn.length === 1) {
          const b = box[inn[0].id];
          ((b.x0 = Math.min(b.x0, x)), (b.y0 = Math.min(b.y0, y)), (b.x1 = Math.max(b.x1, x)), (b.y1 = Math.max(b.y1, y)), b.n++);
        }
      }
    const apart = sq.every((a, i) => sq.every((b, j) => i === j || a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0));
    return { stray, shared, apart, box, pieces: d.pieces.map((q) => q.id) };
  });
  g.check(
    `${name}: the beard, the boomerangs and the jacket each have their own clear place in the panel, each drawn inside the square it is grabbed by`,
    panel.pieces.join() === "beard,horns,jacket" && panel.apart && panel.stray === 0 && panel.shared === 0 && Object.values(panel.box).every((b) => b.n > 40),
    { stray: panel.stray, shared: panel.shared, apart: panel.apart, n: Object.fromEntries(Object.entries(panel.box).map(([k, b]) => [k, b.n])) },
  );
  const drag = async (a, b) => {
    if (how === "mouse") {
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
      for (let k = 1; k <= 10; k++) await page.mouse.move(a.x + ((b.x - a.x) * k) / 10, a.y + ((b.y - a.y) * k) / 10);
      await page.mouse.up();
    } else {
      await page.touchscreen.touchStart(a.x, a.y);
      for (let k = 1; k <= 10; k++) await page.touchscreen.touchMove(a.x + ((b.x - a.x) * k) / 10, a.y + ((b.y - a.y) * k) / 10);
      await page.touchscreen.touchEnd();
    }
    await new Promise((r) => setTimeout(r, 120));
    return T();
  };
  const reset = () => page.evaluate(() => { window.__ss.sectionReset(); for (let i = 0; i < 6; i++) window.__ss.tick(0.05); });
  const d0 = await T(),
    s = d0.sq,
    at = (u, dx = 0) => ({ x: s.x + dx * s.scale, y: s.y + u * s.scale }),
    B = panel.box,
    // the ends of the boomerangs (the painted box's left and right edges, at the height of their tips), the beard's ragged
    // bottom, the jacket's corner
    from = {
      hornsL: { x: B.horns.x0 + 3, y: B.horns.y0 + (B.horns.y1 - B.horns.y0) * 0.25 },
      hornsR: { x: B.horns.x1 - 3, y: B.horns.y0 + (B.horns.y1 - B.horns.y0) * 0.25 },
      beard: { x: (B.beard.x0 + B.beard.x1) / 2, y: B.beard.y1 - 3 },
      jacket: { x: B.jacket.x1 - 6, y: B.jacket.y1 - 6 },
    };
  const out = {};
  out.hornsL = (await drag(from.hornsL, at(-44))).stacks;
  await reset();
  out.hornsR = (await drag(from.hornsR, at(-38, 3))).stacks;
  await reset();
  out.jacket = (await drag(from.jacket, at(-14))).stacks;
  await reset();
  out.jacketHigh = (await drag(from.jacket, at(-18, -4))).stacks;
  await reset();
  out.jacketLow = (await drag(from.jacket, at(-8, 4))).stacks;
  await reset();
  out.beard = (await drag(from.beard, at(-25.5))).stacks;
  // then all three on, by the same kind of drag: dressed
  await reset();
  await drag(from.beard, at(-25.5));
  await drag(from.hornsL, at(-44));
  const full = await drag(from.jacket, at(-14));
  await page.evaluate(() => { for (let i = 0; i < 30; i++) window.__ss.tick(0.05); });
  const after = await page.evaluate(() => window.SSQ.engine().get("ch1Pickup").step);
  await page.close();
  dressRuns.push({ errors });
  const only = (st, spot, id) => st && Object.entries(st).every(([k, v]) => (k === spot ? v.join() === id : v.length === 0));
  g.check(`${name}: a ${how} drag from either end of the boomerangs puts them on his head`, only(out.hornsL, "head", "horns") && only(out.hornsR, "head", "horns"), { L: out.hornsL, R: out.hornsR });
  g.check(`${name}: a ${how} drop on his chest puts the jacket on his body (middle, top and bottom of his chest)`, only(out.jacket, "body", "jacket") && only(out.jacketHigh, "body", "jacket") && only(out.jacketLow, "body", "jacket"), { mid: out.jacket, high: out.jacketHigh, low: out.jacketLow });
  g.check(`${name}: a ${how} drop on his chin, from the beard's bottom edge, puts the beard on his chin`, only(out.beard, "chin", "beard"), out.beard);
  g.check(`${name}: all three dragged on by ${how}: the meter full, then he is dressed`, full.meter === 1 && ["dressed", "practice"].includes(after), { meter: full.meter, after });
}
g.check(
  "the pickup dress-up uses the party closet's own code (dress-up.js layout, pointer, draw) with pickup day's kit, and its old tap-and-tap close-up is gone",
  /dressUp\.layout\(w, h, COSTUME_KIT\)/.test(src("pickup.js")) && /dressUp\.pointer\(/.test(src("pickup.js")) && /dressUp\.draw\(/.test(src("pickup.js")) && /export const COSTUME_KIT/.test(src("pickup-art.js")) && !/drawDressCloseup|costumeSpotAt|DRESS\.shelf/.test(src("pickup.js") + src("pickup-art.js")),
);
// Brian 2026-11-29: "I like the boomerangs." The TOYS box shows two toy boomerangs; Squatch's disguise draws them as a
// prop on his head (disguise-art.js), never the older program's `horns` option; the beard he wears is Mops's own beard
// (same white, same outline, same strand grey).
const toys = await at("horns", "");
const spyPage = await g.open("?beat=pickup:ventout", PHONE);
await spyPage.page.evaluate(() => window.__ss.lockedReady);
const spy = await spyPage.page.evaluate(() => {
  const ss = window.__ss, E = window.SSQ.engine(), o = E.drawSquatch, opts = [];
  for (let i = 0; i < 12; i++) ss.tick(0.05);
  E.drawSquatch = (...a) => (opts.push({ ...(a[4] || {}) }), o(...a));
  ss.drawFrame();
  E.drawSquatch = o;
  return { opts, drew: window.SSQ.beat("ch1-pickup").debug().drew };
});
await spyPage.page.close();
g.check(
  "boomerangs: the TOYS box shows the two toy boomerangs (not goat horns), and the module draws them",
  toys.drew.boomerangs === true && /drawToyBoomerangs/.test(src("pickup.js")) && !/drawToyHorns|#d9c9a8/.test(src("pickup-vent-art.js")),
  toys.drew.boomerangs,
);
g.check(
  "boomerangs: the disguise on Squatch draws the boomerang prop, and the engine's own horns and goat beard options are never asked for",
  /\.\.\.rest, horns: false, goatBeard: false/.test(src("disguise-art.js")) && !/drawSquatch\([^)]*horns: (c|true|!)/.test(["pickup.js", "pickup-art.js", "pickup-vent-art.js"].map(src).join("\n")) && spy.drew.disguise && spy.drew.disguise.boomerangs > 0 && spy.drew.disguise.beard > 0,
  spy.drew.disguise,
);
const dg = await import(M("disguise-art.js"));
const pp = await import(M("pickup-people-art.js"));
function recordCtx() {
  const log = [];
  const ctx = new Proxy({ fillStyle: "", strokeStyle: "", lineWidth: 1 }, {
    get: (t, k) => (k in t ? t[k] : (...a) => (k === "fill" ? log.push({ kind: "fill", color: t.fillStyle }) : k === "stroke" ? log.push({ kind: "stroke", color: t.strokeStyle, w: t.lineWidth }) : k === "arc" || void 0, undefined)),
    set: (t, k, v) => ((t[k] = v), true),
  });
  return { ctx, log };
}
{
  const a = recordCtx(), b = recordCtx();
  pp.drawMopsBeardShape(a.ctx, 0, 0, 1, 1, 0, 2);
  pp.drawMopsBeardShape(b.ctx, 0, 0, pp.WORN_BEARD.sx, pp.WORN_BEARD.sy, 0, 2);
  const eng = readFileSync(join(root, "src", "game", "60-frame-draw.js"), "utf8");
  g.check(
    "the beard Squatch wears is Mops's: the engine's white and strand grey, the same dark outline",
    a.log[0].color === "#f4f5f8" && eng.includes('wV("#f4f5f8", q)') && eng.includes('"#c9ced8", 0.8') && JSON.stringify(a.log.map((x) => x.color)) === JSON.stringify(b.log.map((x) => x.color)) && /drawMopsBeardShape/.test(src("disguise-art.js")) && /drawMopsBeardShape/.test(src("pickup-art.js")),
    { a: a.log.map((x) => x.color), b: b.log.map((x) => x.color) },
  );
  g.check("the boomerangs are never yellow", dg.BOOMERANG_COLORS.every((c) => !/^#(ff|f[a-f]|e[a-f])[0-9a-f]{2}[0-4]/i.test(c) && c !== "#ffd23a"), dg.BOOMERANG_COLORS);
}
// Every place the older program draws the disguised Squatch (the office, the hall, the hallway: 60-frame-draw.js drawSquatch
// with `horns` and `goatBeard`) hands the props to the module: the two boomerangs and Mops's beard, never the old tan horns.
{
  const { page, errors } = await g.open("?beat=pickup:dress", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  const px = await page.evaluate(() => {
    const e = window.SSQ.engine(), out = {};
    for (const f of [1, -1]) {
      const c = document.createElement("canvas");
      c.width = 400;
      c.height = 480;
      const ctx = c.getContext("2d");
      e.drawSquatch(ctx, 200, 440, 7, { f, jacket: true, horns: true, goatBeard: true });
      const d = ctx.getImageData(0, 0, 400, 480).data, n = { red: 0, blue: 0, tan: 0, beard: 0, strand: 0 };
      for (let i = 0; i < d.length; i += 4) {
        const [r, g2, b] = [d[i], d[i + 1], d[i + 2]];
        if (Math.abs(r - 0xe2) < 6 && Math.abs(g2 - 0x3b) < 6 && Math.abs(b - 0x3b) < 6) n.red++;
        if (Math.abs(r - 0x3d) < 6 && Math.abs(g2 - 0x8c) < 6 && Math.abs(b - 0xf0) < 6) n.blue++;
        if (Math.abs(r - 0xc9) < 4 && Math.abs(g2 - 0xad) < 4 && Math.abs(b - 0x84) < 4) n.tan++;
        if (Math.abs(r - 0xf4) < 3 && Math.abs(g2 - 0xf5) < 3 && Math.abs(b - 0xf8) < 3) n.beard++;
      }
      out[f] = n;
    }
    return out;
  });
  g.check("every older-program draw of the disguised Squatch (horns and goatBeard options) shows the two boomerangs and Mops's beard, not the tan horns, facing either way", [1, -1].every((f) => px[f].red > 40 && px[f].blue > 40 && px[f].tan === 0 && px[f].beard > 40), px);
  g.check("the older program's horns and goat beard code is gone from src/game (one hand-over call instead)", !/#c9ad84"\),\s*\(e\.lineWidth = 2\.8\)/.test(readFileSync(join(root, "src", "game", "60-frame-draw.js"), "utf8")) && /drawBallWear/.test(readFileSync(join(root, "src", "game", "60-frame-draw.js"), "utf8")) && /drawDisguiseProps\(ctx, \{ horns: s\.horns, goatBeard: s\.goatBeard \}\)/.test(src("ball-wear.js")) && !/#c9ad84/.test(src("ball-wear.js")));
  dressRuns.push({ errors });
}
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
