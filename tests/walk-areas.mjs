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
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await ctx.close();
await g.finish("walk-areas");
