/**
 * Chapter 2 sight cones use Chapter 1's paint (party-watch.js paintSightCone).
 * Calm: dashed and pale. Seen: the same solid yellow. The cone's place and who it catches stay as they were.
 *   node tests/ch2-cone-look.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";
import { paintSightCone } from "../src/modules/party-watch.js";

function painted(seen, edge) {
  const log = [];
  const ctx = {
    _f: "",
    _s: "",
    _w: 1,
    _d: [],
    set fillStyle(v) {
      this._f = v;
    },
    get fillStyle() {
      return this._f;
    },
    set strokeStyle(v) {
      this._s = v;
    },
    get strokeStyle() {
      return this._s;
    },
    set lineWidth(v) {
      this._w = v;
    },
    get lineWidth() {
      return this._w;
    },
    setLineDash(d) {
      this._d = d.slice();
    },
    fill() {
      log.push("fill " + this._f);
    },
    stroke() {
      log.push("stroke " + this._s + " w" + this._w + " d" + this._d.join(","));
    },
  };
  paintSightCone(ctx, seen, edge);
  return log;
}

const CALM = painted(false, 9999);
const CLOSE = painted(false, 0);
const SEEN = painted(true, 0);
const CALMS = [0, 30, 60, 90, 200, 9999].map((edge) => painted(false, edge));
const YELLOW = "rgba(255,234,120,.55)";

const g = await startGame({ port: 8811, name: "ch2-cone-look" });
const { page, errors } = await g.open("?ch=2&phase=wash1");
await sleep(400);

// Record every fill and stroke while one frame is drawn, then put the methods back.
async function shot(setup) {
  return page.evaluate((setupSrc) => {
    const ss = window.__ss;
    const n = ss.op;
    const cv = document.querySelector("canvas").getContext("2d");
    const fill = cv.fill,
      stroke = cv.stroke;
    const log = [];
    cv.fill = function () {
      log.push("fill " + this.fillStyle);
      return fill.apply(this, arguments);
    };
    cv.stroke = function () {
      const d = this.getLineDash();
      log.push("stroke " + this.strokeStyle + " w" + this.lineWidth + " d" + d.join(","));
      return stroke.apply(this, arguments);
    };
    n.q = [];
    n.cur = null;
    n.live = [];
    n.ctrl = true;
    n.T = 0;
    // A spot on the floor inside the cone whose sight line is clear, so the yellow is the "seen" paint.
    window.standInCone = (ss, ox, oy, a, half, len, eye) => {
      for (let dist = 36; dist < len - 8; dist += 12)
        for (let k = -2; k <= 2; k++) {
          const ang = a + (k * half) / 3;
          const x = ox + Math.cos(ang) * dist;
          const ey = oy + Math.sin(ang) * dist;
          const y = ey + eye;
          if (x < 40 || x > 920 || y < 390 || y > 620) continue;
          if (ss.seeLine(ox, oy, x, ey)) return { x, y };
        }
      return { x: ox, y: oy + eye };
    };
    // The setup is a string so this file stays the only copy of the positions.
    const place = new Function("ss", "n", "k", setupSrc);
    place(ss, n, ss.ch2);
    ss.drawFrame();
    cv.fill = fill;
    cv.stroke = stroke;
    const cones = ss.conesDrawn().map((c) => ({ ox: c.ox, oy: c.oy, a: Math.round(c.a * 1000) / 1000, half: c.half, len: c.len, blocked: !!c.blocked, room: c.room }));
    return { log, cones, scene: n.scene, room: n.room, sec: !!ss.ch2.sec, eye: ss.ch2.eye || 0 };
  }, setup);
}

// The browser writes "rgba(90, 96, 110, 0.6)" for the same colour the paint string spells "rgba(90,96,110,0.60)".
const norm = (s) => String(s).replace(/\s+/g, "").replace(/rgba\((\d+),(\d+),(\d+),([0-9.]+)\)/g, (_, r, g, b, a) => `rgba(${r},${g},${b},${Number(a)})`);
const has = (log, line) => log.some((l) => norm(l) === norm(line));
const calm = (r) => CALM.every((line) => has(r.log, line));
const close = (r) => CLOSE.every((line) => has(r.log, line));
const seen = (r) => SEEN.every((line) => has(r.log, line));
const anyCalm = (log) => CALMS.some((lines) => lines.every((line) => has(log, line)));
const oldRed = (r) => r.log.some((line) => /rgba\(229, ?83, ?61|rgba\(229, ?40, ?30|rgba\(255, ?207, ?51|rgba\(130, ?160, ?255/.test(line));

// Far to the left of the kitchen: outside Gloop's window cone. His eye is 50 above his feet for that long cone.
const winOut = await shot(`
  n.scene = "G2k"; n.room = "kitchen"; ss.swapTo(false);
  k.phase = "wash1"; k.cook = "gone"; k.warn = 0; k.peek = 99; k.eye = 0; k.sec = null; k.bots = [];
  n.sqPose = "stand"; n.sq.x = 80; n.sq.y = 520;
`);
g.check("kitchen window, Squatch outside: Chapter 1's dashed calm cone, not the old red", calm(winOut) && !seen(winOut) && !oldRed(winOut), { n: winOut.log.length, hit: winOut.log.filter((l) => /255,255,255|234,120|90,96,110|160,100|229,83|130,160|setLine| d8/.test(l)) });
g.check("the window cone is still the same shape (where it sees him)", winOut.cones.some((c) => c.ox === 690 && c.oy === 220 && c.a === 1.95 && c.half === 0.75 && c.len === 520 && c.blocked), winOut.cones);

// Along the window cone's middle, his eye 50 above his feet: he is in it, so the cone turns yellow.
const winIn = await shot(`
  n.scene = "G2k"; n.room = "kitchen"; ss.swapTo(false);
  k.phase = "wash1"; k.cook = "gone"; k.warn = 0; k.peek = 99; k.eye = 0; k.sec = null; k.bots = [];
  n.sqPose = "stand"; n.sq.x = 616; n.sq.y = 456;
`);
g.check("kitchen window, Squatch inside: the same solid yellow as Chapter 1", seen(winIn) && !oldRed(winIn), { seen: SEEN, hit: winIn.log.filter((l) => /234,120|160,100,10/.test(l)).slice(0, 4) });

// Hidden in the crate: the cone stays calm even though his feet are in it. Being hidden still hides him.
const winHide = await shot(`
  n.scene = "G2k"; n.room = "kitchen"; ss.swapTo(false);
  k.phase = "wash1"; k.cook = "gone"; k.warn = 0; k.peek = 99; k.eye = 0; k.sec = null; k.bots = [];
  n.sqPose = "hidden"; n.sq.x = 616; n.sq.y = 456;
`);
g.check("kitchen window, Squatch hidden in the cone: it stays a calm dash, the close one, not yellow", close(winHide) && !seen(winHide));

// "Order up?" is the faint dashed preview Brian already had, not the real cone.
const warn = await shot(`
  n.scene = "G2k"; n.room = "kitchen"; ss.swapTo(false);
  k.phase = "wash1"; k.cook = "gone"; k.warn = 2; k.peek = 0; k.eye = 0; k.sec = null; k.bots = [];
  n.sqPose = "stand"; n.sq.x = 616; n.sq.y = 456;
`);
const faint = (r) => r.log.some((l) => norm(l).includes("rgba(185,28,28,0.55)") && norm(l).includes("d12,10"));
g.check("the Order up warning stays a faint dashed preview, even when he stands where the look will land, and it is not a catching cone", faint(warn) && !seen(warn) && !warn.cones.some((c) => c.len === 520), { hit: warn.log.filter((l) => /185|234,120|12,10/.test(l)).slice(0, 6) });

const noPeek = await shot(`
  n.scene = "G2k"; n.room = "kitchen"; ss.swapTo(false);
  k.phase = "wash1"; k.cook = "gone"; k.warn = 0; k.peek = 0; k.eye = 0; k.sec = null; k.bots = [];
  n.sqPose = "stand"; n.sq.x = 616; n.sq.y = 456;
`);
g.check("with no peek and no warning, the window cone is not drawn", !noPeek.cones.some((c) => c.len === 520) && !seen(noPeek));

// Rusty on the lot, awake, no pump bots. Outside, then standing in his cone.
const rustOut = await shot(`
  n.scene = "G1"; n.room = "gas"; ss.swapTo(false);
  k.phase = "g1"; k.sec = null; k.bots = []; k.rust.nap = false; k.rust.x = 450; k.rust.f = 1; k.rust.pause = 1e6;
  n.sqPose = "stand"; n.sq.x = 80; n.sq.y = 520;
`);
g.check("Rusty, Squatch outside: the dashed calm cone", calm(rustOut) && !oldRed(rustOut) && rustOut.cones.some((c) => c.len === 280 && c.half === 0.85 && c.blocked));

const rustIn = await shot(`
  n.scene = "G1"; n.room = "gas"; ss.swapTo(false);
  k.phase = "g1"; k.sec = null; k.bots = []; k.rust.nap = false; k.rust.x = 450; k.rust.f = 1; k.rust.pause = 1e6;
  const spot = standInCone(ss, 450, 400, 0.5, 0.85, 280, 40);
  n.sqPose = "stand"; n.sq.x = spot.x; n.sq.y = spot.y;
`);
g.check("Rusty, Squatch inside: solid yellow", seen(rustIn) && !oldRed(rustIn), rustIn.log.filter((l) => /234,120|90, 96, 110|50, 56, 80/.test(l)).slice(0, 4));

// One pump bot looking. Rusty is asleep so only the bot's cone is his.
const botOut = await shot(`
  n.scene = "G6"; n.room = "gas"; ss.swapTo(false);
  k.phase = "g6"; k.sec = null; k.rust.nap = true;
  k.bots = [{ x: 600, y: 500, hx: 600, f: 1, look: 0 }];
  n.sqPose = "stand"; n.sq.x = 80; n.sq.y = 300;
`);
g.check("a pump bot, Squatch outside: the dashed calm cone, same length as before", calm(botOut) && !oldRed(botOut) && botOut.cones.some((c) => c.len === 230 && c.half === 0.6 && c.blocked));

const botIn = await shot(`
  n.scene = "G6"; n.room = "gas"; ss.swapTo(false);
  k.phase = "g6"; k.sec = null; k.rust.nap = true;
  k.bots = [{ x: 600, y: 500, hx: 600, f: 1, look: 0 }];
  const spot = standInCone(ss, 600, 460, 0, 0.6, 230, 40);
  n.sqPose = "stand"; n.sq.x = spot.x; n.sq.y = spot.y;
`);
g.check("a pump bot, Squatch inside: solid yellow", seen(botIn) && !oldRed(botIn), botIn.log.filter((l) => /234,120|90, 96, 110|50, 56, 80/.test(l)).slice(0, 4));

// Gloop and Blorp at the counter. Their cones swing a little; stand where that swing puts the cone at time 0.
const dinerOut = await shot(`
  n.scene = "G4"; n.room = "diner"; ss.swapTo(false);
  k.phase = "g4"; k.sec = null; k.peek = 0;
  n.sqPose = "stand"; n.sq.x = 80; n.sq.y = 200;
`);
g.check("Gloop and Blorp, Squatch outside: dashed calm cones, not the old blue or red", calm(dinerOut) && !oldRed(dinerOut));

const dinerIn = await shot(`
  n.scene = "G4"; n.room = "diner"; ss.swapTo(false);
  k.phase = "g4"; k.sec = null; k.peek = 0;
  const ang = (s, o) => (s >= 0 ? 0.3 : Math.PI - 0.3) + 0.28 * Math.sin(n.T * 0.9 + o * 0.013);
  const a = ang(-1, 480);
  n.sqPose = "stand";
  n.sq.x = 468 + Math.cos(a) * 80;
  n.sq.y = 230 + Math.sin(a) * 80 + 40;
`);
g.check("Gloop at the counter, Squatch inside her cone: solid yellow", seen(dinerIn) && !oldRed(dinerIn));

// Chapter 1's party still paints with the same function: far is the calm dash, inside is the yellow.
const { page: party, errors: partyErrors } = await g.open("?beat=party:P4");
await sleep(800);
const partyShot = await party.evaluate((calmLines, seenLines) => {
  const ss = window.__ss;
  const n = ss.op;
  const b = window.SSQ.beat("ch1-party");
  n.q = [];
  n.cur = null;
  n.live = [];
  n.ctrl = true;
  const cv = document.querySelector("canvas").getContext("2d");
  const fill = cv.fill,
    stroke = cv.stroke;
  const grab = (x, y) => {
    const log = [];
    cv.fill = function () {
      log.push("fill " + this.fillStyle);
      return fill.apply(this, arguments);
    };
    cv.stroke = function () {
      log.push("stroke " + this.strokeStyle + " w" + this.lineWidth + " d" + this.getLineDash().join(","));
      return stroke.apply(this, arguments);
    };
    n.sq.x = x;
    n.sq.y = y;
    n.sqPose = "stand";
    if (n.ch1PartyNow) n.ch1PartyNow.pose = "stand";
    ss.drawFrame();
    cv.fill = fill;
    cv.stroke = stroke;
    return log;
  };
  const far = grab(70, 250);
  const cones = b.cones();
  let inside = null;
  for (const c of cones) {
    const x = c.ox + Math.cos(c.a) * Math.min(80, c.len * 0.4);
    const y = c.oy + Math.sin(c.a) * Math.min(80, c.len * 0.4) + 28;
    if (y > 250 && y < 600 && x > 50 && x < 900) {
      inside = { x, y, id: c.id };
      break;
    }
  }
  const near = inside ? grab(inside.x, inside.y) : [];
  const coneLines = (log) => log.filter((l) => /234, ?120|255, ?255, ?255, ?0|90, ?96, ?110|50, ?56, ?80|160, ?100, ?10/.test(l));
  return { far: coneLines(far), near: coneLines(near), inside, pose: n.ch1PartyNow && n.ch1PartyNow.pose, ids: cones.map((c) => c.id) };
}, CALM, SEEN);
g.check("Chapter 1 party, away from a cone: a Chapter 1 calm dash (not yellow)", anyCalm(partyShot.far) && !SEEN.every((line) => has(partyShot.far, line)), { pose: partyShot.pose, far: partyShot.far.slice(0, 6) });
g.check("Chapter 1 party, Squatch inside a cone: the same solid yellow", SEEN.every((line) => has(partyShot.near, line)), { inside: partyShot.inside, near: partyShot.near.slice(0, 8) });

// The lobby's old cones (scene O4, not Chapter 2) keep the old blue dash. Chapter 2's change does not reach them.
const lobby = await shot(`
  n.scene = "O4"; n.room = "lobby"; n.looked = false; n.runner = null;
`);
g.check("a Chapter 1 lobby cone keeps its old pale blue dash", lobby.log.some((l) => /rgba\(130,\s*160,\s*255/.test(l)) && !lobby.log.some((l) => norm(l).includes(norm(YELLOW))));

const ch1src = readFileSync(join(root, "src/game/12-ch1-redesign.js"), "utf8");
g.check("Chapter 1's night robot still asks for its own yellow, not Chapter 2's paint", /rgba\(255,234,120,\.62\)/.test(ch1src) && !/ch2ConeLook/.test(ch1src));

g.check("no page errors", errors.length === 0 && partyErrors.length === 0, errors.concat(partyErrors));
await g.finish("ch2-cone-look");
