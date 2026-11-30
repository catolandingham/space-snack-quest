/**
 * The vent room beard scene (Chapter 1, pickup day). Brian said yes on 2026-11-29.
 * Fails on main: the hoof is a charcoal ellipse, the beard piece is a white triangle, the cut is
 * with his back turned before any close-up, and "Take it" is not tied to a facing cut.
 *   SSQ_PORT_OFFSET=2500 node tests/vent-beard-scene.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const src = (f) => readFileSync(join(root, "src", "modules", f), "utf8");
const game = (f) => readFileSync(join(root, "src", "game", f), "utf8");
const hits = (a, b) => !!a && !!b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const g = await startGame({ port: 9811, name: "vent-beard" });
const art = src("pickup-art.js");
const pk = src("pickup.js");
const hall = game("11-ch1-hall.js");
g.check("the costume beard is Mops's beard shape, not the white triangle", /drawMopsBeardShape/.test(art) && !/lineTo\(8, 70\)/.test(art) && !/lineTo\(-8, 70\)/.test(art));
g.check("the hoof stroke is not the charcoal ellipse", !/fillStyle = "#3a3f4b"/.test(pk) && /drawHoofStroke/.test(pk));
g.check("the first play of the desk tape is the secret-find hook, and the old tally list is unchanged", /TODO\(egg-tally #118\): markEggFound\("tape"\)/.test(pk) && !/found\.add\("tape"\)/.test(pk) && hall.includes('["stash", "photo23", "badge", "pie500", "notes", "nachos", "icecream"]') && !hall.includes('"tape"'));

const { page, errors } = await g.open("?beat=pickup:snip", { width: 390, height: 844, isMobile: true, hasTouch: true });
await page.evaluate(() => window.__ss.lockedReady);
const run = await page.evaluate(async () => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-pickup"),
    S = () => n.ch1Pickup,
    tick = (s = 0.05) => ss.tick(s);
  const overlap = (a, b) => !!a && !!b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const out = { said: [] };
  for (let i = 0; i < 12 && S().step === "stroke"; i++) {
    ss.drawFrame();
    const d = B.debug().drew || {};
    if (d.snipMoment && d.snipMoment.hoof && !out.hoof) {
      out.hoof = d.snipMoment.hoof;
      out.face0 = d.face || d.snipMoment.face;
      out.hoofOffFace = !overlap(out.hoof, out.face0);
    }
    tick(0.1);
  }
  out.feetY = Math.round(n.mo.y);
  for (let i = 0; i < 40 && S().cu !== "snip"; i++) tick(0.1);
  ss.drawFrame();
  const cu = (B.debug().drew || {}).snipCu;
  out.cut = { step: S().step, cu: S().cu, driving: B.debug().driving, facing: cu && cu.facingCamera, f: cu && cu.f, scissors: cu && cu.scissors };
  out.beforeLine = !(n.cur && n.cur.b && n.cur.b.text === "Take it. You need it more.");
  const box = B.snipBeard();
  ss.ch1Pointer("down", box.x0 + 4, box.y);
  ss.ch1Pointer("move", box.x1 - 4, box.y);
  ss.ch1Pointer("up", box.x1 - 4, box.y);
  if (S().cu === "snip") ss.tapAt(box.x, box.y);
  for (let i = 0; i < 40 && !(n.cur && n.cur.k === "bub"); i++) tick(0.1);
  ss.drawFrame();
  const bub = ss.lastBubble;
  const face = (B.debug().drew || {}).face;
  out.line = n.cur && n.cur.b ? n.cur.b.text : "";
  out.bubble = bub && { x: bub.x, y: bub.y, w: bub.w, h: bub.h, who: bub.who };
  out.face = face;
  out.bubbleOffFace = bub && bub.who === "mops" && face && !overlap(bub, face);
  for (let i = 0; i < 30; i++) {
    if (n.cur) ((n.bt = 1), ss.opTap());
    tick(0.1);
    ss.drawFrame();
    const chin = (B.debug().drew || {}).chin;
    if (chin) out.chin = chin;
    if (S().hug) out.hug = true;
  }
  out.step = S().step;
  // the dress-up, one piece at a time, in the order the big button already uses
  n.q = [];
  n.cur = null;
  B.jump("dress");
  for (let i = 0; i < 8; i++) tick();
  out.dress = [];
  for (let i = 0; i < 3; i++) {
    const o = ss.offerNow();
    out.dress.push(o ? o.verb + " · " + o.cap : "");
    o && o.f();
    ss.drawFrame();
    out.dress[out.dress.length - 1] += ":" + JSON.stringify(S().dress && S().dress.on);
    tick();
  }
  // a pickup: he walks to the toy box, the piece shows in his hand, then the next step. Feet stay on the floor.
  n.q = [];
  n.cur = null;
  B.jump("horns");
  for (let i = 0; i < 8; i++) tick();
  n.sq.x = 700;
  n.sq.y = 464;
  const horn = (ss.spotsNow() || []).find((s) => s && s.id === "pk-horns");
  horn && horn.f();
  const trail = [];
  for (let i = 0; i < 80; i++) {
    tick(0.05);
    trail.push({ x: Math.round(n.sq.x), y: Math.round(n.sq.y), step: S().step, held: S().heldPiece || "" });
    if (S().step === "jacket") break;
  }
  out.pick = { trail: trail.filter((p, i) => i % 4 === 0), held: trail.some((p) => p.held === "horns"), end: S().step, y: trail.map((p) => p.y) };
  // the recorder is on the desk, with the same button words, and the first play marks the secret once
  n.q = [];
  n.cur = null;
  B.jump("jacket");
  for (let i = 0; i < 8; i++) tick();
  const V = B.place.PK_VENT;
  n.sq.x = V.recorderAt.x;
  n.sq.y = V.recorderAt.y;
  tick();
  const stars = n.stars || 0;
  const tape = (ss.spotsNow() || []).find((s) => s && s.id === "pk-tape");
  out.tape = { words: tape ? tape.verb + " · " + tape.cap : "", onDesk: V.recorder.x0 > 560 && V.recorder.y0 < 430, feet: V.recorderAt.y };
  tape && tape.f();
  tick();
  out.tape.marked = !!S().tapeMarked;
  out.tape.song = window.SSQ.babyNow();
  out.tape.stars = (n.stars || 0) - stars;
  tape && (ss.spotsNow() || []).find((s) => s && s.id === "pk-tape") && (ss.spotsNow() || []).find((s) => s && s.id === "pk-tape").f();
  tick();
  out.tape.stopped = !S().tapeOn;
  out.tape.stillMarked = !!S().tapeMarked;
  return out;
});

g.check("the hoof is his arm and it does not cover his face", run.hoof && run.hoof.kind === "arm" && run.hoofOffFace, { hoof: run.hoof, face: run.face0 });
g.check("Mops's feet stay on the vent room floor", run.feetY >= 450 && run.feetY <= 470, run.feetY);
g.check("the cut is a close-up while Mops faces the camera, before Take it", run.cut.cu === "snip" && run.cut.facing === true && run.cut.driving === "mops" && run.beforeLine && run.cut.scissors, run.cut);
g.check("Take it is the line right after the cut, and its bubble does not cover his face", run.line === "Take it. You need it more." && run.bubbleOffFace, { line: run.line, bubble: run.bubble, face: run.face });
g.check("after the cut his chin is short and not hidden by the desk", run.chin && run.chin.short === true && run.chin.covered === false, run.chin);
g.check("the clothes go on one at a time: beard, then boomerangs, then jacket", run.dress[0].startsWith("PUT ON · beard") && run.dress[0].includes('"beard"') && run.dress[1].startsWith("PUT ON · boomerangs") && run.dress[1].includes('"horns"') && run.dress[2].startsWith("PUT ON · jacket") && run.dress[2].includes('"jacket"'), run.dress);
g.check("picking up walks him to the toy box, the piece shows in his hand, and his feet stay on the floor", run.pick.held && run.pick.end === "jacket" && run.pick.y.every((y) => y >= 450 && y <= 470) && run.pick.trail[0].x > run.pick.trail[run.pick.trail.length - 1].x, run.pick);
g.check("the tape recorder is on the desk, PLAY · tape recorder, a secret find with no points, marked once", run.tape.words === "PLAY · tape recorder" && run.tape.onDesk && run.tape.feet >= 450 && run.tape.feet <= 470 && run.tape.marked && run.tape.song === "singing" && run.tape.stars === 0 && run.tape.stopped && run.tape.stillMarked, run.tape);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("vent beard scene");
