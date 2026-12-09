/**
 * Pickup day: Mops head-butts the Guardian board off the wall before Squatch comes into the vent room (Brian, 2026-12-08, Snack
 * Quest Chat; src/modules/pickup-guardian-board.js). Checked from the game's own pixels, at phone size:
 *   - Squatch's eyes are at the grate while he waits there (and gone once he comes in)
 *   - the board is on the wall before, and off it after (the wall there is the locked v3's)
 *   - the heap lies at the front by the desk, against the bottom edge, and nothing of it is inside the desk's cut-out box
 *   - Mops is reared up at least 40 degrees at the rear-up (the angle of his shirt's own pixels)
 *   - his head is on the board at the hit (his own pixels inside the board's outline), and the impact marks show there in ink
 *   - the hoof strikes knock two notes off, and they end on the floor
 *   - the search wall (flyers, planets, MARS, the baby photo) is v2's, unchanged
 *   - the lines play in order, one NEXT each, and the action plays by itself in 4 to 6 seconds
 *   - v3 differs from v2 only inside the board's box; the escape night still paints v2
 *   node tests/pickup-guardian-board.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const { PICKUP_LINES } = await import(M("pickup-lines.js"));
const { GB_PACE, GB_PLACE, GB_STEPS, GB_PICTURE } = await import(M("pickup-guardian-board.js"));
const { VENT_ROOM } = await import(M("escape-place.js"));
const { VENT_BASELINES } = await import(M("room-model.js"));
const { PK_RESTART_TO } = await import(M("pickup.js"));
const W = Object.fromEntries(PICKUP_LINES.map((l) => [l.id, l]));
const g = await startGame({ port: 9741, name: "pickup-guardian-board" });
const PHONE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const DESK = VENT_BASELINES.desk;

g.check("\"Now. About that ship.\" is Mops's, approved, Brian's pick", W["mops-about-ship"].text === "Now. About that ship." && W["mops-about-ship"].who === "mops" && W["mops-about-ship"].status === "approved" && /Brian 2026-12-08/.test(W["mops-about-ship"].source));
g.check("the three words are Brian's, approved, word for word", W["mops-wait-here"].text === "Wait here a moment." && W["sq-really-looked"].text === "You really did look for other Sasquatches." && ["mops-wait-here", "sq-really-looked"].every((id) => W[id].status === "approved" && /Brian 2026-12-08/.test(W[id].source)));
g.check("each step is its own beat (?beat=pickup:<id>) and ↺ in it goes back to the sneak to the big vent", GB_STEPS.join() === "grate,headbutt,marswall,nod" && GB_STEPS.every((s) => PK_RESTART_TO[s] === "tovent" && /^[a-z0-9]+$/.test(s)));
g.check("the action plays by itself in 4 to 6 seconds", GB_PACE.end >= 4 && GB_PACE.end <= 6, GB_PACE.end);
g.check("the escape night still paints v2; pickup day's v3 is its own file", VENT_ROOM.picture === "docs/locked-rooms/vent-room-empty-v2.png" && GB_PICTURE === "docs/locked-rooms/vent-room-empty-v3.png");

// ---- one page: the beat at "grate", played through with NEXT ----
{
  const { page, errors } = await g.open("?beat=pickup:grate", PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(
    async ({ GB_PACE, GB_PLACE, VENT_ROOM, DESK }) => {
      const ss = window.__ss,
        n = ss.op,
        e = window.SSQ.engine(),
        B = window.SSQ.beat("ch1-pickup"),
        L = () => e.get("ch1Pickup"),
        d = () => B.debug();
      const load = async (s) => {
        const im = new Image();
        im.src = s;
        await im.decode();
        return im;
      };
      const [v2, v3] = await Promise.all([load("docs/locked-rooms/vent-room-empty-v2.png"), load("docs/locked-rooms/vent-room-empty-v3.png")]);
      const cv = document.querySelector("canvas"),
        sx = cv.width / 960,
        sy = cv.height / 640;
      const ref = (im) => {
        const c = document.createElement("canvas");
        c.width = cv.width;
        c.height = cv.height;
        const q = c.getContext("2d");
        q.drawImage(im, 0, 0, c.width, c.height);
        return q.getImageData(0, 0, c.width, c.height).data;
      };
      const R2 = ref(v2),
        R3 = ref(v3);
      const grab = () => (ss.drawFrame(), cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data);
      const idx = (x, y) => (Math.round(y * sy) * cv.width + Math.round(x * sx)) * 4;
      const far = (A, B, i, tol = 30) => Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > tol;
      // the share of pixels in box b (game positions) where A and B differ
      const differ = (A, B, b, tol) => {
        let n = 0,
          all = 0;
        for (let y = b.y0; y < b.y1; y += 1 / sy) for (let x = b.x0; x < b.x1; x += 1 / sx) (all++, far(A, B, idx(x, y), tol) && n++);
        return { n, share: all ? n / all : 0 };
      };
      const said = [],
        steps = [];
      const say = () => (n.cur && n.cur.k === "bub" ? n.cur.b.text : "");
      const out = { said, steps };
      const tick = (s) => ss.tick(s);
      const at = (t) => {
        L().gb.t = t;
        tick(1e-4);
      };
      // -- the grate: his eyes, the board on the wall, "Wait here a moment."
      tick(0.05);
      const G0 = grab();
      for (let i = 0; i < 200 && !(n.cur && n.cur.k === "bub"); i++) tick(0.05);
      const G = grab();
      out.grate = { step: L().step, eyes: d().drew.gb && d().drew.gb.eyes, sqPose: e.get("sqPose"), line: say(), by: n.cur && n.cur.b.who };
      {
        // white eye pixels in the dark of the grate, at the escape night's place (both eyes)
        let white = 0;
        for (const dx of [-14, 14]) for (let y = VENT_ROOM.eyes.y - 4; y <= VENT_ROOM.eyes.y + 8; y++) for (let x = VENT_ROOM.eyes.x + dx - 7; x <= VENT_ROOM.eyes.x + dx; x++) {
          const i = idx(x, y);
          G[i] > 235 && G[i + 1] > 235 && G[i + 2] > 235 && white++;
        }
        out.grate.white = white;
        out.grate.mopsClear = e.pos("mops").x - 25 * 4.2 > VENT_ROOM.grille.x1 - 20;
      }
      // the board on the wall: the picture's board, as v2 (above where anyone's head reaches; G0 is before Mops's bubble)
      const boardBox = { x0: 214, y0: 54, x1: 516, y1: 200 };
      out.before = { vsV2: differ(G0, R2, boardBox, 40).share, vsV3: differ(G0, R3, boardBox, 40).share };
      // NEXT: the action starts; it plays by itself (no bubble, no button) to Squatch coming in
      said.push(say());
      ((n.bt = 1), ss.opTap(), tick(0.05));
      out.headbuttStep = L().step;
      let waited = 0,
        bubbleDuring = false;
      while (L().step === "headbutt" && waited < 10) (tick(0.05), (waited += 0.05), n.cur && n.cur.k === "bub" && (bubbleDuring = true), n.ctrl && (bubbleDuring = true));
      out.action = { seconds: +waited.toFixed(2), bubbleDuring, sounds: d().sounds.slice(-6) };
      // -- the poses and the hit, from pixels (the clock set straight to each moment: the scene is drawn from it alone)
      const step0 = L().step,
        sq0 = e.get("sqPose");
      Object.assign(L(), { step: "headbutt" });
      e.set("sqPose", "hidden");
      // his shirt's own pixels (the blue): the angle of their long axis
      const shirtAngle = (A) => {
        let sx2 = 0,
          sy2 = 0,
          sxy = 0,
          mx = 0,
          my = 0,
          k = 0;
        const pts = [];
        for (let y = 230; y < 470; y++) for (let x = 330; x < 600; x++) {
          const i = idx(x, y);
          Math.abs(A[i] - 52) < 30 && Math.abs(A[i + 1] - 120) < 30 && Math.abs(A[i + 2] - 246) < 30 && pts.push([x, y]);
        }
        for (const [x, y] of pts) ((mx += x), (my += y), k++);
        mx /= k;
        my /= k;
        for (const [x, y] of pts) ((sx2 += (x - mx) ** 2), (sy2 += (y - my) ** 2), (sxy += (x - mx) * (y - my)));
        return { deg: Math.abs((0.5 * Math.atan2(2 * sxy, sx2 - sy2) * 180) / Math.PI), px: k };
      };
      at(GB_PACE.run + 0.01);
      out.standing = shirtAngle(grab());
      at(GB_PACE.rear + 0.05);
      out.reared = shirtAngle(grab());
      // the hoof strikes: two notes off the board, a mark at his hoof
      at(GB_PACE.pounds[0] + 0.02);
      grab();
      out.pound = { marks: d().drew.gb.marks, notes: d().drew.gb.notes.slice(), sounds: d().sounds.slice(-3) };
      // the hit: his own pixels (the frame less the same frame without him) inside the knocked board's outline
      at(GB_PACE.hit + 0.08);
      const H = grab(),
        hit = d().drew.gb;
      e.set("moPose", "hidden");
      const H0 = grab();
      e.set("moPose", "stand");
      grab();
      const inQuad = (x, y, c) => {
        let s = 0;
        for (let i = 0; i < 4; i++) {
          const a = c[i],
            b = c[(i + 1) % 4],
            cr = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
          s += cr > 0 ? 1 : cr < 0 ? -1 : 0;
        }
        return Math.abs(s) === 4;
      };
      let onBoard = 0;
      for (let y = 150; y < 270; y++) for (let x = 300; x < 520; x++) inQuad(x, y, hit.boardAt.corners) && far(H, H0, idx(x, y), 60) && onBoard++;
      out.hit = { board: hit.board, onBoard, marks: hit.marks, sound: d().sounds.includes("clang") };
      // the impact marks: two moments of the hard stop, each drawn without Mops (so his beard's swing is left out); the board is
      // still, so only the marks differ between them
      const noMops = () => (grab(), e.set("moPose", "hidden"), (A) => (e.set("moPose", "stand"), A))(grab());
      at(GB_PACE.hit + 0.07);
      const K1 = noMops();
      at(GB_PACE.hit + GB_PACE.stop - 0.005);
      const K2 = noMops();
      const mk = hit.marks.find((m) => m.by === "head") || { x: 0, y: 0 };
      let ink = 0,
        yellow = 0,
        away = 0;
      for (let y = 0; y < 640; y += 1 / sy)
        for (let x = 0; x < 960; x += 1 / sx) {
          const i = idx(x, y);
          if (!far(K1, K2, i, 60)) continue;
          const near = Math.hypot(x - mk.x, y - mk.y) < 60;
          near ? ink++ : y < 330 && away++; // (below the wall the two knocked-off notes are still falling)
          for (const A of [K1, K2]) A[i] > 200 && A[i + 1] > 170 && A[i + 2] < 110 && yellow++;
        }
      out.marks = { ink, yellow, away, at: mk };
      // the board in the air, then on the floor
      at((GB_PACE.hit + GB_PACE.land) / 2);
      grab();
      out.air = d().drew.gb.board;
      // back to where the play stands (the clock past the end, Squatch in)
      Object.assign(L(), { step: step0 });
      L().gb.t = GB_PACE.end;
      e.set("sqPose", sq0);
      // -- after: the board off the wall, the heap, the search wall (Squatch's line up, the glow on: the wall compared without the flyers' glow)
      const steps0 = d().steps.length;
      for (let i = 0; i < 200 && L().step !== "marswall"; i++) tick(0.05);
      // his walk to the search wall, every 0.05 s, until his line starts
      const walk = [];
      for (let i = 0; i < 300 && !(n.cur && n.cur.k === "bub"); i++) (tick(0.05), walk.push({ x: Math.round(e.pos("sq").x), y: Math.round(e.pos("sq").y), f: e.pos("sq").f }));
      out.walk = walk;
      grab();
      out.mars = { step: L().step, line: say(), by: n.cur && n.cur.b.who, glow: d().drew.gb && d().drew.gb.glow, sq: { x: Math.round(e.pos("sq").x), y: Math.round(e.pos("sq").y), f: e.pos("sq").f }, mopsF: e.pos("mops").f, picture: d().drew.picture };
      said.push(say());
      ((n.bt = 1), ss.opTap(), tick(0.05));
      // after (in the nod: no bubble over the wall)
      const A = grab();
      out.after = { vsV2: differ(A, R2, boardBox, 40).share, vsV3: differ(A, R3, boardBox, 40).share };
      // the heap: the same moment drawn with the scene's clock before the headbutt (no heap, no notes on the floor); what differs
      // below the board's old place is the heap and the notes, and none of it is in the desk's box
      const t0 = L().gb.t;
      L().gb.t = -1;
      const A0 = grab();
      L().gb.t = t0;
      grab();
      let heap = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, n: 0 };
      for (let y = 300; y < 640; y += 1 / sy)
        for (let x = 0; x < 960; x += 1 / sx) {
          if (!far(A, A0, idx(x, y), 40)) continue;
          heap.n++;
          heap = { ...heap, x0: Math.min(heap.x0, x), y0: Math.min(heap.y0, y), x1: Math.max(heap.x1, x), y1: Math.max(heap.y1, y) };
        }
      out.heap = heap;
      out.inDesk = differ(A, A0, { x0: DESK.x, y0: DESK.y, x1: DESK.x + DESK.w, y1: DESK.y + DESK.h }, 40).n;
      // -- the nod, no words; the search wall as v2 with nothing over it
      out.nod = { step: L().step, line: say() };
      tick(0.2);
      // (drawn a moment without Squatch, who now stands in front of the wall's bottom edge)
      e.set("sqPose", "hidden");
      const N = grab();
      e.set("sqPose", "stand");
      grab();
      out.wall = differ(N, R2, { x0: VENT_ROOM.wall.x0 + 4, y0: VENT_ROOM.wall.y0 + 4, x1: VENT_ROOM.wall.x1 - 4, y1: VENT_ROOM.wall.y1 - 4 }, 40).share;
      for (let i = 0; i < 400 && !(n.cur && n.cur.k === "bub"); i++) tick(0.05);
      // then Mops's bridge to the ship, and the vent room goes on: its three lines
      for (let k = 0; k < 4; k++) {
        for (let i = 0; i < 200 && !(n.cur && n.cur.k === "bub"); i++) tick(0.05);
        said.push(say());
        ((n.bt = 1), ss.opTap(), tick(0.05));
      }
      out.steps = d().steps.slice();
      out.notesEnd = d().drew.gb && d().drew.gb.notes;
      return out;
    },
    { GB_PACE, GB_PLACE, VENT_ROOM, DESK },
  );
  const order = (ids) => ids.map((id) => W[id].text);
  g.check("the grate: Squatch waits outside it, only his eyes showing (white in the dark between the slats), Mops clear of it", r.grate.step === "grate" && r.grate.sqPose === "hidden" && r.grate.eyes === "grate" && r.grate.white >= 20 && r.grate.mopsClear, r.grate);
  g.check("\"Wait here a moment.\" is Mops's, and waits for NEXT", r.grate.line === W["mops-wait-here"].text && r.grate.by === "mops", r.grate);
  g.check("before: the IDEAS FOR GUARDIANS board is on the wall (the pixels are v2's, not v3's bare wall)", r.before.vsV2 < 0.02 && r.before.vsV3 > 0.3, r.before);
  g.check("the action plays by itself, with no bubble and no button, in 4 to 6 seconds", r.headbuttStep === "headbutt" && !r.action.bubbleDuring && r.action.seconds >= 4 && r.action.seconds <= 6, r.action);
  g.check("he is standing level as he gets there (shirt under 20 degrees, mid-stride)", r.standing.px > 500 && r.standing.deg < 20, r.standing);
  g.check("the rear-up (R2): his shirt's own pixels lie at 40 degrees or more", r.reared.px > 500 && r.reared.deg >= 40, r.reared);
  g.check("a hoof strike: a mark at his hoof, a note knocked off the board, and a sound", r.pound.marks.some((m) => m.by === "hoof") && r.pound.notes.length === 1 && r.pound.sounds.includes("pop"), r.pound);
  g.check("the hit: his own drawn pixels are inside the board's outline (his head on it), the board knocked up on the wall, the clang", r.hit.board === "jolt" && r.hit.onBoard >= 150 && r.hit.sound, r.hit);
  g.check("the impact marks show at the hit, by his head, in ink (no yellow), and nothing else on the wall moves in the hard stop", r.marks.ink >= 40 && r.marks.yellow === 0 && r.marks.away === 0, r.marks);
  g.check("the board flies through the air", r.air === "air", r.air);
  g.check("after: the board is off the wall (the pixels are v3's bare wall)", r.after.vsV3 < 0.03 && r.after.vsV2 > 0.3 && r.mars.picture, r.after);
  g.check("the heap: on the floor at the front, against the bottom edge, left of the desk, nothing of it in the desk's cut-out box", r.heap.n > 3000 && r.heap.y1 >= 636 && r.heap.x1 < DESK.x && r.heap.x1 > DESK.x - 60 && r.inDesk === 0, { heap: r.heap, inDesk: r.inDesk });
  g.check("the two knocked-off notes end on the floor", Array.isArray(r.notesEnd) && r.notesEnd.length === 2 && r.notesEnd.every((w) => w === "floor"), r.notesEnd);
  g.check("Squatch comes in and faces the search wall: \"You really did look for other Sasquatches.\", the flyers glowing white while it shows", r.mars.step === "marswall" && r.mars.line === W["sq-really-looked"].text && r.mars.by === "sq" && r.mars.glow && r.mars.sq.f === 1, r.mars);
  {
    // (Brian 2026-12-08 on PR #208: "he should walk to board before he says 'you really did look for other sasquatches'")
    const W0 = VENT_ROOM.wall,
      end = r.mars.sq,
      desk = { x0: DESK.x, x1: DESK.x + DESK.w, y0: DESK.back, y1: DESK.y + DESK.h }, // (the desk's feet on the floor: its back line to its front)
      heap = r.heap,
      inside = (p, b) => p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1;
    g.check("Squatch walks from the grate to the search wall before his line (he moves at least 300 px)", r.walk.length > 5 && end.x - r.walk[0].x >= 300, { from: r.walk[0], to: end, samples: r.walk.length });
    g.check("when his line starts his feet are under the search wall (its x span) and he faces it", end.x >= W0.x0 && end.x <= W0.x1 && end.f === 1, { end, wall: W0 });
    g.check("his walk never crosses the desk's feet on the floor or the board heap", r.walk.every((p) => !inside(p, desk) && !inside(p, heap)), { desk, heap, path: r.walk.filter((_, i) => i % 6 === 0) });
    g.check("Mops turns to him as he speaks", r.mars.mopsF === 1, r.mars.mopsF);
  }
  g.check("the nod has no words", r.nod.step === "nod" && r.nod.line === "", r.nod);
  g.check("the search wall (HAVE YOU SEEN?, the crossed-out planets, MARS, the baby photo) is v2's, unchanged (Squatch left out of that frame)", r.wall < 0.01, r.wall);
  g.check("the lines in order: Mops's, Squatch's, the nod, \"Now. About that ship.\", then the vent room's three", r.said.join("|") === order(["mops-wait-here", "sq-really-looked", "mops-about-ship", "sq-open-every", "mops-goats-through", "sq-make-goat"]).join("|"), r.said);
  g.check("the steps in order", ["grate", "headbutt", "marswall", "nod", "stroke"].every((s, i, a) => r.steps.indexOf(s) >= 0 && (i === 0 || r.steps.indexOf(s) > r.steps.indexOf(a[i - 1]))), r.steps);
  g.check("no page errors", errors.length === 0, errors);
  await page.close();
}

// ---- each beat opens by its link ----
for (const step of GB_STEPS) {
  const { page, errors } = await g.open("?beat=pickup:" + step, PHONE);
  await page.evaluate(() => window.__ss.lockedReady);
  const r = await page.evaluate(() => {
    const ss = window.__ss,
      e = window.SSQ.engine();
    for (let i = 0; i < 6; i++) ss.tick(0.05);
    ss.drawFrame();
    return { step: e.get("ch1Pickup").step, room: e.room(), drew: window.SSQ.beat("ch1-pickup").debug().drew };
  });
  g.check(`?beat=pickup:${step} opens the vent room at that step`, r.room === "duct" && r.step === step && r.drew && r.drew.gb, { step: r.step, room: r.room });
  g.check(`?beat=pickup:${step}: no page errors`, errors.length === 0, errors);
  await page.close();
}

// ---- v3 is v2 with only the board's box changed ----
{
  const { page } = await g.open("?ch=1", { width: 400, height: 400 });
  const r = await page.evaluate(async () => {
    const load = async (s) => {
      const im = new Image();
      im.src = s;
      await im.decode();
      const c = document.createElement("canvas");
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      const q = c.getContext("2d");
      q.drawImage(im, 0, 0);
      return { w: c.width, h: c.height, d: q.getImageData(0, 0, c.width, c.height).data };
    };
    const [a, b] = [await load("docs/locked-rooms/vent-room-empty-v2.png"), await load("docs/locked-rooms/vent-room-empty-v3.png")];
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1,
      y1 = -1;
    for (let i = 0; i < a.d.length; i += 4)
      if (a.d[i] !== b.d[i] || a.d[i + 1] !== b.d[i + 1] || a.d[i + 2] !== b.d[i + 2]) {
        const x = (i / 4) % a.w,
          y = Math.floor(i / 4 / a.w);
        ((x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y)));
      }
    return { size: [a.w, a.h, b.w, b.h], x0, y0, x1, y1 };
  });
  g.check("v3 is v2 with only the board's box changed (tools/vent-room-v3-picture.mjs: picture x 270 to 702, y 56 to 334)", r.size.join() === "1280,830,1280,830" && r.x0 >= 270 && r.x1 < 702 && r.y0 >= 56 && r.y1 < 334, r);
  await page.close();
}
{
  // every colour the scene's own drawing names (comments left out): none of them yellow (red and green high, blue low)
  const code = ["pickup-guardian-board-art.js", "pickup-guardian-board.js"].map((f) => readFileSync(M(f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")).join("\n");
  const hex = [...code.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map((m) => (m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]));
  const yellow = hex.filter((h) => {
    const [r, gr, bl] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    return r > 180 && gr >= 0.85 * r && bl < 120;
  });
  g.check("no yellow in the scene's own colours (only the cork of the board's gaps, the ink of the marks, the eyes)", yellow.length === 0 && !/\byellow\b/i.test(code), { hex, yellow });
}
await g.finish("pickup-guardian-board");
