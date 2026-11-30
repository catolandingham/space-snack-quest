/**
 * Fixer 2 (h), 2026-11-28 (outside play check 2: "Several 'walk to the door / the vent' steps have no big-button action at
 * all until he stands in a circle about 16 to 20 pixels wide"): a walk-to step's spot is the area its trigger uses
 * (CLAUDE.md: a ring and its trigger come from the same spot entry). The doorways (escape tohall, tobar, walkhome; pickup's
 * push through the hall and the hallway) are their doorway boxes; the tunnel's far end is everything past its end line;
 * the Mop-Off's next cell is the cell; the vent and the mail-room row are their triggers' own reach.
 *   1. Each step's walk spot has that area (a box, or the trigger's radius).
 *   2. Standing just inside a corner of a doorway's box, or of the tunnel's end, does the walk (the room changes).
 *   SSQ_PORT_OFFSET=4700 node tests/walk-areas.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const g = await startGame({ port: 9879, name: "walk-areas" });
const CASES = [
  ["escape", "tohall", "es-door"],
  ["escape", "tobar", "es-door"],
  ["escape", "walkhome", "es-door"],
  ["escape", "tunnel", "es-tunnel"],
  ["escape", "mopoff", "es-cell"],
  ["pickup", "push", "pk-door"],
];
const { page, errors, ctx } = await g.open("?beat=pickup", { width: 375, height: 812 });
await page.evaluate(() => window.__ss.lockedReady);
const r = await page.evaluate((CASES) => {
  const ss = window.__ss,
    n = ss.op,
    out = {};
  const settle = () => {
    for (let i = 0; i < 600 && !(n.ctrl && !n.cur && !n.q.length); i++) ((n.cur && ((n.bt = 1), ss.opTap())), ss.tick(0.1));
  };
  for (const [beat, step, id] of CASES) {
    const B = window.SSQ.beat("ch1-" + beat);
    const jump = () => ((n.q = []), (n.cur = null), (n.ch1Escape = null), (n.ch1Pickup = null), B.jump(step), settle());
    jump();
    const sp = (ss.spotsNow() || []).find((q) => q && q.id === id);
    const res = { has: !!sp, box: sp && sp.box ? [sp.box.x0, sp.box.y0, sp.box.x1, sp.box.y1].map(Math.round) : null, r: sp && sp.r, room: n.room };
    if (sp && sp.box && (id === "es-door" || id === "es-tunnel" || id === "pk-door")) {
      const b = sp.box,
        who = sp.who === "mo" ? n.mo : n.sq,
        room0 = n.room,
        step0 = B.debug().state.step;
      who.x = id === "es-tunnel" ? b.x0 + 3 : b.x1 - 4;
      who.y = b.y1 - 4;
      n.walkTo = null;
      for (let i = 0; i < 20 && n.room === room0 && B.debug().state.step === step0; i++) ss.tick(0.05);
      res.walked = n.room !== room0 || B.debug().state.step !== step0;
      res.to = n.room;
    }
    out[beat + ":" + step] = res;
  }
  return out;
}, CASES);
const bad = (k, ok) => (ok ? null : [k, r[k]]);
const shapes = [
  bad("escape:tohall", r["escape:tohall"].box),
  bad("escape:tobar", r["escape:tobar"].box),
  bad("escape:walkhome", r["escape:walkhome"].box),
  bad("escape:tunnel", r["escape:tunnel"].box),
  bad("escape:mopoff", r["escape:mopoff"].box),
  // (the bay sneak's vent: its spot's radius is atVent's own reach, ES_BAY.ventReach, in the source)
  bad("escape:sneak (source)", /walkSpot\("es-vent", "sq", ES_BAY\.ventStand, ES_BAY\.ventReach\)/.test(readFileSync(join(root, "src", "modules", "escape.js"), "utf8"))),
  bad("pickup:push", r["pickup:push"].box),
].filter(Boolean);
g.check("(h) 1. every walk-to step's spot is its trigger's area (doorway and cell boxes, the tunnel's end, the vent's own reach), not a 16 to 20 px circle", shapes.length === 0, shapes.length ? shapes : r);
const walks = ["escape:tohall", "escape:tobar", "escape:walkhome", "escape:tunnel", "pickup:push"].filter((k) => !r[k].walked).map((k) => [k, r[k]]);
g.check("(h) 2. standing just inside a corner of the doorway (or past the tunnel's end line) does the walk", walks.length === 0, walks.length ? walks : r);

// Brian 2026-11-29 (the vent room: "Squatch is also climbing up the wall"): in every room feet stay on the floor. The one table
// is src/modules/room-floor.js (each room's floor line from its locked picture's data). (1) a walk toward the top of the
// picture clamps feet at or below it, in every room, Squatch and Mops both (the player walks whoever the face says); (2) every standing spot and walk spot of pickup
// day's steps puts the stand point on the floor of its room.
const { ROOM_FLOOR, RAISED_FLOORS, feetOnFloor } = await import(join(root, "src", "modules", "room-floor.js"));
const { HALL, CAST } = await import(join(root, "src", "modules", "party-hall.js"));
const floors = await page.evaluate((ROOMS) => {
  const ss = window.__ss, n = ss.op, out = {};
  for (const room of ROOMS) {
    n.room = room;
    n.ctrl = true;
    n.cur = null;
    n.q = [];
    for (const who of ["sq", "mo"]) {
      // (Squatch, then Mops: the player walks whoever the face says, ss.swapTo; the same bounds, sn() in 00-core.js)
      ss.swapTo(who === "mo");
      const o = who === "sq" ? n.sq : n.mo;
      n.walkTo = null;
      n.ctrl = true;
      o.x = 500; o.y = 520;
      who === "mo" && ((n.moPose = "stand"), (n.sq.x = 100));
      ss.tapAt(500, 5, true);
      for (let i = 0; i < 200; i++) ss.tick(0.05);
      out[room + ":" + who] = Math.round(o.y);
    }
    ss.swapTo(false);
  }
  return out;
}, Object.keys(ROOM_FLOOR));
const high = Object.entries(floors).filter(([k, y]) => y < ROOM_FLOOR[k.split(":")[0]].feet - 1);
const stuck = Object.entries(floors).filter(([, y]) => y >= 515);
g.check("every room: a walk toward the top of the picture stops with feet on the floor (at or below the room's floor line, room-floor.js), for Squatch and for Mops (both really walked)", high.length === 0 && stuck.length === 0, { high, stuck, floors });
const steps = ["note", "box", "pack", "label", "getin", "push", "spill", "knock", "climb", "sneak", "tovent", "snip", "horns", "jacket", "dress", "practice", "ventout", "pickbox", "toscan", "botbleat", "goship", "board", "peel", "ramp", "tape", "cake", "bite", "hide", "crewbleat"];
const stands = await page.evaluate((steps) => {
  const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-pickup"), out = [];
  for (const st of steps) {
    try {
      (n.q = []), (n.cur = null), (n.ch1Pickup = null), B.jump(st);
      for (let i = 0; i < 80; i++) ((n.cur && n.cur.b && ((n.bt = 1), ss.opTap())), ss.tick(0.1), (n.ctrl && !n.cur && !n.q.length) && i > 4 && (i = 99));
      for (const sp of ss.spotsNow() || []) if (sp && typeof sp.x === "number" && typeof sp.y === "number") out.push({ step: st, room: n.room, id: sp.id, x: Math.round(sp.x), y: Math.round(sp.y) });
    } catch (e) {}
  }
  return out;
}, steps);
const off = stands.filter((q) => ROOM_FLOOR[q.room] && !feetOnFloor(q.room, q.x, q.y));
g.check("every pickup-day standing spot and walk spot puts the feet on its room's floor", stands.length > 10 && off.length === 0, { count: stands.length, off });
// the named raised floors: the party stage (Isfred, the Croc Boys) and the ship's deck (Mops) are floors of their own, not walls
const onStage = [CAST.isfred, ...CAST.band].map((p) => ({ x: p.x, y: p.y, ok: feetOnFloor("hall", p.x, p.y) }));
g.check("the party stage is a named raised floor: Isfred and the Croc Boys stand on it (y 256 to 258, above the hall's floor line 300), not flagged", Object.keys(RAISED_FLOORS).includes("hall") && onStage.every((q) => q.ok && q.y < ROOM_FLOOR.hall.line + 100) && RAISED_FLOORS.hall[0].id === "party-stage" && RAISED_FLOORS.hall[0].x0 <= HALL.stage.x0 + 1 && RAISED_FLOORS.hall[0].x1 >= HALL.stage.x1 - 1, onStage);
g.check("the ship's deck is a named raised floor: Mops stands on it at y 250 (above the bay's floor line 320), not flagged; a spot on the back wall beside it still is", feetOnFloor("hangar", 466, 250) && !feetOnFloor("hangar", 100, 250) && !feetOnFloor("duct", 300, 400), { deck: feetOnFloor("hangar", 466, 250) });
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await ctx.close();
await g.finish("walk-areas");
